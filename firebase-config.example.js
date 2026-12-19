/* ==========================================================================
   Holiday-Celebrate — Firebase 설정 (예시 파일)
   --------------------------------------------------------------------------
   이 파일을 firebase-config.js 처럼 채워서 사용하세요. 실제 키는 공개되어도
   되는 웹 앱 키이며, 보안은 database.rules.json 규칙으로 지켜집니다.

   1) Firebase 콘솔 → 프로젝트 만들기
   2) Authentication → Sign-in method → 이메일/비밀번호 사용 설정
   3) Realtime Database → 데이터베이스 만들기 (위치: asia-southeast1 권장)
   4) 프로젝트 설정 → 내 앱(웹) 추가 → 구성 값 복사
   5) Realtime Database → 규칙 → database.rules.json 내용을 붙여넣고 게시
   6) 첫 관리자: Realtime Database 데이터 탭에서
        roles/{내 UID} = "admin"  을 직접 추가 (콘솔은 규칙을 우회합니다)
   ========================================================================== */

window.FIREBASE_CONFIG = {
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  databaseURL: 'https://YOUR_PROJECT_ID-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT_ID.firebasestorage.app',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID',
  measurementId: 'G-YOUR_MEASUREMENT_ID',
};

window.HC_IP_ENDPOINTS = [
  'https://api.ipify.org?format=json',
  'https://api64.ipify.org?format=json',
];
