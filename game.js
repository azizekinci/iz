const HIZ = 25; // topun hızı: 1. levelde saniyede kaç kare (ekrandaki hız her levelde aynı)

// Oyundaki bütün renkler. CSS de bunları kullanır: --arkaplan, --yazi ...
const RENKLER = {
  arkaplan: "#1a1f2b", // duvarlar da bu renkte görünür
  yol: "#56637a",
  yolKenari: "#333d50", // yolun alt kenarı, kalınlık hissi verir
  golge: "rgba(0, 0, 0, 0.55)",
  boyali: "#1de9d0",
  topParlak: "#ffffff",
  topOrta: "#eef3f8",
  topKoyu: "#a9b8ca",
  topGolgesi: "rgba(8, 20, 35, 0.45)",
  iz: "#ffffff",
  yazi: "#eef3f8",
  soluk: "#a3afc0",
  buton: "#2a3242",
  butonUstunde: "#3a4559",
  perde: "rgba(26, 31, 43, 0.82)",
};

const IZ_SURESI = 160; // izin sönme süresi (milisaniye)

// Haritadaki sayıların anlamları
const BOS = 0;    // boyanmamış yol
const DUVAR = 1;
const BOYALI = 2; // boyanmış yol

const KAYIT_ADI = "boyama-oyunu-seviye"; // localStorage'daki ad

let seviyeNo; // 1'den başlar
let seviye; // açık levelin ilk hali: { harita, baslangic }

// Oyunun değişen durumu: değerlerini yenidenBaslat() verir
let harita; // harita[satir][sutun]
let oyuncu;
let bitti;
let kayma; // süren kaymanın bilgileri, top duruyorsa null
let siradakiYon; // kayarken basılan son yön, yoksa null

// Animasyon döngüsünün durumu
let animasyonId = null; // döngü çalışmıyorsa null
let oncekiZaman = null;
let iz = []; // topun son konumları: { satir, sutun, zaman }

// Her yönün satır ve sütunu ne kadar değiştirdiği
const YUKARI = { satir: -1, sutun: 0 };
const ASAGI = { satir: 1, sutun: 0 };
const SOL = { satir: 0, sutun: -1 };
const SAG = { satir: 0, sutun: 1 };

// Hangi tuş hangi yöne götürür? (olay.code değerleri)
const YONLER = {
  ArrowUp: YUKARI,
  ArrowDown: ASAGI,
  ArrowLeft: SOL,
  ArrowRight: SAG,
  KeyW: YUKARI,
  KeyS: ASAGI,
  KeyA: SOL,
  KeyD: SAG,
};

const canvas = document.getElementById("oyun");
const ctx = canvas.getContext("2d");
const zemin = document.createElement("canvas"); // yolun hazır resmi
let kare; // bir karenin piksel boyutu, boyutlandir() hesaplar
let kareHizi; // bu levelde saniyede kaç kare, boyutlandir() hesaplar

// --- Oyun mantığı (çizim yapmaz) ---

function yenidenBaslat() {
  // Her satırı ayrı kopyala; yoksa levelin ilk hali de boyanırdı
  harita = seviye.harita.map((satir) => [...satir]);
  oyuncu = { ...seviye.baslangic };
  harita[oyuncu.satir][oyuncu.sutun] = BOYALI;
  bitti = false;
  kayma = null;
  siradakiYon = null;
}

// İlk leveller seviyeler.js'te hazır, sonrasını uretici.js üretir
function seviyeyiGetir(no) {
  return no <= SEVIYELER.length ? SEVIYELER[no - 1] : seviyeUret(no);
}

// Tarayıcı localStorage'ı engelliyorsa hata verir; oyun kayıtsız devam eder
function seviyeyiKaydet(no) {
  try {
    localStorage.setItem(KAYIT_ADI, no);
  } catch {}
}

function kayitliSeviye() {
  try {
    const no = Number(localStorage.getItem(KAYIT_ADI));
    if (Number.isSafeInteger(no) && no >= 1) return no;
  } catch {}
  return 1; // kayıt yok ya da bozuk
}

function kazandiMi() {
  // Hiçbir satırda boyanmamış kare kalmadıysa true
  return harita.every((satir) => !satir.includes(BOS));
}

// Top duruyorsa kaymayı başlatır, kayıyorsa yönü hafızaya alır.
// Yeni bir kayma başladıysa true döndürür.
function hareketEt(yon) {
  if (bitti) return false;
  if (kayma) {
    siradakiYon = yon; // top durunca kullanılacak; eskisinin yerine geçer
    return false;
  }

  // Duvara kadar kaç kare var?
  // Dış kenarlar hep duvar olduğu için harita dışına çıkılamaz.
  let mesafe = 0;
  while (
    harita[oyuncu.satir + yon.satir * (mesafe + 1)][
      oyuncu.sutun + yon.sutun * (mesafe + 1)
    ] !== DUVAR
  ) {
    mesafe++;
  }
  if (mesafe === 0) return false;

  kayma = { yon, mesafe, baslangic: { ...oyuncu }, gidilen: 0, boyanan: 0 };
  return true;
}

