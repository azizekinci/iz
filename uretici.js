// Level numarasından harita üretir: seviyeUret(6), seviyeUret(7), ...
// Aynı numara her bilgisayarda aynı haritayı verir.
//
// Adımlar:
//   1. Her yer duvarken dört kenarı dolaşan bir çerçeve yol aç, sonra
//      topu rastgele kaydırıp geçtiği yerleri yol yap.
//   2. Çıkmaz yolları başka bir yola bağla.
//   3. Küçük değişikliklerle (yol ekle / yol sil) haritanın kusurlarını azalt.
//   4. Kusur kalmadıysa harita adaydır, kaldıysa baştan başla.
//   5. Birkaç aday içinden zorluğu levelin hedefine en yakın olanı seç.
//
// Kod bir fonksiyonun içinde duruyor; böylece buradaki isimler game.js'tekilerle
// çakışmaz. game.js aynı fonksiyonu arka planda çalıştırmak için de kullanır.
function ureticiKur() {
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

  // Zorluk puanı = leveli bitirmek için gereken yaklaşık hamle sayısı
  const ILK_LEVEL = 6;
  const SON_ARTIS_LEVELI = 150; // zorluk buradan sonra sabit
  const ILK_ZORLUK = 20;
  const SON_ZORLUK = 40;
  const NEFES_ORANI = 0.6; // kolay (nefes) levelin hedefe oranı
  const OYNAMA_YUZDESI = 5; // hedef en çok bu kadar artıp azalır
  const ADAY_SAYISI = 6;
  const COZME_DENEMESI = 40; // zorluk tahmini için kaç kez çözülsün

  // --- Zorluk hedefi ---

  // Yaklaşık her 5 levelden biri nefes levelidir. Her levele sabit bir zar
  // atılır; zarı, iki önceki ve iki sonraki levelden küçük olan nefes olur.
  // Böylece sıra tahmin edilemez ve iki nefes hiç yan yana gelmez.
  function nefesMi(no) {
    const zar = (k) => rastgeleYap(k ^ 0x5bd1e995)(1 << 30);
    return [no - 2, no - 1, no + 1, no + 2].every((k) => zar(no) < zar(k));
  }

  function hedefZorluk(no, rastgele) {
    const ilerleme = Math.min((no - ILK_LEVEL) / (SON_ARTIS_LEVELI - ILK_LEVEL), 1);
    const hedef = ILK_ZORLUK + (SON_ZORLUK - ILK_ZORLUK) * ilerleme;
    const oynama = 100 + rastgele(2 * OYNAMA_YUZDESI + 1) - OYNAMA_YUZDESI;
    return (hedef * oynama * (nefesMi(no) ? NEFES_ORANI : 1)) / 100;
  }

  // Bu büyüklükte bir harita genelde kaç hamle sürer? (ölçümlerden çıkan formül)
  function tipikZorluk(m, n) {
    const ic = (m - 2) * (n - 2);
    return ic * (0.155 + 0.0006 * ic);
  }

  // Tipik zorluğu hedefe yakın olan rastgele bir boyut
  function boyutSec(hedef, rastgele) {
    const kenar = () => EN_KISA_KENAR + rastgele(EN_UZUN_KENAR - EN_KISA_KENAR + 1);
    for (;;) {
      const m = kenar(); // satır sayısı
      const n = kenar(); // sütun sayısı
      const oran = hedef / tipikZorluk(m, n);
      if (oran > 0.85 && oran < 1.2) return { m, n, oran };
    }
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
  // hedef: en az kaç koridor zorunlu olsun (koridorlariSay'daki hamle)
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

  // --- 4. Aday harita ---

  // Bütün şartları sağlayan bir harita. oran: istenen zorluğun bu boyuttaki
  // tipik zorluğa oranı; büyükse daha çok zorunlu koridor istenir.
  function adayUret(m, n, oran, rastgele) {
    let hedef = Math.round((m - 2) * (n - 2) * (0.14 + 0.2 * (oran - 1)));
    for (;;) {
      const h = haritaOy(m, n, rastgele);
      if (!cikmazlariGider(h, n, rastgele)) continue;
      if (iyilestir(h, n, hedef, rastgele)) return h;
      hedef -= 0.25; // uygun harita çıkmıyorsa isteği azar azar düşür
    }
  }

  // --- 5. Zorluk tahmini ---

  // Bir hamlede boyanan yeni kare sayısının değeri: çok boyamak iyidir ama
  // yakındaki hamle daha önemlidir (yaklaşık sayı üssü 0,3). Hazır tablo
  // kullanıyoruz, çünkü üs alma sonucu tarayıcıdan tarayıcıya değişebilir.
  const YENI_KARE_DEGERI = [
    0, 1, 1.23, 1.39, 1.52, 1.62, 1.71, 1.79, 1.87, 1.93, 2, 2.05, 2.11, 2.16,
  ];

  // Tam en kısa çözüm büyük haritada çok yavaş bulunur. Bunun yerine leveli
  // biraz rastgele davranan, aceleci bir oyuncuya defalarca çözdürüp en iyi
  // sonucu alırız. Gerçek en kısa çözüme çok yakın çıkar.
  // Bulduğu çözümü döndürür: her hamle için yonleri(n) içindeki sıra.
  function leveliCoz(h, n, rastgele) {
    // Bütün duruşlar ve kaymalar. e = 4 * duruş + yön
    const duruslar = [baslangicYeri(n)];
    const sira = new Int16Array(h.length).fill(-1);
    const hedefler = [];
    const gecilenler = [];
    sira[duruslar[0]] = 0;
    for (let i = 0; i < duruslar.length; i++) {
      for (const yon of yonleri(n)) {
        const gecilen = [];
        let yer = duruslar[i];
        while (h[yer + yon] === YOL) gecilen.push((yer += yon));
        if (sira[yer] === -1) sira[yer] = duruslar.push(yer) - 1;
        hedefler.push(sira[yer]);
        gecilenler.push(gecilen);
      }
    }

    // uzaklik[a][b]: a duruşundan b duruşuna en az kaç hamle (BFS)
    const uzaklik = duruslar.map((_, a) => {
      const u = new Int16Array(duruslar.length).fill(-1);
      const kuyruk = [a];
      u[a] = 0;
      for (const x of kuyruk) {
        for (let y = 0; y < 4; y++) {
          const b = hedefler[4 * x + y];
          if (u[b] !== -1) continue;
          u[b] = u[x] + 1;
          kuyruk.push(b);
        }
      }
      return u;
    });

    let yolSayisi = 0;
    for (const k of h) if (k === YOL) yolSayisi++;

    let enIyi = null;
    for (let deneme = 0; deneme < COZME_DENEMESI; deneme++) {
      const boyali = new Uint8Array(h.length);
      let kalan = yolSayisi;
      const boya = (yer) => {
        if (boyali[yer]) return;
        boyali[yer] = 1;
        kalan--;
      };
      boya(duruslar[0]);

      let top = 0;
      const cozum = [];
      while (kalan > 0 && (!enIyi || cozum.length < enIyi.length)) {
        // Yeni kare boyayan kaymalar içinden en kazançlısını seç
        let secilen = -1;
        let enDeger = 0;
        for (let e = 0; e < gecilenler.length; e++) {
          let yeni = 0;
          for (const yer of gecilenler[e]) if (!boyali[yer]) yeni++;
          if (yeni === 0) continue;
          const maliyet = uzaklik[top][e >> 2] + 1;
          const deger = (YENI_KARE_DEGERI[yeni] / maliyet) * (600 + rastgele(801));
          if (deger > enDeger) {
            enDeger = deger;
            secilen = e;
          }
        }

        // O kaymanın başladığı duruşa en kısa yoldan git, sonra kay
        const varis = secilen >> 2;
        while (top !== varis) {
          let e = 4 * top;
          while (uzaklik[hedefler[e]][varis] !== uzaklik[top][varis] - 1) e++;
          gecilenler[e].forEach(boya);
          top = hedefler[e];
          cozum.push(e % 4);
        }
        gecilenler[secilen].forEach(boya);
        top = hedefler[secilen];
        cozum.push(secilen % 4);
      }
      if (kalan === 0 && (!enIyi || cozum.length < enIyi.length)) enIyi = cozum;
    }
    return enIyi;
  }

  // --- Üretim ---

  return function seviyeUret(no) {
    const rastgele = rastgeleYap(no);
    const hedef = hedefZorluk(no, rastgele);

    let secilen = null;
    for (let i = 0; i < ADAY_SAYISI; i++) {
      const { m, n, oran } = boyutSec(hedef, rastgele);
      const h = adayUret(m, n, oran, rastgele);
      const cozum = leveliCoz(h, n, rastgele);
      const fark = Math.abs(cozum.length - hedef);
      if (!secilen || fark < secilen.fark) secilen = { h, m, n, cozum, fark };
      if (fark <= 0.5) break; // daha yakını olamaz
    }

    const { h, m, n, cozum } = secilen;
    const oklar = ["↑", "↓", "←", "→"]; // yonleri(n) ile aynı sırada
    // Haritayı rastgele aynala: kurallar bozulmaz, top farklı köşelerden başlar
    const harita = Array.from({ length: m }, (_, s) => [...h.slice(s * n, (s + 1) * n)]);
    const baslangic = { satir: 1, sutun: 1 };
    if (rastgele(2)) {
      harita.reverse();
      [oklar[0], oklar[1]] = [oklar[1], oklar[0]]; // çözüm de aynalanır
      baslangic.satir = m - 2;
    }
    if (rastgele(2)) {
      harita.forEach((satir) => satir.reverse());
      [oklar[2], oklar[3]] = [oklar[3], oklar[2]];
      baslangic.sutun = n - 2;
    }
    return {
      baslangic,
      harita,
      cozum: cozum.map((y) => oklar[y]).join(""),
      // Bu ikisi oyunda kullanılmaz; uretici.test.js zorluk tablosu için okur
      istenenZorluk: hedef,
      nefes: nefesMi(no),
    };
  };
}

const seviyeUret = ureticiKur();
