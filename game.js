const HIZ = 25; // topun hızı: 1. levelde saniyede kaç kare (ekrandaki hız her levelde aynı)

// Bölüm bitince gösterilen kutlama mesajları
const MESAJLAR = [
  "Harika!",
  "Süpersin!",
  "Mükemmel!",
  "Çok iyi!",
  "Durdurulamıyorsun!",
  "Ustalaştın!",
  "Tertemiz!",
  "Devam!",
];

// Level geçişinin süreleri (milisaniye), toplam 2 saniye
const MESAJ_KAYMA_SURESI = 325; // mesajın girişi, çıkışı da aynı sürer
const MESAJ_DURMA_SURESI = 1000; // mesajın ortada durması
const HARITA_GELIS_SURESI = 350; // yeni haritanın belirmesi
const MESAJ_SURESI = 2 * MESAJ_KAYMA_SURESI + MESAJ_DURMA_SURESI;

// Renk temaları. Her 10 levelde bir sıradakine geçilir, sonuncudan sonra başa
// dönülür. Hepsi koyu ve mat; boyalı kare yoldan rahat ayrılacak kadar açık.
const TEMA_LEVEL_SAYISI = 10;
const TEMALAR = [
  { arkaplan: "#1b1e22", yol: "#474d56", yolKenari: "#2b2f35", boyali: "#7d9a9e" }, // arduvaz
  { arkaplan: "#211d1b", yol: "#524945", yolKenari: "#322b28", boyali: "#b08a74" }, // kil
  { arkaplan: "#1a1f1c", yol: "#454e48", yolKenari: "#29302b", boyali: "#8ba07f" }, // yosun
  { arkaplan: "#1a1c25", yol: "#444a5a", yolKenari: "#282c38", boyali: "#8492b5" }, // gece
  { arkaplan: "#201e19", yol: "#4f4b41", yolKenari: "#302d26", boyali: "#b09d6e" }, // kum
  { arkaplan: "#1f1b21", yol: "#4c4651", yolKenari: "#2e2932", boyali: "#9f889f" }, // mürdüm
];

// Bütün temalarda aynı kalan renkler
const RENKLER = {
  cizgi: "rgba(0, 0, 0, 0.32)", // kareleri ayıran çizgi
  golge: "rgba(0, 0, 0, 0.5)", // tahtanın altındaki gölge
  topIsik: "#e4e1da",
  topOrta: "#b9b5ac",
  topKoyu: "#6d6962",
  topKenar: "#3b3935", // ışığın hiç gelmediği sağ alt
  topParlama: "rgba(255, 255, 255, 0.85)",
  topGolgesi: "rgba(0, 0, 0, 0.5)",
  iz: "#e4e1da",
  yazi: "#c8c6c1",
  buton: "rgba(255, 255, 255, 0.06)",
  butonUstunde: "rgba(255, 255, 255, 0.12)",
};

// Topun arkasındaki iz
const IZ_SURESI = 90; // sönme süresi (milisaniye)
const IZ_GUCU = 0.04; // ne kadar belirgin (0 ile 1 arası)

// Top duvara çarpınca
const SARSILMA_MIKTARI = 3; // tahtanın kayması (piksel)
const SARSILMA_SURESI = 100; // milisaniye
const TITRESIM_SURESI = 12; // destekleyen telefonlarda (milisaniye)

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

// Level geçişi sürüyorsa { asama, zamanlayicilar, efektler }, yoksa null.
// asama: "mesaj" (eski level ekranda) veya "harita" (yeni level beliriyor)
let gecis = null;
let sonMesaj = null;
let hazirSeviye = null; // önceden üretilen level: { no, seviye }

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
let cizgiler; // kareleri ayıran çizgilerin hazır şekli
let tema; // açık levelin renkleri, TEMALAR'dan biri
let sarsinti = null; // süren sarsılma animasyonu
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
  if (hazirSeviye && hazirSeviye.no === no) return hazirSeviye.seviye;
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

// Topu geçen süre kadar ilerletir.
// Top bu adımda duvara çarptıysa çarptığı yönü, çarpmadıysa null döndürür.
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
    return yon;
  }
  return null;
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

// Verilen koşula uyan bütün kareleri tek bir şekilde toplar
function karelerinYolu(uygunMu) {
  const yol = new Path2D();
  harita.forEach((satirDizisi, satir) => {
    satirDizisi.forEach((deger, sutun) => {
      if (uygunMu(deger)) yol.rect(sutun * kare, satir * kare, kare, kare);
    });
  });
  return yol;
}

// Yan yana iki yol karesinin arasına ince bir çizgi koyar
function cizgileriHazirla() {
  const kalinlik = Math.max(1, Math.round(kare * 0.025));
  const kayma = Math.floor(kalinlik / 2); // çizgi iki karenin tam arasında dursun
  const yolMu = (satir, sutun) => harita[satir][sutun] !== DUVAR;

  cizgiler = new Path2D();
  for (let satir = 1; satir < harita.length; satir++) {
    for (let sutun = 1; sutun < harita[0].length; sutun++) {
      if (!yolMu(satir, sutun)) continue;
      const x = sutun * kare;
      const y = satir * kare;
      if (yolMu(satir, sutun - 1)) cizgiler.rect(x - kayma, y, kalinlik, kare);
      if (yolMu(satir - 1, sutun)) cizgiler.rect(x, y - kayma, kare, kalinlik);
    }
  }
}

