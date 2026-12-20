# 🎄 Holiday-Celebrate — `hc.jjy0205.site`

> 교실 전자칠판에 학생 메모와 이모지가 실시간으로 떠오르고, 배경과 음악을 함께 즐기는 크리스마스 보드.
> 정적 사이트(GitHub Pages) + Firebase(Auth / Realtime Database)로 동작합니다.

- **학생 페이지**: <https://hc.jjy0205.site/>
- **전자칠판 (전체 화면)**: <https://hc.jjy0205.site/front/>
- **관리자 콘솔**: <https://hc.jjy0205.site/admin/>
- **저장소**: <https://github.com/jungjaeyoon99/Holiday-Celebrate>
- **Firebase 프로젝트**: `holiday-celebrate` (`firebase-config.js` 에 연결됨)

### 현재 연결 상태
| 항목 | 상태 |
| --- | --- |
| GitHub Pages (`main` / root) | ⬜ **Jaeyun 이 직접 켜야 함** — Settings → Pages → `main` / `/ (root)` · Custom domain `hc.jjy0205.site` |
| DNS (`hc.jjy0205.site`) | ⬜ `jungjaeyoon99.github.io` 로 CNAME 레코드 필요 (기존 `jjy0205.site` 와 같은 방식) |
| Firebase 프로젝트 | ✅ `holiday-celebrate` (`firebase-config.js` 에 연결됨) |
| Firebase Auth 이메일/비밀번호 | ⬜ Console 에서 사용 설정 필요 |
| Realtime Database 규칙 게시 | ⬜ **Console 에 `database.rules.json` 붙여넣고 게시** (게시 전에는 모든 접근 401/거부) |
| 관리자 지정 | ⬜ Console → 데이터 탭에서 `roles/{내 UID} = "admin"` 직접 추가 (앱에서는 변경 불가). 서브 관리자는 `"subadmin"`, TV 계정은 `"tv"` |
| 곡 목록 (`christmas/song/list.txt`) | ✅ 51곡 (시간순) · **YouTube 공식 오디오 스트리밍 전용** (GitHub 파일 용량 제한 때문에 mp3 업로드 안 함) · 51곡 전부 **실제 Chromium 임베드(IFrame Player) 재생 검증** 완료 — 2026-12-20 재생 불가였던 구 27번 곡(Jamie Cullum — Turn On The Lights)을 목록에서 제거하고 01~51 로 다시 번호를 매겼습니다 (`scratch/hc-test/real_embed_audit.json`) |
| 단일 YouTube 임베드 모드 | ✅ 관리자 콘솔에서 **플레이리스트 ↔ 단일 임베드** 전환 가능 (기본 `q-ZFpbrokMg` · 주소/ID 입력 · 제목 자동 조회 · loop) |
| 배경 (`christmas/background/`) | ✅ 14장 (`0.png` ~ `13.png`, `manifest.json`) — 원본 파일은 수정하지 않음 |

---

## 0. 백업 (변경 전 스냅숏)

- **git 태그 `backup-initial-20261219`** → 변경 전 `main` 커밋 `63335be` (`Create 0`).
- **git 태그 `backup-before-note-scroll-20261219`** → 쪽지 스크롤·QR 기능 추가 직전 `main` 커밋 `e5ea75a`.
- **git 태그 `backup-before-emoji-dock-20261219`** → 이모지 1줄 도크·전자칠판 확장·조작 권한·규칙 강화 직전 `main` 커밋 `97ed5bf`.
- **git 태그 `backup-before-admin-tabs-20261219`** → admin 5탭·토글 통일·로컬 전용·전체화면 스크롤 직전 `main` 커밋 `01ca647`.
- **git 태그 `backup-before-force-sync-20261219`** → 강제 실시간 연동·강제 고정 추가 직전 `main` 커밋 `f75227f`.
- **git 태그 `backup-before-autoadvance-20261219`** → 서버 자동 다음 곡(시간 검증 규칙)·쪽지 자동 스크롤 강화 직전 `main` 커밋 `2cf7863`.
- **git 태그 `backup-before-track27-fix-20261219`** → 구 27번 곡 실임베드 교체·재생 불가 곡 오류 보고(`playerErrorReports`)·관리자 알림 직전 `main` 커밋 `d3a2f23`.
- **git 태그 `backup-before-roles-subadmin-tv-20261220`** → subadmin·tv 역할 추가 직전 `main` 커밋 `94c2ce9`.
- **git 태그 `backup-before-remove-track27-20261220`** → 구 27번 곡 제거·51곡 재번호·규칙 wrap `51→50` 직전 `main` 커밋 `83a7464`.
- **git 태그 `backup-before-lowpower-20261220`** → 저사양 모드(4GB RAM 최적화) 추가 직전 `main` 커밋 `ad81f1a`.
- **git 태그 `backup-before-lowpower-detail-20261220`** → 저사양 모드 세부 옵션(blur·그림자·애니·수량·FPS) 추가 직전 `main` 커밋 `9cee9a6`.
- 원본 `christmas/background/*` 14장과 `christmas/music/0` 은 손대지 않았습니다.
- 되돌리기: `git checkout <태그>` 또는 `git reset --hard <태그>`

---

## 1. 폴더 구조

```
.
├── index.html                 학생 페이지 (메모 보내기 · 이모지 반응 · 지금 나오는 노래)
├── front/index.html           전자칠판 (전체 화면 배경 · 메모 말풍선 · 떠오르는 이모지 · 플레이어)
├── admin/index.html           관리자 콘솔 (로그인 · 음악/배경/시즌/이모지/제한/메모/차단)
├── css/
│   ├── base.css               공통 토큰 · 버튼 · 입력 · 카드 · 토스트
│   ├── student.css            학생 페이지
│   ├── front.css              전자칠판 (리퀴드 글래스 플레이어 · 말풍선 · 이모지)
│   └── admin.css              관리자 콘솔
├── js/
│   ├── common.js              공통 (Firebase 초기화, escaping, 시즌/곡/배경 로더, IP·ipKey,
│   │                          soft-delete payload, 토스트, Web Audio 팝 사운드)
│   ├── student.js             학생 페이지 로직
│   ├── front.js               전자칠판 로직 (YouTube IFrame API + 로컬 오디오, Web Audio,
│   │                          쪽지 스크롤·자동 왕복 스크롤, QR 카드)
│   ├── qrcode-generator.js    학생 페이지 QR 코드 생성기 (MIT · Kazuhiko Arase, 오프라인 번들)
│   └── admin.js               관리자 콘솔 로직
├── firebase-config.js         Firebase 웹 앱 구성 (window.FIREBASE_CONFIG) + IP 조회 주소
├── firebase-config.example.js 설정 예시 (키 없이)
├── database.rules.json        Realtime Database 보안 규칙 (그대로 Console 에 게시)
├── seasons.json               사용 가능한 시즌 목록 (christmas)
├── christmas/
│   ├── background/            배경 이미지 14장 + manifest.json (자연 숫자 순)
│   ├── song/list.txt          곡 목록 51곡 (시간순 · index | title | duration | youtube_id | local_file)
│   └── music/0                (기존 파일 그대로 — mp3 는 여기에 추가)
├── CNAME                      hc.jjy0205.site
├── .nojekyll                  GitHub Pages Jekyll 비활성화
└── robots.txt                 /admin/ 크롤링 차단
```

---

## 2. 시작하기 (Jaeyun 이 Firebase Console 에서 할 일)

1. **Authentication → Sign-in method → 이메일/비밀번호** 사용 설정
2. **Authentication → Users → 사용자 추가** 로 관리자 이메일/비밀번호 계정 만들기 → UID 복사
3. **Realtime Database → 규칙** 에 `database.rules.json` 내용을 그대로 붙여넣고 **게시**
4. **Realtime Database → 데이터** 탭에서 아래처럼 관리자 UID 를 직접 추가 (콘솔은 규칙을 우회):
   ```json
   { "roles": { "<관리자 UID>": "admin" } }
   ```
5. **GitHub → Settings → Pages**: Source `Deploy from a branch` → `main` / `/ (root)` · Custom domain `hc.jjy0205.site` (DNS CNAME → `jungjaeyoon99.github.io`)
6. https://hc.jjy0205.site/admin/ 접속 → 로그인 → 대시보드 확인

> 규칙을 게시하기 전에는 Realtime Database 가 401 을 돌려주므로 사이트가 동작하지 않습니다.
> `firebase-config.js` 가 없거나 값이 비면 앱은 안내 문구만 표시합니다.

### 처음 한 번 추천하는 설정
- **음악 제어** 에서 곡을 고르고 ▶ 재생 → 전자칠판(`/front`)에 노래가 나옵니다.
- **배경 제어** 에서 14장 중 원하는 배경을 고릅니다. (`0.png` 가 기본)
- **이모지 설정** · **메모 제한** 은 기본값(이모지 8종 · 제한 0=무제한)으로 바로 쓸 수 있어요.

---

## 3. 화면별 기능

### 학생 페이지 — `/`
- **지금 흐르는 노래**: `settings/player` 와 `list.txt` 를 읽어 곡명·아티스트·재생/일시정지 표시
  - 관리자가 **단일 YouTube 임베드 모드**로 바꿔 두면 그 영상의 `embedTitle`(없으면 `YouTube Embed (<id>)`)을 표시합니다
- **메모 보내기 (로그인 없이)**: 이름(최대 30자) + 메모(최대 500자, 글자 수 카운터)
  - 접속 시 공개 IP 를 조회(`api.ipify.org`, 실패 시 `api64.ipify.org`, 둘 다 실패하면 `unknown`)해
    `visitorLogs/{시즌}` 에 1회 기록 (한 세션에 시즌별 1번)
  - 메모 전송 시 `notes/{시즌}` 에 `name · nameKey · text · ip · ipKey · createdAt · deleted:false` 저장
  - **IP 차단** (`ipBans/{ipKey}.banned === true`) → 입력 폼 상단 차단 안내 + 전송 버튼·이모지 비활성화
  - **IP당 최대 메모 수** (`settings/limits/maxNotesPerIp`, 0=무제한) → 현재 시즌의 삭제되지 않은 메모를 세어 초과 시 안내
  - **이름당 최대 메모 수** (`settings/limits/maxNotesPerName`, 0=무제한) → 앞뒤 공백 제거 + 소문자(`nameKey`)로 비교
  - 남은 개수는 입력 폼 아래에 `이 IP 메모 2/3개 남음 · 이름당 최대 5개` 처럼 표시
- **이모지 반응 바 (화면 하단 고정 · 1줄 스와이프/좌우 버튼)**: 관리자가 켠 `settings/allowedEmojis` 만 버튼으로 표시 (키보드 입력 없음)
  - **항상 한 줄(1 row)** — 화면 너비에 맞는 개수만큼 페이지로 나눠 보여 주고(모바일 390px 에서는 4·3·3, 데스크톱에서는 5·5), 남는 이모지는 **좌우 `‹` `›` 버튼** 또는 **가로 손가락 스와이프·트랙패드 가로 스크롤**로 다음 줄 페이지로 넘깁니다 (CSS scroll-snap)
  - 맨 앞/맨 끝 페이지에서는 해당 화살표가 희미해지며 비활성화되고, 아래 점(dot)으로 현재 페이지를 표시합니다. 허용 이모지가 한 줄에 다 들어가면 화살표·점을 조용히 숨깁니다
  - 관리자가 `allowedEmojis` 를 바꾸면 **새로고침 없이** 다시 페이지로 나누고 스크롤을 안전하게 맞춥니다 (차단 IP 는 모든 이모지 버튼 비활성 유지)
  - 누르면 `emojis/{시즌}` 에 `{emoji, ip, ipKey, createdAt: ServerValue.TIMESTAMP, deleted:false}` 추가, **500ms 쿨다운**
- 오른쪽 위 아주 작은 `front | admin` 링크

