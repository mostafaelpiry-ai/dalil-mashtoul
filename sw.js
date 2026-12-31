/* دليل مشتول — النسخة القديمة اتقفلت.
   الـ service worker ده بيمسح الكاش اللي على الجهاز، بيشيل نفسه،
   وبيحوّل أي صفحة مفتوحة على الموقع الجديد. */
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
    const clients = await self.clients.matchAll({ type: "window" });
    for (const client of clients) {
      try { client.navigate("https://dalilmashtoul.pages.dev/"); } catch (error) {}
    }
    await self.registration.unregister();
  })());
});
self.addEventListener('fetch', () => {});
