// Kayma süresi (milisaniye). Kısa kaymalarda hız hep aynıdır, uzun kaymalarda
// top daha hızlı gider: 1 kare 45, 5 kare 167, 8 kare 194, 12 kare 230.
// Bir kaymanın içinde hız değişmez.
const EN_KISA_KAYMA = 45;
const KARE_SURESI = 33.4; // KISA_KAYMA'ya kadar kare başına
const KISA_KAYMA = 5; // kare
const EK_KARE_SURESI = 9; // KISA_KAYMA'dan sonraki her kare için

const TOP_YARICAPI = 0.37; // kare; büyütüp küçültmek için bunu değiştir

// Top duvara çarpınca ezilir, hafif esner, sonra küreye döner
const EZILME_SURESI = 130; // milisaniye
const EZILME_GUCU = 0.25; // çarptığı yönde en çok ne kadar kısalır

// Level geçişi (milisaniye), toplam yaklaşık 1,8 saniye: bitiş dalgası yayılır,
// dolu tahta biraz durur, söner; yenisi belirirken üstteki sayı da döner
const DALGA_YAYILMA_SURESI = 420; // en uzak kareye varması
const DALGA_AYDINLANMA_SURESI = 200; // bir karenin aydınlanıp sönmesi
const DOLU_TAHTA_BEKLEMESI = 400;
const ESKI_TAHTA_SONME_SURESI = 250;
const TAHTA_BELIRME_SURESI = 450; // "Devam et" deyince de aynı
const TAHTA_BELIRME_BOYU = 0.96; // belirirken bu boydan 1'e büyür
const TEMA_GECIS_SURESI = 300; // yeni level oynanmaya başlamadan bitsin: bütün sayfayı boyatır

// Giriş ekranı ile oyun arası (milisaniye)
const GIRIS_SONME_SURESI = 350; // Oyna / Devam et
const GERI_TAHTA_SONME_SURESI = 300; // geri tuşu: önce tahta söner...
const GIRIS_BELIRME_SURESI = 350; // ...sonra giriş ekranı gelir

// Kaydırma
const ILK_YON_MESAFESI = 36; // piksel; parmak dokunduktan sonra ilk yön
const YON_DEGISTIRME_MESAFESI = 44; // piksel; parmak kalkmadan yeni yön
const YON_PENCERESI = 90; // yön, parmağın son bu kadarlık hareketinden bulunur (milisaniye)
const YAVAS_PARMAK = 340; // saniyede piksel; daha yavaş hareket yön değiştirmez
const YON_NETLIGI = 1.7; // bir eksen diğerinin en az bu katı değilse çapraz sayılır
const EN_AZ_DONUS = 30; // derece; önceki yönün eğik devamı yeni yön sayılmasın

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

// İpucu oku
const IPUCU_HIZI = 1.6; // ipucu uçlarının akış hızı (saniyede kare)
const IPUCU_ARALIGI = 0.65; // uçların arası (kare)
const IPUCU_UZUNLUGU = 2.5; // uçlar topun en çok bu kadar önüne gider (kare)

// Topun arkasındaki iz
const IZ_SURESI = 250; // sönme süresi (milisaniye)
const IZ_GUCU = 0.6; // topun hemen arkasındaki saydamlık (0 ile 1 arası)
const IZ_GENISLIGI = 0.7; // topun yanındaki genişlik (kare)
const IZ_TOZU = 1; // geçilen her karede kaç toz

// Level bitince topun durduğu yerden yayılan dalga
const DALGA_GUCU = 0.32; // aydınlanmanın saydamlığı
const DALGA_TOZU_EN_COK = 2; // kare başına 1 ile bu sayı arasında toz

// Toz: küçük kare parçacıklar
const TOZ_OMRU = 250; // milisaniye
const TOZ_BOYU = 0.09; // en büyük tozun kenarı (kare)
const TOZ_GUCU = 0.75;

// Telefon
const TITRESIM_SURESI = 10; // top duvara çarpınca (milisaniye)
const DIK_EKRAN_PAYI = 0.4; // dik ekranda haritanın kenarındaki boşluk (kare)

// Haritadaki sayıların anlamları
const BOS = 0;    // boyanmamış yol
const DUVAR = 1;
const BOYALI = 2; // boyanmış yol

// localStorage'daki adlar
const KAYIT_ADI = "boyama-oyunu-seviye"; // kalınan level
const TUTTURULAN_KAYIT_ADI = "boyama-oyunu-tutturulan"; // hedefi tutturulan leveller: [3, 7, ...]
const IPUCU_KAYIT_ADI = "boyama-oyunu-ipucu"; // ipucu hakkı kullanılan son level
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
let carpma = null; // son çarpma: { yon, zaman }, topun ezilmesi için
let siradakiYon; // kayarken basılan son yön, yoksa null

// Animasyon döngüsünün durumu
let animasyonId = null; // döngü çalışmıyorsa null
let kareZamani = 0; // çizilen ekran karesinin zamanı

// Level geçişi sürüyorsa { asama, zamanlayicilar, efektler }, yoksa null.
// asama: "dalga" (eski level ekranda) veya "harita" (yeni level beliriyor)
let gecis = null;
const hazirSeviyeler = new Map(); // no -> önceden üretilen level (işçi üretirken null)
const cozucu = cozucuKur();
let isci = null; // sonraki leveli arka planda üreten Web Worker