### 전자칠판 — `/front/`
- **전체 화면 100vw×100vh**, `100vh` 고정. 배경은 `{시즌}/background/manifest.json` 의 순서대로 표시, 관리자가 바꾸면 1.5초 크로스페이드
- **음악 재생 (YouTube 전용 스트리밍 · 개입 없는 연속 재생)**: `{시즌}/song/list.txt` 를 시간순으로 읽어 **전체 반복**
  - 51곡 모두 **YouTube 공식 오디오/토픽 영상**을 `youtube_id` 로 **YouTube IFrame Player API** 재생 (mp3 업로드는 하지 않음)
  - `settings/player` (`trackIndex`, `isPlaying`, `volume`, `command`, `commandSeq`) 를 실시간 구독해 `/admin` 과 동기화
  - **곡이 끝나면**(`ENDED`) `loadVideoById` 로 다음 곡을 직접 재생 (YouTube 자동재생 목록·추천 UI 를 쓰지 않음)
  - **영구 재생 불가 `onError`(2 · 100 · 101 · 150)**: 해당 곡을 콘솔에 기록하고 **0.5초 뒤 다음 곡으로 자동 스킵**. 연속 3회(또는 전곡 수) 실패하면 무한 스킵 루프를 멈추고 안내 문구를 띄웁니다
  - **일시 오류 `onError(5)` · 오프라인**: **스킵·오류 보고를 하지 않습니다.** 마지막으로 재생하던 위치(`state.lastPlayTime`)를 기억해 두고, 오류 5 는 같은 곡을 그 위치(`Math.floor(lastPlayTime)`)부터 **최대 3회**(1.5s → 3s → 6s 백오프) 부드럽게 다시 불러오며 상태 토스트 `재생이 잠시 끊겨 이어서 다시 불러와요… (n/3)` 를 띄웁니다. 다시 `PLAYING` 상태로 3초 이상 전진하면 재시도 카운터가 초기화되고, 3회를 모두 연속 실패했을 때만 영구 오류로 보고·스킵합니다
  - **워치독 타이머**(2초 간격): 네트워크가 느리거나 CPU 가 낮아도 **곡을 절대 스킵하지 않습니다** — `BUFFERING(3)` 이 길어지면(기본 25초) `playVideo()` 를 지수 백오프로 부드럽게 재촉만 하고, 재생 중 `currentTime` 이 멈춰도 `playVideo()` 재촉만 반복합니다(임베드 모드만 같은 영상 재로드 최대 3회). 시작 전 `UNSTARTED`/`CUED` 는 충분히 기다린 뒤(기본 20초) 같은 영상을 **한 번** 다시 불러오기만 합니다. `document.hidden`(백그라운드 탭)·오프라인 동안은 판정을 멈추고, `visibilitychange` 로 돌아오면 타이머를 리셋합니다 (오디오 잠금이 풀린 뒤에만 동작)
  - **`window` `offline` / `online`**: 오프라인 동안 오류 스킵·일시 재시도·워치독을 완전히 멈추고 아무것도 보고하지 않으며, 다시 온라인이 되면 같은 곡을 `state.lastPlayTime` 위치에서 자동으로 이어 재생합니다
  - **저화질·최소 크기 힌트(성능)**: YouTube IFrame Player 는 영상까지 아예 렌더링하지 않는 '오디오 전용' 모드를 제공하지 않으므로, `#ytHost`/iframe 을 YouTube 안전 최소 크기 **200×200**(`opacity:0.001`, `pointer-events:none` — `display:none`·0×0 아님)으로 유지하고 `loadVideoById({ videoId, startSeconds, suggestedQuality: 'tiny' })` 와 `setPlaybackQuality('tiny')`(best-effort, YouTube 가 화질 강제를 더 이상 보장하지 않음)로 144p 힌트만 줍니다
  - **`PAUSED` 가 의도치 않게 발생**하면(관리자 일시정지가 아닐 때) 최대 **3회**까지 간격을 늘려 가며 부드럽게 재개를 시도하고, 그래도 안 되면 멈춥니다
  - `playerVars`: `autoplay:1, controls:0, rel:0, modestbranding:1, playsinline:1, disablekb:1, fs:0, iv_load_policy:3, origin`(http/https 인 경우만)
  - 브라우저 자동재생이 막혀 있으면 **“👆 화면을 누르면 음악이 시작됩니다”** 배지를 띄우고, 화면을 누르면 재생 시작 (Web Audio 도 함께 잠금 해제)
  - **곡이 끝나면 서버에서 다음 곡으로 — 규칙 시간 검증 자동 넘김**: `/front` 가 **실시간 연동 중**(로컬 조절 없음 · `settings/player.mode === 'list'` · `isPlaying === true`)이면, 곡 끝(`ENDED` — YouTube 또는 로컬 `<audio>`)에 `settings/player` 를 다음 곡으로 업데이트한다 (`trackIndex: (현재+1) % 곡수`, `startedAt: ServerValue.TIMESTAMP`, `trackDurationMs: list.txt 다음 곡 길이`, `updatedAt: ServerValue.TIMESTAMP`, `lastAdvanceBy: 'auto'`). **`database.rules.json` 이 서버에서 검증**한다: ① `now >= startedAt + trackDurationMs - 8000` (곡 길이만큼 지나야만, 허용 오차 8초는 규칙 고정 — 클라이언트가 늘릴 수 없음) ② 바로 다음 곡만(+1, 마지막 인덱스 50 에서만 0 으로) ③ `startedAt === now` · `updatedAt === now` (서버 시각 위조 불가) ④ `volume`·`command`·`commandSeq`·`embedVideoId`·`embedTitle`·`embedLoop` 는 기존 값과 완전히 동일 ⑤ 들어오는 `trackDurationMs` 30000~900000ms ⑥ `lastAdvanceBy === 'auto'` ⑦ `$other: false`. 성공하면 서버 스냅샷이 **이 `/front` · 모든 `/front` · 학생 페이지**를 동시에 다음 곡으로 맞춘다. 규칙이 거절하면(PERMISSION_DENIED — 다른 전자칠판이 먼저 넘겼거나, 아직 시간이 부족하거나, 관리자가 일시정지) **조용히 무시**하고 재생이 멈추지 않게 로컬로만 다음 곡으로 넘어간다. `sync.forceLocked` 가 `true` 여도 자동 넘김은 그대로 동작한다. 사용자가 직접 조절한 화면(로컬 조절 중)은 서버에 **쓰지 않고** 기존처럼 로컬로만 넘어간다
  - **재생 불가 곡(영구 `onError` 2·100·101·150) 안전 처리** — `list` 모드에서 오류가 나면:
    - **관리자로 로그인된 `/front`** (`roles/{uid} === 'admin'` 확인): 서버 `settings/player` 를 **즉시** 다음 곡으로 넘깁니다 (`trackIndex: (현재+1)%곡수`, `startedAt/updatedAt: ServerValue.TIMESTAMP`, `trackDurationMs: 다음 곡 길이`, `lastAdvanceBy: 'admin'`). 관리자는 `settings` 의 admin `.write` 로 쓰므로 시간 검증과 무관하게 동작하고, **모든 `/front`·학생 화면이 같은 스냅샷을 받아 함께 다음 곡으로** 넘어갑니다 (연속 실패 시 무한 루프 방지 상한 있음).
    - **그 외(게스트 · 일반 로그인)**: `settings/player` 에는 **절대 쓰지 않고** 로컬에서 바로 다음 곡으로 넘어가며, `playerErrorReports/{시즌}/{reportId}` 에 `{trackIndex, videoId, errorCode, ipKey, createdAt: ServerValue.TIMESTAMP, deleted: false}` 를 **추가만** 남깁니다 (세션 내 `(시즌|trackIndex)` 당 1회 중복 방지).
  - `list.txt` 의 `local_file` 칸에 파일명을 적으면 그 곡은 `{시즌}/music/{파일}` 로컬 `<audio>` 로 먼저 재생되고, 파일이 없거나 오류가 나면 같은 곡을 YouTube 로 자동 폴백 (지금은 전부 비어 있어 YouTube 로 재생)
  - **단일 YouTube 임베드 모드** (`settings/player.mode === "embed"`): `embedVideoId` 영상 하나를 YouTube IFrame API 로 계속 재생합니다. `isPlaying`·`volume`·`embedLoop`(끝나면 같은 영상을 다시 `loadVideoById` 로 반복, 끄면 정지)·`restart` 를 그대로 따르고, 멈춤/오류 시 같은 영상을 최대 3회 다시 불러오기를 시도합니다. 재생 중에도 `0.png` 배경은 전체 화면 그대로 유지되고 메모·이모지도 그대로 떠요. 관리자가 `list` 로 되돌리면 51곡 플레이리스트로 바로 이어서 재생됩니다
- **학생 메모**: `notes/{시즌}` 에서 `deleted !== true` 인 메모를 최근 것부터 최대 **60개**까지 좌우 열에 말풍선으로 표시 (`limitToLast(120)` 조회 후 활성만)
  - **넓어진 좌우 열**: 데스크톱에서 열 너비 `clamp(320px, 27vw, 410px)` (1440px 기준 389px — 기존 310px 대비 +25%, 1920px 은 410px) · 세로 여유도 확대(패딩 `76px 26px 186px`). 가운데 곡명/아티스트 최대 너비는 `39vw / 36vw` 로 조정해 **열과 곡명 텍스트 사이에 항상 깔끔한 가로 여백**을 유지합니다 (1440px 24px, 1280px 18px, 1920px 150px) — 글자를 절대 가리지 않습니다
  - 열은 화면 안에서 **세로로 스크롤(슬라이드)** 됩니다: 마우스 **드래그**, **휠·트랙패드**, 터치스크린 **손가락 스크롤** 모두 가능 (스크롤바 숨김 · `-webkit-overflow-scrolling: touch`)
  - **스크롤 위치에 맞춘 위·아래 페이드 마스크**: 맨 위(`scrollTop 0`)에서는 위 페이드를 끄고(첫 쪽지가 잘리지 않음), 중간에서는 `transparent 0 → #000 36px → #000 calc(100% - 44px) → transparent 100%` 로 **위·아래를 함께** 부드럽게 페이드, 맨 아래에서는 아래 페이드를 끕니다(`.has-top-fade` / `.has-bottom-fade` / `.is-scrollable` 클래스 자동 갱신 — 자동 스크롤 중에도 실시간)
  - **자동 위↔아래 왕복 스크롤**: `settings/notesScroll.autoScroll` 이 `true` 이고 쪽지가 화면보다 많을 때, `speed` px/s 속도로 아래까지 천천히 내려갔다가 (약 1.3초 멈춤) 위로 올라갔다가 (약 1.3초 멈춤) 계속 반복합니다
    - 사용자가 드래그·휠·터치를 하면 **그동안 멈추고, 손을 뗀 뒤 약 2.8초** 쉬었다가 지금 위치에서 다시 이어서 움직입니다
    - 관리자 콘솔에서 `autoScroll`·`speed`(5~120 px/s)를 바꾸면 **새로고침 없이 즉시** 반영됩니다 (끄면 수동 스크롤만 동작)
    - **전체화면·배율에서도 확실히 자동 스크롤**: 열마다 **소수 픽셀 위치 누적기(`pos`)** 를 권위 있는 위치로 두고(매 프레임 `scrollTop` 을 왕복 읽지 않음), 끝(`maxScroll`)에 닿으면 정확히 `maxScroll` 로 고정 → 1.3초 멈춤 → 반대 방향으로 반전한다. HiDPI/125% 배율에서 브라우저가 `scrollTop` 을 정수로 반올림해도 누적기는 항상 전진하며, 누적기는 **사용자 휠·터치·드래그 때만** 실제 `scrollTop` 으로 다시 맞춘다. `.notes-col` 에는 `scroll-behavior: auto` 를 명시해 `smooth` 가 자동 스크롤을 방해할 수 없게 했고, `fullscreenchange`·`webkitfullscreenchange`·`resize`·`visibilitychange`·`ResizeObserver`·`MutationObserver`(새 쪽지)·웹폰트 로드 때마다 누적기를 다시 맞추고 `requestAnimationFrame` 루프를 (재)시작한다. `:fullscreen`(html/body/-webkit) 에서 `.notes-field`/`.notes-col` 높이를 `100dvh` 로 고정. **쪽지 열 바깥(중앙 화면·“화면을 누르면” 배지)을 클릭해도 자동 스크롤은 멈추지 않고**, `prefers-reduced-motion: reduce` 여도 JS 자동 스크롤 루프는 계속 돈다
  - 새 메모가 오면 **팝인 애니메이션 + Web Audio 로 합성한 “삽글” 팝 사운드** (오디오 잠금 상태면 조용히 넘어감)
  - 관리자가 편집하면 말풍선 내용이 바로 갱신, 삭제하면 사라짐
- **학생 페이지 QR 코드 카드** (오른쪽 아래, 리퀴드 글래스): `settings/qrCode.enabled` 가 `true` 일 때만 표시되고 `false` 가 되면 부드럽게 사라집니다
  - 내용은 학생 페이지 주소(`new URL('../', location.href)` → 배포 시 `https://hc.jjy0205.site/`)이고, **`js/qrcode-generator.js`(MIT, 로컬 번들)** 로 SVG 를 직접 생성해 외부 CDN·이미지에 의존하지 않습니다
  - 캡션 `쪽지·이모지 보내기` + 작은 주소 표시, 쪽지 열·중앙 곡명·하단 플레이어와 겹치지 않는 자리에 배치 (모바일은 더 작게)
