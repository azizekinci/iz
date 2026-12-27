// Giriş ekranı: oyunun adı, kalınan level ve Oyna butonu. Oyunun üstünü örter;
// açıkken tuşlar ve parmak topu oynatmaz (game.js girisAcikMi'ye bakar).

const LOGO_KARESI = 52; // piksel
const LOGO_KENARI = 3; // logo 3x3'lük bir halka
const LOGO_HIZI = 9; // saniyede kare
const LOGO_ARASI = 140; // iki kayma arası (milisaniye)
const LOGO_BEKLEME = 350; // ilk kaymadan önce
const GIRIS_KAPANMA_SURESI = 260;

const giris = document.getElementById("giris");
const logo = document.getElementById("logo");
const silOnayi = document.getElementById("silOnayi");
let logoId = null;

function girisAcikMi() {
  return !giris.hidden;
}

// Arkadaki ikonlara Tab ile ulaşılmasın
function arkayiKilitle(kilitli) {
  document.querySelector("header").inert = kilitli;
  document.getElementById("alan").inert = kilitli;
}

// game.js açılışta (level ve renkler hazır olunca) ve geri tuşunda çağırır
function girisiAc() {
  document.querySelector(".girisSonmesi")?.remove(); // önceki kapanış hâlâ sönüyorsa
  giris.hidden = false;
  document.getElementById("bastanBasla").hidden = seviyeNo === 1;
  document.getElementById("girisSeviyesi").textContent = "Seviye " + seviyeNo;
  document.getElementById("oyna").textContent = seviyeNo > 1 ? "Devam et" : "Oyna";
  arkayiKilitle(true);
  document.getElementById("oyna").focus({ preventScroll: true, focusVisible: false });
  const basi = performance.now();
  const kare = (zaman) => {
    logoId = logoyuCiz(Math.max(0, zaman - basi)) ? requestAnimationFrame(kare) : null;
  };
  logoId = requestAnimationFrame(kare);
}

function girisiKapat() {
  if (!girisAcikMi()) return;
  cancelAnimationFrame(logoId);
  arkayiKilitle(false);
  document.activeElement.blur();
  giris.hidden = true; // oyun hemen başlar, sönme yalnızca görüntüdür
  const golge = giris.cloneNode(false);
  golge.removeAttribute("id");
  golge.className = "girisSonmesi";
  golge.hidden = false;
  document.body.append(golge);
  animasyonuBaslat(); // ipucu oku gösteriliyorduysa sürsün
  golge.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: GIRIS_KAPANMA_SURESI,
    easing: "ease-out",
  }).onfinish = () => golge.remove();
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
