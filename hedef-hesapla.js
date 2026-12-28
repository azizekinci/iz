// 1-300 arası levellerin hamle hedefini hesaplar, haritalarıyla birlikte
// hedefler.js'e yazar. Böylece oyun bu levelleri üretmek için beklemez.
//
// !!! ÖNEMLİ: uretici.js'te harita üretimi (veya seviyeler.js'teki bir harita)
// değişirse hedefler.js'te eski haritalar kalır. Bu betiği yeniden çalıştır:
//
//   node hedef-hesapla.js        (hesapla, yaklaşık 2-3 dakika)
//   node uretici.test.js         (her hedefi gerçek hamlelerle dene)
//
// Her level için: hızlı arama değişik ayarlarla iyi bir çözüm bulur, kesin arama
// daha kısası var mı diye bütün durumları gezer. Büyük ve açık haritalarda
// durum sayısı çok fazladır, orada bulunan en iyi çözüm yazılır.

const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { Worker, isMainThread, parentPort } = require("worker_threads");

const SON_LEVEL = 300;
// Hızlı aramalar: [genişlik, puan ayarı (cozucu.js)]
const ARAMALAR = [[1000, 0.3], [1000, 0.6], [1000, 0.9], [2500, 0.45]];
const KESIN_SURE = 3000; // milisaniye
const DURUM_SINIRI = 1000000;
const BELLEK = 150e6; // bir işçinin en çok kullanacağı (yaklaşık bayt)

if (isMainThread) basla();
else hesapla();

async function basla() {
  const t0 = Date.now();
  const sonuclar = [];
  await dagit(Array.from({ length: SON_LEVEL }, (_, i) => i + 1), sonuclar);
  yaz(sonuclar, t0);
}

// Levelleri işçilere birer birer dağıtır; hepsi bitince tamamlanır
function dagit(leveller, sonuclar) {
  // İki çekirdek ve boş belleğin yarısı bilgisayara kalsın
  const isciSayisi = Math.max(
    1,
    Math.min(os.cpus().length - 2, leveller.length, Math.floor(os.freemem() / 2 / BELLEK))
  );
  console.log(`${leveller.length} level, ${isciSayisi} işçi`);
  const kuyruk = [...leveller];

  const isciler = Array.from({ length: isciSayisi }, () => {
    const isci = new Worker(__filename);
    return new Promise((bitti) => {
      const isVer = () => {
        if (kuyruk.length > 0) isci.postMessage(kuyruk.shift());
        else bitti(isci.terminate());
      };
      isci.on("message", ({ no, kod, cozum, kesin }) => {
        sonuclar[no - 1] = { kod, cozum, kesin };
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
    ({ kod, cozum, kesin }, i) =>
      `  { kod: "${kod}", cozum: "${cozum}", kesin: ${kesin} }, // ${i + 1}: ${cozum.length}`
  );
  const metin = `// Bu dosyayı hedef-hesapla.js yazar, elle değiştirme.
// Sırayla 1., 2., 3. ... levelin bulunan en kısa çözümü; hedef onun uzunluğudur.
// kesin: true ise daha kısa çözüm olmadığı kanıtlandı.
// kod: levelin haritası (game.js'teki koduAc çözer).
const HEDEFLER = [
${satirlar.join("\n")}
];
`;
  fs.writeFileSync(path.join(__dirname, "hedefler.js"), metin);

  const kesin = sonuclar.filter((s) => s.kesin).length;
  console.log(`Kesin en az hamle: ${kesin}, en iyi bulunan: ${SON_LEVEL - kesin}`);
  console.log(`hedefler.js yazıldı, ${Math.round((Date.now() - t0) / 1000)} saniye sürdü.`);
}

// Haritayı kısaca yazar; biçimi game.js'teki koduAc'ta açıklanır
function kodla({ harita, baslangic }) {
  const satirlar = harita.map((satir) => parseInt(satir.join(""), 2).toString(36));
  return `${baslangic.satir} ${baslangic.sutun} ${satirlar.join(".")}`;
}

// İşçi: gelen her leveli çözer
function hesapla() {
  const oku = (ad) => fs.readFileSync(path.join(__dirname, ad), "utf8");
  const seviyeler = vm.runInThisContext(oku("seviyeler.js") + "\n;SEVIYELER;");
  const seviyeUret = vm.runInThisContext(oku("uretici.js") + "\n;seviyeUret;");
  const cozucu = vm.runInThisContext(oku("cozucu.js") + "\n;cozucuKur();");

  parentPort.on("message", (no) => {
    const seviye = no <= seviyeler.length ? seviyeler[no - 1] : seviyeUret(no);
    const p = cozucu.hazirla(seviye);
    const bulunan = ARAMALAR.map(([genislik, ayar]) => cozucu.isinArama(p, genislik, ayar));
    const enIyi = [...bulunan, seviye.cozum]
      .filter(Boolean)
      .reduce((a, b) => (b.length < a.length ? b : a));
    parentPort.postMessage({ no, kod: kodla(seviye), ...cozucu.kesinArama(p, enIyi, KESIN_SURE, DURUM_SINIRI) });
  });
}
