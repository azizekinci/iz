const HIZ = 25; // topun hızı: 1. levelde saniyede kaç kare (ekrandaki hız her levelde aynı)

// Level geçişi (milisaniye), toplam 1 saniye: önce bitiş dalgası oynar,
// sonra yeni harita belirirken üstteki sayı yukarı kayarak değişir
const BITIS_SURESI = 700;
const ESKI_HARITA_SONME_SURESI = 120; // BITIS_SURESI'nin son kısmı
const HARITA_GELIS_SURESI = 300;
const TEMA_GECIS_SURESI = 600; // arka planın yeni temaya dönmesi

// Renk temaları: her levelde sıradakine geçilir, sonuncudan sonra başa dönülür.
// Art arda gelenler farklı renk ailelerinden. Yazı, ışık ve kenar renkleri
// bunlardan hesaplanır (temayiUygula).
const TEMALAR = [
  { arkaplan: "#171c22", yol: "#3b4652", boyali: "#7fa3bf" }, // çelik mavisi
  { arkaplan: "#211a17", yol: "#4d4039", boyali: "#c08a68" }, // kil
  { arkaplan: "#181e19", yol: "#3d483f", boyali: "#92b08a" }, // adaçayı
  { arkaplan: "#1e1922", yol: "#463d50", boyali: "#a88bbd" }, // mürdüm
  { arkaplan: "#201d14", yol: "#494434", boyali: "#c4a65c" }, // hardal
  { arkaplan: "#131e1f", yol: "#334748", boyali: "#62a8a3" }, // petrol
  { arkaplan: "#221819", yol: "#4e3f40", boyali: "#c28790" }, // gül kurusu
  { arkaplan: "#1c1e14", yol: "#454834", boyali: "#a6ab66" }, // zeytin
  { arkaplan: "#171926", yol: "#3b3f57", boyali: "#8791cc" }, // gece
  { arkaplan: "#221a14", yol: "#4e4136", boyali: "#cf9a5e" }, // bakır
  { arkaplan: "#161d20", yol: "#3a484e", boyali: "#9cc0c9" }, // buz
  { arkaplan: "#20161c", yol: "#4b3944", boyali: "#b5769a" }, // şarap
];
const YAZI_ACIKLIGI = 0.5; // yazı, boya renginin ne kadar açığı (0: aynı, 1: beyaz)
const ISIK_ACIKLIGI = 0.7; // iz, dalga ve tozların rengi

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
};

const SAYAC_ALANI = 44; // haritanın altında sayaca ayrılan yer (piksel)

const IKON_DONUS_SURESI = 450; // yeniden başlat ikonunun bir turu

// Topun arkasındaki iz
const IZ_SURESI = 250; // sönme süresi (milisaniye)
const IZ_GUCU = 0.6; // topun hemen arkasındaki saydamlık (0 ile 1 arası)
const IZ_GENISLIGI = 0.5; // topun yanındaki genişlik (kare)
const IZ_TOZU = 1; // geçilen her karede kaç toz

// Level bitince topun durduğu yerden yayılan dalga.
// Yayılma + aydınlanma, BITIS_SURESI'ni geçmemeli.
const DALGA_YAYILMA_SURESI = 420; // en uzak kareye varması (milisaniye)
const DALGA_AYDINLANMA_SURESI = 200; // bir karenin aydınlanıp sönmesi
const DALGA_GUCU = 0.32; // aydınlanmanın saydamlığı
const DALGA_TOZU_EN_COK = 2; // kare başına 1 ile bu sayı arasında toz

// Toz: küçük kare parçacıklar
const TOZ_OMRU = 250; // milisaniye
const TOZ_BOYU = 0.09; // en büyük tozun kenarı (kare)
const TOZ_GUCU = 0.75;

// Top duvara çarpınca
const SARSILMA_MIKTARI = 3; // tahtanın kayması (piksel)
const SARSILMA_SURESI = 100; // milisaniye
const TITRESIM_SURESI = 12; // destekleyen telefonlarda (milisaniye)