// Topu geçen süre kadar ilerletir
function kaymayiIlerlet(saniye) {
  const { yon, mesafe, baslangic } = kayma;

  // yol = hız x zaman, ama hedefi aşma
  kayma.gidilen = Math.min(kayma.gidilen + kareHizi * saniye, mesafe);
  oyuncu.satir = baslangic.satir + yon.satir * kayma.gidilen;
  oyuncu.sutun = baslangic.sutun + yon.sutun * kayma.gidilen;

  // Topun merkezinin girdiği kareleri boya. Yavaş ekranda top bir adımda
  // birkaç kare geçebilir; döngü sayesinde hiçbiri atlanmaz.
  while (kayma.boyanan < Math.round(kayma.gidilen)) {
    kayma.boyanan++;
    const satir = baslangic.satir + yon.satir * kayma.boyanan;
    const sutun = baslangic.sutun + yon.sutun * kayma.boyanan;
    harita[satir][sutun] = BOYALI;
  }

  if (kayma.gidilen === mesafe) {
    kayma = null; // top durdu
    bitti = kazandiMi();

    // Hafızadaki yönü boşalt ve beklemeden o yöne kay.
    // Bölüm bittiyse hareketEt hiçbir şey yapmaz.
    const yeniYon = siradakiYon;
    siradakiYon = null;
    if (yeniYon) hareketEt(yeniYon);
  }
}

// --- Çizim (oyunun durumunu değiştirmez) ---

// Verilen harita pencereye sığsın diye bir kare kaç piksel olmalı?
function kareBoyutu(h, yogunluk) {
  const alan = document.getElementById("alan");
  const sigan = Math.min(
    alan.clientWidth / h[0].length,
    alan.clientHeight / h.length
  );
  return Math.max(1, Math.floor(sigan * yogunluk));
}

// Oyun alanını pencereye sığdırır
function boyutlandir() {
  // Yoğun ekranlarda 1 CSS pikseli birden çok gerçek pikseldir.
  // Canvas'ı gerçek piksel sayısıyla oluşturmak görüntüyü net tutar.
  const yogunluk = window.devicePixelRatio || 1;
  kare = kareBoyutu(harita, yogunluk);

  // Büyük haritada kareler küçülür. Top ekranda yavaşlamasın diye
  // saniyede geçtiği kare sayısını aynı oranda artır.
  kareHizi = (HIZ * kareBoyutu(SEVIYELER[0].harita, yogunluk)) / kare;

  canvas.width = harita[0].length * kare;
  canvas.height = harita.length * kare;
  canvas.style.width = canvas.width / yogunluk + "px";
  canvas.style.height = canvas.height / yogunluk + "px";

  zeminiHazirla();
}

// Kareyi yola ekler. Sadece yolun dışa bakan köşeleri yuvarlanır.
function kareEkle(yol, satir, sutun) {
  const duvar = (s, t) => harita[s][t] === DUVAR;
  const ust = duvar(satir - 1, sutun);
  const alt = duvar(satir + 1, sutun);
  const sol = duvar(satir, sutun - 1);
  const sag = duvar(satir, sutun + 1);
  const r = kare * 0.22;

  yol.roundRect(sutun * kare, satir * kare, kare, kare, [
    ust && sol ? r : 0,
    ust && sag ? r : 0,
    alt && sag ? r : 0,
    alt && sol ? r : 0,
  ]);
}

// Verilen koşula uyan bütün kareleri tek bir şekilde toplar
function karelerinYolu(uygunMu) {
  const yol = new Path2D();
  harita.forEach((satirDizisi, satir) => {
    satirDizisi.forEach((deger, sutun) => {
      if (uygunMu(deger)) kareEkle(yol, satir, sutun);
    });
  });
  return yol;
}

// Gölge çizmek yavaştır ve yol hiç değişmez. Bu yüzden zemin bir kez
// ayrı bir canvas'a çizilir, her karede hazır resim kopyalanır.
function zeminiHazirla() {
  zemin.width = canvas.width;
  zemin.height = canvas.height;
  const z = zemin.getContext("2d");
  const yol = karelerinYolu((deger) => deger !== DUVAR);

  z.save();
  z.translate(0, kare * 0.1);
  z.shadowColor = RENKLER.golge;
  z.shadowBlur = kare * 0.3;
  z.shadowOffsetY = kare * 0.12;
  z.fillStyle = RENKLER.yolKenari;
  z.fill(yol);
  z.restore();

  z.fillStyle = RENKLER.yol;
  z.fill(yol);
}

function haritayiCiz() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(zemin, 0, 0);
  ctx.fillStyle = RENKLER.boyali;
  ctx.fill(karelerinYolu((deger) => deger === BOYALI));
}

// Kare cinsinden konumda daire çizer (yarım kare eklemek ortaya getirir)
function daire(satir, sutun, yaricap) {
  ctx.beginPath();
  ctx.arc((sutun + 0.5) * kare, (satir + 0.5) * kare, yaricap, 0, Math.PI * 2);
  ctx.fill();
}