- **떠오르는 이모지**: `emojis/{시즌}` 에 새로 추가된 이모지가 화면 아래에서 위로 살랑이며 떠오르며 사라짐 (최대 48개 동시)
- **⚡ 저사양 모드** (`settings/frontControls.lowPowerMode === true`, admin 전용 토글 + `lowPowerOptions` 세부 옵션): `/front` 에 `body.low-power` 가 붙고, 세부 옵션에 따라 `body.lp-no-blur` · `body.lp-no-shadow` · `body.lp-no-anim` 세 클래스를 **독립적으로** 붙입니다(기본값은 셋 다 끔 = `disableBlur`/`disableShadows`/`disableAnimations: true`). `lp-no-blur` 는 7겹 `backdrop-filter: blur()` 레이어와 중앙 스크림 `filter: blur(6px)` 를 모두 `none` 으로 끄고 플레이어 독·QR 카드·버튼·말풍선을 단색/반투명 웜톤 배경으로 바꿉니다. `lp-no-shadow` 는 `box-shadow`·`text-shadow`·이모지 `drop-shadow` 를 끄고, `lp-no-anim` 은 `npEq`/`badgePulse` 무한 애니메이션·`bubblePop`/`bubbleOut`/`settle-in` 변형·배경 크로스페이드(`will-change: auto`)·호버 모션을 끕니다. 동시 표시 쪽지 `maxNotes`(4~60, 기본 **24** · 기본 모드 60) · 떠오르는 이모지 `maxEmojis`(0~48, 기본 **6** · 기본 모드 48 · **0 = 숨김**) · 쪽지 자동 스크롤 `scrollFps`(10~60, 기본 **30** → `1000/scrollFps` ms 프레임 간격, 같은 `pos` 누적기·끝 1.3초 멈춤 유지)를 적용합니다. `lowPowerMode === false`/키 없음이면 `lp-no-*` 클래스를 모두 제거하고 기본 모습·상한·60fps 가 100% 그대로입니다
- **하단 컴팩트 플레이어 (리퀴드 글래스)**: 현재 곡 제목 · ⏮ / ▶⏸ / ⏭ 버튼 · `backdrop-filter` 유리 질감의 음량 슬라이더
  - **전자칠판은 Firebase `settings/*` 에 쓰지 않습니다** (관리자로 로그인돼 있어도 · 토글이 허용이어도): 버튼·음량·다음 배경은 모두 **이 화면에서만** 로컬로 동작하며 서버 설정은 바뀌지 않습니다. **유일한 예외**는 실시간 연동 중 곡이 끝났을 때의 **서버 자동 다음 곡**(`settings/player` 의 `trackIndex`·`startedAt`·`trackDurationMs`·`updatedAt`·`lastAdvanceBy:'auto'` 만, 규칙의 시간·다음 곡·불변 필드 검증을 통과할 때만)입니다
  - **실시간 연동 버튼** (음량 슬라이더 오른쪽): 로컬 상태(`trackIndex`/`isPlaying`/`volume` + 배경 `bgIndex`)가 서버 `settings` 와 **이미 맞춰져 있으면 버튼을 숨기고**, 달라졌을 때만 컴팩트한 **`실시간 연동`** 버튼을 표시합니다. 누르면 로컬 조절을 모두 지우고 서버의 현재 트랙·재생 상태·음량·배경으로 즉시 맞추며 버튼이 사라집니다. 관리자가 `settings/player`·`settings/background` 를 바꾸면 그 값이 바로 반영됩니다
  - **🔄 관리자 강제 실시간 연동** (`settings/sync.seq`): `/admin` 의 `🔄 모든 화면 실시간 강제 연동` 버튼이 `settings/sync.seq` 를 +1 하면, 열려 있는 모든 `/front` 가 그 증가를 감지해 **즉시 `syncLocalToServer()` 로 곡·재생/일시정지·음량·모드·배경의 모든 로컬 조절을 지우고 현재 서버 상태로 맞춥니다.** 토스트 `관리자가 서버 상태와 실시간 연동했어요.` · `실시간 연동` 버튼까지 바로 숨김 · `frontControls.locked` 여부와 무관하게 동작 · 페이지를 새로 열 때는 현재 seq 를 기억만 해 불필요한 토스트/동기화가 없습니다
  - **🔒 강제 실시간 연동 고정** (`settings/sync.forceLocked === true`): `/admin` 의 `강제 실시간 연동 고정` 토글이 켜지면 모든 `/front` 가 서버 상태에 강제로 고정됩니다. 로컬 조절을 즉시 지우고 하단 플레이어 독·음량·`🖼 다음 배경 ›` 버튼·`실시간 연동` 버튼을 숨기고 모든 로컬 핸들러(이전/재생/다음/음량/다음 배경)를 막으며, 관리자의 곡·재생/일시정지·음량·모드·배경 변경을 즉시 따라갑니다. `frontControls.locked === false` 나 `allowBackgroundNext === true` 여도 강제 고정이 우선합니다. 토글을 끄면(`false`) 기존 `frontControls.locked`·`allowBackgroundNext` 허용 설정대로 바로 돌아갑니다
  - **🔒 전자칠판 음악·볼륨 조작 차단** (`settings/frontControls.locked === true`, 관리자 토글 OFF `차단됨`): 하단 플레이어 UI 전체(재생/이전/다음/음량)가 부드럽게 사라지고(`is-hidden` · `visibility:hidden` · `pointer-events:none` · `inert` · 버튼 비활성) 자바스크립트 가드도 함께 막힙니다. 음악은 관리자 설정(`settings/player`)대로 계속 자동 재생되며, 브라우저 자동재생 잠금을 푸는 **“👆 화면을 누르면 음악이 시작됩니다”** 배지는 그대로 동작합니다. 잠금을 풀면(ON `허용 중`) 하단 UI 가 바로 돌아옵니다
- **🖼 작은 ‘다음 배경’ 버튼** (왼쪽 아래 모서리 · 리퀴드 글래스): `settings/frontControls.allowBackgroundNext === true` 일 때만 나타나는 작은 버튼 (`🖼 다음 배경 ›`). 누르면 **전자칠판 로컬 배경만** `(현재+1) % 배경 수` 로 넘어갑니다(마지막이면 0 으로 순환, **DB 쓰기 없음**). 서버 배경과 달라지면 `실시간 연동` 버튼으로 맞출 수 있습니다. 꺼져 있으면 버튼이 완전히 숨겨지고 클릭 가드로 아무것도 바꾸지 않습니다. 모바일에서는 플레이어 독 위 왼쪽으로 올라가 겹치지 않습니다
- 오른쪽 위 아주 작은 `home | admin` 링크

### 관리자 콘솔 — `/admin/`
- 이메일/비밀번호 로그인 → `roles/{uid}` 가 `'admin'` · `'subadmin'` · `'tv'` 중 하나인지 확인 (헤더 배지 `ADMIN` / `SUBADMIN` / `TV`)
  - 그 외 계정이면 **“관리자 권한이 없습니다”** + 내 UID + 로그아웃 버튼
  - **`subadmin` (서브 관리자)** — `🎵 음악·배경`(음악 제어·배경 제어만, 재생 불가 곡 알림 숨김) · `🎛 전자칠판`(**`🔄 모든 화면 실시간 강제 연동` 버튼과 마지막 연동 시각만**) · `💌 쪽지`(**삭제(소프트 삭제) 버튼만** — 편집·복구·IP 차단 없음) 3개 탭만 표시. `⚙️ 설정` · `🛡️ 보안·로그` 탭은 숨겨지고 `#settings`·`#security` 해시는 `#music` 으로 이동. `ipBans`·`visitorLogs`·`playerErrorReports` 는 구독하지 않음(콘솔 오류 0건). 모든 `settings/player` 쓰기는 `lastAdvanceBy: 'subadmin'`, 쪽지 삭제는 `deletedAt` 서버 시각 · `deletedBy` 본인 UID
  - **`tv` (TV 계정)** — 관리자 콘솔에는 로그인되지만 탭·컨트롤·데이터 표가 전혀 없고 **`📺 TV 전용 계정`** 안내 카드(전자칠판 `/front` 으로 이동 버튼 + 로그아웃)만 표시
- **5개 탭 UI** (sticky 탭 바 · `location.hash` 로 활성 탭 기억 · 페이드인 전환 · 키보드 ←/→/Home/End · 모바일 가로 스크롤 · 페이지 가로 넘침 0 · 각 탭은 자기 카드만 표시):
  1. **`🎵 음악·배경`** (`#music`) — ⚠️ 재생 불가 곡 알림(있을 때만) + 🎵 음악 제어 + 🖼️ 배경 제어
  2. **`🎛 전자칠판`** (`#front`) — 🎛 전자칠판 조작 권한 + 🔃 쪽지 자동 스크롤 + 📱 학생 페이지 QR 코드
  3. **`⚙️ 설정`** (`#settings`) — 📅 시즌 설정 + 😊 이모지 설정 + 📝 메모 제한
  4. **`💌 쪽지`** (`#notes`) — 💬 학생 메모 관리 + 탭에 **활성 메모 수 배지**
  5. **`🛡️ 보안·로그`** (`#security`) — 🚫 IP 차단 목록 · 접속 기록
