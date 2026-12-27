// Service worker: oyunu cihaza kaydeder, internet yokken oradan açar.
//
// Dosyalar hep takım halinde kullanılır; yoksa yavaş internette yeni game.js
// ile eski index.html yan yana gelip oyunu bozabilir. Oyun her açıldığında:
//   1. Bütün dosyalar YENI deposuna indirilir.
//   2. Hepsi zamanında ve hatasız geldiyse DEPO'ya geçer, yeni sürüm açılır.
//   3. Gelmediyse DEPO'daki eski sürümün tamamı açılır. İndirme arkada biterse
//      yeni sürüm bir sonraki açılışta kullanılır.
// Oyunu güncelleyince burada bir şey değiştirmek gerekmez. Yeni dosya eklersen
// DOSYALAR'a yaz.
const DEPO = "iz-oyunu";
const YENI = "iz-oyunu-yeni";
const TAMAM = "indirme-tamam"; // YENI'ye en son yazılır: takım eksiksiz demek
const EN_COK_BEKLEME = 3000; // internet yavaşsa kayıtlı sürümü aç (milisaniye)
const DOSYALAR = [
  "./",
  "seviyeler.js",
  "uretici.js",
  "hedefler.js",
  "cozucu.js",
  "tahta.js",
  "yardim.js",
  "giris.js",
  "game.js",
  "manifest.webmanifest",
  "simge.svg",
  "simge-180.png",
  "simge-192.png",
  "simge-512.png",
];
const tamAdres = (ad) => new URL(ad, self.location).href;
const ANA_SAYFA = [tamAdres("./"), tamAdres("index.html")];
const ADRESLER = DOSYALAR.map(tamAdres);

let surenIndirme = null; // iptal edebilmek için

// Tek bir dosya bile gelmezse hata verir, TAMAM yazılmaz
async function indir() {
  // Takılıp kalmış eski indirme, aynı dosyaları isteyen yenisini de bekletir
  if (surenIndirme) surenIndirme.abort();
  surenIndirme = new AbortController();
  const { signal } = surenIndirme;
  await caches.delete(YENI);
  const depo = await caches.open(YENI);
  await Promise.all(
    ADRESLER.map(async (adres) => {
      const cevap = await fetch(adres, { cache: "no-cache", signal }); // no-cache: değişmiş mi diye hep sor
      if (!cevap.ok) throw new Error(adres + ": " + cevap.status);
      await depo.put(adres, cevap);
    })
  );
  await depo.put(TAMAM, new Response());
}

// Eksiksiz inmiş yeni takım varsa onu DEPO'ya geçirir
async function yeniyeGec() {
  const yeni = await caches.open(YENI);
  if (!(await yeni.match(TAMAM))) return;
  const depo = await caches.open(DEPO);
  for (const adres of ADRESLER) await depo.put(adres, await yeni.match(adres));
  await caches.delete(YENI); // en sonda: yarıda kesilirse sonraki açılışta tekrarlanır
}

async function kayittan(adres) {
  const depo = await caches.open(DEPO);
  return depo.match(adres, { ignoreSearch: true, ignoreVary: true });
}

async function sayfayiAc(olay) {
  await yeniyeGec(); // geçen sefer geç kalan indirme
  const indirme = indir().then(
    () => true,
    () => false // internet yok, sunucu hata verdi ya da yer kalmadı
  );
  olay.waitUntil(indirme); // süre dolsa da arkada bitsin
  const sureDoldu = new Promise((bitti) => setTimeout(bitti, EN_COK_BEKLEME, false));
  if (await Promise.race([indirme, sureDoldu])) await yeniyeGec();
  return kayittan(ANA_SAYFA[0]);
}

self.addEventListener("install", (olay) => {
  self.skipWaiting();
  olay.waitUntil(indir());
});

self.addEventListener("activate", (olay) => olay.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (olay) => {
  const { request } = olay;
  if (request.method !== "GET") return;
  const adres = request.url.split(/[?#]/)[0];

  let cevap;
  if (request.mode === "navigate" && ANA_SAYFA.includes(adres)) cevap = sayfayiAc(olay);
  else if (ADRESLER.includes(adres)) cevap = kayittan(adres);
  else return; // oyunun dosyası değil, karışma

  // Kayıtta yoksa ya da depo bozuksa doğrudan internetten
  olay.respondWith(cevap.catch(() => null).then((kayit) => kayit || fetch(request)));
});