// Gölge çizmek yavaştır ve yol hiç değişmez. Bu yüzden zemin bir kez
// ayrı bir canvas'a çizilir, her karede hazır resim kopyalanır.
function zeminiHazirla() {
  zemin.width = canvas.width;
  zemin.height = canvas.height;
  const z = zemin.getContext("2d");
  const yol = karelerinYolu((deger) => deger !== DUVAR);

  z.save();
  z.translate(0, Math.round(kare * 0.09));
  z.shadowColor = RENKLER.golge;
  z.shadowBlur = kare * 0.3;
  z.shadowOffsetY = kare * 0.12;
  z.fillStyle = tema.yolKenari;
  z.fill(yol);
  z.restore();

  z.fillStyle = tema.yol;
  z.fill(yol);

  cizgileriHazirla();
}

function haritayiCiz() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(zemin, 0, 0);
  ctx.fillStyle = tema.boyali;
  ctx.fill(karelerinYolu((deger) => deger === BOYALI));
  ctx.fillStyle = RENKLER.cizgi; // boyanın üstünde de görünsün diye en son
  ctx.fill(cizgiler);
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
      ctx.globalAlpha = IZ_GUCU * guc;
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

  // Zemine düşen gölge: ışık sol üstten geldiği için sağ altta
  const gx = x + r * 0.28;
  const gy = y + r * 0.34;
  const golge = ctx.createRadialGradient(gx, gy, r * 0.55, gx, gy, r * 1.15);
  golge.addColorStop(0, RENKLER.topGolgesi);
  golge.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = golge;
  daire(oyuncu.satir + (gy - y) / kare, oyuncu.sutun + (gx - x) / kare, r * 1.15);

  // Küre: ışığın vurduğu noktadan uzaklaştıkça koyulaşır
  const ix = x - r * 0.38;
  const iy = y - r * 0.42;
  const govde = ctx.createRadialGradient(ix, iy, 0, ix, iy, r * 1.57);
  govde.addColorStop(0, RENKLER.topIsik);
  govde.addColorStop(0.4, RENKLER.topOrta);
  govde.addColorStop(0.78, RENKLER.topKoyu);
  govde.addColorStop(1, RENKLER.topKenar);
  ctx.fillStyle = govde;
  daire(oyuncu.satir, oyuncu.sutun, r);

  // Küçük, net parlama: hafif eğik bir elips
  ctx.beginPath();
  ctx.ellipse(ix, iy, r * 0.13, r * 0.085, -Math.PI / 4, 0, Math.PI * 2);
  ctx.fillStyle = RENKLER.topParlama;
  ctx.fill();
}

function ciz() {
  haritayiCiz();
  iziCiz();
  topuCiz(); // top haritanın üstünde görünsün diye sonra çizilir
}

// --- Animasyon döngüsü ---

function animasyonuBaslat() {
  // Önceki kaymanın izi hâlâ sönüyorsa döngü zaten çalışıyordur
  if (animasyonId !== null) return;
  oncekiZaman = null;
  animasyonId = requestAnimationFrame(animasyonKaresi);
}

function animasyonuDurdur() {
  if (sarsinti) sarsinti.cancel();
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
    const carpma = kaymayiIlerlet(saniye);
    if (carpma) carpmaHissiVer(carpma);
    iz.push({ satir: oyuncu.satir, sutun: oyuncu.sutun, zaman });
  }
  iz = iz.filter((nokta) => zaman - nokta.zaman < IZ_SURESI);
  ciz();

  // Top dursa da iz sönene kadar devam et
  const devam = kayma || iz.length > 0;
  animasyonId = devam ? requestAnimationFrame(animasyonKaresi) : null;

  if (bitti && !gecis) gecisiBaslat();
}

// Tahtayı çarpma yönünde çok kısa iter; sonra hafifçe geri teper ve durur
function carpmaHissiVer(yon) {
  const it = (oran) => {
    const x = yon.sutun * SARSILMA_MIKTARI * oran;
    const y = yon.satir * SARSILMA_MIKTARI * oran;
    return { transform: `translate(${x}px, ${y}px)` };
  };
  if (sarsinti) sarsinti.cancel();
  sarsinti = canvas.animate(
    [it(0), { ...it(1), offset: 0.3 }, { ...it(-0.3), offset: 0.7 }, it(0)],
    { duration: SARSILMA_SURESI, easing: "ease-out" }
  );

  if (navigator.vibrate) navigator.vibrate(TITRESIM_SURESI);
}

// --- Level geçişi ---