- 카드 내용 (데스크톱 2열 · 모바일 1열):
  - **⚠️ 재생 불가 곡 알림** (`#secPlayerErrors`, 미해결 `playerErrorReports/{시즌}` 가 있을 때만 표시 + 탭 배지) — `#4 · uA4STm4hx7Q · 오류 150` 처럼 곡 단위로 묶어 표시(같은 곡 중복 보고는 `×N 보고`). **다음 곡으로 넘기기**(모든 화면을 함께 다음 곡으로 · `settings/player` admin 쓰기 + 해당 보고 소프트삭제) · **확인(숨김)**(보고를 `deleted:true` 로 소프트삭제, 기록은 남음)
  - **🎵 음악 제어** — 현재 곡(제목·아티스트·`n / 51` 또는 `EMBED · 반복 ON/OFF`·재생 상태), **재생 모드 전환**(`🎵 플레이리스트(list.txt · 51곡)` / `▶ 단일 YouTube 임베드`), ⏮ 이전 / ▶⏸ 재생·일시정지 / ⏭ 다음 / ↺ 처음부터, 음량(0~100%)
     - **서버 자동 넘김용 곡 시계**: 곡 변경(이전/다음/드롭다운)·처음부터(restart)·일시정지→재생(resume)·모드 전환(`select`) 때마다 `startedAt: ServerValue.TIMESTAMP`, `trackDurationMs: list.txt 곡 길이(ms)`(규칙 범위 30000~900000 으로 clamp), `updatedAt: ServerValue.TIMESTAMP`, `lastAdvanceBy: 'admin'` 을 함께 기록합니다 (일시정지 때는 `startedAt` 유지). 카드에 `서버 자동 넘김용 길이: 4:02 (242000ms) · 시작 시각 기록됨/없음` 안내 표시
     - **플레이리스트 모드**: 곡 선택 드롭다운(51곡) · 51곡 전체 반복(loop all)
     - **단일 임베드 모드**: YouTube 주소/ID 입력(기본 `https://www.youtube.com/watch?v=q-ZFpbrokMg`, watch · youtu.be · embed · shorts · 생 ID 모두 인식) + 표시 제목(비워 두면 YouTube 제목 자동 조회, 실패 시 `YouTube Embed (<id>)`) + **반복(loop)** 체크 + **임베드 적용 · 저장** 버튼. 이전/다음 버튼은 플레이리스트 모드에서만 활성화(임베드 모드에서는 비활성 + 안내), 재생/일시정지·음량·처음부터는 두 모드 모두 동작
  - **🖼️ 배경 제어** — 현재 배경 미리보기, ← 이전 / 다음 →, `3 / 14 · 2.jpg` 표시
  - **📅 시즌 설정** — `seasons.json` 목록에서 선택하거나 직접 입력 → `settings/season` 저장. 시즌을 바꾸면 배경 세트·곡 목록·메모/이모지 필터가 함께 바뀜
  - **😊 이모지 설정** — 프리셋 16종 토글 + 직접 추가 + 사용 중인 이모지에서 × 빼기 → `settings/allowedEmojis` 저장 (최소 1개)
  - **🔃 쪽지 자동 스크롤** — ON/OFF 토글(`켜짐`/`꺼짐` → `settings/notesScroll.autoScroll`) + 속도 슬라이더 5~120 px/s (`28 px/s` 표시 · 느림↔빠름 · 토글은 즉시, 슬라이더는 입력 중 디바운스 후 `settings/notesScroll.speed` 저장, 토스트 피드백)
  - **📱 학생 페이지 QR 코드** — 전자칠판 QR 표시 ON/OFF 토글(`표시 중`/`숨김` → `settings/qrCode.enabled`) + 연결 주소 `https://hc.jjy0205.site/` 안내
  - **🎛 전자칠판 조작 권한** — 같은 카드 안에 **두 토글 모두 같은 방향** (`허용 중` = 오른쪽·초록 ON, `차단됨` = 왼쪽·회색 OFF) + 카드 우측 상단 요약 배지(`음악 허용 · 배경 차단`):
     - **전자칠판 음악·볼륨 조작 허용** — ON `허용 중` → `settings/frontControls.locked = false` · OFF `차단됨` → `locked = true` (끄면 `/front` 하단 재생·볼륨 UI 가 완전히 사라지고 음악은 계속 자동 재생)
     - **전자칠판에서 다음 배경 넘기기 허용** — ON `허용 중` → `settings/frontControls.allowBackgroundNext = true` · OFF `차단됨` → `false` (켜면 `/front` 왼쪽 아래에 작은 `🖼 다음 배경 ›` 버튼)
     - 두 토글 모두 **전자칠판에서만 로컬로** 동작하며 서버 `settings/player`·`settings/background` 는 바뀌지 않음. 안내 문구: “허용해도 전자칠판에서만 개별 조절되며 서버 설정은 바뀌지 않아요. 오른쪽 ‘실시간 연동’ 버튼으로 서버 상태에 맞출 수 있어요.” (둘 다 실시간 동기화 + 토스트 피드백, 서로 독립적으로 동작)
     - **🔄 모든 화면 실시간 강제 연동** — 같은 카드 안 큰 빨간 버튼으로, 누르면 `settings/sync` 에 `{ seq: 기존+1, updatedAt: ServerValue.TIMESTAMP, forceLocked: 현재값 }` 를 저장해 열려 있는 모든 `/front` 를 즉시 서버 상태로 되돌림. 카드에 `마지막 강제 연동: 날짜 (방금 전) · 신호 #n` 표시, 토스트 `모든 전자칠판에 강제 실시간 연동 신호를 보냈어요.`
     - **⚡ 저사양 모드 (4GB RAM · TV 최적화)** — 같은 카드 안 admin 전용 토글(ON `켜짐` 오른쪽·초록 / OFF `꺼짐` 왼쪽·회색) → `settings/frontControls.lowPowerMode = true/false` 저장 (`subadmin`·`tv` 에게는 숨김 · 규칙도 admin 전용). 켜면 `/front` 의 무거운 blur·그림자·애니메이션을 끄고 동시 이모지·쪽지 수를 줄여 4GB RAM 교실 PC·TV에서도 부드럽게 동작합니다
       - **세부 옵션 패널 `#lowPowerOptionsPanel`** (admin only · `lowPowerMode` ON 일 때만 펼침, OFF 면 접힘 · `settings/frontControls/lowPowerOptions` 저장) — 토글 3개(**배경 흐림 (blur)** · **그림자 (shadow)** · **애니메이션**, ON `켜짐`=효과 켜기 / OFF `꺼짐`=효과 끄기 → `disableBlur`/`disableShadows`/`disableAnimations` 에 반대로 매핑) · 슬라이더 3개(**최대 쪽지 수** 4~60개 기본 24 · **최대 동시 이모지** 0~48개 기본 6, 0 = 숨김 · **자동 스크롤 FPS** 10~60 기본 30) + 실시간 값 배지 + 슬라이더 옆 미니 **제한** 토글 3개(`#lpMaxNotesUnlimited` · `#lpMaxEmojisUnlimited` · `#lpScrollFpsUnlimited`, ON `제한 켜짐` 오른쪽·초록 / OFF `제한 없음` 왼쪽·회색 → `-1` 저장 · 슬라이더 비활성·마지막 숫자 값 기억·배지 `제한 없음` · 요약 칩 `쪽지/이모지/FPS 제한 없음`) · 프리셋 2개(**기본 저사양** 24/6/30 · **극저사양 (TV)** 12/0/15, 셋 다 효과 끔 · 제한 토글 모두 ON 복원) · 저장 토스트 + 실패 시 롤백
     - **🔒 강제 실시간 연동 고정** — 같은 패널 안 토글(ON `고정됨` 오른쪽·초록 / OFF `해제됨` 왼쪽·회색). 켜면 `settings/sync` 에 `{ forceLocked: true, seq: 기존+1, updatedAt: ServerValue.TIMESTAMP }` 를 저장해 모든 `/front` 를 즉시 서버 상태로 강제 고정(곡·재생·음량·모드·배경 로컬 변경 불가, 독·다음 배경·실시간 연동 버튼 숨김). 끄면 `{ forceLocked: false, updatedAt: ServerValue.TIMESTAMP }` 를 저장해 기존 `frontControls` 허용 설정대로 복귀. 안내 문구: “켜면 모든 전자칠판이 서버 상태에 강제로 고정되어 음악·볼륨·배경을 로컬에서 바꿀 수 없어요 (끄면 기존 허용 설정대로 돌아가요).”
  - **📝 메모 제한** — IP당 / 이름당 최대 메모 수 (0 = 무제한) → `settings/limits` 저장
  - **💬 학생 메모 관리** — 시즌 선택(기본: 현재 시즌) · 탭(전체 / 활성 / 삭제됨) · 검색(이름·IP·내용)
     - 각 메모: 이름 · 내용 · 시각 · IP · ipKey · 상태 배지(삭제됨/복구됨/편집됨/IP 차단됨)
     - **편집**(이름·내용) · **삭제(소프트 삭제)** / **복구** · **IP 차단** / **차단 해제**
  - **🚫 IP 차단 목록 · 접속 기록** — `ipBans` 전체(차단됨/해제됨 · 다시 차단/차단 해제) + `visitorLogs/{시즌}` 최근 50건(IP·경로·시각·빠른 차단 버튼)
- 로그아웃 버튼 · 학생 페이지 / 전자칠판 바로가기
- 모든 `css/*.css` · `js/*.js` 링크에 `?v=20261220k` 캐시 버스팅 적용 (`admin/`, `front/`, `/`)
- **역할별 권한 요약 (`database.rules.json` · Console 에서만 `roles/{uid}` 편집)**:

| 기능 | guest · user | tv (`tvLiveSync=false`) | tv (`tvLiveSync=true`) | subadmin | admin |
|---|---|---|---|---|---|
| `settings/player` 제어 (재생·곡·음량·모드) | ✕ (시간 검증된 `auto` 다음 곡만) | ✕ (시간 검증된 `auto` 다음 곡만) | ○ 단, `lastAdvanceBy:'tv'` · 같은 곡/±1/50↔0 만 · `mode`·`embed*` 변경 불가 · `frontControls.locked` 와 무관하게 허용 (dock 은 UI 에서 숨김, 곡 끝 `'tv'` 다음 곡은 계속 실시간) | ○ `lastAdvanceBy:'subadmin'` · 완전한 13필드 모양 · `updatedAt===now` | ○ |
| `settings/background` | ✕ | ✕ | ○ (`tvLiveSync===true` && `frontControls.allowBackgroundNext===true` 일 때만 · `forceLocked` 는 TV 에 미적용) | ○ | ○ |
| `settings/sync` 강제 연동 (`seq+1`) | ✕ | ✕ | ✕ | ○ (`forceLocked` 변경 불가) | ○ (`forceLocked` 포함) |
| `settings/frontControls` (`locked`·`allowBackgroundNext`·`tvLiveSync`·`lowPowerMode`·`lowPowerOptions`) | ✕ | ✕ | ✕ | ✕ | ○ |
| `settings/season`·`allowedEmojis`·`limits`·`notesScroll`·`qrCode` | ✕ | ✕ | ✕ | ✕ | ○ |
| 쪽지 작성(guest append) | ○ | ○ | ○ | ○ | ○ |
| 쪽지 삭제(소프트 삭제) | ✕ | ✕ | ✕ | ○ (본문·작성자 수정 불가 · `deletedAt===now` · `deletedBy===auth.uid`) | ○ (편집·복구 포함) |
| `ipBans` · `visitorLogs` · `playerErrorReports` 관리/읽기 | ✕ (`ipBans/{ipKey}` 단일 키 읽기만 기존 규칙대로 공개) | ✕ | ✕ | ✕ | ○ |
| `roles/{uid}` 읽기/쓰기 | 본인 것만 읽기 · 쓰기 ✕ | 본인 것만 읽기 · 쓰기 ✕ | 본인 것만 읽기 · 쓰기 ✕ | 본인 것만 읽기 · 쓰기 ✕ | 읽기 ○ · 쓰기 ✕ |

  - **`tv` 계정의 `/front`**: 로그인된 uid 가 `roles/{uid} === 'tv'` 면 `settings/frontControls/tvLiveSync` 를 구독한다. **켜져 있으면** 상단에 작은 `📺 TV 실시간 연동 중` 배지가 뜨고 재생/일시정지·이전/다음·음량·다음 배경·곡 끝(`ENDED`) 동작이 Firebase `settings/player`(`lastAdvanceBy:'tv'`) · `settings/background` 에 직접 쓰여 다른 전자칠판·학생 화면이 실시간으로 따라온다. 단, **`음악·볼륨 조작 허용`(`locked`)이 꺼져 있으면 TV 도 하단 플레이어 독이 숨겨지고 조작할 수 없지만**, 규칙은 TV 의 `'tv'` 쓰기를 계속 허용하므로 **곡이 끝나면 TV 가 실시간으로 다음 곡을 넘긴다**. **`다음 배경 넘기기 허용`(`allowBackgroundNext`)이 꺼져 있으면** TV 도 `다음 배경 ›` 을 넘길 수 없다(규칙도 거부). **`강제 실시간 연동 고정`(`forceLocked`)은 TV 계정에 적용되지 않는다**. **꺼져 있으면** 일반 로컬 전용 `/front` 처럼 아무 설정에도 쓰지 않는다
  - **상위 권한 상승 차단**: `roles/{uid}` 는 어느 클라이언트에서도 쓸 수 없고(`.write:false`), `subadmin`·`tv` 는 `roles`·`ipBans`·`settings/frontControls`·`settings/sync.forceLocked`·`settings/season`·`settings/allowedEmojis`·`settings/limits`·`settings/notesScroll`·`settings/qrCode`·`playerErrorReports` 에 접근할 수 없다 (규칙 시뮬레이션 347개 쓰기 + 53개 읽기 시도 모두 차단)

---

## 4. 데이터 모델과 보안 규칙 (`database.rules.json`)

