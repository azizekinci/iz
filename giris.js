// Giriş ekranı: oyunun adı, kalınan level ve Oyna butonu. Oyunun üstünü örter;
// açıkken tuşlar ve parmak topu oynatmaz (game.js girisAcikMi'ye bakar).

const LOGO_KARESI = 52; // piksel
const LOGO_KENARI = 3; // logo 3x3'lük bir halka
const LOGO_HIZI = 9; // saniyede kare
const LOGO_ARASI = 140; // iki kayma arası (milisaniye)
const LOGO_BEKLEME = 350; // ilk kaymadan önce

const giris = document.getElementById("giris");
const logo = document.getElementById("logo");
const silOnayi = document.getElementById("silOnayi");
const tahta = document.getElementById("tahta");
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

// Top halkayı bir kez dolaşıp boyar. Hareket sürüyorsa true döndürür.
function logoyuCiz(t) {
  const k = LOGO_KARESI;
  const pay = k / 2; // topun gölgesi sığsın
  const boy = LOGO_KENARI * k + 2 * pay;
  const yogunluk = window.devicePixelRatio || 1;
  if (logo.width !== Math.round(boy * yogunluk)) {
    logo.width = logo.height = Math.round(boy * yogunluk);
    logo.style.width = logo.style.height = boy + "px";
  }
  const c = logo.getContext("2d");
  c.setTransform(yogunluk, 0, 0, yogunluk, 0, 0);
  c.clearRect(0, 0, boy, boy);
  c.translate(pay, pay);

  const son = LOGO_KENARI - 1;
  const kareler = [];
  for (let s = 0; s <= son; s++) {
    for (let u = 0; u <= son; u++) {
      if (s === 0 || u === 0 || s === son || u === son) kareler.push([s, u]);
    }
  }
  c.fillStyle = tema.yolKenari;
  for (const [s, u] of kareler) c.fillRect(u * k, s * k + 5, k, k);
  c.fillStyle = tema.yol;
  for (const [s, u] of kareler) c.fillRect(u * k, s * k, k, k);

  let satir = 0;
  let sutun = 0;
  c.fillStyle = tema.boyali;
  c.fillRect(0, 0, k, k);
  let basla = LOGO_BEKLEME;
  const sure = (son / LOGO_HIZI) * 1000;
  for (const [ds, du] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    const gidilen = son * Math.min(1, Math.max(0, (t - basla) / sure));
    const [s, u] = [satir + ds * gidilen, sutun + du * gidilen];
    c.fillRect(
      Math.min(sutun, u) * k,
      Math.min(satir, s) * k,
      (Math.abs(u - sutun) + 1) * k,
      (Math.abs(s - satir) + 1) * k
    );
    satir = s;
    sutun = u;
    if (gidilen < son) break;
    basla += sure + LOGO_ARASI;
  }

  c.fillStyle = RENKLER.cizgi;
  for (const [s, u] of kareler) {
    if (u > 0) c.fillRect(u * k, s * k, 1, k);
    if (s > 0) c.fillRect(u * k, s * k, k, 1);
  }
  c.drawImage(topResmi, (sutun - 0.5) * k, (satir - 0.5) * k, 2 * k, 2 * k);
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
