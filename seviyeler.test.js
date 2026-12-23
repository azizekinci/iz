// Her levelin çözülebildiğini kontrol eder ve en az hamle sayısını yazar.
// Çalıştırmak için: node seviyeler.test.js

const DURUM_SINIRI = 3000000; // bellek dolmasın diye üst sınır

const YONLER = [
  { ad: "Yukarı", satir: -1, sutun: 0 },
  { ad: "Aşağı", satir: 1, sutun: 0 },
  { ad: "Sol", satir: 0, sutun: -1 },
  { ad: "Sağ", satir: 0, sutun: 1 },
];

// Haritanın kurallara uyup uymadığına bakar; sorun yoksa null döndürür
function bicimHatasi({ harita, baslangic }) {
  const sonSatir = harita.length - 1;
  const sonSutun = harita[0].length - 1;
  for (let s = 0; s <= sonSatir; s++) {
    if (harita[s].length !== sonSutun + 1) return `${s}. satırın uzunluğu farklı`;
    for (let t = 0; t <= sonSutun; t++) {
      const deger = harita[s][t];
      if (deger !== 0 && deger !== 1) return `(${s},${t}) 0 veya 1 değil`;
      const kenar = s === 0 || t === 0 || s === sonSatir || t === sonSutun;
      if (kenar && deger !== 1) return `(${s},${t}) dış kenar ama duvar değil`;
    }
  }
  if (harita[baslangic.satir]?.[baslangic.sutun] !== 0) return "top yolda başlamıyor";
  return null;
}

// BFS ile en kısa çözümü arar.
// Durum = topun yeri + boyalı kareler. Boyalı kareler tek bir büyük sayıda
// tutulur: i numaralı kare boyalıysa sayının i. biti 1'dir.
function coz({ harita, baslangic }) {
  // Yol karelerini numarala
  const kareler = [];
  const numara = harita.map((satir) => satir.map(() => -1));
  harita.forEach((satir, s) =>
    satir.forEach((deger, t) => {
      if (deger === 0) numara[s][t] = kareler.push([s, t]) - 1;
    })
  );
  const hepsiBoyali = (1n << BigInt(kareler.length)) - 1n;

  // Her kareden her yöne: top nerede durur, hangi kareleri boyar?
  const kaymalar = kareler.map(([s, t]) =>
    YONLER.map((yon) => {
      let boya = 0n;
      let satir = s;
      let sutun = t;
      while (harita[satir + yon.satir][sutun + yon.sutun] !== 1) {
        satir += yon.satir;
        sutun += yon.sutun;
        boya |= 1n << BigInt(numara[satir][sutun]);
      }
      return { hedef: numara[satir][sutun], boya };
    })
  );

  const ilkYer = numara[baslangic.satir][baslangic.sutun];
  const ilk = { yer: ilkYer, boyali: 1n << BigInt(ilkYer), onceki: null, yon: null };
  const gorulen = kareler.map(() => new Set()); // gorulen[yer] = boyalı halleri
  gorulen[ilkYer].add(ilk.boyali);
  const kuyruk = [ilk];

  for (let i = 0; i < kuyruk.length; i++) {
    const durum = kuyruk[i];
    if (durum.boyali === hepsiBoyali) {
      const cozum = [];
      for (let d = durum; d.onceki; d = d.onceki) cozum.unshift(d.yon);
      return { sonuc: "çözüldü", cozum, durumSayisi: kuyruk.length };
    }
    if (kuyruk.length > DURUM_SINIRI) {
      return { sonuc: "sınır aşıldı", durumSayisi: kuyruk.length };
    }

    kaymalar[durum.yer].forEach(({ hedef, boya }, y) => {
      const boyali = durum.boyali | boya;
      if (gorulen[hedef].has(boyali)) return;
      gorulen[hedef].add(boyali);
      kuyruk.push({ yer: hedef, boyali, onceki: durum, yon: YONLER[y].ad });
    });
  }
  return { sonuc: "çözülemez", durumSayisi: kuyruk.length };
}

// --- Çalıştır ---

const fs = require("fs");
const path = require("path");
const vm = require("vm");

// seviyeler.js export kullanmadığı için dosyayı okuyup çalıştırıyoruz
const kaynak = fs.readFileSync(path.join(__dirname, "seviyeler.js"), "utf8");
const seviyeler = vm.runInNewContext(kaynak + "\n;SEVIYELER;");

let hataSayisi = 0;
seviyeler.forEach((seviye, i) => {
  const boyut = `${seviye.harita.length}x${seviye.harita[0].length}`;
  const hata = bicimHatasi(seviye);
  const { sonuc, cozum, durumSayisi } = hata ? { sonuc: hata } : coz(seviye);

  if (cozum) {
    console.log(`GEÇTİ  Seviye ${i + 1} (${boyut}): en az ${cozum.length} hamle, ${durumSayisi} durum`);
    console.log(`       ${cozum.join(", ")}`);
  } else {
    hataSayisi++;
    console.log(`KALDI  Seviye ${i + 1} (${boyut}): ${sonuc}`);
  }
});

console.log(hataSayisi === 0 ? "\nBütün leveller çözülebilir." : `\n${hataSayisi} level hatalı.`);
process.exitCode = hataSayisi === 0 ? 0 : 1;