// Telefon
const KAYDIRMA_MESAFESI = 24; // parmak kaç piksel ilerleyince yön algılansın
const DIK_EKRAN_PAYI = 0.4; // dik ekranda haritanın kenarındaki boşluk (kare)

// Haritadaki sayıların anlamları
const BOS = 0;    // boyanmamış yol
const DUVAR = 1;
const BOYALI = 2; // boyanmış yol

// localStorage'daki adlar
const KAYIT_ADI = "boyama-oyunu-seviye"; // kalınan level
const TUTTURULAN_KAYIT_ADI = "boyama-oyunu-tutturulan"; // hedefi tutturulan leveller: [3, 7, ...]
const REKOR_KAYIT_ADI = "boyama-oyunu-rekorlar"; // hedeften az hamle: { "312": 29 }

let seviyeNo; // 1'den başlar
let seviye; // açık levelin ilk hali: { harita, baslangic, hedef }

// Oyunun değişen durumu: değerlerini yenidenBaslat() verir
let harita; // harita[satir][sutun]
let oyuncu;
let bitti;
let hedef; // açık levelin hamle hedefi (oyuncunun rekoru daha iyiyse o)
let hamleSayisi; // topun gerçekten hareket ettiği hamleler
let kayma; // süren kaymanın bilgileri, top duruyorsa null
let siradakiYon; // kayarken basılan son yön, yoksa null

// Animasyon döngüsünün durumu
let animasyonId = null; // döngü çalışmıyorsa null
let oncekiZaman = null;

// Level geçişi sürüyorsa { asama, zamanlayicilar, efektler }, yoksa null.
// asama: "dalga" (eski level ekranda) veya "harita" (yeni level beliriyor)
let gecis = null;
let hazirSeviye = null; // önceden üretilen level: { no, seviye }
const cozucu = cozucuKur();
let isci = null; // sonraki leveli arka planda üreten Web Worker

let iz = []; // topun son kaymaları, her biri düz bir şerit (izeEkle)
let tozlar = []; // havadaki parçacıklar (tozEkle)
let dalga = null; // level bitiş dalgası (dalgayiBaslat)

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
  hamleSayisi = 0;
  kayma = null;
  siradakiYon = null;
}

