/* ==========================================================================
   Holiday-Celebrate — js/front.js
   전자칠판(front/index.html): 배경 크로스페이드 · YouTube/로컬 음악 재생 ·
   학생 메모 말풍선(팝 사운드) · 떠오르는 이모지 · 리퀴드 글래스 플레이어

   YouTube 연속 재생(개입 없는 교실 재생) 안전장치:
   - 곡이 끝나면(ENDED) loadVideoById 로 다음 곡을 직접 재생 (자동재생 목록/추천 UI 안 씀)
   - 영구 재생 불가 오류(100/101/150 등)만 500ms 뒤 다음 곡으로 자동 스킵 (전곡 실패 시 무한 루프 방지)
   - 일시 오류(HTML5 오류 5 · 오프라인)는 스킵·보고하지 않고 같은 곡을 저장된 위치(lastPlayTime)부터
     최대 3회 부드럽게 다시 불러온다 (1.5s → 3s → 6s 백오프, 3초 이상 전진하면 카운터 초기화)
   - 워치독: 네트워크가 느리거나 CPU 가 낮아 버퍼링(BUFFERING)되거나 재생 중 currentTime 이 멈춰도
     절대 스킵하지 않는다 — 백그라운드 탭(document.hidden)·오프라인 동안은 판정을 멈추고,
     필요하면 playVideo() 를 지수 백오프로 부드럽게 재촉만 한다. 시작 전(UNSTARTED/CUED)에는
     같은 영상을 한 번 다시 불러오기만 한다
   - window offline/online: 오프라인 동안 오류 스킵·워치독을 완전히 멈추고, 다시 온라인이 되면
     같은 곡을 lastPlayTime 위치에서 자동으로 이어 재생
   - youtube iframe 은 최소 안전 크기 200×200 · opacity 0.001(화면에 안 보이지만 재생은 유지) ·
     suggestedQuality 'tiny' / setPlaybackQuality('tiny') 로 화질·디코딩 부담을 낮추는 best-effort 힌트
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
    notesField: $('#notesField'),
    frontCenter: $('#frontCenter'),
    npEq: $('.np-eq'),
    frontPausedStack: $('#frontPausedStack'),
    frontNotesPaused: $('#frontNotesPaused'),
    frontNotesPausedText: $('#frontNotesPausedText'),
    frontMusicPaused: $('#frontMusicPaused'),
    frontMusicPausedText: $('#frontMusicPausedText'),
    frontEmojisPaused: $('#frontEmojisPaused'),
    frontEmojisPausedText: $('#frontEmojisPausedText'),
    emojiField: $('#emojiField'),
    npTitle: $('#npTitle'),
    npArtist: $('#npArtist'),
    unlockBadge: $('#unlockBadge'),
    playerDock: $('#playerDock'),
    bgNextBtn: $('#bgNextBtn'),
    pdTitle: $('#pdTitle'),
    pdSub: $('#pdSub'),
    btnPrev: $('#btnPrev'),
    btnPlay: $('#btnPlay'),
    btnNext: $('#btnNext'),
    volSlider: $('#volSlider'),
    volVal: $('#volVal'),
    syncBtn: $('#syncBtn'),
    audio: $('#localAudio'),
    qrCard: $('#qrCard'),
    qrCodeBox: $('#qrCodeBox'),
    qrUrl: $('#qrUrl'),
    tvLiveBadge: $('#tvLiveBadge'),
  };

  /* 타이밍 상수 (테스트에서 window.HC_FRONT_TIMINGS 로 줄여서 검증) */
  const TIMING = Object.assign({
    tickMs: 2000,       /* 워치독 점검 주기 */
    stuckMs: 14000,     /* 이 시간 이상 currentTime 이 멈춰 있으면 부드럽게 playVideo() 재촉 (스킵 안 함) */
    retryGraceMs: 8000, /* (임베드 전용) playVideo() 재시도 후 이만큼 더 멈추면 같은 임베드 영상 재로드 */
    bufferNudgeMs: 25000, /* BUFFERING(3) 이 이만큼 이어지면 playVideo() 를 부드럽게 재촉 (절대 스킵 안 함) */
    startReloadMs: 20000, /* UNSTARTED(-1)/CUED(5) 가 이만큼 이어지면 같은 영상을 한 번 다시 불러오기 (스킵 안 함) */
    transientRetryMs: [1500, 3000, 6000], /* 일시 오류(코드 5 등) 같은 곡 재시도 간격 — 최대 3회 */
    errorDelayMs: 500,  /* onError 후 다음 곡으로 넘어가기 전 짧은 여유 */
    resumeBaseMs: 600,  /* PAUSED 자동 재개 간격 기준 */
    scrollPauseMs: 1300,     /* 자동 스크롤이 위/아래 끝에 닿은 뒤 쉬는 시간 */
    scrollUserPauseMs: 2800, /* 사용자가 직접 드래그·휠·터치한 뒤 자동 스크롤이 쉬는 시간 */
  }, window.HC_FRONT_TIMINGS || {});

  const NOTES_QUERY_LIMIT = 120;  /* DB 에서 읽어오는 최근 메모 수 */
  const MAX_ACTIVE_NOTES = 60;    /* 전자칠판에 동시에 표시하는 활성 메모 상한 (스크롤 가능 · lowPowerMode false) */
  const MAX_FLOAT_EMOJIS = 48;    /* 기본 동시 떠오르는 이모지 상한 (lowPowerMode false) */
  const NOTE_SCROLL_EDGE = 0.5;   /* 스크롤 끝 도달 판정 여유(px) */
  const NOTE_SCROLL_MIN_OVERFLOW = 2; /* 이 이상 넘칠 때만 스크롤 가능으로 판정 */

  const state = {
    db: null,
    settings: HC.defaultSettings(),
    season: null,
    seasonToken: 0,
    seasonQueries: [],
    seasonTracks: [],   /* christmas/song/list.txt (기본 플레이리스트) */
    tracks: [],         /* 현재 모드의 실제 재생 목록 (list: seasonTracks · mylist: 활성 플리 곡) */
    /* 커스텀 플리 (mode === 'mylist', list/{playlistId}) */
    playlistId: '',
    playlistListener: null,
    playlistLoaded: false,
    playlistMissing: false,
    playlistDeleted: false,
    playlistName: '',
    playlistTracks: [],
    manifest: { season: null, default: '0.png', files: ['0.png'] },
    assetsSeason: null,
    bgIndex: -1,
    bgToken: 0,
    bgReleaseTimer: null,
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
    adminErrorSkipCount: 0, /* 관리자(로그인) /front 의 서버 오류 스킵 연속 횟수 (무한 루프 방지) */
    adminSkipBusy: false,
    reportedErrors: {},     /* playerErrorReports 중복 방지 — 세션 내 (season|trackIndex) 당 1회 */
    resumeAttempts: 0,
    resumeTimer: null,
    wd: null,
    wdTimer: null,
    /* 네트워크·성능 무관 이어재생 */
    lastPlayTime: 0,            /* 마지막으로 실제 재생이 흐르던 위치(초) — 오류/오프라인/버퍼링 후 이어서 재생 */
    transientRetryCount: 0,     /* 일시 오류(코드 5 등) 같은 곡 재시도 횟수 (최대 3) */
    transientRetryTimer: null,
    transientBaseTime: -1,      /* 재시도 후 재생이 이 지점 +3초 이상 전진하면 재시도 카운터 초기화 */
    startReloads: 0,            /* 시작 전(UNSTARTED/CUED) 같은 영상 재로드 횟수 — 곡당 1회 */
    pendingOnlineResume: false, /* 오프라인 중 오류로 중단 → online 이벤트 때 이어서 재생 예정 */
    /* DB 동기화 — dbPlayer/prevDbPlayer 는 서버 settings/player 스냅샷 */
    dbPlayer: { trackIndex: 0, isPlaying: false, volume: 70, command: '', commandSeq: 0 },
    prevDbPlayer: null,
    /* 로컬 개별 조절 (전자칠판은 Firebase settings/* 에 절대 쓰지 않는다) */
    playerOverride: false,
    bgOverride: false,
    serverBgIndex: null,
    /* 메모 */
    notesMap: new Map(),
    noteEls: new Map(),
    initialNoteIds: new Set(),
    notesReady: false,
    /* 메모 스크롤 (수동 슬라이드 + 자동 위↔아래 왕복) */
    noteScroll: {
      raf: null, lastTs: 0, dir: 1, pauseUntil: 0, userUntil: 0,
      /* 열마다 소수 픽셀 위치 누적기(권위 있는 위치) — pos: 위치, applied: 마지막으로 DOM 에 쓴 정수 px */
      cols: [{ pos: 0, applied: 0, init: false }, { pos: 0, applied: 0, init: false }],
      dragging: false, dragCol: null, dragPointer: null, dragStartY: 0, dragStartPos: 0,
      touchActive: false,
    },
    /* QR 코드 */
    qrUrl: '',
    qrFailed: false,
    /* 기타 */
    isAdmin: false,
    uid: null,
    /* 역할: roles/{uid} === 'admin' | 'subadmin' | 'tv' | null */
    role: null,
    /* TV 계정 실시간 연동: settings/frontControls/tvLiveSync (tv 계정만 구독) */
    tvLiveSync: false,
    tvRef: null,
    tvCb: null,
    unlockTimer: null,
    localHintShown: false,
    frontControlsLocked: false,
    /* 저사양 모드 (4GB RAM 최적화): settings/frontControls/lowPowerMode + lowPowerOptions */
    lowPowerMode: false,
    lowPowerOptions: HC.normalizeLowPowerOptions(null),
    /* 전체화면 임베드 배경 모드 (settings/frontControls/fullscreenEmbedBg) */
    fullscreenEmbedBg: false,
    fsEmbedActive: false,
    ytErrored: false, /* onYtError 이후 오류 화면일 때는 전체화면 배경으로 내보내지 않는다 */
    /* 강제 실시간 연동 고정 (settings/sync.forceLocked) */
    forceLocked: false,
    /* 학생·전자칠판 기능 제어 (settings/clientFeatures) */
    frontMusicPaused: false,
    musicPausedWanted: null,
    frontNotesPaused: false,
    frontEmojisPaused: false,
    /* 관리자 ‘모든 화면 실시간 강제 연동’ 신호 (settings/sync.seq) */
    forceSyncInit: false,
    lastSeenForceSyncSeq: 0,
    sound: HC.createSoundKit(),
  };

  /* ── TV 계정 실시간 연동 (roles/{uid} === 'tv') ────────────────────────────
     Admin 이 settings/frontControls/tvLiveSync 를 켜면(=== true) TV 계정 /front 가
     재생·음량·다음 배경 조작을 Firebase(settings/player · settings/background)에 직접 써서
     모든 전자칠판·학생 화면이 그 TV 를 실시간으로 따라가게 한다. 끄면 일반 로컬 전용 /front 처럼
     아무 설정에도 쓰지 않는다 (규칙도 tv 는 tvLiveSync === true 일 때만 허용). */
  function isTvRole() { return state.role === 'tv'; }
  function isTvActive() { return state.role === 'tv' && state.tvLiveSync === true; }
  function isTvLocalOnly() { return state.role === 'tv' && state.tvLiveSync !== true; }

  function applyTvUi() {
    const on = isTvActive();
    document.body.classList.toggle('tv-live-active', on);
    if (els.tvLiveBadge) {
      els.tvLiveBadge.hidden = !on;
      els.tvLiveBadge.setAttribute('aria-hidden', String(!on));
    }
    /* TV 실시간 연동 중에는 강제 실시간 연동 고정(forceLocked)을 적용하지 않는다 (TV 가 연동을 이끈다).
       단, 음악·볼륨 잠금(locked) · 다음 배경 허용(allowBackgroundNext)은 TV 에도 동일하게 적용된다. */
    document.body.classList.toggle('force-sync-locked', state.forceLocked && !on);
    applyFrontControlsLock(state.settings.frontControls && state.settings.frontControls.locked === true);
    applyBackgroundNextButton();
    updateSyncButton();
  }

  function writeTvVolumeDebounced(v) {
    if (!isTvActive()) return; /* TV 실시간 연동 중에만 서버에 쓴다 (dock 이 locked 로 숨겨져 있어도 규칙은 허용) */
    const p = state.dbPlayer || {};
    const patch = { volume: Math.round(v), updatedAt: HC.serverTimestamp(), lastAdvanceBy: 'tv' };
    if (!(Number(p.startedAt) > 0)) patch.startedAt = HC.serverTimestamp();
    try {
      const req = state.db.ref('settings/player').update(patch);
      if (req && typeof req.catch === 'function') req.catch(function () {});
    } catch (_) {}
  }
  const writeTvVolume = HC.debounce(writeTvVolumeDebounced, 180);

  /* TV 계정의 settings/player 쓰기 — admin writePlayer 와 같은 완전한 13필드 모양을 쓴다.
     lastAdvanceBy 는 규칙이 tv 역할에 요구하는 'tv'. 실패(규칙 거절 포함)는 콘솔 오류 없이 조용히 돌려준다. */
  function writePlayerAsTv(patch) {
    if (!isTvActive()) return Promise.resolve(false); /* TV 실시간 연동 중에만 서버에 쓴다 (곡끝 'tv' 쓰기는 locked 여도 허용) */
    const p = state.dbPlayer || {};
    const n = state.tracks.length;
    const pMode = normalizeMode(p.mode);
    const isEmbedMode = pMode === 'embed';
    const rawIdx = Number(p.trackIndex) || 0;
    const baseIdx = isEmbedMode ? rawIdx : (n > 0 ? HC.mod(rawIdx, n) : rawIdx);
    const next = {
      trackIndex: baseIdx,
      isPlaying: p.isPlaying === true,
      volume: Number.isFinite(Number(p.volume)) ? Math.round(Number(p.volume)) : state.volume,
      command: p.command || '',
      commandSeq: (Number(p.commandSeq) || 0) + 1,
      updatedAt: HC.serverTimestamp(),
      mode: pMode,
      playlistId: pMode === 'mylist' ? (p.playlistId || '') : '',
      embedVideoId: HC.parseYouTubeVideoId(p.embedVideoId) || HC.DEFAULT_EMBED_VIDEO_ID,
      embedTitle: typeof p.embedTitle === 'string' ? p.embedTitle.slice(0, HC.MAX_EMBED_TITLE_LEN) : '',
      embedLoop: p.embedLoop !== false,
      startedAt: Number(p.startedAt) > 0 ? Math.round(Number(p.startedAt)) : HC.serverTimestamp(),
      trackDurationMs: Number(p.trackDurationMs) > 0
        ? HC.clampTrackDurationMs(p.trackDurationMs)
        : HC.trackDurationMs(n > 0 ? state.tracks[baseIdx] : null),
      lastAdvanceBy: 'tv',
    };
    Object.assign(next, patch);
    const nextIdx = isEmbedMode || !(n > 0) ? next.trackIndex : HC.mod(next.trackIndex, n);
    next.trackIndex = nextIdx;
    const clockReset = patch.startedAt !== undefined
      || nextIdx !== baseIdx
      || patch.command === 'restart'
      || patch.command === 'select'
      || (next.isPlaying === true && p.isPlaying !== true);
    if (clockReset) next.startedAt = HC.serverTimestamp();
    if (clockReset || !(Number(next.trackDurationMs) > 0)) {
      next.trackDurationMs = HC.trackDurationMs(n > 0 ? state.tracks[nextIdx] : null);
    } else {
      next.trackDurationMs = HC.clampTrackDurationMs(next.trackDurationMs);
    }
    next.lastAdvanceBy = 'tv';
    next.updatedAt = HC.serverTimestamp();
    let req;
    try {
      req = state.db.ref('settings/player').update(next);
    } catch (_) {
      return Promise.resolve(false);
    }
    if (!req || typeof req.then !== 'function') return Promise.resolve(false);
    return req.then(function () { return true; }).catch(function () { return false; });
  }

  /* ── 학생·전자칠판 기능 제어 (settings/clientFeatures) ────────────────────
     없으면 전부 허용(true). false 일 때만 해당 기능을 /front 에서 일시중지한다. */
  function clientFeatures() {
    return state.settings.clientFeatures || HC.normalizeClientFeatures(null);
  }
  function frontNotesPaused() { return clientFeatures().frontNotes === false; }
  function frontMusicPaused() { return clientFeatures().frontMusic === false; }
  function frontEmojisPaused() { return clientFeatures().frontEmojis === false; }

  /* ── 설정 반영 ────────────────────────────────────────────────────────── */
  function handleSettings(raw) {
    const s = HC.normalizeSettings(raw);
    const seasonChanged = s.season !== state.season;
    state.settings = s;
    if (seasonChanged) {
      state.season = s.season;
      state.seasonTracks = [];
      refreshEffectiveTracks(state.mode);
      state.manifest = { season: s.season, default: '0.png', files: ['0.png'] };
      state.assetsSeason = null;
      state.bgIndex = -1;
      /* 시즌이 바뀌면 로컬 개별 조절을 풀고 새 시즌 서버 설정에 맞춘다 */
      state.bgOverride = false;
      state.playerOverride = false;
      state.serverBgIndex = null;
      loadSeasonAssets(s.season);
      bindSeasonListeners(s.season);
    }
    /* 배경: 서버 값이 바뀌었거나 로컬 조절이 없으면 서버 값을 따른다.
       로컬 조절 중에는 다른 설정 변경에 덮어쓰지 않는다. */
    const serverBgRaw = s.background ? Number(s.background.index) || 0 : 0;
    if (state.serverBgIndex === null || serverBgRaw !== state.serverBgIndex) {
      state.serverBgIndex = serverBgRaw;
      state.bgOverride = false;
    }
    if (!state.bgOverride) applyBackground(serverBgRaw, false);
    /* 플레이어: 서버 스냅샷이 실제로 바뀐 경우에만 차등 반영한다 (로컬 조절 보존). */
    applyServerPlayer(s.player);
    applyForceSyncLock(s.sync && s.sync.forceLocked === true);
    applyLowPowerMode(s.frontControls);
    applyFullscreenEmbedBg(s.frontControls);
    applyNoteScrollSettings();
    applyQrVisibility();
    applyFrontControlsLock(s.frontControls && s.frontControls.locked === true);
    applyBackgroundNextButton();
    applyClientFeatures();
    handleForceSyncSignal(s.sync);
    updateSyncButton();
  }

  /* ── 기능 일시중지 반영 (쪽지 표시 · 노래 재생 · 이모지 표시) ─────────────── */
  function applyClientFeatures() {
    const c = clientFeatures();
    applyFrontNotesFeature();
    applyFrontEmojisFeature();
    applyFrontMusicFeature();
    if (els.frontNotesPausedText) els.frontNotesPausedText.textContent = c.frontNotes === false ? c.msgFrontNotes : '';
    if (els.frontMusicPausedText) els.frontMusicPausedText.textContent = c.frontMusic === false ? c.msgFrontMusic : '';
    if (els.frontEmojisPausedText) els.frontEmojisPausedText.textContent = c.frontEmojis === false ? c.msgFrontEmojis : '';
    const anyPaused = c.frontNotes === false || c.frontMusic === false || c.frontEmojis === false;
    if (els.frontPausedStack) els.frontPausedStack.hidden = !anyPaused;
    scheduleCenterVarUpdate();
  }

  /* 모바일 세로에서는 쪽지 열이 중앙 곡명 블록(일시중지 안내 포함) 아래에서 시작하도록
     실제 내용 하단을 CSS 변수 --front-center-bottom 으로 넘긴다. */
  let centerVarRaf = 0;
  function scheduleCenterVarUpdate() {
    if (centerVarRaf) return;
    const raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
    centerVarRaf = raf(function () {
      centerVarRaf = 0;
      updateCenterVar();
    });
  }
  function updateCenterVar() {
    let bottom = 0;
    [els.npEq, els.frontPausedStack].forEach(function (el) {
      if (!el || el.hidden) return;
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.bottom > bottom) bottom = r.bottom;
    });
    if (bottom > 0) {
      document.documentElement.style.setProperty('--front-center-bottom', Math.round(bottom) + 'px');
    }
  }

  /* 전자칠판 쪽지 표시 (frontNotes): false 면 말풍선·자동 스크롤 숨김/정지, 다시 켜면 그대로 재개 */
  function applyFrontNotesFeature() {
    const paused = frontNotesPaused();
    const wasPaused = state.frontNotesPaused;
    state.frontNotesPaused = paused;
    document.body.classList.toggle('front-notes-paused', paused);
    if (els.frontNotesPaused) els.frontNotesPaused.hidden = !paused;
    if (paused) {
      stopNoteScrollLoop();
    } else if (wasPaused) {
      resyncNotesAfterViewportChange();
    } else {
      updateNoteScrollLoop();
    }
  }

  /* 전자칠판 이모지 표시 (frontEmojis): false 면 떠오르는 이모지 새로 생성 중단 + 진행 중인 것 모두 제거 */
  function applyFrontEmojisFeature() {
    const paused = frontEmojisPaused();
    state.frontEmojisPaused = paused;
    if (els.frontEmojisPaused) els.frontEmojisPaused.hidden = !paused;
    if (paused && els.emojiField) clearEmojiField();
  }

  /* 전자칠판 노래 재생 (frontMusic): false 면 즉시 정지(YouTube·로컬 모두) + 워치독 자동 재개/스킵 억제.
     다시 켜지면 일시중지 직전의 재생 의도(shouldPlay 또는 서버 isPlaying)대로 깨끗하게 재개한다. */
  function applyFrontMusicFeature() {
    const paused = frontMusicPaused();
    const wasPaused = state.frontMusicPaused;
    state.frontMusicPaused = paused;
    document.body.classList.toggle('front-music-paused', paused);
    if (els.frontMusicPaused) els.frontMusicPaused.hidden = !paused;
    if (paused) {
      if (!wasPaused) {
        /* 일시중지 직전 재생 의도 기억 — 이미 상위 게이트가 기억해 뒀으면 보존 */
        if (state.shouldPlay) state.musicPausedWanted = true;
        else if (state.musicPausedWanted === null || state.musicPausedWanted === undefined) {
          state.musicPausedWanted = !!(state.dbPlayer && state.dbPlayer.isPlaying === true);
        }
      }
      state.shouldPlay = false;
      state.resumeAttempts = 0;
      hideUnlockBadge();
      clearPlaybackTimers();
      state.wd = null;
      if (state.usingLocal) {
        try { els.audio.pause(); } catch (_) {}
      }
      if (state.ytReady && state.ytPlayer && typeof state.ytPlayer.pauseVideo === 'function') {
        try { state.ytPlayer.pauseVideo(); } catch (_) {}
      }
      updatePlayerUI();
      return;
    }
    if (wasPaused) {
      const want = (state.musicPausedWanted === null || state.musicPausedWanted === undefined)
        ? !!(state.dbPlayer && state.dbPlayer.isPlaying === true)
        : !!state.musicPausedWanted;
      state.musicPausedWanted = null;
      if (want) {
        state.shouldPlay = true;
        updatePlayerUI();
        ensurePlaying();
      } else {
        updatePlayerUI();
      }
    }
  }

  /* ── 커스텀 플리(My List) 재생 목록 ────────────────────────────────────
     settings/player.mode === 'mylist' 이면 list/{playlistId} 를 구독하고, 활성(soft-delete 되지 않은)
     곡만 재생 큐로 쓴다. 플레이어 로직은 state.tracks 를 그대로 쓰므로 모드를 바꿀 때만
     state.tracks 를 seasonTracks ↔ playlistTracks 로 교체한다. */
  function normalizeMode(m) {
    return m === 'embed' ? 'embed' : m === 'mylist' ? 'mylist' : 'list';
  }

  function mapPlaylistToTracks(pl) {
    return HC.playlistActiveTracks(pl).map(function (t, i) {
      return {
        index: i + 1,
        title: t.title,
        duration: t.durationMs > 0 ? HC.fmtDurationMs(t.durationMs) : '',
        durationMs: t.durationMs,
        youtubeId: t.videoId,
        localFile: '',
      };
    });
  }

  function refreshEffectiveTracks(mode) {
    const m = mode || state.mode;
    state.tracks = m === 'mylist' ? state.playlistTracks.slice() : state.seasonTracks.slice();
  }

  function detachPlaylistSubscription() {
    if (state.playlistListener) {
      try { state.playlistListener.ref.off('value', state.playlistListener.cb); } catch (_) {}
      state.playlistListener = null;
    }
    state.playlistId = '';
    state.playlistLoaded = false;
    state.playlistMissing = false;
    state.playlistDeleted = false;
    state.playlistName = '';
    state.playlistTracks = [];
  }

  function ensurePlaylistSubscription(playlistId) {
    const id = playlistId || '';
    if (state.playlistId === id) return;
    detachPlaylistSubscription();
    state.playlistId = id;
    if (!id) return;
    state.playlistLoaded = false;
    const ref = state.db.ref('list/' + id);
    const cb = function (snap) {
      if (state.playlistId !== id) return;
      const pl = HC.normalizePlaylist(snap.val());
      if (!pl) {
        state.playlistMissing = true;
        state.playlistDeleted = false;
        state.playlistName = '';
        state.playlistTracks = [];
      } else {
        state.playlistMissing = false;
        state.playlistDeleted = pl.deleted === true;
        state.playlistName = pl.name;
        state.playlistTracks = pl.deleted === true ? [] : mapPlaylistToTracks(pl);
      }
      state.playlistLoaded = true;
      refreshEffectiveTracks(state.mode);
      if (state.mode === 'mylist') resyncMylistPlayback();
      updatePlayerUI();
      updateSyncButton();
    };
    ref.on('value', cb);
    state.playlistListener = { ref: ref, cb: cb };
  }

  function stopPlaybackForEmptyPlaylist() {
    clearPlaybackTimers();
    state.wd = null;
    state.shouldPlay = false;
    state.playingIndex = -1;
    state.currentTrack = null;
    state.isEmbed = false;
    state.embedVideoId = '';
    try { els.audio.pause(); els.audio.removeAttribute('src'); } catch (_) {}
    if (state.ytReady && state.ytPlayer && typeof state.ytPlayer.pauseVideo === 'function') {
      try { state.ytPlayer.pauseVideo(); } catch (_) {}
    }
    updatePlayerUI();
    updateSyncButton();
  }

  function resyncMylistPlayback() {
    const p = state.dbPlayer || state.settings.player || {};
    const n = state.tracks.length;
    if (!n) { stopPlaybackForEmptyPlaylist(); return; }
    const wantPlay = state.playerOverride ? state.shouldPlay : (p.isPlaying === true);
    const target = HC.mod(Number(p.trackIndex) || 0, n);
    const targetTrack = state.tracks[target];
    if (state.isEmbed || state.playingIndex !== target || !state.currentTrack || currentVideoId() !== (targetTrack.youtubeId || '')) {
      selectTrack(target, wantPlay);
    } else {
      state.currentTrack = targetTrack;
      updatePlayerUI();
    }
  }

  /* 서버 settings/player 스냅샷 중 의미 있는 필드가 바뀌었는지 */
  function playerSnapshotChanged(prev, p) {
    if (!prev) return true;
    const fields = ['trackIndex', 'isPlaying', 'volume', 'command', 'commandSeq', 'mode', 'playlistId', 'embedVideoId', 'embedTitle', 'embedLoop'];
    for (let i = 0; i < fields.length; i++) {
      if (prev[fields[i]] !== p[fields[i]]) return true;
    }
    return false;
  }

  function applyServerPlayer(p) {
    /* 모드·플리 구독을 먼저 맞춰 state.tracks 가 이번 스냅샷의 재생 목록을 가리키게 한다 */
    const mode = normalizeMode(p.mode);
    ensurePlaylistSubscription(mode === 'mylist' ? (p.playlistId || '') : '');
    state.mode = mode;
    refreshEffectiveTracks(mode);
    const changed = !state.prevDbPlayer || playerSnapshotChanged(state.prevDbPlayer, p);
    state.dbPlayer = Object.assign({}, p);
    if (!changed) {
      /* 서버 변화 없음 → 로컬 개별 조절(트랙·재생·음량)을 덮어쓰지 않는다 */
      updateSyncButton();
      return;
    }
    state.playerOverride = false;
    syncPlayer(p, !state.prevDbPlayer);
    updateSyncButton();
  }

  function loadSeasonAssets(season) {
    const token = ++state.seasonToken;
    Promise.all([HC.loadBackgroundManifest(season), HC.loadSongList(season)]).then(function (res) {
      if (token !== state.seasonToken || state.season !== season) return;
      state.manifest = res[0];
      state.seasonTracks = res[1];
      refreshEffectiveTracks(state.mode);
      state.assetsSeason = season;
      if (state.bgOverride && state.bgIndex >= 0) applyBackground(state.bgIndex, true);
      else applyBackground(state.settings.background.index, true);
      const p = state.dbPlayer;
      if (p && state.tracks.length) syncPlayer(p, !state.playerOverride);
      else updatePlayerUI();
      updateSyncButton();
    });
  }

  /* ── 배경 크로스페이드 ──────────────────────────────────────────────────
     배경은 .bg-layer 안의 <img class="bg-img"> 로 그린다.
     · decoding="async" · loading="eager" 는 지금 보여 줄 활성 레이어의 img 에만 설정한다
       (2.2MB PNG 디코딩으로 메인 스레드가 멈추지 않게 async, 화면에 바로 깔릴 이미지는 eager).
     · 요청은 전환할 때 한 장씩만 불러오고(14장 일괄 프리로드 없음), 페이드가 끝나면 이전 레이어의
       img src 를 비워 한 번에 한 장만 메모리에 남긴다 (4GB RAM 교실 PC·TV 대비). */
  function ensureBgImg(layer) {
    if (!layer) return null;
    let img = layer.querySelector('img.bg-img');
    if (!img) {
      img = document.createElement('img');
      img.className = 'bg-img';
      img.alt = '';
      img.draggable = false;
      layer.appendChild(img);
    }
    img.decoding = 'async';
    img.loading = 'eager';
    return img;
  }

  function releaseInactiveBgLayer() {
    const curLayer = state.activeLayer === 'A' ? els.layerA : els.layerB;
    const oldLayer = curLayer === els.layerA ? els.layerB : els.layerA;
    if (!oldLayer) return;
    oldLayer.classList.remove('visible');
    const oldImg = oldLayer.querySelector('img.bg-img');
    if (oldImg) {
      oldImg.onload = null;
      oldImg.onerror = null;
      oldImg.removeAttribute('src');
    }
  }

  function applyBackground(dbIndex, force) {
    const files = state.manifest.files || [];
    if (!files.length) return;
    const idx = HC.mod(Math.max(0, Number(dbIndex) || 0), files.length);
    const prevIdx = state.bgIndex;
    if (!force && idx === prevIdx) return;
    const url = HC.backgroundUrl(state.season, files[idx]);
    const nextName = state.activeLayer === 'A' ? 'B' : 'A';
    const nextLayer = nextName === 'A' ? els.layerA : els.layerB;
    const curLayer = state.activeLayer === 'A' ? els.layerA : els.layerB;
    /* 이미 활성 레이어가 같은 이미지를 보여 주고 있으면 다시 불러오지 않는다 (불필요한 재디코딩 방지) */
    const curImg = curLayer && curLayer.querySelector('img.bg-img');
    if (force && idx === prevIdx && curLayer && curLayer.classList.contains('visible') && curImg && curImg.getAttribute('src') === url) return;
    state.bgIndex = idx;
    updateSyncButton();
    const token = ++state.bgToken;
    const img = ensureBgImg(nextLayer);
    if (!img) return;
    const show = function () {
      if (token !== state.bgToken) return;
      void nextLayer.offsetWidth;
      nextLayer.classList.add('visible');
      curLayer.classList.remove('visible');
      state.activeLayer = nextName;
      /* 전환(1.5s)이 끝난 뒤 이전 레이어의 이미지를 해제해 메모리에서 내린다 */
      if (state.bgReleaseTimer) { clearTimeout(state.bgReleaseTimer); state.bgReleaseTimer = null; }
      state.bgReleaseTimer = setTimeout(function () {
        state.bgReleaseTimer = null;
        releaseInactiveBgLayer();
      }, 1700);
    };
    img.onload = show;
    img.onerror = show;
    img.src = url;
  }

  /* ── 플레이어 동기화 ──────────────────────────────────────────────────── */
  function syncPlayer(p, force) {
    const prev = state.prevDbPlayer;
    if (!prev || force || prev.volume !== p.volume) applyVolume(p.volume);

    const mode = normalizeMode(p.mode);
    state.mode = mode;
    ensurePlaylistSubscription(mode === 'mylist' ? (p.playlistId || '') : '');
    refreshEffectiveTracks(mode);
    const prevMode = prev ? normalizeMode(prev.mode) : null;
    const modeChanged = prev === null || prevMode !== mode;
    const playlistChanged = prev !== null && prevMode === 'mylist' && mode === 'mylist' && (prev.playlistId || '') !== (p.playlistId || '');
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
    } else if (modeChanged || playlistChanged || prev.trackIndex !== p.trackIndex) {
      /* 플레이리스트 모드: list.txt 또는 My List 플리의 trackIndex */
      if (prev) state.errorSkipCount = 0;
      if (n > 0) {
        const target = HC.mod(p.trackIndex, n);
        if (!modeChanged && !playlistChanged && !state.isEmbed && state.playingIndex === target && force) {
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
        clearPlaybackTimers();
        state.wd = null;
        if (prev) {
          try { els.audio.pause(); } catch (_) {}
          if (state.ytReady && state.ytPlayer && typeof state.ytPlayer.pauseVideo === 'function') {
            try { state.ytPlayer.pauseVideo(); } catch (_) {}
          }
        }
        updatePlayerUI();
      }
    } else if (prev.isPlaying !== p.isPlaying) {
      setPlaying(p.isPlaying);
    } else if (n > 0 && (state.currentTrack === null || state.isEmbed)) {
      /* 목록은 늦게 로드됐는데 모드가 list/mylist 이고 아직 트랙이 없는 경우 */
      selectTrack(p.trackIndex, p.isPlaying);
    }

    if (prev && p.commandSeq !== prev.commandSeq && p.command === 'restart') {
      restartCurrent();
    }
    state.dbPlayer = Object.assign({}, p);
    state.prevDbPlayer = Object.assign({}, p);
    updateSyncButton();
  }

  function clearPlaybackTimers() {
    if (state.resumeTimer) { clearTimeout(state.resumeTimer); state.resumeTimer = null; }
    if (state.errorSkipTimer) { clearTimeout(state.errorSkipTimer); state.errorSkipTimer = null; }
    if (state.transientRetryTimer) { clearTimeout(state.transientRetryTimer); state.transientRetryTimer = null; }
  }

  /* 오프라인 여부 — navigator.onLine === false 일 때만 오프라인으로 본다(구형 브라우저 undefined 허용) */
  function isOffline() {
    try { return typeof navigator !== 'undefined' && navigator.onLine === false; } catch (_) { return false; }
  }

  function selectTrack(dbIndex, wantPlay) {
    if (!state.tracks.length) {
      if (frontMusicPaused()) state.musicPausedWanted = !!wantPlay;
      state.shouldPlay = !!wantPlay && !frontMusicPaused();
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
    if (frontMusicPaused()) state.musicPausedWanted = !!wantPlay;
    state.shouldPlay = !!wantPlay && !frontMusicPaused();
    state.ytState = -1;
    clearPlaybackTimers();
    state.resumeAttempts = 0;
    state.wd = null;
    state.lastPlayTime = 0;
    state.transientRetryCount = 0;
    state.transientBaseTime = -1;
    state.startReloads = 0;
    state.pendingOnlineResume = false;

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
    updateFsEmbedBg();
  }

  /* 단일 YouTube 임베드 모드: 한 영상만 계속 재생 (loop 은 state.dbPlayer.embedLoop) */
  function selectEmbed(videoId, title, wantPlay) {
    const id = HC.parseYouTubeVideoId(videoId) || HC.DEFAULT_EMBED_VIDEO_ID;
    state.isEmbed = true;
    state.embedVideoId = id;
    state.embedTitle = title || '';
    state.playingIndex = -1;
    state.currentTrack = null;
    if (frontMusicPaused()) state.musicPausedWanted = !!wantPlay;
    state.shouldPlay = !!wantPlay && !frontMusicPaused();
    state.ytState = -1;
    state.errorSkipCount = 0;
    state.embedErrorCount = 0;
    clearPlaybackTimers();
    state.resumeAttempts = 0;
    state.wd = null;
    state.lastPlayTime = 0;
    state.transientRetryCount = 0;
    state.transientBaseTime = -1;
    state.startReloads = 0;
    state.pendingOnlineResume = false;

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
    updateFsEmbedBg();
  }

  function currentVideoId() {
    if (state.isEmbed) return state.embedVideoId || '';
    return (state.currentTrack && state.currentTrack.youtubeId) || '';
  }

  function trackLabel() {
    if (state.isEmbed) return state.embedTitle || ('YouTube Embed (' + state.embedVideoId + ')');
    return (state.currentTrack && state.currentTrack.title) || '';
  }

  /* 저화질 힌트(best-effort) — YouTube 는 화질 강제를 더 이상 보장하지 않으므로 실패해도 조용히 무시.
     영상까지 아예 안 그리는 '오디오 전용' 은 IFrame API 로 불가능해, 최소 크기(200×200)의 숨은 호스트와
     suggestedQuality 'tiny'(144p) 힌트로 디코딩·대역폭 부담만 낮춘다.
     단, 전체화면 임베드 배경 모드(fullscreenEmbedBg === true)에서는 화면 가득 영상이 보이므로
     'tiny' 대신 'medium' 을 힌트해 144p 흐릿한 화면이 되지 않게 한다. */
  function preferredYtQuality() {
    return state.fullscreenEmbedBg ? 'medium' : 'tiny';
  }

  function requestLowQuality() {
    if (!state.ytReady || !state.ytPlayer || typeof state.ytPlayer.setPlaybackQuality !== 'function') return;
    try { state.ytPlayer.setPlaybackQuality(preferredYtQuality()); } catch (_) {}
  }

  /* ── 전체화면 임베드 배경 모드 (settings/frontControls/fullscreenEmbedBg) ─────────────────
     켜져 있고 지금 재생 소스가 YouTube 플레이어(로컬 오디오 아님 · frontMusic 일시중지 아님 · 오류 아님 ·
     영상이 로드된 상태)이면 body.fs-embed-bg 를 붙여 #ytHost 를 화면 가득(100vw × 100vh) 어두운
     배경으로 깐다. 로딩 중 · 로컬 오디오 · 오류 · frontMusic === false 일시중지에서는 클래스를 빼서
     기본 배경 사진이 그대로 보이게 한다. */
  function fsEmbedWanted() {
    if (!state.fullscreenEmbedBg) return false;
    if (frontMusicPaused()) return false;
    if (state.usingLocal) return false;
    if (state.ytErrored) return false;
    if (!state.ytReady || !state.ytPlayer) return false;
    if (state.isEmbed) return !!state.embedVideoId;
    return !!(state.currentTrack && state.currentTrack.youtubeId);
  }

  function updateFsEmbedBg() {
    const on = fsEmbedWanted();
    if (on === state.fsEmbedActive && document.body.classList.contains('fs-embed-bg') === on) return;
    state.fsEmbedActive = on;
    document.body.classList.toggle('fs-embed-bg', on);
  }

  function applyFullscreenEmbedBg(fc) {
    const on = !!(fc && fc.fullscreenEmbedBg === true);
    if (on === state.fullscreenEmbedBg) { updateFsEmbedBg(); return; }
    state.fullscreenEmbedBg = on;
    updateFsEmbedBg();
    /* 켜고 끄는 즉시 화질 힌트도 바꾼다 (tiny ↔ medium) — 영상은 다시 불러오지 않는다 */
    requestLowQuality();
  }

  function loadYtTrack(track, wantPlay, startSeconds) {
    if (!state.ytPlayer) return;
    if (!track.youtubeId) { hideUnlockBadge(); return; }
    if (frontMusicPaused()) wantPlay = false; /* 일시중지 중에는 절대 재생 시작 금지 (cue만) */
    const start = Math.max(0, Math.floor(Number(startSeconds) || 0));
    state.lastPlayTime = start;
    state.wd = null;
    try {
      /* 곡 전환은 항상 loadVideoById — 자동재생 목록/추천에 맡기지 않음.
         이어 재생(startSeconds > 0)이면 그 위치부터 불러오고, 화질 힌트(tiny · 전체화면 배경 모드면 medium)를 함께 넘긴다. */
      if (wantPlay) {
        const loadArg = { videoId: track.youtubeId, startSeconds: start, suggestedQuality: preferredYtQuality() };
        state.ytPlayer.loadVideoById(loadArg);
      } else {
        state.ytPlayer.cueVideoById(track.youtubeId);
      }
    } catch (err) {
      console.warn('[HC] YouTube load failed', err);
    }
    applyYtVolume();
    requestLowQuality();
    if (wantPlay) scheduleUnlockCheck();
    else hideUnlockBadge();
  }

  function playLocal() {
    if (frontMusicPaused()) return;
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
    if (frontMusicPaused()) {
      /* 관리자가 노래 재생을 일시중지 — 재생 요청은 의도만 기억하고 실제 재생은 막는다 */
      state.musicPausedWanted = !!wantPlay;
      state.shouldPlay = false;
      hideUnlockBadge();
      clearPlaybackTimers();
      state.wd = null;
      if (state.usingLocal) {
        try { els.audio.pause(); } catch (_) {}
      } else if (state.ytReady && state.ytPlayer && typeof state.ytPlayer.pauseVideo === 'function') {
        try { state.ytPlayer.pauseVideo(); } catch (_) {}
      }
      updatePlayerUI();
      return;
    }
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
    if (frontMusicPaused()) { state.shouldPlay = false; return; }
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
    if (frontMusicPaused()) return;
    if (!state.isEmbed && (state.playingIndex < 0 || !state.currentTrack)) return;
    state.wd = null;
    state.lastPlayTime = 0;
    state.transientRetryCount = 0;
    state.transientBaseTime = -1;
    state.startReloads = 0;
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

  /* 곡이 끝나면 다음 곡으로 (전체 반복) — 전자칠판은 DB에 쓰지 않고 로컬에서만 넘어간다 */
  function advanceTrack(reason) {
    if (state.isEmbed) return;
    if (!state.tracks.length) return;
    if (reason !== 'skip') state.errorSkipCount = 0;
    const n = state.tracks.length;
    const cur = state.playingIndex < 0 ? 0 : state.playingIndex;
    const next = HC.mod(cur + 1, n);
    selectTrack(next, true);
    updateSyncButton();
  }

  /* ── 서버 자동 다음 곡 (곡 끝 → settings/player 를 다음 곡으로) ───────────────
     /front 가 지금 서버 상태와 실시간 연동 중이고(로컬 조절 없음 · list 모드 · 재생 중),
     강제 연동 고정이든 아니든 곡이 끝나면(ENDED) 서버 settings/player 를 다음 곡으로
     업데이트한다. database.rules.json 이 (1) 시작 시각 + 곡 길이만큼 시간이 지났는지,
     (2) 바로 다음 곡(+1, 마지막이면 0)인지, (3) startedAt/updatedAt 이 서버 now 인지,
     (4) 다른 필드를 하나도 건드리지 않았는지 검증한다.
     성공하면 서버 스냅샷이 이 /front 와 모든 /front · 학생 페이지를 동시에 다음 곡으로
     맞춘다. 규칙이 거절하면(다른 전자칠판이 먼저 넘겼거나 아직 시간이 부족하거나 관리자가
     일시정지) 조용히 무시하고 로컬에서만 다음 곡으로 넘어간다. */
  function isSyncedForAutoAdvance() {
    const p = state.dbPlayer || {};
    if (isTvRole()) return false; /* TV 계정은 tvLiveSync === true 일 때만 'tv' 이름으로 직접 쓰고, 끄면 아무것도 쓰지 않는다 */
    if (!state.tracks.length) return false;
    if (state.playerOverride) return false; /* 사용자가 직접 조절한 화면은 서버에 쓰지 않음 */
    if (p.mode !== 'list') return false; /* 기본 list 모드만 시간 검증 자동 넘김 대상 (embed · mylist 는 별도) */
    if (p.isPlaying !== true) return false;
    if (!isPlayerSyncedToServer()) return false;
    return true;
  }

  function tryServerAutoAdvance() {
    if (!isSyncedForAutoAdvance()) return false;
    const p = state.dbPlayer || {};
    const n = state.tracks.length;
    const cur = HC.mod(Number(p.trackIndex) || 0, n);
    const nextIdx = (cur + 1) % n;
    const nextDurationMs = HC.trackDurationMs(state.tracks[nextIdx]);
    let req;
    try {
      req = state.db.ref('settings/player').update({
        trackIndex: nextIdx,
        startedAt: HC.serverTimestamp(),
        trackDurationMs: nextDurationMs,
        updatedAt: HC.serverTimestamp(),
        lastAdvanceBy: 'auto',
      });
    } catch (err) {
      return false;
    }
    if (req && typeof req.then === 'function') {
      const advanceLocallyIfNeeded = function () {
        if (state.isEmbed) return;
        /* 다른 전자칠판이 먼저 넘겼거나 이미 스냅샷으로 다음 곡이 된 경우엔 또 넘기지 않음 */
        const curNow = state.playingIndex < 0 ? 0 : state.playingIndex;
        if (curNow === nextIdx) { updateSyncButton(); return; }
        advanceTrack('ended');
      };
      req.then(function () {
        /* 성공: 곧 도착할 서버 스냅샷(trackIndex 변경)이 모든 화면을 다음 곡으로 맞춘다 */
      }).catch(function (err) {
        const code = String((err && (err.code || err.message)) || err || '');
        if (code.indexOf('PERMISSION_DENIED') >= 0 || code.indexOf('permission_denied') >= 0) {
          /* 규칙 거절(다른 전자칠판이 먼저 넘김 · 아직 시간 부족 · 관리자 일시정지) — 조용히 무시하고 재생이 멈추지 않게 로컬로만 다음 곡 */
          advanceLocallyIfNeeded();
          return;
        }
        console.warn('[HC] auto-advance write failed:', code || err);
        advanceLocallyIfNeeded();
      });
    }
    return true;
  }

  function handleTrackEnded() {
    if (state.isEmbed) return;
    if (isTvActive()) {
      /* TV 실시간 연동: 곡이 끝나면 다음 곡을 서버에 쓴다 — 모든 화면이 따라온다. 실패하면 조용히 로컬로만 넘긴다.
         dock 이 locked 로 숨겨져 있어도 TV 는 'tv' 이름의 다음 곡 쓰기를 계속한다 (규칙도 locked 와 무관하게 허용). */
      const p = state.dbPlayer || {};
      const n = state.tracks.length;
      if (!n) return;
      const cur = HC.mod(Number(p.trackIndex) || 0, n);
      const nextIdx = (cur + 1) % n;
      writePlayerAsTv({ trackIndex: nextIdx, isPlaying: true, command: 'next' }).then(function (ok) {
        if (!ok) advanceTrack('ended');
      });
      return;
    }
    if (isTvLocalOnly()) { advanceTrack('ended'); return; } /* tvLiveSync 꺼짐: 일반 로컬 전용 — 서버에 쓰지 않음 */
    if (state.mode === 'mylist') { handleMylistTrackEnded(); return; }
    if (tryServerAutoAdvance()) return; /* 성공 시 서버 스냅샷이 다음 곡을 재생한다 */
    advanceTrack('ended'); /* 로컬만 조절 중이거나 서버가 목록 모드가 아니면 기존처럼 로컬 전환 */
  }

  /* My List 곡 끝 처리:
     · admin / subadmin 으로 로그인된 /front 이고 서버와 동기 상태면 settings/player 를 다음 곡으로 쓴다 → 모든 화면이 따라온다
     · 게스트 · 일반 사용자(또는 로컬 조절 중)면 로컬에서만 플리 안 다음 곡으로(전체 반복)
     · 규칙이 거절(PERMISSION_DENIED)하면 콘솔 오류 없이 조용히 로컬로 넘어간다 */
  function handleMylistTrackEnded() {
    if (!state.tracks.length) return;
    const p = state.dbPlayer || {};
    const role = state.role;
    const canServer = (role === 'admin' || role === 'subadmin') && !state.playerOverride && p.isPlaying === true && isPlayerSyncedToServer();
    if (!canServer) { advanceTrack('ended'); return; }
    const n = state.tracks.length;
    const cur = HC.mod(Number(p.trackIndex) || 0, n);
    const nextIdx = (cur + 1) % n;
    const nextDurationMs = HC.trackDurationMs(state.tracks[nextIdx]);
    let req = null;
    try {
      req = state.db.ref('settings/player').update({
        trackIndex: nextIdx,
        isPlaying: true,
        command: 'next',
        commandSeq: (Number(p.commandSeq) || 0) + 1,
        startedAt: HC.serverTimestamp(),
        trackDurationMs: nextDurationMs,
        updatedAt: HC.serverTimestamp(),
        lastAdvanceBy: role === 'subadmin' ? 'subadmin' : 'admin',
      });
    } catch (_) { req = null; }
    if (!req || typeof req.then !== 'function') { advanceTrack('ended'); return; }
    req.then(function () {
      /* 성공: 곧 도착할 서버 스냅샷(trackIndex 변경)이 이 화면과 모든 화면을 다음 곡으로 맞춘다 */
    }).catch(function () {
      /* 규칙 거절 등 — 조용히 로컬로만 다음 곡 (콘솔 오류 없음) */
      const curNow = state.playingIndex < 0 ? 0 : state.playingIndex;
      if (curNow === nextIdx) { updateSyncButton(); return; }
      advanceTrack('ended');
    });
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

  /* ── 재생 불가 곡 오류 보고 (playerErrorReports · append-only · 세션 내 곡별 1회) ──
     학생/게스트 /front 는 settings/player 에 쓸 수 없다(rules 의 시간 검증). 그래서 이 화면은
     로컬에서 바로 다음 곡으로 넘어가고, 관리자 화면이 알 수 있도록 가벼운 보고만 남긴다.
     같은 곡(trackIndex)은 이 세션에서 한 번만 보내 스팸을 막는다. */
  const ERROR_REPORT_CODES = [2, 5, 100, 101, 150];
  function reportTrackError(code) {
    if (state.isEmbed || state.usingLocal || state.mode === 'mylist') return; /* playerErrorReports 는 기본 51곡 목록 전용 */
    const track = state.currentTrack;
    const idx = state.playingIndex;
    const season = state.season;
    if (!track || !track.youtubeId || idx < 0 || !season) return;
    const codeNum = Number(code);
    if (ERROR_REPORT_CODES.indexOf(codeNum) < 0) return;
    const key = season + '|' + idx;
    if (state.reportedErrors[key]) return;
    state.reportedErrors[key] = true;
    HC.getIp().then(function (ip) {
      try {
        const req = state.db.ref('playerErrorReports/' + season).push({
          trackIndex: idx,
          videoId: track.youtubeId,
          errorCode: codeNum,
          ipKey: HC.ipToKey(ip),
          createdAt: HC.serverTimestamp(),
          deleted: false,
        });
        if (req && typeof req.catch === 'function') req.catch(function () {});
      } catch (_) {}
    }).catch(function () {});
  }

  /* ── 관리자(로그인) /front: 재생 불가 곡 → 서버 settings/player 즉시 다음 곡 ──
     roles/{uid} === 'admin' 으로 확인된 경우에만 이 경로를 탄다. settings 전체는 admin 전용
     write 이므로 rules 의 시간 검증과 무관하게 관리자는 아무때나 다음 곡으로 넘길 수 있고,
     모든 /front · 학생 화면이 같은 스냅샷을 받아 함께 다음 곡으로 넘어간다.
     로그인하지 않았거나 일반 계정이면 절대 타지 않는다 — 비관리자가 임의로 곡을 건너뛰는
     우회로가 되지 않도록. */
  function tryAdminServerErrorSkip(code) {
    if (!state.isAdmin || state.isEmbed || state.usingLocal || state.mode !== 'list') return false;
    if (!isSyncedForAutoAdvance()) return false;
    const maxTries = Math.max(3, state.tracks.length || 3);
    if (state.adminErrorSkipCount >= maxTries) {
      state.shouldPlay = false;
      updatePlayerUI();
      HC.toast('YouTube에서 재생할 수 있는 곡이 없어요. 잠시 후 다시 시도해 주세요.', 'err');
      return true;
    }
    if (state.adminSkipBusy) return true; /* 이미 서버 넘김 요청 진행 중 */
    const p = state.dbPlayer || {};
    const n = state.tracks.length;
    if (!n) return false;
    const cur = HC.mod(Number(p.trackIndex) || 0, n);
    const nextIdx = (cur + 1) % n;
    const nextDurationMs = HC.trackDurationMs(state.tracks[nextIdx]);
    state.adminSkipBusy = true;
    state.adminErrorSkipCount++;
    let req;
    try {
      req = state.db.ref('settings/player').update({
        trackIndex: nextIdx,
        startedAt: HC.serverTimestamp(),
        trackDurationMs: nextDurationMs,
        updatedAt: HC.serverTimestamp(),
        lastAdvanceBy: 'admin',
      });
    } catch (err) {
      state.adminSkipBusy = false;
      return false;
    }
    if (req && typeof req.then === 'function') {
      req.then(function () {
        state.adminSkipBusy = false;
      }).catch(function (err) {
        state.adminSkipBusy = false;
        state.adminErrorSkipCount = 0;
        console.warn('[HC] admin error-skip write failed:', String((err && (err.code || err.message)) || err || ''));
        reportTrackError(code);
        scheduleLocalErrorSkip(code);
      });
    } else {
      state.adminSkipBusy = false;
      return false;
    }
    HC.toast('재생할 수 없는 곡(' + ((state.playingIndex >= 0 ? state.playingIndex : 0) + 1) + '번) — 모든 화면에서 다음 곡으로 넘겨요.', 'info');
    return true;
  }

  function scheduleLocalErrorSkip(code) {
    HC.toast('재생할 수 없는 곡(' + ((state.playingIndex >= 0 ? state.playingIndex : 0) + 1) + '번)이라 다음 곡으로 넘어가요.', 'info');
    state.errorSkipTimer = setTimeout(function () {
      state.errorSkipTimer = null;
      if (state.usingLocal || !state.shouldPlay) return;
      if (isOffline()) { state.pendingOnlineResume = true; return; } /* 오프라인 중엔 스킵하지 않는다 */
      skipTrack('error ' + code);
    }, TIMING.errorDelayMs);
  }

  /* 영구 재생 불가(100/101/150 · 2 · 그 외) 처리 — 기존 동작 그대로:
     관리자 /front 는 서버 settings/player 를 즉시 다음 곡으로, 아니면 보고 + 로컬 스킵 */
  function handlePermanentError(code) {
    if (tryAdminServerErrorSkip(code)) return;
    reportTrackError(code);
    scheduleLocalErrorSkip(code);
  }

  /* 일시 오류(HTML5 오류 5) — 같은 곡을 저장된 위치부터 최대 3회 부드럽게 다시 불러온다.
     지수 백오프(1.5s → 3s → 6s)로 재시도하고, 바로 스킵하거나 재생 불가로 보고하지 않는다.
     3회 모두 연속 실패했을 때만 handlePermanentError 로 넘어간다. */
  const TRANSIENT_ERROR_CODES = [5];
  function scheduleTransientRetry(code) {
    if (state.transientRetryTimer) { clearTimeout(state.transientRetryTimer); state.transientRetryTimer = null; }
    if (!state.shouldPlay || state.usingLocal) return;
    if (isOffline()) { state.pendingOnlineResume = true; return; }
    const delays = (Array.isArray(TIMING.transientRetryMs) && TIMING.transientRetryMs.length)
      ? TIMING.transientRetryMs : [1500, 3000, 6000];
    const attempt = state.transientRetryCount + 1;
    if (attempt > 3) { handlePermanentError(code); return; }
    const delay = Number(delays[Math.min(attempt - 1, delays.length - 1)]) || 1500;
    console.warn('[HC] YouTube error ' + code + ' is transient — retrying same track (' + attempt + '/3) from ' +
      Math.max(0, Math.floor(state.lastPlayTime || 0)) + 's:', trackLabel());
    HC.toast('재생이 잠시 끊겨 이어서 다시 불러와요… (' + attempt + '/3)', 'info');
    state.transientRetryTimer = setTimeout(function () {
      state.transientRetryTimer = null;
      if (!state.shouldPlay || state.usingLocal) return;
      if (isOffline()) { state.pendingOnlineResume = true; return; }
      state.transientRetryCount = attempt;
      const start = Math.max(0, Math.floor(state.lastPlayTime || 0));
      state.transientBaseTime = start;
      if (state.isEmbed) loadYtTrack({ youtubeId: state.embedVideoId }, true);
      else if (state.currentTrack && state.currentTrack.youtubeId) loadYtTrack(state.currentTrack, true, start);
    }, delay);
  }

  function onYtError(code) {
    if (state.usingLocal) return;
    if (state.errorSkipTimer) { clearTimeout(state.errorSkipTimer); state.errorSkipTimer = null; }
    const codeNum = Number(code);
    rememberPlayTime();
    /* 오류 화면(사용 불가 · 오류 150 등)을 화면 가득 배경으로 보이지 않는다 — 기본 배경 사진으로 되돌림 */
    state.ytErrored = true;
    updateFsEmbedBg();
    console.warn('[HC] YouTube error ' + code + ' — ' + (state.playingIndex + 1) + ':',
      state.currentTrack && state.currentTrack.title);
    /* 오프라인 중이면 어떤 오류든 일시적 네트워크 오류로 본다 — 스킵·보고하지 않고 online 을 기다린다 */
    if (isOffline()) {
      state.pendingOnlineResume = true;
      if (state.transientRetryTimer) { clearTimeout(state.transientRetryTimer); state.transientRetryTimer = null; }
      return;
    }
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
    /* 일시 오류(HTML5 오류 5 등): 같은 곡을 이어서 최대 3회 재시도 — 바로 스킵/보고하지 않음 */
    if (TRANSIENT_ERROR_CODES.indexOf(codeNum) >= 0 && state.transientRetryCount < 3) {
      scheduleTransientRetry(codeNum);
      return;
    }
    /* 영구 재생 불가(100/101/150) 또는 재시도 소진: 관리자 서버 스킵 / 게스트 보고 + 로컬 스킵 */
    handlePermanentError(codeNum);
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

  /* 실제 재생 위치를 lastPlayTime 에 기억 — 오류 5 · 오프라인 · 버퍼링 후 이 위치부터 이어 재생 */
  function rememberPlayTime(t) {
    const cur = (typeof t === 'number') ? t : ytCurrentTime();
    if (cur > 0 && cur > state.lastPlayTime) state.lastPlayTime = cur;
  }

  /* 워치독 판정 기준 생성 (곡이 바뀌면 새로 만든다) */
  function newWatchdog(key, now, cur) {
    return {
      key: key,
      stuckSince: 0,     /* UNSTARTED/CUED/BUFFERING 등에 머문 시작 시각 */
      retried: false,    /* 임베드 PLAYING 스톨 1차 playVideo 재시도 여부 */
      retryAt: 0,
      lastTime: (cur > 0 ? cur : -1),
      lastMoveAt: now,   /* currentTime 이 마지막으로 움직인 시각 */
      nudges: 0,         /* 부드러운 playVideo 재촉 횟수 (지수 백오프) */
      nextNudgeAt: 0,
    };
  }

  /* 과거 handleStuck 의 임베드 전용 복구(같은 임베드 영상 재로드 최대 3회) — 스킵은 하지 않는다 */
  function handleEmbedStuck(reason, now) {
    const wd = state.wd;
    if (!wd) return;
    if (!wd.retried) {
      wd.retried = true;
      wd.retryAt = now;
      console.warn('[HC] embed player stuck (' + reason + ') — retrying playVideo() once:', trackLabel());
      try { state.ytPlayer.playVideo(); } catch (_) {}
      return;
    }
    if (now - wd.retryAt > TIMING.retryGraceMs) {
      console.warn('[HC] embed still stuck after retry — ' + reason);
      wd.retried = false;
      wd.retryAt = now;
      state.embedErrorCount++;
      if (state.embedErrorCount > 3) {
        state.shouldPlay = false;
        updatePlayerUI();
        HC.toast('임베드 영상이 계속 멈춰 있어요. 주소를 확인해 주세요.', 'err');
        return;
      }
      console.warn('[HC] embed still stuck — reloading embed (' + state.embedErrorCount + '/3):', state.embedVideoId);
      loadYtTrack({ youtubeId: state.embedVideoId }, true);
    }
  }

  /* 재생 중(PLAYING) currentTime 이 멈춘 경우 — 절대 스킵하지 않는다.
     온라인 · 화면 보임 상태에서만 playVideo() 를 지수 백오프로 부드럽게 재촉한다. */
  function handlePlayingStall(reason, now) {
    const wd = state.wd;
    if (!wd) return;
    if (state.isEmbed) { handleEmbedStuck(reason, now); return; }
    if (now < wd.nextNudgeAt) return;
    wd.nudges++;
    const base = Math.max(200, Number(TIMING.stuckMs) || 14000);
    const delay = Math.min(60000, base * Math.pow(2, Math.min(wd.nudges, 5)));
    wd.nextNudgeAt = now + delay;
    console.warn('[HC] player stalled (' + reason + ') — gentle playVideo() nudge #' + wd.nudges +
      ' (same track, never skipping):', trackLabel());
    try { state.ytPlayer.playVideo(); } catch (_) {}
  }

  /* 같은 영상을 저장된 위치부터 다시 불러오기 (곡을 바꾸지 않는다) */
  function reloadSameTrack(reason, startOverride) {
    if (!state.shouldPlay || state.usingLocal || !state.ytReady || !state.ytPlayer) return false;
    let track = null;
    if (state.isEmbed) track = { youtubeId: state.embedVideoId };
    else if (state.currentTrack && state.currentTrack.youtubeId) track = state.currentTrack;
    if (!track || !track.youtubeId) return false;
    const start = (typeof startOverride === 'number')
      ? Math.max(0, Math.floor(startOverride))
      : Math.max(0, Math.floor(state.lastPlayTime || 0));
    console.warn('[HC] reloading same track at ' + start + 's (' + reason + '):', trackLabel());
    loadYtTrack(track, true, start);
    return true;
  }

  function tickWatchdog() {
    if (!state.shouldPlay || state.usingLocal || !state.audioUnlocked || !state.ytReady || !state.ytPlayer || (!state.currentTrack && !state.isEmbed)) {
      state.wd = null;
      return;
    }
    const now = Date.now();
    const s = state.ytState;
    const cur = ytCurrentTime();
    if (cur > 0 && (s === 1 || s === 3 || s === 2)) rememberPlayTime(cur);
    const key = state.season + '|' + (state.isEmbed ? 'embed' : state.mode) + '|' + state.playingIndex + '|' + currentVideoId();
    if (!state.wd || state.wd.key !== key) {
      state.wd = newWatchdog(key, now, cur);
    }
    const wd = state.wd;
    /* 백그라운드 탭(브라우저 타이머 스로틀) · 오프라인(네트워크 끊김) 동안에는 워치독 판정을 완전히 멈춘다.
       다시 보이거나 온라인이 될 때의 기준 시각을 지금으로 당겨 가짜 스톨을 만들지 않는다. */
    if (document.hidden || isOffline()) {
      wd.stuckSince = 0;
      wd.lastMoveAt = now;
      wd.retried = false;
      wd.retryAt = 0;
      wd.nudges = 0;
      wd.nextNudgeAt = 0;
      if (cur >= 0) wd.lastTime = cur;
      return;
    }

    if (s === 1) {
      /* PLAYING: currentTime 이 실제로 흐르는지 확인 */
      if (cur >= 0 && cur > wd.lastTime + 0.05) {
        wd.lastTime = cur;
        wd.lastMoveAt = now;
        wd.stuckSince = 0;
        wd.retried = false;
        wd.retryAt = 0;
        wd.nudges = 0;
        wd.nextNudgeAt = 0;
        state.startReloads = 0;
        if (cur >= 3 && state.errorSkipCount > 0) state.errorSkipCount = 0;
        if (cur >= 3 && state.embedErrorCount > 0) state.embedErrorCount = 0;
        /* 일시 오류 재시도 후 실제로 3초 이상 전진했으면 재시도 카운터를 초기화 */
        if (state.transientBaseTime >= 0 && cur >= state.transientBaseTime + 3) {
          state.transientRetryCount = 0;
          state.transientBaseTime = -1;
        }
        return;
      }
      if (now - wd.lastMoveAt > TIMING.stuckMs) handlePlayingStall('state playing but currentTime stalled', now);
      return;
    }
    if (s === 3) {
      /* BUFFERING: 아무리 오래 걸려도 절대 스킵하지 않는다. 오래 걸리면 playVideo() 재촉만 부드럽게. */
      if (!wd.stuckSince) wd.stuckSince = now;
      if (now - wd.stuckSince > TIMING.bufferNudgeMs && now >= wd.nextNudgeAt) {
        wd.nudges++;
        const base = Math.max(200, Number(TIMING.bufferNudgeMs) || 25000);
        wd.nextNudgeAt = now + Math.min(120000, base * Math.pow(2, Math.min(wd.nudges, 3)));
        console.warn('[HC] buffering for ' + Math.round((now - wd.stuckSince) / 1000) + 's — gentle playVideo() nudge #' +
          wd.nudges + ' (same track, never skipping):', trackLabel());
        try { state.ytPlayer.playVideo(); } catch (_) {}
      }
      return;
    }
    if (s === -1 || s === 5) {
      /* UNSTARTED / CUED: 시작 전 — 충분히 기다린 뒤에도 안 시작하면 같은 영상을 한 번만 다시 불러오기. 스킵 없음. */
      if (!wd.stuckSince) { wd.stuckSince = now; wd.nextNudgeAt = 0; wd.nudges = 0; }
      const elapsed = now - wd.stuckSince;
      if (elapsed > TIMING.stuckMs && now >= wd.nextNudgeAt) {
        wd.nudges++;
        const base = Math.max(200, Number(TIMING.stuckMs) || 14000);
        wd.nextNudgeAt = now + Math.min(60000, base * Math.pow(2, Math.min(wd.nudges, 4)));
        console.warn('[HC] state ' + s + ' for ' + Math.round(elapsed / 1000) + 's — gentle playVideo() nudge #' +
          wd.nudges + ' (same track, never skipping):', trackLabel());
        try { state.ytPlayer.playVideo(); } catch (_) {}
      }
      if (elapsed > TIMING.startReloadMs && state.startReloads < 1) {
        state.startReloads++;
        console.warn('[HC] track did not start (' + (s === -1 ? 'UNSTARTED' : 'CUED') + ') — reloading same video once (never skipping):', trackLabel());
        reloadSameTrack('start-timeout');
      }
      return;
    }
    if (s === 2) { /* PAUSED while it should be playing */
      scheduleResumeFromPause();
      return;
    }
    /* 그 밖의 상태 — 부드럽게 playVideo() 재촉만, 스킵 없음 */
    if (!wd.stuckSince) wd.stuckSince = now;
    if (now - wd.stuckSince > TIMING.stuckMs) handlePlayingStall('state ' + s, now);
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
    } else if (state.mode === 'mylist') {
      if (!state.playlistId) {
        els.npTitle.textContent = '선택한 플리가 없어요';
        els.npArtist.textContent = '관리자 패널에서 📂 My List 플리를 골라 주세요';
        els.pdTitle.textContent = '—';
        els.pdSub.textContent = '플리 없음';
      } else if (!state.playlistLoaded) {
        els.npTitle.textContent = '플레이리스트 불러오는 중…';
        els.npArtist.textContent = state.playlistId;
        els.pdTitle.textContent = '플레이리스트 불러오는 중…';
        els.pdSub.textContent = state.playlistId;
      } else if (state.playlistDeleted) {
        els.npTitle.textContent = '삭제된 플레이리스트예요';
        els.npArtist.textContent = '관리자가 다른 플리를 선택하면 바뀌어요';
        els.pdTitle.textContent = '삭제된 플레이리스트예요';
        els.pdSub.textContent = '다른 플리를 선택해 주세요';
      } else if (state.playlistMissing) {
        els.npTitle.textContent = '플레이리스트를 찾을 수 없어요';
        els.npArtist.textContent = '관리자가 다른 플리를 선택하면 바뀌어요';
        els.pdTitle.textContent = '플레이리스트를 찾을 수 없어요';
        els.pdSub.textContent = '—';
      } else if (!state.tracks.length) {
        els.npTitle.textContent = '플레이리스트에 곡이 없어요';
        els.npArtist.textContent = state.playlistName || state.playlistId;
        els.pdTitle.textContent = '플레이리스트에 곡이 없어요';
        els.pdSub.textContent = state.playlistName || '';
      } else if (track) {
        const sp = HC.splitTrackTitle(track.title);
        const counter = (idx + 1) + ' / ' + n;
        els.npTitle.textContent = sp.song || track.title;
        els.npArtist.textContent = (state.playlistName ? state.playlistName + ' · ' : '') + (sp.artist ? sp.artist + ' · ' : '') + (track.duration ? track.duration + ' · ' : '') + counter;
        els.pdTitle.textContent = sp.song || track.title;
        els.pdSub.textContent = (state.playlistName ? state.playlistName + ' · ' : '') + counter + (track.duration ? ' · ' + track.duration : '');
      }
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
    scheduleCenterVarUpdate();
    updateSyncButton();
    updateFsEmbedBg();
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
    updateSyncButton();
  }

  function applyYtVolume() {
    if (state.ytReady && state.ytPlayer && typeof state.ytPlayer.setVolume === 'function') {
      try { state.ytPlayer.setVolume(Math.round(state.volume)); } catch (_) {}
    }
  }

  /* ── 실시간 연동 (로컬 개별 조절 ↔ 서버 설정 비교) ───────────────────────
     전자칠판(/front)은 관리자로 로그인돼 있어도 Firebase settings/* 에 절대 쓰지 않는다.
     로컬 조절로 서버 상태와 달라진 부분이 있을 때만 오른쪽 ‘실시간 연동’ 버튼을 보여주고,
     누르면 서버의 현재 track/play/volume/background 로 즉시 되돌린다. */
  function isPlayerSyncedToServer() {
    const p = state.dbPlayer;
    if (!p) return true;
    const mode = normalizeMode(p.mode);
    if (state.isEmbed !== (mode === 'embed')) return false;
    if (Math.round(state.volume) !== Math.round(Number(p.volume) || 0)) return false;
    if (!!state.shouldPlay !== !!p.isPlaying) return false;
    if (mode === 'embed') {
      const sid = p.embedVideoId || HC.DEFAULT_EMBED_VIDEO_ID;
      return state.embedVideoId === sid;
    }
    if (mode === 'mylist' && (p.playlistId || '') !== (state.playlistId || '')) return false;
    const n = state.tracks.length;
    if (n > 0) {
      const sIdx = HC.mod(Number(p.trackIndex) || 0, n);
      if (state.playingIndex !== sIdx) return false;
    }
    return true;
  }

  function isBackgroundSyncedToServer() {
    const files = (state.manifest && state.manifest.files) || [];
    if (!files.length || state.bgIndex < 0) return true;
    const sIdx = HC.mod(Number(state.settings.background && state.settings.background.index) || 0, files.length);
    return state.bgIndex === sIdx;
  }

  function isFrontSyncedToServer() {
    return isPlayerSyncedToServer() && isBackgroundSyncedToServer();
  }

  function updateSyncButton() {
    if (!els.syncBtn) return;
    const diverged = !isFrontSyncedToServer();
    /* 강제 실시간 연동 고정 중 · TV 실시간 연동 중 · 노래 재생 일시중지 중에는 항상 숨김 */
    const hide = isTvActive() || state.forceLocked || !diverged || frontMusicPaused();
    els.syncBtn.hidden = hide;
    els.syncBtn.disabled = hide || state.frontControlsLocked;
    els.syncBtn.setAttribute('aria-hidden', String(hide));
  }

  function syncLocalToServer(message, silent) {
    const p = state.dbPlayer || state.settings.player;
    state.bgOverride = false;
    state.playerOverride = false;
    state.serverBgIndex = Number(state.settings.background && state.settings.background.index) || 0;
    if (state.manifest && state.manifest.files && state.manifest.files.length) {
      applyBackground(state.settings.background.index, false);
    }
    if (p) {
      const mode = normalizeMode(p.mode);
      state.mode = mode;
      ensurePlaylistSubscription(mode === 'mylist' ? (p.playlistId || '') : '');
      refreshEffectiveTracks(mode);
      applyVolume(p.volume);
      if (mode === 'embed') {
        const sid = p.embedVideoId || HC.DEFAULT_EMBED_VIDEO_ID;
        if (!state.isEmbed || state.embedVideoId !== sid) {
          selectEmbed(p.embedVideoId, p.embedTitle, p.isPlaying);
        } else {
          state.embedTitle = p.embedTitle || '';
          if (!!state.shouldPlay !== !!p.isPlaying) setPlaying(p.isPlaying);
          else updatePlayerUI();
        }
      } else if (state.tracks.length) {
        const sIdx = HC.mod(Number(p.trackIndex) || 0, state.tracks.length);
        if (state.isEmbed || state.playingIndex !== sIdx) selectTrack(p.trackIndex, p.isPlaying);
        else if (!!state.shouldPlay !== !!p.isPlaying) setPlaying(p.isPlaying);
        else updatePlayerUI();
      } else {
        state.isEmbed = false;
        state.currentTrack = null;
        state.playingIndex = -1;
        state.shouldPlay = !!p.isPlaying;
        updatePlayerUI();
      }
    }
    updateSyncButton();
    if (!silent) HC.toast(typeof message === 'string' && message ? message : '실시간 연동 · 서버 설정 상태에 맞췄어요.', 'ok');
  }

  /* ── 강제 실시간 연동 고정 (settings/sync.forceLocked) ────────────────────
     켜져 있으면 로컬 조절을 모두 지우고 플레이어 독·다음 배경 버튼·실시간 연동 버튼을
     숨기며 모든 로컬 핸들러를 막는다. 꺼지면 frontControls.locked / allowBackgroundNext 에
     따른 기존 허용 설정대로 즉시 돌아간다. */
  function applyForceSyncLock(forceLocked) {
    const on = forceLocked === true;
    const wasOn = state.forceLocked;
    state.forceLocked = on;
    /* TV 실시간 연동 중인 TV 계정은 강제 실시간 연동 고정(forceLocked) UI/동기화를 적용하지 않는다 (TV 조작은 서버에 쓰여 모든 화면에 반영).
       음악·볼륨 잠금(locked) · 다음 배경 허용(allowBackgroundNext)은 TV 에도 적용된다. */
    const lockUi = on && !isTvActive();
    document.body.classList.toggle('force-sync-locked', lockUi);
    if (lockUi && (!wasOn || state.playerOverride || state.bgOverride || !isFrontSyncedToServer())) {
      syncLocalToServer(null, true); /* 조용히 강제 동기화 — 토스트는 필요 시 seq 신호가 담당 */
    }
    applyFrontControlsLock(state.settings.frontControls && state.settings.frontControls.locked === true);
    applyBackgroundNextButton();
  }

  /* ── 관리자 ‘모든 화면 실시간 강제 연동’ 신호 (settings/sync.seq) ─────────
     /front 를 새로 열었을 때는 현재 seq 를 기억만 하고 토스트/강제 연동을 하지 않는다.
     seq 가 이전보다 커지면 즉시 syncLocalToServer() 로 모든 로컬 조절(곡·재생·음량·모드·배경)을
     지우고 현재 서버 상태로 맞춘다. frontControls.locked 여부와 무관하게 동작한다. */
  function handleForceSyncSignal(sync) {
    const raw = sync && typeof sync.seq === 'number' && sync.seq >= 0 ? sync.seq : 0;
    const seq = Math.floor(raw);
    if (!state.forceSyncInit) {
      state.forceSyncInit = true;
      state.lastSeenForceSyncSeq = seq;
      return;
    }
    if (seq > state.lastSeenForceSyncSeq) {
      state.lastSeenForceSyncSeq = seq;
      syncLocalToServer('관리자가 서버 상태와 실시간 연동했어요.');
    } else if (seq < state.lastSeenForceSyncSeq) {
      /* 시퀀스가 초기화되더라도 다음 증가 신호를 정상 감지하도록 기준값만 맞춘다 */
      state.lastSeenForceSyncSeq = seq;
    }
  }

  /* ── 전자칠판 로컬 컨트롤 (DB 쓰기 없음) ──────────────────────────────── */
  function markPlayerOverride() {
    state.playerOverride = true;
    updateSyncButton();
  }

  function showLocalHint() {
    if (state.localHintShown) return;
    state.localHintShown = true;
    HC.toast('이 화면에서만 조절돼요 · 서버 설정은 바뀌지 않아요', 'info');
  }

  function control(cmd) {
    if (state.frontControlsLocked || (!isTvActive() && state.forceLocked)) return; /* 관리자가 전자칠판 조작을 잠금 (TV 도 locked 는 따르고, forceLocked 만 면제) */
    if (frontMusicPaused()) return; /* 관리자가 노래 재생을 일시중지 */
    const n = state.tracks.length;
    if (isTvActive()) {
      /* TV 실시간 연동: 서버(settings/player)에 직접 쓴다 — 모든 전자칠판이 따라온다 */
      if (state.isEmbed) {
        if (cmd !== 'toggle') return;
        const nextPlay = !state.shouldPlay;
        writePlayerAsTv({ isPlaying: nextPlay, command: nextPlay ? 'play' : 'pause' });
        return;
      }
      if (!n) return;
      const cur = state.playingIndex >= 0 ? state.playingIndex : HC.mod(Number(state.dbPlayer && state.dbPlayer.trackIndex) || 0, n);
      if (cmd === 'next') writePlayerAsTv({ trackIndex: HC.mod(cur + 1, n), isPlaying: true, command: 'next' });
      else if (cmd === 'prev') writePlayerAsTv({ trackIndex: HC.mod(cur - 1, n), isPlaying: true, command: 'prev' });
      else if (cmd === 'toggle') {
        const nextPlay = !state.shouldPlay;
        writePlayerAsTv({ isPlaying: nextPlay, command: nextPlay ? 'play' : 'pause' });
      }
      return;
    }
    if (state.isEmbed) {
      /* 임베드 모드: 재생/일시정지 로컬 조절. 이전/다음은 플레이리스트 전용 */
      if (cmd !== 'toggle') return;
      setPlaying(!state.shouldPlay);
      markPlayerOverride();
      showLocalHint();
      return;
    }
    if (!n) return;
    const cur = state.playingIndex >= 0 ? state.playingIndex : HC.mod(Number(state.dbPlayer && state.dbPlayer.trackIndex) || 0, n);
    if (cmd === 'next') selectTrack(HC.mod(cur + 1, n), true);
    else if (cmd === 'prev') selectTrack(HC.mod(cur - 1, n), true);
    else if (cmd === 'toggle') setPlaying(!state.shouldPlay);
    else return;
    markPlayerOverride();
    showLocalHint();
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
      /* YouTube IFrame API 최소 안전 크기 200×200 — display:none·0×0 은 재생 불가/스로틀링을 유발 */
      width: 200,
      height: 200,
      playerVars: playerVars,
      events: {
        onReady: function () {
          state.ytReady = true;
          applyYtVolume();
          requestLowQuality();
          updateFsEmbedBg();
          const pend = state.pendingYt;
          state.pendingYt = null;
          if (pend && pend.track) loadYtTrack(pend.track, pend.play);
        },
        onStateChange: function (ev) {
          const s = ev && typeof ev.data === 'number' ? ev.data : -1;
          state.ytState = s;
          /* 플레이어가 영상을 정상 로드/재생/버퍼링하면 직전 오류 표시를 해제 */
          if (s === 1 || s === 3 || s === 5) state.ytErrored = false;
          updateFsEmbedBg();
          if (!state.usingLocal) rememberPlayTime();
          if (s === 1) { /* PLAYING */
            state.audioUnlocked = true;
            if (frontMusicPaused()) { /* 일시중지 중이면 즉시 다시 멈춤 */
              try { state.ytPlayer.pauseVideo(); } catch (_) {}
              state.ytState = 2;
              return;
            }
            state.resumeAttempts = 0;
            state.adminErrorSkipCount = 0;
            requestLowQuality();
            if (state.resumeTimer) { clearTimeout(state.resumeTimer); state.resumeTimer = null; }
            if (state.wd) {
              state.wd.stuckSince = 0;
              state.wd.retried = false;
              state.wd.lastMoveAt = Date.now();
              state.wd.nudges = 0;
              state.wd.nextNudgeAt = 0;
            }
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
              }
              return;
            }
            /* 플레이리스트: 다음 곡을 다음으로 — 실시간 연동 중이면 서버 자동 넘김 시도 */
            handleTrackEnded();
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

  function maxActiveNotes() {
    if (!state.lowPowerMode) return MAX_ACTIVE_NOTES;
    /* 제한 없음(-1) = 상한 없음 → 읽어온 활성 쪽지 전부 표시 (저사양·기본 60 상한 모두 넘김) */
    const n = state.lowPowerOptions.maxNotes;
    return n === HC.LOW_POWER_UNLIMITED ? Infinity : n;
  }
  function maxFloatEmojis() {
    if (!state.lowPowerMode) return MAX_FLOAT_EMOJIS;
    /* 제한 없음(-1) = 저사양 상한 없음 → 기본 상한(48)과 동일 (0 = 숨김은 그대로) */
    const n = state.lowPowerOptions.maxEmojis;
    return n === HC.LOW_POWER_UNLIMITED ? MAX_FLOAT_EMOJIS : n;
  }
  function lowPowerScrollFrameMs() {
    /* 저사양 모드 자동 스크롤 프레임 간격 — scrollFps(10~60) → 1000/fps ms · 제한 없음(-1) = 0(매 프레임 = 기본과 동일) */
    const lim = HC.LOW_POWER_LIMITS.scrollFps;
    const raw = Number(state.lowPowerOptions && state.lowPowerOptions.scrollFps);
    if (raw === HC.LOW_POWER_UNLIMITED) return 0;
    const fps = HC.clamp(raw || lim.def, lim.min, lim.max);
    return 1000 / fps;
  }

  /* 저사양 모드 토글 + 세부 옵션(blur·그림자·애니·상한·FPS) 즉시 반영.
     lowPowerMode false 면 lp-no-* 클래스를 모두 제거해 기본 모습/동작 100% 유지. */
  function applyLowPowerMode(fc) {
    const nextOn = !!(fc && fc.lowPowerMode === true);
    const opt = HC.normalizeLowPowerOptions(fc && fc.lowPowerOptions);
    const prevOn = state.lowPowerMode;
    const prevOpt = state.lowPowerOptions;
    state.lowPowerMode = nextOn;
    state.lowPowerOptions = opt;
    const blurOff = nextOn && opt.disableBlur === true;
    const shadowOff = nextOn && opt.disableShadows === true;
    const animOff = nextOn && opt.disableAnimations === true;
    document.body.classList.toggle('low-power', nextOn);
    document.body.classList.toggle('lp-no-blur', blurOff);
    document.body.classList.toggle('lp-no-shadow', shadowOff);
    document.body.classList.toggle('lp-no-anim', animOff);
    const capsChanged = prevOn !== nextOn || prevOpt.maxNotes !== opt.maxNotes || prevOpt.maxEmojis !== opt.maxEmojis;
    if (capsChanged) {
      trimColumns();
      if (els.emojiField) {
        const cap = maxFloatEmojis();
        while (els.emojiField.childElementCount > cap) disposeEmojiEl(els.emojiField.firstElementChild);
      }
      updateNoteScrollLoop();
    }
  }

  /* 전체 활성 메모가 상한(기본 60 · 저사양 24)을 넘을 때만 가장 오래된 말풍선부터 정리 */
  function trimColumns() {
    while (els.notesLeft.childElementCount + els.notesRight.childElementCount > maxActiveNotes()) {
      const col = els.notesLeft.childElementCount >= els.notesRight.childElementCount ? els.notesLeft : els.notesRight;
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
    trimColumns();
    state.noteEls.set(id, el);
    updateNoteScrollLoop();
  }

  /* ── 메모 스크롤: 수동 슬라이드(드래그·휠·터치) + 자동 위↔아래 왕복 ────
     자동 스크롤은 el.scrollTop 을 왕복 읽어 판단하지 않고, 열마다 소수 픽셀 위치
     누적기(colState.pos)를 권위 있는 위치로 유지한다. HiDPI/125% 배율에서 브라우저가
     scrollTop 을 정수로 반올림해도 누적기는 항상 전진하며, 끝(maxScroll)에 닿으면
     정확히 maxScroll 로 고정 → 1.3초 멈춤 → 방향 반전을 반복한다. 누적기는 실제
     사용자 스크롤(휠·터치·드래그·스크롤바) 때만 DOM 의 scrollTop 으로 다시 맞춘다. */
  function noteCols() { return [els.notesLeft, els.notesRight]; }
  function noteMax(col) { return col ? Math.max(0, col.scrollHeight - col.clientHeight) : 0; }
  function perfNow() {
    return (window.performance && typeof window.performance.now === 'function') ? window.performance.now() : Date.now();
  }
  function noteColState(i) {
    const st = state.noteScroll;
    if (!st.cols || !st.cols[i] || typeof st.cols[i].pos !== 'number') {
      st.cols = st.cols || [];
      st.cols[i] = { pos: 0, applied: 0, init: false, max: 0 };
    }
    if (typeof st.cols[i].max !== 'number') st.cols[i].max = 0;
    return st.cols[i];
  }
  /* 캐시된 maxScroll — tickNoteScroll(rAF 루프)은 매 프레임 scrollHeight/clientHeight 를 읽지 않는다.
     캐시는 쪽지 목록·내용 변경(MutationObserver → updateNoteScrollLoop → refreshNoteOverflow) 과
     ResizeObserver · resize · fullscreenchange · visibilitychange · 웹폰트 로드 때만 다시 잰다. */
  function cachedNoteMax(i) {
    return noteColState(i).max || 0;
  }
  function noteColIndex(col) {
    return col === els.notesLeft ? 0 : col === els.notesRight ? 1 : -1;
  }
  /* DOM 의 실제 scrollTop → 소수 누적기로 동기화 (사용자 스크롤·드래그·리사이즈 때만) */
  function syncNoteColPos(i, maxOpt) {
    const col = noteCols()[i];
    if (!col) return null;
    const cs = noteColState(i);
    const max = (typeof maxOpt === 'number') ? maxOpt : noteMax(col);
    cs.max = max;
    cs.pos = HC.clamp(Number(col.scrollTop) || 0, 0, max);
    cs.applied = Math.round(cs.pos);
    cs.init = true;
    return cs;
  }

  /* 스크롤 위치에 따라 위·아래 페이드 마스크 클래스를 갱신 (이미 같은 클래스면 DOM 에 쓰지 않음) */
  function updateNoteFades(col, posOpt, maxOpt) {
    if (!col) return;
    const idx = noteColIndex(col);
    const cs = idx >= 0 ? noteColState(idx) : null;
    const max = (typeof maxOpt === 'number') ? maxOpt : (cs ? cachedNoteMax(idx) : noteMax(col));
    if (max <= NOTE_SCROLL_MIN_OVERFLOW) {
      if (!cs || cs.fadeTop !== false) { if (cs) cs.fadeTop = false; if (col.classList.contains('has-top-fade')) col.classList.remove('has-top-fade'); }
      if (!cs || cs.fadeBottom !== false) { if (cs) cs.fadeBottom = false; if (col.classList.contains('has-bottom-fade')) col.classList.remove('has-bottom-fade'); }
      return;
    }
    const top = (typeof posOpt === 'number') ? posOpt : (Number(col.scrollTop) || 0);
    const wantTop = top > 4;
    const wantBottom = top < max - 4;
    if (!cs || cs.fadeTop !== wantTop) {
      if (cs) cs.fadeTop = wantTop;
      if (col.classList.contains('has-top-fade') !== wantTop) col.classList.toggle('has-top-fade', wantTop);
    }
    if (!cs || cs.fadeBottom !== wantBottom) {
      if (cs) cs.fadeBottom = wantBottom;
      if (col.classList.contains('has-bottom-fade') !== wantBottom) col.classList.toggle('has-bottom-fade', wantBottom);
    }
  }

  /* 스크롤 가능한 열에만 페이드 마스크를 켜고, 넘치는 열이 있는지 돌려준다.
     여기서 열당 한 번씩 layout 을 읽어 maxScroll 캐시를 최신으로 맞춘다. */
  function refreshNoteOverflow() {
    let overflow = false;
    noteCols().forEach(function (col, i) {
      if (!col) return;
      const max = noteMax(col);
      noteColState(i).max = max;
      const has = max > NOTE_SCROLL_MIN_OVERFLOW;
      if (has) overflow = true;
      if (col.classList.contains('is-scrollable') !== has) col.classList.toggle('is-scrollable', has);
      const cs = noteColState(i);
      updateNoteFades(col, cs.init ? cs.pos : undefined, max);
    });
    return overflow;
  }

  function markNoteUserInteract(ms) {
    const st = state.noteScroll;
    const dur = typeof ms === 'number' ? ms : TIMING.scrollUserPauseMs;
    st.userUntil = Math.max(st.userUntil, perfNow() + dur);
  }

  function stopNoteScrollLoop() {
    const st = state.noteScroll;
    if (st.raf != null) {
      cancelAnimationFrame(st.raf);
      st.raf = null;
    }
    st.lastTs = 0;
  }

  /* autoScroll 이 켜져 있고 실제로 넘치는 메모가 있을 때만 rAF 루프를 돌린다 */
  function updateNoteScrollLoop() {
    const st = state.noteScroll;
    const overflow = refreshNoteOverflow();
    const ns = state.settings.notesScroll || { autoScroll: false, speed: HC.NOTE_SCROLL_SPEED_DEFAULT };
    const want = !!ns.autoScroll && overflow && !frontNotesPaused();
    if (want && st.raf == null) {
      st.lastTs = 0;
      st.raf = requestAnimationFrame(tickNoteScroll);
    } else if (!want && st.raf != null) {
      stopNoteScrollLoop();
    }
  }

  function applyNoteScrollSettings() {
    /* speed 는 tickNoteScroll 이 매 프레임 state.settings.notesScroll.speed 를 바로 읽는다 (재로드 없이 즉시 반영) */
    updateNoteScrollLoop();
  }

  function tickNoteScroll(ts) {
    const st = state.noteScroll;
    st.raf = requestAnimationFrame(tickNoteScroll);
    const ns = state.settings.notesScroll || { autoScroll: false, speed: HC.NOTE_SCROLL_SPEED_DEFAULT };
    if (!ns.autoScroll || frontNotesPaused()) { st.lastTs = 0; return; }
    const cols = noteCols();
    /* 매 프레임 layout 을 강제하지 않는다 — 캐시된 maxScroll 만 사용 */
    let overflow = false;
    for (let i = 0; i < cols.length; i++) { if (cachedNoteMax(i) > NOTE_SCROLL_MIN_OVERFLOW) { overflow = true; break; } }
    if (!overflow) { st.lastTs = 0; return; }
    const now = (typeof ts === 'number') ? ts : perfNow();
    if (!st.lastTs) { st.lastTs = now; return; }
    /* 저사양 모드: scrollFps(기본 30 · 10~60) 간격으로 프레임 스킵(lastTs 는 갱신하지 않아 dt 에 누적) — 같은 pos 누적기·1300ms 왕복 유지 */
    if (state.lowPowerMode && (now - st.lastTs) < lowPowerScrollFrameMs()) return;
    const dt = Math.min(0.08, Math.max(0, (now - st.lastTs) / 1000));
    st.lastTs = now;
    if (st.dragging) return; /* 사용자가 잡고 있는 동안엔 절대 싸우지 않음 */
    if (now < st.userUntil) return; /* 방금 직접 스크롤한 직후엔 잠시 쉼 */
    if (now < st.pauseUntil) return; /* 끝(위/아래)에 닿은 뒤의 짧은 멈춤 */

    const speed = HC.clamp(Number(ns.speed) || HC.NOTE_SCROLL_SPEED_DEFAULT, HC.NOTE_SCROLL_SPEED_MIN, HC.NOTE_SCROLL_SPEED_MAX);
    let atEnd = true;
    let anyScrollable = false;
    for (let i = 0; i < cols.length; i++) {
      const col = cols[i];
      if (!col) continue;
      const max = cachedNoteMax(i);
      const cs = noteColState(i);
      if (!cs.init) {
        cs.pos = HC.clamp(Number(col.scrollTop) || 0, 0, max);
        cs.applied = Math.round(cs.pos);
        cs.init = true;
      }
      if (max <= NOTE_SCROLL_MIN_OVERFLOW) {
        cs.pos = HC.clamp(cs.pos, 0, max);
        updateNoteFades(col, cs.pos, max);
        continue;
      }
      anyScrollable = true;
      /* 소수 픽셀 위치 누적기 — scrollTop 반올림과 무관하게 항상 전진 */
      cs.pos = HC.clamp(cs.pos + st.dir * speed * dt, 0, max);
      const writeVal = Math.round(cs.pos);
      if (writeVal !== cs.applied) {
        col.scrollTop = writeVal;
        cs.applied = writeVal;
      }
      updateNoteFades(col, cs.pos, max);
      const done = st.dir > 0 ? cs.pos >= max - NOTE_SCROLL_EDGE : cs.pos <= NOTE_SCROLL_EDGE;
      if (!done) atEnd = false;
    }
    if (anyScrollable && atEnd) {
      /* 아래 끝 → 위로, 위 끝 → 아래로 (왕복): 끝 위치로 정확히 고정하고 hold(1.3초) 뒤 반전 */
      for (let i = 0; i < cols.length; i++) {
        const col = cols[i];
        if (!col) continue;
        const max = cachedNoteMax(i);
        if (max <= NOTE_SCROLL_MIN_OVERFLOW) continue;
        const cs = noteColState(i);
        cs.pos = st.dir > 0 ? max : 0;
        cs.applied = Math.round(cs.pos);
        col.scrollTop = cs.applied;
        updateNoteFades(col, cs.pos, max);
      }
      st.dir = st.dir > 0 ? -1 : 1;
      st.pauseUntil = now + TIMING.scrollPauseMs;
    }
  }

  /* 전체화면 전환·리사이즈 후에도 쪽지 자동 스크롤이 끊기지 않도록 다시 맞춤 */
  function resyncNotesAfterViewportChange() {
    const st = state.noteScroll;
    /* 뷰포트/전체화면 전환으로 바뀐 maxScroll 에 맞춰 실제 위치로 누적기를 다시 동기화 */
    noteCols().forEach(function (col, i) {
      if (!col) return;
      const max = noteMax(col);
      noteColState(i).max = max;
      if (Number(col.scrollTop) > max) col.scrollTop = max;
      syncNoteColPos(i, max);
      updateNoteFades(col, noteColState(i).pos, max);
    });
    refreshNoteOverflow();
    /* 전체화면 전환·리사이즈 중 브라우저가 rAF 예약을 끊었을 수 있으므로 루프를 다시 시작 */
    if (st.raf != null) { cancelAnimationFrame(st.raf); st.raf = null; }
    st.lastTs = 0;
    updateNoteScrollLoop();
  }

  function bindNoteScroll() {
    const st = state.noteScroll;
    noteCols().forEach(function (col, i) {
      if (!col) return;

      /* 마우스 휠·트랙패드: 브라우저 기본 스크롤에 맡기고 잠시 자동을 쉼 */
      col.addEventListener('wheel', function () { markNoteUserInteract(); }, { passive: true });

      /* 터치: 브라우저의 관성 스크롤(pan-y)을 그대로 쓰고, 손을 뗀 뒤 잠시 쉼 */
      col.addEventListener('touchstart', function () {
        st.touchActive = true;
        markNoteUserInteract();
      }, { passive: true });
      const endTouch = function () {
        if (!st.touchActive) return;
        st.touchActive = false;
        syncNoteColPos(i);
        markNoteUserInteract();
      };
      col.addEventListener('touchend', endTouch, { passive: true });
      col.addEventListener('touchcancel', endTouch, { passive: true });

      /* scroll: 우리가 쓴 정수 위치와 다르거나(사용자 휠·터치·스크롤바) 사용자 조작 중일 때만 누적기를 DOM 에 맞춤 */
      col.addEventListener('scroll', function () {
        const cs = noteColState(i);
        const max = cachedNoteMax(i);
        const top = Number(col.scrollTop) || 0;
        const userScrolling = st.touchActive || st.dragging || perfNow() < st.userUntil || Math.abs(top - cs.applied) > 2;
        if (userScrolling) {
          cs.pos = HC.clamp(top, 0, max);
          cs.applied = Math.round(cs.pos);
          cs.init = true;
          if (st.touchActive) markNoteUserInteract();
        }
        updateNoteFades(col, cs.pos, max);
      }, { passive: true });

      /* 마우스·펜 드래그 (전자칠판 터치스크린 포함): 잡은 채로 위아래로 밀어 스크롤 */
      col.addEventListener('pointerdown', function (ev) {
        if (ev.pointerType === 'touch') { markNoteUserInteract(); return; }
        if (ev.pointerType === 'mouse' && ev.button !== 0) return;
        if (cachedNoteMax(i) <= NOTE_SCROLL_MIN_OVERFLOW) return;
        const cs = syncNoteColPos(i) || noteColState(i);
        st.dragging = true;
        st.dragCol = col;
        st.dragPointer = ev.pointerId;
        st.dragStartY = ev.clientY;
        st.dragStartPos = cs.pos;
        col.classList.add('dragging');
        try { col.setPointerCapture(ev.pointerId); } catch (_) {}
        markNoteUserInteract();
        ev.preventDefault();
      });

      col.addEventListener('pointermove', function (ev) {
        if (!st.dragging || st.dragCol !== col || ev.pointerId !== st.dragPointer) return;
        const dy = ev.clientY - st.dragStartY;
        const cs = noteColState(i);
        const max = cachedNoteMax(i);
        cs.pos = HC.clamp(st.dragStartPos - dy, 0, max);
        cs.applied = Math.round(cs.pos);
        cs.init = true;
        col.scrollTop = cs.applied;
        updateNoteFades(col, cs.pos, max);
        ev.preventDefault();
      });

      const endDrag = function (ev) {
        if (!st.dragging || st.dragCol !== col) return;
        if (ev && ev.pointerId !== undefined && ev.pointerId !== st.dragPointer) return;
        st.dragging = false;
        st.dragPointer = null;
        col.classList.remove('dragging');
        try { if (ev && ev.pointerId !== undefined) col.releasePointerCapture(ev.pointerId); } catch (_) {}
        syncNoteColPos(i);
        markNoteUserInteract(); /* 손을 뗀 뒤에도 잠시 자동 스크롤을 쉽니다 */
      };
      col.addEventListener('pointerup', endDrag);
      col.addEventListener('pointercancel', endDrag);
      col.addEventListener('lostpointercapture', function () {
        if (st.dragging && st.dragCol === col) {
          st.dragging = false; st.dragPointer = null;
          col.classList.remove('dragging');
          syncNoteColPos(i);
          markNoteUserInteract();
        }
      });
    });

    window.addEventListener('resize', resyncNotesAfterViewportChange, { passive: true });
    document.addEventListener('fullscreenchange', resyncNotesAfterViewportChange);
    document.addEventListener('webkitfullscreenchange', resyncNotesAfterViewportChange);
    /* 탭이 다시 보일 때 rAF 가 끊겼었더라도 자동 스크롤 재시작 */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      resyncNotesAfterViewportChange();
    });
    if (typeof ResizeObserver === 'function') {
      try {
        const ro = new ResizeObserver(function () { resyncNotesAfterViewportChange(); });
        noteCols().forEach(function (col) { if (col) ro.observe(col); });
        state.noteScroll.resizeObserver = ro;
      } catch (_) {}
    }
    /* 새 쪽지 추가/삭제·내용 변경(편집)으로 높이가 바뀌면 오버플로 캐시를 다시 재고 루프를 (재)시작 */
    if (typeof MutationObserver === 'function') {
      try {
        const mo = new MutationObserver(function () { updateNoteScrollLoop(); });
        noteCols().forEach(function (col) { if (col) mo.observe(col, { childList: true, characterData: true, subtree: true }); });
        state.noteScroll.mutationObserver = mo;
      } catch (_) {}
    }
    /* 웹폰트 로드로 말풍선 높이가 바뀌면 오버플로/누적기를 다시 맞춤 */
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
      document.fonts.ready.then(function () { resyncNotesAfterViewportChange(); }).catch(function () {});
    }
  }

  /* ── 학생 페이지 QR 코드 ─────────────────────────────────────────────── */
  function qrTargetUrl() {
    try { return new URL('../', window.location.href).href; } catch (_) { return 'https://hc.jjy0205.site/'; }
  }

  function buildQrCard() {
    if (!els.qrCard || !els.qrCodeBox) return;
    const url = qrTargetUrl();
    state.qrUrl = url;
    if (els.qrUrl) {
      let host = url;
      try { host = new URL(url).host || url; } catch (_) {}
      els.qrUrl.textContent = host;
    }
    try {
      if (typeof window.qrcode !== 'function') throw new Error('qrcode library missing');
      const qr = window.qrcode(0, 'M');
      qr.addData(url, 'Byte');
      qr.make();
      els.qrCodeBox.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
      els.qrCard.setAttribute('data-url', url);
      els.qrCard.setAttribute('data-modules', String(qr.getModuleCount()));
    } catch (err) {
      state.qrFailed = true;
      els.qrCodeBox.innerHTML = '';
      els.qrCard.setAttribute('data-url', '');
      console.warn('[HC] QR code generation failed', err);
    }
  }

  function applyQrVisibility() {
    if (!els.qrCard) return;
    const show = !state.qrFailed && !!(state.settings.qrCode && state.settings.qrCode.enabled);
    els.qrCard.classList.toggle('is-hidden', !show);
    els.qrCard.setAttribute('aria-hidden', String(!show));
  }

  /* ── 전자칠판 음악·볼륨 조작 잠금 (admin 설정) ─────────────────────────── */
  function applyFrontControlsLock(locked) {
    const on = locked === true;
    state.frontControlsLocked = on;
    /* 음악·볼륨 잠금(locked)은 TV 실시간 연동 중에도 dock 을 숨긴다 (조작 불가).
       단, 강제 실시간 연동 고정(forceLocked)은 TV 실시간 연동 중에는 적용하지 않는다.
       규칙은 locked 와 무관하게 TV 의 'tv' 쓰기(곡 끝 다음 곡 등)를 계속 허용한다. */
    const hide = on || (!isTvActive() && state.forceLocked);
    document.body.classList.toggle('front-controls-locked', hide);
    if (!els.playerDock) return;
    els.playerDock.classList.toggle('is-hidden', hide);
    els.playerDock.setAttribute('aria-hidden', String(hide));
    if (hide) els.playerDock.setAttribute('inert', ''); else els.playerDock.removeAttribute('inert');
    try { els.playerDock.inert = hide; } catch (_) {}
    if (els.btnPrev) els.btnPrev.disabled = hide;
    if (els.btnPlay) els.btnPlay.disabled = hide;
    if (els.btnNext) els.btnNext.disabled = hide;
    if (els.volSlider) els.volSlider.disabled = hide;
    updateSyncButton();
  }

  /* ── 다음 배경 넘기기 버튼 (관리자가 allowBackgroundNext 를 켰을 때만) ───── */
  function backgroundNextAllowed() {
    /* TV 실시간 연동 중에도 다음 배경 넘기기 허용(allowBackgroundNext === true)을 따른다.
       단, 강제 실시간 연동 고정(forceLocked)은 TV 에게 적용되지 않는다. */
    if (!isTvActive() && state.forceLocked) return false; /* 강제 실시간 연동 고정 중에는 배경도 로컬로 못 바꿈 */
    return !!(state.settings.frontControls && state.settings.frontControls.allowBackgroundNext === true);
  }
  function applyBackgroundNextButton() {
    if (!els.bgNextBtn) return;
    const allow = backgroundNextAllowed();
    els.bgNextBtn.classList.toggle('is-hidden', !allow);
    els.bgNextBtn.setAttribute('aria-hidden', String(!allow));
    els.bgNextBtn.disabled = !allow;
    try { els.bgNextBtn.inert = !allow; } catch (_) {}
  }
  function advanceFrontBackground() {
    if (!backgroundNextAllowed()) return; /* 잠겨 있으면 절대 움직이지 않음 */
    const files = (state.manifest && state.manifest.files) || [];
    const count = files.length;
    if (count <= 0) return;
    const cur = state.bgIndex >= 0 ? state.bgIndex : HC.mod(Number(state.settings.background && state.settings.background.index) || 0, count);
    const next = HC.mod(cur + 1, count);
    if (isTvActive()) {
      /* TV 실시간 연동: 서버 settings/background 에 직접 쓴다 — 모든 전자칠판이 따라온다 */
      try {
        const req = state.db.ref('settings/background').update({ index: next, updatedAt: HC.serverTimestamp() });
        if (req && typeof req.catch === 'function') req.catch(function () {});
      } catch (_) {}
      return;
    }
    /* 전자칠판 배경만 로컬로 넘긴다 — Firebase settings/background 에는 절대 쓰지 않음 */
    state.bgOverride = true;
    applyBackground(next, false);
    updateSyncButton();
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
    setTimeout(function () { el.remove(); updateNoteScrollLoop(); }, 340);
  }

  /* 장시간 켜 둔 교실 스마트보드에서도 쪽지 캐시가 무한히 쌓이지 않게 최근 200개만 유지 */
  const MAX_NOTES_MEMO = 200;
  function rememberNote(key, note) {
    state.notesMap.set(key, note);
    if (state.notesMap.size > MAX_NOTES_MEMO) {
      const oldest = state.notesMap.keys().next().value;
      state.notesMap.delete(oldest);
    }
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

    const notesQuery = state.db.ref('notes/' + season).orderByChild('createdAt').limitToLast(NOTES_QUERY_LIMIT);

    notesQuery.once('value').then(function (snap) {
      if (state.season !== season) return;
      const list = [];
      snap.forEach(function (ch) {
        state.initialNoteIds.add(ch.key);
        const v = ch.val();
        if (v && typeof v === 'object') {
          rememberNote(ch.key, v);
          list.push({ id: ch.key, note: v });
        }
      });
      list.sort(function (a, b) { return (a.note.createdAt || 0) - (b.note.createdAt || 0); });
      const cap = maxActiveNotes();
      const activeAll = list.filter(function (x) { return x.note.deleted !== true; });
      const active = Number.isFinite(cap) ? activeAll.slice(-cap) : activeAll;
      active.forEach(function (x) { addBubble(x.id, x.note, false); });
      state.notesReady = true;
      updateNoteScrollLoop();
    }).catch(function () { state.notesReady = true; });

    const onAdded = function (snap) {
      if (state.season !== season) return;
      const note = snap.val();
      if (!note || typeof note !== 'object') return;
      rememberNote(snap.key, note);
      /* 초기 로드 쪽지는 이미 말풍선을 그렸으니 팝 사운드 없이 한 번만 무시하고 Set 에서 지운다 (Set 무한 증가 방지) */
      if (state.initialNoteIds.has(snap.key)) { state.initialNoteIds.delete(snap.key); return; }
      if (note.deleted === true) return;
      if (!state.notesReady) return;
      addBubble(snap.key, note, true);
      if (!frontNotesPaused()) state.sound.pop();
    };
    const onChanged = function (snap) {
      if (state.season !== season) return;
      const note = snap.val();
      if (!note || typeof note !== 'object') return;
      rememberNote(snap.key, note);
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
  /* 노드를 확실히 제거하고 예약된 안전 타이머·애니메이션 핸들도 정리 */
  function disposeEmojiEl(el) {
    if (!el) return;
    if (typeof el.__hcCleanup === 'function') el.__hcCleanup();
    else el.remove();
  }
  function clearEmojiField() {
    const field = els.emojiField;
    if (!field) return;
    while (field.firstElementChild) disposeEmojiEl(field.firstElementChild);
  }

  function spawnEmoji(emoji) {
    if (typeof emoji !== 'string' || !emoji) return;
    const field = els.emojiField;
    if (!field) return;
    if (frontEmojisPaused()) { /* 관리자가 전자칠판 이모지 표시를 일시중지 — 새 이모지 금지 + 진행 중 모두 제거 */
      clearEmojiField();
      return;
    }
    const cap = maxFloatEmojis();
    if (cap <= 0) { /* 저사양 옵션 maxEmojis 0 = 떠오르는 이모지 숨김 */
      clearEmojiField();
      return;
    }
    while (field.childElementCount >= cap) disposeEmojiEl(field.firstElementChild);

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

    /* 애니메이션이 끝나면(animationend · Web Animations finish/cancel) 즉시 제거하고,
       어떤 이유로 이벤트가 오지 않아도 안전 타임아웃이 확실히 제거한다 →
       시간이 흘러도 유령 노드가 쌓이지 않는다 (장시간 켜 둔 교실 스마트보드). */
    let cleaned = false;
    let safetyTimer = null;
    const cleanup = function () {
      if (cleaned) return;
      cleaned = true;
      if (safetyTimer) { clearTimeout(safetyTimer); safetyTimer = null; }
      el.remove();
    };
    el.__hcCleanup = cleanup;
    safetyTimer = setTimeout(cleanup, dur + 700);
    el.addEventListener('animationend', cleanup, { once: true });

    if (typeof el.animate === 'function') {
      try {
        const anim = el.animate([
          { transform: 'translate3d(0, 0, 0) rotate(0deg) scale(0.7)', opacity: 0 },
          { transform: 'translate3d(' + (sway * 0.35) + 'px, ' + (-rise * 0.16) + 'px, 0) rotate(' + (rot * 0.3) + 'deg) scale(1)', opacity: 1, offset: 0.12 },
          { transform: 'translate3d(' + (-sway * 0.5) + 'px, ' + (-rise * 0.45) + 'px, 0) rotate(' + (-rot * 0.4) + 'deg) scale(1)', opacity: 1, offset: 0.45 },
          { transform: 'translate3d(' + (sway * 0.6) + 'px, ' + (-rise * 0.75) + 'px, 0) rotate(' + (rot * 0.6) + 'deg) scale(1)', opacity: 1, offset: 0.75 },
          { transform: 'translate3d(' + (sway * 0.1) + 'px, ' + (-rise) + 'px, 0) rotate(' + rot + 'deg) scale(0.92)', opacity: 0 },
        ], { duration: dur, easing: 'linear' });
        if (anim) {
          anim.onfinish = cleanup;
          anim.oncancel = cleanup;
          if (anim.finished && typeof anim.finished.then === 'function') {
            anim.finished.then(cleanup).catch(cleanup);
          }
        }
      } catch (_) {}
    }
  }

  /* ── /front 에서도 로그인 계정의 역할을 확인 (admin 오류 스킵 · tv 실시간 연동) ─────
     /admin 에서 로그인해 둔 Firebase Auth 세션이 같은 출처(/front)에서도 유지되므로,
     로그인된 uid 의 roles/{uid} 를 확인해 둔다.
     · admin    : 재생 불가 곡이면 서버 settings/player 즉시 다음 곡 (기존)
     · tv       : settings/frontControls/tvLiveSync 를 구독해 true 일 때만 실시간 연동
     · 그 외    : 일반 게스트 /front (로컬 전용) */
  function detachTvLiveSync() {
    if (state.tvRef && state.tvCb) {
      try { state.tvRef.off('value', state.tvCb); } catch (_) {}
    }
    state.tvRef = null;
    state.tvCb = null;
    state.tvLiveSync = false;
  }

  function bindTvLiveSync(uid) {
    detachTvLiveSync();
    const ref = state.db.ref('settings/frontControls/tvLiveSync');
    const cb = function (snap) {
      if (state.role !== 'tv' || state.uid !== uid) return;
      const on = snap.val() === true;
      if (on === state.tvLiveSync) return;
      state.tvLiveSync = on;
      if (on) syncLocalToServer(null, true); /* 켜지는 순간 서버 상태로 맞추고 이후 모든 조작을 서버에 쓴다 */
      applyTvUi();
      if (on) HC.toast('📺 TV 실시간 연동이 켜졌어요. 이 화면에서 바꾸면 모든 화면에 바로 반영됩니다.', 'info');
    };
    ref.on('value', cb);
    state.tvRef = ref;
    state.tvCb = cb;
  }

  function bindFrontAuth() {
    if (!HC.auth || typeof HC.auth.onAuthStateChanged !== 'function') return;
    HC.auth.onAuthStateChanged(function (user) {
      const uid = user && user.uid ? user.uid : null;
      state.uid = uid;
      if (!uid) {
        state.isAdmin = false;
        state.role = null;
        detachTvLiveSync();
        applyTvUi();
        return;
      }
      HC.getUserRole(uid).then(function (role) {
        if (state.uid !== uid) return;
        state.role = role || null;
        state.isAdmin = state.role === 'admin';
        if (state.role === 'tv') {
          bindTvLiveSync(uid);
          applyTvUi();
        } else {
          detachTvLiveSync();
          applyTvUi();
        }
      }).catch(function () {
        if (state.uid !== uid) return;
        state.isAdmin = false;
        state.role = null;
        detachTvLiveSync();
        applyTvUi();
      });
    });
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
    bindFrontAuth();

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
      if (state.frontControlsLocked || (!isTvActive() && state.forceLocked)) return; /* 잠기면 볼륨 조절 불가 (TV 도 locked 는 따르고, forceLocked 만 면제) */
      const v = Number(els.volSlider.value);
      applyVolume(v);
      if (isTvActive()) { writeTvVolume(v); return; } /* TV 실시간 연동: 서버 settings/player.volume 에 쓴다 */
      state.playerOverride = true;
      updateSyncButton();
    });

    els.btnPrev.addEventListener('click', function () { control('prev'); });
    els.btnPlay.addEventListener('click', function () { control('toggle'); });
    els.btnNext.addEventListener('click', function () { control('next'); });
    if (els.bgNextBtn) els.bgNextBtn.addEventListener('click', advanceFrontBackground);
    if (els.syncBtn) els.syncBtn.addEventListener('click', syncLocalToServer);

    els.audio.addEventListener('ended', function () { if (state.usingLocal) handleTrackEnded(); });
    els.audio.addEventListener('playing', function () {
      if (frontMusicPaused()) { try { els.audio.pause(); } catch (_) {} return; }
      state.errorSkipCount = 0; hideUnlockBadge();
    });
    els.audio.addEventListener('error', function () {
      if (!state.usingLocal || !state.currentTrack) return;
      if (state.currentTrack.youtubeId) fallbackToYouTube(state.currentTrack);
    });

    loadYouTubeApi();
    state.wdTimer = setInterval(tickWatchdog, TIMING.tickMs);

    /* 탭이 백그라운드로 내려가거나 다시 보일 때 — 워치독 타이머를 리셋해 가짜 스톨을 만들지 않는다 */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { rememberPlayTime(); return; }
      if (state.wd) {
        state.wd.stuckSince = 0;
        state.wd.lastMoveAt = Date.now();
        state.wd.retried = false;
        state.wd.retryAt = 0;
        state.wd.nudges = 0;
        state.wd.nextNudgeAt = 0;
        state.wd.lastTime = ytCurrentTime();
      }
    });

    /* 오프라인: 오류 스킵·일시 재시도·워치독을 완전히 멈추고 아무것도 스킵/보고하지 않는다 */
    window.addEventListener('offline', function () {
      rememberPlayTime();
      state.pendingOnlineResume = true;
      if (state.transientRetryTimer) { clearTimeout(state.transientRetryTimer); state.transientRetryTimer = null; }
      if (state.errorSkipTimer) { clearTimeout(state.errorSkipTimer); state.errorSkipTimer = null; }
      if (state.wd) {
        state.wd.stuckSince = 0;
        state.wd.lastMoveAt = Date.now();
        state.wd.retried = false;
        state.wd.retryAt = 0;
        state.wd.nudges = 0;
        state.wd.nextNudgeAt = 0;
      }
    });

    /* 다시 온라인: 끊겼던 같은 곡을 저장된 위치(lastPlayTime)에서 자동으로 이어 재생 */
    window.addEventListener('online', function () {
      const wasPending = state.pendingOnlineResume;
      state.pendingOnlineResume = false;
      if (!state.shouldPlay || state.usingLocal || !state.ytReady || !state.ytPlayer) {
        if (state.wd) { state.wd.stuckSince = 0; state.wd.lastMoveAt = Date.now(); }
        return;
      }
      if (!state.isEmbed && (!state.currentTrack || !state.currentTrack.youtubeId)) return;
      state.transientRetryCount = 0;
      state.transientBaseTime = -1;
      state.startReloads = 0;
      reloadSameTrack(wasPending ? 'online-after-offline-error' : 'online');
    });

    buildQrCard();
    bindNoteScroll();

    state.db.ref('settings').on('value', function (snap) {
      handleSettings(snap.val());
    });
    window.addEventListener('resize', scheduleCenterVarUpdate, { passive: true });
    document.addEventListener('fullscreenchange', scheduleCenterVarUpdate);
    document.addEventListener('webkitfullscreenchange', scheduleCenterVarUpdate);
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
      document.fonts.ready.then(scheduleCenterVarUpdate).catch(function () {});
    }
    scheduleCenterVarUpdate();
  }

  boot();
})();
