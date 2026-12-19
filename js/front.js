/* ==========================================================================
   Holiday-Celebrate — js/front.js
   전자칠판(front/index.html): 배경 크로스페이드 · YouTube/로컬 음악 재생 ·
   학생 메모 말풍선(팝 사운드) · 떠오르는 이모지 · 리퀴드 글래스 플레이어

   YouTube 연속 재생(개입 없는 교실 재생) 안전장치:
   - 곡이 끝나면(ENDED) loadVideoById 로 다음 곡을 직접 재생 (자동재생 목록/추천 UI 안 씀)
   - onError(2/5/100/101/150) → 500ms 뒤 다음 곡으로 자동 스킵 (전곡 실패 시 무한 루프 방지)
   - 워치독: 재생 중 상태가 UNSTARTED/CUED/BUFFERING 에 14초 이상 머물거나
     currentTime 이 멈추면 playVideo() 1회 재시도 → 그래도 멈추면 다음 곡으로 스킵
   - PAUSED 가 의도치 않게 발생하면 최대 3회까지 부드럽게 재개 시도
   ========================================================================== */
(function () {
  'use strict';

  const HC = window.HC;
  const $ = HC.$;

  const els = {
    layerA: $('#bgLayerA'),
    layerB: $('#bgLayerB'),
    notesLeft: $('#notesLeft'),
    notesRight: $('#notesRight'),
    emojiField: $('#emojiField'),
    npTitle: $('#npTitle'),
    npArtist: $('#npArtist'),
    unlockBadge: $('#unlockBadge'),
    pdTitle: $('#pdTitle'),
    pdSub: $('#pdSub'),
    btnPrev: $('#btnPrev'),
    btnPlay: $('#btnPlay'),
    btnNext: $('#btnNext'),
    volSlider: $('#volSlider'),
    volVal: $('#volVal'),
    audio: $('#localAudio'),
  };

  /* 타이밍 상수 (테스트에서 window.HC_FRONT_TIMINGS 로 줄여서 검증) */
  const TIMING = Object.assign({
    tickMs: 2000,       /* 워치독 점검 주기 */
    stuckMs: 14000,     /* 이 시간 이상 멈춰 있으면 재시도 */
    retryGraceMs: 8000, /* playVideo() 재시도 후 이만큼 더 멈추면 다음 곡으로 */
    errorDelayMs: 500,  /* onError 후 다음 곡으로 넘어가기 전 짧은 여유 */
    resumeBaseMs: 600,  /* PAUSED 자동 재개 간격 기준 */
  }, window.HC_FRONT_TIMINGS || {});

  const state = {
    db: null,
    settings: HC.defaultSettings(),
    season: null,
    seasonToken: 0,
    seasonQueries: [],
    tracks: [],
    manifest: { season: null, default: '0.png', files: ['0.png'] },
    assetsSeason: null,
    bgIndex: -1,
    bgToken: 0,
    activeLayer: 'A',
    volume: 70,
    /* 재생 */
    mode: 'list',
    isEmbed: false,
    embedVideoId: '',
    embedTitle: '',
    embedErrorCount: 0,
    playingIndex: -1,
    currentTrack: null,
    shouldPlay: false,
    usingLocal: false,
    audioUnlocked: false,
    ytReady: false,
    ytPlayer: null,
    ytState: -1,
    pendingYt: null,
    /* 연속 재생 안전장치 */
    errorSkipCount: 0,
    errorSkipTimer: null,
    resumeAttempts: 0,
    resumeTimer: null,
    wd: null,
    wdTimer: null,
    /* DB 동기화 */
    dbPlayer: { trackIndex: 0, isPlaying: false, volume: 70, command: '', commandSeq: 0 },
    prevDbPlayer: null,
    /* 메모 */
    notesMap: new Map(),
    noteEls: new Map(),
    initialNoteIds: new Set(),
    notesReady: false,
    /* 기타 */
    isAdmin: false,
    uid: null,
    unlockTimer: null,
    localHintShown: false,
    sound: HC.createSoundKit(),
  };

  /* ── 설정 반영 ────────────────────────────────────────────────────────── */
  function handleSettings(raw) {
    const s = HC.normalizeSettings(raw);
    state.settings = s;
    if (s.season !== state.season) {
      state.season = s.season;
      state.tracks = [];
      state.manifest = { season: s.season, default: '0.png', files: ['0.png'] };
      state.assetsSeason = null;
      state.bgIndex = -1;
      loadSeasonAssets(s.season);
      bindSeasonListeners(s.season);
    }
    applyBackground(s.background.index, false);
    syncPlayer(s.player, false);
  }

  function loadSeasonAssets(season) {
    const token = ++state.seasonToken;
    Promise.all([HC.loadBackgroundManifest(season), HC.loadSongList(season)]).then(function (res) {
      if (token !== state.seasonToken || state.season !== season) return;
      state.manifest = res[0];
      state.tracks = res[1];
      state.assetsSeason = season;
      applyBackground(state.settings.background.index, true);
      const p = state.prevDbPlayer || state.dbPlayer;
      if (p && state.tracks.length) syncPlayer(p, true);
      else updatePlayerUI();
    });
  }

  /* ── 배경 크로스페이드 ────────────────────────────────────────────────── */
  function applyBackground(dbIndex, force) {
    const files = state.manifest.files || [];
    if (!files.length) return;
    const idx = HC.mod(Math.max(0, Number(dbIndex) || 0), files.length);
    if (!force && idx === state.bgIndex) return;
    state.bgIndex = idx;
    const url = HC.backgroundUrl(state.season, files[idx]);
    const token = ++state.bgToken;
    const img = new Image();
    const show = function () {
      if (token !== state.bgToken) return;
      const nextName = state.activeLayer === 'A' ? 'B' : 'A';
      const nextLayer = nextName === 'A' ? els.layerA : els.layerB;
      const curLayer = state.activeLayer === 'A' ? els.layerA : els.layerB;
      nextLayer.style.backgroundImage = 'url("' + url.replace(/"/g, '%22') + '")';
      void nextLayer.offsetWidth;
      nextLayer.classList.add('visible');
      curLayer.classList.remove('visible');
      state.activeLayer = nextName;
    };
    img.onload = show;
    img.onerror = show;
    img.src = url;
  }

  /* ── 플레이어 동기화 ──────────────────────────────────────────────────── */
  function syncPlayer(p, force) {
    const prev = state.prevDbPlayer;
    if (!prev || force || prev.volume !== p.volume) applyVolume(p.volume);

    const mode = p.mode === 'embed' ? 'embed' : 'list';
    state.mode = mode;
    const prevMode = prev ? (prev.mode === 'embed' ? 'embed' : 'list') : null;
    const modeChanged = prev === null || prevMode !== mode;
    const n = state.tracks.length;

    if (mode === 'embed') {
      /* 단일 YouTube 임베드 모드 */
      const videoChanged = prev === null || prev.embedVideoId !== p.embedVideoId;
      if (modeChanged || videoChanged) {
        if (prev) state.errorSkipCount = 0;
        selectEmbed(p.embedVideoId, p.embedTitle, p.isPlaying);
      } else if (prev.isPlaying !== p.isPlaying) {
        setPlaying(p.isPlaying);
      } else if (!state.isEmbed || state.embedVideoId !== p.embedVideoId) {
        selectEmbed(p.embedVideoId, p.embedTitle, p.isPlaying);
      } else {
        state.embedTitle = p.embedTitle || '';
        updatePlayerUI();
      }
    } else if (modeChanged || prev.trackIndex !== p.trackIndex) {
      /* 플레이리스트 모드: list.txt 의 trackIndex */
      if (prev) state.errorSkipCount = 0;
      if (n > 0) {
        const target = HC.mod(p.trackIndex, n);
        if (!modeChanged && !state.isEmbed && state.playingIndex === target && force) {
          setPlaying(p.isPlaying);
        } else {
          selectTrack(p.trackIndex, p.isPlaying);
        }
      } else {
        state.isEmbed = false;
        state.embedVideoId = '';
        state.currentTrack = null;
        state.playingIndex = -1;
        state.shouldPlay = !!p.isPlaying;
        updatePlayerUI();
      }
    } else if (prev.isPlaying !== p.isPlaying) {
      setPlaying(p.isPlaying);
    } else if (n > 0 && (state.currentTrack === null || state.isEmbed)) {
      /* 목록은 늦게 로드됐는데 모드가 list 이고 아직 트랙이 없는 경우 */
      selectTrack(p.trackIndex, p.isPlaying);
    }

    if (prev && p.commandSeq !== prev.commandSeq && p.command === 'restart') {
      restartCurrent();
    }
    state.dbPlayer = Object.assign({}, p);
    state.prevDbPlayer = Object.assign({}, p);
  }

  function clearPlaybackTimers() {
    if (state.resumeTimer) { clearTimeout(state.resumeTimer); state.resumeTimer = null; }
    if (state.errorSkipTimer) { clearTimeout(state.errorSkipTimer); state.errorSkipTimer = null; }
  }

  function selectTrack(dbIndex, wantPlay) {
    if (!state.tracks.length) {
      state.shouldPlay = !!wantPlay;
      updatePlayerUI();
      return;
    }
    const idx = HC.mod(Number(dbIndex) || 0, state.tracks.length);
    const track = state.tracks[idx];
    state.isEmbed = false;
    state.embedVideoId = '';
    state.embedTitle = '';
    state.embedErrorCount = 0;
    state.playingIndex = idx;
    state.currentTrack = track;
    state.shouldPlay = !!wantPlay;
    state.ytState = -1;
    clearPlaybackTimers();
    state.resumeAttempts = 0;
    state.wd = null;

    /* 이전 소리 정지 */
    try {
      els.audio.pause();
      els.audio.removeAttribute('src');
      els.audio.load();
    } catch (_) {}
    if (state.ytReady && state.ytPlayer && typeof state.ytPlayer.pauseVideo === 'function') {
      try { state.ytPlayer.pauseVideo(); } catch (_) {}
    }

    updatePlayerUI();

    if (track.localFile) {
      /* list.txt 의 local_file 이 있으면 로컬 오디오 우선 (없으면 자동으로 YouTube 폴백) */
      state.usingLocal = true;
      state.pendingYt = null;
      try {
        els.audio.src = HC.musicUrl(state.season, track.localFile);
        els.audio.volume = HC.clamp(state.volume / 100, 0, 1);
        els.audio.load();
      } catch (_) {}
      if (state.shouldPlay) playLocal();
    } else {
      state.usingLocal = false;
      if (state.ytReady && state.ytPlayer) {
        loadYtTrack(track, state.shouldPlay);
      } else {
        state.pendingYt = { track: track, play: state.shouldPlay };
        if (state.shouldPlay) scheduleUnlockCheck();
        else hideUnlockBadge();
      }
    }
  }

  /* 단일 YouTube 임베드 모드: 한 영상만 계속 재생 (loop 은 state.dbPlayer.embedLoop) */
  function selectEmbed(videoId, title, wantPlay) {
    const id = HC.parseYouTubeVideoId(videoId) || HC.DEFAULT_EMBED_VIDEO_ID;
    state.isEmbed = true;
    state.embedVideoId = id;
    state.embedTitle = title || '';
    state.playingIndex = -1;
    state.currentTrack = null;
    state.shouldPlay = !!wantPlay;
    state.ytState = -1;
    state.errorSkipCount = 0;
    state.embedErrorCount = 0;
    clearPlaybackTimers();
    state.resumeAttempts = 0;
    state.wd = null;

    try {
      els.audio.pause();
      els.audio.removeAttribute('src');
      els.audio.load();
    } catch (_) {}
    if (state.ytReady && state.ytPlayer && typeof state.ytPlayer.pauseVideo === 'function') {
      try { state.ytPlayer.pauseVideo(); } catch (_) {}
    }

    state.usingLocal = false;
    updatePlayerUI();

    const fakeTrack = { youtubeId: id };
    if (state.ytReady && state.ytPlayer) {
      loadYtTrack(fakeTrack, state.shouldPlay);
    } else {
      state.pendingYt = { track: fakeTrack, play: state.shouldPlay };
      if (state.shouldPlay) scheduleUnlockCheck();
      else hideUnlockBadge();
    }
  }

  function currentVideoId() {
    if (state.isEmbed) return state.embedVideoId || '';
    return (state.currentTrack && state.currentTrack.youtubeId) || '';
  }

  function trackLabel() {
    if (state.isEmbed) return state.embedTitle || ('YouTube Embed (' + state.embedVideoId + ')');
    return (state.currentTrack && state.currentTrack.title) || '';
  }

  function loadYtTrack(track, wantPlay) {
    if (!state.ytPlayer) return;
    if (!track.youtubeId) { hideUnlockBadge(); return; }
    try {
      /* 곡 전환은 항상 loadVideoById — 자동재생 목록/추천에 맡기지 않음 */
      if (wantPlay) state.ytPlayer.loadVideoById(track.youtubeId);
      else state.ytPlayer.cueVideoById(track.youtubeId);
    } catch (err) {
      console.warn('[HC] YouTube load failed', err);
    }
    applyYtVolume();
    if (wantPlay) scheduleUnlockCheck();
    else hideUnlockBadge();
  }

  function playLocal() {
    const a = els.audio;
    a.volume = HC.clamp(state.volume / 100, 0, 1);
    let p = null;
    try { p = a.play(); } catch (_) {}
    if (p && typeof p.then === 'function') {
      p.then(function () { hideUnlockBadge(); }).catch(function (err) {
        if (err && err.name === 'NotAllowedError') scheduleUnlockCheck();
      });
    }
    scheduleUnlockCheck();
  }

  function setPlaying(wantPlay) {
    state.shouldPlay = !!wantPlay;
    if (state.shouldPlay) {
      /* 관리자/DB 가 다시 재생을 시키면 스킵·재시도 카운터를 초기화 */
      state.embedErrorCount = 0;
      state.errorSkipCount = 0;
    }
    updatePlayerUI();
    if (state.shouldPlay) {
      ensurePlaying();
    } else {
      hideUnlockBadge();
      clearPlaybackTimers();
      state.wd = null;
      if (state.usingLocal) {
        try { els.audio.pause(); } catch (_) {}
      } else if (state.ytReady && state.ytPlayer && typeof state.ytPlayer.pauseVideo === 'function') {
        try { state.ytPlayer.pauseVideo(); } catch (_) {}
      }
    }
  }

  function ensurePlaying() {
    if (state.isEmbed) {
      if (state.ytReady && state.ytPlayer) {
        if (state.embedVideoId && state.ytState !== 1) {
          try { state.ytPlayer.playVideo(); } catch (_) {}
        }
        scheduleUnlockCheck();
      } else if (state.pendingYt) {
        state.pendingYt.play = true;
      }
      return;
    }
    if (!state.tracks.length || state.playingIndex < 0) return;
    if (state.usingLocal) {
      if (els.audio.paused) playLocal();
    } else if (state.ytReady && state.ytPlayer) {
      if (state.currentTrack && state.currentTrack.youtubeId && state.ytState !== 1) {
        try { state.ytPlayer.playVideo(); } catch (_) {}
      }
      scheduleUnlockCheck();
    } else if (state.pendingYt) {
      state.pendingYt.play = true;
    }
  }

  function restartCurrent() {
    if (!state.isEmbed && (state.playingIndex < 0 || !state.currentTrack)) return;
    state.wd = null;
    if (state.usingLocal) {
      try { els.audio.currentTime = 0; } catch (_) {}
      if (state.shouldPlay) playLocal();
    } else if (state.ytReady && state.ytPlayer) {
      try {
        state.ytPlayer.seekTo(0, true);
        state.ytPlayer.playVideo();
      } catch (_) {}
      scheduleUnlockCheck();
    }
  }

  function fallbackToYouTube(track) {
    state.usingLocal = false;
    try {
      els.audio.pause();
      els.audio.removeAttribute('src');
      els.audio.load();
    } catch (_) {}
    if (state.ytReady && state.ytPlayer) loadYtTrack(track, state.shouldPlay);
    else state.pendingYt = { track: track, play: state.shouldPlay };
  }

  /* 곡이 끝나면 다음 곡으로 (전체 반복). 관리자로 로그인돼 있으면 DB에도 반영 */
  function advanceTrack(reason) {
    if (state.isEmbed) return;
    if (!state.tracks.length) return;
    if (reason !== 'skip') state.errorSkipCount = 0;
    const n = state.tracks.length;
    const cur = state.playingIndex < 0 ? 0 : state.playingIndex;
    const next = HC.mod(cur + 1, n);
    selectTrack(next, true);
    if (state.isAdmin) {
      writePlayerAsAdmin({ trackIndex: next, isPlaying: true, command: 'next' });
    }
  }

  /* ── 연속 재생 안전장치: 오류 스킵 · 워치독 · 일시정지 재개 ───────────── */
  function skipTrack(reason) {
    if (state.isEmbed) return; /* 임베드 모드는 onYtError/워치독이 자체 재시도 */
    const maxTries = Math.max(3, state.tracks.length || 3);
    state.errorSkipCount++;
    console.warn('[HC] skipping track (' + reason + ') ' + (state.playingIndex + 1) + '/' + (state.tracks.length || 0) + ':',
      state.currentTrack && state.currentTrack.title);
    if (state.errorSkipCount >= maxTries) {
      /* 모든 곡이 실패 → 무한 스킵 루프를 멈추고 안내 */
      state.shouldPlay = false;
      updatePlayerUI();
      HC.toast('YouTube에서 재생할 수 있는 곡이 없어요. 잠시 후 다시 시도해 주세요.', 'err');
      return;
    }
    advanceTrack('skip');
  }

  function onYtError(code) {
    if (state.usingLocal) return;
    if (state.errorSkipTimer) { clearTimeout(state.errorSkipTimer); state.errorSkipTimer = null; }
    console.warn('[HC] YouTube error ' + code + ' — skipping track ' + (state.playingIndex + 1) + ':',
      state.currentTrack && state.currentTrack.title);
    if (!state.shouldPlay) return; /* 관리자가 일시정지한 상태면 유지 */
    if (state.isEmbed) {
      /* 임베드 모드: 같은 영상을 몇 번 재시도한 뒤 포기 */
      state.embedErrorCount++;
      if (state.embedErrorCount > 3) {
        state.shouldPlay = false;
        updatePlayerUI();
        HC.toast('임베드 영상을 재생할 수 없어요. 주소를 확인해 주세요.', 'err');
        return;
      }
      HC.toast('임베드 영상을 다시 재생해 볼게요… (' + state.embedErrorCount + '/3)', 'info');
      state.errorSkipTimer = setTimeout(function () {
        state.errorSkipTimer = null;
        if (!state.isEmbed || !state.shouldPlay) return;
        state.wd = null;
        loadYtTrack({ youtubeId: state.embedVideoId }, true);
      }, TIMING.errorDelayMs);
      return;
    }
    HC.toast('재생할 수 없는 곡(' + (state.playingIndex + 1) + '번)이라 다음 곡으로 넘어가요.', 'info');
    state.errorSkipTimer = setTimeout(function () {
      state.errorSkipTimer = null;
      if (state.usingLocal || !state.shouldPlay) return;
      skipTrack('error ' + code);
    }, TIMING.errorDelayMs);
  }

  function scheduleResumeFromPause() {
    if (!state.shouldPlay || state.usingLocal || !state.ytReady || !state.ytPlayer) return;
    if (state.resumeTimer) return;
    if (state.resumeAttempts >= 3) { scheduleUnlockCheck(); return; }
    state.resumeAttempts++;
    const attempt = state.resumeAttempts;
    state.resumeTimer = setTimeout(function () {
      state.resumeTimer = null;
      if (!state.shouldPlay || state.usingLocal || state.ytState !== 2) return;
      console.warn('[HC] YouTube paused while it should be playing — resuming (attempt ' + attempt + '/3)');
      try { state.ytPlayer.playVideo(); } catch (_) {}
      setTimeout(function () {
        if (state.shouldPlay && !state.usingLocal && state.ytState === 2) scheduleResumeFromPause();
      }, 900);
    }, TIMING.resumeBaseMs * attempt);
  }

  function ytCurrentTime() {
    if (!state.ytPlayer || typeof state.ytPlayer.getCurrentTime !== 'function') return -1;
    try {
      const t = Number(state.ytPlayer.getCurrentTime());
      return Number.isFinite(t) ? t : -1;
    } catch (_) {
      return -1;
    }
  }

  function handleStuck(reason) {
    const wd = state.wd;
    if (!wd) return;
    const now = Date.now();
    if (!wd.retried) {
      wd.retried = true;
      wd.retryAt = now;
      console.warn('[HC] player stuck (' + reason + ') — retrying playVideo() once:', trackLabel());
      try { state.ytPlayer.playVideo(); } catch (_) {}
      return;
    }
    if (now - wd.retryAt > TIMING.retryGraceMs) {
      console.warn('[HC] still stuck after retry — ' + reason);
      state.wd = null;
      if (state.isEmbed) {
        /* 임베드 모드: 같은 영상을 다시 불러오기 (최대 3회) */
        state.embedErrorCount++;
        if (state.embedErrorCount > 3) {
          state.shouldPlay = false;
          updatePlayerUI();
          HC.toast('임베드 영상이 계속 멈춰 있어요. 주소를 확인해 주세요.', 'err');
          return;
        }
        console.warn('[HC] embed still stuck — reloading embed (' + state.embedErrorCount + '/3):', state.embedVideoId);
        loadYtTrack({ youtubeId: state.embedVideoId }, true);
      } else {
        skipTrack('watchdog: ' + reason);
      }
    }
  }

  function tickWatchdog() {
    if (!state.shouldPlay || state.usingLocal || !state.audioUnlocked || !state.ytReady || !state.ytPlayer || (!state.currentTrack && !state.isEmbed)) {
      state.wd = null;
      return;
    }
    const now = Date.now();
    const key = state.season + '|' + (state.isEmbed ? 'embed' : 'list') + '|' + state.playingIndex + '|' + currentVideoId();
    if (!state.wd || state.wd.key !== key) {
      state.wd = { key: key, stuckSince: 0, retried: false, retryAt: 0, lastTime: -1, lastMoveAt: now };
    }
    const wd = state.wd;
    const s = state.ytState;
    const cur = ytCurrentTime();

    if (s === 1) {
      /* PLAYING: currentTime 이 실제로 흐르는지 확인 */
      if (cur >= 0 && cur > wd.lastTime + 0.05) {
        wd.lastTime = cur;
        wd.lastMoveAt = now;
        wd.stuckSince = 0;
        wd.retried = false;
        if (cur >= 3 && state.errorSkipCount > 0) state.errorSkipCount = 0;
        if (cur >= 3 && state.embedErrorCount > 0) state.embedErrorCount = 0;
        return;
      }
      if (now - wd.lastMoveAt > TIMING.stuckMs) handleStuck('state playing but currentTime stalled');
      return;
    }
    if (s === -1 || s === 3 || s === 5) { /* UNSTARTED / BUFFERING / CUED */
      if (!wd.stuckSince) wd.stuckSince = now;
      if (now - wd.stuckSince > TIMING.stuckMs) handleStuck('state stuck (' + s + ')');
      return;
    }
    if (s === 2) { /* PAUSED while it should be playing */
      scheduleResumeFromPause();
      return;
    }
    if (!wd.stuckSince) wd.stuckSince = now;
    if (now - wd.stuckSince > TIMING.stuckMs) handleStuck('state ' + s);
  }

  /* ── 자동재생 잠금 안내 ──────────────────────────────────────────────── */
  function scheduleUnlockCheck() {
    clearTimeout(state.unlockTimer);
    state.unlockTimer = setTimeout(function () {
      if (!state.shouldPlay) { hideUnlockBadge(); return; }
      if (state.audioUnlocked && !isActuallyPlaying()) return; /* 재생 중 멈춤은 워치독이 처리 */
      if (!isActuallyPlaying()) showUnlockBadge();
    }, 1500);
  }
  function isActuallyPlaying() {
    if (state.usingLocal) return !els.audio.paused && !els.audio.ended;
    return state.ytState === 1;
  }
  function showUnlockBadge() { els.unlockBadge.hidden = false; }
  function hideUnlockBadge() {
    els.unlockBadge.hidden = true;
    clearTimeout(state.unlockTimer);
  }

  /* ── UI ───────────────────────────────────────────────────────────────── */
  function updatePlayerUI() {
    const track = state.currentTrack;
    const n = state.tracks.length;
    const idx = state.playingIndex >= 0 ? state.playingIndex : 0;
    if (state.isEmbed) {
      const title = state.embedTitle || ('YouTube Embed (' + state.embedVideoId + ')');
      els.npTitle.textContent = title;
      els.npArtist.textContent = 'YouTube 임베드 · ' + state.embedVideoId;
      els.pdTitle.textContent = title;
      els.pdSub.textContent = 'YouTube 임베드 · ' + state.embedVideoId;
    } else if (track) {
      const sp = HC.splitTrackTitle(track.title);
      els.npTitle.textContent = sp.song || track.title;
      els.npArtist.textContent = (sp.artist ? sp.artist + ' · ' : '') + (track.duration || '') + (n ? ' · ' + (idx + 1) + ' / ' + n : '');
      els.pdTitle.textContent = sp.song || track.title;
      els.pdSub.textContent = (sp.artist || '') + (track.duration ? ' · ' + track.duration : '');
    } else if (state.season) {
      els.npTitle.textContent = 'Holiday-Celebrate';
      els.npArtist.textContent = state.assetsSeason === state.season ? '재생 중인 곡이 없어요' : '음악을 불러오는 중…';
      els.pdTitle.textContent = '—';
      els.pdSub.textContent = '—';
    }
    const playing = !!state.shouldPlay;
    els.btnPlay.textContent = playing ? '⏸' : '▶';
    els.btnPlay.setAttribute('aria-label', playing ? '일시정지' : '재생');
    document.body.classList.toggle('is-paused', !playing);
  }

  function applyVolume(v) {
    const val = Math.round(HC.clamp(Number(v) || 0, 0, 100));
    state.volume = val;
    try { els.audio.volume = HC.clamp(val / 100, 0, 1); } catch (_) {}
    applyYtVolume();
    const slider = els.volSlider;
    if (Number(slider.value) !== val) slider.value = String(val);
    slider.style.setProperty('--vol', val + '%');
    els.volVal.textContent = String(val);
  }

  function applyYtVolume() {
    if (state.ytReady && state.ytPlayer && typeof state.ytPlayer.setVolume === 'function') {
      try { state.ytPlayer.setVolume(Math.round(state.volume)); } catch (_) {}
    }
  }

  /* ── 관리자 인증 시 DB 에 기록 (리퀴드 글래스 플레이어 버튼) ─────────── */
  function writePlayerAsAdmin(patch) {
    const p = state.dbPlayer || HC.defaultSettings().player;
    const sliderVal = Number(els.volSlider.value);
    const next = {
      trackIndex: patch.trackIndex !== undefined ? patch.trackIndex : (Number(p.trackIndex) || 0),
      isPlaying: patch.isPlaying !== undefined ? !!patch.isPlaying : !!p.isPlaying,
      volume: Math.round(HC.clamp(Number.isFinite(sliderVal) ? sliderVal : state.volume, 0, 100)),
      command: patch.command !== undefined ? patch.command : (p.command || ''),
      commandSeq: patch.commandSeq !== undefined ? patch.commandSeq : (Number(p.commandSeq) || 0) + 1,
      updatedAt: Date.now(),
      mode: p.mode === 'embed' ? 'embed' : 'list',
      embedVideoId: p.embedVideoId || HC.DEFAULT_EMBED_VIDEO_ID,
      embedTitle: p.embedTitle || '',
      embedLoop: p.embedLoop !== false,
    };
    state.db.ref('settings/player').update(next).catch(function (err) {
      console.warn('[HC] player write failed', err);
    });
  }

  const persistVolumeDebounced = HC.debounce(function (v) {
    if (!state.isAdmin) return;
    state.db.ref('settings/player').update({ volume: Math.round(v), updatedAt: Date.now() }).catch(function () {});
  }, 220);

  function control(cmd) {
    const n = state.tracks.length;
    if (state.isEmbed) {
      /* 임베드 모드: 재생/일시정지 · (관리자면) DB 반영. 이전/ 다음은 플레이리스트 전용 */
      if (cmd !== 'toggle') return;
      if (state.isAdmin) {
        const p = state.dbPlayer || HC.defaultSettings().player;
        const np = !p.isPlaying;
        writePlayerAsAdmin({ isPlaying: np, command: np ? 'play' : 'pause' });
      } else {
        setPlaying(!state.shouldPlay);
        if (!state.localHintShown) {
          state.localHintShown = true;
          HC.toast('이 화면에서만 조절돼요 · 전체 반영은 admin에서', 'info');
        }
      }
      return;
    }
    if (!n) return;
    if (state.isAdmin) {
      const p = state.dbPlayer || HC.defaultSettings().player;
      const dbIdx = HC.mod(Number(p.trackIndex) || 0, n);
      if (cmd === 'next') writePlayerAsAdmin({ trackIndex: HC.mod(dbIdx + 1, n), isPlaying: true, command: 'next' });
      else if (cmd === 'prev') writePlayerAsAdmin({ trackIndex: HC.mod(dbIdx - 1, n), isPlaying: true, command: 'prev' });
      else if (cmd === 'toggle') {
        const np = !p.isPlaying;
        writePlayerAsAdmin({ isPlaying: np, command: np ? 'play' : 'pause' });
      }
      return;
    }
    /* 관리자 로그인이 아니면 이 화면에서만 로컬 조작 (DB 는 건드리지 않음) */
    if (cmd === 'next') selectTrack(HC.mod(state.playingIndex + 1, n), true);
    else if (cmd === 'prev') selectTrack(HC.mod(state.playingIndex - 1, n), true);
    else if (cmd === 'toggle') setPlaying(!state.shouldPlay);
    if (!state.localHintShown) {
      state.localHintShown = true;
      HC.toast('이 화면에서만 조절돼요 · 전체 반영은 admin에서', 'info');
    }
  }

  /* ── YouTube IFrame Player API ────────────────────────────────────────── */
  function loadYouTubeApi() {
    if (window.YT && typeof window.YT.Player === 'function') { onYouTubeReady(); return; }
    window.onYouTubeIframeAPIReady = function () { onYouTubeReady(); };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.onerror = function () { console.warn('[HC] YouTube IFrame API load failed'); };
    document.head.appendChild(tag);
  }

  function onYouTubeReady() {
    if (state.ytPlayer) return;
    if (!window.YT || typeof window.YT.Player !== 'function') return;
    const playerVars = {
      autoplay: 1,
      controls: 0,
      rel: 0,
      modestbranding: 1,
      playsinline: 1,
      disablekb: 1,
      fs: 0,
      iv_load_policy: 3,
    };
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      playerVars.origin = window.location.origin;
    }
    state.ytPlayer = new window.YT.Player('ytMount', {
      width: 220,
      height: 124,
      playerVars: playerVars,
      events: {
        onReady: function () {
          state.ytReady = true;
          applyYtVolume();
          const pend = state.pendingYt;
          state.pendingYt = null;
          if (pend && pend.track) loadYtTrack(pend.track, pend.play);
        },
        onStateChange: function (ev) {
          const s = ev && typeof ev.data === 'number' ? ev.data : -1;
          state.ytState = s;
          if (s === 1) { /* PLAYING */
            state.audioUnlocked = true;
            state.resumeAttempts = 0;
            if (state.resumeTimer) { clearTimeout(state.resumeTimer); state.resumeTimer = null; }
            if (state.wd) { state.wd.stuckSince = 0; state.wd.retried = false; state.wd.lastMoveAt = Date.now(); }
            hideUnlockBadge();
          }
          if (s === 0) { /* ENDED */
            if (state.usingLocal || !state.shouldPlay) return;
            if (state.isEmbed) {
              /* 임베드 모드: embedLoop 이면 같은 영상을 처음부터 다시 재생, 아니면 정지 */
              if (state.dbPlayer.embedLoop !== false) {
                state.wd = null;
                state.errorSkipCount = 0;
                state.embedErrorCount = 0;
                loadYtTrack({ youtubeId: state.embedVideoId }, true);
              } else {
                state.shouldPlay = false;
                updatePlayerUI();
                if (state.isAdmin) writePlayerAsAdmin({ isPlaying: false, command: 'pause' });
              }
              return;
            }
            /* 플레이리스트: 다음 곡을 loadVideoById 로 직접 재생 */
            advanceTrack('ended');
          }
          if (s === 2 && state.shouldPlay && !state.usingLocal) { /* PAUSED (의도치 않음) */
            scheduleResumeFromPause();
          }
        },
        onError: function (ev) {
          onYtError(ev && ev.data);
        },
      },
    });
  }

  /* ── 학생 메모 말풍선 ─────────────────────────────────────────────────── */
  function pickColumn() {
    return els.notesLeft.childElementCount <= els.notesRight.childElementCount ? els.notesLeft : els.notesRight;
  }

  function trimColumn(col) {
    while (col.childElementCount > 4) {
      const first = col.firstElementChild;
      if (!first) break;
      const id = first.getAttribute('data-id');
      first.remove();
      if (id && state.noteEls.get(id) === first) state.noteEls.delete(id);
    }
  }

  function addBubble(id, note, isNew) {
    if (state.noteEls.has(id)) { updateBubble(id, note); return; }
    const col = pickColumn();
    const el = document.createElement('div');
    el.className = 'note-bubble ' + (isNew ? 'pop-in' : 'settle-in');
    el.setAttribute('data-id', id);
    el.style.setProperty('--tilt', (Math.random() * 3 - 1.5).toFixed(2) + 'deg');
    const t = document.createElement('div');
    t.className = 'nb-text';
    t.textContent = String(note.text || '');
    const n = document.createElement('div');
    n.className = 'nb-name';
    n.textContent = '— ' + String(note.name || '');
    el.appendChild(t);
    el.appendChild(n);
    col.appendChild(el);
    trimColumn(col);
    state.noteEls.set(id, el);
  }

  function updateBubble(id, note) {
    const el = state.noteEls.get(id);
    if (!el) return;
    const t = el.querySelector('.nb-text');
    if (t) t.textContent = String(note.text || '');
    const n = el.querySelector('.nb-name');
    if (n) n.textContent = '— ' + String(note.name || '');
  }

  function removeBubble(id) {
    const el = state.noteEls.get(id);
    if (!el) return;
    state.noteEls.delete(id);
    el.classList.remove('pop-in', 'settle-in');
    el.classList.add('leaving');
    setTimeout(function () { el.remove(); }, 340);
  }

  function bindSeasonListeners(season) {
    state.seasonQueries.forEach(function (q) { try { q.off(); } catch (_) {} });
    state.seasonQueries = [];
    state.notesMap = new Map();
    state.noteEls = new Map();
    state.initialNoteIds = new Set();
    state.notesReady = false;
    els.notesLeft.innerHTML = '';
    els.notesRight.innerHTML = '';

    const notesQuery = state.db.ref('notes/' + season).orderByChild('createdAt').limitToLast(30);

    notesQuery.once('value').then(function (snap) {
      if (state.season !== season) return;
      const list = [];
      snap.forEach(function (ch) {
        state.initialNoteIds.add(ch.key);
        const v = ch.val();
        if (v && typeof v === 'object') {
          state.notesMap.set(ch.key, v);
          list.push({ id: ch.key, note: v });
        }
      });
      list.sort(function (a, b) { return (a.note.createdAt || 0) - (b.note.createdAt || 0); });
      const active = list.filter(function (x) { return x.note.deleted !== true; }).slice(-8);
      active.forEach(function (x) { addBubble(x.id, x.note, false); });
      state.notesReady = true;
    }).catch(function () { state.notesReady = true; });

    const onAdded = function (snap) {
      if (state.season !== season) return;
      const note = snap.val();
      if (!note || typeof note !== 'object') return;
      state.notesMap.set(snap.key, note);
      const known = state.initialNoteIds.has(snap.key);
      state.initialNoteIds.add(snap.key);
      if (known || note.deleted === true) return;
      if (!state.notesReady) return;
      addBubble(snap.key, note, true);
      state.sound.pop();
    };
    const onChanged = function (snap) {
      if (state.season !== season) return;
      const note = snap.val();
      if (!note || typeof note !== 'object') return;
      state.notesMap.set(snap.key, note);
      if (note.deleted === true) removeBubble(snap.key);
      else if (state.noteEls.has(snap.key)) updateBubble(snap.key, note);
      else addBubble(snap.key, note, false);
    };
    const onRemoved = function (snap) {
      if (state.season !== season) return;
      state.notesMap.delete(snap.key);
      removeBubble(snap.key);
    };

    notesQuery.on('child_added', onAdded);
    notesQuery.on('child_changed', onChanged);
    notesQuery.on('child_removed', onRemoved);
    state.seasonQueries.push(notesQuery);

    /* 이모지: 접속 직전 1.5초 안에 들어온 것까지는 보여 주고, 이후 것도 실시간 */
    const emojiQuery = state.db.ref('emojis/' + season).orderByChild('createdAt').startAt(Date.now() - 1500);
    const onEmoji = function (snap) {
      if (state.season !== season) return;
      const v = snap.val();
      if (!v || v.deleted === true) return;
      spawnEmoji(v.emoji);
    };
    emojiQuery.on('child_added', onEmoji);
    state.seasonQueries.push(emojiQuery);
  }

  /* ── 떠오르는 이모지 ──────────────────────────────────────────────────── */
  function spawnEmoji(emoji) {
    if (typeof emoji !== 'string' || !emoji) return;
    const field = els.emojiField;
    while (field.childElementCount >= 48) field.firstElementChild.remove();

    const el = document.createElement('span');
    el.className = 'float-emoji';
    el.textContent = emoji.slice(0, 8);
    const size = 34 + Math.random() * 30;
    const left = 4 + Math.random() * 90;
    const sway = (Math.random() * 2 - 1) * 80;
    const rise = window.innerHeight + 160;
    const dur = 5200 + Math.random() * 2600;
    const rot = (Math.random() * 2 - 1) * 28;

    el.style.left = left + 'vw';
    el.style.fontSize = size.toFixed(0) + 'px';
    field.appendChild(el);

    let anim = null;
    if (typeof el.animate === 'function') {
      anim = el.animate([
        { transform: 'translate3d(0, 0, 0) rotate(0deg) scale(0.7)', opacity: 0 },
        { transform: 'translate3d(' + (sway * 0.35) + 'px, ' + (-rise * 0.16) + 'px, 0) rotate(' + (rot * 0.3) + 'deg) scale(1)', opacity: 1, offset: 0.12 },
        { transform: 'translate3d(' + (-sway * 0.5) + 'px, ' + (-rise * 0.45) + 'px, 0) rotate(' + (-rot * 0.4) + 'deg) scale(1)', opacity: 1, offset: 0.45 },
        { transform: 'translate3d(' + (sway * 0.6) + 'px, ' + (-rise * 0.75) + 'px, 0) rotate(' + (rot * 0.6) + 'deg) scale(1)', opacity: 1, offset: 0.75 },
        { transform: 'translate3d(' + (sway * 0.1) + 'px, ' + (-rise) + 'px, 0) rotate(' + rot + 'deg) scale(0.92)', opacity: 0 },
      ], { duration: dur, easing: 'linear' });
    }
    const cleanup = function () { el.remove(); };
    if (anim && anim.finished && typeof anim.finished.then === 'function') {
      anim.finished.then(cleanup).catch(cleanup);
    } else {
      setTimeout(cleanup, dur + 100);
    }
  }

  /* ── 부트 ─────────────────────────────────────────────────────────────── */
  function boot() {
    if (!HC.initFirebase()) {
      els.npTitle.textContent = 'Firebase에 연결할 수 없어요';
      els.npArtist.textContent = 'firebase-config.js 와 인터넷 연결을 확인해 주세요';
      els.pdTitle.textContent = '오프라인';
      return;
    }
    state.db = HC.db;

    const onGesture = function () {
      state.audioUnlocked = true;
      state.sound.unlock();
      hideUnlockBadge();
      if (state.shouldPlay) ensurePlaying();
    };
    document.addEventListener('pointerdown', onGesture, { passive: true });
    document.addEventListener('keydown', onGesture);
    els.unlockBadge.addEventListener('click', onGesture);

    els.volSlider.addEventListener('input', function () {
      const v = Number(els.volSlider.value);
      applyVolume(v);
      persistVolumeDebounced(v);
    });

    els.btnPrev.addEventListener('click', function () { control('prev'); });
    els.btnPlay.addEventListener('click', function () { control('toggle'); });
    els.btnNext.addEventListener('click', function () { control('next'); });

    els.audio.addEventListener('ended', function () { if (state.usingLocal) advanceTrack('ended'); });
    els.audio.addEventListener('playing', function () { state.errorSkipCount = 0; hideUnlockBadge(); });
    els.audio.addEventListener('error', function () {
      if (!state.usingLocal || !state.currentTrack) return;
      if (state.currentTrack.youtubeId) fallbackToYouTube(state.currentTrack);
    });

    /* 같은 브라우저에서 /admin 로그인 시 이 화면도 관리자 권한으로 DB 에 기록 */
    if (HC.auth && typeof HC.auth.onAuthStateChanged === 'function') {
      HC.auth.onAuthStateChanged(function (user) {
        state.uid = user ? user.uid : null;
        if (!user) { state.isAdmin = false; return; }
        HC.isAdminRole(user.uid).then(function (ok) { state.isAdmin = ok; });
      });
    }

    loadYouTubeApi();
    state.wdTimer = setInterval(tickWatchdog, TIMING.tickMs);

    state.db.ref('settings').on('value', function (snap) {
      handleSettings(snap.val());
    });
  }

  boot();
})();
