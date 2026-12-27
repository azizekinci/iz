// "Nasıl oynanır" kutusu. Örnek kendi canvas'ında, kendi döngüsüyle oynar;
// oyundan yalnızca renkleri (tema) ve topun çizimini (topuKoy) kullanır, hiçbir
// değişkenini değiştirmez. Tahtanın görünüşü tahta.js'ten gelir.

const ORNEK = {
  baslangic: { satir: 1, sutun: 1 },
  harita: [
    [1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 1],
    [1, 0, 1, 1, 0, 1],
    [1, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1],
  ],
};
const ORNEK_HEDEFI = 4; // bu haritanın en az hamlesi

// hamleler örnekte oynanır: → ↓ ← ↑ ([satır, sütun] olarak)
const ORNEK_COZUMU = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const YARDIM_ADIMLARI = [
  { yazi: "Kaydır, top duvara kadar gider.", hamleler: ORNEK_COZUMU.slice(0, 1), parmak: true },
  { yazi: "Geçtiğin kareler boyanır.", hamleler: ORNEK_COZUMU.slice(0, 2) },
  { yazi: "Bütün kareler boyanınca level biter.", hamleler: ORNEK_COZUMU, parlasin: true },
  { yazi: "Hamle senin sayın, hedef bulunan en iyi çözüm.", hamleler: ORNEK_COZUMU, sayac: true },
];

const ORNEK_KARESI = 40; // piksel
const ORNEK_HIZI = 9; // saniyede kare; oyundan yavaş ki izlenebilsin
const ORNEK_ARASI = 550; // hamlelerden önceki bekleme (milisaniye)
const ORNEK_SONU = 1200; // baştan başlamadan önceki bekleme
const PARLAMA_SURESI = 600;

const yardim = document.getElementById("yardim");
const ornek = document.getElementById("ornek");
const ornekCtx = ornek.getContext("2d");
let yardimAdimi = 0;
let ornekPlani; // adımın kaymaları ve toplam süresi (ornegiPlanla)
let ornekBasi; // adımın gösterilmeye başladığı an
let ornekBakisi;
let ornekResimleri; // tahtanın hazır çizimleri; kutu her açıldığında yenilenir
let ornekId = null; // döngü çalışmıyorsa null

function yardimAcikMi() {
  return yardim.open;
}

function yardimiAc() {
  if (yardim.open) return;
  yardim.showModal(); // arkadaki butonları kilitler, Esc ile kapanır
  ornegiHazirla();
  adimiAc(0);
}

function yardimdaIlerle(fark) {
  const yeni = yardimAdimi + fark;
  if (yeni < 0) return;
  if (yeni === YARDIM_ADIMLARI.length) {
    yardim.close(); // "Oyna"
    girisiKapat(); // giriş ekranından açıldıysa doğrudan oyuna geç
  } else adimiAc(yeni);
}

function adimiAc(no) {
  yardimAdimi = no;
  const adim = YARDIM_ADIMLARI[no];
  const sonMu = no === YARDIM_ADIMLARI.length - 1;
  document.getElementById("yardimYazisi").textContent = adim.yazi;
  document.getElementById("yardimGeri").disabled = no === 0;
  const ileri = document.getElementById("yardimIleri");
  ileri.innerHTML = sonMu
    ? "Oyna"
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>';
  ileri.setAttribute("aria-label", sonMu ? "Oyna" : "Sonraki adım");
  ileri.focus(); // geri butonu gizlenince odak kaybolmasın
  document.querySelectorAll("#adimlar i").forEach((k, i) => k.classList.toggle("acik", i === no));
  document.getElementById("ornekSayac").classList.toggle("gorunur", !!adim.sayac);
  document.getElementById("ornekHedef").textContent = "HEDEF " + ORNEK_HEDEFI;

  ornegiPlanla(adim.hamleler);
  ornekBasi = performance.now();
  if (ornekId === null) ornekId = requestAnimationFrame(ornekKaresi);
}

// Her hamlenin nereden, ne zaman başlayıp ne kadar süreceğini önceden hesaplar.
// Böylece örneğin herhangi bir andaki hali yalnızca zamandan bulunur.
function ornegiPlanla(hamleler) {
  let { satir, sutun } = ORNEK.baslangic;
  let zaman = 0;
  const kaymalar = hamleler.map(([ds, dt]) => {
    let mesafe = 0;
    while (ORNEK.harita[satir + ds * (mesafe + 1)][sutun + dt * (mesafe + 1)] !== 1) mesafe++;
    const sure = (mesafe / ORNEK_HIZI) * 1000;
    const k = { satir, sutun, ds, dt, mesafe, sure, baslama: zaman + ORNEK_ARASI };
    zaman = k.baslama + sure;
    satir += ds * mesafe;
    sutun += dt * mesafe;
    return k;
  });
  ornekPlani = { kaymalar, bitis: zaman, toplam: zaman + ORNEK_SONU };
}

