// 1. levelden başlayarak bütün levelleri denetler (hazır olanlar dahil).
// Kontroller uretici.js'in kendi fonksiyonlarını kullanmaz; yoksa oradaki
// bir hata burada da gizlenirdi.
// Çalıştırmak için: node uretici.test.js [ilk] [son]   (varsayılan 1 300)

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const oku = (ad) => fs.readFileSync(path.join(__dirname, ad), "utf8");
const seviyeler = vm.runInThisContext(oku("seviyeler.js") + "\n;SEVIYELER;");
const seviyeUret = vm.runInThisContext(oku("uretici.js") + "\n;seviyeUret;");
const hedefler = vm.runInThisContext(oku("hedefler.js") + "\n;HEDEFLER;");
const cozucu = vm.runInThisContext(oku("cozucu.js") + "\n;cozucuKur();");
const seviyeGetir = (no) => (no <= seviyeler.length ? seviyeler[no - 1] : seviyeUret(no));

const ILK = Number(process.argv[2] || 1);
const SON = Number(process.argv[3] || 300);

const YONLER = [[-1, 0], [1, 0], [0, -1], [0, 1]];

// Topu kaydırır, durduğu yeri ve geçtiği kareleri döndürür
function kaydir(harita, [s, t], [ds, dt]) {
  const gecilen = [];
  while (harita[s + ds][t + dt] === 0) {
    s += ds;
    t += dt;
    gecilen.push(`${s},${t}`);
  }
  return { yer: [s, t], gecilen };
}

// BFS: bir yerden ulaşılan bütün duruşlar. Her biri oraya götüren hamleleri de tutar.
function gez(harita, ilk) {
  const gorulen = new Set([ilk.join()]);
  const kuyruk = [{ yer: ilk, hamleler: [] }];
  for (const { yer, hamleler } of kuyruk) {
    for (const yon of YONLER) {
      const hedef = kaydir(harita, yer, yon).yer;
      if (gorulen.has(hedef.join())) continue;
      gorulen.add(hedef.join());
      kuyruk.push({ yer: hedef, hamleler: [...hamleler, yon] });
    }
  }
  return kuyruk;
}

// Bir çözümü (hedefler.js'teki ya da üreticininki) kare kare oynar.
// Her hamlede top gerçekten hareket etmeli ve sonunda bütün yollar boyanmalı.
const OKLAR = { "↑": [-1, 0], "↓": [1, 0], "←": [0, -1], "→": [0, 1] };
function cozumTutuyor(harita, ilk, yolSayisi, cozum) {
  const boyali = new Set([ilk.join()]);
  let yer = ilk;
  for (const ok of cozum) {
    const kayma = kaydir(harita, yer, OKLAR[ok]);
    if (kayma.gecilen.length === 0) return false;
    kayma.gecilen.forEach((k) => boyali.add(k));
    yer = kayma.yer;
  }
  return boyali.size === yolSayisi;
}

// Leveli gerçekten oynar: hep, yeni kare boyayan en yakın kaymaya gider.
// Bitirirse hamle sayısını, bitiremezse null döndürür. (En kısa çözüm değildir.)
function oyna(harita, ilk, yolSayisi) {
  const boyali = new Set([ilk.join()]);
  let yer = ilk;
  let hamleSayisi = 0;
  const hamleYap = (yon) => {
    const kayma = kaydir(harita, yer, yon);
    kayma.gecilen.forEach((k) => boyali.add(k));
    yer = kayma.yer;
    hamleSayisi++;
  };

  while (boyali.size < yolSayisi) {
    let plan = null;
    for (const durus of gez(harita, yer)) {
      const yon = YONLER.find((y) =>
        kaydir(harita, durus.yer, y).gecilen.some((k) => !boyali.has(k))
      );
      if (yon) {
        plan = [...durus.hamleler, yon];
        break;
      }
    }
    if (!plan) return null;
    plan.forEach(hamleYap);
  }
  return hamleSayisi;
}