```jsonc
{
  "roles/{uid}": "admin",                       // Console 에서만 쓰기 가능 (.write:false)
  "settings": {
    "season": "christmas",
    "allowedEmojis": ["❤️", "⭐", ...],          // 배열(내부적으로 0,1,2 키)
    "limits": { "maxNotesPerIp": 0, "maxNotesPerName": 0 },
    "player": { "trackIndex": 0, "isPlaying": false, "volume": 70,
                "command": "next", "commandSeq": 3, "updatedAt": 1766...,
                "mode": "list",                  // "list" | "embed"
                "embedVideoId": "q-ZFpbrokMg",     // 11자 YouTube 영상 ID
                "embedTitle": "...",              // 0~120자 (빈 문자열 가능)
                "embedLoop": true,                // 끝나면 반복
                "startedAt": 1766...,             // 현재 곡 시작(또는 재시작) 서버 시각 (ms)
                "trackDurationMs": 242000,         // 현재 곡 길이 (30000~900000ms)
                "lastAdvanceBy": "admin" },        // "admin" | "auto" | "subadmin" | "tv" (역할별 규칙 강제)
    "background": { "index": 0, "updatedAt": 1766... },
    "notesScroll": { "autoScroll": true, "speed": 28 },  // speed: 5~120 (px/s)
    "qrCode": { "enabled": true },                       // 전자칠판에 학생 페이지 QR 표시
    "frontControls": { "locked": false, "allowBackgroundNext": false, "tvLiveSync": false, "lowPowerMode": false,
                      "lowPowerOptions": { "disableBlur": true, "disableShadows": true, "disableAnimations": true, "maxNotes": 24, "maxEmojis": 6, "scrollFps": 30 } },  // 음악·볼륨 잠금 / 다음 배경 넘기기 허용 / TV 실시간 연동 허용 / 저사양 모드 + 세부 옵션 (admin 전용 · lowPowerOptions 는 선택)
    "sync": { "seq": 0, "updatedAt": 0, "forceLocked": false }  // 강제 실시간 연동 신호·고정 (admin 전용 · subadmin 은 seq+1 트리거만 가능)
  },
  "notes/{시즌}/{noteId}": {
    "name": "민수", "nameKey": "민수", "text": "메리 크리스마스!",
    "ip": "203.0.113.7", "ipKey": "ip_203_0_113_7",
    "createdAt": 1766..., "deleted": false,
    "deletedAt": 0, "deletedBy": "uid", "restoredAt": 0, "restoredBy": "uid",
    "editedAt": 0, "editedBy": "uid"
  },
  "emojis/{시즌}/{emojiId}": { "emoji": "🎄", "ip": "...", "ipKey": "ip_...",
                               "createdAt": 1766..., "deleted": false },
  "ipBans/{ipKey}": { "banned": true, "ip": "203.0.113.7", "bannedAt": 1766...,
                      "updatedAt": 1766..., "updatedBy": "uid" },
  "visitorLogs/{시즌}/{logId}": { "ip": "...", "ipKey": "ip_...", "path": "/",
                                  "createdAt": 1766..., "deleted": false },
  "playerErrorReports/{시즌}/{reportId}": { "trackIndex": 3, "videoId": "uA4STm4hx7Q", "errorCode": 150,
                                            "ipKey": "ip_...", "createdAt": 1766..., "deleted": false }
}
```

### 규칙 요약
| 경로 | 읽기 | 쓰기 / 검증 |
| --- | --- | --- |
| `roles` | 관리자 · 본인(`$uid`)만 | **항상 불가** (`".write": false`) — Console 전용 |
| `settings` | 누구나 | **`.write` = `auth != null && roles/{uid} === 'admin'`** (관리자만 — `season`, `allowedEmojis`, `limits`, `player`, `notesScroll`, `qrCode`, `frontControls`, `sync` 전부 포함). 비관리자는 어떤 형제 키도 쓸 수 없음. `frontControls` 는 `locked`·`allowBackgroundNext` boolean 만 + `$other: false` |
| `settings/player` | 누구나 | **관리자**는 `settings` 의 admin `.write` 로 전체 제어. **비관리자(guest·일반 로그인)는 서버 자동 다음 곡 하나만** — 자체 `.write` 가 아래를 **모두** 요구: `data.exists() && newData.exists()` · 양쪽 `mode === 'list'` · 양쪽 `isPlaying === true` · `data.startedAt > 0` · `data.trackDurationMs >= 30000` · **`now >= startedAt + trackDurationMs - 8000`** (8초 허용 오차는 규칙 고정) · `trackIndex` 는 **+1 또는 마지막(50 이상)에서만 0** (그 외 -1·+2·같은 인덱스·0→0·중간에서 0·소수·문자열 전부 거부) · `startedAt === now && updatedAt === now` · 새 `trackDurationMs` 30000~900000 · `lastAdvanceBy === 'auto'` · `volume`·`command`·`commandSeq`·`embedVideoId`·`embedTitle`·`embedLoop` 는 `data` 와 **정확히 동일** · `$other: false` (새 필드 주입 불가) · `startedAt > 0` · `trackDurationMs` 30000~900000 · `lastAdvanceBy` `'auto'|'admin'` 검증. 생성·삭제·`settings` 루트 경유·다른 `settings/*` 키는 전부 거부 |
| `settings/sync` | 누구나 | **관리자 전용** (`settings` 의 admin `.write` 상속, 자체 `.write` 없음): `hasChildren(['seq','updatedAt','forceLocked'])` · `seq` ≥ 0 정수 · `updatedAt === now` · `forceLocked` boolean · `$other:false` — 원샷 강제 연동(`seq+1, updatedAt, forceLocked`)·고정 토글(`forceLocked:true + seq+1`)·해제(`update({forceLocked:false, updatedAt})`) 모두 검증 통과, guest·비관리자는 전부 거부 |
| `settings/background` | 누구나 | **관리자 전용** (`settings` 의 admin `.write` 상속, 자체 `.write`/예외 없음): `index` 0~999 정수 · `updatedAt === now` · `{index, updatedAt}` 만 + `$other:false`. **비관리자(guest·일반 로그인)는 `allowBackgroundNext === true` 여도 쓸 수 없음** — 전자칠판은 로컬에서만 배경을 넘기고 서버엔 쓰지 않습니다 |
| `notes/{시즌}/{noteId}` | 누구나 | **추가(append)만 비관리자 허용** — `newData.exists()` + `hasChildren(['name','nameKey','text','ip','ipKey','createdAt','deleted'])` + `!data.exists()` + 차단 IP 아님. 수정/소프트 삭제/복구는 **관리자만** · **하드 삭제 불가**. 필드별 검증 + `$other:false`: `name` 1~30자(공백만 불가) · `nameKey` 1~30자 소문자만 · `text` 1~500자 · `ip` IPv4/IPv6/`unknown`(≤45자) · `ipKey` `^[A-Za-z0-9_:-]{1,64}$` · `createdAt === now`(생성 시 **ServerValue.TIMESTAMP** 필수, 수정 시 불변) · `deleted === false`(생성 시) · `deletedAt/deletedBy/editedAt/editedBy/restoredAt/restoredBy` 는 **관리자만**(`*By` 는 `auth.uid`) · 시즌 키 `^[a-z0-9_-]{1,32}$` |
| `emojis/{시즌}/{emojiId}` | 누구나 | 위와 동일한 **append-only** 구조 (생성만 비관리자, 차단 IP 불가, 하드 삭제 불가, `emoji` 1~16자, `createdAt === now`, `$other:false`) |
| `ipBans` | 관리자(목록) · 누구나 `$ipKey` 단건만(내 차단 확인용) | **관리자만** · `banned` boolean · `updatedBy === auth.uid` · **하드 삭제 불가** (해제는 `banned:false`) |
| `visitorLogs/{시즌}/{logId}` | **관리자만** | **추가만 비관리자 허용** (`newData.exists()` + `!data.exists()` + 전체 키 + 차단 IP 아님 + `deleted:false` + `createdAt === now`) · 수정은 관리자만 · **하드 삭제 불가** · `path` `^\/[A-Za-z0-9_\/-]*$`(≤32자) · `$other:false` |
| `playerErrorReports/{시즌}/{reportId}` | **관리자만** | **재생 불가 곡 오류 보고 — 추가만 비관리자 허용** (`newData.exists()` + `!data.exists()` + `hasChildren(['trackIndex','videoId','errorCode','ipKey','createdAt','deleted'])` + 차단 IP 아님 + `deleted:false` + `createdAt === now`) · `trackIndex` 정수 0~999 · `videoId` `^[A-Za-z0-9_-]{11}$` · `errorCode` `2|5|100|101|150` 만 · `ipKey` `^[A-Za-z0-9_:-]{1,64}$` · 수정·소프트삭제(`deleted:true` + `deletedAt/deletedBy`, 관리자만)·**하드 삭제 불가** · 본문 필드는 수정 시 불변 · `$other:false` |
| `notes`, `notes/{시즌}`, `emojis`, `emojis/{시즌}`, `visitorLogs`, `visitorLogs/{시즌}`, `playerErrorReports`, `playerErrorReports/{시즌}` | — | **모두 `.write: false`** — 목록 전체를 지우거나 통째로 바꿀 수 없음 |

- `notes/{시즌}` · `emojis/{시즌}` · `visitorLogs/{시즌}` · `playerErrorReports/{시즌}` 에 `.indexOn` (`createdAt`, `ipKey`, `nameKey`, `deleted`, + reports 는 `trackIndex`) 이 있어
  학생 페이지의 IP/이름 카운트 조회와 전자칠판의 최신 메모 쿼리가 빠르게 동작합니다.
- `roles` 가 규칙상 쓰기 불가이므로 **관리자 권한은 Firebase Console 데이터 탭에서만** 바꿀 수 있습니다.
- **`settings/*` 는 전부 관리자 전용**: `season`·`allowedEmojis`·`limits`·`background`·`notesScroll`·`qrCode`·`frontControls`·`sync` 는 guest·비관리자 쓰기 불가(자식 키에 별도 `.write` 예외 없음). **유일한 예외는 `settings/player` 의 좁은 서버 자동 다음 곡 규칙** 하나뿐입니다. 전자칠판 조작은 전부 로컬에서만 일어나며, 서버 설정은 관리자만 바꿉니다.
- **곡 목록이 51곡보다 줄어들면** `database.rules.json` 의 `settings/player` `.write` 안 마지막 인덱스 숫자 `50` 도 `(곡 수 - 1)` 로 함께 바꿔 주세요 (현재 `christmas/song/list.txt` 51곡 기준 · 자동 넘김 branch 와 tv branch 양쪽 모두).
- **시각 검증 — `createdAt` / `background.updatedAt` 은 `newData.val() === now`**: 클라이언트가 `Date.now()` 대신 `firebase.database.ServerValue.TIMESTAMP`(`HC.serverTimestamp()`)를 보내 서버가 채운 타임스탬프가 규칙의 `now` 와 정확히 일치합니다. 위조·오래된·미래 타임스탬프는 거부됩니다.
- **추가 전용(append-only) 구조**: 비관리자는 새 노트/이모지/로그를 **추가만** 할 수 있고, 덮어쓰기·편집·소프트 삭제·복구·하드 삭제·목록 삭제는 모두 거부됩니다. `$other: { ".validate": false }` 로 예상 밖 필드 주입(예: `deleted:true`, `editedBy`, `isAdmin`)도 막습니다.
- IP 는 브라우저가 공개 API 로 조회해 보내는 값이라 규칙이 실제 접속 IP 를 검증할 수는 없습니다(우회 가능).
  차단·제한·도배 방지는 1차로 규칙(길이·차단 여부·생성만·하드 삭제 금지)이 막고, 2차로 학생 화면이 안내와 함께 막는 구조입니다.

---

## 5. 음악 재생 방식 — YouTube 스트리밍 전용

GitHub 저장소 파일 용량 제한 때문에 **mp3 는 업로드하지 않고, 51곡 모두 YouTube 공식 오디오 영상으로 스트리밍**합니다.

### ⚠️ 교실에서 처음 한 번은 클릭이 필요합니다 (Chrome 자동재생 정책)
Chrome/Edge 는 사용자가 페이지와 상호작용하기 전에는 **소리가 있는 자동재생을 차단**합니다.
`/front` 를 열면 **“👆 화면을 누르면 음악이 시작됩니다”** 배지가 뜨고, **화면을 한 번 클릭(또는 아무 키)** 하면 그때부터는 곡이 끝나도 다음 곡이 알아서 이어서 재생됩니다. (처음 한 번만!)
그 이후에는 클릭·개입 없이 전체 반복 재생되며, 인터넷이 느리거나 CPU 가 낮아 잠깐 버퍼링·멈춤이 생겨도 같은 곡을 이어서 재생합니다(오탐 스킵 없음).

### 💡 재생이 중간에 끊기지 않게 하는 팁
- **YouTube 광고**: 무료 YouTube 영상은 중간에 광고가 끼어들어 음악이 잠깐 멈출 수 있습니다. 교실 PC 브라우저에 **uBlock Origin 같은 광고 차단 확장**을 설치하거나 **YouTube Premium** 계정으로 로그인해 두면 광고 없이 이어집니다. (앱은 광고를 막거나 스킵하지 않습니다)
- **화면 꺼짐/절전**: 교실 PC 의 절전 모드·화면 보호기를 끄고, `/front` 는 전체 화면(브라우저 F11)으로 띄워 두세요. (탭이 백그라운드로 내려가면 브라우저가 재생을 지연시킬 수 있음)
- **인터넷**: YouTube 스트리밍이므로 학교 와이파이 품질이 중요합니다. 느려지거나 잠깐 끊겨도 곡을 건너뛰지 않고 이어서 다시 불러오며, 다시 연결되면 끊긴 위치부터 자동으로 이어 재생합니다.
- **플레이어 오류 대비**: 임베드가 막힌 영상(오류 101/150 등)은 0.5초 안에 건너뛰고 다음 곡을 재생합니다. 2026-12-19 전수 oEmbed 확인은 **52/52 정상**이었고, 실제 재생에서 오류 150 이었던 구 27번 곡(Jamie Cullum — Turn On The Lights)은 2026-12-20 목록에서 제거해 현재 **51곡**입니다.

