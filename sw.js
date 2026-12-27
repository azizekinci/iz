// Service worker: oyunu telefona kaydeder, internet yokken oradan açar.
// İnternet varsa hep yeni sürümü getirir; yani oyunu güncelleyince burada
// bir şey değiştirmek gerekmez. Yeni dosya eklersen DOSYALAR'a yaz.
const DEPO = "iz-oyunu";
const EN_COK_BEKLEME = 3000; // internet yavaşsa kayıtlı sürümü aç (milisaniye)
const DOSYALAR = [
  "./",
  "seviyeler.js",
  "uretici.js",
  "hedefler.js",
  "cozucu.js",
  "yardim.js",
  "giris.js",
  "game.js",
  "manifest.webmanifest",
  "simge.svg",
  "simge-180.png",
  "simge-192.png",
  "simge-512.png",
];

self.addEventListener("install", (olay) => {
  self.skipWaiting();
  olay.waitUntil(
    caches
      .open(DEPO)
      .then((depo) => depo.addAll(DOSYALAR.map((ad) => new Request(ad, { cache: "reload" }))))
  );
});

self.addEventListener("activate", (olay) => olay.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (olay) => {
  const { request } = olay;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;

  const internetten = fetch(request.url, { cache: "no-cache" }).then(async (cevap) => {
    if (cevap.ok) await (await caches.open(DEPO)).put(request.url, cevap.clone());
    return cevap;
  });
  olay.waitUntil(internetten.catch(() => {}));

  const kayittan = async () =>
    (await caches.open(DEPO)).match(request.url, { ignoreSearch: true });
  const bekle = new Promise((bitti) => setTimeout(bitti, EN_COK_BEKLEME));
  olay.respondWith(
    Promise.race([internetten, bekle.then(kayittan)])
      .catch(kayittan)
      .then((cevap) => cevap || internetten)
  );
});