// Level başka yollardan da bitirilebiliyor mu? İlk iki hamlesi farklı kaç
// çözüm, en iyi çözümden en çok 3 hamle uzun?
function farkliYollar(harita, ilk, enIyi, genislik) {
  const acilislar = new Set();
  for (const y1 of YONLER) {
    const birinci = kaydir(harita, ilk, y1);
    for (const y2 of YONLER) {
      const ikinci = kaydir(harita, birinci.yer, y2);
      if (!birinci.gecilen.length || !ikinci.gecilen.length) continue;
      const kopya = harita.map((satir) => [...satir]);
      for (const k of [ilk.join(), ...birinci.gecilen, ...ikinci.gecilen]) {
        const [s, t] = k.split(",");
        kopya[s][t] = 2; // boyalı
      }
      const [satir, sutun] = ikinci.yer;
      const p = cozucu.hazirla({ harita: kopya, baslangic: { satir, sutun } });
      const cozum = cozucu.isinArama(p, genislik);
      if (cozum !== null && cozum.length + 2 <= enIyi + 3) acilislar.add(y1.join() + " " + y2.join());
    }
  }
  return acilislar.size;
}

function denetle({ harita, baslangic }, cozum, uretilen) {
  const m = harita.length; // satır sayısı
  const n = harita[0].length; // sütun sayısı
  const ilk = [baslangic.satir, baslangic.sutun];
  const sorunlar = [];
  const bitir = (sorun) => ({ sorunlar: [...sorunlar, sorun], cikmaz: 0, hamle: null });

  // Dış duvarlar dahil; nefes levelleri biraz küçük olabilir
  const boyutUygun = uretilen ? m >= 13 && m <= 19 && n >= 11 && n <= 15 : m <= 19 && n <= 15;
  if (!boyutUygun || harita.some((satir) => satir.length !== n)) return bitir("boyut yanlış");
  if (harita.flat().some((k) => k !== 0 && k !== 1)) return bitir("0 ve 1 dışında değer");
  const kenarKapali =
    harita[0].every(Boolean) &&
    harita[m - 1].every(Boolean) &&
    harita.every((satir) => satir[0] && satir[n - 1]);
  if (!kenarKapali) return bitir("dış kenar açık");
  if (harita[ilk[0]][ilk[1]] !== 0) return bitir("top duvarda başlıyor");

  const yollar = [];
  harita.forEach((satir, s) => satir.forEach((k, t) => k === 0 && yollar.push([s, t])));

  const cikmaz = yollar.filter(
    ([s, t]) => YONLER.filter(([a, b]) => harita[s + a][t + b] === 0).length < 2
  ).length;
  if (cikmaz > 0) sorunlar.push(`${cikmaz} çıkmaz yol`);

  const kenarlar = [
    yollar.some(([s]) => s === 1),
    yollar.some(([s]) => s === m - 2),
    yollar.some(([, t]) => t === 1),
    yollar.some(([, t]) => t === n - 2),
  ];
  if (kenarlar.includes(false)) sorunlar.push("dört kenara ulaşmıyor");

  const doluluk = yollar.length / ((m - 2) * (n - 2));
  if (doluluk < 0.6 || doluluk > 0.72) sorunlar.push(`yol oranı ${doluluk.toFixed(2)}`);
  const acikYon = (yer) => YONLER.filter((y) => kaydir(harita, yer, y).gecilen.length > 0).length;
  if (acikYon(ilk) < 2) sorunlar.push("başlangıçta tek yön açık");

  // a) Her duruştan başlangıca dönülebiliyor mu?
  const duruslar = gez(harita, ilk);
  const sikisan = duruslar.filter(
    (d) => !gez(harita, d.yer).some((x) => x.yer.join() === ilk.join())
  ).length;
  if (sikisan > 0) sorunlar.push(`${sikisan} noktada sıkışılıyor`);

  // Varışların kaçında geri dönmek dışında en az 2 yön açık?
  let varis = 0;
  let secimli = 0;
  for (const d of duruslar) {
    for (const [ds, dt] of YONLER) {
      const { yer, gecilen } = kaydir(harita, d.yer, [ds, dt]);
      if (gecilen.length === 0) continue;
      varis++;
      if (acikYon(yer) - 1 >= 2) secimli++;
    }
  }

  // b) Kaymalar bütün yolları kapsıyor mu?
  const kapsanan = new Set([ilk.join()]);
  for (const d of duruslar) {
    for (const yon of YONLER) kaydir(harita, d.yer, yon).gecilen.forEach((k) => kapsanan.add(k));
  }
  if (kapsanan.size !== yollar.length) sorunlar.push(`${yollar.length - kapsanan.size} kare boyanamaz`);

  if (!cozum || !cozumTutuyor(harita, ilk, yollar.length, cozum)) {
    sorunlar.push("hedefin çözümü leveli bitirmiyor (node hedef-hesapla.js ile yenile)");
  }

  const hamle = oyna(harita, ilk, yollar.length);
  if (hamle === null) sorunlar.push("oynayınca bitmiyor");

  let farkli = cozum ? farkliYollar(harita, ilk, cozum.length, 100) : 0;
  // Dar arama uzun çözüm bulmuş olabilir; kaldı demeden önce geniş aramayla bak
  if (cozum && farkli < 2) farkli = farkliYollar(harita, ilk, cozum.length, 1500);
  if (uretilen && farkli < 2) sorunlar.push("tek açılıştan bitiyor");
  return { sorunlar, cikmaz, hamle, doluluk, secim: secimli / varis, farkli };
}

