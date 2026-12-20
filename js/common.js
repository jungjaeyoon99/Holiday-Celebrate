/* ==========================================================================
   Holiday-Celebrate — js/common.js
   Shared helpers: Firebase init, escaping, settings/season/song/background
   loaders, IP + ipKey, soft-delete payloads, toast, Web Audio pop, time format
   ========================================================================== */
(function (global) {
  'use strict';

  const HC = (global.HC = global.HC || {});

  /* ── Constants ────────────────────────────────────────────────────────── */
  HC.DEFAULT_SEASON = 'christmas';
  HC.DEFAULT_EMOJIS = ['❤️', '⭐', '🎄', '🎅', '❄️', '🎁', '✨', '🔔'];
  HC.EMOJI_PRESETS = ['❤️', '⭐', '🎄', '🎅', '❄️', '🎁', '✨', '🔔', '🍬', '🦌', '⛄', '🎶', '💖', '🌟', '🥳', '😂'];
  HC.MAX_NAME_LEN = 30;
  HC.MAX_TEXT_LEN = 500;
  HC.EMOJI_COOLDOWN_MS = 500;
  HC.SEASON_RE = /^[a-z0-9_-]{1,24}$/;
  HC.DEFAULT_EMBED_VIDEO_ID = 'q-ZFpbrokMg';
  HC.MAX_EMBED_TITLE_LEN = 120;
  /* 커스텀 플리(My List) — database.rules.json 의 list/$playlistId · tracks/$trackId 검증 범위와 동일 */
  HC.PLAYLIST_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
  HC.MAX_PLAYLIST_NAME_LEN = 80;
  HC.MAX_PLAYLIST_TRACK_TITLE_LEN = 120;
  HC.PLAYLIST_TRACK_DURATION_MAX_MS = 3600000;
  HC.MAX_PLAYLIST_TRACKS = 100;
  /* 곡 길이(ms) 검증 범위 — database.rules.json 의 settings/player.trackDurationMs 와 동일해야 합니다.
     christmas/song/list.txt 51곡 실제 길이: 최소 2:11(131000ms) ~ 최대 4:33(273000ms) */
  HC.TRACK_DURATION_MIN_MS = 30000;
  HC.TRACK_DURATION_MAX_MS = 900000;
  HC.TRACK_DURATION_FALLBACK_MS = 180000;
  /* 서버 자동 다음 곡 시간 검증 허용 오차 — database.rules.json 의 - 8000 과 동일 (클라이언트가 늘릴 수 없음) */
  HC.AUTO_ADVANCE_GRACE_MS = 8000;
  HC.NOTE_SCROLL_SPEED_MIN = 5;
  HC.NOTE_SCROLL_SPEED_MAX = 120;
  HC.NOTE_SCROLL_SPEED_DEFAULT = 28;
  /* 저사양 세부 옵션 "제한 없음" 센티널 — maxNotes·maxEmojis·scrollFps 모두 -1 = 제한 없음 (0 은 이모지 숨김으로 유지) */
  HC.LOW_POWER_UNLIMITED = -1;
  /* 저사양 모드 세부 옵션 (settings/frontControls/lowPowerOptions) — database.rules.json 검증 범위와 동일 */
  HC.LOW_POWER_LIMITS = Object.freeze({
    maxNotes: Object.freeze({ min: 4, max: 60, def: 24 }),
    maxEmojis: Object.freeze({ min: 0, max: 48, def: 6 }),
    scrollFps: Object.freeze({ min: 10, max: 60, def: 30 }),
  });
  HC.DEFAULT_LOW_POWER_OPTIONS = Object.freeze({
    disableBlur: true,
    disableShadows: true,
    disableAnimations: true,
    maxNotes: 24,
    maxEmojis: 6,
    scrollFps: 30,
  });
  HC.LOW_POWER_PRESET_ULTRA = Object.freeze({
    disableBlur: true,
    disableShadows: true,
    disableAnimations: true,
    maxNotes: 12,
    maxEmojis: 0,
    scrollFps: 15,
  });
  /* 학생·전자칠판 기능 제어 (settings/clientFeatures) — database.rules.json 검증 범위와 동일.
     boolean 6종은 없으면 true(허용), false 일 때만 일시중지.
     문구 6종은 없거나 비어 있으면 아래 기본 문구를 쓴다 (최대 160자). */
  HC.MAX_CLIENT_FEATURE_MSG_LEN = 160;
  HC.CLIENT_FEATURE_FLAGS = Object.freeze([
    'studentNotes', 'studentEmojis', 'studentViewNotes',
    'frontNotes', 'frontMusic', 'frontEmojis',
  ]);
  HC.CLIENT_FEATURE_MSG_KEYS = Object.freeze([
    'msgStudentNotes', 'msgStudentEmojis', 'msgStudentViewNotes',
    'msgFrontNotes', 'msgFrontMusic', 'msgFrontEmojis',
  ]);
  HC.DEFAULT_CLIENT_FEATURES = Object.freeze({
    studentNotes: true,
    studentEmojis: true,
    studentViewNotes: true,
    frontNotes: true,
    frontMusic: true,
    frontEmojis: true,
    msgStudentNotes: '잠시 쪽지 전송 기능이 관리자에 의해 일시중지 되었습니다.',
    msgStudentEmojis: '잠시 이모지 전송 기능이 관리자에 의해 일시중지 되었습니다.',
    msgStudentViewNotes: '잠시 다른 사람의 쪽지 보기 기능이 관리자에 의해 일시중지 되었습니다.',
    msgFrontNotes: '잠시 쪽지 표시 기능이 관리자에 의해 일시중지 되었습니다.',
    msgFrontMusic: '잠시 노래 재생 기능이 관리자에 의해 일시중지 되었습니다.',
    msgFrontEmojis: '잠시 이모지 표시 기능이 관리자에 의해 일시중지 되었습니다.',
  });
  HC.normalizeClientFeatures = function (raw) {
    const o = raw && typeof raw === 'object' ? raw : {};
    const out = {};
    HC.CLIENT_FEATURE_FLAGS.forEach(function (k) {
      /* 없으면 허용(true) — false 일 때만 일시중지 (예전 DB 호환) */
      out[k] = o[k] !== false;
    });
    HC.CLIENT_FEATURE_MSG_KEYS.forEach(function (k) {
      const s = typeof o[k] === 'string' ? o[k].trim().slice(0, HC.MAX_CLIENT_FEATURE_MSG_LEN) : '';
      out[k] = s || HC.DEFAULT_CLIENT_FEATURES[k];
    });
    return out;
  };

  /* ── DOM ──────────────────────────────────────────────────────────────── */
  HC.$ = function (sel, root) { return (root || document).querySelector(sel); };
  HC.$$ = function (sel, root) { return Array.from((root || document).querySelectorAll(sel)); };

  HC.esc = function (value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  HC.clamp = function (n, min, max) { return Math.min(max, Math.max(min, n)); };
  HC.mod = function (n, m) { return m > 0 ? ((n % m) + m) % m : 0; };

  /* ── Base URL (root vs /front/ or /admin/) ────────────────────────────── */
  HC.baseUrl = function () {
    const p = (global.location && global.location.pathname) || '/';
    return /\/(front|admin)(\/|$)/.test(p) ? '../' : './';
  };

  HC.url = function (relPath) {
    return HC.baseUrl() + String(relPath || '').replace(/^\/+/, '');
  };

  /* ── Firebase init (compat SDK) ───────────────────────────────────────── */
  HC.initFirebase = function () {
    const fb = global.firebase;
    const cfg = global.FIREBASE_CONFIG;
    if (!fb || typeof fb.initializeApp !== 'function') return false;
    if (!cfg || !cfg.apiKey || !cfg.databaseURL) return false;
    try {
      if (!fb.apps || !fb.apps.length) fb.initializeApp(cfg);
      HC.db = fb.database();
      HC.auth = fb.auth ? fb.auth() : null;
      return !!HC.db;
    } catch (err) {
      console.error('[HC] Firebase init failed', err);
      return false;
    }
  };

  /* roles/{uid} — Console 에서만 지정 (규칙상 쓰기 불가). 'admin' | 'subadmin' | 'tv' */
  HC.ROLES = ['admin', 'subadmin', 'tv'];
  HC.getUserRole = function (uid) {
    return new Promise(function (resolve) {
      if (!HC.db || !uid) { resolve(null); return; }
      HC.db.ref('roles/' + uid).once('value').then(function (snap) {
        const v = snap.val();
        resolve(HC.ROLES.indexOf(v) >= 0 ? v : null);
      }).catch(function () { resolve(null); });
    });
  };
  /* roles/{uid} === 'admin' — 기존 호출 호환 */
  HC.isAdminRole = function (uid) {
    return HC.getUserRole(uid).then(function (role) { return role === 'admin'; });
  };

  /* ── IP + ipKey ───────────────────────────────────────────────────────── */
  HC.sanitizeIp = function (raw) {
    const ip = String(raw == null ? '' : raw).trim();
    if (!ip || ip.length > 64) return 'unknown';
    return /^[0-9a-fA-F:.]+$/.test(ip) ? ip : 'unknown';
  };

  /* ipKey: RTDB 키로 안전한 형태 (IPv6 콜론 → 밑줄). 규칙의 /^[A-Za-z0-9_-]{1,64}$/ 와 일치 */
  HC.ipToKey = function (ip) {
    return 'ip_' + HC.sanitizeIp(ip).replace(/[^a-zA-Z0-9]/g, '_');
  };

  let ipPromise = null;
  HC.getIp = function () {
    if (ipPromise) return ipPromise;
    ipPromise = (async function () {
      try {
        const cached = global.sessionStorage.getItem('hc_ip');
        if (cached) return HC.sanitizeIp(cached);
      } catch (_) {}
      const endpoints = Array.isArray(global.HC_IP_ENDPOINTS) && global.HC_IP_ENDPOINTS.length
        ? global.HC_IP_ENDPOINTS
        : ['https://api.ipify.org?format=json', 'https://api64.ipify.org?format=json'];
      for (let i = 0; i < endpoints.length; i++) {
        try {
          const res = await fetch(endpoints[i], { cache: 'no-store' });
          if (!res.ok) continue;
          const text = await res.text();
          let ip = '';
          try { ip = JSON.parse(text).ip || ''; } catch (_) { ip = text.trim(); }
          ip = HC.sanitizeIp(ip);
          if (ip !== 'unknown') {
            try { global.sessionStorage.setItem('hc_ip', ip); } catch (_) {}
            return ip;
          }
        } catch (_) {}
      }
      return 'unknown';
    })();
    return ipPromise;
  };

  /* ── Settings normalization ───────────────────────────────────────────── */
  HC.defaultSettings = function () {
    return {
      season: HC.DEFAULT_SEASON,
      allowedEmojis: HC.DEFAULT_EMOJIS.slice(),
      limits: { maxNotesPerIp: 0, maxNotesPerName: 0 },
      player: {
        trackIndex: 0, isPlaying: false, volume: 70, command: '', commandSeq: 0,
        mode: 'list', playlistId: '', embedVideoId: HC.DEFAULT_EMBED_VIDEO_ID, embedTitle: '', embedLoop: true,
        startedAt: 0, trackDurationMs: 0, lastAdvanceBy: '',
      },
      background: { index: 0 },
      notesScroll: { autoScroll: true, speed: HC.NOTE_SCROLL_SPEED_DEFAULT },
      qrCode: { enabled: true },
      frontControls: {
        locked: false, allowBackgroundNext: false, tvLiveSync: false, lowPowerMode: false,
        fullscreenEmbedBg: false,
        lowPowerOptions: HC.normalizeLowPowerOptions(null),
      },
      clientFeatures: HC.normalizeClientFeatures(null),
      sync: { seq: 0, updatedAt: 0, forceLocked: false },
    };
  };

  function intOr(v, fb) {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fb;
  }

  function readEmojis(raw) {
    if (Array.isArray(raw)) {
      return raw.filter(function (e) { return typeof e === 'string' && e.length >= 1 && e.length <= 16; });
    }
    if (raw && typeof raw === 'object') {
      return Object.keys(raw)
        .sort(function (a, b) { return Number(a) - Number(b); })
        .map(function (k) { return raw[k]; })
        .filter(function (e) { return typeof e === 'string' && e.length >= 1 && e.length <= 16; });
    }
    return HC.DEFAULT_EMOJIS.slice();
  }

  /* 저사양 세부 옵션 정규화 — 빠진 항목은 기본값, 숫자는 유효 범위로 반올림/clamp.
     disable* 는 "끄기" 플래그이므로 false 일 때만 효과를 켜고, 없으면 전부 끄기(true)가 기본. */
  HC.normalizeLowPowerOptions = function (raw) {
    const o = raw && typeof raw === 'object' ? raw : {};
    function intClamped(v, lim) {
      if (v === null || v === undefined || v === '' || typeof v === 'boolean') return lim.def;
      const n = Number(v);
      if (!Number.isFinite(n)) return lim.def;
      /* 제한 없음(-1)은 최소값으로 clamp 하지 않고 그대로 보존 */
      if (n === HC.LOW_POWER_UNLIMITED) return HC.LOW_POWER_UNLIMITED;
      return Math.round(HC.clamp(n, lim.min, lim.max));
    }
    return {
      disableBlur: o.disableBlur !== false,
      disableShadows: o.disableShadows !== false,
      disableAnimations: o.disableAnimations !== false,
      maxNotes: intClamped(o.maxNotes, HC.LOW_POWER_LIMITS.maxNotes),
      maxEmojis: intClamped(o.maxEmojis, HC.LOW_POWER_LIMITS.maxEmojis),
      scrollFps: intClamped(o.scrollFps, HC.LOW_POWER_LIMITS.scrollFps),
    };
  };

  HC.normalizeSettings = function (raw) {
    const d = HC.defaultSettings();
    if (!raw || typeof raw !== 'object') return d;
    const r = raw;
    const season = typeof r.season === 'string' && HC.SEASON_RE.test(r.season) ? r.season : d.season;
    const emojis = r.allowedEmojis === undefined || r.allowedEmojis === null ? d.allowedEmojis : readEmojis(r.allowedEmojis);
    const limits = r.limits && typeof r.limits === 'object' ? r.limits : {};
    const player = r.player && typeof r.player === 'object' ? r.player : {};
    const bg = r.background && typeof r.background === 'object' ? r.background : {};
    const ns = r.notesScroll && typeof r.notesScroll === 'object' ? r.notesScroll : {};
    const qr = r.qrCode && typeof r.qrCode === 'object' ? r.qrCode : {};
    const fc = r.frontControls && typeof r.frontControls === 'object' ? r.frontControls : {};
    const cf = r.clientFeatures && typeof r.clientFeatures === 'object' ? r.clientFeatures : {};
    const sy = r.sync && typeof r.sync === 'object' ? r.sync : {};
    const nsSpeedRaw = (ns.speed === null || ns.speed === undefined || ns.speed === '') ? NaN : Number(ns.speed);
    const nsSpeed = Number.isFinite(nsSpeedRaw)
      ? Math.round(HC.clamp(nsSpeedRaw, HC.NOTE_SCROLL_SPEED_MIN, HC.NOTE_SCROLL_SPEED_MAX))
      : HC.NOTE_SCROLL_SPEED_DEFAULT;
    const volRaw = Number(player.volume);
    const embedId = HC.parseYouTubeVideoId(player.embedVideoId) || d.player.embedVideoId;
    const embedTitle = typeof player.embedTitle === 'string' ? player.embedTitle.trim().slice(0, HC.MAX_EMBED_TITLE_LEN) : '';
    const startedRaw = Number(player.startedAt);
    const tdmRaw = Number(player.trackDurationMs);
    const lastAdvanceBy = (player.lastAdvanceBy === 'auto' || player.lastAdvanceBy === 'admin' || player.lastAdvanceBy === 'subadmin' || player.lastAdvanceBy === 'tv') ? player.lastAdvanceBy : '';
    return {
      season: season,
      allowedEmojis: emojis,
      limits: {
        maxNotesPerIp: intOr(limits.maxNotesPerIp, 0),
        maxNotesPerName: intOr(limits.maxNotesPerName, 0),
      },
      player: {
        trackIndex: intOr(player.trackIndex, 0),
        isPlaying: player.isPlaying === true,
        volume: Number.isFinite(volRaw) ? Math.round(HC.clamp(volRaw, 0, 100)) : 70,
        command: typeof player.command === 'string' ? player.command : '',
        commandSeq: intOr(player.commandSeq, 0),
        mode: player.mode === 'embed' ? 'embed' : player.mode === 'mylist' ? 'mylist' : 'list',
        /* 예전 DB 에 playlistId 가 없어도 '' 로 안전하게 호환 */
        playlistId: typeof player.playlistId === 'string' && HC.PLAYLIST_ID_RE.test(player.playlistId) ? player.playlistId : '',
        embedVideoId: embedId,
        embedTitle: embedTitle,
        embedLoop: player.embedLoop !== false,
        /* 서버 자동 다음 곡 시간 검증용 메타데이터 (없는 예전 DB 도 0 으로 안전하게 호환) */
        startedAt: Number.isFinite(startedRaw) && startedRaw > 0 ? Math.round(startedRaw) : 0,
        trackDurationMs: Number.isFinite(tdmRaw) && tdmRaw > 0
          ? Math.round(HC.clamp(tdmRaw, HC.TRACK_DURATION_MIN_MS, HC.TRACK_DURATION_MAX_MS))
          : 0,
        lastAdvanceBy: lastAdvanceBy,
      },
      background: {
        index: intOr(bg.index, 0),
      },
      notesScroll: {
        autoScroll: ns.autoScroll !== false,
        speed: nsSpeed,
      },
      qrCode: {
        enabled: qr.enabled !== false,
      },
      frontControls: {
        locked: fc.locked === true,
        allowBackgroundNext: fc.allowBackgroundNext === true,
        /* 없는 예전 DB 도 false 로 안전하게 호환 */
        tvLiveSync: fc.tvLiveSync === true,
        /* 저사양 모드 (4GB RAM 최적화) — 없는 예전 DB 도 false 로 안전하게 호환 */
        lowPowerMode: fc.lowPowerMode === true,
        /* 전체화면 임베드 배경 모드 — 없는 예전 DB 도 false 로 안전하게 호환 */
        fullscreenEmbedBg: fc.fullscreenEmbedBg === true,
        /* 저사양 세부 옵션 — 없는 예전 DB 는 기본 저사양 값으로 안전하게 호환 */
        lowPowerOptions: HC.normalizeLowPowerOptions(fc.lowPowerOptions),
      },
      /* 학생·전자칠판 기능 제어 — 없는 예전 DB 는 전부 허용(true) + 기본 문구로 호환 */
      clientFeatures: HC.normalizeClientFeatures(cf),
      sync: {
        seq: intOr(sy.seq, 0),
        updatedAt: intOr(sy.updatedAt, 0),
        forceLocked: sy.forceLocked === true,
      },
    };
  };

  /* ── YouTube 주소/ID 파싱 · 제목 조회 ─────────────────────────────────── */
  /* 전체 URL, youtu.be, ?v=, /embed/, /shorts/, /live/ 또는 11자 ID → 11자 ID (실패 시 '') */
  HC.parseYouTubeVideoId = function (input) {
    const s = String(input == null ? '' : input).trim();
    if (!s) return '';
    if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
    let m = s.match(/[?&]v=([A-Za-z0-9_-]{11})(?=[&#]|$)/);
    if (m) return m[1];
    m = s.match(/(?:youtu\.be\/|\/embed\/|\/shorts\/|\/live\/|\/v\/)([A-Za-z0-9_-]{11})(?=[?&#/]|$)/);
    if (m) return m[1];
    return '';
  };

  HC.youtubeWatchUrl = function (id) {
    const vid = HC.parseYouTubeVideoId(id) || HC.DEFAULT_EMBED_VIDEO_ID;
    return 'https://www.youtube.com/watch?v=' + vid;
  };

  /* ── 커스텀 플리(My List) helpers ─────────────────────────────────────── */
  HC.makePlaylistId = function () {
    return 'pl_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  };

  /* durationMs → 'M:SS' (1시간 이상은 'H:MM:SS', 0/없음은 '') */
  HC.fmtDurationMs = function (ms) {
    const n = Math.round(Number(ms) || 0);
    if (!(n > 0)) return '';
    const total = Math.floor(n / 1000);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return h > 0 ? (h + ':' + pad2(m) + ':' + pad2(s)) : (m + ':' + pad2(s));
  };

  /* 플리 곡 하나 정규화 — { videoId, title, durationMs, deleted, deletedAt, deletedBy } (실패 시 null) */
  HC.normalizePlaylistTrack = function (raw) {
    if (!raw || typeof raw !== 'object') return null;
    const videoId = HC.parseYouTubeVideoId(raw.videoId);
    if (!videoId) return null;
    let title = typeof raw.title === 'string' ? raw.title.trim() : '';
    if (!title) title = 'YouTube · ' + videoId;
    title = title.slice(0, HC.MAX_PLAYLIST_TRACK_TITLE_LEN);
    const dmRaw = Number(raw.durationMs);
    const durationMs = Number.isFinite(dmRaw) && dmRaw > 0
      ? Math.round(Math.min(HC.PLAYLIST_TRACK_DURATION_MAX_MS, dmRaw))
      : 0;
    const track = { videoId: videoId, title: title, durationMs: durationMs, deleted: raw.deleted === true };
    const da = Number(raw.deletedAt);
    if (Number.isFinite(da) && da > 0) track.deletedAt = Math.round(da);
    if (typeof raw.deletedBy === 'string' && raw.deletedBy) track.deletedBy = raw.deletedBy.slice(0, 64);
    return track;
  };

  /* RTDB tracks(배열 또는 숫자 키 객체) → 정렬된 배열 */
  HC.readPlaylistTracks = function (raw) {
    const out = [];
    if (Array.isArray(raw)) {
      raw.forEach(function (t) { const n = HC.normalizePlaylistTrack(t); if (n) out.push(n); });
      return out;
    }
    if (raw && typeof raw === 'object') {
      Object.keys(raw)
        .sort(function (a, b) {
          const na = Number(a), nb = Number(b);
          if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
          return a < b ? -1 : a > b ? 1 : 0;
        })
        .forEach(function (k) { const n = HC.normalizePlaylistTrack(raw[k]); if (n) out.push(n); });
    }
    return out;
  };

  /* 활성(soft-delete 되지 않은) 곡만 — 재생 큐 · 곡 수 · 드롭다운은 항상 이 목록을 쓴다 */
  HC.playlistActiveTracks = function (pl) {
    return HC.readPlaylistTracks(pl && pl.tracks).filter(function (t) { return t.deleted !== true; });
  };

  HC.normalizePlaylist = function (raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = typeof raw.name === 'string' && raw.name.trim()
      ? raw.name.trim().slice(0, HC.MAX_PLAYLIST_NAME_LEN)
      : '이름 없는 플리';
    const createdAt = Number(raw.createdAt);
    const updatedAt = Number(raw.updatedAt);
    const deletedAt = Number(raw.deletedAt);
    return {
      name: name,
      tracks: HC.readPlaylistTracks(raw.tracks),
      deleted: raw.deleted === true,
      createdAt: Number.isFinite(createdAt) ? createdAt : 0,
      updatedAt: Number.isFinite(updatedAt) ? updatedAt : 0,
      deletedAt: Number.isFinite(deletedAt) && deletedAt > 0 ? deletedAt : 0,
      deletedBy: typeof raw.deletedBy === 'string' ? raw.deletedBy : '',
    };
  };

  HC.playlistTotalDurationMs = function (pl) {
    return HC.playlistActiveTracks(pl).reduce(function (s, t) { return s + (Number(t.durationMs) || 0); }, 0);
  };

  /* 임베드 표시 제목: embedTitle → 'YouTube Embed (<id>)' */
  HC.embedDisplayTitle = function (player) {
    const p = player || {};
    const title = typeof p.embedTitle === 'string' ? p.embedTitle.trim() : '';
    if (title) return title;
    const id = HC.parseYouTubeVideoId(p.embedVideoId) || HC.DEFAULT_EMBED_VIDEO_ID;
    return 'YouTube Embed (' + id + ')';
  };

  /* YouTube oEmbed 는 CORS 헤더가 없어 브라우저에서 직접 못 읽을 수 있으므로
     CORS 를 허용하는 noembed 를 먼저, 그다음 YouTube oEmbed 를 시도합니다. */
  HC.fetchYouTubeTitle = async function (videoId) {
    const id = HC.parseYouTubeVideoId(videoId);
    if (!id) return '';
    const watch = 'https://www.youtube.com/watch?v=' + id;
    const sources = [
      'https://noembed.com/embed?url=' + encodeURIComponent(watch),
      'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(watch),
    ];
    for (let i = 0; i < sources.length; i++) {
      try {
        const res = await fetch(sources[i], { cache: 'no-store' });
        if (!res.ok) continue;
        const data = await res.json();
        const title = data && typeof data.title === 'string' ? data.title.trim() : '';
        if (title) return title.slice(0, HC.MAX_EMBED_TITLE_LEN);
      } catch (_) {}
    }
    return '';
  };

  HC.emojiListFromSettings = function (settings) {
    if (settings && Array.isArray(settings.allowedEmojis)) return settings.allowedEmojis;
    return HC.DEFAULT_EMOJIS.slice();
  };

  /* ── Static data loaders ──────────────────────────────────────────────── */
  HC.fetchJSON = async function (relPath) {
    const res = await fetch(HC.url(relPath), { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + relPath);
    return res.json();
  };

  HC.loadSeasons = async function () {
    try {
      const data = await HC.fetchJSON('seasons.json');
      const list = Array.isArray(data && data.seasons)
        ? data.seasons.filter(function (s) { return s && typeof s.id === 'string' && HC.SEASON_RE.test(s.id); })
        : [];
      if (list.length) {
        return {
          default: typeof data.default === 'string' && list.some(function (s) { return s.id === data.default; }) ? data.default : list[0].id,
          seasons: list,
        };
      }
    } catch (err) {}
    return { default: HC.DEFAULT_SEASON, seasons: [{ id: HC.DEFAULT_SEASON, name: '크리스마스', emoji: '🎄' }] };
  };

  /* ── 곡 길이 파싱 ("4:02" → 242000ms, "1:02:03" 도 지원) ──────────────── */
  HC.parseDurationMs = function (text) {
    const s = String(text == null ? '' : text).trim();
    if (!s) return 0;
    const parts = s.split(':').map(function (x) { return Number(x); });
    if (parts.length !== 2 && parts.length !== 3) return 0;
    for (let i = 0; i < parts.length; i++) {
      if (!Number.isFinite(parts[i]) || parts[i] < 0) return 0;
    }
    const sec = parts.length === 2
      ? parts[0] * 60 + parts[1]
      : parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (!Number.isFinite(sec) || sec <= 0) return 0;
    return Math.round(sec * 1000);
  };

  /* 규칙 허용 범위(30s~15min)로 안전하게 clamp — 잘못된 길이는 기본값 180s */
  HC.clampTrackDurationMs = function (ms) {
    const n = Number(ms);
    if (!Number.isFinite(n) || n <= 0) return HC.TRACK_DURATION_FALLBACK_MS;
    return Math.round(HC.clamp(n, HC.TRACK_DURATION_MIN_MS, HC.TRACK_DURATION_MAX_MS));
  };

  HC.trackDurationMs = function (track) {
    return HC.clampTrackDurationMs(HC.parseDurationMs(track && track.duration));
  };

  /* list.txt — "#" 주석과 빈 줄은 무시. index | title | duration | youtube_id | local_file */
  HC.parseSongList = function (text) {
    const out = [];
    String(text || '').split(/\r?\n/).forEach(function (line) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.charAt(0) === '#') return;
      const parts = trimmed.split('|').map(function (s) { return s.trim(); });
      if (parts.length < 4) return;
      const title = parts[1] || '';
      if (!title) return;
      const idx = parseInt(parts[0], 10);
      out.push({
        index: Number.isFinite(idx) ? idx : out.length + 1,
        title: title,
        duration: parts[2] || '',
        durationMs: HC.clampTrackDurationMs(HC.parseDurationMs(parts[2] || '')),
        youtubeId: parts[3] || '',
        localFile: parts[4] || '',
      });
    });
    return out;
  };

  const songCache = {};
  HC.loadSongList = async function (season) {
    if (songCache[season]) return songCache[season];
    try {
      const res = await fetch(HC.url(season + '/song/list.txt'), { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const tracks = HC.parseSongList(await res.text());
      songCache[season] = tracks;
      return tracks;
    } catch (err) {
      console.warn('[HC] song list load failed:', season, err);
      return [];
    }
  };

  HC.loadBackgroundManifest = async function (season) {
    const fallback = { season: season, default: '0.png', files: ['0.png'] };
    try {
      const data = await HC.fetchJSON(season + '/background/manifest.json');
      const files = Array.isArray(data && data.files)
        ? data.files.filter(function (f) { return typeof f === 'string' && f.length <= 120 && !/[\/\\]/.test(f); })
        : [];
      if (!files.length) return fallback;
      const def = typeof data.default === 'string' && files.indexOf(data.default) >= 0 ? data.default : files[0];
      return { season: season, default: def, files: files };
    } catch (err) {
      console.warn('[HC] background manifest load failed:', season, err);
      return fallback;
    }
  };

  HC.backgroundUrl = function (season, file) {
    return HC.url(season + '/background/' + encodeURIComponent(file));
  };

  HC.musicUrl = function (season, file) {
    return HC.url(season + '/music/' + encodeURIComponent(file));
  };

  /* "아티스트 - 곡명" → { artist, song } */
  HC.splitTrackTitle = function (title) {
    const t = String(title || '');
    const i = t.indexOf(' - ');
    if (i > 0) return { artist: t.slice(0, i).trim(), song: t.slice(i + 3).trim() };
    return { artist: '', song: t };
  };

  /* ── Soft-delete / admin payload helpers ──────────────────────────────── */
  HC.softDeletePayload = function (uid, now) {
    const t = now || Date.now();
    return { deleted: true, deletedAt: t, deletedBy: uid || 'admin' };
  };
  HC.restorePayload = function (uid, now) {
    const t = now || Date.now();
    return { deleted: false, restoredAt: t, restoredBy: uid || 'admin' };
  };
  HC.editPayload = function (uid, now, name, text) {
    const n = String(name || '').trim();
    const t = String(text || '').trim();
    const ts = now || Date.now();
    return { name: n, nameKey: n.toLowerCase(), text: t, editedAt: ts, editedBy: uid || 'admin' };
  };
  HC.banPayload = function (uid, ip, banned, now) {
    const ts = now || Date.now();
    const payload = { banned: !!banned, ip: HC.sanitizeIp(ip), updatedAt: ts, updatedBy: uid || 'admin' };
    if (banned) payload.bannedAt = ts;
    return payload;
  };

  /* ── Time formatting ──────────────────────────────────────────────────── */
  function pad2(n) { return String(n).padStart(2, '0'); }
  HC.pad2 = pad2;
  HC.fmtDateTime = function (ts) {
    if (!ts) return '';
    const d = new Date(Number(ts));
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '. ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  };
  HC.fmtClock = function (ts) {
    if (!ts) return '';
    const d = new Date(Number(ts));
    if (isNaN(d.getTime())) return '';
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  };
  HC.relTime = function (ts) {
    if (!ts) return '';
    const diff = Date.now() - Number(ts);
    if (diff < 60e3) return '방금 전';
    if (diff < 3600e3) return Math.floor(diff / 60e3) + '분 전';
    if (diff < 86400e3) return Math.floor(diff / 3600e3) + '시간 전';
    if (diff < 7 * 86400e3) return Math.floor(diff / 86400e3) + '일 전';
    return HC.fmtDateTime(ts);
  };

  /* ── Toast ────────────────────────────────────────────────────────────── */
  HC.toast = function (message, kind) {
    let host = document.querySelector('.toast-host');
    if (!host) {
      host = document.createElement('div');
      host.className = 'toast-host';
      document.body.appendChild(host);
    }
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = String(message);
    host.appendChild(el);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { el.remove(); }, 320);
    }, 2600);
  };

  /* ── Web Audio: bubble-pop sound (autoplay locked → no-op) ──────────────
     AudioContext 는 지연 생성해 하나만 재사용한다 (쪽지마다 새로 만들지 않음 → 4GB RAM TV·PC 에서
     오디오 장치 누수 방지). 일시정지(suspended) 상태면 한 번만 resume() 을 시도하고, 재개되면
     같은 컨텍스트로 소리를 낸다. */
  HC.createSoundKit = function () {
    let ctx = null;
    function ensure() {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        try { ctx = new AC(); } catch (_) { ctx = null; }
      }
      return ctx;
    }
    function resumeContext(c) {
      if (c && c.state === 'suspended' && typeof c.resume === 'function') {
        try {
          const p = c.resume();
          if (p && typeof p.catch === 'function') p.catch(function () {});
          return p;
        } catch (_) {}
      }
      return null;
    }
    function unlock() {
      const c = ensure();
      resumeContext(c);
    }
    function playPop(c) {
      if (!c || c.state !== 'running') return false;
      try {
        const t0 = c.currentTime;
        const o1 = c.createOscillator();
        const g1 = c.createGain();
        o1.type = 'sine';
        o1.frequency.setValueAtTime(480, t0);
        o1.frequency.exponentialRampToValueAtTime(1250, t0 + 0.09);
        g1.gain.setValueAtTime(0.0001, t0);
        g1.gain.exponentialRampToValueAtTime(0.24, t0 + 0.02);
        g1.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
        o1.connect(g1);
        g1.connect(c.destination);
        o1.start(t0);
        o1.stop(t0 + 0.26);

        const t1 = t0 + 0.09;
        const o2 = c.createOscillator();
        const g2 = c.createGain();
        o2.type = 'triangle';
        o2.frequency.setValueAtTime(720, t1);
        o2.frequency.exponentialRampToValueAtTime(1680, t1 + 0.07);
        g2.gain.setValueAtTime(0.0001, t1);
        g2.gain.exponentialRampToValueAtTime(0.15, t1 + 0.015);
        g2.gain.exponentialRampToValueAtTime(0.0001, t1 + 0.2);
        o2.connect(g2);
        g2.connect(c.destination);
        o2.start(t1);
        o2.stop(t1 + 0.22);
        return true;
      } catch (_) {
        return false;
      }
    }
    function pop() {
      const c = ensure();
      if (!c) return false;
      if (c.state === 'running') return playPop(c);
      if (c.state === 'suspended') {
        const p = resumeContext(c);
        if (p && typeof p.then === 'function') {
          p.then(function () { playPop(c); }).catch(function () {});
        }
      }
      return false;
    }
    return { unlock: unlock, pop: pop, state: function () { return ctx ? ctx.state : 'none'; } };
  };

  /* 서버 타임스탬프: RTDB 규칙의 now 와 정확히 일치하도록 ServerValue.TIMESTAMP 사용 (모의 SDK 폴백 Date.now) */
  HC.serverTimestamp = function () {
    const fb = global.firebase;
    if (fb && typeof fb.database === 'function' && fb.database.ServerValue && fb.database.ServerValue.TIMESTAMP !== undefined) {
      return fb.database.ServerValue.TIMESTAMP;
    }
    return Date.now();
  };

  HC.debounce = function (fn, ms) {
    let timer = null;
    return function () {
      const args = arguments;
      const self = this;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(self, args); }, ms);
    };
  };
})(window);