### 나중에 mp3 를 추가하고 싶다면 (선택)
1. `christmas/music/` 에 파일을 넣습니다. (예: `01-all-i-want-for-christmas-is-you.mp3`)
2. `christmas/song/list.txt` 의 해당 줄 마지막 칸에 파일명을 적습니다. (상대 경로 = `christmas/music/` 기준)
   ```
   01 | Mariah Carey - All I Want for Christmas Is You | 4:02 | fRyhqobl0sk | 01-all-i-want-for-christmas-is-you.mp3
   ```
3. 이제 전자칠판은 그 곡을 **로컬 `<audio>` 로 먼저 재생**하고, 파일이 없거나 오류가 나면 자동으로 YouTube 로 폴백합니다.
4. mp3 파일명에는 한글·공백도 쓸 수 있지만 URL 인코딩이 되므로 영문·숫자·하이픈을 권장합니다.
   (공백이 큰 mp3 는 GitHub 에 올리지 마세요 — 파일 하나가 100MB 를 넘으면 푸시가 거부됩니다)

## 5-1. 단일 YouTube 임베드 모드 (추가 모드)

플레이리스트 51곡 외에, **영상 하나를 골라 계속 재생**할 수 있는 모드를 관리자 콘솔에서 바로 전환할 수 있습니다.

1. `/admin` → **🎵 음악 제어** → `▶ 단일 YouTube 임베드` 클릭
2. 입력칸이 `https://www.youtube.com/watch?v=q-ZFpbrokMg` 로 채워져 있어요. 다른 영상으로 바꾸려면 YouTube 주소나 11자 ID를 붙여넣으면 됩니다. (`watch?v=`, `youtu.be/`, `/embed/`, `/shorts/`, `?v=` 모두 인식)
3. **표시할 제목**을 비워 두고 `임베드 적용 · 저장` 을 누르면 YouTube 제목(oEmbed, noembed 경유)을 자동으로 가져와 `embedTitle` 로 저장합니다. 직접 입력해도 됩니다.
4. **반복(loop)** 체크를 켜 두면 영상이 끝날 때마다 `loadVideoById` 로 처음부터 다시 재생합니다. (끄면 끝난 뒤 멈춤)

- 저장되는 값: `settings/player` 의 `mode: "embed"`, `embedVideoId`, `embedTitle`, `embedLoop`
- `/front` 는 이 영상 하나를 YouTube IFrame API 로 재생하며 `isPlaying`·`volume`·`restart`·`embedLoop` 를 따르고, 멈춤/오류 시 같은 영상을 최대 3회 다시 시도합니다. 배경·메모·이모지는 그대로 유지됩니다.
- `/` 학생 페이지의 “지금 흐르는 노래”에도 `embedTitle`(없으면 `YouTube Embed (<id>)`)이 표시됩니다.
- 관리자 콘솔에서 `🎵 플레이리스트` 로 되돌리면 언제든 51곡 `list.txt` 재생으로 복귀합니다. (임베드 설정값은 남아 있어요)
- 기본값: `mode: "list"`, `embedVideoId: "q-ZFpbrokMg"`, `embedTitle: ""`, `embedLoop: true`

---

## 6. 새 시즌 추가하기

1. `{시즌}/background/` 에 이미지를 넣고 `manifest.json` 작성 (예: `newyear/background/manifest.json`):
   ```json
   { "season": "newyear", "default": "0.png", "files": ["0.png", "1.png"] }
   ```
2. `{시즌}/song/list.txt` 를 같은 형식으로 작성 (곡이 없으면 빈 파일이어도 됩니다).
3. 루트 `seasons.json` 의 `seasons` 배열에 `{ "id": "newyear", "name": "새해", "emoji": "🎆" }` 를 추가.
4. 관리자 콘솔 → **시즌 설정** 에서 `newyear` 를 선택하고 저장.
   배경 · 곡 목록 · 메모/이모지 필터가 새 시즌으로 바뀝니다. (이전 시즌의 메모는 `notes/christmas` 에 그대로 남아 있고, 메모 관리 화면에서 시즌을 골라 다시 볼 수 있어요)

## 7. 백업·검증 이력

- 변경 전 백업: git 태그 **`backup-initial-20261219`** (커밋 `63335be`), **`backup-before-note-scroll-20261219`** (커밋 `e5ea75a` — 쪽지 스크롤·QR 추가 직전), **`backup-before-emoji-dock-20261219`** (커밋 `97ed5bf`), **`backup-before-admin-tabs-20261219`** (커밋 `01ca647` — admin 5탭·토글 통일·로컬 전용·전체화면 스크롤 직전), **`backup-before-force-sync-20261219`** (커밋 `f75227f` — 강제 실시간 연동·강제 고정 추가 직전).
- `node --check` 로 모든 JS 문법 검사 통과, `python3 -m json.tool` 로 `database.rules.json` · `manifest.json` · `seasons.json` 검증 통과.
- Playwright(Chromium headless) + **모의(mock) Firebase·YouTube** 로 `/`(390×844 · 1440×900), `/front`(1440×900), `/admin`(1440×900) 을 검증했습니다.
  (실제 `holiday-celebrate` Realtime Database 에는 테스트 데이터를 쓰지 않았습니다.)
- 전자칠판 연속 재생 안전장치도 모의 YouTube 플레이어로 검증: `ENDED` 자동 넘김, 영구 `onError 150/101/100` 0.5초 스킵+보고, `PAUSED` 자동 재개(최대 3회), 전곡 실패 시 루프 중단, 관리자 일시정지는 방해하지 않음 · 2026-12-20 라운드 6에서 워치독·일시 오류 동작을 네트워크/성능 무관 이어재생으로 개선(아래 참고)
- YouTube oEmbed 임베드 가능 여부 전수 확인: **52 / 52 정상 (200 OK)** (2026-12-19 당시 52개 트랙 기준 · 이후 구 27번 곡 제거로 현재 51곡)
- 단일 YouTube 임베드 모드도 모의 YouTube 플레이어·모의 oEmbed 로 검증: 관리자 모드 전환(기본 `q-ZFpbrokMg`), URL/ID 파싱, oEmbed 제목 자동 저장, 커스텀 제목, loop ON/OFF, 오류 재시도·워치독, 플레이리스트 ↔ 임베드 왕복 전환, 학생 페이지 제목 표시
- 미리보기 스크린샷: `downloads/hc-preview-student.png`(모바일), `downloads/hc-preview-student-desktop.png`, `downloads/hc-preview-front.png`, `downloads/hc-preview-admin.png` (전체), `downloads/hc-preview-admin-viewport.png`, `downloads/hc-preview-admin-embed.png` (단일 임베드 모드 패널), `downloads/hc-preview-front-scroll.png` (스크롤되는 쪽지 + QR 카드), `downloads/hc-preview-admin-scroll.png` (쪽지 자동 스크롤 + QR 코드 제어)
- 2026-12-19 추가 라운드 (`backup-before-emoji-dock-20261219` = `97ed5bf` 이후):
  - **학생 페이지 이모지 1줄 도크**: 10개 이모지 390×844에서 4·3·3 세 페이지(모든 버튼 `top` 동일 = 한 줄) · 좌우 `‹` `›` 화살표로 `scrollLeft` 한 페이지씩 이동 · 맨 끝에서 비활성 · **터치 스와이프**(CDP 실터치 드래그) 앞/뒤 이동 · 트랙패드 가로 스크롤 · 3개 이모지면 화살표·점 숨김 · `allowedEmojis` 실시간 변경 시 재분할·스크롤 보정 · 페이지 2의 이모지 클릭도 RTDB(모의)에 저장 + 500ms 쿨다운 · 하단 여백(134px)으로 최근 메모 가림 없음 · 스크린샷 `downloads/hc-preview-student-emoji-dock.png`
  - **전자칠판 넓은 쪽지 열 + 위·아래 페이드**: 1440×900 열 너비 310→**389px**(27vw) · 1280×720 346px · 1920×1080 410px · 중앙 곡명 텍스트와의 가로 간격 24px(1440)·18px(1280)·150px(1920) 로 **겹침 0** · 아티스트/플레이어 독/QR/상단 헤더와도 겹침 0 · 맨 위에선 위 페이드 OFF, 중간엔 위 36px+아래 44px 동시 페이드, 맨 아래에선 아래 페이드 OFF (자동 스크롤 반전 중에도 클래스 실시간 갱신) · 모바일 390×844 가로 넘침 0
  - **전자칠판 조작 권한**: `frontControls.locked` 토글로 하단 플레이어 UI 완전 숨김(투명·`visibility:hidden`·`pointer-events:none`·`inert`·버튼 비활성 + 강제 클릭/볼륨 입력 가드) · 잠긴 상태에서도 관리자 곡 변경·볼륨은 반영되어 음악은 계속 재생 · `frontControls.allowBackgroundNext` 토글 시에만 우상단 작은 `🖼 다음 배경 ›` 버튼 표시 → 클릭 시 `settings/background` 에 `{index:+1(또는 0), updatedAt:ServerValue}` 만 기록 · 열/곡명/QR/독/헤더와 겹침 0 (데스크톱·모바일) · 꺼져 있으면 숨김 + 강제 클릭 가드 · 관리자 카드 스크린샷 `downloads/hc-preview-admin-controls.png`
  - **규칙 대폭 강화 + 3역할 권한 매트릭스**: `guest` · `non-admin` · `admin` × 모든 기능을 시뮬레이션 (`notes`·`emojis`·`visitorLogs` append-only, `$other` 필드 주입 차단, 메타데이터 위조 차단, 하드 삭제/wipeless, `settings/background` 다음 배경 게이트(+1/0 만), `frontControls`·`roles`·`ipBans`·`settings` 형제 키) — `scratch/hc-test/check_rules.js` **546개 통과** · `scratch/hc-test/run_ui_tests.py` **396개 통과** (콘솔 오류 0)
- 2026-12-19 추가 라운드 2 (`backup-before-admin-tabs-20261219` = `01ca647` 이후):
  - **`/admin` 5탭 UI**: `🎵 음악·배경` · `🎛 전자칠판` · `⚙️ 설정` · `💌 쪽지`(활성 배지) · `🛡️ 보안·로그` · sticky 탭 바 · `location.hash` 기억(새로고침·딥링크·뒤로가기) · 키보드 ←/→/Home/End · 페이드인 · 모바일 가로 스크롤 + 페이지 넘침 0 · 탭마다 자기 카드만 표시
  - **토글 방향 통일**: `전자칠판 음악·볼륨 조작 허용`(ON `허용 중` → `locked=false`, OFF `차단됨` → `locked=true`) + `전자칠판에서 다음 배경 넘기기 허용`(ON `허용 중` → `allowBackgroundNext=true`) — 둘 다 오른쪽·초록 = 허용, 왼쪽·회색 = 차단, 요약 배지(`음악 허용 · 배경 차단`)
  - **전자칠판 로컬 전용 + `실시간 연동`**: `/front` 는 `settings/player`·`settings/background` 에 **0회 쓰기**(관리자 로그인 포함) · 로컬 조작으로 서버와 달라졌을 때만 음량 슬라이더 오른쪽에 `실시간 연동` 버튼 표시 · 클릭 시 서버 트랙/재생/음량/배경 즉시 복원 + 버튼 숨김 · 관련 없는 설정 변경에는 로컬 조절 유지
  - **다음 배경 버튼 왼쪽 아래로 이동** + `실시간 연동` 모바일 컴팩트(390×844 겹침 0)
  - **전체화면 자동 스크롤**: `fullscreenchange`·`webkitfullscreenchange`·`resize`·`ResizeObserver` 로 오버플로/페이드 재계산·누적기 clamp·rAF 재시작, `:fullscreen` 에서 `100dvh` 높이 고정 — 실제 `requestFullscreen()` + 1920×1080 전환 후에도 자동 스크롤 계속, `autoScroll:false` 면 즉시 정지
  - **규칙**: `settings/background` 비관리자 예외 제거 → `settings/*` 전부 관리자 전용. **DevTools 콘솔 우회 시도 26종**(guest/non-admin 전부 거부) 포함 `scratch/hc-test/check_rules.js` **597개 통과** · `scratch/hc-test/run_ui_tests.py` **478개 통과** (콘솔 오류 0)
  - **스크린샷**: `downloads/hc-preview-admin-tabs-music.png`, `downloads/hc-preview-admin-tabs-front.png`, `downloads/hc-preview-admin-tabs-mobile.png`, `downloads/hc-preview-front-bgbtn.png`, `downloads/hc-preview-front-sync-btn.png`