// --- Çalıştır ---

const gorulen = new Map(); // harita -> level numarası
const gruplar = new Map(); // büyüklük -> o gruptaki levellerin ölçümleri
const boyutlar = new Set(); // görülen boyutlar, "9x13" gibi
let kareOlmayan = 0;
let hataSayisi = 0;
let toplamCikmaz = 0;
let kesinHedef = 0; // hedefi çözümüyle doğrulanan leveller: en az hamle olduğu kanıtlı
let bulunanHedef = 0; // ... kanıtlanamamış, en iyi bulunan
const uretilenler = []; // zorluk tablosu için: { no, zorluk, hedef, nefes }

for (let no = ILK; no <= SON; no++) {
  const t0 = performance.now();
  const seviye = seviyeGetir(no);
  const sure = performance.now() - t0;

  const hedef = hedefler[no - 1];
  const { sorunlar, cikmaz, hamle, doluluk, secim, farkli } = denetle(
    seviye,
    hedef ? hedef.cozum : seviye.cozum,
    no > seviyeler.length
  );
  toplamCikmaz += cikmaz;
  const metin = JSON.stringify(seviye.harita);
  if (JSON.stringify(seviyeGetir(no).harita) !== metin) sorunlar.push("ikinci üretim farklı");
  // Küçük boyutlarda uygun harita az olduğu için nadiren tekrar çıkabilir; hata sayılmaz
  if (gorulen.has(metin)) console.log(`NOT    Seviye ${no}: ${gorulen.get(metin)}. level ile aynı harita`);
  gorulen.set(metin, no);

  // hedefler.js'teki hazır harita üreticininkiyle aynı mı?
  const satirlar = seviye.harita.map((s) => parseInt(s.join(""), 2).toString(36)).join(".");
  const kod = `${seviye.baslangic.satir} ${seviye.baslangic.sutun} ${satirlar}`;
  if (hedef && hedef.kod !== kod) sorunlar.push("hazır harita eski (node hedef-hesapla.js ile yenile)");

  if (hedef && sorunlar.length === 0) hedef.kesin ? kesinHedef++ : bulunanHedef++;

  if (no > seviyeler.length) {
    const { istenenZorluk, nefes } = seviye;
    const zorluk = seviye.cozum.length;
    const onceki = uretilenler[uretilenler.length - 1];
    if (nefes && onceki && onceki.nefes) sorunlar.push("iki nefes leveli art arda");
    uretilenler.push({ no, zorluk, hedef: istenenZorluk, nefes });
  }

  if (sorunlar.length > 0) {
    hataSayisi++;
    console.log(`KALDI  Seviye ${no}: ${sorunlar.join(", ")}`);
  }
  const m = seviye.harita.length;
  const n = seviye.harita[0].length;
  boyutlar.add(`${m}x${n}`);
  if (m !== n) kareOlmayan++;
  const alan = m * n;
  const ad =
    no <= seviyeler.length ? "hazır (1-5)" : alan < 180 ? "küçük" : alan < 220 ? "orta" : "büyük";
  if (!gruplar.has(ad)) gruplar.set(ad, []);
  gruplar.get(ad).push({ no, sure, hamle, doluluk, secim, farkli });
}

