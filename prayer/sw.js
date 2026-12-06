/* PURE PRAYER 서비스 워커 — 홈 화면에 설치한 뒤 인터넷이 끊겨도 앱이 열리게 한다.
   화면(html)은 인터넷을 먼저 보고(새 버전을 받기 위해) 안 되면 저장본을 쓴다.
   그림·코드 파일은 저장본을 먼저 쓴다 (파일 이름에 내용 해시가 들어 있어 바뀌면 이름도 바뀐다).
   고친 뒤에는 VERSION 을 올린다. */
const VERSION = 'pp-2026-12-07-1';
const SHELL = ['./', './app/', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // 앱 안 주소(app/note 등)는 GitHub Pages 에 파일이 없어 404 가 난다 → 앱 첫 화면(app/)을 대신 준다. 라우터가 주소를 읽어 맞는 화면을 그린다
    const inApp = new URL(req.url).pathname.startsWith(new URL('./app/', self.registration.scope).pathname);
    const shell = () => caches.match('./app/').then((r) => r || fetch('./app/'));
    e.respondWith(
      fetch(req).then((res) => {
        if (res.status === 404 && inApp) return shell();
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req).then((r) => r || shell()))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }))
  );
});
