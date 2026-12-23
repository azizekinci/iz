const HIZ = 25
; // topun hızı: saniyede kaç kare

// Haritadaki sayıların anlamları
const BOS = 0;    // boyanmamış yol
const DUVAR = 1;
const BOYALI = 2; // boyanmış yol

const KARE = 60; // bir karenin piksel boyutu

const RENKLER = {
  [BOS]: "#e6e6f0",
  [DUVAR]: "#3b3b58",
  [BOYALI]: "#ff9f43",
};

// Bölümün ilk hali: oyun sırasında hiç değiştirilmez
const BASLANGIC_HARITASI = [
  [1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 1, 1, 1, 1, 0, 1],
  [1, 0, 1, 0, 0, 0, 0, 1],
  [1, 0, 1, 0, 1, 1, 0, 1],
  [1, 0, 0, 0, 1, 1, 0, 1],
  [1, 1, 1, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1],
];

// Topun piksel değil, kare cinsinden konumu
const BASLANGIC_KONUMU = { satir: 1, sutun: 1 };

// Oyunun değişen durumu: değerlerini yenidenBaslat() verir
let harita; // harita[satir][sutun]
let oyuncu;
let bitti;
let kayma; // süren kaymanın bilgileri, top duruyorsa null
let siradakiYon; // kayarken basılan son yön, yoksa null

// Animasyon döngüsünün durumu
let animasyonId;
let oncekiZaman;

// Her ok tuşunun satır ve sütunu ne kadar değiştirdiği
const YONLER = {
  ArrowUp: { satir: -1, sutun: 0 },
  ArrowDown: { satir: 1, sutun: 0 },
  ArrowLeft: { satir: 0, sutun: -1 },
  ArrowRight: { satir: 0, sutun: 1 },
};

const canvas = document.getElementById("oyun");
const ctx = canvas.getContext("2d");
canvas.width = BASLANGIC_HARITASI[0].length * KARE;
canvas.height = BASLANGIC_HARITASI.length * KARE;

// --- Oyun mantığı (çizim yapmaz) ---

function yenidenBaslat() {
  // Her satırı ayrı kopyala; yoksa başlangıç haritası da boyanırdı
  harita = BASLANGIC_HARITASI.map((satir) => [...satir]);
  oyuncu = { ...BASLANGIC_KONUMU };
  harita[oyuncu.satir][oyuncu.sutun] = BOYALI;
  bitti = false;
  kayma = null;
  siradakiYon = null;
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
  kayma.gidilen = Math.min(kayma.gidilen + HIZ * saniye, mesafe);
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

function haritayiCiz() {
  for (let satir = 0; satir < harita.length; satir++) {
    for (let sutun = 0; sutun < harita[satir].length; sutun++) {
      const x = sutun * KARE;
      const y = satir * KARE;

      ctx.fillStyle = RENKLER[harita[satir][sutun]];
      ctx.fillRect(x, y, KARE, KARE);

      // Kareler ayırt edilsin diye ince kenar çizgisi
      ctx.strokeStyle = "rgba(0, 0, 0, 0.12)";
      ctx.strokeRect(x, y, KARE, KARE);
    }
  }
}

function topuCiz() {
  // Yarım kare eklemek topu karenin ortasına getirir
  const x = oyuncu.sutun * KARE + KARE / 2;
  const y = oyuncu.satir * KARE + KARE / 2;

  ctx.beginPath();
  ctx.arc(x, y, KARE * 0.35, 0, Math.PI * 2);
  ctx.fillStyle = "#e84118";
  ctx.fill();
}

function bitisYazisiniCiz() {
  // Yazı okunsun diye önce yarı saydam bir perde
  ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 48px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Bölüm bitti!", canvas.width / 2, canvas.height / 2);
}

function ciz() {
  haritayiCiz();
  topuCiz(); // top haritanın üstünde görünsün diye sonra çizilir
  if (bitti) bitisYazisiniCiz();
}

// --- Animasyon döngüsü ---

function animasyonuBaslat() {
  oncekiZaman = null;
  animasyonId = requestAnimationFrame(animasyonKaresi);
}

// Tarayıcı bunu her ekran yenilemesinde çağırır; zaman milisaniyedir
function animasyonKaresi(zaman) {
  // İlk karede önceki zaman yoktur, geçen süre 0 sayılır
  const saniye = oncekiZaman === null ? 0 : (zaman - oncekiZaman) / 1000;
  oncekiZaman = zaman;

  kaymayiIlerlet(saniye);
  ciz();

  if (kayma) animasyonId = requestAnimationFrame(animasyonKaresi);
}

// --- Klavye ve buton ---

document.addEventListener("keydown", (olay) => {
  const yon = YONLER[olay.key];
  if (!yon) return; // ok tuşu değilse karışma

  olay.preventDefault(); // sayfa kaymasın
  if (hareketEt(yon)) animasyonuBaslat();
});

document.getElementById("yeniden").addEventListener("click", () => {
  cancelAnimationFrame(animasyonId); // süren kayma varsa iptal et
  yenidenBaslat();
  ciz();
});

// Oyunu başlat
yenidenBaslat();
ciz();
