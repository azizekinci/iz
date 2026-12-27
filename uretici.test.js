// Üretilen levelleri denetler. Kontroller uretici.js'in kendi
// fonksiyonlarını kullanmaz; yoksa oradaki bir hata burada da gizlenirdi.
// Çalıştırmak için: node uretici.test.js [ilk] [son]   (varsayılan 6 300)

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const kaynak = fs.readFileSync(path.join(__dirname, "uretici.js"), "utf8");
const seviyeUret = vm.runInThisContext(kaynak + "\n;seviyeUret;");

const ILK = Number(process.argv[2] || 6);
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

// Bir yerden ulaşılabilen bütün duruş noktaları (BFS)
function ulasilanlar(harita, ilk) {
  const gorulen = new Set([ilk.join()]);
  const kuyruk = [ilk];
  for (const yer of kuyruk) {
    for (const yon of YONLER) {
      const hedef = kaydir(harita, yer, yon).yer;
      if (gorulen.has(hedef.join())) continue;
      gorulen.add(hedef.join());
      kuyruk.push(hedef);
    }
  }
  return kuyruk;
}

function hatalar({ harita, baslangic, cozum }) {
  const sonuc = [];
  const n = harita.length;
  const ilk = [baslangic.satir, baslangic.sutun];

  if (n > 15 || harita.some((satir) => satir.length !== n)) sonuc.push("boyut yanlış");
  if (harita.flat().some((k) => k !== 0 && k !== 1)) sonuc.push("0 ve 1 dışında değer");
  for (let i = 0; i < n; i++) {
    if (!(harita[0][i] && harita[n - 1][i] && harita[i][0] && harita[i][n - 1])) {
      return [...sonuc, "dış kenar açık"];
    }
  }
  if (harita[ilk[0]][ilk[1]] !== 0) return [...sonuc, "top duvarda başlıyor"];

  // Çözülebiliyor mu? Çözümü oyna, bütün yollar boyanmalı
  const boyali = new Set([ilk.join()]);
  let yer = ilk;
  for (const yon of cozum) {
    const kayma = kaydir(harita, yer, [yon.satir, yon.sutun]);
    kayma.gecilen.forEach((k) => boyali.add(k));
    yer = kayma.yer;
  }
  if (boyali.size !== harita.flat().filter((k) => k === 0).length) sonuc.push("çözüm bitirmiyor");

  // Sıkışma var mı? Her duruştan başlangıca dönülebilmeli
  const sikisan = ulasilanlar(harita, ilk).filter(
    (d) => !ulasilanlar(harita, d).some((y) => y.join() === ilk.join())
  );
  if (sikisan.length > 0) sonuc.push(`${sikisan.length} noktada sıkışılıyor`);
  return sonuc;
}

// --- Çalıştır ---

const gorulen = new Map(); // harita -> level numarası
const gruplar = new Map(); // boyut -> o boyuttaki levellerin ölçümleri
let hataSayisi = 0;

for (let no = ILK; no <= SON; no++) {
  const t0 = performance.now();
  const seviye = seviyeUret(no);
  const sure = performance.now() - t0;

  const sorunlar = hatalar(seviye);
  const metin = JSON.stringify(seviye.harita);
  if (JSON.stringify(seviyeUret(no).harita) !== metin) sorunlar.push("ikinci üretim farklı");
  if (gorulen.has(metin)) sorunlar.push(`${gorulen.get(metin)}. level ile aynı`);
  gorulen.set(metin, no);

  if (sorunlar.length > 0) {
    hataSayisi++;
    console.log(`KALDI  Seviye ${no}: ${sorunlar.join(", ")}`);
  }
  const n = seviye.harita.length;
  if (!gruplar.has(n)) gruplar.set(n, []);
  gruplar.get(n).push({ no, sure, cozum: seviye.cozum.length });
}

const ortalama = (dizi) => dizi.reduce((a, b) => a + b, 0) / dizi.length;
const tablo = [...gruplar].map(([n, l]) => ({
  leveller: `${l[0].no}-${l[l.length - 1].no}`,
  boyut: `${n}x${n}`,
  "ort. üretim (ms)": Math.round(ortalama(l.map((x) => x.sure))),
  "en uzun (ms)": Math.round(Math.max(...l.map((x) => x.sure))),
  "ort. hazır çözüm (hamle)": Math.round(ortalama(l.map((x) => x.cozum))),
}));
console.table(tablo);

const toplam = SON - ILK + 1;
console.log(`${toplam - hataSayisi}/${toplam} level geçti.`);
process.exitCode = hataSayisi === 0 ? 0 : 1;
