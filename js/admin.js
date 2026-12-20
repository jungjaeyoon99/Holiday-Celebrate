/* ==========================================================================
   Holiday-Celebrate — js/admin.js
   관리자 콘솔(admin/index.html):
   로그인(이메일/비밀번호) → roles/{uid} === 'admin' | 'subadmin' | 'tv' 확인
   · admin    : 음악 · 배경 · 시즌 · 이모지 · 메모 제한 · 학생 메모 관리 · IP 차단/접속 기록
   · subadmin : 음악·배경 · 모든 화면 실시간 강제 연동 · 쪽지 삭제(soft-delete)만
   · tv       : 콘솔 기능 없음 — /front 실시간 연동 전용 안내 카드만
   ========================================================================== */
(function () {
  'use strict';

  const HC = window.HC;
  const $ = HC.$;

  const els = {
    loginView: $('#loginView'),
    loginForm: $('#loginForm'),
    configError: $('#configError'),
    emailInput: $('#emailInput'),
    passwordInput: $('#passwordInput'),
    loginBtn: $('#loginBtn'),
    loginMsg: $('#loginMsg'),

    denyView: $('#denyView'),
    denyUid: $('#denyUid'),
    denySignOutBtn: $('#denySignOutBtn'),

    adminView: $('#adminView'),
    whoEmail: $('#whoEmail'),
    signOutBtn: $('#signOutBtn'),
    roleBadge: $('#roleBadge'),
    tvNoticeCard: $('#tvNoticeCard'),
    tvSignOutBtn: $('#tvSignOutBtn'),
    hFrontLock: $('#hFrontLock'),

    /* 탭 UI */
    adminTabs: $('#adminTabs'),
    adminTabsButtons: HC.$$('.admin-tab'),
    tabPanels: HC.$$('.tab-panel'),
    tabNotesBadge: $('#tabNotesBadge'),
    tabMusicBadge: $('#tabMusicBadge'),

    /* 재생 불가 곡 알림 (playerErrorReports) */
    playerErrorAlert: $('#secPlayerErrors'),
    playerErrorCount: $('#playerErrorCount'),
    playerErrorList: $('#playerErrorList'),

    /* 음악 */
    musicStatePill: $('#musicStatePill'),
    musicIndex: $('#musicIndex'),
    musicTitle: $('#musicTitle'),
    musicArtist: $('#musicArtist'),
    musicPrev: $('#musicPrev'),
    musicToggle: $('#musicToggle'),
    musicNext: $('#musicNext'),
    musicRestart: $('#musicRestart'),
    musicVol: $('#musicVol'),
    musicVolOut: $('#musicVolOut'),
    musicSelect: $('#musicSelect'),
    musicTrackCount: $('#musicTrackCount'),
    autoAdvanceHint: $('#autoAdvanceHint'),
    modeList: $('#modeList'),
    modeEmbed: $('#modeEmbed'),
    modeMylist: $('#modeMylist'),
    listModePanel: $('#listModePanel'),
    embedModePanel: $('#embedModePanel'),
    embedEditor: $('#embedEditor'),
    embedReadonlyNote: $('#embedReadonlyNote'),
    embedReadonlyTitle: $('#embedReadonlyTitle'),
    embedReadonlySub: $('#embedReadonlySub'),
    mylistModePanel: $('#mylistModePanel'),
    myListActiveName: $('#myListActiveName'),
    myListTrackCount: $('#myListTrackCount'),
    myListSelect: $('#myListSelect'),
    myListChangeBtn: $('#myListChangeBtn'),
    myListHint: $('#myListHint'),
    transportHint: $('#transportHint'),
    embedVideoInput: $('#embedVideoInput'),
    embedTitleInput: $('#embedTitleInput'),
    embedLoopCheck: $('#embedLoopCheck'),
    embedApplyBtn: $('#embedApplyBtn'),

    /* 플리 · Playlist (admin ONLY) */
    secPlaylistEditor: $('#secPlaylistEditor'),
    playlistEditorMode: $('#playlistEditorMode'),
    plNameInput: $('#plNameInput'),
    plVideoInput: $('#plVideoInput'),
    plTitleInput: $('#plTitleInput'),
    plDurationInput: $('#plDurationInput'),
    plVideoChip: $('#plVideoChip'),
    plAddTrackBtn: $('#plAddTrackBtn'),
    plTracksEditor: $('#plTracksEditor'),
    plTracksEmpty: $('#plTracksEmpty'),
    plEditorCount: $('#plEditorCount'),
    plShowDeletedTracks: $('#plShowDeletedTracks'),
    plSaveBtn: $('#plSaveBtn'),
    plCancelEditBtn: $('#plCancelEditBtn'),
    plShowDeleted: $('#plShowDeleted'),
    playlistCount: $('#playlistCount'),
    plList: $('#plList'),
    plEmbedState: $('#plEmbedState'),
    plEmbedVideoInput: $('#plEmbedVideoInput'),
    plEmbedTitleInput: $('#plEmbedTitleInput'),
    plEmbedLoopCheck: $('#plEmbedLoopCheck'),
    plEmbedSaveBtn: $('#plEmbedSaveBtn'),
    plEmbedSavePlayBtn: $('#plEmbedSavePlayBtn'),
    plEmbedHint: $('#plEmbedHint'),

    /* My List 플리 선택 모달 */
    myListModal: $('#myListModal'),
    myListModalClose: $('#myListModalClose'),
    myListRows: $('#myListRows'),
    myListEmpty: $('#myListEmpty'),
    myListGoCreateBtn: $('#myListGoCreateBtn'),

    /* 배경 */
    bgCounter: $('#bgCounter'),
    bgPreview: $('#bgPreview'),
    bgPrev: $('#bgPrev'),
    bgNext: $('#bgNext'),

    /* 시즌 */
    seasonCurrent: $('#seasonCurrent'),
    seasonSelect: $('#seasonSelect'),
    seasonCustom: $('#seasonCustom'),
    seasonSave: $('#seasonSave'),

    /* 이모지 */
    emojiCount: $('#emojiCount'),
    emojiGrid: $('#emojiGrid'),
    emojiCustomInput: $('#emojiCustomInput'),
    emojiAddBtn: $('#emojiAddBtn'),
    emojiPreview: $('#emojiPreview'),
    emojiSave: $('#emojiSave'),

    /* 제한 */
    limitIp: $('#limitIp'),
    limitName: $('#limitName'),
    limitsSave: $('#limitsSave'),

    /* 쪽지 자동 스크롤 */
    noteScrollState: $('#noteScrollState'),
    noteAutoScrollToggle: $('#noteAutoScrollToggle'),
    noteAutoScrollText: $('#noteAutoScrollText'),
    noteSpeed: $('#noteSpeed'),
    noteSpeedOut: $('#noteSpeedOut'),

    /* 학생 페이지 QR 코드 */
    qrState: $('#qrState'),
    qrEnabledToggle: $('#qrEnabledToggle'),
    qrEnabledText: $('#qrEnabledText'),
    qrTargetUrl: $('#qrTargetUrl'),

    /* 전자칠판 음악·볼륨 조작 잠금 / 다음 배경 넘기기 허용 */
    frontLockState: $('#frontLockState'),
    frontLockToggle: $('#frontLockToggle'),
    frontLockText: $('#frontLockText'),
    bgNextAllowToggle: $('#bgNextAllowToggle'),
    bgNextAllowText: $('#bgNextAllowText'),
    tvLiveSyncToggle: $('#tvLiveSyncToggle'),
    tvLiveSyncText: $('#tvLiveSyncText'),
    lowPowerModeToggle: $('#lowPowerModeToggle'),
    lowPowerModeText: $('#lowPowerModeText'),
    fullscreenEmbedBgToggle: $('#fullscreenEmbedBgToggle'),
    fullscreenEmbedBgText: $('#fullscreenEmbedBgText'),

    /* 저사양 모드 세부 옵션 (settings/frontControls/lowPowerOptions) */
    lowPowerOptionsPanel: $('#lowPowerOptionsPanel'),
    lowPowerOptionsSummary: $('#lowPowerOptionsSummary'),
    lpBlurToggle: $('#lpBlurToggle'),
    lpBlurText: $('#lpBlurText'),
    lpShadowToggle: $('#lpShadowToggle'),
    lpShadowText: $('#lpShadowText'),
    lpAnimToggle: $('#lpAnimToggle'),
    lpAnimText: $('#lpAnimText'),
    lpMaxNotes: $('#lpMaxNotes'),
    lpMaxNotesOut: $('#lpMaxNotesOut'),
    lpMaxNotesUnlimited: $('#lpMaxNotesUnlimited'),
    lpMaxNotesUnlimitedText: $('#lpMaxNotesUnlimitedText'),
    lpMaxEmojis: $('#lpMaxEmojis'),
    lpMaxEmojisOut: $('#lpMaxEmojisOut'),
    lpMaxEmojisUnlimited: $('#lpMaxEmojisUnlimited'),
    lpMaxEmojisUnlimitedText: $('#lpMaxEmojisUnlimitedText'),
    lpScrollFps: $('#lpScrollFps'),
    lpScrollFpsOut: $('#lpScrollFpsOut'),
    lpScrollFpsUnlimited: $('#lpScrollFpsUnlimited'),
    lpScrollFpsUnlimitedText: $('#lpScrollFpsUnlimitedText'),
    lpPresetDefault: $('#lpPresetDefault'),
    lpPresetUltra: $('#lpPresetUltra'),

    /* 학생·전자칠판 기능 제어 (settings/clientFeatures · admin ONLY) */
    clientFeaturesState: $('#clientFeaturesState'),

    /* 모든 화면 실시간 강제 연동 */
    forceSyncBtn: $('#forceSyncBtn'),
    forceSyncMeta: $('#forceSyncMeta'),
    forceLockToggle: $('#forceLockToggle'),
    forceLockText: $('#forceLockText'),

    /* 메모 */
    notesSummary: $('#notesSummary'),
    notesSeasonSelect: $('#notesSeasonSelect'),
    notesFilterTabs: $('#notesFilterTabs'),
    notesSearch: $('#notesSearch'),
    notesList: $('#notesList'),

    /* 차단 · 기록 */
    banCount: $('#banCount'),
    banList: $('#banList'),
    logSeasonSelect: $('#logSeasonSelect'),
    logList: $('#logList'),
  };

  const state = {
    db: null,
    auth: null,
    uid: null,
    email: null,
    role: null,           /* 'admin' | 'subadmin' | 'tv' */
    settings: HC.defaultSettings(),
    seasons: [{ id: 'christmas', name: '크리스마스', emoji: '🎄' }],
    notesAllSeasons: [],
    assetSeason: null,
    assetToken: 0,
    tracks: [],
    manifest: { season: 'christmas', default: '0.png', files: ['0.png'] },
    refs: [],
    notesSeason: null,
    notesFollow: true,
    notesListener: null,
    notes: {},
    filter: 'all',
    search: '',
    editingId: null,
    pendingEmojis: [],
    emojiDirty: false,
    embedDirty: false,
    embedFetching: false,
    bans: {},
    logSeason: null,
    logsListener: null,
    logs: [],
    authToken: 0,
    booted: false,
    activeTab: 'music',
    playerErrors: {},
    playerErrorSeason: null,
    playerErrorsListener: null,
    /* 커스텀 플리 (list/{playlistId}) */
    playlists: {},
    playlistsLoaded: false,
    playlistEditingId: null,
    playlistName: '',
    playlistTracks: [],
    playlistShowDeletedTracks: false,
    playlistShowDeleted: false,
    embedCardDirty: false,
    modalOpen: false,
  };

  /* ── 탭 UI (location.hash 로 활성 탭 기억) ───────────────────────────────
     역할별 허용 탭: admin = 5탭 전부 · subadmin = 음악·배경 / 전자칠판(강제 연동만) / 쪽지 · tv = 없음 */
  const TAB_IDS = ['music', 'playlists', 'front', 'settings', 'notes', 'security'];
  const ROLE_TABS = { admin: TAB_IDS, subadmin: ['music', 'front', 'notes'], tv: [] };

  function allowedTabs() {
    if (state.role && ROLE_TABS[state.role]) return ROLE_TABS[state.role];
    return TAB_IDS;
  }

  function tabFromHash() {
    const raw = String((window.location && window.location.hash) || '').replace(/^#/, '').toLowerCase();
    return allowedTabs().indexOf(raw) >= 0 ? raw : null;
  }

  function activateTab(id, opts) {
    opts = opts || {};
    const tabs = allowedTabs();
    if (!tabs.length) return; /* tv: 탭 없음 */
    if (tabs.indexOf(id) < 0) id = tabs[0];
    const changed = state.activeTab !== id;
    state.activeTab = id;
    els.adminTabsButtons.forEach(function (btn) {
      const on = btn.getAttribute('data-tab') === id;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
      btn.tabIndex = on ? 0 : -1;
      if (on && els.adminTabs && typeof els.adminTabs.scrollTo === 'function') {
        const target = btn.offsetLeft - (els.adminTabs.clientWidth - btn.offsetWidth) / 2;
        try { els.adminTabs.scrollTo({ left: Math.max(0, target), behavior: opts.smooth ? 'smooth' : 'auto' }); } catch (_) {}
      }
    });
    els.tabPanels.forEach(function (panel) {
      const on = panel.getAttribute('data-panel') === id;
      panel.hidden = !on;
      panel.classList.toggle('is-active', on);
    });
    const want = '#' + id;
    if (window.location && window.location.hash !== want) {
      try { window.history.replaceState(null, '', want); } catch (_) { window.location.hash = id; }
    }
    if (changed && opts.focus) {
      const active = els.adminTabsButtons.find(function (b) { return b.getAttribute('data-tab') === id; });
      if (active) active.focus();
    }
  }

  function syncTabFromHash() {
    const tabs = allowedTabs();
    if (!tabs.length) return; /* tv: 탭 없음 */
    activateTab(tabFromHash() || tabs[0]);
  }

  /* ── 역할별 화면 구성 (admin · subadmin · tv) ─────────────────────────── */
  function applyRoleUi(role) {
    state.role = role || null;
    const isTv = role === 'tv';
    const isSub = role === 'subadmin';
    document.body.setAttribute('data-role', role || '');
    if (els.roleBadge) {
      els.roleBadge.textContent = role === 'subadmin' ? 'SUBADMIN' : role === 'tv' ? 'TV' : 'ADMIN';
      els.roleBadge.classList.toggle('role-subadmin', isSub);
      els.roleBadge.classList.toggle('role-tv', isTv);
    }
    if (els.adminTabs) els.adminTabs.hidden = isTv;
    if (els.tvNoticeCard) els.tvNoticeCard.hidden = !isTv;
    if (isTv) {
      els.tabPanels.forEach(function (p) { p.hidden = true; p.classList.remove('is-active'); });
    }
    /* 단일 임베드 편집 입력은 admin ONLY — subadmin 에게는 읽기 전용 안내만 */
    if (els.embedEditor) els.embedEditor.hidden = role !== 'admin';
    if (els.embedReadonlyNote) els.embedReadonlyNote.hidden = role === 'admin';
    if (els.tabPlaylists) els.tabPlaylists.hidden = role !== 'admin';
    if (els.hFrontLock) els.hFrontLock.textContent = isSub ? '🔄 모든 화면 실시간 강제 연동' : '🎛 전자칠판 조작 권한';
    if (els.playerErrorAlert) els.playerErrorAlert.hidden = true;
    if (role !== 'admin') closeMyListModal();
  }

  /* 이 역할이 settings/player 에 기록할 lastAdvanceBy 값 (규칙이 역할별로 강제) */
  function actorLabel() {
    return state.role === 'subadmin' ? 'subadmin' : 'admin';
  }

  /* ── 공통 helpers ─────────────────────────────────────────────────────── */
  function friendlyErr(err) {
    const s = String((err && (err.code || err.message)) || err || '');
    if (s.indexOf('PERMISSION_DENIED') >= 0) {
      return '권한이 없습니다 (database.rules.json 게시와 roles/{UID}="admin" 을 확인하세요)';
    }
    return s || '알 수 없는 오류';
  }

  function onVal(ref, event, fn) {
    ref.on(event, fn);
    state.refs.push({ ref: ref, event: event, fn: fn });
  }

  function detachAll() {
    state.refs.forEach(function (l) { try { l.ref.off(l.event, l.fn); } catch (_) {} });
    state.refs = [];
    if (state.notesListener) { try { state.notesListener.off(); } catch (_) {} state.notesListener = null; }
    if (state.logsListener) { try { state.logsListener.off(); } catch (_) {} state.logsListener = null; }
    if (state.playerErrorsListener) { try { state.playerErrorsListener.off(); } catch (_) {} state.playerErrorsListener = null; }
    state.playerErrorSeason = null;
  }

  function showView(name) {
    els.loginView.hidden = name !== 'login';
    els.denyView.hidden = name !== 'deny';
    els.adminView.hidden = name !== 'admin';
  }

  function setLoginMsg(msg) {
    els.loginMsg.textContent = msg || '';
  }

  function loginErr(err) {
    const code = String((err && err.code) || '');
    if (code.indexOf('invalid-email') >= 0) return '이메일 형식이 올바르지 않습니다.';
    if (code.indexOf('user-not-found') >= 0) return '등록되지 않은 이메일입니다.';
    if (code.indexOf('wrong-password') >= 0) return '비밀번호가 올바르지 않습니다.';
    if (code.indexOf('invalid-credential') >= 0) return '이메일 또는 비밀번호가 올바르지 않습니다.';
    if (code.indexOf('too-many-requests') >= 0) return '로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    if (code.indexOf('network') >= 0) return '네트워크 오류입니다. 연결을 확인해 주세요.';
    if (code.indexOf('operation-not-allowed') >= 0) return '이메일/비밀번호 로그인이 Firebase Console 에서 아직 사용 설정되지 않았습니다.';
    return '로그인에 실패했습니다. ' + (err && err.message ? err.message : '');
  }

  /* ── 시즌 목록 ────────────────────────────────────────────────────────── */
  function seasonIds(include) {
    const ids = [];
    state.seasons.forEach(function (s) { if (ids.indexOf(s.id) < 0) ids.push(s.id); });
    (state.notesAllSeasons || []).forEach(function (id) { if (id && ids.indexOf(id) < 0) ids.push(id); });
    if (include && ids.indexOf(include) < 0) ids.push(include);
    return ids;
  }

  function seasonLabel(id) {
    const s = state.seasons.find(function (x) { return x.id === id; });
    return id + (s && s.name ? ' — ' + s.name : '') + (s && s.emoji ? ' ' + s.emoji : '');
  }

  function refreshSeasonSelects() {
    const build = function (sel, value) {
      if (!sel) return;
      const ids = seasonIds(value);
      const sig = ids.join('|');
      if (sel.getAttribute('data-sig') !== sig) {
        sel.innerHTML = ids.map(function (id) {
          return '<option value="' + HC.esc(id) + '">' + HC.esc(seasonLabel(id)) + '</option>';
        }).join('');
        sel.setAttribute('data-sig', sig);
      }
      if (value) sel.value = value;
    };
    build(els.seasonSelect, state.settings.season);
    build(els.notesSeasonSelect, state.notesSeason);
    build(els.logSeasonSelect, state.logSeason);
  }

  function discoverSeasons() {
    HC.loadSeasons().then(function (res) {
      state.seasons = res.seasons;
      refreshSeasonSelects();
      renderSeasonSection();
    });
    state.db.ref('notes').once('value').then(function (snap) {
      const ids = [];
      snap.forEach(function (ch) { if (ch.key) ids.push(ch.key); });
      state.notesAllSeasons = ids;
      refreshSeasonSelects();
      renderSeasonSection();
    }).catch(function () {});
  }

  /* ── 렌더: 전체 ───────────────────────────────────────────────────────── */
  function renderAll(seasonChanged) {
    const isAdmin = state.role === 'admin';
    if (isAdmin) setPlayerErrorsSeason(state.settings.season);
    renderPlayerSection();
    if (isAdmin) renderPlaylistSection();
    renderMyListModal();
    renderBackgroundSection();
    renderSeasonSection();
    if (!state.emojiDirty) state.pendingEmojis = state.settings.allowedEmojis.slice();
    renderEmojiEditor();
    syncLimitInputs();
    renderNoteScrollSection();
    renderQrSection();
    renderFrontLockSection();
    renderClientFeaturesSection();
    renderForceSyncSection();
    refreshSeasonSelects();

    const season = state.settings.season;
    if (state.notesFollow && state.notesSeason !== season) setNotesSeason(season);
    /* ipBans · visitorLogs · playerErrorReports 는 admin 전용 읽기 — subadmin 은 구독하지 않는다 (PERMISSION_DENIED 0건) */
    if (isAdmin && !state.logSeason) setLogSeason(season);
    if (state.assetSeason !== season) ensureAssets(season);
    if (seasonChanged && state.notesSeason && state.notesSeason !== season && !state.notesFollow) { /* 유지 */ }
  }

  /* ── 재생 불가 곡 알림 (playerErrorReports · append-only · admin 전용 읽기) ──
     학생/게스트 /front 가 YouTube 오류(2/5/100/101/150)를 만나면 playerErrorReports/{season}
     에 한 번 보고하고 로컬에서 다음 곡으로 넘어간다. 관리자 화면은 미해결(deleted !== true)
     보고를 모아 곡 단위로 묶어 보여주고, ‘다음 곡으로 넘기기’ / ‘확인(숨김 · soft delete)’을
     제공한다. 서버 삭제(remove)는 규칙상 불가. */
  function setPlayerErrorsSeason(season) {
    if (!season || state.playerErrorSeason === season) return;
    if (state.playerErrorsListener) { try { state.playerErrorsListener.off(); } catch (_) {} state.playerErrorsListener = null; }
    state.playerErrorSeason = season;
    state.playerErrors = {};
    renderPlayerErrorAlert();
    const ref = state.db.ref('playerErrorReports/' + season);
    const cb = function (snap) {
      const obj = snap.val();
      state.playerErrors = obj && typeof obj === 'object' ? obj : {};
      renderPlayerErrorAlert();
    };
    ref.on('value', cb);
    state.playerErrorsListener = { off: function () { ref.off('value', cb); } };
  }

  function unresolvedErrorGroups() {
    const groups = {};
    Object.keys(state.playerErrors || {}).forEach(function (id) {
      const r = state.playerErrors[id];
      if (!r || typeof r !== 'object' || r.deleted === true) return;
      const key = String(r.trackIndex) + '|' + String(r.videoId) + '|' + String(r.errorCode);
      if (!groups[key]) {
        groups[key] = { trackIndex: Number(r.trackIndex) || 0, videoId: String(r.videoId || ''), errorCode: Number(r.errorCode) || 0, ids: [], count: 0, latest: 0 };
      }
      groups[key].ids.push(id);
      groups[key].count++;
      groups[key].latest = Math.max(groups[key].latest, Number(r.createdAt) || 0);
    });
    return Object.keys(groups).map(function (k) { return groups[k]; })
      .sort(function (a, b) { return a.trackIndex - b.trackIndex || b.latest - a.latest; });
  }

  function renderPlayerErrorAlert() {
    const groups = unresolvedErrorGroups();
    const total = groups.reduce(function (s, g) { return s + g.count; }, 0);
    if (els.tabMusicBadge) {
      els.tabMusicBadge.hidden = groups.length === 0;
      els.tabMusicBadge.textContent = String(groups.length);
    }
    if (!els.playerErrorAlert) return;
    els.playerErrorAlert.hidden = groups.length === 0;
    if (els.playerErrorCount) els.playerErrorCount.textContent = groups.length ? (groups.length + '곡 · 보고 ' + total + '건') : '';
    if (!els.playerErrorList) return;
    els.playerErrorList.innerHTML = groups.map(function (g) {
      const track = state.tracks.length ? state.tracks[HC.mod(g.trackIndex, state.tracks.length)] : null;
      const label = '#' + (g.trackIndex + 1) + ' · ' + g.videoId + ' · 오류 ' + g.errorCode;
      return '<li class="pe-item" data-track-index="' + g.trackIndex + '" data-video-id="' + HC.esc(g.videoId) + '" data-error-code="' + g.errorCode + '">' +
        '<div class="pe-info">' +
          '<span class="pe-track">' + HC.esc(label) + '</span>' +
          (track ? '<span class="pe-name">' + HC.esc(track.title) + '</span>' : '') +
          (g.count > 1 ? '<span class="pe-count">×' + g.count + ' 보고</span>' : '') +
        '</div>' +
        '<div class="pe-actions">' +
          '<button class="btn ghost sm" type="button" data-pe-action="advance">다음 곡으로 넘기기</button>' +
          '<button class="btn ghost sm" type="button" data-pe-action="dismiss">확인(숨김)</button>' +
        '</div>' +
      '</li>';
    }).join('');
  }

  function dismissErrorReports(ids) {
    const season = state.playerErrorSeason || state.settings.season;
    return Promise.all((ids || []).map(function (id) {
      return state.db.ref('playerErrorReports/' + season + '/' + id).update({
        deleted: true, deletedAt: Date.now(), deletedBy: state.uid,
      });
    }));
  }

  function advanceFromErrorGroup(g) {
    const n = state.tracks.length;
    if (!n) return Promise.reject(new Error('곡 목록을 불러오지 못했어요'));
    const p = state.settings.player;
    const reportIdx = HC.mod(g.trackIndex, n);
    const curIdx = p.mode === 'embed' ? null : HC.mod(Number(p.trackIndex) || 0, n);
    const from = (curIdx === null || curIdx !== reportIdx) ? reportIdx : curIdx;
    const next = HC.mod(from + 1, n);
    const payload = {
      trackIndex: next,
      isPlaying: true,
      volume: p.volume,
      command: 'next',
      commandSeq: (Number(p.commandSeq) || 0) + 1,
      updatedAt: HC.serverTimestamp(),
      mode: 'list',
      playlistId: '',
      embedVideoId: p.embedVideoId || HC.DEFAULT_EMBED_VIDEO_ID,
      embedTitle: p.embedTitle || '',
      embedLoop: p.embedLoop !== false,
      startedAt: HC.serverTimestamp(),
      trackDurationMs: HC.trackDurationMs(state.tracks[next]),
      lastAdvanceBy: 'admin',
    };
    return state.db.ref('settings/player').update(payload).then(function () { return next; });
  }

  function handlePlayerErrorAction(ev) {
    if (state.role !== 'admin') return; /* playerErrorReports 는 admin 전용 */
    const btn = ev.target.closest ? ev.target.closest('[data-pe-action]') : null;
    if (!btn) return;
    const li = btn.closest ? btn.closest('.pe-item') : null;
    if (!li) return;
    const action = btn.getAttribute('data-pe-action');
    const trackIndex = Number(li.getAttribute('data-track-index'));
    const g = unresolvedErrorGroups().find(function (x) { return x.trackIndex === trackIndex; });
    if (!g) return;
    const ids = g.ids;
    btn.disabled = true;
    if (action === 'dismiss') {
      dismissErrorReports(ids).then(function () {
        HC.toast('재생 불가 곡 알림을 숨겼어요. (기록은 남아 있어요)', 'ok');
      }).catch(function (err) {
        HC.toast('알림 숨김 실패: ' + friendlyErr(err), 'err');
      }).finally(function () { btn.disabled = false; });
      return;
    }
    if (action === 'advance') {
      const wasEmbed = state.settings.player.mode === 'embed';
      advanceFromErrorGroup(g).then(function (next) {
        return dismissErrorReports(ids).then(function () { return next; });
      }).then(function (next) {
        HC.toast((wasEmbed ? '플레이리스트 모드로 바꾸며 ' : '') + '다음 곡으로 넘겼어요: #' + (next + 1), 'ok');
      }).catch(function (err) {
        HC.toast('다음 곡 넘기기 실패: ' + friendlyErr(err), 'err');
      }).finally(function () { btn.disabled = false; });
    }
  }

  function ensureAssets(season) {
    const token = ++state.assetToken;
    state.assetSeason = season;
    Promise.all([HC.loadBackgroundManifest(season), HC.loadSongList(season)]).then(function (res) {
      if (token !== state.assetToken || state.settings.season !== season) return;
      state.manifest = res[0];
      state.tracks = res[1];
      renderPlayerSection();
      renderBackgroundSection();
      renderPlayerErrorAlert(); /* 곡 목록 로드 후 곡 제목 포함해 다시 그림 */
    });
  }

  /* ── 커스텀 플리(My List) · 재생 모드 helpers ─────────────────────────────
     재생 모드: 'list' (기본 list.txt 51곡) | 'embed' (단일 YouTube 임베드) | 'mylist' (관리자가 만든 list/{playlistId})
     mylist 재생 큐 · 곡 수 · 드롭다운은 항상 활성(soft-delete 되지 않은) 곡만 사용한다. */
  function currentPlayerMode(p) {
    p = p || state.settings.player;
    return p.mode === 'embed' ? 'embed' : p.mode === 'mylist' ? 'mylist' : 'list';
  }

  /* 모드별 재생 목록 (모든 항목 { videoId, title, durationMs }) */
  function effectiveTracksFor(mode, playlistId) {
    if (mode === 'mylist') {
      const pl = state.playlists[playlistId];
      if (!pl || pl.deleted === true) return [];
      return HC.playlistActiveTracks(pl).map(function (t) {
        return { videoId: t.videoId, title: t.title, durationMs: Number(t.durationMs) || 0 };
      });
    }
    return state.tracks.map(function (t) {
      return { videoId: t.youtubeId || '', title: t.title, durationMs: HC.trackDurationMs(t) };
    });
  }

  function trackDurationAt(mode, playlistId, idx) {
    const list = effectiveTracksFor(mode, playlistId);
    if (!list.length) return HC.clampTrackDurationMs(0);
    const t = list[HC.mod(Number(idx) || 0, list.length)];
    return HC.clampTrackDurationMs(t.durationMs);
  }

  /* ── 렌더: 음악 ───────────────────────────────────────────────────────── */
  function renderPlayerSection() {
    const p = state.settings.player;
    const curMode = currentPlayerMode(p);
    const isEmbed = curMode === 'embed';
    const isMylist = curMode === 'mylist';
    const list = effectiveTracksFor(curMode, p.playlistId);
    const n = list.length;
    const idx = n > 0 ? HC.mod(Number(p.trackIndex) || 0, n) : 0;
    const track = n > 0 ? list[idx] : null;
    const pl = isMylist ? state.playlists[p.playlistId] : null;

    if (isEmbed) {
      els.musicIndex.textContent = 'EMBED · 반복 ' + (p.embedLoop ? 'ON' : 'OFF');
      els.musicTitle.textContent = HC.embedDisplayTitle(p);
      els.musicArtist.textContent = '단일 YouTube 임베드 · ' + p.embedVideoId;
    } else if (isMylist) {
      els.musicIndex.textContent = n > 0 ? (idx + 1) + ' / ' + n : '0 / 0';
      if (!p.playlistId) {
        els.musicTitle.textContent = '선택한 플리가 없어요';
        els.musicArtist.textContent = '📂 My List 버튼을 눌러 플리를 골라 주세요';
      } else if (!pl && !state.playlistsLoaded) {
        els.musicTitle.textContent = '플리를 불러오는 중…';
        els.musicArtist.textContent = p.playlistId;
      } else if (!pl) {
        els.musicTitle.textContent = '플리를 찾을 수 없어요';
        els.musicArtist.textContent = '📂 My List 버튼을 눌러 다른 플리를 골라 주세요';
      } else if (pl.deleted === true) {
        els.musicTitle.textContent = '삭제된 플레이리스트예요';
        els.musicArtist.textContent = '📂 My List 버튼을 눌러 다른 플리를 골라 주세요';
      } else if (!track) {
        els.musicTitle.textContent = '플리에 재생할 곡이 없어요';
        els.musicArtist.textContent = pl.name;
      } else {
        const sp = HC.splitTrackTitle(track.title);
        els.musicTitle.textContent = sp.song || track.title;
        els.musicArtist.textContent = (sp.artist ? sp.artist + ' · ' : '') + pl.name + ' · ' + (idx + 1) + ' / ' + n;
      }
    } else {
      els.musicIndex.textContent = n > 0 ? (idx + 1) + ' / ' + n : '— / —';
      if (track) {
        const sp = HC.splitTrackTitle(track.title);
        els.musicTitle.textContent = sp.song || track.title;
        els.musicArtist.textContent = sp.artist || '—';
      } else {
        els.musicTitle.textContent = '곡 목록을 불러오지 못했어요';
        els.musicArtist.textContent = state.settings.season + '/song/list.txt 를 확인해 주세요';
      }
    }

    els.musicStatePill.textContent = p.isPlaying ? '● 재생 중' : '❚❚ 일시정지';
    els.musicStatePill.classList.toggle('playing', p.isPlaying);
    els.musicToggle.textContent = p.isPlaying ? '⏸ 일시정지' : '▶ 재생';

    /* 재생 모드 토글 · 패널 */
    els.modeList.classList.toggle('active', curMode === 'list');
    els.modeEmbed.classList.toggle('active', isEmbed);
    if (els.modeMylist) els.modeMylist.classList.toggle('active', isMylist);
    els.modeList.setAttribute('aria-checked', String(curMode === 'list'));
    els.modeEmbed.setAttribute('aria-checked', String(isEmbed));
    if (els.modeMylist) els.modeMylist.setAttribute('aria-checked', String(isMylist));
    els.listModePanel.hidden = curMode !== 'list';
    els.embedModePanel.hidden = !isEmbed;
    if (els.mylistModePanel) els.mylistModePanel.hidden = !isMylist;
    const noTransport = isEmbed || (isMylist && n === 0);
    els.musicPrev.disabled = noTransport;
    els.musicNext.disabled = noTransport;
    els.musicPrev.title = isEmbed ? '플레이리스트 모드에서만 사용할 수 있어요' : (isMylist && n === 0 ? '플리에 재생할 곡이 없어요' : '');
    els.musicNext.title = els.musicPrev.title;
    els.transportHint.hidden = !isEmbed;
    if (isEmbed) {
      els.transportHint.textContent = '이전/다음 곡은 플레이리스트 모드에서만 동작해요 · ↺ 처음부터는 임베드 영상을 처음부터 다시 재생합니다.';
    }
    /* 서버 자동 다음 곡용 길이 안내 (settings/player.trackDurationMs / startedAt) */
    if (els.autoAdvanceHint) {
      if (isEmbed) {
        els.autoAdvanceHint.textContent = '서버 자동 넘김은 플레이리스트 모드에서만 동작해요.';
      } else if (isMylist) {
        if (track) {
          const durMs = HC.clampTrackDurationMs(track.durationMs);
          els.autoAdvanceHint.textContent = 'My List 곡 길이: ' + (HC.fmtDurationMs(track.durationMs) || '—') + ' (' + durMs + 'ms) · 곡이 끝나면 플리 안에서 다음 곡으로 넘어가요(전체 반복)';
        } else {
          els.autoAdvanceHint.textContent = 'My List 곡 길이: —';
        }
      } else if (track) {
        const durMs = HC.trackDurationMs(state.tracks[idx]);
        const started = Number(p.startedAt) > 0 ? '시작 시각 기록됨' : '시작 시각 기록 없음';
        els.autoAdvanceHint.textContent = '서버 자동 넘김용 길이: ' + (state.tracks[idx].duration || '—') + ' (' + durMs + 'ms) · ' + started;
      } else {
        els.autoAdvanceHint.textContent = '서버 자동 넘김용 길이: —';
      }
    }

    if (document.activeElement !== els.musicVol) {
      els.musicVol.value = String(p.volume);
      els.musicVol.style.setProperty('--vol', p.volume + '%');
      els.musicVolOut.textContent = p.volume + '%';
    }

    /* 임베드 입력칸 (admin — 사용자가 편집 중이면 덮어쓰지 않음) */
    if (!state.embedDirty) {
      const watch = HC.youtubeWatchUrl(p.embedVideoId);
      if (document.activeElement !== els.embedVideoInput) els.embedVideoInput.value = watch;
      if (document.activeElement !== els.embedTitleInput) els.embedTitleInput.value = p.embedTitle || '';
      els.embedLoopCheck.checked = p.embedLoop !== false;
    }
    /* subadmin 읽기 전용 임베드 안내 */
    if (els.embedReadonlyTitle) els.embedReadonlyTitle.textContent = HC.embedDisplayTitle(p);
    if (els.embedReadonlySub) els.embedReadonlySub.textContent = 'YouTube 임베드 · ' + p.embedVideoId + ' · 반복 ' + (p.embedLoop ? 'ON' : 'OFF');

    /* 플리 탭의 단일 임베드 설정 카드 (admin) */
    if (els.plEmbedVideoInput && !state.embedCardDirty) {
      const watch2 = HC.youtubeWatchUrl(p.embedVideoId);
      if (document.activeElement !== els.plEmbedVideoInput) els.plEmbedVideoInput.value = watch2;
      if (document.activeElement !== els.plEmbedTitleInput) els.plEmbedTitleInput.value = p.embedTitle || '';
      els.plEmbedLoopCheck.checked = p.embedLoop !== false;
    }
    if (els.plEmbedState) {
      els.plEmbedState.textContent = '현재: ' + HC.embedDisplayTitle(p) + ' · ' + p.embedVideoId + ' · 반복 ' + (p.embedLoop ? 'ON' : 'OFF');
    }

    const sel = els.musicSelect;
    const sig = n + '|' + state.settings.season;
    if (curMode === 'list' && sel.getAttribute('data-sig') !== sig) {
      sel.innerHTML = state.tracks.map(function (t, i) {
        return '<option value="' + i + '">' + (i + 1) + '. ' + HC.esc(t.title) +
          (t.duration ? ' (' + HC.esc(t.duration) + ')' : '') + '</option>';
      }).join('');
      sel.setAttribute('data-sig', sig);
      els.musicTrackCount.textContent = n ? '(' + n + '곡)' : '';
    }
    if (curMode === 'list' && n > 0) sel.value = String(idx);
    sel.disabled = curMode !== 'list' || n === 0;

    /* My List 모드 패널 (활성 곡만 — soft-delete 곡은 건너뜀) */
    if (isMylist) {
      const activePl = pl && pl.deleted !== true ? pl : null;
      if (els.myListActiveName) els.myListActiveName.textContent = activePl ? activePl.name : (pl && pl.deleted ? pl.name + ' (삭제됨)' : (p.playlistId ? '…' : '—'));
      const msig = p.playlistId + '|' + list.map(function (t) { return t.videoId + ':' + t.title + ':' + t.durationMs; }).join('~');
      if (els.myListSelect) {
        if (els.myListSelect.getAttribute('data-sig') !== msig) {
          els.myListSelect.innerHTML = list.map(function (t, i) {
            return '<option value="' + i + '">' + (i + 1) + '. ' + HC.esc(t.title) +
              (t.durationMs ? ' (' + HC.esc(HC.fmtDurationMs(t.durationMs)) + ')' : '') + '</option>';
          }).join('');
          els.myListSelect.setAttribute('data-sig', msig);
          if (els.myListTrackCount) els.myListTrackCount.textContent = n ? '(' + n + '곡)' : '';
        }
        if (n > 0) els.myListSelect.value = String(idx);
        els.myListSelect.disabled = n === 0;
      }
      if (els.myListHint) {
        if (pl && pl.deleted === true) els.myListHint.textContent = '삭제된 플리예요. 📂 My List 버튼을 눌러 다른 플리를 선택해 주세요.';
        else if (n === 0) els.myListHint.textContent = '재생할 곡이 없어요. 📂 My List 버튼을 눌러 다른 플리를 선택해 주세요.';
        else els.myListHint.textContent = '📂 My List 버튼을 다시 누르면 다른 플리를 고를 수 있어요. 곡이 끝나면 플리 안에서 다음 곡으로 넘어가요(전체 반복).';
      }
    }
  }

  function writePlayer(patch) {
    patch = patch || {};
    const p = state.settings.player;
    const curMode = currentPlayerMode(p);
    const patchedMode = patch.mode === 'embed' ? 'embed' : patch.mode === 'mylist' ? 'mylist' : patch.mode === 'list' ? 'list' : curMode;
    const patchedPlaylistId = patchedMode === 'mylist'
      ? (patch.playlistId !== undefined ? patch.playlistId : p.playlistId)
      : '';
    const baseIdxRaw = Number(p.trackIndex) || 0;
    const baseList = effectiveTracksFor(patchedMode, patchedPlaylistId);
    const baseIdx = baseList.length > 0 ? HC.mod(baseIdxRaw, baseList.length) : baseIdxRaw;
    const base = {
      trackIndex: baseIdxRaw,
      isPlaying: p.isPlaying,
      volume: p.volume,
      command: p.command || '',
      commandSeq: p.commandSeq || 0,
      updatedAt: HC.serverTimestamp(),
      mode: patchedMode,
      playlistId: patchedPlaylistId,
      embedVideoId: p.embedVideoId || HC.DEFAULT_EMBED_VIDEO_ID,
      embedTitle: p.embedTitle || '',
      embedLoop: p.embedLoop !== false,
      /* 서버 자동 다음 곡 시간 검증용 — 곡이 바뀔 때마다 startedAt/trackDurationMs 를 다시 기록 */
      startedAt: Number(p.startedAt) > 0 ? Math.round(Number(p.startedAt)) : HC.serverTimestamp(),
      trackDurationMs: Number(p.trackDurationMs) > 0
        ? HC.clampTrackDurationMs(p.trackDurationMs)
        : trackDurationAt(patchedMode, patchedPlaylistId, baseIdx),
      lastAdvanceBy: actorLabel(),
    };
    const next = Object.assign({}, base, patch);
    if (patch.commandSeq === undefined) next.commandSeq = base.commandSeq + 1;
    next.mode = patchedMode;
    next.playlistId = patchedPlaylistId;
    next.lastAdvanceBy = actorLabel();
    next.updatedAt = HC.serverTimestamp();

    const nextList = effectiveTracksFor(next.mode, next.playlistId);
    const nextN = nextList.length;
    const nextIdx = nextN > 0 ? HC.mod(Number(next.trackIndex) || 0, nextN) : (Number(next.trackIndex) || 0);
    next.trackIndex = nextIdx;
    /* 곡 변경 · 처음부터(restart) · 새 선택(select: 드롭다운/모드 전환/플리 선택) · 모드·플리 변경 · 일시정지→재생(resume) → 서버 곡 시계를 지금으로 */
    const clockReset = patch.startedAt !== undefined
      || nextIdx !== baseIdx
      || next.mode !== curMode
      || (next.mode === 'mylist' && next.playlistId !== p.playlistId)
      || patch.command === 'restart'
      || patch.command === 'select'
      || (next.mode === 'list' && curMode === 'embed')
      || (next.isPlaying === true && p.isPlaying !== true);
    if (clockReset) next.startedAt = HC.serverTimestamp();
    if (clockReset || !(Number(next.trackDurationMs) > 0)) {
      next.trackDurationMs = trackDurationAt(next.mode, next.playlistId, nextIdx);
    } else {
      next.trackDurationMs = HC.clampTrackDurationMs(next.trackDurationMs);
    }
    return state.db.ref('settings/player').update(next).then(function () { return true; }).catch(function (err) {
      HC.toast('음악 제어 실패: ' + friendlyErr(err), 'err');
      return false;
    });
  }

  /* ── 재생 모드: 플레이리스트 ↔ 단일 YouTube 임베드 ↔ My List ──────────── */
  function setPlayerMode(mode) {
    if (mode === 'mylist') { openMyListModal(); return; }
    const p = state.settings.player;
    const cur = currentPlayerMode(p);
    if (cur === mode) return;
    if (mode === 'embed') {
      writePlayer({ mode: 'embed', playlistId: '', isPlaying: p.isPlaying, command: 'select' });
      HC.toast('단일 YouTube 임베드 모드로 바꿨어요.', 'ok');
      if (state.role === 'admin' && !p.embedTitle) autoFillEmbedTitle(p.embedVideoId);
    } else {
      writePlayer({ mode: 'list', playlistId: '', isPlaying: p.isPlaying, command: 'select' });
      HC.toast('플레이리스트 모드로 바꿨어요.', 'ok');
    }
  }

  async function autoFillEmbedTitle(videoId) {
    if (state.role !== 'admin') return; /* 임베드 영상·제목은 admin 만 바꿀 수 있다 (규칙) */
    if (state.embedFetching || state.settings.player.embedTitle) return;
    state.embedFetching = true;
    try {
      const title = await HC.fetchYouTubeTitle(videoId);
      if (title && !state.settings.player.embedTitle) {
        await writePlayer({ embedTitle: title });
        HC.toast('YouTube 제목을 불러와 표시 제목으로 저장했어요.', 'info');
      }
    } catch (_) {
      /* 제목 조회 실패 → 'YouTube Embed (<id>)' 로 표시 */
    } finally {
      state.embedFetching = false;
    }
  }

  async function applyEmbed() {
    if (state.role !== 'admin') return; /* 단일 임베드 영상·제목 변경은 admin ONLY */
    const raw = els.embedVideoInput.value.trim();
    const id = HC.parseYouTubeVideoId(raw);
    if (!id) {
      HC.toast('올바른 YouTube 주소나 11자 영상 ID를 입력해 주세요.', 'err');
      els.embedVideoInput.focus();
      return;
    }
    let title = els.embedTitleInput.value.trim().slice(0, HC.MAX_EMBED_TITLE_LEN);
    const loop = els.embedLoopCheck.checked;
    els.embedApplyBtn.disabled = true;
    els.embedApplyBtn.textContent = '적용 중…';
    try {
      if (!title) {
        title = await HC.fetchYouTubeTitle(id);
        if (title) els.embedTitleInput.value = title;
      }
      state.embedDirty = false;
      state.embedCardDirty = false;
      await writePlayer({ mode: 'embed', playlistId: '', embedVideoId: id, embedTitle: title || '', embedLoop: loop, isPlaying: true, command: 'select' });
      HC.toast(title ? '임베드를 적용했어요: ' + title : '임베드를 적용했어요. (' + id + ')', 'ok');
    } finally {
      els.embedApplyBtn.disabled = false;
      els.embedApplyBtn.textContent = '임베드 적용 · 저장';
    }
  }

  const writeVolumeDebounced = HC.debounce(function (v) {
    const p = state.settings.player;
    const patch = { volume: Math.round(v), updatedAt: HC.serverTimestamp(), lastAdvanceBy: actorLabel() };
    /* 규칙상 admin/subadmin 은 startedAt > 0 인 완전한 player 모양만 쓸 수 있다 (예전 DB 보호) */
    if (!(Number(p.startedAt) > 0)) patch.startedAt = HC.serverTimestamp();
    /* 예전 DB 에 playlistId 가 없어도 규칙의 hasChildren 을 통과하도록 항상 함께 기록 */
    patch.playlistId = p.mode === 'mylist' ? p.playlistId : '';
    state.db.ref('settings/player').update(patch).catch(function (err) {
      HC.toast('음량 저장 실패: ' + friendlyErr(err), 'err');
    });
  }, 180);

  /* ── 렌더: 배경 ───────────────────────────────────────────────────────── */
  function renderBackgroundSection() {
    const files = state.manifest.files && state.manifest.files.length ? state.manifest.files : ['0.png'];
    const idx = HC.mod(state.settings.background.index, files.length);
    const file = files[idx];
    els.bgCounter.textContent = (idx + 1) + ' / ' + files.length + ' · ' + file;
    const url = HC.backgroundUrl(state.settings.season, file);
    if (els.bgPreview.getAttribute('data-url') !== url) {
      els.bgPreview.src = url;
      els.bgPreview.setAttribute('data-url', url);
      els.bgPreview.alt = '현재 배경 미리보기 · ' + file;
    }
  }

  function stepBackground(delta) {
    const files = state.manifest.files && state.manifest.files.length ? state.manifest.files : ['0.png'];
    const idx = HC.mod(state.settings.background.index, files.length);
    const next = HC.mod(idx + delta, files.length);
    state.db.ref('settings/background').update({ index: next, updatedAt: HC.serverTimestamp() }).catch(function (err) {
      HC.toast('배경 변경 실패: ' + friendlyErr(err), 'err');
    });
  }

  /* ── 렌더: 시즌 ───────────────────────────────────────────────────────── */
  function renderSeasonSection() {
    els.seasonCurrent.textContent = '현재: ' + state.settings.season;
    refreshSeasonSelects();
  }

  /* ── 렌더: 이모지 ─────────────────────────────────────────────────────── */
  function renderEmojiEditor() {
    const list = state.pendingEmojis;
    els.emojiCount.textContent = list.length + '개 사용 중' + (state.emojiDirty ? ' · 저장 안 됨' : '');
    els.emojiGrid.innerHTML = HC.EMOJI_PRESETS.map(function (e) {
      const on = list.indexOf(e) >= 0;
      return '<button type="button" class="emoji-chip' + (on ? ' selected' : '') + '" data-emoji="' + HC.esc(e) +
        '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + HC.esc(e) + ' ' + (on ? '끄기' : '켜기') + '">' + HC.esc(e) + '</button>';
    }).join('');
    els.emojiPreview.innerHTML = list.length
      ? list.map(function (e) {
          return '<span class="emoji-pill">' + HC.esc(e) +
            '<button type="button" data-remove-emoji="' + HC.esc(e) + '" aria-label="' + HC.esc(e) + ' 빼기">×</button></span>';
        }).join('')
      : '<span class="empty">켜진 이모지가 없어요. 하나 이상 켜 주세요.</span>';
  }

  function togglePendingEmoji(emoji) {
    const i = state.pendingEmojis.indexOf(emoji);
    if (i >= 0) {
      state.pendingEmojis.splice(i, 1);
    } else {
      if (state.pendingEmojis.length >= 24) { HC.toast('이모지는 최대 24개까지 켤 수 있어요.', 'err'); return; }
      state.pendingEmojis.push(emoji);
    }
    state.emojiDirty = true;
    renderEmojiEditor();
  }

  function addCustomEmoji() {
    const raw = els.emojiCustomInput.value.trim();
    if (!raw) return;
    if (raw.length > 16) { HC.toast('이모지는 16자 이하로 입력해 주세요.', 'err'); return; }
    if (state.pendingEmojis.indexOf(raw) >= 0) { HC.toast('이미 켜져 있는 이모지예요.', 'info'); return; }
    if (state.pendingEmojis.length >= 24) { HC.toast('이모지는 최대 24개까지 켤 수 있어요.', 'err'); return; }
    state.pendingEmojis.push(raw);
    state.emojiDirty = true;
    els.emojiCustomInput.value = '';
    renderEmojiEditor();
  }

  function saveEmojis() {
    const list = state.pendingEmojis.slice();
    if (!list.length) { HC.toast('이모지를 최소 1개 선택해 주세요.', 'err'); return; }
    els.emojiSave.disabled = true;
    state.db.ref('settings/allowedEmojis').set(list).then(function () {
      state.emojiDirty = false;
      renderEmojiEditor();
      HC.toast('이모지 설정을 저장했어요.', 'ok');
    }).catch(function (err) {
      HC.toast('저장 실패: ' + friendlyErr(err), 'err');
    }).finally(function () {
      els.emojiSave.disabled = false;
    });
  }

  /* ── 렌더: 메모 제한 ──────────────────────────────────────────────────── */
  function syncLimitInputs() {
    const l = state.settings.limits;
    if (document.activeElement !== els.limitIp) els.limitIp.value = String(l.maxNotesPerIp);
    if (document.activeElement !== els.limitName) els.limitName.value = String(l.maxNotesPerName);
  }

  function parseLimitInput(input) {
    const n = Number(input.value);
    if (!Number.isFinite(n) || n < 0 || n > 10000 || Math.floor(n) !== n) return null;
    return Math.floor(n);
  }

  function saveLimits() {
    const maxIp = parseLimitInput(els.limitIp);
    const maxName = parseLimitInput(els.limitName);
    if (maxIp === null || maxName === null) {
      HC.toast('제한은 0 ~ 10000 사이의 정수로 입력해 주세요. (0 = 무제한)', 'err');
      return;
    }
    els.limitsSave.disabled = true;
    state.db.ref('settings/limits').update({ maxNotesPerIp: maxIp, maxNotesPerName: maxName }).then(function () {
      HC.toast('메모 제한을 저장했어요.', 'ok');
    }).catch(function (err) {
      HC.toast('저장 실패: ' + friendlyErr(err), 'err');
    }).finally(function () {
      els.limitsSave.disabled = false;
    });
  }

  /* ── 렌더: 쪽지 자동 스크롤 ──────────────────────────────────────────── */
  function setNoteSpeedSliderUI(v) {
    const val = Math.round(HC.clamp(Number(v) || HC.NOTE_SCROLL_SPEED_DEFAULT, HC.NOTE_SCROLL_SPEED_MIN, HC.NOTE_SCROLL_SPEED_MAX));
    els.noteSpeedOut.textContent = val + ' px/s';
    const pct = ((val - HC.NOTE_SCROLL_SPEED_MIN) / (HC.NOTE_SCROLL_SPEED_MAX - HC.NOTE_SCROLL_SPEED_MIN)) * 100;
    els.noteSpeed.style.setProperty('--vol', pct.toFixed(1) + '%');
  }

  function renderNoteScrollSection() {
    const ns = state.settings.notesScroll;
    const on = !!ns.autoScroll;
    els.noteAutoScrollToggle.classList.toggle('on', on);
    els.noteAutoScrollToggle.setAttribute('aria-pressed', String(on));
    els.noteAutoScrollText.textContent = on ? '켜짐' : '꺼짐';
    els.noteScrollState.textContent = on ? ('켜짐 · ' + ns.speed + ' px/s') : '꺼짐';
    if (document.activeElement !== els.noteSpeed) {
      els.noteSpeed.value = String(ns.speed);
      setNoteSpeedSliderUI(ns.speed);
    }
  }

  function writeNoteScroll(patch, okMsg) {
    return state.db.ref('settings/notesScroll').update(patch).then(function () {
      if (okMsg) HC.toast(okMsg, 'ok');
    }).catch(function (err) {
      HC.toast('자동 스크롤 설정 저장 실패: ' + friendlyErr(err), 'err');
    });
  }

  let noteSpeedTimer = null;
  let noteSpeedPending = null;

  function flushNoteSpeed(withToast) {
    if (noteSpeedTimer) { clearTimeout(noteSpeedTimer); noteSpeedTimer = null; }
    if (noteSpeedPending === null) return;
    const v = noteSpeedPending;
    noteSpeedPending = null;
    writeNoteScroll({ speed: v }, withToast ? ('쪽지 자동 스크롤 속도를 ' + v + ' px/s 로 저장했어요.') : '');
  }

  /* ── 렌더: 학생 페이지 QR 코드 ──────────────────────────────────────── */
  function renderQrSection() {
    const on = !!state.settings.qrCode.enabled;
    els.qrEnabledToggle.classList.toggle('on', on);
    els.qrEnabledToggle.setAttribute('aria-pressed', String(on));
    els.qrEnabledText.textContent = on ? '표시 중' : '숨김';
    els.qrState.textContent = on ? '전자칠판에 표시 중' : '숨김';
  }

  /* ── 렌더: 전자칠판 음악·볼륨 조작 허용 / 다음 배경 넘기기 허용 ───────────────
     두 토글 모두 ON(오른쪽·초록) = 허용 중, OFF(왼쪽·회색) = 차단됨.
     · 음악·볼륨: ON = 허용 중 → settings/frontControls/locked = false
     ·           OFF = 차단됨 → settings/frontControls/locked = true
     · 다음 배경: ON = 허용 중 → settings/frontControls/allowBackgroundNext = true
     ·           OFF = 차단됨 → settings/frontControls/allowBackgroundNext = false */
  function renderFrontLockSection() {
    const locked = !!state.settings.frontControls.locked;
    const allowMusic = !locked;
    els.frontLockToggle.classList.toggle('on', allowMusic);
    els.frontLockToggle.setAttribute('aria-pressed', String(allowMusic));
    els.frontLockText.textContent = allowMusic ? '허용 중' : '차단됨';
    const bgNext = !!state.settings.frontControls.allowBackgroundNext;
    const tvOn = !!(state.settings.frontControls && state.settings.frontControls.tvLiveSync);
    els.bgNextAllowToggle.classList.toggle('on', bgNext);
    els.bgNextAllowToggle.setAttribute('aria-pressed', String(bgNext));
    els.bgNextAllowText.textContent = bgNext ? '허용 중' : '차단됨';
    if (els.tvLiveSyncToggle) {
      els.tvLiveSyncToggle.classList.toggle('on', tvOn);
      els.tvLiveSyncToggle.setAttribute('aria-pressed', String(tvOn));
      if (els.tvLiveSyncText) els.tvLiveSyncText.textContent = tvOn ? '허용 중' : '차단됨';
    }
    /* 저사양 모드 (4GB RAM · TV 최적화) — ON(오른쪽·초록) = 켜짐 / OFF(왼쪽·회색) = 꺼짐 */
    const lowPower = !!(state.settings.frontControls && state.settings.frontControls.lowPowerMode);
    if (els.lowPowerModeToggle) {
      els.lowPowerModeToggle.classList.toggle('on', lowPower);
      els.lowPowerModeToggle.setAttribute('aria-pressed', String(lowPower));
      if (els.lowPowerModeText) els.lowPowerModeText.textContent = lowPower ? '켜짐' : '꺼짐';
    }
    /* 전체화면 임베드 배경 모드 — ON(오른쪽·초록) = 켜짐 / OFF(왼쪽·회색) = 꺼짐 */
    const fsEmbedBg = !!(state.settings.frontControls && state.settings.frontControls.fullscreenEmbedBg);
    if (els.fullscreenEmbedBgToggle) {
      els.fullscreenEmbedBgToggle.classList.toggle('on', fsEmbedBg);
      els.fullscreenEmbedBgToggle.setAttribute('aria-pressed', String(fsEmbedBg));
      if (els.fullscreenEmbedBgText) els.fullscreenEmbedBgText.textContent = fsEmbedBg ? '켜짐' : '꺼짐';
    }
    els.frontLockState.textContent = '음악 ' + (allowMusic ? '허용' : '차단') + ' · 배경 ' + (bgNext ? '허용' : '차단');
    renderLowPowerOptionsSection();
  }

  /* ── 저사양 모드 세부 옵션 (settings/frontControls/lowPowerOptions · admin only) ──
     토글은 “효과 켜짐 = ON(오른쪽·초록)” 으로 표시하고 저장 플래그는 반대로 매핑한다.
     · 배경 흐림 ON(켜짐) = disableBlur false / OFF(꺼짐) = disableBlur true
     · 그림자 ON = disableShadows false / OFF = disableShadows true
     · 애니메이션 ON = disableAnimations false / OFF = disableAnimations true */
  function lowPowerOptionsState() {
    return HC.normalizeLowPowerOptions(state.settings.frontControls && state.settings.frontControls.lowPowerOptions);
  }

  /* 숫자 제한 3종의 "제한 없음"(-1) 미니 토글 — ON(오른쪽·초록) = 제한 켜짐 / OFF(왼쪽·회색) = 제한 없음.
     "제한 없음" 동안에도 슬라이더의 마지막 숫자 값을 기억해 두어, 제한을 다시 켜면 그대로 복원한다. */
  const lpUnlimitedMemory = {
    maxNotes: HC.DEFAULT_LOW_POWER_OPTIONS.maxNotes,
    maxEmojis: HC.DEFAULT_LOW_POWER_OPTIONS.maxEmojis,
    scrollFps: HC.DEFAULT_LOW_POWER_OPTIONS.scrollFps,
  };
  function lpLimitEls(kind) {
    if (kind === 'maxNotes') return { input: els.lpMaxNotes, out: els.lpMaxNotesOut, toggle: els.lpMaxNotesUnlimited, text: els.lpMaxNotesUnlimitedText };
    if (kind === 'maxEmojis') return { input: els.lpMaxEmojis, out: els.lpMaxEmojisOut, toggle: els.lpMaxEmojisUnlimited, text: els.lpMaxEmojisUnlimitedText };
    return { input: els.lpScrollFps, out: els.lpScrollFpsOut, toggle: els.lpScrollFpsUnlimited, text: els.lpScrollFpsUnlimitedText };
  }
  function lpLimitMeta(kind) {
    if (kind === 'maxNotes') return { lim: HC.LOW_POWER_LIMITS.maxNotes, unit: '개', name: '쪽지 수' };
    if (kind === 'maxEmojis') return { lim: HC.LOW_POWER_LIMITS.maxEmojis, unit: '개', name: '동시 이모지' };
    return { lim: HC.LOW_POWER_LIMITS.scrollFps, unit: 'fps', name: '자동 스크롤 FPS' };
  }
  function lpFormatValue(kind, v) {
    const meta = lpLimitMeta(kind);
    return meta.unit === 'fps' ? (v + ' fps') : (v + meta.unit);
  }

  function setLpSliderUI(input, out, value, lim, unit) {
    const unlimited = value === HC.LOW_POWER_UNLIMITED;
    if (out) {
      out.textContent = unlimited ? '제한 없음' : (unit === 'fps' ? (value + ' fps') : (value + unit));
      out.classList.toggle('is-unlimited', unlimited);
    }
    if (input && !unlimited) {
      const v = Math.round(HC.clamp(Number(value), lim.min, lim.max));
      const pct = lim.max > lim.min ? ((v - lim.min) / (lim.max - lim.min)) * 100 : 0;
      input.style.setProperty('--vol', pct.toFixed(1) + '%');
    }
  }

  function lpSummaryText(o) {
    return '흐림 ' + (o.disableBlur ? '끔' : '켬') + ' · 그림자 ' + (o.disableShadows ? '끔' : '켬') +
      ' · 애니 ' + (o.disableAnimations ? '끔' : '켬') +
      ' · ' + (o.maxNotes === HC.LOW_POWER_UNLIMITED ? '쪽지 제한 없음' : '쪽지 ' + o.maxNotes + '개') +
      ' · ' + (o.maxEmojis === HC.LOW_POWER_UNLIMITED ? '이모지 제한 없음' : '이모지 ' + o.maxEmojis + '개') +
      ' · ' + (o.scrollFps === HC.LOW_POWER_UNLIMITED ? 'FPS 제한 없음' : o.scrollFps + 'fps');
  }

  function renderLowPowerOptionsSection() {
    const fc = state.settings.frontControls || {};
    const lowPower = fc.lowPowerMode === true;
    const o = HC.normalizeLowPowerOptions(fc.lowPowerOptions);
    if (els.lowPowerOptionsPanel) els.lowPowerOptionsPanel.hidden = !lowPower;
    const setT = function (btn, txt, on) {
      if (!btn) return;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', String(on));
      if (txt) txt.textContent = on ? '켜짐' : '꺼짐';
    };
    setT(els.lpBlurToggle, els.lpBlurText, o.disableBlur === false);
    setT(els.lpShadowToggle, els.lpShadowText, o.disableShadows === false);
    setT(els.lpAnimToggle, els.lpAnimText, o.disableAnimations === false);
    /* 숫자 제한 3종 — 값이 -1(제한 없음)이면 토글 OFF(왼쪽·회색) + 슬라이더 비활성(마지막 숫자 값 유지) + 배지 "제한 없음" */
    ['maxNotes', 'maxEmojis', 'scrollFps'].forEach(function (kind) {
      const e = lpLimitEls(kind);
      const meta = lpLimitMeta(kind);
      const val = o[kind];
      const unlimited = val === HC.LOW_POWER_UNLIMITED;
      if (unlimited) {
        /* 슬라이더가 보여주던 마지막 숫자 값을 기억하고 비활성 상태로 그대로 둔다 */
        if (e.input) {
          const shown = Number(e.input.value);
          if (Number.isFinite(shown) && shown >= meta.lim.min && shown <= meta.lim.max) lpUnlimitedMemory[kind] = Math.round(shown);
          if (document.activeElement !== e.input) e.input.value = String(lpUnlimitedMemory[kind]);
          e.input.disabled = true;
          e.input.setAttribute('aria-disabled', 'true');
        }
      } else {
        lpUnlimitedMemory[kind] = val;
        if (e.input) {
          if (document.activeElement !== e.input) e.input.value = String(val);
          e.input.disabled = false;
          e.input.setAttribute('aria-disabled', 'false');
        }
      }
      if (e.input && e.input.closest) {
        const fieldEl = e.input.closest('.lp-slider-field');
        if (fieldEl) fieldEl.classList.toggle('is-unlimited', unlimited);
      }
      if (e.toggle) {
        e.toggle.classList.toggle('on', !unlimited);
        e.toggle.setAttribute('aria-pressed', String(!unlimited));
      }
      if (e.text) e.text.textContent = unlimited ? '제한 없음' : '제한 켜짐';
      setLpSliderUI(e.input, e.out, unlimited ? HC.LOW_POWER_UNLIMITED : val, meta.lim, meta.unit);
    });
    if (els.lowPowerOptionsSummary) els.lowPowerOptionsSummary.textContent = lpSummaryText(o);
  }

  /* settings/frontControls/lowPowerOptions 전체(6필드)를 한 번에 저장하고 실패 시 롤백 */
  function writeLowPowerOptions(options, okMsg) {
    const next = HC.normalizeLowPowerOptions(options);
    const fc = state.settings.frontControls;
    const prev = fc.lowPowerOptions ? Object.assign({}, fc.lowPowerOptions) : null;
    fc.lowPowerOptions = next;
    renderLowPowerOptionsSection();
    return state.db.ref('settings/frontControls/lowPowerOptions').set(next).then(function () {
      if (okMsg) HC.toast(okMsg, 'ok');
      return true;
    }).catch(function (err) {
      if (prev) fc.lowPowerOptions = prev; else delete fc.lowPowerOptions;
      renderLowPowerOptionsSection();
      HC.toast('저사양 세부 옵션 저장 실패: ' + friendlyErr(err), 'err');
      return false;
    });
  }

  /* ── 학생·전자칠판 기능 제어 (settings/clientFeatures · admin ONLY) ───────
     토글 ON(오른쪽·초록) = 허용 중 (값 !== false) / OFF(왼쪽·회색) = 일시중지 (false).
     문구 6종은 160자 이하, 빈 문자열은 클라이언트가 기본 문구로 대체한다. */
  const CLIENT_FEATURE_DEFS = [
    { key: 'studentNotes', msgKey: 'msgStudentNotes', name: '학생 쪽지 전송' },
    { key: 'studentEmojis', msgKey: 'msgStudentEmojis', name: '학생 이모지 전송' },
    { key: 'studentViewNotes', msgKey: 'msgStudentViewNotes', name: '다른 이의 쪽지 보기' },
    { key: 'frontNotes', msgKey: 'msgFrontNotes', name: '전자칠판 쪽지 표시' },
    { key: 'frontMusic', msgKey: 'msgFrontMusic', name: '전자칠판 노래 재생' },
    { key: 'frontEmojis', msgKey: 'msgFrontEmojis', name: '전자칠판 이모지 표시' },
  ];
  function cfDom(key) {
    const cap = key.charAt(0).toUpperCase() + key.slice(1);
    return {
      row: document.querySelector('.cf-row[data-cf-key="' + key + '"]'),
      toggle: document.getElementById('cf' + cap + 'Toggle'),
      text: document.getElementById('cf' + cap + 'Text'),
      input: document.getElementById('cf' + cap + 'Msg'),
      save: document.getElementById('cf' + cap + 'Save'),
    };
  }
  function renderClientFeaturesSection() {
    const cf = state.settings.clientFeatures || HC.normalizeClientFeatures(null);
    let paused = 0;
    CLIENT_FEATURE_DEFS.forEach(function (def) {
      const d = cfDom(def.key);
      if (!d.toggle) return;
      const on = cf[def.key] !== false;
      if (!on) paused++;
      d.toggle.classList.toggle('on', on);
      d.toggle.setAttribute('aria-pressed', String(on));
      if (d.text) d.text.textContent = on ? '허용 중' : '일시중지';
      if (d.row) d.row.classList.toggle('is-paused', !on);
      const msg = cf[def.msgKey] || HC.DEFAULT_CLIENT_FEATURES[def.msgKey];
      if (d.input && document.activeElement !== d.input) d.input.value = msg;
    });
    if (els.clientFeaturesState) {
      els.clientFeaturesState.textContent = paused
        ? ('일시중지 ' + paused + ' / ' + CLIENT_FEATURE_DEFS.length)
        : ('모두 허용 중 (' + CLIENT_FEATURE_DEFS.length + ')');
    }
  }
  function writeClientFeatureFlag(def, next) {
    const cf = state.settings.clientFeatures;
    const prev = cf[def.key] !== false;
    cf[def.key] = next;
    renderClientFeaturesSection();
    const flagPatch = {};
    flagPatch[def.key] = next;
    state.db.ref('settings/clientFeatures').update(flagPatch).then(function () {
      HC.toast(def.name + (next ? ' 기능을 다시 허용했어요.' : ' 기능을 일시중지했어요.'), 'ok');
    }).catch(function (err) {
      cf[def.key] = prev;
      renderClientFeaturesSection();
      HC.toast('기능 제어 설정 저장 실패: ' + friendlyErr(err), 'err');
    });
  }
  function saveClientFeatureMessage(def) {
    const d = cfDom(def.key);
    if (!d.input) return;
    const cf = state.settings.clientFeatures;
    const prev = cf[def.msgKey];
    const raw = String(d.input.value || '').trim().slice(0, HC.MAX_CLIENT_FEATURE_MSG_LEN);
    d.input.value = raw;
    cf[def.msgKey] = raw || HC.DEFAULT_CLIENT_FEATURES[def.msgKey];
    renderClientFeaturesSection();
    const msgPatch = {};
    msgPatch[def.msgKey] = raw;
    state.db.ref('settings/clientFeatures').update(msgPatch).then(function () {
      HC.toast(raw ? (def.name + ' 일시중지 문구를 저장했어요.') : (def.name + ' 일시중지 문구를 기본 문구로 되돌렸어요.'), 'ok');
    }).catch(function (err) {
      cf[def.msgKey] = prev;
      renderClientFeaturesSection();
      HC.toast('일시중지 문구 저장 실패: ' + friendlyErr(err), 'err');
    });
  }

  /* ── 렌더: 모든 화면 실시간 강제 연동 (settings/sync) ───────────────────── */
  function renderForceSyncSection() {
    const sync = state.settings.sync || { seq: 0, updatedAt: 0, forceLocked: false };
    if (els.forceSyncMeta) {
      if (Number(sync.updatedAt) > 0) {
        els.forceSyncMeta.textContent = '마지막 강제 연동: ' + HC.fmtDateTime(sync.updatedAt) + ' (' + HC.relTime(sync.updatedAt) + ') · 신호 #' + (Number(sync.seq) || 0);
      } else {
        els.forceSyncMeta.textContent = '마지막 강제 연동: 아직 없음';
      }
    }
    if (els.forceLockToggle) {
      const locked = sync.forceLocked === true;
      els.forceLockToggle.classList.toggle('on', locked);
      els.forceLockToggle.setAttribute('aria-pressed', String(locked));
      if (els.forceLockText) els.forceLockText.textContent = locked ? '고정됨' : '해제됨';
    }
  }

  /* ── 학생 메모 관리 ───────────────────────────────────────────────────── */
  function setNotesSeason(season) {
    if (!season) return;
    if (state.notesSeason === season && state.notesListener) {
      refreshSeasonSelects();
      return;
    }
    state.notesSeason = season;
    state.editingId = null;
    if (state.notesListener) { try { state.notesListener.off(); } catch (_) {} state.notesListener = null; }
    state.notes = {};
    if (els.tabNotesBadge) els.tabNotesBadge.hidden = true;
    els.notesList.innerHTML = '<div class="notes-empty">메모를 불러오는 중…</div>';
    refreshSeasonSelects();
    const ref = state.db.ref('notes/' + season);
    const cb = function (snap) {
      if (state.notesSeason !== season) return;
      const obj = {};
      snap.forEach(function (ch) {
        const v = ch.val();
        if (v && typeof v === 'object') obj[ch.key] = v;
      });
      state.notes = obj;
      renderNotesList();
    };
    ref.on('value', cb);
    state.notesListener = { off: function () { ref.off('value', cb); } };
  }

  function banIsBanned(ipKey) {
    const b = ipKey ? state.bans[ipKey] : null;
    return !!(b && b.banned === true);
  }

  function noteMatchesFilter(note) {
    const deleted = note.deleted === true;
    if (state.filter === 'active') return !deleted;
    if (state.filter === 'deleted') return deleted;
    return true;
  }

  function noteMatchesSearch(id, note) {
    const q = state.search.trim().toLowerCase();
    if (!q) return true;
    const hay = [note.name, note.nameKey, note.text, note.ip, note.ipKey, id].join(' ').toLowerCase();
    return hay.indexOf(q) >= 0;
  }

  function renderNotesList() {
    const season = state.notesSeason;
    if (!season) {
      els.notesSummary.textContent = '—';
      if (els.tabNotesBadge) els.tabNotesBadge.hidden = true;
      els.notesList.innerHTML = '<div class="notes-empty">시즌을 선택해 주세요.</div>';
      return;
    }
    const entries = Object.keys(state.notes).map(function (id) { return { id: id, note: state.notes[id] }; });
    entries.sort(function (a, b) { return (b.note.createdAt || 0) - (a.note.createdAt || 0); });
    const total = entries.length;
    const deletedCount = entries.filter(function (e) { return e.note.deleted === true; }).length;
    const activeCount = total - deletedCount;
    const shown = entries.filter(function (e) {
      return noteMatchesFilter(e.note) && noteMatchesSearch(e.id, e.note);
    });

    if (els.tabNotesBadge) {
      els.tabNotesBadge.textContent = String(activeCount);
      els.tabNotesBadge.hidden = false;
    }

    els.notesSummary.textContent = season + ' · 전체 ' + total + ' · 활성 ' + activeCount + ' · 삭제됨 ' + deletedCount +
      (state.search.trim() ? ' · 표시 ' + shown.length : '');

    if (!entries.length) {
      els.notesList.innerHTML = '<div class="notes-empty">이 시즌에는 아직 메모가 없어요.</div>';
      return;
    }
    if (!shown.length) {
      els.notesList.innerHTML = '<div class="notes-empty">조건에 맞는 메모가 없어요.</div>';
      return;
    }

    const isAdmin = state.role === 'admin';
    const isSubadmin = state.role === 'subadmin';

    els.notesList.innerHTML = shown.map(function (e) {
      const n = e.note;
      const id = e.id;
      const deleted = n.deleted === true;
      const banned = isAdmin && banIsBanned(n.ipKey);
      const badges = [];
      if (deleted) badges.push('<span class="badge deleted">삭제됨</span>');
      else if (n.restoredAt) badges.push('<span class="badge restored">복구됨</span>');
      if (n.editedAt) badges.push('<span class="badge warn">편집됨</span>');
      if (banned) badges.push('<span class="badge deleted">IP 차단됨</span>');

      if (isAdmin && state.editingId === id) {
        return '<article class="note-item' + (deleted ? ' is-deleted' : '') + '" data-id="' + HC.esc(id) + '">' +
          '<div class="ni-top"><strong class="ni-name">' + HC.esc(n.name || '') + '</strong>' + badges.join('') +
          '<span class="ni-time">' + HC.esc(HC.fmtDateTime(n.createdAt)) + '</span></div>' +
          '<div class="ni-edit">' +
          '<input type="text" data-edit="name" maxlength="30" value="' + HC.esc(n.name || '') + '" aria-label="이름 수정" />' +
          '<textarea data-edit="text" maxlength="500" aria-label="메모 수정">' + HC.esc(n.text || '') + '</textarea>' +
          '<div class="ni-actions">' +
          '<button class="btn tiny primary" type="button" data-act="save-edit">저장</button>' +
          '<button class="btn tiny ghost" type="button" data-act="cancel-edit">취소</button>' +
          '</div></div></article>';
      }

      return '<article class="note-item' + (deleted ? ' is-deleted' : '') + '" data-id="' + HC.esc(id) + '">' +
        '<div class="ni-top"><strong class="ni-name">' + HC.esc(n.name || '') + '</strong>' + badges.join('') +
        '<span class="ni-time">' + HC.esc(HC.fmtDateTime(n.createdAt)) + '</span></div>' +
        '<p class="ni-text">' + HC.esc(n.text || '') + '</p>' +
        '<div class="ni-meta"><span>IP <code>' + HC.esc(n.ip || 'unknown') + '</code></span>' +
        '<span>key <code>' + HC.esc(n.ipKey || '—') + '</code></span>' +
        (n.deletedAt ? '<span>삭제 ' + HC.esc(HC.fmtDateTime(n.deletedAt)) + '</span>' : '') +
        (n.restoredAt ? '<span>복구 ' + HC.esc(HC.fmtDateTime(n.restoredAt)) + '</span>' : '') +
        '</div>' +
        '<div class="ni-actions">' +
        (isAdmin
          ? '<button class="btn tiny ghost" type="button" data-act="edit">편집</button>' +
            (deleted
              ? '<button class="btn tiny green" type="button" data-act="restore">복구</button>'
              : '<button class="btn tiny danger" type="button" data-act="delete">삭제</button>') +
            (banned
              ? '<button class="btn tiny ghost" type="button" data-act="unban">차단 해제</button>'
              : '<button class="btn tiny ghost" type="button" data-act="ban">IP 차단</button>')
          : (isSubadmin && !deleted
              ? '<button class="btn tiny danger" type="button" data-act="delete">삭제</button>'
              : '')) +
        '</div></article>';
    }).join('');
  }

  function handleNoteAction(ev) {
    const btn = ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!btn) return;
    const act = btn.getAttribute('data-act');
    const item = btn.closest('.note-item');
    if (!item) return;
    const id = item.getAttribute('data-id');
    const note = state.notes[id];
    if (!note || !state.notesSeason) return;
    const season = state.notesSeason;
    const ref = state.db.ref('notes/' + season + '/' + id);

    /* 권한 밖 동작은 UI 뿐 아니라 핸들러에서도 차단 (subadmin: 삭제만 가능) */
    if (act !== 'delete' && state.role !== 'admin') return;
    if (act === 'delete' && state.role !== 'admin' && state.role !== 'subadmin') return;

    if (act === 'edit') {
      state.editingId = id;
      renderNotesList();
      const input = els.notesList.querySelector('.note-item[data-id="' + String(id).replace(/"/g, '\\"') + '"] [data-edit="name"]');
      if (input) input.focus();
      return;
    }
    if (act === 'cancel-edit') {
      state.editingId = null;
      renderNotesList();
      return;
    }
    if (act === 'save-edit') {
      const nameEl = item.querySelector('[data-edit="name"]');
      const textEl = item.querySelector('[data-edit="text"]');
      const name = nameEl ? nameEl.value.trim() : '';
      const text = textEl ? textEl.value.trim() : '';
      if (!name) { HC.toast('이름을 입력해 주세요.', 'err'); return; }
      if (name.length > HC.MAX_NAME_LEN) { HC.toast('이름은 최대 ' + HC.MAX_NAME_LEN + '자까지 쓸 수 있어요.', 'err'); return; }
      if (!text) { HC.toast('메모 내용을 입력해 주세요.', 'err'); return; }
      if (text.length > HC.MAX_TEXT_LEN) { HC.toast('메모는 최대 ' + HC.MAX_TEXT_LEN + '자까지 쓸 수 있어요.', 'err'); return; }
      ref.update(HC.editPayload(state.uid, Date.now(), name, text)).then(function () {
        state.editingId = null;
        HC.toast('메모를 수정했어요.', 'ok');
        renderNotesList();
      }).catch(function (err) { HC.toast('수정 실패: ' + friendlyErr(err), 'err'); });
      return;
    }
    if (act === 'delete') {
      const sub = state.role === 'subadmin';
      if (!window.confirm(sub ? '이 메모를 삭제할까요?\n삭제한 메모는 관리자가 복구할 수 있어요.' : '이 메모를 삭제할까요?\n삭제해도 [삭제됨] 탭에서 복구할 수 있어요.')) return;
      /* 규칙상 subadmin 의 deletedAt 은 서버 now 와 정확히 같아야 한다 (admin 은 > 0) */
      const payload = HC.softDeletePayload(state.uid, sub ? HC.serverTimestamp() : Date.now());
      ref.update(payload).then(function () {
        HC.toast(sub ? '메모를 삭제했어요.' : '메모를 삭제했어요. (복구 가능)', 'ok');
      }).catch(function (err) { HC.toast('삭제 실패: ' + friendlyErr(err), 'err'); });
      return;
    }
    if (act === 'restore') {
      ref.update(HC.restorePayload(state.uid, Date.now())).then(function () {
        HC.toast('메모를 복구했어요.', 'ok');
      }).catch(function (err) { HC.toast('복구 실패: ' + friendlyErr(err), 'err'); });
      return;
    }
    if (act === 'ban') { banIp(note.ip, note.ipKey); return; }
    if (act === 'unban') { unbanIp(note.ip, note.ipKey); return; }
  }

  /* ── IP 차단 목록 ─────────────────────────────────────────────────────── */
  function banIp(ip, ipKey) {
    if (!ipKey) { HC.toast('IP 키가 없어 차단할 수 없어요.', 'err'); return; }
    const label = ip || ipKey;
    if (!window.confirm('IP ' + label + ' 를 차단할까요?\n차단된 IP 는 메모와 이모지를 보낼 수 없습니다.')) return;
    state.db.ref('ipBans/' + ipKey).update(HC.banPayload(state.uid, ip, true)).then(function () {
      HC.toast('IP ' + label + ' 를 차단했어요.', 'ok');
    }).catch(function (err) {
      HC.toast('차단 실패: ' + friendlyErr(err), 'err');
    });
  }

  function unbanIp(ip, ipKey) {
    if (!ipKey) return;
    const label = ip || ipKey;
    if (!window.confirm('IP ' + label + ' 의 차단을 해제할까요?')) return;
    state.db.ref('ipBans/' + ipKey).update(HC.banPayload(state.uid, ip, false)).then(function () {
      HC.toast('IP ' + label + ' 의 차단을 해제했어요.', 'ok');
    }).catch(function (err) {
      HC.toast('차단 해제 실패: ' + friendlyErr(err), 'err');
    });
  }

  function renderBanList() {
    const keys = Object.keys(state.bans).sort(function (a, b) {
      return ((state.bans[b] && state.bans[b].updatedAt) || 0) - ((state.bans[a] && state.bans[a].updatedAt) || 0);
    });
    const bannedCount = keys.filter(function (k) { return banIsBanned(k); }).length;
    els.banCount.textContent = '차단 ' + bannedCount + '개 · 기록 ' + keys.length + '개';
    if (!keys.length) {
      els.banList.innerHTML = '<div class="list-empty">아직 차단하거나 해제한 IP 가 없어요.</div>';
      return;
    }
    els.banList.innerHTML = keys.map(function (k) {
      const b = state.bans[k] || {};
      const banned = b.banned === true;
      return '<div class="ban-row" data-ipkey="' + HC.esc(k) + '">' +
        '<span class="br-ip">' + HC.esc(b.ip || '—') + '</span>' +
        (banned ? '<span class="badge deleted">차단됨</span>' : '<span class="badge">해제됨</span>') +
        '<span class="grow"></span>' +
        '<span class="br-time">' + HC.esc(HC.fmtDateTime(b.updatedAt)) + '</span>' +
        '<button class="btn tiny ghost" type="button" data-act="' + (banned ? 'unban' : 'ban') + '" data-ipkey="' + HC.esc(k) + '" data-ip="' + HC.esc(b.ip || '') + '">' +
        (banned ? '차단 해제' : '다시 차단') + '</button>' +
        '</div>';
    }).join('');
  }

  function handleBanAction(ev) {
    const btn = ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!btn) return;
    const act = btn.getAttribute('data-act');
    const ipKey = btn.getAttribute('data-ipkey');
    const ip = btn.getAttribute('data-ip');
    if (act === 'ban') banIp(ip, ipKey);
    else if (act === 'unban') unbanIp(ip, ipKey);
  }

  /* ── 접속 기록 ────────────────────────────────────────────────────────── */
  function setLogSeason(season) {
    if (!season) return;
    state.logSeason = season;
    if (state.logsListener) { try { state.logsListener.off(); } catch (_) {} state.logsListener = null; }
    state.logs = [];
    els.logList.innerHTML = '<div class="list-empty">기록을 불러오는 중…</div>';
    refreshSeasonSelects();
    const q = state.db.ref('visitorLogs/' + season).orderByChild('createdAt').limitToLast(50);
    const cb = function (snap) {
      if (state.logSeason !== season) return;
      const arr = [];
      snap.forEach(function (ch) {
        const v = ch.val();
        if (v && typeof v === 'object') arr.push(Object.assign({ id: ch.key }, v));
      });
      arr.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      state.logs = arr;
      renderLogList();
    };
    q.on('value', cb);
    state.logsListener = { off: function () { q.off('value', cb); } };
  }

  function renderLogList() {
    if (!state.logs.length) {
      els.logList.innerHTML = '<div class="list-empty">아직 접속 기록이 없어요.</div>';
      return;
    }
    els.logList.innerHTML = state.logs.map(function (l) {
      const banned = banIsBanned(l.ipKey);
      return '<div class="log-row">' +
        '<span class="lr-ip">' + HC.esc(l.ip || 'unknown') + '</span>' +
        (banned ? '<span class="badge deleted">차단됨</span>' : '') +
        '<span class="badge">' + HC.esc(l.path || '/') + '</span>' +
        '<span class="grow"></span>' +
        '<span class="lr-time">' + HC.esc(HC.fmtDateTime(l.createdAt)) + '</span>' +
        '<button class="btn tiny ghost" type="button" data-act="' + (banned ? 'unban' : 'ban') + '" data-ipkey="' + HC.esc(l.ipKey || '') + '" data-ip="' + HC.esc(l.ip || '') + '">' +
        (banned ? '차단 해제' : 'IP 차단') + '</button>' +
        '</div>';
    }).join('');
  }

  /* ══════════════════════════════════════════════════════════════════════
     커스텀 플리 (list/{playlistId}) — admin ONLY: 플리 탭 + My List 모달
     · 플리 생성/수정/soft-delete/restore, 곡 인라인 상세 편집 + 곡 soft-delete
     · My List 모달 선택은 admin · subadmin 모두 가능 (settings/player 만 씀)
     ══════════════════════════════════════════════════════════════════════ */
  function playlistTrackEntry(t) {
    const vid = HC.parseYouTubeVideoId(t.videoId) || '';
    const dm = Number(t.durationMs) || 0;
    return {
      videoId: vid,
      videoInput: vid ? HC.youtubeWatchUrl(vid) : '',
      title: t.title || (vid ? 'YouTube · ' + vid : ''),
      durationInput: dm > 0 ? HC.fmtDurationMs(dm) : '',
      durationMs: dm > 0 ? dm : 0,
      deleted: t.deleted === true,
      deletedAt: Number(t.deletedAt) || 0,
      deletedBy: typeof t.deletedBy === 'string' ? t.deletedBy : '',
      _deletedNow: false,
    };
  }

  function serializeDraftTracks() {
    return state.playlistTracks.map(function (t) {
      const vid = HC.parseYouTubeVideoId(t.videoInput || t.videoId);
      const title = String(t.title || '').trim().slice(0, HC.MAX_PLAYLIST_TRACK_TITLE_LEN) || ('YouTube · ' + (vid || t.videoId));
      const dm = Math.max(0, Math.min(HC.PLAYLIST_TRACK_DURATION_MAX_MS, Math.round(Number(t.durationMs) || 0)));
      const out = { videoId: vid || t.videoId, title: title, durationMs: dm };
      if (t.deleted === true) {
        out.deleted = true;
        out.deletedAt = t._deletedNow ? HC.serverTimestamp() : (Number(t.deletedAt) || Date.now());
        out.deletedBy = t.deletedBy || state.uid || 'admin';
      }
      return out;
    });
  }

  function validateDraftTracks() {
    for (let i = 0; i < state.playlistTracks.length; i++) {
      const t = state.playlistTracks[i];
      if (t.deleted === true) continue;
      const parsed = HC.parseYouTubeVideoId(t.videoInput || t.videoId);
      if (!parsed) return '#' + (i + 1) + ' 곡의 YouTube 주소나 영상 ID가 올바르지 않아요.';
      t.videoId = parsed;
      const title = String(t.title || '').trim();
      if (!title) return '#' + (i + 1) + ' 곡의 제목을 입력해 주세요.';
      if (title.length > HC.MAX_PLAYLIST_TRACK_TITLE_LEN) return '#' + (i + 1) + ' 곡의 제목은 120자 이하로 입력해 주세요.';
      const durRaw = String(t.durationInput || '').trim();
      if (durRaw) {
        const ms = HC.parseDurationMs(durRaw);
        if (!(ms > 0) || ms > HC.PLAYLIST_TRACK_DURATION_MAX_MS) return '#' + (i + 1) + ' 곡의 길이는 M:SS 형식으로 입력해 주세요. (예: 3:45)';
        t.durationMs = ms;
      } else {
        t.durationMs = 0;
      }
    }
    return '';
  }

  function updatePlVideoChip() {
    if (!els.plVideoChip) return;
    const raw = els.plVideoInput.value.trim();
    if (!raw) { els.plVideoChip.hidden = true; return; }
    const id = HC.parseYouTubeVideoId(raw);
    els.plVideoChip.hidden = false;
    els.plVideoChip.classList.toggle('is-bad', !id);
    els.plVideoChip.textContent = id ? ('✓ 영상 ID · ' + id) : '✕ 올바른 YouTube 주소가 아니에요';
  }

  function activeRankMap() {
    const map = {};
    let rank = 0;
    state.playlistTracks.forEach(function (t, i) {
      if (t.deleted !== true) { rank++; map[i] = rank; }
    });
    return map;
  }

  function renderTrackEditor() {
    if (!els.plTracksEditor || state.role !== 'admin') return;
    const total = state.playlistTracks.length;
    const activeCount = state.playlistTracks.filter(function (t) { return t.deleted !== true; }).length;
    const hiddenCount = total - activeCount;
    if (els.plEditorCount) {
      els.plEditorCount.textContent = total
        ? ('재생 곡 ' + activeCount + '개' + (hiddenCount > 0 ? ' · 숨김 ' + hiddenCount + '개' : ''))
        : '곡 0개';
    }
    const showDel = !!state.playlistShowDeletedTracks;
    const visible = [];
    state.playlistTracks.forEach(function (t, i) {
      if (t.deleted === true && !showDel) return;
      visible.push(i);
    });
    const ranks = activeRankMap();
    els.plTracksEditor.innerHTML = visible.map(function (i, vi) {
      const t = state.playlistTracks[i];
      const parsed = HC.parseYouTubeVideoId(t.videoInput || t.videoId);
      const status = parsed
        ? '<small class="is-ok">✓ 영상 ID · ' + HC.esc(parsed) + '</small>'
        : '<small class="is-bad">올바른 YouTube 주소나 11자 영상 ID가 아니에요</small>';
      return '<li class="pl-track-edit' + (t.deleted ? ' is-deleted' : '') + '" data-idx="' + i + '">' +
        '<span class="pl-track-num">' + (t.deleted ? '숨김' : ranks[i]) + '</span>' +
        '<label class="pl-ti"><span>노래 제목</span>' +
          '<input type="text" class="pl-ti-title" maxlength="120" value="' + HC.esc(t.title) + '" placeholder="노래 제목 (1~120자)" aria-label="노래 제목" /></label>' +
        '<label class="pl-ti"><span>YouTube 주소 또는 v= ID</span>' +
          '<input type="text" class="pl-ti-video' + (parsed ? '' : ' is-bad') + '" maxlength="200" value="' + HC.esc(t.videoInput || '') + '" spellcheck="false" placeholder="https://www.youtube.com/watch?v=... 또는 11자 ID" aria-label="YouTube 주소 또는 영상 ID" />' + status + '</label>' +
        '<label class="pl-ti pl-ti-dur"><span>길이 (M:SS)</span>' +
          '<input type="text" class="pl-ti-duration" maxlength="8" value="' + HC.esc(t.durationInput || '') + '" placeholder="3:45" inputmode="numeric" aria-label="길이" /></label>' +
        '<div class="pl-track-actions">' +
          '<button class="pl-ico-btn" type="button" data-pl-track="up" title="위로"' + (vi === 0 ? ' disabled' : '') + ' aria-label="위로">↑</button>' +
          '<button class="pl-ico-btn" type="button" data-pl-track="down" title="아래로"' + (vi === visible.length - 1 ? ' disabled' : '') + ' aria-label="아래로">↓</button>' +
          (t.deleted
            ? '<button class="btn tiny ghost" type="button" data-pl-track="restore">복구</button>'
            : '<button class="btn tiny danger" type="button" data-pl-track="delete">삭제</button>') +
        '</div>' +
      '</li>';
    }).join('');
    if (els.plTracksEmpty) {
      if (total === 0) {
        els.plTracksEmpty.hidden = false;
        els.plTracksEmpty.innerHTML = '아직 추가한 곡이 없어요. 위에 YouTube 주소나 영상 ID를 붙여넣고 <b>＋ 곡 추가</b>를 눌러 주세요.';
      } else if (visible.length === 0) {
        els.plTracksEmpty.hidden = false;
        els.plTracksEmpty.innerHTML = '현재 재생할 곡이 없어요. <b>삭제된 곡 보기</b>에서 복원하거나 새 곡을 추가해 주세요.';
      } else {
        els.plTracksEmpty.hidden = true;
      }
    }
  }

  function renderPlaylistSection() {
    if (state.role !== 'admin') return;
    if (!els.plList) return;
    const editingPl = state.playlistEditingId ? HC.normalizePlaylist(state.playlists[state.playlistEditingId]) : null;
    if (els.playlistEditorMode) {
      els.playlistEditorMode.textContent = state.playlistEditingId
        ? ('편집 중 · ' + (editingPl ? editingPl.name : (state.playlistName || state.playlistEditingId)))
        : '새 플리';
    }
    if (els.plSaveBtn) els.plSaveBtn.textContent = state.playlistEditingId ? '수정 저장' : '저장';
    if (els.plCancelEditBtn) els.plCancelEditBtn.hidden = !state.playlistEditingId;
    if (els.plNameInput && document.activeElement !== els.plNameInput) els.plNameInput.value = state.playlistName || '';

    const entries = Object.keys(state.playlists).map(function (id) {
      return { id: id, pl: HC.normalizePlaylist(state.playlists[id]) };
    }).filter(function (x) { return !!x.pl; });
    entries.sort(function (a, b) { return (b.pl.createdAt || 0) - (a.pl.createdAt || 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); });
    const activeCount = entries.filter(function (x) { return !x.pl.deleted; }).length;
    const deletedCount = entries.length - activeCount;
    if (els.playlistCount) {
      els.playlistCount.textContent = entries.length
        ? ('활성 ' + activeCount + '개' + (deletedCount > 0 ? ' · 삭제됨 ' + deletedCount + '개' : ''))
        : '—';
    }
    const shown = entries.filter(function (x) { return state.playlistShowDeleted || !x.pl.deleted; });
    if (!shown.length) {
      els.plList.innerHTML = entries.length
        ? '<div class="pl-list-empty">활성 플레이리스트가 없어요. <b>삭제된 플리도 보기</b>에서 복구할 수 있어요.</div>'
        : '<div class="pl-list-empty">아직 만든 플레이리스트가 없어요. 위에서 첫 플리를 만들어 보세요!</div>';
      return;
    }
    const p = state.settings.player;
    els.plList.innerHTML = shown.map(function (x) {
      const pl = x.pl;
      const activeTracks = HC.playlistActiveTracks(pl);
      const totalMs = HC.playlistTotalDurationMs(pl);
      const hiddenTracks = pl.tracks.length - activeTracks.length;
      const isPlaying = currentPlayerMode(p) === 'mylist' && p.playlistId === x.id && !pl.deleted;
      const preview = activeTracks.slice(0, 4).map(function (t) { return t.title; }).join(' · ') +
        (activeTracks.length > 4 ? ' … +' + (activeTracks.length - 4) : '');
      const badges = (isPlaying ? '<span class="badge playing">현재 재생 중</span>' : '') +
        (pl.deleted ? '<span class="badge deleted">삭제됨</span>' : '');
      return '<article class="pl-card' + (state.playlistEditingId === x.id ? ' is-selected' : '') + (pl.deleted ? ' is-deleted' : '') + '" data-pl-id="' + HC.esc(x.id) + '">' +
        '<div class="pl-card-head"><span class="pl-card-name">' + HC.esc(pl.name) + '</span>' + badges + '</div>' +
        '<div class="pl-card-meta">' + activeTracks.length + '곡' + (hiddenTracks > 0 ? ' (숨김 ' + hiddenTracks + ')' : '') +
          (totalMs > 0 ? ' · ' + HC.fmtDurationMs(totalMs) : '') + ' · <code>' + HC.esc(x.id) + '</code></div>' +
        (preview ? '<div class="pl-card-tracks">' + HC.esc(preview) + '</div>' : '') +
        '<div class="pl-card-actions">' +
          (pl.deleted
            ? '<button class="btn tiny green" type="button" data-pl-action="restore">복구</button>'
            : '<button class="btn tiny primary" type="button" data-pl-action="play"' + (activeTracks.length ? '' : ' disabled') + '>▶ 재생하기</button>' +
              '<button class="btn tiny ghost" type="button" data-pl-action="edit">수정</button>' +
              '<button class="btn tiny danger" type="button" data-pl-action="delete">삭제</button>') +
        '</div>' +
      '</article>';
    }).join('');
  }

  function selectPlaylistForEdit(id) {
    if (state.role !== 'admin') return;
    const pl = HC.normalizePlaylist(state.playlists[id]);
    if (!pl || pl.deleted === true) return;
    state.playlistEditingId = id;
    state.playlistName = pl.name;
    state.playlistTracks = pl.tracks.map(playlistTrackEntry);
    state.playlistShowDeletedTracks = false;
    if (els.plShowDeletedTracks) els.plShowDeletedTracks.checked = false;
    if (els.plNameInput) els.plNameInput.value = state.playlistName;
    renderPlaylistSection();
    renderTrackEditor();
    if (els.secPlaylistEditor && els.secPlaylistEditor.scrollIntoView) {
      try { els.secPlaylistEditor.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (_) {}
    }
  }

  function resetPlaylistEditor() {
    state.playlistEditingId = null;
    state.playlistName = '';
    state.playlistTracks = [];
    state.playlistShowDeletedTracks = false;
    if (els.plShowDeletedTracks) els.plShowDeletedTracks.checked = false;
    if (els.plNameInput) els.plNameInput.value = '';
    renderPlaylistSection();
    renderTrackEditor();
  }

  function addDraftTrack() {
    if (state.role !== 'admin') return;
    const raw = els.plVideoInput.value.trim();
    const id = HC.parseYouTubeVideoId(raw);
    if (!id) { HC.toast('올바른 YouTube 주소나 11자 영상 ID를 입력해 주세요.', 'err'); els.plVideoInput.focus(); return; }
    if (state.playlistTracks.length >= HC.MAX_PLAYLIST_TRACKS) { HC.toast('플리에는 최대 ' + HC.MAX_PLAYLIST_TRACKS + '곡까지 넣을 수 있어요.', 'err'); return; }
    const titleRaw = els.plTitleInput.value.trim();
    const autoTitle = !titleRaw;
    const title = titleRaw ? titleRaw.slice(0, HC.MAX_PLAYLIST_TRACK_TITLE_LEN) : ('YouTube · ' + id);
    const durRaw = els.plDurationInput.value.trim();
    let durationMs = 0;
    if (durRaw) {
      durationMs = HC.parseDurationMs(durRaw);
      if (!(durationMs > 0) || durationMs > HC.PLAYLIST_TRACK_DURATION_MAX_MS) { HC.toast('길이는 M:SS 형식으로 입력해 주세요. (예: 3:45)', 'err'); els.plDurationInput.focus(); return; }
    }
    state.playlistTracks.push({
      videoId: id, videoInput: HC.youtubeWatchUrl(id), title: title,
      durationInput: HC.fmtDurationMs(durationMs), durationMs: durationMs,
      deleted: false, deletedAt: 0, deletedBy: '', _deletedNow: false,
    });
    els.plVideoInput.value = ''; els.plTitleInput.value = ''; els.plDurationInput.value = '';
    updatePlVideoChip();
    renderTrackEditor();
    HC.toast('곡을 추가했어요: ' + title, 'ok');
    if (autoTitle) {
      HC.fetchYouTubeTitle(id).then(function (t) {
        if (!t) return;
        const idx = state.playlistTracks.findIndex(function (x) { return x.videoId === id && x.title === 'YouTube · ' + id; });
        if (idx >= 0) { state.playlistTracks[idx].title = t; renderTrackEditor(); }
      }).catch(function () {});
    }
  }

  function softDeleteDraftTrack(idx) {
    if (state.role !== 'admin') return;
    const t = state.playlistTracks[idx];
    if (!t || t.deleted === true) return;
    if (!window.confirm('이 노래를 플레이리스트에서 삭제(숨김)할까요?\n삭제된 곡 보기에서 복원할 수 있어요.')) return;
    const id = state.playlistEditingId;
    const editingExisting = !!(id && state.playlists[id] && state.playlists[id].deleted !== true);
    if (!editingExisting) {
      t.deleted = true; t.deletedAt = Date.now(); t.deletedBy = state.uid || 'admin'; t._deletedNow = true;
      renderTrackEditor();
      return;
    }
    const err = validateDraftTracks();
    if (err) { HC.toast(err, 'err'); return; }
    const name = String(state.playlistName || '').trim().slice(0, HC.MAX_PLAYLIST_NAME_LEN) || ((HC.normalizePlaylist(state.playlists[id]) || {}).name) || '';
    if (!name) { HC.toast('플리 이름을 입력해 주세요. (1~80자)', 'err'); return; }
    t.deleted = true; t.deletedAt = Date.now(); t.deletedBy = state.uid || 'admin'; t._deletedNow = true;
    const payload = { name: name, tracks: serializeDraftTracks(), updatedAt: HC.serverTimestamp() };
    state.db.ref('list/' + id).update(payload).then(function () {
      state.playlistTracks.forEach(function (x) { x._deletedNow = false; });
      renderTrackEditor();
      renderPlaylistSection();
      HC.toast('노래를 플레이리스트에서 삭제(숨김)했어요.', 'ok');
    }).catch(function (e) {
      t.deleted = false; t.deletedAt = 0; t.deletedBy = ''; t._deletedNow = false;
      HC.toast('노래 삭제 실패: ' + friendlyErr(e), 'err');
    });
  }

  function savePlaylist() {
    if (state.role !== 'admin') return;
    const name = String(state.playlistName || '').trim().slice(0, HC.MAX_PLAYLIST_NAME_LEN);
    if (!name) { HC.toast('플리 이름을 입력해 주세요. (1~80자)', 'err'); els.plNameInput.focus(); return; }
    if (!state.playlistTracks.length) { HC.toast('플리에 넣을 곡을 하나 이상 추가해 주세요.', 'err'); els.plVideoInput.focus(); return; }
    const err = validateDraftTracks();
    if (err) { HC.toast(err, 'err'); return; }
    const activeCount = state.playlistTracks.filter(function (t) { return t.deleted !== true; }).length;
    const editingId = state.playlistEditingId;
    const editingExisting = !!(editingId && state.playlists[editingId] && state.playlists[editingId].deleted !== true);
    els.plSaveBtn.disabled = true;
    const tracksPayload = serializeDraftTracks();
    let req;
    if (editingExisting) {
      req = state.db.ref('list/' + editingId).update({
        name: name, tracks: tracksPayload, updatedAt: HC.serverTimestamp(),
      });
    } else {
      const id = (editingId && HC.PLAYLIST_ID_RE.test(editingId) && !state.playlists[editingId]) ? editingId : HC.makePlaylistId();
      req = state.db.ref('list/' + id).set({
        name: name, tracks: tracksPayload, deleted: false,
        createdAt: HC.serverTimestamp(), updatedAt: HC.serverTimestamp(),
      }).then(function () { state.playlistEditingId = id; });
    }
    req.then(function () {
      state.playlistName = name;
      state.playlistTracks.forEach(function (x) { x._deletedNow = false; });
      renderPlaylistSection();
      renderTrackEditor();
      HC.toast((editingExisting ? '플리를 수정 저장했어요' : '플리를 저장했어요') + ': ' + name + ' (' + activeCount + '곡)', 'ok');
    }).catch(function (e) {
      HC.toast('플리 저장 실패: ' + friendlyErr(e), 'err');
    }).finally(function () {
      els.plSaveBtn.disabled = false;
    });
  }

  function softDeletePlaylist(id) {
    if (state.role !== 'admin') return;
    const pl = HC.normalizePlaylist(state.playlists[id]);
    if (!pl || pl.deleted === true) return;
    if (!window.confirm('플리 「' + pl.name + '」를 삭제(숨김)할까요?\n삭제된 플리도 보기에서 복구할 수 있어요.')) return;
    state.db.ref('list/' + id).update({
      deleted: true, deletedAt: HC.serverTimestamp(), deletedBy: state.uid, updatedAt: HC.serverTimestamp(),
    }).then(function () {
      if (state.playlistEditingId === id) resetPlaylistEditor();
      HC.toast('플리를 삭제(숨김)했어요. (복구 가능)', 'ok');
    }).catch(function (e) {
      HC.toast('플리 삭제 실패: ' + friendlyErr(e), 'err');
    });
  }

  function restorePlaylist(id) {
    if (state.role !== 'admin') return;
    const pl = HC.normalizePlaylist(state.playlists[id]);
    if (!pl || pl.deleted !== true) return;
    state.db.ref('list/' + id).update({
      deleted: false, updatedAt: HC.serverTimestamp(),
    }).then(function () {
      HC.toast('플리를 복구했어요.', 'ok');
    }).catch(function (e) {
      HC.toast('플리 복구 실패: ' + friendlyErr(e), 'err');
    });
  }

  function handleTrackEditorClick(ev) {
    if (state.role !== 'admin') return;
    const btn = ev.target.closest ? ev.target.closest('[data-pl-track]') : null;
    if (!btn) return;
    const li = btn.closest('.pl-track-edit');
    if (!li) return;
    const idx = Number(li.getAttribute('data-idx'));
    if (!Number.isFinite(idx) || !state.playlistTracks[idx]) return;
    const act = btn.getAttribute('data-pl-track');
    if (act === 'up' || act === 'down') {
      const showDel = !!state.playlistShowDeletedTracks;
      const visible = [];
      state.playlistTracks.forEach(function (t, i) { if (showDel || t.deleted !== true) visible.push(i); });
      const pos = visible.indexOf(idx);
      const swapWith = act === 'up' ? visible[pos - 1] : visible[pos + 1];
      if (pos < 0 || swapWith === undefined) return;
      const tmp = state.playlistTracks[idx];
      state.playlistTracks[idx] = state.playlistTracks[swapWith];
      state.playlistTracks[swapWith] = tmp;
      renderTrackEditor();
      return;
    }
    if (act === 'delete') { softDeleteDraftTrack(idx); return; }
    if (act === 'restore') {
      const t = state.playlistTracks[idx];
      t.deleted = false; t.deletedAt = 0; t.deletedBy = ''; t._deletedNow = false;
      renderTrackEditor();
      HC.toast('곡을 복원했어요. 저장을 누르면 반영돼요.', 'ok');
    }
  }

  function handleTrackEditorInput(ev) {
    if (state.role !== 'admin') return;
    const input = ev.target;
    if (!input || !input.closest) return;
    const li = input.closest('.pl-track-edit');
    if (!li) return;
    const idx = Number(li.getAttribute('data-idx'));
    const t = state.playlistTracks[idx];
    if (!t) return;
    if (input.classList.contains('pl-ti-title')) {
      t.title = input.value;
    } else if (input.classList.contains('pl-ti-video')) {
      t.videoInput = input.value;
      const parsed = HC.parseYouTubeVideoId(input.value);
      if (parsed) t.videoId = parsed;
      input.classList.toggle('is-bad', !parsed);
      const small = input.parentElement ? input.parentElement.querySelector('small') : null;
      if (small) {
        small.classList.toggle('is-ok', !!parsed);
        small.classList.toggle('is-bad', !parsed);
        small.textContent = parsed ? ('✓ 영상 ID · ' + parsed) : '올바른 YouTube 주소나 11자 영상 ID가 아니에요';
      }
    } else if (input.classList.contains('pl-ti-duration')) {
      t.durationInput = input.value;
      t.durationMs = HC.parseDurationMs(input.value) || 0;
    }
  }

  function handlePlaylistListClick(ev) {
    if (state.role !== 'admin') return;
    const btn = ev.target.closest ? ev.target.closest('[data-pl-action]') : null;
    if (btn) {
      const card = btn.closest('.pl-card');
      const id = card ? card.getAttribute('data-pl-id') : '';
      if (!id) return;
      const act = btn.getAttribute('data-pl-action');
      if (act === 'play') selectMyListPlaylist(id);
      else if (act === 'edit') selectPlaylistForEdit(id);
      else if (act === 'delete') softDeletePlaylist(id);
      else if (act === 'restore') restorePlaylist(id);
      return;
    }
    const card = ev.target.closest ? ev.target.closest('.pl-card') : null;
    if (!card) return;
    if (card.classList.contains('is-deleted')) return;
    const id = card.getAttribute('data-pl-id');
    if (id) selectPlaylistForEdit(id);
  }

  function saveEmbedFromPlaylistCard(andPlay) {
    if (state.role !== 'admin') return;
    const raw = els.plEmbedVideoInput.value.trim();
    const id = HC.parseYouTubeVideoId(raw);
    if (!id) { HC.toast('올바른 YouTube 주소나 11자 영상 ID를 입력해 주세요.', 'err'); els.plEmbedVideoInput.focus(); return; }
    const title = els.plEmbedTitleInput.value.trim().slice(0, HC.MAX_EMBED_TITLE_LEN);
    if (!title) { HC.toast('영상 제목을 1~120자로 입력해 주세요.', 'err'); els.plEmbedTitleInput.focus(); return; }
    const loop = els.plEmbedLoopCheck.checked;
    const btn = andPlay ? els.plEmbedSavePlayBtn : els.plEmbedSaveBtn;
    if (btn) btn.disabled = true;
    state.embedCardDirty = false;
    state.embedDirty = false;
    const patch = { embedVideoId: id, embedTitle: title, embedLoop: loop };
    if (andPlay) { patch.mode = 'embed'; patch.isPlaying = true; patch.command = 'select'; }
    writePlayer(patch).then(function (ok) {
      if (ok) HC.toast(andPlay ? '단일 임베드 설정을 저장하고 바로 재생을 시작했어요.' : ('단일 임베드 설정을 저장했어요: ' + title), 'ok');
    }).finally(function () {
      if (btn) btn.disabled = false;
    });
  }

  /* ── My List 플리 선택 모달 (admin · subadmin) ──────────────────────────── */
  function openMyListModal() {
    if (!els.myListModal) return;
    if (state.role !== 'admin' && state.role !== 'subadmin') return;
    state.modalOpen = true;
    renderMyListModal();
    els.myListModal.hidden = false;
    document.body.classList.add('hc-modal-open');
    if (els.myListModalClose) { try { els.myListModalClose.focus({ preventScroll: true }); } catch (_) {} }
  }
  function closeMyListModal() {
    if (!els.myListModal || els.myListModal.hidden) { state.modalOpen = false; return; }
    state.modalOpen = false;
    els.myListModal.hidden = true;
    document.body.classList.remove('hc-modal-open');
  }
  function renderMyListModal() {
    if (!els.myListRows) return;
    const p = state.settings.player;
    const entries = Object.keys(state.playlists).map(function (id) {
      return { id: id, pl: HC.normalizePlaylist(state.playlists[id]) };
    }).filter(function (x) { return x.pl && x.pl.deleted !== true; })
      .sort(function (a, b) { return (a.pl.createdAt || 0) - (b.pl.createdAt || 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); });
    const empty = entries.length === 0;
    els.myListRows.innerHTML = entries.map(function (x) {
      const n = HC.playlistActiveTracks(x.pl).length;
      const total = HC.fmtDurationMs(HC.playlistTotalDurationMs(x.pl));
      const current = currentPlayerMode(p) === 'mylist' && p.playlistId === x.id;
      return '<button class="my-list-row' + (current ? ' is-current' : '') + '" type="button" data-pl-id="' + HC.esc(x.id) + '" aria-pressed="' + (current ? 'true' : 'false') + '">' +
        '<span class="my-list-row-main">' +
          '<span class="my-list-row-name">' + HC.esc(x.pl.name) + (current ? ' <span class="badge playing">현재 재생 중</span>' : '') + '</span>' +
          '<span class="my-list-row-meta">' + n + '곡' + (total ? ' · ' + total : '') + '</span>' +
        '</span>' +
        '<span class="my-list-row-play">' + (current ? '다시 재생' : '선택 재생') + '</span>' +
      '</button>';
    }).join('');
    els.myListRows.hidden = empty;
    if (els.myListEmpty) els.myListEmpty.hidden = !empty;
    if (els.myListGoCreateBtn) els.myListGoCreateBtn.hidden = state.role !== 'admin';
  }
  function selectMyListPlaylist(id) {
    if (state.role !== 'admin' && state.role !== 'subadmin') return Promise.resolve(false);
    const pl = HC.normalizePlaylist(state.playlists[id]);
    if (!pl || pl.deleted === true) { HC.toast('이 플리는 재생할 수 없어요.', 'err'); return Promise.resolve(false); }
    const tracks = HC.playlistActiveTracks(pl);
    if (!tracks.length) { HC.toast('플리에 재생할 곡이 없어요.', 'err'); return Promise.resolve(false); }
    closeMyListModal();
    return writePlayer({ mode: 'mylist', playlistId: id, trackIndex: 0, isPlaying: true, command: 'select', startedAt: HC.serverTimestamp() }).then(function (ok) {
      if (ok) HC.toast('플리 「' + pl.name + '」 재생을 시작했어요.', 'ok');
      return ok;
    });
  }

  /* ── 이벤트 연결 ──────────────────────────────────────────────────────── */
  function wireEvents() {
    /* 로그인 / 로그아웃 */
    els.loginForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!state.auth) return;
      const email = els.emailInput.value.trim();
      const pass = els.passwordInput.value;
      if (!email || !pass) { setLoginMsg('이메일과 비밀번호를 입력해 주세요.'); return; }
      els.loginBtn.disabled = true;
      els.loginBtn.textContent = '로그인 중…';
      setLoginMsg('');
      state.auth.signInWithEmailAndPassword(email, pass).then(function () {
        els.passwordInput.value = '';
      }).catch(function (err) {
        setLoginMsg(loginErr(err));
      }).finally(function () {
        els.loginBtn.disabled = false;
        els.loginBtn.textContent = '로그인';
      });
    });
    els.signOutBtn.addEventListener('click', function () { if (state.auth) state.auth.signOut(); });
    els.denySignOutBtn.addEventListener('click', function () { if (state.auth) state.auth.signOut(); });
    if (els.tvSignOutBtn) els.tvSignOutBtn.addEventListener('click', function () { if (state.auth) state.auth.signOut(); });

    /* 음악 — 재생 모드 */
    els.modeList.addEventListener('click', function () { setPlayerMode('list'); });
    els.modeEmbed.addEventListener('click', function () { setPlayerMode('embed'); });
    if (els.modeMylist) els.modeMylist.addEventListener('click', function () { setPlayerMode('mylist'); });
    els.embedApplyBtn.addEventListener('click', applyEmbed);
    els.embedVideoInput.addEventListener('input', function () { state.embedDirty = true; });
    els.embedTitleInput.addEventListener('input', function () { state.embedDirty = true; });
    els.embedVideoInput.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); applyEmbed(); }
    });
    els.embedTitleInput.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); applyEmbed(); }
    });
    els.embedLoopCheck.addEventListener('change', function () {
      if (state.role !== 'admin') { /* subadmin 은 embedLoop 변경 불가 (규칙) */
        renderPlayerSection();
        return;
      }
      const checked = els.embedLoopCheck.checked;
      /* writePlayer 로 통일 — admin 만 embed* 변경 가능 */
      writePlayer({ embedLoop: checked });
    });

    /* My List 모드 패널 */
    if (els.myListChangeBtn) els.myListChangeBtn.addEventListener('click', openMyListModal);
    if (els.myListSelect) els.myListSelect.addEventListener('change', function () {
      const p = state.settings.player;
      if (currentPlayerMode(p) !== 'mylist') return;
      const list = effectiveTracksFor('mylist', p.playlistId);
      const idx = Number(els.myListSelect.value);
      if (!Number.isFinite(idx) || !list.length) return;
      writePlayer({ trackIndex: idx, isPlaying: true, command: 'select' });
    });

    /* My List 플리 선택 모달 */
    if (els.myListModal) {
      if (els.myListModalClose) els.myListModalClose.addEventListener('click', closeMyListModal);
      els.myListModal.addEventListener('click', function (ev) {
        if (ev.target === els.myListModal) closeMyListModal();
      });
      if (els.myListRows) els.myListRows.addEventListener('click', function (ev) {
        const row = ev.target.closest ? ev.target.closest('.my-list-row[data-pl-id]') : null;
        if (!row) return;
        selectMyListPlaylist(row.getAttribute('data-pl-id'));
      });
      if (els.myListGoCreateBtn) els.myListGoCreateBtn.addEventListener('click', function () {
        closeMyListModal();
        if (state.role === 'admin') activateTab('playlists', { smooth: true });
      });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && state.modalOpen) { ev.preventDefault(); closeMyListModal(); }
      });
    }

    /* 플리 · Playlist 탭 (admin ONLY) */
    if (els.plNameInput) els.plNameInput.addEventListener('input', function () { state.playlistName = els.plNameInput.value; });
    if (els.plVideoInput) {
      els.plVideoInput.addEventListener('input', updatePlVideoChip);
      els.plVideoInput.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); addDraftTrack(); } });
    }
    if (els.plTitleInput) els.plTitleInput.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); addDraftTrack(); } });
    if (els.plDurationInput) els.plDurationInput.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); addDraftTrack(); } });
    if (els.plAddTrackBtn) els.plAddTrackBtn.addEventListener('click', addDraftTrack);
    if (els.plTracksEditor) {
      els.plTracksEditor.addEventListener('click', handleTrackEditorClick);
      els.plTracksEditor.addEventListener('input', handleTrackEditorInput);
    }
    if (els.plSaveBtn) els.plSaveBtn.addEventListener('click', savePlaylist);
    if (els.plCancelEditBtn) els.plCancelEditBtn.addEventListener('click', resetPlaylistEditor);
    if (els.plShowDeletedTracks) els.plShowDeletedTracks.addEventListener('change', function () {
      state.playlistShowDeletedTracks = els.plShowDeletedTracks.checked;
      renderTrackEditor();
    });
    if (els.plShowDeleted) els.plShowDeleted.addEventListener('change', function () {
      state.playlistShowDeleted = els.plShowDeleted.checked;
      renderPlaylistSection();
    });
    if (els.plList) els.plList.addEventListener('click', handlePlaylistListClick);
    if (els.plEmbedVideoInput) els.plEmbedVideoInput.addEventListener('input', function () { state.embedCardDirty = true; });
    if (els.plEmbedTitleInput) els.plEmbedTitleInput.addEventListener('input', function () { state.embedCardDirty = true; });
    if (els.plEmbedLoopCheck) els.plEmbedLoopCheck.addEventListener('change', function () { state.embedCardDirty = true; });
    if (els.plEmbedSaveBtn) els.plEmbedSaveBtn.addEventListener('click', function () { saveEmbedFromPlaylistCard(false); });
    if (els.plEmbedSavePlayBtn) els.plEmbedSavePlayBtn.addEventListener('click', function () { saveEmbedFromPlaylistCard(true); });

    if (els.playerErrorList) els.playerErrorList.addEventListener('click', handlePlayerErrorAction);

    /* 음악 */
    els.musicPrev.addEventListener('click', function () {
      const p = state.settings.player;
      const list = effectiveTracksFor(currentPlayerMode(p), p.playlistId);
      const n = list.length;
      if (!n || p.mode === 'embed') return;
      writePlayer({ trackIndex: HC.mod((Number(p.trackIndex) || 0) - 1, n), isPlaying: true, command: 'prev' });
    });
    els.musicNext.addEventListener('click', function () {
      const p = state.settings.player;
      const list = effectiveTracksFor(currentPlayerMode(p), p.playlistId);
      const n = list.length;
      if (!n || p.mode === 'embed') return;
      writePlayer({ trackIndex: HC.mod((Number(p.trackIndex) || 0) + 1, n), isPlaying: true, command: 'next' });
    });
    els.musicToggle.addEventListener('click', function () {
      const p = state.settings.player;
      const np = !p.isPlaying;
      writePlayer({ isPlaying: np, command: np ? 'play' : 'pause' });
    });
    els.musicRestart.addEventListener('click', function () {
      writePlayer({ isPlaying: true, command: 'restart' });
    });
    els.musicVol.addEventListener('input', function () {
      const v = Math.round(Number(els.musicVol.value) || 0);
      els.musicVolOut.textContent = v + '%';
      els.musicVol.style.setProperty('--vol', v + '%');
      writeVolumeDebounced(v);
    });
    els.musicSelect.addEventListener('change', function () {
      const idx = Number(els.musicSelect.value);
      if (!Number.isFinite(idx) || !state.tracks.length || state.settings.player.mode !== 'list') return;
      writePlayer({ trackIndex: idx, isPlaying: true, command: 'select' });
    });

    /* 배경 */
    els.bgPrev.addEventListener('click', function () { stepBackground(-1); });
    els.bgNext.addEventListener('click', function () { stepBackground(1); });

    /* 시즌 */
    els.seasonSave.addEventListener('click', function () {
      const custom = els.seasonCustom.value.trim().toLowerCase();
      const chosen = custom || els.seasonSelect.value;
      if (!HC.SEASON_RE.test(chosen)) {
        HC.toast('시즌 이름은 영문 소문자·숫자·-·_ 로 1~24자여야 해요. (예: christmas)', 'err');
        return;
      }
      const cur = state.settings.season;
      const jobs = [state.db.ref('settings/season').set(chosen)];
      if (chosen !== cur) {
        jobs.push(state.db.ref('settings/background').update({ index: 0, updatedAt: HC.serverTimestamp() }));
      }
      els.seasonSave.disabled = true;
      Promise.all(jobs).then(function () {
        els.seasonCustom.value = '';
        HC.toast('시즌을 ' + chosen + ' 으로 저장했어요.', 'ok');
      }).catch(function (err) {
        HC.toast('시즌 저장 실패: ' + friendlyErr(err), 'err');
      }).finally(function () {
        els.seasonSave.disabled = false;
      });
    });

    /* 이모지 */
    els.emojiGrid.addEventListener('click', function (ev) {
      const chip = ev.target.closest ? ev.target.closest('.emoji-chip') : null;
      if (!chip) return;
      togglePendingEmoji(chip.getAttribute('data-emoji'));
    });
    els.emojiAddBtn.addEventListener('click', addCustomEmoji);
    els.emojiCustomInput.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); addCustomEmoji(); }
    });
    els.emojiPreview.addEventListener('click', function (ev) {
      const rm = ev.target.closest ? ev.target.closest('[data-remove-emoji]') : null;
      if (!rm) return;
      const i = state.pendingEmojis.indexOf(rm.getAttribute('data-remove-emoji'));
      if (i >= 0) {
        state.pendingEmojis.splice(i, 1);
        state.emojiDirty = true;
        renderEmojiEditor();
      }
    });
    els.emojiSave.addEventListener('click', saveEmojis);

    /* 탭 UI */
    els.adminTabsButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activateTab(btn.getAttribute('data-tab'), { smooth: true });
      });
    });
    if (els.adminTabs) {
      els.adminTabs.addEventListener('keydown', function (ev) {
        const tabs = allowedTabs();
        if (!tabs.length) return;
        let idx = tabs.indexOf(state.activeTab);
        if (idx < 0) idx = 0;
        if (ev.key === 'ArrowRight') idx = (idx + 1) % tabs.length;
        else if (ev.key === 'ArrowLeft') idx = (idx - 1 + tabs.length) % tabs.length;
        else if (ev.key === 'Home') idx = 0;
        else if (ev.key === 'End') idx = tabs.length - 1;
        else return;
        ev.preventDefault();
        activateTab(tabs[idx], { smooth: true, focus: true });
      });
    }
    window.addEventListener('hashchange', function () {
      if (!allowedTabs().length) return;
      activateTab(tabFromHash() || allowedTabs()[0]);
    });

    /* 제한 */
    els.limitsSave.addEventListener('click', saveLimits);

    /* 쪽지 자동 스크롤 */
    els.noteAutoScrollToggle.addEventListener('click', function () {
      const prev = !!state.settings.notesScroll.autoScroll;
      const next = !prev;
      state.settings.notesScroll.autoScroll = next;
      renderNoteScrollSection();
      state.db.ref('settings/notesScroll').update({ autoScroll: next }).then(function () {
        HC.toast(next ? '쪽지 자동 스크롤을 켰어요.' : '쪽지 자동 스크롤을 껐어요.', 'ok');
      }).catch(function (err) {
        state.settings.notesScroll.autoScroll = prev;
        renderNoteScrollSection();
        HC.toast('자동 스크롤 설정 저장 실패: ' + friendlyErr(err), 'err');
      });
    });
    els.noteSpeed.addEventListener('input', function () {
      const v = Math.round(HC.clamp(Number(els.noteSpeed.value) || HC.NOTE_SCROLL_SPEED_DEFAULT, HC.NOTE_SCROLL_SPEED_MIN, HC.NOTE_SCROLL_SPEED_MAX));
      setNoteSpeedSliderUI(v);
      if (state.settings.notesScroll.autoScroll) els.noteScrollState.textContent = '켜짐 · ' + v + ' px/s';
      noteSpeedPending = v;
      if (noteSpeedTimer) clearTimeout(noteSpeedTimer);
      noteSpeedTimer = setTimeout(function () { flushNoteSpeed(true); }, 220);
    });
    els.noteSpeed.addEventListener('change', function () {
      const v = Math.round(HC.clamp(Number(els.noteSpeed.value) || HC.NOTE_SCROLL_SPEED_DEFAULT, HC.NOTE_SCROLL_SPEED_MIN, HC.NOTE_SCROLL_SPEED_MAX));
      setNoteSpeedSliderUI(v);
      if (state.settings.notesScroll.autoScroll) els.noteScrollState.textContent = '켜짐 · ' + v + ' px/s';
      if (noteSpeedTimer || noteSpeedPending !== null) {
        noteSpeedPending = v;
        flushNoteSpeed(true);
      }
    });

    /* 학생 페이지 QR 코드 */
    els.qrEnabledToggle.addEventListener('click', function () {
      const prev = !!state.settings.qrCode.enabled;
      const next = !prev;
      state.settings.qrCode.enabled = next;
      renderQrSection();
      state.db.ref('settings/qrCode').update({ enabled: next }).then(function () {
        HC.toast(next ? '전자칠판에 학생 페이지 QR 코드를 표시해요.' : '전자칠판에서 QR 코드를 숨겼어요.', 'ok');
      }).catch(function (err) {
        state.settings.qrCode.enabled = prev;
        renderQrSection();
        HC.toast('QR 표시 설정 저장 실패: ' + friendlyErr(err), 'err');
      });
    });

    /* 전자칠판 음악·볼륨 조작 허용 (ON=허용 중 → locked=false, OFF=차단됨 → locked=true) */
    els.frontLockToggle.addEventListener('click', function () {
      const prevLocked = !!state.settings.frontControls.locked;
      const nextLocked = !prevLocked;
      state.settings.frontControls.locked = nextLocked;
      renderFrontLockSection();
      state.db.ref('settings/frontControls').update({ locked: nextLocked }).then(function () {
        HC.toast(nextLocked ? '전자칠판 음악·볼륨 조작을 차단했어요. 하단 UI가 사라집니다.' : '전자칠판 음악·볼륨 조작을 허용했어요. 하단 UI가 다시 나타납니다.', 'ok');
      }).catch(function (err) {
        state.settings.frontControls.locked = prevLocked;
        renderFrontLockSection();
        HC.toast('전자칠판 조작 권한 저장 실패: ' + friendlyErr(err), 'err');
      });
    });

    /* 전자칠판에서 다음 배경 넘기기 허용 */
    els.bgNextAllowToggle.addEventListener('click', function () {
      const prev = !!state.settings.frontControls.allowBackgroundNext;
      const next = !prev;
      state.settings.frontControls.allowBackgroundNext = next;
      renderFrontLockSection();
      state.db.ref('settings/frontControls').update({ allowBackgroundNext: next }).then(function () {
        HC.toast(next ? '전자칠판에서 다음 배경 넘기기를 허용했어요. 작은 버튼이 생깁니다.' : '전자칠판에서 다음 배경 넘기기를 차단했어요. 버튼이 사라집니다.', 'ok');
      }).catch(function (err) {
        state.settings.frontControls.allowBackgroundNext = prev;
        renderFrontLockSection();
        HC.toast('다음 배경 넘기기 설정 저장 실패: ' + friendlyErr(err), 'err');
      });
    });

    /* TV 계정 실시간 연동 허용 (settings/frontControls/tvLiveSync) — ON=허용 중(오른쪽·초록) / OFF=차단됨(왼쪽·회색) */
    if (els.tvLiveSyncToggle) els.tvLiveSyncToggle.addEventListener('click', function () {
      const prev = !!(state.settings.frontControls && state.settings.frontControls.tvLiveSync);
      const next = !prev;
      state.settings.frontControls.tvLiveSync = next;
      renderFrontLockSection();
      state.db.ref('settings/frontControls').update({ tvLiveSync: next }).then(function () {
        HC.toast(next ? 'TV 계정 실시간 연동을 허용했어요. 이제 /front 에서 TV 계정으로 조작한 내용이 모든 화면에 실시간으로 반영됩니다.' : 'TV 계정 실시간 연동을 차단했어요. TV 계정은 /front 에서 이 화면에서만 동작합니다.', 'ok');
      }).catch(function (err) {
        state.settings.frontControls.tvLiveSync = prev;
        renderFrontLockSection();
        HC.toast('TV 계정 실시간 연동 설정 저장 실패: ' + friendlyErr(err), 'err');
      });
    });

    /* 저사양 모드 (settings/frontControls/lowPowerMode) — ON=켜짐(오른쪽·초록) / OFF=꺼짐(왼쪽·회색) */
    if (els.lowPowerModeToggle) els.lowPowerModeToggle.addEventListener('click', function () {
      const prev = !!(state.settings.frontControls && state.settings.frontControls.lowPowerMode);
      const next = !prev;
      state.settings.frontControls.lowPowerMode = next;
      renderFrontLockSection();
      state.db.ref('settings/frontControls').update({ lowPowerMode: next }).then(function () {
        HC.toast(next ? '저사양 모드를 켰어요. /front 의 무거운 효과를 줄여 4GB RAM·TV에서도 부드럽게 동작합니다.' : '저사양 모드를 껐어요. /front 가 기본 모습으로 돌아갑니다.', 'ok');
      }).catch(function (err) {
        state.settings.frontControls.lowPowerMode = prev;
        renderFrontLockSection();
        HC.toast('저사양 모드 설정 저장 실패: ' + friendlyErr(err), 'err');
      });
    });

    /* 전체화면 임베드 배경 모드 (settings/frontControls/fullscreenEmbedBg · admin ONLY) — ON=켜짐 / OFF=꺼짐 */
    if (els.fullscreenEmbedBgToggle) els.fullscreenEmbedBgToggle.addEventListener('click', function () {
      if (state.role && state.role !== 'admin') return; /* admin ONLY — subadmin/tv 는 토글이 숨겨져 있고 핸들러에서도 차단 */
      const prev = !!(state.settings.frontControls && state.settings.frontControls.fullscreenEmbedBg);
      const next = !prev;
      state.settings.frontControls.fullscreenEmbedBg = next;
      renderFrontLockSection();
      state.db.ref('settings/frontControls').update({ fullscreenEmbedBg: next }).then(function () {
        HC.toast(next ? '전체화면 임베드 배경 모드를 켰어요. /front 에서 재생 중인 YouTube 가 화면 가득 어두운 배경으로 보입니다.' : '전체화면 임베드 배경 모드를 껐어요. /front 가 기본 배경 사진으로 돌아갑니다.', 'ok');
      }).catch(function (err) {
        state.settings.frontControls.fullscreenEmbedBg = prev;
        renderFrontLockSection();
        HC.toast('전체화면 임베드 배경 모드 저장 실패: ' + friendlyErr(err), 'err');
      });
    });

    /* 저사양 세부 옵션 — 효과 토글 (ON=켜짐 → disable* false, OFF=꺼짐 → disable* true) */
    if (els.lpBlurToggle) els.lpBlurToggle.addEventListener('click', function () {
      const cur = lowPowerOptionsState();
      const next = Object.assign({}, cur, { disableBlur: !cur.disableBlur });
      writeLowPowerOptions(next, next.disableBlur ? '저사양 배경 흐림을 껐어요.' : '저사양에서 배경 흐림을 켰어요.');
    });
    if (els.lpShadowToggle) els.lpShadowToggle.addEventListener('click', function () {
      const cur = lowPowerOptionsState();
      const next = Object.assign({}, cur, { disableShadows: !cur.disableShadows });
      writeLowPowerOptions(next, next.disableShadows ? '저사양 그림자를 껐어요.' : '저사양에서 그림자를 켰어요.');
    });
    if (els.lpAnimToggle) els.lpAnimToggle.addEventListener('click', function () {
      const cur = lowPowerOptionsState();
      const next = Object.assign({}, cur, { disableAnimations: !cur.disableAnimations });
      writeLowPowerOptions(next, next.disableAnimations ? '저사양 애니메이션을 껐어요.' : '저사양에서 애니메이션을 켰어요.');
    });

    /* 저사양 세부 옵션 — 숫자 제한 ON/OFF 미니 토글 (ON=오른쪽·초록 제한 켜짐 / OFF=왼쪽·회색 제한 없음 -1) */
    function onLpLimitToggle(kind) {
      const meta = lpLimitMeta(kind);
      const cur = lowPowerOptionsState();
      const unlimitedNow = cur[kind] === HC.LOW_POWER_UNLIMITED;
      const next = Object.assign({}, cur);
      if (unlimitedNow) {
        /* 제한 다시 켜기 — 기억해 둔 마지막 숫자 값 복원 (0 = 이모지 숨김도 그대로 복원) */
        const rawMem = Number(lpUnlimitedMemory[kind]);
        const mem = Math.round(HC.clamp(Number.isFinite(rawMem) ? rawMem : meta.lim.def, meta.lim.min, meta.lim.max));
        next[kind] = mem;
        writeLowPowerOptions(next, meta.name + ' 제한을 켰어요 (' + lpFormatValue(kind, mem) + ').');
      } else {
        /* 제한 끄기 — 현재 숫자를 기억해 두고 -1(제한 없음) 저장 */
        const rawCur = Number(cur[kind]);
        const curVal = Math.round(HC.clamp(Number.isFinite(rawCur) ? rawCur : meta.lim.def, meta.lim.min, meta.lim.max));
        lpUnlimitedMemory[kind] = curVal;
        next[kind] = HC.LOW_POWER_UNLIMITED;
        writeLowPowerOptions(next, meta.name + ' 제한을 해제했어요 (제한 없음).');
      }
    }
    if (els.lpMaxNotesUnlimited) els.lpMaxNotesUnlimited.addEventListener('click', function () { onLpLimitToggle('maxNotes'); });
    if (els.lpMaxEmojisUnlimited) els.lpMaxEmojisUnlimited.addEventListener('click', function () { onLpLimitToggle('maxEmojis'); });
    if (els.lpScrollFpsUnlimited) els.lpScrollFpsUnlimited.addEventListener('click', function () { onLpLimitToggle('scrollFps'); });

    /* 저사양 세부 슬라이더 — 드래그 중 값 배지 즉시 갱신, 220ms 디바운스 저장 + change 즉시 저장 */
    let lpSliderTimer = null;
    let lpSliderPending = null;
    function flushLowPowerSlider(withToast) {
      if (lpSliderTimer) { clearTimeout(lpSliderTimer); lpSliderTimer = null; }
      if (!lpSliderPending) return;
      const next = lpSliderPending;
      lpSliderPending = null;
      writeLowPowerOptions(next, withToast ? '저사양 세부 옵션을 저장했어요.' : '');
    }
    function onLowPowerSliderInput(kind, saveNow) {
      /* state 는 저장(flush)할 때낸 바꾸지 않고, 먼저 배지·요약만 즉시 갱신해 롤백 기준을 보존한다 */
      const next = lowPowerOptionsState();
      if (kind === 'maxNotes') {
        next.maxNotes = Math.round(HC.clamp(Number(els.lpMaxNotes.value) || 24, HC.LOW_POWER_LIMITS.maxNotes.min, HC.LOW_POWER_LIMITS.maxNotes.max));
        setLpSliderUI(els.lpMaxNotes, els.lpMaxNotesOut, next.maxNotes, HC.LOW_POWER_LIMITS.maxNotes, '개');
      } else if (kind === 'maxEmojis') {
        next.maxEmojis = Math.round(HC.clamp(Number(els.lpMaxEmojis.value), HC.LOW_POWER_LIMITS.maxEmojis.min, HC.LOW_POWER_LIMITS.maxEmojis.max));
        setLpSliderUI(els.lpMaxEmojis, els.lpMaxEmojisOut, next.maxEmojis, HC.LOW_POWER_LIMITS.maxEmojis, '개');
      } else if (kind === 'scrollFps') {
        next.scrollFps = Math.round(HC.clamp(Number(els.lpScrollFps.value) || 30, HC.LOW_POWER_LIMITS.scrollFps.min, HC.LOW_POWER_LIMITS.scrollFps.max));
        setLpSliderUI(els.lpScrollFps, els.lpScrollFpsOut, next.scrollFps, HC.LOW_POWER_LIMITS.scrollFps, 'fps');
      }
      if (els.lowPowerOptionsSummary) els.lowPowerOptionsSummary.textContent = lpSummaryText(next);
      lpSliderPending = next;
      if (lpSliderTimer) clearTimeout(lpSliderTimer);
      if (saveNow) {
        lpSliderTimer = null;
        flushLowPowerSlider(true);
      } else {
        lpSliderTimer = setTimeout(function () { flushLowPowerSlider(true); }, 220);
      }
    }
    if (els.lpMaxNotes) els.lpMaxNotes.addEventListener('input', function () { onLowPowerSliderInput('maxNotes', false); });
    if (els.lpMaxNotes) els.lpMaxNotes.addEventListener('change', function () { onLowPowerSliderInput('maxNotes', true); });
    if (els.lpMaxEmojis) els.lpMaxEmojis.addEventListener('input', function () { onLowPowerSliderInput('maxEmojis', false); });
    if (els.lpMaxEmojis) els.lpMaxEmojis.addEventListener('change', function () { onLowPowerSliderInput('maxEmojis', true); });
    if (els.lpScrollFps) els.lpScrollFps.addEventListener('input', function () { onLowPowerSliderInput('scrollFps', false); });
    if (els.lpScrollFps) els.lpScrollFps.addEventListener('change', function () { onLowPowerSliderInput('scrollFps', true); });

    /* 저사양 프리셋 — 기본 저사양 · 극저사양 (TV) */
    if (els.lpPresetDefault) els.lpPresetDefault.addEventListener('click', function () {
      writeLowPowerOptions(HC.DEFAULT_LOW_POWER_OPTIONS, '기본 저사양 프리셋을 적용했어요. (흐림·그림자·애니 끔 · 쪽지 24 · 이모지 6 · 30fps)');
    });
    if (els.lpPresetUltra) els.lpPresetUltra.addEventListener('click', function () {
      writeLowPowerOptions(HC.LOW_POWER_PRESET_ULTRA, '극저사양(TV) 프리셋을 적용했어요. (흐림·그림자·애니 끔 · 쪽지 12 · 이모지 0 · 15fps)');
    });

    /* 모든 화면 실시간 강제 연동 — settings/sync.seq +1 로 모든 /front 에 신호 */
    if (els.forceSyncBtn) els.forceSyncBtn.addEventListener('click', function () {
      const sync = state.settings.sync || { seq: 0, forceLocked: false };
      const curSeq = Number(sync.seq) || 0;
      const nextSeq = curSeq + 1;
      const forceLocked = sync.forceLocked === true;
      els.forceSyncBtn.disabled = true;
      state.db.ref('settings/sync').set({ seq: nextSeq, updatedAt: HC.serverTimestamp(), forceLocked: forceLocked }).then(function () {
        HC.toast('모든 전자칠판에 강제 실시간 연동 신호를 보냈어요.', 'ok');
      }).catch(function (err) {
        HC.toast('강제 실시간 연동 실패: ' + friendlyErr(err), 'err');
      }).finally(function () {
        els.forceSyncBtn.disabled = false;
      });
    });

    /* 강제 실시간 연동 고정 — ON: seq+1 로 모든 /front 즉시 고정·동기화 / OFF: forceLocked=false */
    if (els.forceLockToggle) els.forceLockToggle.addEventListener('click', function () {
      const sync = state.settings.sync || { seq: 0, updatedAt: 0, forceLocked: false };
      const prevLocked = sync.forceLocked === true;
      const nextLocked = !prevLocked;
      state.settings.sync.forceLocked = nextLocked;
      renderForceSyncSection();
      const curSeq = Number(sync.seq) || 0;
      const req = nextLocked
        ? state.db.ref('settings/sync').set({ forceLocked: true, seq: curSeq + 1, updatedAt: HC.serverTimestamp() })
        : state.db.ref('settings/sync').update({ forceLocked: false, updatedAt: HC.serverTimestamp() });
      req.then(function () {
        HC.toast(nextLocked
          ? '강제 실시간 연동 고정을 켰어요. 모든 전자칠판이 서버 상태에 고정됩니다.'
          : '강제 실시간 연동 고정을 해제했어요. 기존 전자칠판 허용 설정대로 돌아갑니다.', 'ok');
      }).catch(function (err) {
        state.settings.sync.forceLocked = prevLocked;
        renderForceSyncSection();
        HC.toast('강제 실시간 연동 고정 저장 실패: ' + friendlyErr(err), 'err');
      });
    });

    /* 메모 관리 */
    els.notesSeasonSelect.addEventListener('change', function () {
      const val = els.notesSeasonSelect.value;
      state.notesFollow = (val === state.settings.season);
      setNotesSeason(val);
    });
    els.notesFilterTabs.addEventListener('click', function (ev) {
      const tab = ev.target.closest ? ev.target.closest('.tab') : null;
      if (!tab) return;
      state.filter = tab.getAttribute('data-filter') || 'all';
      HC.$$('.tab', els.notesFilterTabs).forEach(function (t) {
        t.classList.toggle('active', t === tab);
      });
      renderNotesList();
    });
    els.notesSearch.addEventListener('input', function () {
      state.search = els.notesSearch.value;
      renderNotesList();
    });
    els.notesList.addEventListener('click', handleNoteAction);

    /* 차단 목록 / 기록 */
    els.banList.addEventListener('click', handleBanAction);
    els.logList.addEventListener('click', handleBanAction);
    els.logSeasonSelect.addEventListener('change', function () {
      setLogSeason(els.logSeasonSelect.value);
    });

    /* 학생·전자칠판 기능 제어 — 토글 즉시 저장 · 문구 저장 버튼/Enter (admin ONLY) */
    CLIENT_FEATURE_DEFS.forEach(function (def) {
      const d = cfDom(def.key);
      if (!d.toggle) return;
      d.toggle.addEventListener('click', function () {
        if (state.role !== 'admin') return;
        const cf = state.settings.clientFeatures;
        writeClientFeatureFlag(def, cf[def.key] === false);
      });
      if (d.save) d.save.addEventListener('click', function () {
        if (state.role !== 'admin') return;
        saveClientFeatureMessage(def);
      });
      if (d.input) d.input.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          if (state.role === 'admin') saveClientFeatureMessage(def);
        }
      });
    });
  }

  /* ── 관리자 시작 / 구독 ───────────────────────────────────────────────── */
  function startAdmin() {
    detachAll();
    state.editingId = null;
    state.emojiDirty = false;
    state.embedDirty = false;
    state.embedFetching = false;
    state.notesSeason = null;
    state.notesFollow = true;
    state.notes = {};
    state.notesAllSeasons = [];
    state.logSeason = null;
    state.assetSeason = null;
    state.playerErrors = {};
    state.playerErrorSeason = null;
    state.playerErrorsListener = null;
    state.tracks = [];
    state.manifest = { season: 'christmas', default: '0.png', files: ['0.png'] };
    state.filter = 'all';
    state.search = '';
    noteSpeedPending = null;
    if (noteSpeedTimer) { clearTimeout(noteSpeedTimer); noteSpeedTimer = null; }
    els.notesSearch.value = '';
    HC.$$('.tab', els.notesFilterTabs).forEach(function (t) {
      t.classList.toggle('active', t.getAttribute('data-filter') === 'all');
    });

    /* 플리 편집기·모달 초기화 */
    state.playlists = {};
    state.playlistsLoaded = false;
    state.playlistEditingId = null;
    state.playlistName = '';
    state.playlistTracks = [];
    state.playlistShowDeletedTracks = false;
    state.playlistShowDeleted = false;
    state.embedCardDirty = false;
    closeMyListModal();
    if (els.plShowDeleted) els.plShowDeleted.checked = false;
    if (els.plShowDeletedTracks) els.plShowDeletedTracks.checked = false;
    if (els.plNameInput) els.plNameInput.value = '';
    if (els.plVideoInput) els.plVideoInput.value = '';
    if (els.plVideoChip) els.plVideoChip.hidden = true;
    if (state.role === 'admin') { renderPlaylistSection(); renderTrackEditor(); }

    /* settings */
    const settingsRef = state.db.ref('settings');
    onVal(settingsRef, 'value', function (snap) {
      const prevSeason = state.settings.season;
      const hadSettings = state.booted;
      state.settings = HC.normalizeSettings(snap.val());
      state.booted = true;
      renderAll(hadSettings && prevSeason !== state.settings.season);
    });

    /* list — 관리자가 만든 플리 목록 (공개 읽기 · 모든 역할 읽기 가능, 쓰기는 admin 만)
       admin 은 플리 탭·목록, admin·subadmin 은 My List 모달에서 사용한다. */
    const listRef = state.db.ref('list');
    onVal(listRef, 'value', function (snap) {
      const obj = snap.val();
      state.playlists = obj && typeof obj === 'object' ? obj : {};
      state.playlistsLoaded = true;
      renderPlayerSection();
      if (state.role === 'admin') renderPlaylistSection();
      renderMyListModal();
    });

    /* ipBans — admin 전용 읽기 (subadmin 은 구독하지 않아 PERMISSION_DENIED 0건) */
    if (state.role === 'admin') {
      const bansRef = state.db.ref('ipBans');
      onVal(bansRef, 'value', function (snap) {
        const obj = snap.val();
        state.bans = obj && typeof obj === 'object' ? obj : {};
        renderBanList();
        renderLogList();
        renderNotesList();
      });
    } else {
      state.bans = {};
    }

    discoverSeasons();
  }

  /* ── 인증 ─────────────────────────────────────────────────────────────── */
  function bindAuth() {
    state.auth.onAuthStateChanged(function (user) {
      const token = ++state.authToken;
      if (!user) {
        detachAll();
        state.uid = null;
        state.email = null;
        state.booted = false;
        state.notesSeason = null;
        state.notesListener = null;
        state.logsListener = null;
        closeMyListModal();
        applyRoleUi(null);
        showView('login');
        return;
      }
      HC.getUserRole(user.uid).then(function (role) {
        if (token !== state.authToken) return;
        if (!role) {
          detachAll();
          state.uid = null;
          applyRoleUi(null);
          els.denyUid.textContent = user.uid;
          showView('deny');
          return;
        }
        state.uid = user.uid;
        state.email = user.email || '';
        els.whoEmail.textContent = user.email || user.uid;
        els.whoEmail.title = user.uid;
        applyRoleUi(role);
        showView('admin');
        if (role === 'tv') {
          /* TV 계정: 탭·컨트롤·데이터 구독 없음 — 안내 카드만 (PERMISSION_DENIED 0건) */
          detachAll();
          state.booted = false;
          return;
        }
        syncTabFromHash();
        startAdmin();
      }).catch(function () {
        if (token !== state.authToken) return;
        detachAll();
        state.uid = null;
        applyRoleUi(null);
        els.denyUid.textContent = user.uid;
        showView('deny');
      });
    });
  }

  /* ── 부트 ─────────────────────────────────────────────────────────────── */
  function boot() {
    if (!HC.initFirebase() || !HC.auth) {
      els.configError.hidden = false;
      els.loginBtn.disabled = true;
      return;
    }
    state.db = HC.db;
    state.auth = HC.auth;

    HC.loadSeasons().then(function (res) {
      state.seasons = res.seasons;
      refreshSeasonSelects();
      renderSeasonSection();
    });

    wireEvents();
    syncTabFromHash();
    bindAuth();
  }

  boot();
})();