// Topun son konumları arasına, eskidikçe küçülen ve solan daireler çizer
function iziCiz() {
  ctx.fillStyle = RENKLER.iz;
  for (let i = 1; i < iz.length; i++) {
    const a = iz[i - 1];
    const b = iz[i];
    const uzaklik = Math.abs(b.satir - a.satir) + Math.abs(b.sutun - a.sutun);
    const adim = Math.ceil(uzaklik / 0.08);

    for (let j = 0; j < adim; j++) {
      const oran = j / adim;
      const zaman = a.zaman + (b.zaman - a.zaman) * oran;
      const guc = Math.max(0, 1 - (oncekiZaman - zaman) / IZ_SURESI); // 1: yeni, 0: söndü
      ctx.globalAlpha = 0.12 * guc;
      daire(
        a.satir + (b.satir - a.satir) * oran,
        a.sutun + (b.sutun - a.sutun) * oran,
        kare * 0.32 * guc
      );
    }
  }
  ctx.globalAlpha = 1;
}

function topuCiz() {
  const x = (oyuncu.sutun + 0.5) * kare;
  const y = (oyuncu.satir + 0.5) * kare;
  const r = kare * 0.34;

  // Işık sol üstten geliyor: parlak nokta merkezden biraz kaymış
  const isik = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  isik.addColorStop(0, RENKLER.topParlak);
  isik.addColorStop(0.55, RENKLER.topOrta);
  isik.addColorStop(1, RENKLER.topKoyu);

  ctx.save();
  ctx.shadowColor = RENKLER.topGolgesi;
  ctx.shadowBlur = kare * 0.15;
  ctx.shadowOffsetY = kare * 0.07;
  ctx.fillStyle = isik;
  daire(oyuncu.satir, oyuncu.sutun, r);
  ctx.restore();
}

function ciz() {
  haritayiCiz();
  iziCiz();
  topuCiz(); // top haritanın üstünde görünsün diye sonra çizilir

  // Yazı HTML'de; yumuşak geçişi CSS yapıyor
  document.getElementById("bitis").classList.toggle("gorunur", bitti);
}

// --- Animasyon döngüsü ---

function animasyonuBaslat() {
  // Önceki kaymanın izi hâlâ sönüyorsa döngü zaten çalışıyordur
  if (animasyonId !== null) return;
  oncekiZaman = null;
  animasyonId = requestAnimationFrame(animasyonKaresi);
}

function animasyonuDurdur() {
  cancelAnimationFrame(animasyonId);
  animasyonId = null;
  iz = [];
}

// Tarayıcı bunu her ekran yenilemesinde çağırır; zaman milisaniyedir
function animasyonKaresi(zaman) {
  // İlk karede önceki zaman yoktur, geçen süre 0 sayılır
  const saniye = oncekiZaman === null ? 0 : (zaman - oncekiZaman) / 1000;
  oncekiZaman = zaman;

  if (kayma) {
    kaymayiIlerlet(saniye);
    iz.push({ satir: oyuncu.satir, sutun: oyuncu.sutun, zaman });
  }
  iz = iz.filter((nokta) => zaman - nokta.zaman < IZ_SURESI);
  ciz();

  // Top dursa da iz sönene kadar devam et
  const devam = kayma || iz.length > 0;
  animasyonId = devam ? requestAnimationFrame(animasyonKaresi) : null;
}

// --- Klavye, buton ve pencere ---

function seviyeyiAc(no) {
  animasyonuDurdur();
  seviyeNo = no;
  seviye = seviyeyiGetir(no);
  seviyeyiKaydet(no);
  yenidenBaslat();
  boyutlandir(); // haritanın boyutu ve şekli değişti
  ciz();
  document.getElementById("seviyeYazisi").textContent = "Seviye " + no;
}

function bolumuYenidenBaslat() {
  animasyonuDurdur(); // süren kayma varsa iptal et
  yenidenBaslat();
  ciz();
}

document.addEventListener("keydown", (olay) => {
  // Ctrl+R gibi tarayıcı kısayollarına karışma
  if (olay.ctrlKey || olay.metaKey || olay.altKey) return;

  if (olay.key.toLowerCase() === "r") {
    olay.preventDefault();
    bolumuYenidenBaslat();
    return;
  }

  if (bitti && (olay.key === " " || olay.key === "Enter")) {
    olay.preventDefault();
    seviyeyiAc(seviyeNo + 1);
    return;
  }

  // code tuşun klavyedeki yeridir; Caps Lock'tan etkilenmez
  const yon = YONLER[olay.code];
  if (!yon) return; // yön tuşu değilse karışma

  olay.preventDefault(); // sayfa kaymasın
  if (hareketEt(yon)) animasyonuBaslat();
});

document.getElementById("yeniden").addEventListener("click", (olay) => {
  olay.currentTarget.blur(); // sonraki Space/Enter butona tekrar basmasın
  bolumuYenidenBaslat();
});

window.addEventListener("resize", () => {
  boyutlandir();
  ciz();
});

// Renkleri CSS'e aktar
for (const [ad, renk] of Object.entries(RENKLER)) {
  document.documentElement.style.setProperty("--" + ad, renk);
}

// Oyunu kalınan levelden başlat
seviyeyiAc(kayitliSeviye());
