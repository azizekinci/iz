// Level numarasından harita üretir: seviyeUret(6), seviyeUret(7), ...
// Aynı numara her bilgisayarda aynı haritayı verir.
//
// Kod bir fonksiyonun içinde duruyor; böylece buradaki isimler
// game.js'tekilerle çakışmaz. Dışarıya sadece seviyeUret çıkar.
const seviyeUret = (() => {
  const YOL = 0;
  const DUVAR = 1;
  const KILITLI = 2; // topu durduran duvar: sonradan yol yapılamaz

  const YONLER = [
    { satir: -1, sutun: 0 },
    { satir: 1, sutun: 0 },
    { satir: 0, sutun: -1 },
    { satir: 0, sutun: 1 },
  ];
  const BASLANGIC = { satir: 1, sutun: 1 };

  // --- Zorluk ayarları ---

  const EN_AZ_DOLULUK = 0.5; // iç alanın en az yarısı yol olmalı

  function boyut(no) {
    if (no <= 15) return 12;
    if (no <= 30) return 13;
    if (no <= 50) return 14;
    return 15;
  }

  // Levelin en az kaç hamle gerektirmesini istiyoruz?
  function hedefHamle(no) {
    return Math.min(16 + Math.floor((no - 6) / 15), 22);
  }

  // --- Seed'li rastgele sayı (mulberry32) ---

  // Math.random her seferinde farklı sonuç verir. Bu ise aynı seed ile
  // hep aynı sayı dizisini üretir. rastgele(n): 0 ile n-1 arası tam sayı.
  function rastgeleYap(seed) {
    let a = seed | 0;
    return (n) => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) % n;
    };
  }

  // --- Harita oyma ---

  // Top bu yönde nerelerde durdurulabilir?
  function duruslar(harita, top, yon) {
    const sonuc = [];
    const acik = (s, t) => harita[s][t] === YOL;
    let { satir, sutun } = top;
    let yeni = 0; // yolda açılacak duvar sayısı

    while (harita[satir + yon.satir][sutun + yon.sutun] !== KILITLI) {
      const oncekiSatir = satir;
      const oncekiSutun = sutun;
      satir += yon.satir;
      sutun += yon.sutun;

      // Yan yana iki yol 2x2'lik boş alan oluşturmasın, koridor kalsın
      const genisler = [1, -1].some(
        (k) =>
          acik(satir + k * yon.sutun, sutun + k * yon.satir) &&
          acik(oncekiSatir + k * yon.sutun, oncekiSutun + k * yon.satir)
      );
      if (genisler) break;

      if (!acik(satir, sutun)) yeni++;
      // Önü zaten yolsa top burada duramaz, devam eder
      if (!acik(satir + yon.satir, sutun + yon.sutun)) {
        sonuc.push({ satir, sutun, yon, yeni });
      }
    }
    return sonuc;
  }

  // Her yer duvarken başlar, topu rastgele kaydırıp geçtiği yerleri açar
  function haritaOy(n, rastgele) {
    const harita = Array.from({ length: n }, (_, s) =>
      Array.from({ length: n }, (_, t) =>
        s === 0 || t === 0 || s === n - 1 || t === n - 1 ? KILITLI : DUVAR
      )
    );
    let top = { ...BASLANGIC };
    harita[top.satir][top.sutun] = YOL;

    const cozum = []; // yapılan hamleler levelin bir çözümüdür
    let gerekli = 0; // son yeni yolu açan hamleye kadar olan kısım yeter
    let oncekiYon = null;
    const hamleSayisi = n * 3 + rastgele(n);

    for (let h = 0; h < hamleSayisi; h++) {
      // Aynı doğrultuda gidip gelme; yeni yol açan duruşlara iki kat şans ver
      const secenekler = [];
      for (const yon of YONLER) {
        if (oncekiYon && (yon.satir === 0) === (oncekiYon.satir === 0)) continue;
        for (const d of duruslar(harita, top, yon)) {
          secenekler.push(d);
          if (d.yeni > 0) secenekler.push(d);
        }
      }
      if (secenekler.length === 0) break;

      const { satir, sutun, yon } = secenekler[rastgele(secenekler.length)];
      while (top.satir !== satir || top.sutun !== sutun) {
        top.satir += yon.satir;
        top.sutun += yon.sutun;
        if (harita[top.satir][top.sutun] !== YOL) gerekli = h + 1;
        harita[top.satir][top.sutun] = YOL;
      }
      harita[satir + yon.satir][sutun + yon.sutun] = KILITLI;
      cozum.push(yon);
      oncekiYon = yon;
    }

    return {
      harita: harita.map((satir) => satir.map((k) => (k === YOL ? YOL : DUVAR))),
      baslangic: { ...BASLANGIC },
      cozum: cozum.slice(0, gerekli),
    };
  }

  // --- Eleme ---

  function doluluk(harita) {
    const yol = harita.flat().filter((k) => k === YOL).length;
    return yol / (harita.length - 2) ** 2;
  }

  // Harita son satıra ve sütuna kadar uzanıyor mu?
  function kenaraUlasiyor(harita) {
    const son = harita.length - 2;
    return harita[son].includes(YOL) && harita.some((satir) => satir[son] === YOL);
  }

  // Çözüm en az kaç hamle sürer? (alt sınır, gerçek sayı daha büyük olabilir)
  // Sadece tek doğrultuda komşusu olan kare, ancak kendi koridorunda
  // kayarak boyanır. Her hamle tek koridorda geçtiği için böyle koridorların
  // sayısı kadar hamle şarttır.
  function hamleAltSiniri(harita, baslangic) {
    const koridorlar = new Set();
    harita.forEach((dizi, s) =>
      dizi.forEach((k, t) => {
        if (k !== YOL || (s === baslangic.satir && t === baslangic.sutun)) return;
        const yatay = dizi[t - 1] === YOL || dizi[t + 1] === YOL;
        const dikey = harita[s - 1][t] === YOL || harita[s + 1][t] === YOL;
        if (yatay === dikey) return;

        // Koridoru, başladığı kareyle adlandır
        let bas = yatay ? t : s;
        while ((yatay ? harita[s][bas - 1] : harita[bas - 1][t]) === YOL) bas--;
        koridorlar.add(yatay ? `yatay ${s},${bas}` : `dikey ${bas},${t}`);
      })
    );
    return koridorlar.size;
  }

  // BFS: başlangıçtan ulaşılan her duruş noktasından başlangıca dönülebiliyor mu?
  function sikismaYok(harita, baslangic) {
    const n = harita.length;
    const ilk = baslangic.satir * n + baslangic.sutun;

    // İleri BFS: bütün duruşları bul, hangi duruşa nereden gelindiğini yaz
    const gelenler = new Map([[ilk, []]]);
    const kuyruk = [ilk];
    for (const yer of kuyruk) {
      for (const yon of YONLER) {
        let s = Math.floor(yer / n);
        let t = yer % n;
        while (harita[s + yon.satir][t + yon.sutun] === YOL) {
          s += yon.satir;
          t += yon.sutun;
        }
        const hedef = s * n + t;
        if (!gelenler.has(hedef)) {
          gelenler.set(hedef, []);
          kuyruk.push(hedef);
        }
        gelenler.get(hedef).push(yer);
      }
    }

    // Geri BFS: başlangıçtan okları tersine izle. Bütün duruşlara
    // ulaşıyorsak hepsinden başlangıca bir yol var demektir.
    const donebilen = new Set([ilk]);
    for (const yer of donebilen) {
      for (const onceki of gelenler.get(yer)) donebilen.add(onceki);
    }
    return donebilen.size === gelenler.size;
  }

  // --- Üretim ---

  return function seviyeUret(no) {
    const rastgele = rastgeleYap(no);
    const n = boyut(no);

    for (let deneme = 0; ; deneme++) {
      const seviye = haritaOy(n, rastgele);
      // Uygun harita uzun süre çıkmazsa zorluk hedefini azar azar düşür
      const hedef = hedefHamle(no) - Math.floor(deneme / 5000);

      if (
        kenaraUlasiyor(seviye.harita) &&
        doluluk(seviye.harita) >= EN_AZ_DOLULUK &&
        hamleAltSiniri(seviye.harita, seviye.baslangic) >= hedef &&
        sikismaYok(seviye.harita, seviye.baslangic)
      ) {
        return seviye;
      }
    }
  };
})();