function mesajSec() {
  // Son gösterileni listeden çıkar ki üst üste gelmesin
  const adaylar = MESAJLAR.filter((mesaj) => mesaj !== sonMesaj);
  sonMesaj = adaylar[Math.floor(Math.random() * adaylar.length)];
  return sonMesaj;
}

// 1. aşama: mesaj sağdan girer, ortada durur, soldan çıkar
function gecisiBaslat() {
  const mesaj = document.getElementById("mesaj");
  mesaj.textContent = mesajSec();

  // Mesajın durmaya ve çıkmaya başladığı anlar (0 ile 1 arası oran)
  const durma = MESAJ_KAYMA_SURESI / MESAJ_SURESI;
  const cikma = 1 - durma;

  gecis = {
    asama: "mesaj",
    zamanlayicilar: [
      // Üretim kısa süre sürebilir; mesaj ortada dururken yap ki takılma olmasın
      setTimeout(siradakiniHazirla, MESAJ_SURESI * 0.4),
      setTimeout(yeniSeviyeyiGoster, MESAJ_SURESI),
    ],
    efektler: [
      mesaj.animate(
        [
          { transform: "translateX(100%)", easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
          { transform: "translateX(0)", offset: durma },
          { transform: "translateX(0)", offset: cikma, easing: "cubic-bezier(0.7, 0, 0.84, 0)" },
          { transform: "translateX(-100%)" },
        ],
        { duration: MESAJ_SURESI }
      ),
      // Eski harita önce soluklaşır (mesaj okunsun), sonra kaybolur
      canvas.animate(
        [
          { opacity: 1 },
          { opacity: 0.25, offset: durma },
          { opacity: 0.25, offset: cikma },
          { opacity: 0 },
        ],
        { duration: MESAJ_SURESI, fill: "forwards" }
      ),
    ],
  };
}

function siradakiniHazirla() {
  const no = seviyeNo + 1;
  hazirSeviye = { no, seviye: seviyeyiGetir(no) };
}

// 2. aşama: yeni level yumuşakça belirir
function yeniSeviyeyiGoster() {
  seviyeyiAc(seviyeNo + 1); // içinde gecisiBitir() 1. aşamayı temizler
  gecis = {
    asama: "harita",
    zamanlayicilar: [setTimeout(gecisiBitir, HARITA_GELIS_SURESI)],
    efektler: [
      canvas.animate(
        [
          { opacity: 0, transform: "scale(0.96)" },
          { opacity: 1, transform: "scale(1)" },
        ],
        { duration: HARITA_GELIS_SURESI, easing: "ease-out" }
      ),
    ],
  };
}

// Süren geçişi temizler. Bekleyen zamanlayıcı kalmadığı için
// sonradan bir level daha atlanamaz.
function gecisiBitir() {
  if (!gecis) return;
  gecis.zamanlayicilar.forEach(clearTimeout);
  gecis.efektler.forEach((efekt) => efekt.cancel());
  gecis = null;
}

// Space / Enter: içinde bulunulan aşamayı hemen bitirir
function gecisiHizlandir() {
  if (gecis.asama === "mesaj") yeniSeviyeyiGoster();
  else gecisiBitir();
}

// --- Klavye, buton ve pencere ---

// Renkleri CSS'e aktarır: { yazi: "#fff" } -> --yazi
function cssRenkleri(renkler) {
  for (const [ad, renk] of Object.entries(renkler)) {
    document.documentElement.style.setProperty("--" + ad, renk);
  }
}

// Sayfanın arka planı CSS'teki transition ile yumuşakça değişir,
// tahta da yeni renkleriyle belirir
function temayiUygula(no) {
  const sira = Math.floor((no - 1) / TEMA_LEVEL_SAYISI);
  tema = TEMALAR[sira % TEMALAR.length];
  cssRenkleri(tema);
}

function seviyeyiAc(no) {
  gecisiBitir();
  animasyonuDurdur();
  seviyeNo = no;
  seviye = seviyeyiGetir(no);
  seviyeyiKaydet(no);
  temayiUygula(no);
  yenidenBaslat();
  boyutlandir(); // haritanın boyutu ve şekli değişti
  ciz();
  document.getElementById("seviyeYazisi").textContent = "Seviye " + no;
}

function bolumuYenidenBaslat() {
  gecisiBitir(); // geçiş sürüyorsa iptal et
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

  if (gecis && (olay.key === " " || olay.key === "Enter")) {
    olay.preventDefault();
    if (!olay.repeat) gecisiHizlandir();
    return;
  }

  // code tuşun klavyedeki yeridir; Caps Lock'tan etkilenmez
  const yon = YONLER[olay.code];
  if (!yon) return; // yön tuşu değilse karışma

  olay.preventDefault(); // sayfa kaymasın

  // repeat: tuş basılı tutulduğu için tekrar gelen olay. Yok saymasaydık,
  // geçişte basılı kalan tuş yeni levelde topu kendiliğinden kaydırırdı.
  if (gecis || olay.repeat) return;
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

cssRenkleri(RENKLER);

// Oyunu kalınan levelden başlat
seviyeyiAc(kayitliSeviye());
