// 1-300 arası levellerin hamle hedefini hesaplar ve hedefler.js'e yazar.
//
// !!! ÖNEMLİ: uretici.js'te harita üretimi (veya seviyeler.js'teki bir harita)
// değişirse hedefler eski haritalara ait kalır. Bu betiği yeniden çalıştır:
//
//   node hedef-hesapla.js        (hesapla, boş belleğe göre yaklaşık 1-3 dakika)
//   node uretici.test.js         (her hedefi gerçek hamlelerle dene)
//
// Her level için: hızlı arama iyi bir çözüm bulur, kesin arama daha kısası var
// mı diye bütün durumları gezer. 5 saniyede kanıtlanamazsa çok daha geniş bir
// hızlı aramayla bulunan en iyi çözüm yazılır.

const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { Worker, isMainThread, parentPort, workerData: tur } = require("worker_threads");

const SON_LEVEL = 300;
const KESIN_SURE = 5000; // milisaniye
const ILK_GENISLIK = 1000;
const GUCLU_GENISLIK = 20000;

// Levellerin çoğu az bellekle çözülür. 1. tur bunları bütün çekirdeklerle hızlıca
// bitirir; 2. tur yalnızca kalanları, çok bellekle ve daha az işçiyle çözer.
// bellek: bir işçinin en çok kullanacağı (yaklaşık bayt)
const TURLAR = [
  { durumSiniri: 1000000, bellek: 150e6, guclu: false },
  { durumSiniri: 8000000, bellek: 500e6, guclu: true },
];

if (isMainThread) basla();
else hesapla();

async function basla() {
  const t0 = Date.now();
  const sonuclar = [];
  let leveller = Array.from({ length: SON_LEVEL }, (_, i) => i + 1);
  for (const tur of TURLAR) {
    if (leveller.length > 0) await dagit(leveller, tur, sonuclar);
    leveller = leveller.filter((no) => !sonuclar[no - 1].kesin);
  }
  yaz(sonuclar, t0);
}

// Levelleri işçilere birer birer dağıtır; hepsi bitince tamamlanır
function dagit(leveller, tur, sonuclar) {
  // İki çekirdek ve boş belleğin yarısı bilgisayara kalsın
  const isciSayisi = Math.max(
    1,
    Math.min(os.cpus().length - 2, leveller.length, Math.floor(os.freemem() / 2 / tur.bellek))
  );
  console.log(`${leveller.length} level, ${isciSayisi} işçi`);
  const kuyruk = [...leveller];

  const isciler = Array.from({ length: isciSayisi }, () => {
    const isci = new Worker(__filename, { workerData: tur });
    return new Promise((bitti) => {
      const isVer = () => {
        if (kuyruk.length > 0) isci.postMessage({ no: kuyruk[0], onceki: sonuclar[kuyruk.shift() - 1] });
        else bitti(isci.terminate());
      };
      isci.on("message", ({ no, cozum, kesin }) => {
        sonuclar[no - 1] = { cozum, kesin };
        isVer();
      });
      // Bir işçi hata verirse yarım dosya yazmadan dur
      isci.on("error", (hata) => {
        console.error(hata);
        process.exit(1);
      });
      isVer();
    });
  });
  return Promise.all(isciler);
}

function yaz(sonuclar, t0) {
  const satirlar = sonuclar.map(
    ({ cozum, kesin }, i) => `  { cozum: "${cozum}", kesin: ${kesin} }, // ${i + 1}: ${cozum.length}`
  );
  const metin = `// Bu dosyayı hedef-hesapla.js yazar, elle değiştirme.
// Sırayla 1., 2., 3. ... levelin bulunan en kısa çözümü; hedef onun uzunluğudur.
// kesin: true ise daha kısa çözüm olmadığı kanıtlandı.
const HEDEFLER = [
${satirlar.join("\n")}
];
`;
  fs.writeFileSync(path.join(__dirname, "hedefler.js"), metin);

  const kesin = sonuclar.filter((s) => s.kesin).length;
  console.log(`Kesin en az hamle: ${kesin}, en iyi bulunan: ${SON_LEVEL - kesin}`);
  const digerleri = sonuclar.flatMap((s, i) => (s.kesin ? [] : `${i + 1} (${s.cozum.length} hamle)`));
  if (digerleri.length > 0) console.log(`Kanıtlanamayan leveller: ${digerleri.join(", ")}`);
  console.log(`hedefler.js yazıldı, ${Math.round((Date.now() - t0) / 1000)} saniye sürdü.`);
}

// İşçi: gelen her leveli çözer
function hesapla() {
  const oku = (ad) => fs.readFileSync(path.join(__dirname, ad), "utf8");
  const seviyeler = vm.runInThisContext(oku("seviyeler.js") + "\n;SEVIYELER;");
  const seviyeUret = vm.runInThisContext(oku("uretici.js") + "\n;seviyeUret;");
  const cozucu = vm.runInThisContext(oku("cozucu.js") + "\n;cozucuKur();");

  parentPort.on("message", ({ no, onceki }) => {
    const seviye = no <= seviyeler.length ? seviyeler[no - 1] : seviyeUret(no);
    const p = cozucu.hazirla(seviye);
    const kisasi = (a, b) => (!a || (b && b.length < a.length) ? b : a);

    const enIyi = onceki ? onceki.cozum : kisasi(cozucu.isinArama(p, ILK_GENISLIK), seviye.cozum);
    if (!enIyi) throw new Error(`Seviye ${no} çözülemedi`);
    let { cozum, kesin } = cozucu.kesinArama(p, enIyi, KESIN_SURE, tur.durumSiniri);
    if (!kesin && tur.guclu) cozum = kisasi(cozum, cozucu.isinArama(p, GUCLU_GENISLIK));
    parentPort.postMessage({ no, cozum, kesin });
  });
}