- 2026-12-19 추가 라운드 3 (`backup-before-force-sync-20261219` = `f75227f` 이후):
  - **🔄 모든 화면 실시간 강제 연동**: `settings/sync.seq` +1 신호 → `/front` 즉시 서버 상태로 스냅(트랙·재생/일시정지·음량·배경) + `실시간 연동` 버튼 숨김 + 토스트 `관리자가 서버 상태와 실시간 연동했어요.` · 새로 연 `/front` 는 기존 seq 를 기억만 해 불필요한 토스트 없음 · `frontControls.locked=true` 상태에서도 동작 · `/front` 는 `settings/sync` 에 **0회 쓰기**
  - **🔒 강제 실시간 연동 고정 토글**: ON(`고정됨`) → `forceLocked:true, seq+1, updatedAt` 저장 → `/front` 즉시 서버 상태로 강제 고정 · 하단 플레이어 독·음량·`다음 배경 ›`·`실시간 연동` 버튼 모두 숨김 + `inert`/비활성 + 강제 클릭·음량 입력·다음 배경 클릭 가드 · 관리자 곡·음량·일시정지·배경 변경 즉시 반영 · `frontControls.locked=false`/`allowBackgroundNext=true` 여도 강제 고정 우선 · OFF(`해제됨`) → `forceLocked:false, updatedAt` 저장 후 기존 `frontControls` 토글(`locked`·`allowBackgroundNext`)이 다시 그대로 적용되고 로컬 `다음 배경` 조절도 복귀 · 새로 연 `/front` 가 이미 `forceLocked:true` 면 바로 숨김(토스트 없음) · 모바일 390×844 가로 넘침 0
  - **규칙**: `settings/sync` (`seq` 정수 ≥0 · `updatedAt === now` · `forceLocked` boolean · `$other:false`, admin 전용 `.write` 상속) + guest/non-admin 전부 거부 — `scratch/hc-test/check_rules.js` **665개 통과** (DevTools 콘솔 우회 37종 포함) · `scratch/hc-test/run_ui_tests.py` **551개 통과** (콘솔 오류 0)
  - **스크린샷**: `downloads/hc-preview-admin-force-sync.png` (전자칠판 조작 권한 카드 안 강제 연동 버튼 + 강제 고정 토글)
- 2026-12-19 추가 라운드 4 (`backup-before-autoadvance-20261219` = `2cf7863` 이후):
  - **⏭ 서버 자동 다음 곡 + 시간 검증 규칙**: 실시간 연동 중인 `/front` 가 곡 끝(`ENDED`)에 `settings/player` 를 다음 곡으로 업데이트 → 서버 스냅샷이 모든 `/front`·학생 페이지를 동시에 넘김. 규칙이 `now >= startedAt + trackDurationMs - 8000` · 다음 곡(+1, 마지막 50→0 만 — 2026-12-20 구 27번 곡 제거로 51곡) · `startedAt/updatedAt === now` · 불변 형제 필드(volume·command·commandSeq·embedVideoId·embedTitle·embedLoop) · `lastAdvanceBy === 'auto'` · `$other:false` 를 검증. 권한 거절(다른 화면이 먼저 넘김·시간 부족·일시정지)은 **조용히 무시**하고 로컬로만 다음 곡(재생 안 멈춤, 오류 토스트/콘솔 오류 0). `forceLocked` 여도 동작, 로컬 조절 중인 화면은 서버에 쓰지 않음. 관리자는 곡 변경·처음부터·재생(resume)·모드 전환 때 `startedAt`·`trackDurationMs`·`updatedAt`·`lastAdvanceBy:'admin'` 기록 + `서버 자동 넘김용 길이: 4:02 (242000ms)` 안내
  - **쪽지 자동 스크롤 재설계(보통·전체화면 모두)**: 열별 소수 픽셀 `pos` 누적기(매 프레임 `scrollTop` 왕복 읽기 제거 → 125% DPR 정수 반올림에 걸리지 않음) · 끝 도달 시 정확히 `maxScroll`/`0` 고정 후 1.3초 멈춤 뒤 반전 · `.notes-col { scroll-behavior: auto }` 명시 · `visibilitychange`·`ResizeObserver`·`MutationObserver`·`fonts.ready` 때 루프 재시작 · 쪽지 열 바깥(중앙·음악 잠금 배지) 클릭은 자동 스크롤을 멈추지 않음 · `prefers-reduced-motion: reduce` 에서도 JS 루프 동작 · `:fullscreen`(html/body)에서 `100dvh` 높이 고정
  - **검증**: `scratch/hc-test/check_rules.js` **763개 통과** (자동 다음 곡 전용 100여 개: 정상·8초 경계·조기 스킵·잘못된 곡·위조 시각·형제 변조·`$other` 주입·더블 스킵 레이스·관리자 전체 제어 등 + DevTools 우회 표) · `scratch/hc-test/run_ui_tests.py` **631개 통과** (서버 자동 넘김 28 · 관리자 곡 시계 17 · 스크롤 하드닝 35 — 1440×900 보통, 실제 `requestFullscreen()` + 1920×1080, DPR 1.25, reduced-motion, 콘솔 오류 0)
  - **⚠️ Firebase Console 에 `database.rules.json` 을 다시 붙여넣고 게시해야** 서버 자동 다음 곡이 동작합니다. 게시 후 관리자 콘솔에서 ▶/⏸ 또는 곡 변경을 한 번 누르면 `startedAt`·`trackDurationMs` 가 기록됩니다 (그 전에는 자동 넘김이 규칙에서 거절되어 기존처럼 로컬로만 넘어갑니다).
- 쪽지 스크롤·자동 왕복·QR 코드 검증 (모의 Firebase, 새로고침 없이 실시간 반영):
  - 규칙 (`scratch/hc-test/check_rules.js`, 146개 통과): `settings/notesScroll.autoScroll` boolean · `speed` 5~120 (4·121·문자열 거부) · `settings/qrCode.enabled` boolean · 비관리자/익명 쓰기 거부
  - UI (`scratch/hc-test/run_ui_tests.py`, 244개 통과): 쪽지 16개로 좌우 열 실제 넘침 확인 · 마우스 휠·드래그 수동 스크롤 · 자동 아래 이동 · 아래 끝에서 위로 반전 → 위 끝에서 다시 아래로(왕복) · 드래그 중 정지 + 손 뗀 뒤 유예 후 재개 · 속도 20↔120 px/s 실시간 차이 · `autoScroll:false` 즉시 정지(수동은 계속 동작) · 관리자 토글/슬라이더 저장 + 토스트 · QR 카드 표시/숨김 실시간 · QR 이미지 **cv2 로 실제 디코딩해 학생 페이지 주소 일치** · 쪽지 열/플레이어/곡명과 겹침 없음 (데스크톱 1440×900 + 모바일 390×844) · 콘솔 오류 0 · 가로 넘침 0
  - 기본값 검증: `settings/notesScroll`·`settings/qrCode` 가 없는 DB 에서도 자동 스크롤 켜짐 · 28 px/s · QR 표시됨
