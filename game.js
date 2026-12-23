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
}

function kazandiMi() {
  // Hiçbir satırda boyanmamış kare kalmadıysa true
  return harita.every((satir) => !satir.includes(BOS));
}

function hareketEt(yon) {
  if (bitti) return;

  // Sıradaki kare duvar olmadığı sürece ilerle.
  // Dış kenarlar hep duvar olduğu için harita dışına çıkılamaz.
  while (harita[oyuncu.satir + yon.satir][oyuncu.sutun + yon.sutun] !== DUVAR) {
    oyuncu.satir += yon.satir;
    oyuncu.sutun += yon.sutun;
    harita[oyuncu.satir][oyuncu.sutun] = BOYALI;
  }

  bitti = kazandiMi();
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

// --- Klavye ve buton ---

document.addEventListener("keydown", (olay) => {
  const yon = YONLER[olay.key];
  if (!yon) return; // ok tuşu değilse karışma

  olay.preventDefault(); // sayfa kaymasın
  hareketEt(yon);
  ciz();
});

document.getElementById("yeniden").addEventListener("click", () => {
  yenidenBaslat();
  ciz();
});

// Oyunu başlat
yenidenBaslat();
ciz();
