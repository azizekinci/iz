// "Nasıl oynanır" kutusu. Örnek kendi canvas'ında, kendi döngüsüyle oynar;
// oyundan yalnızca renkleri (tema, RENKLER) ve topun resmini okur, hiçbir
// değişkenini değiştirmez.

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
let ornekId = null; // döngü çalışmıyorsa null

function yardimAcikMi() {
  return yardim.open;
}

function yardimiAc() {
  if (yardim.open) return;
  yardim.showModal(); // arkadaki butonları kilitler, Esc ile kapanır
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

function ornekKaresi(zaman) {
  ornegiCiz(Math.max(0, zaman - ornekBasi) % ornekPlani.toplam);
  ornekId = requestAnimationFrame(ornekKaresi);
}

// t: örneğin başından beri geçen süre (milisaniye)
function ornegiCiz(t) {
  const adim = YARDIM_ADIMLARI[yardimAdimi];
  const k = ORNEK_KARESI;
  const m = ORNEK.harita.length;
  const n = ORNEK.harita[0].length;
  const yogunluk = window.devicePixelRatio || 1;
  // Dış duvarlar görünmez; kenarlarda yarımşar karelik boşluk yeter
  const en = Math.round((n - 1) * k * yogunluk);
  const boy = Math.round((m - 1) * k * yogunluk);
  if (ornek.width !== en || ornek.height !== boy) {
    ornek.width = en;
    ornek.height = boy;
    ornek.style.width = (n - 1) * k + "px";
    ornek.style.height = (m - 1) * k + "px";
  }
  const c = ornekCtx;
  c.setTransform(yogunluk, 0, 0, yogunluk, 0, 0);
  c.clearRect(0, 0, (n - 1) * k, (m - 1) * k);
  c.translate(-k / 2, -k / 2);

  // Yol
  const yollar = [];
  ORNEK.harita.forEach((dizi, s) => dizi.forEach((d, u) => d !== 1 && yollar.push([s, u])));
  c.fillStyle = tema.yolKenari;
  for (const [s, u] of yollar) c.fillRect(u * k, s * k + 4, k, k);
  c.fillStyle = tema.yol;
  for (const [s, u] of yollar) c.fillRect(u * k, s * k, k, k);

  // Boya ve topun yeri: başlamış her kaymanın geçilen kısmı boyalıdır
  let { satir, sutun } = ORNEK.baslangic;
  let hamle = 0;
  c.fillStyle = tema.boyali;
  c.fillRect(sutun * k, satir * k, k, k);
  for (const y of ornekPlani.kaymalar) {
    if (t < y.baslama) break;
    hamle++;
    const gidilen = y.mesafe * Math.min(1, (t - y.baslama) / y.sure);
    satir = y.satir + y.ds * gidilen;
    sutun = y.sutun + y.dt * gidilen;
    const sol = Math.min(y.sutun, sutun);
    const ust = Math.min(y.satir, satir);
    c.fillRect(sol * k, ust * k, (Math.abs(sutun - y.sutun) + 1) * k, (Math.abs(satir - y.satir) + 1) * k);
  }

  // Bitince tahta bir kez parlar
  const parlama = (t - ornekPlani.bitis) / PARLAMA_SURESI;
  if (adim.parlasin && parlama > 0 && parlama < 1) {
    c.globalAlpha = 0.5 * Math.sin(Math.PI * parlama);
    c.fillStyle = tema.isik;
    for (const [s, u] of yollar) c.fillRect(u * k, s * k, k, k);
    c.globalAlpha = 1;
  }

  // Kareleri ayıran çizgiler
  c.fillStyle = RENKLER.cizgi;
  for (const [s, u] of yollar) {
    if (ORNEK.harita[s][u - 1] !== 1) c.fillRect(u * k, s * k, 1, k);
    if (ORNEK.harita[s - 1][u] !== 1) c.fillRect(u * k, s * k, k, 1);
  }

  c.drawImage(topResmi, (sutun - 0.5) * k, (satir - 0.5) * k, 2 * k, 2 * k);
  if (adim.parmak) parmagiCiz(c, t, k, m, n);

  if (adim.sayac) {
    const yazi = document.getElementById("ornekHamle");
    if (yazi.textContent !== String(hamle)) yazi.textContent = hamle; // boşuna yazmak yavaşlatır
    document.getElementById("ornekHedef").classList.toggle("tuttu", t >= ornekPlani.bitis);
  }
}

// Tahtanın ortasındaki boşlukta, ilk hamleden hemen önce sağa kayan parmak izi
function parmagiCiz(c, t, k, m, n) {
  const oran = (t - 100) / ORNEK_ARASI;
  if (oran <= 0 || oran >= 1) return;
  c.globalAlpha = Math.sin(Math.PI * oran);
  c.strokeStyle = tema.isik;
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc((n / 2 - 0.55 + 1.1 * oran) * k, (m / 2) * k, k * 0.2, 0, Math.PI * 2);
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
