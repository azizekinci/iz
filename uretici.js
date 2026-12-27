// Level numarasından harita üretir: seviyeUret(6), seviyeUret(7), ...
// Aynı numara her bilgisayarda aynı haritayı verir.
//
// Adımlar:
//   1. Her yer duvarken dört kenarı dolaşan bir çerçeve yol aç, sonra
//      topu rastgele kaydırıp geçtiği yerleri yol yap.
//   2. Çıkmaz yolları başka bir yola bağla.
//   3. Küçük değişikliklerle (yol ekle / yol sil) haritanın kusurlarını azalt.
//   4. Kusur kalmadıysa haritayı rastgele aynalayıp ver, kaldıysa baştan başla.
//
// Kod bir fonksiyonun içinde duruyor; böylece buradaki isimler
// game.js'tekilerle çakışmaz. Dışarıya sadece seviyeUret çıkar.
const seviyeUret = (() => {
  const YOL = 0;
  const DUVAR = 1;
  const KILITLI = 2; // topu durduran duvar: oyma sırasında yol yapılamaz

  // --- Ayarlar ---

  const EN_AZ_DOLULUK = 0.58; // iç alanın en az bu kadarı yol olmalı
  const EN_COK_GIRINTI = 0.1; // dışarıya bağlı duvarların iç alana oranı
  const EN_AZ_GIRINTI_HAKKI = 6; // küçük haritalar birbirine benzemesin diye (kare)
  const EN_COK_ZIKZAK = 1;
  const IYILESTIRME_SAYISI = 4000; // bir haritadan vazgeçmeden önceki deneme

  const EN_KISA_KENAR = 8;
  const EN_UZUN_KENAR = 15;

  // Levelin en az kaç hamle gerektirmesini istiyoruz? Büyük haritada daha
  // çok hamle gerekir; oran da 100. levele kadar yavaşça artar.
  function hedefHamle(no, icAlan) {
    const oran = 0.11 + 0.03 * Math.min(no / 100, 1);
    return Math.round(icAlan * oran);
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

  // --- Harita işlemleri ---

  // Üretirken harita hızlı olsun diye tek boyutlu dizidir: h[satir * n + sutun].
  // n sütun sayısıdır; satır sayısı h.length / n olur.
  // Böylece bir yöne gitmek tek sayı eklemektir: yukarı -n, aşağı +n, sol -1, sağ +1.
  const yonListeleri = {}; // her seferinde yeni dizi oluşturmamak için
  const yonleri = (n) => (yonListeleri[n] ??= [-n, n, -1, 1]);
  const satirSayisi = (h, n) => h.length / n;
  const icAlan = (h, n) => (satirSayisi(h, n) - 2) * (n - 2);
  const girintiHakki = (h, n) =>
    Math.max(EN_AZ_GIRINTI_HAKKI, Math.ceil(icAlan(h, n) * EN_COK_GIRINTI));
  const baslangicYeri = (n) => n + 1; // satır 1, sütun 1

  function yolKomsusu(h, n, yer) {
    let sayi = 0;
    if (h[yer - n] === YOL) sayi++;
    if (h[yer + n] === YOL) sayi++;
    if (h[yer - 1] === YOL) sayi++;
    if (h[yer + 1] === YOL) sayi++;
    return sayi;
  }

  // Bu kare 2x2'lik açık bir alanın parçası mı? (yollar koridor kalsın)
  function genisAlanda(h, n, yer) {
    const acik = (a, b) =>
      h[yer + a] === YOL && h[yer + b] === YOL && h[yer + a + b] === YOL;
    return acik(-n, -1) || acik(-n, 1) || acik(n, -1) || acik(n, 1);
  }

  // --- 1. Oyma ---

  function kenarlariDoldur(dizi, n, deger) {
    for (let yer = 0; yer < dizi.length; yer++) {
      const sutun = yer % n;
      const kenarda = yer < n || yer >= dizi.length - n || sutun === 0 || sutun === n - 1;
      if (kenarda) dizi[yer] = deger;
    }
  }

  // Dört kenarı dolaşan bir halka açar. Halka dümdüz olsaydı top sadece dört
  // köşede durur, içeri hiç giremezdi. Bu yüzden kenardan içeri birkaç
  // dikdörtgen girinti koyar; halka bunların etrafından dolaşır.
  function cerceveAc(h, n, rastgele) {
    const m = satirSayisi(h, n);
    const disarda = new Uint8Array(h.length);
    kenarlariDoldur(disarda, n, 1);

    let kalan = girintiHakki(h, n); // girinti bütçesi
    for (let i = 0; i < 6; i++) {
      const en = 2 + rastgele(4);
      const derinlik = 2 + rastgele(2);
      if (en * derinlik > kalan) continue;
      kalan -= en * derinlik;

      const kenar = rastgele(4); // üst, alt, sol, sağ
      const uzunluk = kenar < 2 ? n : m;
      const kayma = 1 + rastgele(uzunluk - 1 - en); // kenar boyunca nereden başlıyor
      for (let a = 0; a < en; a++) {
        for (let b = 1; b <= derinlik; b++) {
          const x = kayma + a;
          const yer = [b * n + x, (m - 1 - b) * n + x, x * n + b, x * n + n - 1 - b][kenar];
          disarda[yer] = 1;
        }
      }
    }
    if (disarda[baslangicYeri(n)]) return false;

    // Dışarıya (çapraz da olsa) değen iç kareler halkayı oluşturur
    for (let yer = n; yer < h.length - n; yer++) {
      if (disarda[yer]) continue;
      const degiyor = [-n - 1, -n, -n + 1, -1, 1, n - 1, n, n + 1].some((k) => disarda[yer + k]);
      if (degiyor) h[yer] = YOL;
    }
    return !h.some((k, yer) => k === YOL && genisAlanda(h, n, yer));
  }

  function haritaOy(m, n, rastgele) {
    const h = new Uint8Array(m * n);
    do h.fill(DUVAR);
    while (!cerceveAc(h, n, rastgele));
    kenarlariDoldur(h, n, KILITLI);
    let top = baslangicYeri(n);

    let oncekiYon = 0;
    for (let hamle = 0; hamle < (m + n) * 1.5; hamle++) {
      // Topun durdurulabileceği yerleri topla
      const secenekler = [];
      for (const yon of yonleri(n)) {
        if (Math.abs(yon) === Math.abs(oncekiYon)) continue; // aynı doğrultu
        for (let yer = top + yon; h[yer] !== KILITLI; yer += yon) {
          const eski = h[yer];
          h[yer] = YOL;
          const genis = genisAlanda(h, n, yer);
          h[yer] = eski;
          if (genis) break;
          // Önü zaten yolsa top burada duramaz
          if (h[yer + yon] !== YOL) secenekler.push({ yer, yon });
        }
      }
      if (secenekler.length === 0) break;

      const { yer, yon } = secenekler[rastgele(secenekler.length)];
      while (top !== yer) {
        top += yon;
        h[top] = YOL;
      }
      h[top + yon] = KILITLI;
      oncekiYon = yon;
    }
    return h.map((k) => (k === YOL ? YOL : DUVAR));
  }

  // --- 2. Çıkmazlar ---

  // Bir yol karesinden duvarların içine girip, en çok bir kez dönerek başka
  // bir yola bağlanır. Açtığı kareleri döndürür, olmazsa hiçbir şey açmaz.
  function yolEkle(h, n, yer, rastgele) {
    const acilan = [];
    let yon = yonleri(n)[rastgele(4)];
    const donus = rastgele(2) ? 1 + rastgele(n) : 0; // kaçıncı karede dönecek

    for (;;) {
      yer += yon;
      if (h[yer] === YOL) return acilan;
      const satir = Math.floor(yer / n);
      const sutun = yer % n;
      const disarda =
        satir < 1 || sutun < 1 || satir > satirSayisi(h, n) - 2 || sutun > n - 2;
      if (!disarda) {
        h[yer] = YOL;
        acilan.push(yer);
      }
      if (disarda || genisAlanda(h, n, yer)) {
        for (const a of acilan) h[a] = DUVAR;
        return [];
      }
      if (acilan.length === donus) {
        yon = (Math.abs(yon) === 1 ? n : 1) * (rastgele(2) ? 1 : -1);
      }
    }
  }

  // Her çıkmazı başka bir yola bağlar; bağlanamıyorsa çıkmazı duvarla kapatır
  function cikmazlariGider(h, n, rastgele) {
    for (;;) {
      const cikmaz = h.findIndex((k, yer) => k === YOL && yolKomsusu(h, n, yer) < 2);
      if (cikmaz === -1) return true;

      let baglandi = false;
      for (let i = 0; i < 12 && !baglandi; i++) {
        baglandi = yolEkle(h, n, cikmaz, rastgele).length > 0;
      }
      if (!baglandi) {
        if (cikmaz === baslangicYeri(n)) return false;
        h[cikmaz] = DUVAR;
      }
    }
  }

  // --- 3. Kusur puanı ---

  // Topun gidebildiği her yeri gezer (BFS) ve iki şeyi sayar:
  // - sikisan: başlangıca geri dönülemeyen duruş noktaları
  // - boyanamayan: hiçbir kaymanın geçmediği yol kareleri
  // İkisi de 0 ise level her zaman bitirilebilir: oyuncu nerede olursa olsun
  // başlangıca dönüp oradan istediği kareye ulaşabilir.
  function topuGezdir(h, n) {
    const ilk = baslangicYeri(n);
    const gecildi = new Uint8Array(h.length);
    const sira = new Int16Array(h.length).fill(-1); // duruşun kuyruktaki sırası
    const kuyruk = [ilk];
    const hedefler = []; // hedefler[4 * i + y]: i. duruştan y yönüne kayınca
    gecildi[ilk] = 1;
    sira[ilk] = 0;

    for (let i = 0; i < kuyruk.length; i++) {
      for (const yon of yonleri(n)) {
        let yer = kuyruk[i];
        while (h[yer + yon] === YOL) {
          yer += yon;
          gecildi[yer] = 1;
        }
        if (sira[yer] === -1) {
          sira[yer] = kuyruk.length;
          kuyruk.push(yer);
        }
        hedefler.push(sira[yer]);
      }
    }

    // Dönebilen bir duruşa kayabilen duruş da dönebilir.
    // Yeni bir şey öğrenilmeyene kadar tekrarla.
    const donebilir = new Uint8Array(kuyruk.length);
    donebilir[0] = 1;
    let donebilenSayisi = 1;
    for (let degisti = true; degisti; ) {
      degisti = false;
      for (let i = kuyruk.length - 1; i > 0; i--) {
        if (donebilir[i]) continue;
        for (let y = 0; y < 4; y++) {
          if (!donebilir[hedefler[4 * i + y]]) continue;
          donebilir[i] = 1;
          donebilenSayisi++;
          degisti = true;
          break;
        }
      }
    }

    let boyanamayan = 0;
    for (let i = 0; i < h.length; i++) if (h[i] === YOL && !gecildi[i]) boyanamayan++;
    return { sikisan: kuyruk.length - donebilenSayisi, boyanamayan };
  }

  // Dış kenara bağlı iç duvarlar. Azsa yollar dört kenara ulaşıyor ve
  // duvarlar içeride ada gibi kalıyor demektir.
  function girintiSay(h, n) {
    const m = satirSayisi(h, n);
    const gorulen = new Uint8Array(h.length);
    const kuyruk = [];
    const ekle = (yer) => {
      if (h[yer] !== DUVAR || gorulen[yer]) return;
      gorulen[yer] = 1;
      kuyruk.push(yer);
    };
    for (let t = 1; t < n - 1; t++) {
      ekle(n + t);
      ekle((m - 2) * n + t);
    }
    for (let s = 1; s < m - 1; s++) {
      ekle(s * n + 1);
      ekle(s * n + n - 2);
    }
    for (let i = 0; i < kuyruk.length; i++) {
      for (const yon of yonleri(n)) {
        const yer = kuyruk[i] + yon;
        const sutun = yer % n;
        if (yer > n && yer < h.length - n && sutun > 0 && sutun < n - 1) ekle(yer);
      }
    }
    return kuyruk.length;
  }

  // Düz yol parçalarına (koridorlara) bakıp iki şeyi sayar:
  // - zikzak: iki kare sonra ters yöne dönen basamaklar
  // - hamle: levelin en az kaç hamle sürdüğü (alt sınır). Yan komşusu olmayan
  //   kare ancak kendi koridorunda kayarak boyanır, yani böyle her koridor
  //   en az bir hamle ister.
  function koridorlariSay(h, n) {
    let zikzak = 0;
    let hamle = 0;
    for (const [ileri, yan] of [[1, n], [n, 1]]) {
      for (let bas = n; bas < h.length - n; bas++) {
        // Koridor burada başlıyor ve en az iki kare mi?
        if (h[bas] !== YOL || h[bas - ileri] === YOL || h[bas + ileri] !== YOL) continue;

        let sart = false;
        let son = bas;
        for (let yer = bas; h[yer] === YOL; yer += ileri) {
          son = yer;
          const yaniBos = h[yer + yan] !== YOL && h[yer - yan] !== YOL;
          if (yaniBos && yer !== baslangicYeri(n)) sart = true;
        }
        if (sart) hamle++;

        if (son === bas + ileri) {
          const basYon = (h[bas + yan] === YOL) - (h[bas - yan] === YOL);
          const sonYon = (h[son + yan] === YOL) - (h[son - yan] === YOL);
          if (basYon * sonYon === -1) zikzak++;
        }
      }
    }
    return { zikzak, hamle };
  }

  // 0: harita bütün şartları sağlıyor. Büyüdükçe daha kötü.
  // Puan sınırı geçtiyse harita zaten kabul edilmeyecektir; o zaman en yavaş
  // adım olan topuGezdir'i atlar.
  function kusurPuani(h, n, hedef, sinir = Infinity) {
    const ic = icAlan(h, n);
    let yol = 0;
    for (const k of h) if (k === YOL) yol++;
    const { zikzak, hamle } = koridorlariSay(h, n);
    const fazla = (deger, izin) => Math.max(0, deger - izin);

    const sekil =
      fazla(girintiSay(h, n), girintiHakki(h, n)) +
      2 * fazla(zikzak, EN_COK_ZIKZAK) +
      2 * fazla(hedef, hamle) +
      fazla(Math.ceil(ic * EN_AZ_DOLULUK), yol);
    if (sekil > sinir) return sekil;

    const { sikisan, boyanamayan } = topuGezdir(h, n);
    return sekil + sikisan + boyanamayan;
  }

  // --- 3. İyileştirme ---

  // Rastgele bir yol parçasını, iki ucundaki kavşaklara kadar duvar yapar.
  // Kavşakların en az iki yolu kalmıyorsa vazgeçer. Kapattıklarını döndürür.
  function yolSil(h, n, rastgele) {
    const ilk = baslangicYeri(n);
    const kapanan = [];
    const yer = rastgele(h.length);
    if (h[yer] !== YOL || yer === ilk || yolKomsusu(h, n, yer) !== 2) return kapanan;

    const kuyruk = [yer];
    const uclar = [];
    const gorulen = new Set(kuyruk);
    for (const k of kuyruk) {
      if (k === ilk || yolKomsusu(h, n, k) !== 2) {
        uclar.push(k);
        continue;
      }
      kapanan.push(k);
      for (const yon of yonleri(n)) {
        if (h[k + yon] !== YOL || gorulen.has(k + yon)) continue;
        gorulen.add(k + yon);
        kuyruk.push(k + yon);
      }
    }
    for (const k of kapanan) h[k] = DUVAR;
    if (uclar.every((k) => yolKomsusu(h, n, k) >= 2)) return kapanan;
    for (const k of kapanan) h[k] = YOL;
    return [];
  }

  // Rastgele değişiklik yapar; harita kötüleştiyse geri alır.
  // Çıkmaz oluşturmaz: eklenen yolun iki ucu bağlıdır, silinen parça
  // kavşaktan kavşağadır.
  function iyilestir(h, n, hedef, rastgele) {
    let puan = kusurPuani(h, n, hedef);
    for (let i = 0; i < IYILESTIRME_SAYISI && puan > 0; i++) {
      const eski = h.slice();
      const secim = rastgele(3); // 0: ekle, 1: sil, 2: sil ve ekle
      let degisen = 0;
      if (secim > 0) degisen += yolSil(h, n, rastgele).length;
      if (secim !== 1) {
        const yer = rastgele(h.length);
        if (eski[yer] === YOL && h[yer] === YOL) degisen += yolEkle(h, n, yer, rastgele).length;
      }
      if (degisen === 0) continue;

      // Arada bir az kötüleşmeye izin ver, yoksa ilerleyemeyip takılır
      const sinir = puan + (rastgele(20) === 0 ? 2 : 0);
      const yeniPuan = kusurPuani(h, n, hedef, sinir);
      if (yeniPuan <= sinir) puan = yeniPuan;
      else h.set(eski);
    }
    return puan === 0;
  }

  // --- 4. Üretim ---

  return function seviyeUret(no) {
    const rastgele = rastgeleYap(no);
    const kenarSec = () => EN_KISA_KENAR + rastgele(EN_UZUN_KENAR - EN_KISA_KENAR + 1);
    const m = kenarSec(); // satır sayısı
    const n = kenarSec(); // sütun sayısı
    let hedef = hedefHamle(no, (m - 2) * (n - 2));

    for (;;) {
      const h = haritaOy(m, n, rastgele);
      if (!cikmazlariGider(h, n, rastgele)) continue;
      if (!iyilestir(h, n, hedef, rastgele)) {
        hedef -= 0.25; // uygun harita çıkmıyorsa zorluk hedefini azar azar düşür
        continue;
      }

      // Haritayı rastgele aynala: kurallar bozulmaz, top farklı köşelerden başlar
      const harita = Array.from({ length: m }, (_, s) => [...h.slice(s * n, (s + 1) * n)]);
      const baslangic = { satir: 1, sutun: 1 };
      if (rastgele(2)) {
        harita.reverse();
        baslangic.satir = m - 2;
      }
      if (rastgele(2)) {
        harita.forEach((satir) => satir.reverse());
        baslangic.sutun = n - 2;
      }
      return { baslangic, harita };
    }
  };
})();
