// Giriş ekranı: oyunun adı, kalınan level ve Oyna butonu. Oyunun üstünü örter;
// açıkken tuşlar ve parmak topu oynatmaz (game.js girisAcikMi'ye bakar).

const LOGO_KARESI = 52; // piksel
const LOGO_HARITASI = [
  [1, 1, 1, 1, 1],
  [1, 0, 0, 0, 1],
  [1, 0, 1, 0, 1],
  [1, 0, 0, 0, 1],
  [1, 1, 1, 1, 1],
];
const LOGO_HIZI = 9; // saniyede kare
const LOGO_ARASI = 140; // iki kayma arası (milisaniye)
const LOGO_BEKLEME = 350; // ilk kaymadan önce

const giris = document.getElementById("giris");
const logo = document.getElementById("logo");
const silOnayi = document.getElementById("silOnayi");
const tahta = document.getElementById("tahta");
let logoBakisi;
let logoResimleri; // tahtanın hazır çizimleri (tahta.js)
let logoId = null;
let girisGecisi = false; // oyunla giriş ekranı arasında geçiliyor

// Geçiş sürerken de true: bu sırada tuş, parmak ve butonlar yok sayılır
function girisAcikMi() {
  return !giris.hidden || girisGecisi;
}

// Arkadaki ikonlara Tab ile ulaşılmasın
function arkayiKilitle(kilitli) {
  document.querySelector("header").inert = kilitli;
  document.getElementById("alan").inert = kilitli;
}

// Giriş ekranını hazırlayıp hemen gösterir; game.js açılışta çağırır
function girisiAc() {
  giris.hidden = false;
  document.getElementById("bastanBasla").hidden = seviyeNo === 1;
  document.getElementById("girisSeviyesi").textContent = "Seviye " + seviyeNo;
  document.getElementById("oyna").textContent = seviyeNo > 1 ? "Devam et" : "Oyna";
  arkayiKilitle(true);
  oynayaOdaklan();
  logoyuHazirla();
  const basi = performance.now();
  const kare = (zaman) => {
    logoId = logoyuCiz(Math.max(0, zaman - basi)) ? requestAnimationFrame(kare) : null;
  };
  kare(basi); // ilk kare hemen: logo boş görünmesin
}

function oynayaOdaklan() {
  document.getElementById("oyna").focus({ preventScroll: true, focusVisible: false });
}

// Geri tuşu: tahta söner, oyun durdurulur, giriş ekranı belirir
async function oyundanGiriseGec(oyunuDurdur) {
  girisGecisi = true;
  arkayiKilitle(true);
  // Level geçişi sürüyorsa tahta yarı saydam olabilir, oradan devam et
  const { opacity, transform } = getComputedStyle(tahta);
  gecisiBitir();
  const sonme = tahta.animate([{ opacity, transform }, { opacity: 0, transform }], {
    duration: GERI_TAHTA_SONME_SURESI,
    easing: "ease-in-out",
    fill: "forwards", // giriş ekranı örtene kadar görünmez kalsın
  });
  await sonme.finished;
  oyunuDurdur();
  giris.inert = true;
  girisiAc();
  await giris.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: GIRIS_BELIRME_SURESI,
    easing: "ease-in-out",
  }).finished;
  sonme.cancel();
  giris.inert = false;
  girisGecisi = false;
  oynayaOdaklan();
}

// Oyna / Devam et: giriş ekranı sönerken altında tahta belirir
async function girisiKapat() {
  if (giris.hidden || girisGecisi) return;
  girisGecisi = true;
  document.activeElement.blur();
  giris.inert = true;
  const sonme = giris.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: GIRIS_SONME_SURESI,
    easing: "ease-in-out",
    fill: "forwards",
  });
  await Promise.all([sonme.finished, tahtayiBelirt().finished]);
  cancelAnimationFrame(logoId);
  giris.hidden = true;
  sonme.cancel();
  giris.inert = false;
  girisGecisi = false;
  arkayiKilitle(false);
  animasyonuBaslat(); // ipucu oku gösteriliyorduysa sürsün
}

function logoyuHazirla() {
  const yogunluk = window.devicePixelRatio || 1;
  logoBakisi = bakisKur(LOGO_HARITASI, Math.round(LOGO_KARESI * yogunluk), 0.5);
  logoResimleri = tahtayiHazirla(LOGO_HARITASI, logoBakisi, tema);
  logo.width = logoBakisi.en;
  logo.height = logoBakisi.boy;
  logo.style.width = logo.width / yogunluk + "px";
  logo.style.height = logo.height / yogunluk + "px";
}

// Top halkayı bir kez dolaşıp boyar. Hareket sürüyorsa true döndürür.
function logoyuCiz(t) {
  const c = logo.getContext("2d");
  const boya = (u1, v1, u2, v2) =>
    boyaliGoster(c, logoBakisi, logoResimleri.boyali, u1, v1, u2, v2);
  c.clearRect(0, 0, logo.width, logo.height);
  c.drawImage(logoResimleri.bos, 0, 0);

  let satir = 1;
  let sutun = 1;
  boya(1, 1, 2, 2);
  let basla = LOGO_BEKLEME;
  const mesafe = LOGO_HARITASI.length - 3; // halkanın bir kenarında gidilen
  const sure = (mesafe / LOGO_HIZI) * 1000;
  for (const [ds, du] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    const gidilen = mesafe * Math.min(1, Math.max(0, (t - basla) / sure));
    const [s, u] = [satir + ds * gidilen, sutun + du * gidilen];
    const [sol, ust] = [Math.min(sutun, u), Math.min(satir, s)];
    boya(sol, ust, sol + Math.abs(u - sutun) + 1, ust + Math.abs(s - satir) + 1);
    satir = s;
    sutun = u;
    if (gidilen < mesafe) break;
    basla += sure + LOGO_ARASI;
  }
  topuKoy(c, logoBakisi, satir, sutun);
  ustleriSil(c, logoResimleri.ustler);
  return t < LOGO_BEKLEME + 4 * (sure + LOGO_ARASI);
}

document.getElementById("oyna").addEventListener("click", girisiKapat);
document.getElementById("girisYardimi").addEventListener("click", () => yardimiAc());

// Baştan başla: önce sorar. Esc de vazgeçer.
document.getElementById("bastanBasla").addEventListener("click", () => silOnayi.showModal());
document.getElementById("vazgec").addEventListener("click", () => silOnayi.close());
document.getElementById("sil").addEventListener("click", () => {
  silOnayi.close();
  ilerlemeyiSil();
  girisiKapat();
});

// Uygulama gibi yüklenme ve internetsiz açılma. Dosyaya çift tıklayınca
// (file://) tarayıcı bunlara izin vermez, oyun yine de çalışır.
if (location.protocol.startsWith("http")) {
  const bag = document.createElement("link");
  bag.rel = "manifest";
  bag.href = "manifest.webmanifest";
  document.head.append(bag);
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {}); // olmazsa yalnızca internetle açılır
  }
}