// Topun izi ve tozlar. Nesneler baştan bir kez oluşturulur, eskiyen yeniden
// kullanılır: kayarken bellek ayrılırsa tarayıcı onu toplamak için duraklar.
let iz = Array.from({ length: 8 }, () => ({ sonZaman: -Infinity })); // her kayma düz bir şerit
let tozlar = Array.from({ length: 256 }, () => ({ zaman: -Infinity }));
let izSirasi = 0; // son kullanılan şerit
let tozSirasi = 0;
let efektBitisi = 0; // son iz veya tozun söneceği an
let dalga = null; // level bitiş dalgası (dalgayiBaslat)

// Her levelde bir ipucu hakkı vardır (İpucu bölümüne bak)
let ipucuYonu = null; // gösterilen okun yönü, ok yoksa null
let ipucuBekliyor = false; // top kayarken istendi, durunca hesaplanacak
let ipucuIstegi = null; // hesaplanan isteğin numarası; vazgeçilince null
let ipucuSayaci = 0;
let ipucuKullanilan = null; // hakkın kullanıldığı level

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
const OK_YONLERI = { "↑": YUKARI, "↓": ASAGI, "←": SOL, "→": SAG }; // cozucu.js'in okları

const canvas = document.getElementById("oyun");
const ctx = canvas.getContext("2d");
// Hazır resimler: level açılınca bir kez çizilir (resimleriHazirla), kayarken
// yalnızca kopyalanır
const zemin = document.createElement("canvas"); // boyanmamış harita
const boyaliZemin = document.createElement("canvas"); // aynı haritanın boyalı hali
const topResmi = document.createElement("canvas"); // top ve gölgesi, 2x2 kare
const izResmi = document.createElement("canvas"); // solda sönmüş, sağda taze iz
let kare; // bir karenin piksel boyutu, boyutlandir() hesaplar
let tema; // açık levelin renkleri, TEMALAR'dan biri

// --- Oyun mantığı (çizim yapmaz) ---

function yenidenBaslat() {
  // Her satırı ayrı kopyala; yoksa levelin ilk hali de boyanırdı
  harita = seviye.harita.map((satir) => [...satir]);
  oyuncu = { ...seviye.baslangic };
  harita[oyuncu.satir][oyuncu.sutun] = BOYALI;
  bitti = false;
  hamleSayisi = 0;
  kayma = null;
  carpma = null;
  siradakiYon = null;
}

