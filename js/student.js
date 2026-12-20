/* ==========================================================================
   Holiday-Celebrate — js/student.js
   학생용 페이지(index.html): 지금 흐르는 노래 · 메모 전송 · 이모지 반응
   ========================================================================== */
(function () {
  'use strict';

  const HC = window.HC;
  const $ = HC.$;
  const $$ = HC.$$;

  const els = {
    configError: $('#configError'),
    nowCard: $('#nowCard'),
    nowTitle: $('#nowTitle'),
    nowArtist: $('#nowArtist'),
    nowState: $('#nowState'),
    banNotice: $('#banNotice'),
    notePausedNotice: $('#notePausedNotice'),
    notePausedText: $('#notePausedText'),
    composeCard: $('.compose-card'),
    noteForm: $('#noteForm'),
    nameInput: $('#nameInput'),
    textInput: $('#textInput'),
    charCount: $('#charCount'),
    limitHint: $('#limitHint'),
    sendBtn: $('#sendBtn'),
    formStatus: $('#formStatus'),
    viewNotesCard: $('#viewNotesCard'),
    viewNotesPaused: $('#viewNotesPaused'),
    viewNotesPausedText: $('#viewNotesPausedText'),
    recentNotes: $('#recentNotes'),
    emojiDock: $('#emojiDock'),
    emojiPausedNotice: $('#emojiPausedNotice'),
    emojiPausedText: $('#emojiPausedText'),
    dockTitle: $('#dockTitle'),
    dockViewport: $('#dockViewport'),
    dockPrev: $('#dockPrev'),
    dockNext: $('#dockNext'),
    dockDots: $('#dockDots'),
    dockButtons: $('#dockButtons'),
  };

  const EMOJI_BTN_W = 52;
  const EMOJI_GAP = 8;

  const state = {
    db: null,
    settings: HC.defaultSettings(),
    season: null,
    seasonToken: 0,
    seasonListeners: [],
    ipCountDetach: null,
    ipCountSeason: null,
    tracks: [],
    /* 커스텀 플리 (settings/player.mode === 'mylist' → list/{playlistId}) */
    playlistId: '',
    playlistListener: null,
    playlistLoaded: false,
    playlistMissing: false,
    playlistDeleted: false,
    playlistName: '',
    playlistTracks: [],
    recent: [],
    ip: null,
    ipKey: null,
    banBound: false,
    banned: false,
    ipNoteCount: 0,
    lastEmojiAt: 0,
    sending: false,
    dockKey: null,
    dockCap: 0,
    dockPages: 1,
    dockPage: 0,
    dockWidth: 0,
    dockSmoothUntil: 0,
    dockScrollTimer: 0,
    dockRaf: 0,
  };

  /* ── UI helpers ───────────────────────────────────────────────────────── */
  function clientFeatures() {
    return state.settings.clientFeatures || HC.normalizeClientFeatures(null);
  }
  function notesPaused() { return clientFeatures().studentNotes === false; }
  function emojisPaused() { return clientFeatures().studentEmojis === false; }
  function viewNotesPaused() { return clientFeatures().studentViewNotes === false; }

  function setStatus(message, kind) {
    els.formStatus.textContent = message || '';
    els.formStatus.className = 'form-status' + (kind ? ' ' + kind : '');
  }

  function updateCounter() {
    els.charCount.textContent = els.textInput.value.length + ' / ' + HC.MAX_TEXT_LEN;
  }

  function renderRecentNotes() {
    if (viewNotesPaused()) {
      /* 다른 이의 쪽지 보기 일시중지 — 다른 사람의 쪽지를 숨기고 문구는 #viewNotesPaused 에 표시 */
      els.recentNotes.innerHTML = '';
      els.recentNotes.hidden = true;
      return;
    }
    els.recentNotes.hidden = false;
    if (!state.recent.length) {
      els.recentNotes.innerHTML = '<li class="recent-empty">아직 메모가 없어요. 첫 번째 메모를 남겨 보세요!</li>';
      return;
    }
    els.recentNotes.innerHTML = state.recent.map(function (n) {
      return '<li class="recent-item">' +
        '<div class="ri-top"><span class="ri-name">' + HC.esc(n.name) + '</span>' +
        '<span class="ri-time">' + HC.esc(HC.relTime(n.createdAt)) + '</span></div>' +
        '<p class="ri-text">' + HC.esc(n.text) + '</p></li>';
    }).join('');
  }

  /* 설정(settings/clientFeatures)에 따라 학생 페이지 기능 일시중지 UI 반영 */
  function applyClientFeatures() {
    const c = clientFeatures();
    const nPaused = c.studentNotes === false;
    const ePaused = c.studentEmojis === false;
    const vPaused = c.studentViewNotes === false;
    if (els.notePausedNotice) {
      els.notePausedNotice.hidden = !nPaused;
      if (els.notePausedText) els.notePausedText.textContent = nPaused ? c.msgStudentNotes : '';
    }
    if (els.composeCard) els.composeCard.classList.toggle('is-paused', nPaused);
    if (els.noteForm) els.noteForm.classList.toggle('is-paused', nPaused);
    els.nameInput.disabled = nPaused;
    els.textInput.disabled = nPaused;
    if (nPaused) setStatus('', '');
    if (els.viewNotesPaused) {
      els.viewNotesPaused.hidden = !vPaused;
      if (els.viewNotesPausedText) els.viewNotesPausedText.textContent = vPaused ? c.msgStudentViewNotes : '';
    }
    if (els.emojiPausedNotice) {
      els.emojiPausedNotice.hidden = !ePaused;
      if (els.emojiPausedText) els.emojiPausedText.textContent = ePaused ? c.msgStudentEmojis : '';
    }
    renderBanState();
    renderRecentNotes();
  }

  /* ── Emoji dock: one single row, paged left/right (arrows + swipe) ────── */
  function computeDockCapacity() {
    const w = els.dockButtons.clientWidth;
    if (!w) return 4;
    return Math.max(1, Math.floor((w + EMOJI_GAP) / (EMOJI_BTN_W + EMOJI_GAP)));
  }

  function buildEmojiPages(emojis, cap) {
    if (!emojis.length) return [];
    const pageCount = Math.ceil(emojis.length / cap);
    const base = Math.floor(emojis.length / pageCount);
    const rem = emojis.length % pageCount;
    const pages = [];
    let idx = 0;
    for (let p = 0; p < pageCount; p++) {
      const size = base + (p < rem ? 1 : 0);
      pages.push(emojis.slice(idx, idx + size));
      idx += size;
    }
    return pages;
  }

  function emojiButtonHtml(e) {
    return '<button class="emoji-btn" type="button" data-emoji="' + HC.esc(e) + '" ' +
      'aria-label="' + HC.esc(e) + ' 반응 보내기"><span aria-hidden="true">' + HC.esc(e) + '</span></button>';
  }

  function syncDockScroll() {
    els.dockButtons.scrollLeft = state.dockPage * els.dockButtons.clientWidth;
  }

  function updateDockControls(preferPage) {
    const scroller = els.dockButtons;
    const w = Math.max(1, scroller.clientWidth);
    const maxScroll = scroller.scrollWidth - scroller.clientWidth;
    const pages = Math.max(1, state.dockPages);
    const single = pages <= 1 || maxScroll <= 1;
    els.emojiDock.classList.toggle('is-single', single);
    let page = typeof preferPage === 'number' ? preferPage : Math.round(scroller.scrollLeft / w);
    page = Math.max(0, Math.min(pages - 1, page));
    state.dockPage = page;
    els.dockPrev.disabled = single || page <= 0;
    els.dockNext.disabled = single || page >= pages - 1;
    const dots = els.dockDots.children;
    for (let i = 0; i < dots.length; i++) dots[i].classList.toggle('active', i === page);
  }

  function goToDockPage(delta) {
    const scroller = els.dockButtons;
    const pages = Math.max(1, state.dockPages);
    if (pages <= 1) return;
    const next = Math.max(0, Math.min(pages - 1, state.dockPage + delta));
    if (next === state.dockPage) return;
    state.dockPage = next;
    state.dockSmoothUntil = Date.now() + 520;
    updateDockControls(next);
    scroller.scrollTo({ left: next * scroller.clientWidth, behavior: 'smooth' });
    clearTimeout(state.dockScrollTimer);
    state.dockScrollTimer = setTimeout(function () {
      state.dockSmoothUntil = 0;
      updateDockControls();
    }, 540);
  }

  function renderDock() {
    const emojis = HC.emojiListFromSettings(state.settings);
    const cap = computeDockCapacity();
    const key = emojis.join('\u001f') + '|' + cap;
    if (key === state.dockKey) {
      renderBanState();
      return;
    }
    state.dockKey = key;
    state.dockCap = cap;
    const pages = buildEmojiPages(emojis, cap);
    state.dockPages = Math.max(1, pages.length);
    els.dockButtons.innerHTML = pages.map(function (page, i) {
      return '<div class="dock-page" data-page="' + i + '">' + page.map(emojiButtonHtml).join('') + '</div>';
    }).join('');
    els.dockDots.innerHTML = pages.length > 1 ? pages.map(function (_, i) {
      return '<span class="dock-dot" data-dot="' + i + '"></span>';
    }).join('') : '';
    if (!emojis.length) {
      els.dockTitle.textContent = '사용할 수 있는 이모지가 없어요';
    }
    state.dockWidth = els.dockButtons.clientWidth;
    state.dockPage = Math.max(0, Math.min(state.dockPage, state.dockPages - 1));
    syncDockScroll();
    renderBanState();
    updateDockControls();
  }

  function renderBanState() {
    const banned = state.banned;
    const ePaused = emojisPaused();
    els.banNotice.hidden = !banned;
    els.sendBtn.disabled = banned || notesPaused() || state.sending;
    els.emojiDock.classList.toggle('disabled', banned);
    els.emojiDock.classList.toggle('is-paused', ePaused);
    $$('.emoji-btn', els.dockButtons).forEach(function (b) { b.disabled = banned || ePaused; });
    if (banned) {
      els.dockTitle.textContent = '차단된 IP는 이모지를 보낼 수 없어요';
    } else if (HC.emojiListFromSettings(state.settings).length) {
      els.dockTitle.textContent = '이모지로 반응하기 · 버튼을 눌러 보세요';
    }
    updateLimitHint();
  }

  function updateLimitHint() {
    const l = state.settings.limits;
    const parts = [];
    if (state.banned) parts.push('차단된 IP입니다');
    if (l.maxNotesPerIp > 0) {
      const left = Math.max(0, l.maxNotesPerIp - state.ipNoteCount);
      parts.push('이 IP 메모 ' + left + '/' + l.maxNotesPerIp + '개 남음');
    }
    if (l.maxNotesPerName > 0) parts.push('이름당 최대 ' + l.maxNotesPerName + '개');
    els.limitHint.textContent = parts.join(' · ');
  }

  /* ── 커스텀 플리(My List) 구독 — 활성(soft-delete 되지 않은) 곡만 센다 ── */
  function detachPlaylist() {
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
  function ensurePlaylist(playlistId) {
    const id = playlistId || '';
    if (state.playlistId === id) return;
    detachPlaylist();
    state.playlistId = id;
    if (!id) return;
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
        state.playlistTracks = pl.deleted === true ? [] : HC.playlistActiveTracks(pl).map(function (t) {
          return {
            title: t.title,
            duration: t.durationMs > 0 ? HC.fmtDurationMs(t.durationMs) : '',
            youtubeId: t.videoId,
          };
        });
      }
      state.playlistLoaded = true;
      updatePlayerCard();
    };
    ref.on('value', cb);
    state.playlistListener = { ref: ref, cb: cb };
  }

  function updatePlayerCard() {
    const p = state.settings.player;
    const n = state.tracks.length;
    if (p.mode === 'embed') {
      /* 단일 YouTube 임베드 모드 */
      els.nowTitle.textContent = HC.embedDisplayTitle(p);
      els.nowArtist.textContent = 'YouTube 임베드 · ' + p.embedVideoId;
    } else if (p.mode === 'mylist') {
      const pn = state.playlistTracks.length;
      if (!state.playlistId) {
        els.nowTitle.textContent = '선택한 플리가 없어요';
        els.nowArtist.textContent = '관리자가 📂 My List 플리를 고르면 여기에 표시돼요';
      } else if (!state.playlistLoaded) {
        els.nowTitle.textContent = '플레이리스트 불러오는 중…';
        els.nowArtist.textContent = '';
      } else if (state.playlistDeleted) {
        els.nowTitle.textContent = '삭제된 플레이리스트예요';
        els.nowArtist.textContent = '관리자가 다른 플리를 선택하면 바뀌어요';
      } else if (state.playlistMissing) {
        els.nowTitle.textContent = '플레이리스트를 찾을 수 없어요';
        els.nowArtist.textContent = '관리자가 다른 플리를 선택하면 바뀌어요';
      } else if (!pn) {
        els.nowTitle.textContent = '플레이리스트에 곡이 없어요';
        els.nowArtist.textContent = state.playlistName || '';
      } else {
        const idx = HC.mod(Number(p.trackIndex) || 0, pn);
        const track = state.playlistTracks[idx];
        const sp = HC.splitTrackTitle(track.title);
        els.nowTitle.textContent = sp.song || track.title;
        els.nowArtist.textContent = (state.playlistName ? state.playlistName + ' · ' : '') + (sp.artist ? sp.artist + ' · ' : '') + (track.duration ? track.duration + ' · ' : '') + (idx + 1) + ' / ' + pn;
      }
    } else {
      const track = n > 0 ? state.tracks[HC.mod(p.trackIndex, n)] : null;
      if (track) {
        const sp = HC.splitTrackTitle(track.title);
        els.nowTitle.textContent = sp.song || track.title;
        els.nowArtist.textContent = (sp.artist ? sp.artist + ' · ' : '') + (track.duration || '') +
          ' · ' + (HC.mod(p.trackIndex, n) + 1) + '/' + n;
      } else if (state.season) {
        els.nowTitle.textContent = '재생 중인 곡이 없어요';
        els.nowArtist.textContent = state.season === 'christmas' ? '관리자가 곡을 고르면 여기에 표시돼요' : '곡 목록을 불러오지 못했어요';
      } else {
        els.nowTitle.textContent = '불러오는 중…';
        els.nowArtist.textContent = '';
      }
    }
    const playing = !!p.isPlaying;
    els.nowCard.classList.toggle('paused', !playing);
    els.nowState.textContent = playing ? '재생 중' : '일시정지';
    els.nowState.classList.toggle('playing', playing);
  }

  /* ── Season-scoped listeners ──────────────────────────────────────────── */
  function detachSeasonListeners() {
    state.seasonListeners.forEach(function (off) { try { off(); } catch (_) {} });
    state.seasonListeners = [];
    if (state.ipCountDetach) { try { state.ipCountDetach(); } catch (_) {} }
    state.ipCountDetach = null;
    state.ipCountSeason = null;
  }

  function subscribeIpCount(season) {
    if (!state.ipKey || state.ipCountSeason === season) return;
    if (state.ipCountDetach) { try { state.ipCountDetach(); } catch (_) {} state.ipCountDetach = null; }
    const token = state.seasonToken;
    const q = state.db.ref('notes/' + season).orderByChild('ipKey').equalTo(state.ipKey);
    const cb = function (snap) {
      if (token !== state.seasonToken) return;
      let count = 0;
      snap.forEach(function (ch) {
        const v = ch.val();
        if (v && v.deleted !== true) count++;
      });
      state.ipNoteCount = count;
      updateLimitHint();
    };
    q.on('value', cb);
    state.ipCountSeason = season;
    state.ipCountDetach = function () { q.off('value', cb); };
  }

  function switchSeason(season) {
    detachSeasonListeners();
    state.recent = [];
    state.ipNoteCount = 0;
    state.tracks = [];
    renderRecentNotes();
    updatePlayerCard();

    const token = ++state.seasonToken;

    HC.loadSongList(season).then(function (tracks) {
      if (token !== state.seasonToken) return;
      state.tracks = tracks;
      updatePlayerCard();
    });

    const notesQuery = state.db.ref('notes/' + season).orderByChild('createdAt').limitToLast(24);
    const onNotes = function (snap) {
      if (token !== state.seasonToken) return;
      const arr = [];
      snap.forEach(function (ch) {
        const v = ch.val();
        if (v && v.deleted !== true) {
          arr.push({ id: ch.key, name: v.name, text: v.text, createdAt: v.createdAt });
        }
      });
      arr.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      state.recent = arr.slice(0, 8);
      renderRecentNotes();
    };
    notesQuery.on('value', onNotes);
    state.seasonListeners.push(function () { notesQuery.off('value', onNotes); });

    subscribeIpCount(season);
    updateLimitHint();
    logVisit(season);
  }

  /* ── IP / ban ─────────────────────────────────────────────────────────── */
  function bindIpBan() {
    if (state.banBound || !state.ipKey) return;
    state.banBound = true;
    state.db.ref('ipBans/' + state.ipKey).on('value', function (snap) {
      const v = snap.val();
      state.banned = !!(v && v.banned === true);
      renderBanState();
    });
  }

  function onIpReady() {
    bindIpBan();
    if (state.season) {
      subscribeIpCount(state.season);
      logVisit(state.season);
    }
    updateLimitHint();
  }

  function logVisit(season) {
    if (!state.ip || season !== state.season) return;
    const key = 'hc_visit_' + season;
    try { if (sessionStorage.getItem(key)) return; } catch (_) {}
    state.db.ref('visitorLogs/' + season).push({
      ip: state.ip,
      ipKey: state.ipKey,
      path: '/',
      createdAt: HC.serverTimestamp(),
      deleted: false,
    }).then(function () {
      try { sessionStorage.setItem(key, '1'); } catch (_) {}
    }).catch(function () {});
  }

  /* ── Emoji reactions ──────────────────────────────────────────────────── */
  function sendEmoji(emoji) {
    const season = state.season;
    if (!season) return;
    if (emojisPaused()) { HC.toast(clientFeatures().msgStudentEmojis, 'err'); return; }
    Promise.resolve(HC.getIp()).then(function (ip) {
      if (!state.ip) { state.ip = ip; state.ipKey = HC.ipToKey(ip); onIpReady(); }
      return state.db.ref('emojis/' + season).push({
        emoji: emoji,
        ip: state.ip,
        ipKey: state.ipKey,
        createdAt: HC.serverTimestamp(),
        deleted: false,
      });
    }).catch(function (err) {
      console.warn('[HC] emoji push failed', err);
      HC.toast('반응을 보내지 못했어요. 잠시 후 다시 시도해 주세요.', 'err');
    });
  }

  /* ── Note form ────────────────────────────────────────────────────────── */
  async function countNotesBy(season, field, value) {
    const snap = await state.db.ref('notes/' + season).orderByChild(field).equalTo(value).once('value');
    let count = 0;
    snap.forEach(function (ch) {
      const v = ch.val();
      if (v && v.deleted !== true) count++;
    });
    return count;
  }

  async function submitNote() {
    if (state.sending) return;
    if (notesPaused()) { setStatus(clientFeatures().msgStudentNotes, 'err'); return; }
    const name = els.nameInput.value.trim();
    const text = els.textInput.value.trim();

    if (state.banned) { setStatus('이 IP는 차단되어 메모를 보낼 수 없어요.', 'err'); return; }
    if (!name) { setStatus('이름을 입력해 주세요.', 'err'); els.nameInput.focus(); return; }
    if (name.length > HC.MAX_NAME_LEN) { setStatus('이름은 최대 ' + HC.MAX_NAME_LEN + '자까지 쓸 수 있어요.', 'err'); return; }
    if (!text) { setStatus('메모 내용을 입력해 주세요.', 'err'); els.textInput.focus(); return; }
    if (text.length > HC.MAX_TEXT_LEN) { setStatus('메모는 최대 ' + HC.MAX_TEXT_LEN + '자까지 쓸 수 있어요.', 'err'); return; }

    state.sending = true;
    els.sendBtn.disabled = true;
    els.sendBtn.textContent = '보내는 중…';
    setStatus('', '');

    try {
      const ip = await HC.getIp();
      if (!state.ip) { state.ip = ip; state.ipKey = HC.ipToKey(ip); onIpReady(); }
      const season = state.season;
      const limits = state.settings.limits;

      if (limits.maxNotesPerIp > 0) {
        const count = await countNotesBy(season, 'ipKey', state.ipKey);
        state.ipNoteCount = count;
        updateLimitHint();
        if (count >= limits.maxNotesPerIp) {
          setStatus('이 IP에서는 메모를 최대 ' + limits.maxNotesPerIp + '개까지 보낼 수 있어요.', 'err');
          return;
        }
      }

      const nameKey = name.toLowerCase();
      if (limits.maxNotesPerName > 0) {
        const count = await countNotesBy(season, 'nameKey', nameKey);
        if (count >= limits.maxNotesPerName) {
          setStatus('같은 이름으로는 메모를 최대 ' + limits.maxNotesPerName + '개까지 보낼 수 있어요.', 'err');
          return;
        }
      }

      await state.db.ref('notes/' + season).push({
        name: name,
        nameKey: nameKey,
        text: text,
        ip: ip,
        ipKey: state.ipKey,
        createdAt: HC.serverTimestamp(),
        deleted: false,
      });

      setStatus('메모를 보냈어요! 🎄 전자칠판에 곧 나타나요.', 'ok');
      HC.toast('메모를 보냈어요!', 'ok');
      els.textInput.value = '';
      updateCounter();
    } catch (err) {
      console.warn('[HC] note push failed', err);
      const code = err && (err.code || err.message || '');
      if (String(code).indexOf('PERMISSION_DENIED') >= 0) {
        setStatus('전송 권한이 없어요. 차단된 IP이거나 허용 범위를 벗어났습니다.', 'err');
      } else {
        setStatus('전송에 실패했어요. 잠시 후 다시 시도해 주세요.', 'err');
      }
    } finally {
      state.sending = false;
      els.sendBtn.disabled = state.banned || notesPaused();
      els.sendBtn.textContent = '메모 보내기 🎄';
    }
  }

  /* ── Boot ─────────────────────────────────────────────────────────────── */
  function boot() {
    if (!HC.initFirebase()) {
      els.configError.hidden = false;
      els.nowTitle.textContent = 'Firebase에 연결할 수 없어요';
      els.nowState.textContent = '오프라인';
      els.sendBtn.disabled = true;
      return;
    }
    state.db = HC.db;

    renderDock();
    updateCounter();
    applyClientFeatures();

    els.textInput.addEventListener('input', updateCounter);
    els.noteForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      submitNote();
    });

    els.dockButtons.addEventListener('click', function (ev) {
      const btn = ev.target.closest ? ev.target.closest('.emoji-btn') : null;
      if (!btn) return;
      if (state.banned) { HC.toast('차단된 IP는 반응을 보낼 수 없습니다.', 'err'); return; }
      if (emojisPaused()) { HC.toast(clientFeatures().msgStudentEmojis, 'err'); return; }
      const now = Date.now();
      if (now - state.lastEmojiAt < HC.EMOJI_COOLDOWN_MS) return;
      state.lastEmojiAt = now;
      btn.classList.add('fired');
      setTimeout(function () { btn.classList.remove('fired'); }, 160);
      sendEmoji(btn.getAttribute('data-emoji'));
    });

    els.dockPrev.addEventListener('click', function () { goToDockPage(-1); });
    els.dockNext.addEventListener('click', function () { goToDockPage(1); });

    els.dockButtons.addEventListener('scroll', function () {
      if (Date.now() < state.dockSmoothUntil) return;
      if (state.dockRaf) return;
      state.dockRaf = requestAnimationFrame(function () {
        state.dockRaf = 0;
        if (Date.now() < state.dockSmoothUntil) return;
        updateDockControls();
      });
    }, { passive: true });
    els.dockButtons.addEventListener('scrollend', function () {
      state.dockSmoothUntil = 0;
      clearTimeout(state.dockScrollTimer);
      updateDockControls();
    });

    if (window.ResizeObserver) {
      let roRaf = 0;
      const ro = new ResizeObserver(function () {
        if (roRaf) return;
        roRaf = requestAnimationFrame(function () {
          roRaf = 0;
          const w = els.dockButtons.clientWidth;
          const cap = computeDockCapacity();
          if (w === state.dockWidth && cap === state.dockCap) { updateDockControls(); return; }
          state.dockWidth = w;
          if (cap !== state.dockCap) {
            renderDock();
          } else {
            syncDockScroll();
            updateDockControls();
          }
        });
      });
      ro.observe(els.dockButtons);
    }

    /* settings: season · allowedEmojis · limits · player · background */
    state.db.ref('settings').on('value', function (snap) {
      const next = HC.normalizeSettings(snap.val());
      const prevSeason = state.season;
      state.settings = next;
      ensurePlaylist(next.player.mode === 'mylist' ? next.player.playlistId : '');
      renderDock();
      updatePlayerCard();
      updateLimitHint();
      applyClientFeatures();
      if (next.season !== prevSeason) {
        state.season = next.season;
        switchSeason(next.season);
      }
    });

    HC.getIp().then(function (ip) {
      state.ip = ip;
      state.ipKey = HC.ipToKey(ip);
      onIpReady();
    });
  }

  boot();
})();