// İlk leveller seviyeler.js'te hazır, sonrasını uretici.js üretir
function seviyeyiGetir(no) {
  if (hazirSeviye && hazirSeviye.no === no) return hazirSeviye.seviye;
  const s = no <= SEVIYELER.length ? SEVIYELER[no - 1] : seviyeUret(no);
  // Hedef önceden hesaplandıysa hedefler.js'ten, yoksa hızlı aramadan gelir
  const hazirHedef = HEDEFLER[no - 1];
  return { ...s, hedef: hazirHedef ? hazirHedef.cozum.length : cozucu.hizliHedef(s) };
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

// localStorage'dan okur; kayıt yoksa ya da bozuksa null döndürür
function kayitOku(ad) {
  try {
    return JSON.parse(localStorage.getItem(ad));
  } catch {
    return null;
  }
}

function kayitYaz(ad, deger) {
  try {
    localStorage.setItem(ad, JSON.stringify(deger));
  } catch {}
}

// Hedefi tutturulan level numaraları
function tutturulanLeveller() {
  const liste = kayitOku(TUTTURULAN_KAYIT_ADI);
  return new Set(Array.isArray(liste) ? liste : []);
}

// Oyuncunun hedefi geçtiği leveller: { levelNo: hamle }
function rekorlar() {
  const kayit = kayitOku(REKOR_KAYIT_ADI);
  return kayit && typeof kayit === "object" && !Array.isArray(kayit) ? kayit : {};
}

function hedefiBul(no) {
  const rekor = rekorlar()[no];
  return Number.isInteger(rekor) && rekor > 0 ? Math.min(rekor, seviye.hedef) : seviye.hedef;
}

function hedefTuttuMu() {
  return bitti && hamleSayisi <= hedef;
}

// Level bitince: tutturulduysa kaydet, daha az hamleyse yeni hedef o olsun
function hedefiDegerlendir() {
  if (!hedefTuttuMu()) return;
  kayitYaz(TUTTURULAN_KAYIT_ADI, [...tutturulanLeveller().add(seviyeNo)]);
  if (hamleSayisi < hedef) {
    hedef = hamleSayisi;
    kayitYaz(REKOR_KAYIT_ADI, { ...rekorlar(), [seviyeNo]: hedef });
  }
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

  hamleSayisi++;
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
  // Haritanın dış duvarları görünmez, yani her yanda bir karelik boşluk kalır.
  // Dik ekranda yer dar: boşluğun fazlası ekranın dışına taşsın, kareler büyüsün.
  const dik = alan.clientHeight > alan.clientWidth;
  const tasan = dik ? 2 * (1 - DIK_EKRAN_PAYI) : 0;
  const sigan = Math.min(
    alan.clientWidth / (h[0].length - tasan),
    alan.clientHeight / (h.length - tasan),
    (alan.clientHeight - 2 * SAYAC_ALANI) / (h.length - 2) // altta sayaca yer kalsın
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

  // Sayaç, haritanın görünen alt kenarının hemen altında dursun
  const altKenar = (canvas.height - kare) / yogunluk;
  document.getElementById("sayac").style.top = altKenar + "px";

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

// Bir andan bu yana ne kadar sönmüş? 1: yeni, 0: tamamen söndü
function tazelik(zaman, sure) {
  return Math.max(0, 1 - (oncekiZaman - zaman) / sure);
}

// Her kayma düz bir şerittir: topa yakın ucu geniş ve belirgin,
// eski ucu ince ve saydam
function iziCiz() {
  for (const { bas, son } of iz) {
    // Şeridin tamamen sönmüş kısmını atla
    const sonmeAni = oncekiZaman - IZ_SURESI;
    const sure = son.zaman - bas.zaman;
    const atla = sure > 0 ? Math.max(0, (sonmeAni - bas.zaman) / sure) : 0;
    const x1 = (bas.sutun + (son.sutun - bas.sutun) * atla + 0.5) * kare;
    const y1 = (bas.satir + (son.satir - bas.satir) * atla + 0.5) * kare;
    const x2 = (son.sutun + 0.5) * kare;
    const y2 = (son.satir + 0.5) * kare;
    const uzunluk = Math.hypot(x2 - x1, y2 - y1);
    if (uzunluk < 1) continue;

    const g1 = tazelik(Math.max(bas.zaman, sonmeAni), IZ_SURESI);
    const g2 = tazelik(son.zaman, IZ_SURESI);
    // Şeride dik yön; uçların yarı genişliği tazelikle orantılı
    const dx = (-(y2 - y1) / uzunluk) * (IZ_GENISLIGI / 2) * kare;
    const dy = ((x2 - x1) / uzunluk) * (IZ_GENISLIGI / 2) * kare;

    const gecisRengi = ctx.createLinearGradient(x1, y1, x2, y2);
    gecisRengi.addColorStop(0, saydam(tema.isik, IZ_GUCU * g1));
    gecisRengi.addColorStop(1, saydam(tema.isik, IZ_GUCU * g2));
    ctx.fillStyle = gecisRengi;
    ctx.beginPath();
    ctx.moveTo(x1 + dx * g1, y1 + dy * g1);
    ctx.lineTo(x2 + dx * g2, y2 + dy * g2);
    ctx.lineTo(x2 - dx * g2, y2 - dy * g2);
    ctx.lineTo(x1 - dx * g1, y1 - dy * g1);
    ctx.fill();
  }
}

// Dalganın ulaştığı kareler kısa süre aydınlanıp söner
function dalgayiCiz() {
  if (!dalga) return;
  ctx.fillStyle = tema.isik;
  for (const { satir, sutun, zaman } of dalga.kareler) {
    const oran = (oncekiZaman - zaman) / DALGA_AYDINLANMA_SURESI;
    if (oran <= 0 || oran >= 1) continue;
    ctx.globalAlpha = DALGA_GUCU * Math.sin(Math.PI * oran); // yumuşak artıp azalır
    ctx.fillRect(sutun * kare, satir * kare, kare, kare);
  }
  ctx.globalAlpha = 1;
}

function tozlariCiz() {
  ctx.fillStyle = tema.isik;
  for (const toz of tozlar) {
    const guc = tazelik(toz.zaman, TOZ_OMRU);
    const saniye = (oncekiZaman - toz.zaman) / 1000;
    const boy = toz.boy * kare;
    ctx.globalAlpha = TOZ_GUCU * guc;
    ctx.fillRect(
      (toz.sutun + toz.sutunHizi * saniye) * kare - boy / 2,
      (toz.satir + toz.satirHizi * saniye) * kare - boy / 2,
      boy,
      boy
    );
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
  dalgayiCiz();
  iziCiz();
  topuCiz(); // top haritanın üstünde görünsün diye sonra çizilir
  tozlariCiz();
  sayaciYaz();
}

function sayaciYaz() {
  document.getElementById("hamleSayisi").textContent = hamleSayisi;
  document.getElementById("hedefSayisi").textContent = hedef;
  document.getElementById("hedef").classList.toggle("tuttu", hedefTuttuMu());
}

// --- Efektler: iz, toz, dalga ---

// Top bu adımda ilerledi: sürdürdüğü şeridi uzat, yeni kaymaysa yeni şerit aç
function izeEkle(suren, baslamaZamani, zaman) {
  let serit = iz[iz.length - 1];
  if (!serit || serit.kayma !== suren) {
    serit = { kayma: suren, bas: { ...suren.baslangic, zaman: baslamaZamani }, tozSayisi: 0 };
    iz.push(serit);
  }
  serit.son = { satir: oyuncu.satir, sutun: oyuncu.sutun, zaman };

  // Boyanan her kare için topun arkasında, yana doğru süzülen toz
  while (serit.tozSayisi < suren.boyanan * IZ_TOZU) {
    serit.tozSayisi++;
    const yan = (Math.random() - 0.5) * 2; // -1 ile 1 arası
    tozEkle(
      oyuncu.satir + 0.5 - suren.yon.satir * 0.4 + suren.yon.sutun * yan * 0.25,
      oyuncu.sutun + 0.5 - suren.yon.sutun * 0.4 + suren.yon.satir * yan * 0.25,
      suren.yon.sutun * yan * 1.2,
      suren.yon.satir * yan * 1.2,
      zaman
    );
  }
}

// Konum kare, hız kare/saniye cinsinden. Pencere boyutu değişse de bozulmaz.
function tozEkle(satir, sutun, satirHizi, sutunHizi, zaman) {
  const boy = TOZ_BOYU * (0.6 + 0.4 * Math.random());
  tozlar.push({ satir, sutun, satirHizi, sutunHizi, boy, zaman });
}

// Her yol karesine, topa uzaklığına göre bir aydınlanma zamanı verir
function dalgayiBaslat(zaman) {
  const kareler = [];
  harita.forEach((satirDizisi, satir) =>
    satirDizisi.forEach((deger, sutun) => {
      if (deger === DUVAR) return;
      const uzaklik = Math.hypot(satir - oyuncu.satir, sutun - oyuncu.sutun);
      kareler.push({ satir, sutun, uzaklik, tozlandi: false });
    })
  );
  const enUzak = Math.max(...kareler.map((k) => k.uzaklik));
  for (const k of kareler) k.zaman = zaman + (k.uzaklik / enUzak) * DALGA_YAYILMA_SURESI;
  dalga = { kareler, bitis: zaman + DALGA_YAYILMA_SURESI + DALGA_AYDINLANMA_SURESI };
}

// Efektleri ilerletir, sönenleri siler
function efektleriIlerlet(zaman) {
  if (dalga) {
    for (const k of dalga.kareler) {
      if (k.tozlandi || zaman < k.zaman) continue;
      k.tozlandi = true;
      const sayi = 1 + Math.floor(Math.random() * DALGA_TOZU_EN_COK);
      for (let i = 0; i < sayi; i++) {
        const satir = k.satir + 0.2 + 0.5 * Math.random();
        const sutun = k.sutun + 0.15 + 0.7 * Math.random();
        tozEkle(satir, sutun, -1.5 - Math.random(), 0, zaman); // yukarı süzülür
      }
    }
    if (zaman >= dalga.bitis) dalga = null;
  }
  iz = iz.filter((serit) => zaman - serit.son.zaman < IZ_SURESI);
  tozlar = tozlar.filter((toz) => zaman - toz.zaman < TOZ_OMRU);
}

// --- Animasyon döngüsü ---

function animasyonuBaslat() {
  // Önceki kaymanın izi veya tozu hâlâ sönüyorsa döngü zaten çalışıyordur
  if (animasyonId !== null) return;
  oncekiZaman = null;
  animasyonId = requestAnimationFrame(animasyonKaresi);
}

function animasyonuDurdur() {
  if (sarsinti) sarsinti.cancel();
  cancelAnimationFrame(animasyonId);
  animasyonId = null;
  iz = [];
  tozlar = [];
  dalga = null;
}

// Tarayıcı bunu her ekran yenilemesinde çağırır; zaman milisaniyedir
function animasyonKaresi(zaman) {
  // İlk karede önceki zaman yoktur, geçen süre 0 sayılır
  const onceki = oncekiZaman === null ? zaman : oncekiZaman;
  oncekiZaman = zaman;

  if (kayma) {
    const suren = kayma; // ilerletince yerine yeni kayma geçmiş olabilir
    const carpma = kaymayiIlerlet((zaman - onceki) / 1000);
    izeEkle(suren, onceki, zaman);
    if (carpma) carpmaHissiVer(carpma);
  }
  if (bitti && !gecis) {
    hedefiDegerlendir();
    dalgayiBaslat(zaman);
    gecisiBaslat();
  }
  efektleriIlerlet(zaman);
  ciz();

  // Top dursa da efektler sönene kadar devam et
  const devam = kayma || dalga || iz.length > 0 || tozlar.length > 0;
  animasyonId = devam ? requestAnimationFrame(animasyonKaresi) : null;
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

// 1. aşama: haritada bitiş dalgası yayılır, sonunda eski harita söner
function gecisiBaslat() {
  gecis = {
    asama: "dalga",
    zamanlayicilar: [
      // Genelde çoktan hazırdır (arkadaHazirla); değilse dalga bitince üret
      setTimeout(siradakiniHazirla, DALGA_YAYILMA_SURESI + DALGA_AYDINLANMA_SURESI),
      setTimeout(yeniSeviyeyiGoster, BITIS_SURESI),
    ],
    efektler: [
      document.getElementById("tahta").animate([{ opacity: 1 }, { opacity: 0 }], {
        delay: BITIS_SURESI - ESKI_HARITA_SONME_SURESI,
        duration: ESKI_HARITA_SONME_SURESI,
        fill: "forwards",
      }),
    ],
  };
}

// Sonraki leveli üreten işçi (Web Worker): ayrı bir iş parçacığında çalışır,
// bu yüzden oyunu dondurmaz. Dosyadan açılan sayfada işçi ayrı bir dosyadan
// yüklenemez; kodunu ureticiKur ve cozucuKur fonksiyonlarının metninden
// oluşturuyoruz. Hedefi önceden hesaplanmamış levellerin hedefini de bulur.
function isciyiKur() {
  try {
    const kod = `
      const uret = (${ureticiKur})();
      const cozucu = (${cozucuKur})();
      onmessage = ({ data: { no, hazirHedef } }) => {
        const seviye = uret(no);
        seviye.hedef = hazirHedef || cozucu.hizliHedef(seviye);
        postMessage({ no, seviye });
      };
    `;
    isci = new Worker(URL.createObjectURL(new Blob([kod])));
    isci.onmessage = ({ data }) => {
      if (data.no === seviyeNo + 1) hazirSeviye = data;
    };
    isci.onerror = () => (isci = null);
  } catch {
    isci = null; // desteklenmiyorsa level geçiş sırasında üretilir
  }
}

function arkadaHazirla(no) {
  if (!isci || no <= SEVIYELER.length) return;
  const hazirHedef = HEDEFLER[no - 1];
  isci.postMessage({ no, hazirHedef: hazirHedef && hazirHedef.cozum.length });
}

function siradakiniHazirla() {
  const no = seviyeNo + 1;
  if (hazirSeviye && hazirSeviye.no === no) return;
  hazirSeviye = { no, seviye: seviyeyiGetir(no) };
}

// Üstteki sayı: eskisi yukarı kayıp çıkar, yenisi alttan gelir
function sayiyiKaydir(eskiNo) {
  const eski = document.getElementById("eskiSayi");
  const yeni = document.getElementById("yeniSayi");
  eski.textContent = eskiNo;
  const sure = { duration: HARITA_GELIS_SURESI, easing: "ease-in-out" };
  return [
    eski.animate([{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }], sure),
    yeni.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], sure),
    // 9'dan 10'a geçerken yazı bir anda yana atlamasın
    document
      .getElementById("seviyeSayisi")
      .animate([{ width: eski.offsetWidth + "px" }, { width: yeni.offsetWidth + "px" }], sure),
  ];
}

// 2. aşama: yeni level yumuşakça belirir
function yeniSeviyeyiGoster() {
  seviyeyiAc(seviyeNo + 1); // içinde gecisiBitir() 1. aşamayı temizler
  gecis = {
    asama: "harita",
    zamanlayicilar: [
      setTimeout(gecisiBitir, HARITA_GELIS_SURESI),
    ],
    efektler: [
      ...sayiyiKaydir(seviyeNo - 1),
      document.getElementById("tahta").animate(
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
  document.getElementById("eskiSayi").textContent = "";
  gecis = null;
}

// Space / Enter: içinde bulunulan aşamayı hemen bitirir
function gecisiHizlandir() {
  if (gecis.asama === "dalga") yeniSeviyeyiGoster();
  else gecisiBitir();
}

// --- Klavye, parmak, buton ve pencere ---

// Klavye de parmak da topu buradan yönlendirir; tuş hafızası ikisinde de aynıdır
function yonVer(yon) {
  if (gecis) return; // level geçişinde yön verilmez
  if (hareketEt(yon)) animasyonuBaslat();
}

// --- Tema ---

// "#7fa3bf" -> [127, 163, 191]
function renkSayilari(renk) {
  return [1, 3, 5].map((i) => parseInt(renk.slice(i, i + 2), 16));
}

// İki rengi karıştırır. oran 0 ise ilk renk, 1 ise ikinci renk
function karistir(a, b, oran) {
  const [x, y] = [renkSayilari(a), renkSayilari(b)];
  const karisim = x.map((k, i) => Math.round(k + (y[i] - k) * oran));
  return "#" + karisim.map((k) => k.toString(16).padStart(2, "0")).join("");
}

function saydam(renk, guc) {
  return `rgba(${renkSayilari(renk).join(", ")}, ${guc})`;
}

// Renkleri CSS'e aktarır: { yazi: "#fff" } -> --yazi
function cssRenkleri(renkler) {
  for (const [ad, renk] of Object.entries(renkler)) {
    document.documentElement.style.setProperty("--" + ad, renk);
  }
}

// Sayfanın renkleri CSS'teki transition ile yumuşakça değişir,
// tahta da yeni renkleriyle belirir
function temayiUygula(no) {
  const secilen = TEMALAR[(no - 1) % TEMALAR.length];
  tema = {
    ...secilen,
    yolKenari: karistir(secilen.yol, secilen.arkaplan, 0.55),
    yazi: karistir(secilen.boyali, "#ffffff", YAZI_ACIKLIGI),
    isik: karistir(secilen.boyali, "#ffffff", ISIK_ACIKLIGI),
  };
  cssRenkleri(tema);
}

function seviyeyiAc(no) {
  gecisiBitir();
  animasyonuDurdur();
  seviyeNo = no;
  seviye = seviyeyiGetir(no);
  hedef = hedefiBul(no);
  seviyeyiKaydet(no);
  temayiUygula(no);
  yenidenBaslat();
  boyutlandir(); // haritanın boyutu ve şekli değişti
  ciz();
  document.getElementById("yeniSayi").textContent = no;
  arkadaHazirla(no + 1);
}

function ikonuDondur() {
  const ikon = document.querySelector("#yeniden svg");
  ikon.getAnimations().forEach((donus) => donus.cancel()); // art arda basılırsa baştan
  ikon.animate([{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], {
    duration: IKON_DONUS_SURESI,
    easing: "ease-in-out",
  });
}

function bolumuYenidenBaslat() {
  ikonuDondur();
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
    if (!olay.repeat) bolumuYenidenBaslat();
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
  if (!olay.repeat) yonVer(yon);
});

// Ekrandaki parmak: { id, x, y, yon }. x ve y yönün ölçüldüğü noktadır,
// yon bu dokunuşta en son verilen yöndür.
let parmak = null;

document.addEventListener("pointerdown", (olay) => {
  if (olay.pointerType === "mouse" || parmak) return; // ikinci parmağı yok say
  if (olay.target.closest("#yeniden")) return; // butona basmak topu oynatmasın
  parmak = { id: olay.pointerId, x: olay.clientX, y: olay.clientY, yon: null };
});

function parmakIlerledi(olay) {
  if (!parmak || olay.pointerId !== parmak.id) return;
  const dx = olay.clientX - parmak.x;
  const dy = olay.clientY - parmak.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < KAYDIRMA_MESAFESI) return;

  const yatay = Math.abs(dx) > Math.abs(dy);
  const yon = yatay ? (dx > 0 ? SAG : SOL) : dy > 0 ? ASAGI : YUKARI;

  // Ölçmeye buradan devam et; parmak kalkmadan dönerse yeni yön de algılanır
  parmak.x = olay.clientX;
  parmak.y = olay.clientY;
  if (yon === parmak.yon) return; // aynı yönde uzun kaydırma tek hamledir
  parmak.yon = yon;
  yonVer(yon);
}

function parmakKalkti(olay) {
  if (parmak && olay.pointerId === parmak.id) parmak = null;
}

document.addEventListener("pointermove", parmakIlerledi);
document.addEventListener("pointerup", (olay) => {
  parmakIlerledi(olay); // çok hızlı kaydırmada son hareket burada gelebilir
  parmakKalkti(olay);
});
document.addEventListener("pointercancel", parmakKalkti);

// CSS'teki touch-action çoğu telefonda yeter; eski iPhone'larda sayfanın
// lastik gibi kaymasını bu engeller
document.addEventListener("touchmove", (olay) => olay.preventDefault(), { passive: false });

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
isciyiKur();
seviyeyiAc(kayitliSeviye());

// En sonda: açılışta renkler hemen yerinde olsun, yalnızca sonraki tema
// değişiklikleri yumuşak geçsin
document.documentElement.style.setProperty("--temaGecisi", TEMA_GECIS_SURESI + "ms");