const ortalama = (dizi) => dizi.reduce((a, b) => a + b, 0) / dizi.length;
console.table(
  [...gruplar].map(([ad, l]) => ({
    harita: ad,
    "level sayısı": l.length,
    "ort. üretim (ms)": Math.round(ortalama(l.map((x) => x.sure))),
    "en uzun (ms)": Math.round(Math.max(...l.map((x) => x.sure))),
    doluluk: `%${Math.round(100 * ortalama(l.map((x) => x.doluluk)))}`,
    "seçimli varış": `%${Math.round(100 * ortalama(l.map((x) => x.secim)))}`,
    "farklı açılış": Number(ortalama(l.map((x) => x.farkli)).toFixed(1)),
    "testin hamlesi (ort.)": Math.round(ortalama(l.map((x) => x.hamle))),
  }))
);

// Zorluk tablosu: her 10 level bir satır
const satirlar = [];
for (let bas = Math.floor((ILK - 1) / 10) * 10 + 1; bas <= SON; bas += 10) {
  const l = uretilenler.filter((x) => x.no >= bas && x.no < bas + 10);
  if (l.length === 0) continue;
  const normal = l.filter((x) => !x.nefes);
  const nefes = l.filter((x) => x.nefes);
  const yuvarla = (dizi) => (dizi.length ? Number(ortalama(dizi).toFixed(1)) : "-");
  satirlar.push({
    leveller: `${l[0].no}-${l[l.length - 1].no}`,
    "ort. zorluk": yuvarla(l.map((x) => x.zorluk)),
    "normal level": yuvarla(normal.map((x) => x.zorluk)),
    "normal hedef": yuvarla(normal.map((x) => x.hedef)),
    "nefes leveli": yuvarla(nefes.map((x) => x.zorluk)),
    "nefes sayısı": nefes.length,
  });
}
if (satirlar.length > 0) {
  console.log("Zorluk (yaklaşık hamle sayısı):");
  console.table(satirlar);
  const sapma = uretilenler.map((x) => Math.abs(x.zorluk - x.hedef));
  console.log(`Hedeften sapma: ortalama ${ortalama(sapma).toFixed(1)}, en çok ${Math.max(...sapma).toFixed(1)} hamle`);
}

const toplam = SON - ILK + 1;
console.log(`${boyutlar.size} farklı boyut, ${kareOlmayan} level kare değil.`);
console.log(`Hedefi gerçek hamlelerle tutturulan: ${kesinHedef + bulunanHedef}/${toplam} (${kesinHedef} kesin en az, ${bulunanHedef} en iyi bulunan)`);
console.log(`Çıkmaz yol: ${toplamCikmaz}`);
console.log(`${toplam - hataSayisi}/${toplam} level geçti.`);
process.exitCode = hataSayisi === 0 ? 0 : 1;