// İlk leveller seviyeler.js'te hazır, sonrasını uretici.js üretir
function seviyeyiGetir(no) {
  if (hazirSeviyeler.get(no)) return hazirSeviyeler.get(no);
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

// zaman: kaymanın başladığı an (milisaniye).
// Top duruyorsa kaymayı başlatır, kayıyorsa yönü hafızaya alır.
// Yeni bir kayma başladıysa true döndürür.
function hareketEt(yon, zaman) {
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
  kayma = { yon, mesafe, baslangic: { ...oyuncu }, sure: kaymaSuresi(mesafe), baslama: zaman, boyanan: 0, gidilen: 0 };
  return true;
}

function kaymaSuresi(mesafe) {
  const kisa = Math.min(mesafe, KISA_KAYMA);
  return Math.max(EN_KISA_KAYMA, kisa * KARE_SURESI + (mesafe - kisa) * EK_KARE_SURESI);
}

// Topu verilen anda olması gereken yere koyar. Duvara vardıysa true döndürür.
function kaymayiIlerlet(zaman) {
  const { yon, mesafe, baslangic, sure, baslama } = kayma;

  // Hız kayma boyunca sabittir: top hemen kalkar, duvara yavaşlamadan çarpar
  const oran = Math.min(1, Math.max(0, (zaman - baslama) / sure));
  const durdu = oran === 1;
  const gidilen = mesafe * oran;
  oyuncu.satir = baslangic.satir + yon.satir * gidilen;
  oyuncu.sutun = baslangic.sutun + yon.sutun * gidilen;

  kayma.gidilen = gidilen;

  // Topun tamamen yerleştiği kareleri boya; girmekte olduğu karenin geçilen
  // kısmını boyaUcunuCiz gösterir. Yavaş ekranda top bir adımda birkaç kare
  // geçebilir; döngü sayesinde hiçbiri atlanmaz.
  while (kayma.boyanan < Math.floor(gidilen)) {
    kayma.boyanan++;
    const satir = baslangic.satir + yon.satir * kayma.boyanan;
    const sutun = baslangic.sutun + yon.sutun * kayma.boyanan;
    harita[satir][sutun] = BOYALI;
  }

  if (durdu) {
    kayma = null;
    bitti = kazandiMi();
  }
  return durdu;
}

// Hafızadaki yönü boşaltır ve verilen andan başlayarak o yöne kayar.
// Bölüm bittiyse hareketEt hiçbir şey yapmaz.
function hafizadakiYoneKay(zaman) {
  const yon = siradakiYon;
  siradakiYon = null;
  if (yon) hareketEt(yon, zaman);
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

  canvas.width = harita[0].length * kare;
  canvas.height = harita.length * kare;
  canvas.style.width = canvas.width / yogunluk + "px";
  canvas.style.height = canvas.height / yogunluk + "px";

  // Sayaç, haritanın görünen alt kenarının hemen altında dursun
  const altKenar = (canvas.height - kare) / yogunluk;
  document.getElementById("sayac").style.top = altKenar + "px";

  resimleriHazirla();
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
function cizgilerinYolu() {
  const kalinlik = Math.max(1, Math.round(kare * 0.025));
  const kayma = Math.floor(kalinlik / 2); // çizgi iki karenin tam arasında dursun
  const yolMu = (satir, sutun) => harita[satir][sutun] !== DUVAR;

  const cizgiler = new Path2D();
  for (let satir = 1; satir < harita.length; satir++) {
    for (let sutun = 1; sutun < harita[0].length; sutun++) {
      if (!yolMu(satir, sutun)) continue;
      const x = sutun * kare;
      const y = satir * kare;
      if (yolMu(satir, sutun - 1)) cizgiler.rect(x - kayma, y, kalinlik, kare);
      if (yolMu(satir - 1, sutun)) cizgiler.rect(x, y - kayma, kare, kalinlik);
    }
  }
  return cizgiler;
}

function resimleriHazirla() {
  const yol = karelerinYolu((deger) => deger !== DUVAR);
  const cizgiler = cizgilerinYolu();
  zeminiHazirla(yol, cizgiler);

  boyaliZemin.width = canvas.width;
  boyaliZemin.height = canvas.height;
  const b = boyaliZemin.getContext("2d");
  b.fillStyle = tema.boyali;
  b.fill(yol);
  b.fillStyle = RENKLER.cizgi;
  b.fill(cizgiler);

  topuHazirla();
  iziHazirla();
}

function zeminiHazirla(yol, cizgiler) {
  zemin.width = canvas.width;
  zemin.height = canvas.height;
  const z = zemin.getContext("2d");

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
  z.fillStyle = RENKLER.cizgi;
  z.fill(cizgiler);
}

function haritayiCiz() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(zemin, 0, 0);
  for (let satir = 1; satir < harita.length - 1; satir++) {
    for (let sutun = 1; sutun < harita[0].length - 1; sutun++) {
      if (harita[satir][sutun] !== BOYALI) continue;
      const x = sutun * kare;
      const y = satir * kare;
      ctx.drawImage(boyaliZemin, x, y, kare, kare, x, y, kare, kare);
    }
  }
}

// Boya topla birlikte aksın: girilen karenin yalnızca topun önüne kadar olan
// kısmı boyanır. Kare bir anda boyansaydı hareket kare kare ilerler görünürdü.
function boyaUcunuCiz() {
  if (!kayma) return;
  const { yon, baslangic, boyanan, gidilen } = kayma;
  const dolu = (gidilen - boyanan) * kare;
  if (dolu <= 0) return;
  const satir = baslangic.satir + yon.satir * (boyanan + 1);
  const sutun = baslangic.sutun + yon.sutun * (boyanan + 1);
  if (harita[satir][sutun] === BOYALI) return;
  const en = yon.sutun ? dolu : kare;
  const boy = yon.satir ? dolu : kare;
  // Sola ve yukarı giderken karenin sağından ve altından dolmaya başlar
  const x = sutun * kare + (yon.sutun < 0 ? kare - dolu : 0);
  const y = satir * kare + (yon.satir < 0 ? kare - dolu : 0);
  ctx.drawImage(boyaliZemin, x, y, en, boy, x, y, en, boy);
}

// Bir andan bu yana ne kadar sönmüş? 1: yeni, 0: tamamen söndü
function tazelik(zaman, sure) {
  return Math.max(0, 1 - (kareZamani - zaman) / sure);
}

// İz solda (sönmüş uç) ince ve saydam, sağda (taze uç) geniş ve belirgindir
function iziHazirla() {
  izResmi.width = 256;
  izResmi.height = Math.ceil(IZ_GENISLIGI * kare);
  const z = izResmi.getContext("2d");
  const { width, height } = izResmi;
  const gecisRengi = z.createLinearGradient(0, 0, width, 0);
  gecisRengi.addColorStop(0, saydam(tema.isik, 0));
  gecisRengi.addColorStop(1, saydam(tema.isik, IZ_GUCU));
  z.fillStyle = gecisRengi;
  z.beginPath();
  z.moveTo(0, height / 2);
  z.lineTo(width, 0);
  z.lineTo(width, height);
  z.fill();
}

// Her şerit için izResmi'nin iki ucun tazeliği arasında kalan parçası,
// şeridin yönüne döndürülüp boyuna uzatılarak kopyalanır
function iziCiz() {
  const sonmeAni = kareZamani - IZ_SURESI;
  for (const serit of iz) {
    if (serit.sonZaman <= sonmeAni) continue;
    const { basSatir, basSutun, basZaman, sonSatir, sonSutun, sonZaman } = serit;

    // Şeridin tamamen sönmüş kısmını atla
    const sure = sonZaman - basZaman;
    const atla = sure > 0 ? Math.max(0, (sonmeAni - basZaman) / sure) : 0;
    const x = (basSutun + (sonSutun - basSutun) * atla + 0.5) * kare;
    const y = (basSatir + (sonSatir - basSatir) * atla + 0.5) * kare;
    const dx = (sonSutun + 0.5) * kare - x;
    const dy = (sonSatir + 0.5) * kare - y;
    const uzunluk = Math.abs(dx) + Math.abs(dy); // şerit hep yatay ya da dikey
    if (uzunluk < 1) continue;

    const { width, height } = izResmi;
    const sol = tazelik(Math.max(basZaman, sonmeAni), IZ_SURESI) * width;
    const sag = tazelik(sonZaman, IZ_SURESI) * width;
    ctx.setTransform(dx / uzunluk, dy / uzunluk, -dy / uzunluk, dx / uzunluk, x, y);
    ctx.drawImage(izResmi, sol, 0, sag - sol, height, 0, -height / 2, uzunluk, height);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// Dalganın ulaştığı kareler kısa süre aydınlanıp söner
function dalgayiCiz() {
  if (!dalga) return;
  ctx.fillStyle = tema.isik;
  for (const { satir, sutun, zaman } of dalga.kareler) {
    const oran = (kareZamani - zaman) / DALGA_AYDINLANMA_SURESI;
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
    if (guc === 0) continue;
    const saniye = (kareZamani - toz.zaman) / 1000;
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

// Top ve gölgesi topResmi'nin ortasına çizilir
function topuHazirla() {
  topResmi.width = 2 * kare;
  topResmi.height = 2 * kare;
  const z = topResmi.getContext("2d");
  const x = kare;
  const y = kare;
  const r = kare * TOP_YARICAPI;
  const daire = (dx, dy, yaricap) => {
    z.beginPath();
    z.arc(dx, dy, yaricap, 0, Math.PI * 2);
    z.fill();
  };

  // Zemine düşen gölge: ışık sol üstten geldiği için sağ altta
  const gx = x + r * 0.28;
  const gy = y + r * 0.34;
  const golge = z.createRadialGradient(gx, gy, r * 0.55, gx, gy, r * 1.15);
  golge.addColorStop(0, RENKLER.topGolgesi);
  golge.addColorStop(1, "rgba(0, 0, 0, 0)");
  z.fillStyle = golge;
  daire(gx, gy, r * 1.15);

  // Küre: ışığın vurduğu noktadan uzaklaştıkça koyulaşır
  const ix = x - r * 0.38;
  const iy = y - r * 0.42;
  const govde = z.createRadialGradient(ix, iy, 0, ix, iy, r * 1.57);
  govde.addColorStop(0, RENKLER.topIsik);
  govde.addColorStop(0.4, RENKLER.topOrta);
  govde.addColorStop(0.78, RENKLER.topKoyu);
  govde.addColorStop(1, RENKLER.topKenar);
  z.fillStyle = govde;
  daire(x, y, r);

  // Küçük, net parlama: hafif eğik bir elips
  z.beginPath();
  z.ellipse(ix, iy, r * 0.13, r * 0.085, -Math.PI / 4, 0, Math.PI * 2);
  z.fillStyle = RENKLER.topParlama;
  z.fill();
}

// Konum piksele yuvarlanmaz; yuvarlansaydı top titreyerek ilerlerdi
function topuCiz() {
  const x = (oyuncu.sutun + 0.5) * kare;
  const y = (oyuncu.satir + 0.5) * kare;
  const oran = carpma && !kayma ? (kareZamani - carpma.zaman) / EZILME_SURESI : 1;
  if (oran < 0 || oran >= 1) {
    ctx.drawImage(topResmi, x - kare, y - kare);
    return;
  }

  // Önce ezilir (artı), sonra hafif uzar (eksi), sonunda sıfıra iner
  const ezilme = EZILME_GUCU * 1.6 * Math.sin(2 * Math.PI * oran) * (1 - oran) ** 1.5;
  const { yon } = carpma;
  const boyuna = 1 - ezilme;
  const enine = 1 + ezilme * 0.5;
  const kayik = Math.max(0, ezilme) * TOP_YARICAPI * kare; // duvara dayalı kalsın
  const enX = yon.sutun ? boyuna : enine;
  const enY = yon.satir ? boyuna : enine;
  ctx.setTransform(enX, 0, 0, enY, x + yon.sutun * kayik, y + yon.satir * kayik);
  ctx.drawImage(topResmi, -kare, -kare);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function ciz() {
  haritayiCiz();
  boyaUcunuCiz();
  dalgayiCiz();
  iziCiz();
  topuCiz(); // top haritanın üstünde görünsün diye sonra çizilir
  tozlariCiz();
  ipucuCiz();
  sayaciYaz();
}

// Topun önünden gidilecek yöne doğru akan ince uçlar
function ipucuCiz() {
  if (!ipucuYonu) return;
  const { satir, sutun } = ipucuYonu;

  // Kısa yolda uçlar duvarı geçmesin
  let mesafe = 0;
  while (
    harita[oyuncu.satir + satir * (mesafe + 1)][oyuncu.sutun + sutun * (mesafe + 1)] !== DUVAR
  ) {
    mesafe++;
  }
  const bas = TOP_YARICAPI + 0.12; // topun hemen önü (kare)
  const son = Math.min(mesafe + 0.3, IPUCU_UZUNLUGU);
  const en = 0.2 * kare; // ucun yarı genişliği
  const boy = 0.17 * kare;

  // Sağa bakan uçlar çizilir, sonra ipucunun yönüne döndürülür
  ctx.save();
  ctx.translate((oyuncu.sutun + 0.5) * kare, (oyuncu.satir + 0.5) * kare);
  ctx.transform(sutun, satir, -satir, sutun, 0, 0);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(1.5, 0.06 * kare);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Uçlar topun önünde belirir, uzaklaştıkça söner
  const kayik = ((kareZamani / 1000) * IPUCU_HIZI) % IPUCU_ARALIGI;
  for (let yer = bas + kayik; yer < son; yer += IPUCU_ARALIGI) {
    const belirme = Math.min(1, (yer - bas) / 0.35);
    const sonme = Math.min(1, (son - yer) / 0.6);
    ctx.globalAlpha = 0.95 * belirme * sonme;
    const x = yer * kare;
    ctx.beginPath();
    ctx.moveTo(x - boy, -en);
    ctx.lineTo(x, 0);
    ctx.lineTo(x - boy, en);
    ctx.stroke();
  }
  ctx.restore();
}

// Yalnızca bir şey değiştiyse yazar. Aynısını yazmak bile tarayıcıya sayfa
// düzenini yeniden hesaplatır; her karede olursa top kayarken kareler atlanır.
const yazilan = { hamle: null, hedef: null, tuttu: null };
const hamleYazisi = document.getElementById("hamleSayisi");
const hedefYazisi = document.getElementById("hedefSayisi");
const hedefKutusu = document.getElementById("hedef");
function sayaciYaz() {
  const tuttu = hedefTuttuMu();
  if (yazilan.hamle !== hamleSayisi) hamleYazisi.textContent = yazilan.hamle = hamleSayisi;
  if (yazilan.hedef !== hedef) hedefYazisi.textContent = yazilan.hedef = hedef;
  if (yazilan.tuttu !== tuttu) hedefKutusu.classList.toggle("tuttu", (yazilan.tuttu = tuttu));
}

// --- Efektler: iz, toz, dalga ---

// Top bu adımda ilerledi: sürdürdüğü şeridi uzat, yeni kaymaysa yeni şerit aç
function izeEkle(suren, zaman) {
  let serit = iz[izSirasi];
  if (serit.kayma !== suren) {
    izSirasi = (izSirasi + 1) % iz.length;
    serit = iz[izSirasi];
    serit.kayma = suren;
    serit.basSatir = suren.baslangic.satir;
    serit.basSutun = suren.baslangic.sutun;
    serit.basZaman = suren.baslama;
    serit.tozSayisi = 0;
  }
  serit.sonSatir = oyuncu.satir;
  serit.sonSutun = oyuncu.sutun;
  serit.sonZaman = zaman;
  efektBitisi = Math.max(efektBitisi, zaman + IZ_SURESI);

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
  tozSirasi = (tozSirasi + 1) % tozlar.length;
  const toz = tozlar[tozSirasi]; // en eskisinin yerine geçer
  toz.satir = satir;
  toz.sutun = sutun;
  toz.satirHizi = satirHizi;
  toz.sutunHizi = sutunHizi;
  toz.boy = TOZ_BOYU * (0.6 + 0.4 * Math.random());
  toz.zaman = zaman;
  efektBitisi = Math.max(efektBitisi, zaman + TOZ_OMRU);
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

// Dalganın ulaştığı karelerden toz kaldırır, bitince dalgayı siler
function dalgayiIlerlet(zaman) {
  if (!dalga) return;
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

// --- Animasyon döngüsü ---

function animasyonuBaslat() {
  // Önceki kaymanın izi veya tozu hâlâ sönüyorsa döngü zaten çalışıyordur
  // Giriş ekranı oyunu örterken çizme; girisiKapat yeniden başlatır
  if (animasyonId !== null || girisAcikMi()) return;
  animasyonId = requestAnimationFrame(animasyonKaresi);
}

function animasyonuDurdur() {
  cancelAnimationFrame(animasyonId);
  animasyonId = null;
  for (const serit of iz) serit.sonZaman = -Infinity;
  for (const toz of tozlar) toz.zaman = -Infinity;
  efektBitisi = 0;
  dalga = null;
}

// Tarayıcı bunu her ekran yenilemesinde çağırır; zaman milisaniyedir
function animasyonKaresi(zaman) {
  kareZamani = zaman;

  // Bir kayma iki ekran karesinin arasında biterse sıradaki tam o anda başlamış
  // sayılır; böylece art arda kaymalarda duvarda hiç süre kaybolmaz
  while (kayma) {
    const suren = kayma;
    const bitis = suren.baslama + suren.sure;
    const durdu = kaymayiIlerlet(zaman);
    izeEkle(suren, Math.max(suren.baslama, Math.min(zaman, bitis)));
    if (!durdu) break;
    carpma = { yon: suren.yon, zaman: bitis };
    efektBitisi = Math.max(efektBitisi, bitis + EZILME_SURESI);
    titret();
    hafizadakiYoneKay(bitis);
  }
  if (ipucuBekliyor && !kayma && !bitti) ipucuHesapla();
  // Geri tuşuna basıldıysa sonraki leveli oyunuDurdur açar
  if (bitti && !gecis && !girisAcikMi()) {
    hedefiDegerlendir();
    dalgayiBaslat(zaman);
    gecisiBaslat();
  }
  dalgayiIlerlet(zaman);
  ciz();

  // Top dursa da efektler sönene kadar devam et
  const devam = kayma || dalga || ipucuYonu || zaman < efektBitisi;
  animasyonId = devam ? requestAnimationFrame(animasyonKaresi) : null;
}

// Yalnızca dokunmatikte ve ilk dokunuştan sonra. Tarayıcı, sayfaya hiç
// dokunulmadan istenen titreşimi engeller ve her seferinde konsola hata yazar.
let dokunuldu = false;
const titresimDugmesi = titresimDugmesiKur();
function titret() {
  if (titresimDugmesi) titresimDugmesi.click();
  else if (dokunuldu && navigator.vibrate) navigator.vibrate(TITRESIM_SURESI);
}

// iPhone'da navigator.vibrate yoktur ama açma kapama düğmesi (switch) her
// değiştiğinde telefon hafifçe titrer (iOS 17.4 - 26.4). Düğmeye değil
// etiketine tıklanır: Safari doğrudan input.click() ile titretmez.
// Gerekmiyorsa ya da desteklenmiyorsa null döndürür.
function titresimDugmesiKur() {
  if (navigator.vibrate || !navigator.maxTouchPoints) return null;
  if (!("switch" in HTMLInputElement.prototype)) return null;
  const etiket = document.createElement("label");
  etiket.style.display = "none"; // görünmez, yer kaplamaz, odak almaz
  const dugme = document.createElement("input");
  dugme.type = "checkbox";
  dugme.setAttribute("switch", "");
  etiket.append(dugme);
  document.body.append(etiket);
  return etiket;
}

// --- Level geçişi ---

// 1. aşama: haritada bitiş dalgası yayılır, dolu tahta durur ve söner
function gecisiBaslat() {
  const dalgaSonu = DALGA_YAYILMA_SURESI + DALGA_AYDINLANMA_SURESI;
  const sonmeBasi = dalgaSonu + DOLU_TAHTA_BEKLEMESI;
  ipucuVazgec();
  // Bir level önden üret: geçişte top durur, işçi oyunla işlemci yarışına girmez
  arkadaHazirla(seviyeNo + 2);
  gecis = {
    asama: "dalga",
    zamanlayicilar: [
      // Genelde çoktan hazırdır (arkadaHazirla); değilse dalga bitince üret
      setTimeout(siradakiniHazirla, dalgaSonu),
      setTimeout(yeniSeviyeyiGoster, sonmeBasi + ESKI_TAHTA_SONME_SURESI),
    ],
    efektler: [
      document.getElementById("tahta").animate([{ opacity: 1 }, { opacity: 0 }], {
        delay: sonmeBasi,
        duration: ESKI_TAHTA_SONME_SURESI,
        easing: "ease-in-out",
        fill: "forwards",
      }),
    ],
  };
}

// Sonraki leveli üreten işçi (Web Worker): ayrı bir iş parçacığında çalışır,
// bu yüzden oyunu dondurmaz. Dosyadan açılan sayfada işçi ayrı bir dosyadan
// yüklenemez; kodunu ureticiKur ve cozucuKur fonksiyonlarının metninden
// oluşturuyoruz. Hedefi önceden hesaplanmamış levellerin hedefini de bulur.
// İpucunu da o hesaplar; mesajlar tur alanıyla ayrılır: "seviye" veya "ipucu".
function isciyiKur() {
  try {
    const kod = `
      const uret = (${ureticiKur})();
      const cozucu = (${cozucuKur})();
      onmessage = ({ data }) => {
        if (data.tur === "ipucu") {
          const ok = cozucu.ipucuYonu(data.durum);
          postMessage({ tur: "ipucu", istek: data.istek, ok });
          return;
        }
        const { no, hazirHedef } = data;
        const seviye = uret(no);
        seviye.hedef = hazirHedef || cozucu.hizliHedef(seviye);
        postMessage({ tur: "seviye", no, seviye });
      };
    `;
    isci = new Worker(URL.createObjectURL(new Blob([kod])));
    isci.onmessage = ({ data }) => {
      if (data.tur === "ipucu") ipucuGoster(data.istek, data.ok);
      else hazirSeviyeler.set(data.no, data.seviye);
    };
    isci.onerror = () => {
      isci = null;
      if (ipucuIstegi !== null) ipucuHesapla(); // cevabı artık gelmez
    };
  } catch {
    isci = null; // desteklenmiyorsa level geçiş sırasında üretilir
  }
}

function arkadaHazirla(no) {
  if (!isci || no <= SEVIYELER.length || hazirSeviyeler.has(no)) return;
  hazirSeviyeler.set(no, null); // istendi, henüz gelmedi
  const hazirHedef = HEDEFLER[no - 1];
  isci.postMessage({ tur: "seviye", no, hazirHedef: hazirHedef && hazirHedef.cozum.length });
}

function siradakiniHazirla() {
  const no = seviyeNo + 1;
  if (!hazirSeviyeler.get(no)) hazirSeviyeler.set(no, seviyeyiGetir(no));
}

// Üstteki sayı: eskisi yukarı kayıp çıkar, yenisi alttan gelir
function sayiyiKaydir(eskiNo) {
  const eski = document.getElementById("eskiSayi");
  const yeni = document.getElementById("yeniSayi");
  eski.textContent = eskiNo;
  const sure = { duration: TAHTA_BELIRME_SURESI, easing: "ease-in-out" };
  return [
    eski.animate([{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }], sure),
    yeni.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], sure),
    // 9'dan 10'a geçerken yazı bir anda yana atlamasın
    document
      .getElementById("seviyeSayisi")
      .animate([{ width: eski.offsetWidth + "px" }, { width: yeni.offsetWidth + "px" }], sure),
  ];
}

// Tahta hafifçe büyüyerek görünür
function tahtayiBelirt() {
  return document.getElementById("tahta").animate(
    [
      { opacity: 0, transform: `scale(${TAHTA_BELIRME_BOYU})` },
      { opacity: 1, transform: "scale(1)" },
    ],
    { duration: TAHTA_BELIRME_SURESI, easing: "ease-out" }
  );
}

// 2. aşama: yeni level yumuşakça belirir
function yeniSeviyeyiGoster() {
  seviyeyiAc(seviyeNo + 1); // içinde gecisiBitir() 1. aşamayı temizler
  gecis = {
    asama: "harita",
    zamanlayicilar: [
      setTimeout(gecisiBitir, TAHTA_BELIRME_SURESI),
    ],
    efektler: [
      ...sayiyiKaydir(seviyeNo - 1),
      tahtayiBelirt(),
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

// --- İpucu ---

function ipucuIste() {
  if (gecis || bitti || ipucuKullanilan === seviyeNo) return;
  if (ipucuIstegi !== null) return; // zaten hesaplanıyor
  if (kayma) ipucuBekliyor = true; // top durunca animasyonKaresi hesaplatır
  else ipucuHesapla();
}

function ipucuHesapla() {
  ipucuBekliyor = false;
  ipucuIstegi = ++ipucuSayaci;
  const durum = { harita, baslangic: oyuncu };
  if (isci) isci.postMessage({ tur: "ipucu", istek: ipucuIstegi, durum });
  else ipucuGoster(ipucuIstegi, cozucu.ipucuYonu(durum));
}

// Hak ancak burada, ok gerçekten gösterilince biter
function ipucuGoster(istek, ok) {
  if (istek !== ipucuIstegi) return; // bu arada durum değişti, cevap eskidi
  ipucuIstegi = null;
  if (!ok) return;
  ipucuYonu = OK_YONLERI[ok];
  ipucuKullanilan = seviyeNo;
  kayitYaz(IPUCU_KAYIT_ADI, seviyeNo);
  ipucuIkonunuYenile();
  animasyonuBaslat();
}

// Oku kaldırır, bekleyen isteği geçersiz kılar
function ipucuVazgec() {
  ipucuYonu = null;
  ipucuBekliyor = false;
  ipucuIstegi = null;
}

function ipucuIkonunuYenile() {
  const bittiMi = ipucuKullanilan === seviyeNo;
  const ikon = document.getElementById("ipucu");
  ikon.setAttribute("aria-disabled", bittiMi);
  ikon.dataset.etiket = bittiMi ? "İpucu kullanıldı" : "İpucu";
}

// --- Klavye, parmak, buton ve pencere ---

// Klavye de parmak da topu buradan yönlendirir; tuş hafızası ikisinde de aynıdır
function yonVer(yon) {
  if (gecis || yardimAcikMi() || girisAcikMi()) return; // bunlar varken yön verilmez
  if (!hareketEt(yon, performance.now())) return;
  ipucuVazgec(); // top yer değiştirdi
  animasyonuBaslat();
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
  document.querySelector("meta[name=theme-color]").content = tema.arkaplan; // telefonun üst çubuğu
}

function seviyeyiAc(no) {
  gecisiBitir();
  animasyonuDurdur();
  ipucuVazgec();
  seviyeNo = no;
  seviye = seviyeyiGetir(no);
  for (const eski of hazirSeviyeler.keys()) if (eski <= no) hazirSeviyeler.delete(eski);
  hedef = hedefiBul(no);
  seviyeyiKaydet(no);
  temayiUygula(no);
  yenidenBaslat();
  boyutlandir(); // haritanın boyutu ve şekli değişti
  ciz();
  document.getElementById("yeniSayi").textContent = no;
  ipucuIkonunuYenile();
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
  ipucuVazgec();
  yenidenBaslat();
  ciz();
}

// Giriş ekranına döner. Level olduğu gibi bellekte kalır, "Devam et" sürdürür.
function giriseDon() {
  if (girisAcikMi()) return;
  parmak = null;
  siradakiYon = null; // süren kayma sönerken biter, ardından yenisi başlamaz
  oyundanGiriseGec(oyunuDurdur);
}

// Tahta görünmezken çağrılır: yarım iş bırakmadan oyunu durdurur
function oyunuDurdur() {
  if (kayma) kaymayiIlerlet(Infinity); // çok yavaş ekranda hâlâ sürüyorsa tamamla
  if (bitti) {
    hedefiDegerlendir(); // geçişte yapıldıysa tekrarı bir şey değiştirmez
    seviyeyiAc(seviyeNo + 1);
  }
  animasyonuDurdur();
  if (ipucuBekliyor) ipucuHesapla();
  ciz();
}

// Bütün kayıtları siler ve 1. leveli açar
function ilerlemeyiSil() {
  for (const ad of [KAYIT_ADI, TUTTURULAN_KAYIT_ADI, IPUCU_KAYIT_ADI, REKOR_KAYIT_ADI]) {
    try {
      localStorage.removeItem(ad);
    } catch {}
  }
  ipucuKullanilan = null;
  seviyeyiAc(1);
}

document.addEventListener("keydown", (olay) => {
  // Ctrl+R gibi tarayıcı kısayollarına karışma
  if (olay.ctrlKey || olay.metaKey || olay.altKey) return;

  // Yardım açıkken tuşlar oyuna gitmez. Esc'yi ve kutudaki butonlarda
  // Space / Enter'ı tarayıcı kendisi halleder.
  if (yardimAcikMi()) {
    if (olay.code === "ArrowLeft" || olay.code === "ArrowRight") {
      olay.preventDefault();
      if (!olay.repeat) yardimdaIlerle(olay.code === "ArrowRight" ? 1 : -1);
    }
    return;
  }

  if (girisAcikMi()) return; // Space / Enter'ı odaktaki butona tarayıcı verir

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

// Ekrandaki parmak, null ise dokunan yok:
//   izi:   son YON_PENCERESI içindeki noktalar { x, y, t }, ilki pencerenin başı
//   yon:   bu dokunuşta en son verilen yön, henüz yoksa null
//   uc:    parmağın o yönde vardığı en uç nokta; geri dönüş buradan ölçülür
//   donus: o yönde ilerlemenin bittiği nokta; yana dönüş buradan ölçülür
//   aci:   yön verilirken parmağın gittiği açı (derece), yavaşlayınca null
let parmak = null;

document.addEventListener("pointerdown", (olay) => {
  if (olay.pointerType === "mouse" || parmak) return; // ikinci parmağı yok say
  if (girisAcikMi()) return; // giriş ekranı geçişinde başlayan kaydırma sayılmaz
  if (olay.target.closest("button, dialog")) return; // butonlar ve kutular topu oynatmasın
  parmakDokundu(olay);
});

function parmakDokundu(olay) {
  const nokta = { x: olay.clientX, y: olay.clientY, t: olay.timeStamp };
  parmak = { id: olay.pointerId, izi: [nokta], yon: null, uc: nokta, donus: nokta, aci: null };
}

function parmakIlerledi(olay) {
  if (!parmak || olay.pointerId !== parmak.id) return;
  const nokta = { x: olay.clientX, y: olay.clientY, t: olay.timeStamp };
  const { izi } = parmak;
  izi.push(nokta);
  while (izi.length > 2 && izi[1].t <= nokta.t - YON_PENCERESI) izi.shift();

  // Penceredeki yol: baştan en uzak köşeye, oradan şimdiye. Keskin dönüşte
  // küçülmez, parmağın titremesi de onu uzatmaz.
  const yol = Math.max(...izi.map((n) => uzaklik(izi[0], n) + uzaklik(n, nokta)));
  const yavas = yol < (YAVAS_PARMAK * YON_PENCERESI) / 1000;
  if (parmak.yon) olcumNoktalariniTasi(nokta, yavas);

  const yon = parmaginYonu(nokta, yavas);
  if (!yon) return;
  parmak.yon = yon;
  parmak.uc = parmak.donus = nokta;
  yonVer(yon);
}

function uzaklik(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

// a'dan b'ye giderken verilen yönde kaç piksel ilerlendi (geri gidildiyse eksi)
function ilerleme(a, b, yon) {
  return (b.x - a.x) * yon.sutun + (b.y - a.y) * yon.satir;
}

function olcumNoktalariniTasi(nokta, yavas) {
  if (yavas) {
    // Yavaş hareket birikmesin: noktalar parmağı geriden izler. Parmak durup
    // hızlanırsa mesafe durduğu yerden ölçülmüş olur.
    parmak.uc = parmak.donus = parmak.izi[0];
    parmak.aci = null;
    return;
  }
  if (parmak.aci === null) return; // yeni hızlandı: aynı yöne de yeniden kaydırılabilir
  const { yon, uc, donus } = parmak;
  if (ilerleme(uc, nokta, yon) > 0) parmak.uc = nokta;
  // Yana sapma ilerlemeden çoksa parmak dönüyordur, donus yerinde kalır
  const ileri = ilerleme(donus, nokta, yon);
  const yana = Math.sqrt(Math.max(0, uzaklik(donus, nokta) ** 2 - ileri ** 2));
  if (ileri > 0 && ileri >= yana) parmak.donus = nokta;
}

// Parmağın verdiği yeni yön; daha belli değilse null
function parmaginYonu(nokta, yavas) {
  const { izi, yon: eski, uc, donus } = parmak;

  // Pencerede dönüşten önceki hareket kaldıysa onu katma. İlk yönde yavaş
  // kaydırma da geçerlidir; o zaman dokunulan yerden beri olan harekete bak.
  const bas = donus.t > izi[0].t || (!eski && yavas) ? donus : izi[0];
  const dx = nokta.x - bas.x;
  const dy = nokta.y - bas.y;
  if (!dx && !dy) return null;

  const yatay = dx > 0 ? SAG : SOL;
  const dikey = dy > 0 ? ASAGI : YUKARI;
  const [buyuk, kucuk] = [Math.abs(dx), Math.abs(dy)].sort((a, b) => b - a);
  const net = buyuk >= YON_NETLIGI * kucuk;
  const yon = net ? (buyuk === Math.abs(dx) ? yatay : dikey) : tekAcikYon(yatay, dikey);
  if (!yon) return null;

  const aci = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (parmak.aci !== null) {
    if (yon === eski) return null; // uzun kaydırma tek hamledir
    const fark = Math.abs(aci - parmak.aci);
    if (Math.min(fark, 360 - fark) < EN_AZ_DONUS) return null;
  }

  // Çaprazda yol iki eksene bölünür, eksen başına daha azı yeter
  const enAz = (eski ? YON_DEGISTIRME_MESAFESI : ILK_YON_MESAFESI) * (net ? 1 : Math.SQRT1_2);
  const geriMi = eski && yon.satir === -eski.satir && yon.sutun === -eski.sutun;
  if (ilerleme(geriMi ? uc : donus, nokta, yon) < enAz) return null;
  parmak.aci = aci;
  return yon;
}

// Çapraz hareket: topun duracağı kareden iki yönün yalnızca biri açıksa onu seçer
function tekAcikYon(yatay, dikey) {
  if (gecis || bitti) return null;
  const { satir, sutun } = kayma
    ? {
        satir: kayma.baslangic.satir + kayma.yon.satir * kayma.mesafe,
        sutun: kayma.baslangic.sutun + kayma.yon.sutun * kayma.mesafe,
      }
    : oyuncu;
  const acik = [yatay, dikey].filter((y) => harita[satir + y.satir][sutun + y.sutun] !== DUVAR);
  return acik.length === 1 ? acik[0] : null;
}

function parmakKalkti(olay) {
  if (parmak && olay.pointerId === parmak.id) parmak = null;
}

document.addEventListener("pointermove", parmakIlerledi);
document.addEventListener("pointerup", (olay) => {
  if (olay.pointerType !== "mouse") dokunuldu = true;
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

document.getElementById("ipucu").addEventListener("click", (olay) => {
  olay.currentTarget.blur();
  ipucuIste();
});

document.getElementById("geri").addEventListener("click", giriseDon);

window.addEventListener("resize", () => {
  boyutlandir();
  ciz();
});

cssRenkleri(RENKLER);

// Oyunu kalınan levelden başlat
isciyiKur();
ipucuKullanilan = kayitOku(IPUCU_KAYIT_ADI);
seviyeyiAc(kayitliSeviye());
girisiAc();

// En sonda: açılışta renkler hemen yerinde olsun, yalnızca sonraki tema
// değişiklikleri yumuşak geçsin
document.documentElement.style.setProperty("--temaGecisi", TEMA_GECIS_SURESI + "ms");