- 2026-12-20 라운드 5 (`backup-before-remove-track27-20261220` = `83a7464` 이후 · `?v=20261220b`):
  - **구 27번 곡 제거**: `christmas/song/list.txt` 에서 `Jamie Cullum - Turn On The Lights`(`EpaS5Us6u6s`) 삭제 후 남은 **51곡을 01~51 로 재번호** (Mel And Kim 이 새 #27, Four Year Strong 이 #51) · 관리자 UI `list.txt · 51곡`·`n / 51`·드롭다운 51곡 · README·주석의 곡 수/wrap 안내 모두 51곡 기준으로 갱신
  - **규칙 wrap `51 → 50`**: `settings/player` `.write` 의 자동 넘김 branch(`< 50` 에서 +1 · `>= 50` 에서 0)와 tv branch(`lastAdvanceBy:'tv'` · 같은 곡/±1/0↔50 만, `trackIndex <= 50` 상한 추가) · 나머지 `83a7464` RBAC 규칙(admin·subadmin·tv·`playerErrorReports`·`settings/sync`·append-only)은 그대로 유지
  - **검증**: `scratch/hc-test/check_rules.js` **1615개 통과** (wrap 50→0 · 49→50 · 50→51 거부 · tv 50→51 거부 등 추가) · `scratch/hc-test/run_ui_tests.py` **750개 통과** (콘솔 오류 0 · 51곡 목록·50→0 자동 넘김 wrap 포함) · `node --check` 전체 JS · JSON 검증 통과
  - **⚠️ Firebase Console 에 `database.rules.json` 을 다시 붙여넣고 게시**해야 tv/subadmin 역할 규칙과 함께 `51 → 50` wrap 이 적용됩니다.
- 2026-12-20 라운드 6 (`backup-before-playback-resilience-20261220` = `61e8aab` 이후 · `?v=20261220d`):
  - **중간 오탐 스킵 제거 — 네트워크·성능 무관 이어재생**: `BUFFERING(3)`·재생 중 `PLAYING(1)` `currentTime` 멈춤에서 워치독이 `skipTrack()` 을 부르지 않음(부드러운 `playVideo()` 지수 백오프 재촉만, `BUFFERING` 은 25초 후부터) · 시작 전 `UNSTARTED`/`CUED` 는 20초 뒤 같은 영상 1회 재로드만 · `onError(5)` 는 같은 곡을 `Math.floor(lastPlayTime)` 부터 1.5s→3s→6s 로 최대 3회 재시도(3초 이상 전진 시 카운터 초기화)하고 재시도 소진 시에만 보고·스킵 · 영구 오류 `100/101/150` 은 기존처럼 즉시 서버/로컬 스킵+`playerErrorReports` 보고 · `document.hidden`·`offline` 중 워치독/스킵 정지, `online` 복귀 시 같은 곡을 저장 위치에서 자동 이어 재생
  - **성능 힌트**: `#ytHost`/iframe(220×124 → **200×200**, `opacity:0.001`·`pointer-events:none` 유지) · `loadVideoById({ videoId, startSeconds, suggestedQuality:'tiny' })` + `setPlaybackQuality('tiny')` best-effort 힌트(onReady·PLAYING)
  - **검증**: `scratch/hc-test/run_ui_tests.py` **873개 통과** (콘솔 오류 0 · 신규 39개: 중간 버퍼링 1.3초 무스킵·PLAYING 멈춤 재촉·오류 5 이어재생/카운터 초기화/3회 소진 후 스킵·영구 오류 150/100 스킵+보고·hidden/offline→online 이어재생·200×200 크기와 tiny 힌트) · `node --check js/front.js` 통과 · `database.rules.json` 변경 없음
- 2026-12-20 라운드 7 (`backup-before-lowpower-20261220` = `ad81f1a` 이후 · `?v=20261220e`):
  - **저사양 모드(4GB RAM 최적화) 추가**: `settings/frontControls.lowPowerMode` boolean(선택 · 없으면 `false`, admin 전용 쓰기 · `$other:false` 유지) · admin `🎛 전자칠판 조작 권한` 카드에 `저사양 모드 (4GB RAM · TV 최적화)` 토글(`켜짐`/`꺼짐`, `subadmin`·`tv` 숨김) · `/front` `body.low-power` 로 blur 7겹·그림자·blur(6px)·이모지 drop-shadow·`npEq`/`badgePulse`/`bubblePop`/`bubbleOut`·배경 크로스페이드 정지 + 쪽지 24개·이모지 6개 상한 + 자동 스크롤 33ms 프레임 스킵(같은 `pos` 누적기·1.3초 멈춤 유지) · 기본 모드(`false`/키 없음)는 시각·동작 100% 동일
  - **검증**: `scratch/hc-test/check_rules.js` **1945개 통과** (저사양 모드 규칙 35개 추가: admin true/false 허용 · 레거시 `frontControls` 호환 · boolean 외 거부 · `subadmin`/`tv`/`user`/`guest` 거부 · static AST 오류 0 · escalation 0) · `scratch/hc-test/run_ui_tests.py` **919개 통과** (신규 46개: admin 토글 ON/OFF DB 쓰기 · `subadmin` 숨김 · `/front` blur none·웜톤 배경·animation none·이모지 6/쪽지 24 상한·저사양 자동 스크롤 왕복·실시간 on/off·기본 모드 회귀 0 · 콘솔 오류 0) · 리뷰 스크린샷 `downloads/hc-preview-admin-lowpower-toggle.png` · `downloads/hc-preview-front-lowpower.png` · `node --check` 전체 JS · JSON 검증 통과
  - **⚠️ Firebase Console 에 `database.rules.json` 을 다시 붙여넣고 게시**해야 `lowPowerMode` 저장이 허용됩니다(게시 전에는 admin 토글이 규칙에서 거절되며 UI 는 rollback).
- 2026-12-20 라운드 8 (`backup-before-lowpower-detail-20261220` = `9cee9a6` 이후 · `?v=20261220f`):
  - **저사양 모드 세부 옵션 추가**: `settings/frontControls.lowPowerOptions` (선택 object · admin 전용 쓰기 · `$other:false` 유지 · 없으면 기본값 호환) — `disableBlur`/`disableShadows`/`disableAnimations` boolean(기본 `true`=끔) · `maxNotes` 정수 4~60(기본 24) · `maxEmojis` 정수 0~48(기본 6, 0=숨김) · `scrollFps` 정수 10~60(기본 30) · 모든 값 strict `isNumber() && >= && <= && % 1 === 0` · `!x.val()`/`numChildren()` 0
  - `js/common.js`: `HC.DEFAULT_LOW_POWER_OPTIONS` · `HC.LOW_POWER_PRESET_ULTRA` · `HC.LOW_POWER_LIMITS` · `HC.normalizeLowPowerOptions()` (숫자 clamp·반올림, 빠진 값 기본값) → `normalizeSettings().frontControls.lowPowerOptions`
  - admin `🎛 전자칠판 조작 권한` 카드의 `저사양 모드` 바로 아래 `#lowPowerOptionsPanel`(admin only · `lowPowerMode` ON 일 때만 펼침) — 토글 3(`배경 흐림 (blur)`/`그림자 (shadow)`/`애니메이션`, ON `켜짐`=효과 켜짐) · 슬라이더 3(`최대 쪽지 수`/`최대 동시 이모지`/`자동 스크롤 FPS`, 실시간 배지 · 220ms 디바운스 + `change` 즉시 저장) · 프리셋 2(`기본 저사양` 24/6/30 · `극저사양 (TV)` 12/0/15) · 토스트 + 실패 시 롤백
  - `css/front.css`: `body.low-power` 는 표시용으로만 두고 시각 규칙을 `body.lp-no-blur`(blur 7겹 + 스크림 blur(6px) + 웜톤 단색 배경) · `body.lp-no-shadow`(box-shadow·text-shadow·drop-shadow) · `body.lp-no-anim`(npEq·badgePulse·bubblePop/Out/settle-in·배경 크로스페이드·호버 모션) 세 클래스로 분리(벤더 프리픽스 슬라이더 선택자는 규칙 분리) → 단일 항목만 켜고 꺼도 정확히 반영 · 기본 모드(`false`)는 100% 그대로
  - `js/front.js`: `lowPowerMode` true 일 때 `lowPowerOptions` 로 `lp-no-*` 클래스·`maxNotes`·`maxEmojis`(0=숨김)·`scrollFps`(`1000/scrollFps` ms 프레임 간격) 즉시 반영, `false` 면 클래스 제거 + 기본 상한(60·48)·60fps 복원
  - **검증**: `scratch/hc-test/check_rules.js` **2052개 통과** (lowPowerOptions 107개 추가: 구조 · admin 작성/범위 경계 maxNotes 3/4/60/61 · maxEmojis -1/0/48/49 · scrollFps 9/10/60/61 · 정수/타입 거부 · `$other` · 레거시 호환 · subadmin/tv/user/guest 거부 · static AST 오류 0 · escalation 0) · `scratch/hc-test/run_ui_tests.py` **974개 통과** (신규 55개: 개별 blur/shadow/anim 독립 반영 · maxNotes 24→8→30 · maxEmojis 6→0→12 · scrollFps 10/30/60 cadence · 프리셋 2개 · 롤백 · `subadmin` 패널 숨김 · `lowPowerMode:false` 기본 모습·기본 상한 회귀 0 · 콘솔 오류 0) · 리뷰 스크린샷 `downloads/hc-preview-admin-lowpower-detail.png` · `downloads/hc-preview-front-lowpower-detail.png` · `node --check` 전체 JS · JSON 검증 통과
  - **⚠️ Firebase Console 에 `database.rules.json` 을 다시 붙여넣고 게시**해야 `lowPowerOptions` 저장이 허용됩니다(게시 전에는 세부 옵션 저장이 규칙에서 거절되며 UI 는 rollback).
- 2026-12-20 라운드 9 (`backup-before-lowpower-unlimited-20261220` = `54c5a97` 이후 · `?v=20261220g`):
  - **저사양 세부 옵션 `제한 없음` 토글 추가**: `maxNotes`/`maxEmojis`/`scrollFps` 모두 **`-1` = 제한 없음** 센티널 허용 (규칙: `isNumber() && (val === -1 || 기존 범위 && % 1 === 0)`, `0` 은 이모지 숨김으로 유지) · admin 패널 슬라이더 옆 미니 **제한** ON/OFF 토글(ON `제한 켜짐` 오른쪽·초록 / OFF `제한 없음` 왼쪽·회색) → OFF 면 `-1` 저장 · 슬라이더 비활성+마지막 숫자 값 기억·재켜면 복원 · 배지 `제한 없음` · 요약 칩 `쪽지 제한 없음`/`이모지 제한 없음`/`FPS 제한 없음` · 프리셋 2개는 제한 3종 모두 ON 으로 복원
  - `js/common.js`: `HC.LOW_POWER_UNLIMITED = -1` · `HC.normalizeLowPowerOptions()` 가 `-1` 을 최소값으로 clamp 하지 않고 보존 · `/front`: `maxNotes -1` = 저사양·기본 60 상한 모두 넘겨 활성 쪽지 전부 표시 · `maxEmojis -1` = 저사양 상한 없이 기본 48 상한(숨김 안 함, `0` 은 숨김 유지) · `scrollFps -1` = 프레임 스로틀 없음(매 `requestAnimationFrame`, 기본과 동일) · `lowPowerMode false` 는 기존과 100% 동일
  - **검증**: `scratch/hc-test/check_rules.js` **2099개 통과** (신규 47개: admin `-1` 허용 3필드 · `-2`/`1`/`2`/`3`/`61`/`49`/float 거부 · subadmin/tv/user/guest 거부 · static AST 오류 0 · escalation 0) · `scratch/hc-test/run_ui_tests.py` **1013개 통과** (신규 39개: 제한 토글 ON/OFF 저장·복원·요약·프리셋·롤백/모바일 · `/front` `-1` 동작 3종 · `maxEmojis 0` 숨김 유지 · `lowPowerMode false` 기본 회귀 0 · 콘솔 오류 0) · 리뷰 스크린샷 `downloads/hc-preview-admin-lowpower-unlimited.png` · `node --check` 전체 JS · JSON 검증 통과
  - **⚠️ Firebase Console 에 `database.rules.json` 을 다시 붙여넣고 게시**해야 `-1` 제한 없음 저장이 허용됩니다(게시 전에는 `제한 없음` 토글이 규칙에서 거절되며 UI 는 rollback).
- 2026-12-20 라운드 10 (`backup-before-copyright-20261220` = `4abbba0` 이후 · `?v=20261220h`):
  - **전체 페이지 저작권 푸터 추가**: `/` · `/front/` · `/admin/` 하단에 초소형·저채도 한 줄 `© 2026 Jeong Jae Yun. All rights reserved.` (`footer.site-copyright` · 9.5–10.5px · opacity 0.5 · `white-space: nowrap`)
  - `/`: 본문 흐름 맨 아래(body flex column + `margin-top:auto`)에 두고 기존 `padding-bottom:134px` 로 고정 이모지 독 위에 안착(스크롤 끝 기준 독과 여유 14.6–26.8px) · `/front/`: 하단 중앙 `position:fixed; bottom:2px` · `pointer-events:none` · z-index 5, `lp-no-shadow` 활성 시 `text-shadow:none`, 모바일(≤960px) 독 `bottom:12→18px` · QR 카드·`다음 배경 ›` `bottom:88→92px` 로 겹침 0 유지 · `/admin/`: 로그인 화면 링크 아래 + 콘솔 `.admin-shell` 맨 아래(`margin:28px auto 18px`)
  - **검증**: `scratch/hc-test/run_ui_tests.py` **1103개 통과** (신규 `test_copyright_footer` 90개: 3페이지 정확 문구·초소형 스타일 · `/` 이모지 3/10개 × 4뷰포트 독 겹침 0 · `/front/` 1440×900·1280×720·1920×1080·390×844 에서 플레이어 독·`다음 배경 ›`·QR 카드 bounding-box 겹침 0 · `lp-no-shadow` · `/admin/` 로그인·콘솔 · 콘솔 오류 0) · 전체 회귀 1013개 유지 · `database.rules.json` 변경 없음
- 2026-12-20 라운드 11 (`backup-before-tv-respect-locks-20261220` = `30ae59e` 이후 · `?v=20261220k`):
  - **TV 계정도 전자칠판 잠금/허용을 따름**: `settings/background/.write` 의 tv 분기에 `root.child('settings').child('frontControls').child('allowBackgroundNext').val() === true` 추가 → `allowBackgroundNext` 가 없거나 `false` 면 TV 도 배경 넘기기 거부(타입 안전, `!x.val()`/`numChildren()` 0) · `settings/player/.write` 의 tv 분기는 `locked` 와 무관하게 `'tv'` 쓰기를 계속 **허용** (admin 이 `음악·볼륨 조작 허용` 을 켜 둔 기능은 TV 도 그대로 동작) · 두 분기 모두 `forceLocked` 는 참조하지 않음(TV 는 강제 실시간 연동 고정에서 제외)
  - `js/front.js`: `applyFrontControlsLock` — `locked === true` 면 TV 도 플레이어 독을 숨기고 `inert` + 버튼/슬라이더 비활성 (`const hide = on || (!isTvActive() && state.forceLocked)`) · `control()`·`volSlider` 입력도 `locked` 면 무시 · `backgroundNextAllowed()` 는 TV 도 `allowBackgroundNext === true` 일 때만 허용(`forceLocked` 는 TV 에 미적용) · 곡 끝(`ENDED`)은 TV 가 locked 여도 `writePlayerAsTv` (`lastAdvanceBy:'tv'`) 로 서버를 이끌고, 비-TV 역할은 기존 시간 검증 `'auto'` 다음 곡을 유지 · `admin/index.html` 의 `TV 계정 실시간 연동 허용` 도움말 갱신 · `?v=20261220k`
  - **검증**: `scratch/hc-test/check_rules.js` **2524개 통과** (신규 TV 잠금 매트릭스: `locked` true/false/missing × `allowBackgroundNext` true/false/missing/문자열/숫자 × `forceLocked` true/false × tvLiveSync on/off · tv `'tv'` 쓰기 허용/모양 공격 거부 · 시간 검증 `'auto'` 분기 유지 · escalation 347쓰기+53읽기 0 허용 · static AST 오류 0 · `!x.val()` 0 · `numChildren` 0) · `scratch/hc-test/run_ui_tests.py` **1361개 통과** (그룹 1–6 · 콘솔 오류 0 · 신규 `test_tv_front` 44개: locked 시 dock 숨김+조작 0+강제 클릭 0쓰기·곡 끝 `'tv'` 쓰기 유지·`allowBackgroundNext` false 숨김/0쓰기·true+forceLocked 허용·unlock 회복)
  - **⚠️ Firebase Console 에 `database.rules.json` 을 다시 붙여넣고 게시**해야 TV 다음 배경 허용 규칙이 적용됩니다.

---

## 8. 규칙 게시 전 체크리스트

- [ ] Authentication → Sign-in method → 이메일/비밀번호 **사용 설정**
- [ ] 관리자 계정 생성 → UID 확인 → Realtime Database 데이터 탭에 `roles/{UID} = "admin"` 추가 (서브 관리자 `"subadmin"`, TV 계정 `"tv"` 는 해당 계정 UID 아래에)
- [ ] Realtime Database 규칙에 `database.rules.json` 붙여넣고 **게시**
- [ ] GitHub Pages 켜기 (`main` / root) + Custom domain `hc.jjy0205.site` + DNS CNAME
- [ ] https://hc.jjy0205.site/admin/ 로그인 → 음악/배경/시즌/이모지/제한/메모/차단 동작 확인
