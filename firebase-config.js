/* ==========================================================================
   Holiday-Celebrate — Firebase 설정
   --------------------------------------------------------------------------
   Firebase 콘솔의 웹 앱 구성 값입니다. (holiday-celebrate)
   이 앱은 Firebase compat SDK(전역 firebase)를 사용하므로,
   콘솔에서 복사한 ESM 코드 대신 아래처럼 window.FIREBASE_CONFIG 로 전달합니다.

   ※ 웹 앱 키는 공개되어도 되는 식별자이며, 실제 보안은
      Realtime Database → 규칙에 게시한 database.rules.json 이 담당합니다.
   ========================================================================== */

window.FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDKYbRwwBq1C9ZSJNCoE4GYbVjtgtNeGPw',
  authDomain: 'holiday-celebrate.firebaseapp.com',
  databaseURL: 'https://holiday-celebrate-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'holiday-celebrate',
  storageBucket: 'holiday-celebrate.firebasestorage.app',
  messagingSenderId: '864900542332',
  appId: '1:864900542332:web:0cbf63c38cd79cd0d87ef9',
  measurementId: 'G-4LPF0Y1EH7',
};

/* IP 조회 서비스 주소 — 순서대로 시도하고 모두 실패하면 'unknown' 을 사용합니다. */
window.HC_IP_ENDPOINTS = [
  'https://api.ipify.org?format=json',
  'https://api64.ipify.org?format=json',
];