// Tema levelden levele değiştiği için kutu açılırken çizilir
function ornegiHazirla() {
  const yogunluk = window.devicePixelRatio || 1;
  ornekBakisi = bakisKur(ORNEK.harita, Math.round(ORNEK_KARESI * yogunluk), 0.5);
  ornekResimleri = tahtayiHazirla(ORNEK.harita, ornekBakisi, tema);
  ornek.width = ornekBakisi.en;
  ornek.height = ornekBakisi.boy;
  ornek.style.width = ornek.width / yogunluk + "px";
  ornek.style.height = ornek.height / yogunluk + "px";
}

function ornekKaresi(zaman) {
  ornegiCiz(Math.max(0, zaman - ornekBasi) % ornekPlani.toplam);
  ornekId = requestAnimationFrame(ornekKaresi);
}

// t: örneğin başından beri geçen süre (milisaniye)
function ornegiCiz(t) {
  const adim = YARDIM_ADIMLARI[yardimAdimi];
  const c = ornekCtx;
  const b = ornekBakisi;
  const boya = (u1, v1, u2, v2) => boyaliGoster(c, b, ornekResimleri.boyali, u1, v1, u2, v2);
  c.clearRect(0, 0, ornek.width, ornek.height);
  c.drawImage(ornekResimleri.bos, 0, 0);

  // Boya ve topun yeri: başlamış her kaymanın geçilen kısmı boyalıdır
  let { satir, sutun } = ORNEK.baslangic;
  let hamle = 0;
  boya(sutun, satir, sutun + 1, satir + 1);
  for (const y of ornekPlani.kaymalar) {
    if (t < y.baslama) break;
    hamle++;
    const gidilen = y.mesafe * Math.min(1, (t - y.baslama) / y.sure);
    satir = y.satir + y.ds * gidilen;
    sutun = y.sutun + y.dt * gidilen;
    const sol = Math.min(y.sutun, sutun);
    const ust = Math.min(y.satir, satir);
    boya(sol, ust, sol + Math.abs(sutun - y.sutun) + 1, ust + Math.abs(satir - y.satir) + 1);
  }

  // Bitince tahta bir kez parlar
  const parlama = (t - ornekPlani.bitis) / PARLAMA_SURESI;
  if (adim.parlasin && parlama > 0 && parlama < 1) {
    c.globalAlpha = 0.5 * Math.sin(Math.PI * parlama);
    c.fillStyle = tema.isik;
    const yol = new Path2D();
    ORNEK.harita.forEach((dizi, s) =>
      dizi.forEach((d, u) => d !== 1 && zeminDortgeni(yol, b, u, s, u + 1, s + 1))
    );
    c.fill(yol);
    c.globalAlpha = 1;
  }

  topuKoy(c, b, satir, sutun);
  if (adim.parmak) parmagiCiz(c, b, t);

  if (adim.sayac) {
    const yazi = document.getElementById("ornekHamle");
    if (yazi.textContent !== String(hamle)) yazi.textContent = hamle; // boşuna yazmak yavaşlatır
    document.getElementById("ornekHedef").classList.toggle("tuttu", t >= ornekPlani.bitis);
  }
}

// Tahtanın ortasındaki boşlukta, ilk hamleden hemen önce sağa kayan parmak izi
function parmagiCiz(c, b, t) {
  const oran = (t - 100) / ORNEK_ARASI;
  if (oran <= 0 || oran >= 1) return;
  c.globalAlpha = Math.sin(Math.PI * oran);
  c.strokeStyle = tema.isik;
  c.lineWidth = b.kare * 0.04;
  c.beginPath();
  // Bloğun üstünde: ön yüzü kadar yukarıda
  const v = ORNEK.harita.length / 2;
  const y = b.y(v) - (DUVAR_YUZU / 2) * b.kare;
  c.arc(b.x(b.orta - 0.55 + 1.1 * oran, v), y, b.kare * 0.2, 0, Math.PI * 2);
  c.stroke();
  c.globalAlpha = 1;
}

document.getElementById("yardimGeri").addEventListener("click", () => yardimdaIlerle(-1));
document.getElementById("yardimIleri").addEventListener("click", () => yardimdaIlerle(1));

// "Oyna" ile de Esc ile de kapansa buraya gelir
yardim.addEventListener("close", () => {
  cancelAnimationFrame(ornekId);
  ornekId = null;
});
