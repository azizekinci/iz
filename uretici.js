// Level numarasından harita üretir: seviyeUret(6), seviyeUret(7), ...
// Aynı numara her bilgisayarda aynı haritayı verir.
//
// Harita, açık bir alana konmuş dikdörtgen duvarlardan oluşur: kenardakiler dış
// hattın girintileri, içeridekiler engellerdir. Adımlar:
//   1. Rastgele dikdörtgenler koy.
//   2. Dikdörtgenleri kaydır, büyüt, küçült, değiştir; haritanın kusurlarını
//      (boyanamayan kare, çıkmaz, sıkışma, fazla dar ya da boş alan) azalt.
//   3. Kusur kalmadıysa harita adaydır.
//   4. Birkaç aday içinden zorluğu levelin hedefine en yakın olanı seç.
//
// Kod bir fonksiyonun içinde duruyor; böylece buradaki isimler game.js'tekilerle
// çakışmaz. game.js aynı fonksiyonu arka planda çalıştırmak için de kullanır.
function ureticiKur() {
  const YOL = 0;
  const DUVAR = 1;

  // --- Ayarlar ---

  // Yolun kapladığı en az ve en çok alan (oran)
  const EN_AZ_YOL = 0.61;
  const EN_COK_YOL = 0.71;
  const EN_COK_DAR = 0.26; // tek karelik geçitlerin yola oranı
  const BOS_PENCERE = 5; // bu kenarda engelsiz bir kare alan olmasın
  const ADA_ALANI = 36; // her bu kadar kareye en az bir ayrı engel
  const EN_BUYUK_ADA = 16; // kare
  const EN_BUYUK_GIRINTI = 22;
  const EN_COK_TEK = 2; // tek karelik engel sayısı
  const SECIM_ORANI = 0.55; // varışların bu kadarında, geri dönmek dışında en az 2 yön açık
  const EN_AZ_COZUM = 4; // birbirinden farklı, yakın uzunlukta en az bu kadar çözüm
  const IYILESTIRME_SAYISI = 12000; // bir haritadan vazgeçmeden önceki deneme

  // Zorluk puanı = leveli bitirmek için gereken yaklaşık hamle sayısı
  const ILK_LEVEL = 6;
  const SON_ARTIS_LEVELI = 150; // zorluk buradan sonra sabit
  const ILK_ZORLUK = 28;
  const SON_ZORLUK = 44;
  const NEFES_ORANI = 0.7; // kolay (nefes) levelin hedefe oranı
  const OYNAMA_YUZDESI = 5; // hedef en çok bu kadar artıp azalır
  const ADAY_SAYISI = 14;
  const COZME_DENEMESI = 40; // zorluk tahmini için kaç kez çözülsün

  // --- Zorluk ve boyut ---

  // Yaklaşık her 5 levelden biri nefes levelidir. Her levele sabit bir zar
  // atılır; zarı, iki önceki ve iki sonraki levelden küçük olan nefes olur.
  // Böylece sıra tahmin edilemez ve iki nefes hiç yan yana gelmez.
  function nefesMi(no) {
    const zar = (k) => rastgeleYap(k ^ 0x5bd1e995)(1 << 30);
    return [no - 2, no - 1, no + 1, no + 2].every((k) => zar(no) < zar(k));
  }

  function ilerleme(no) {
    return Math.min((no - ILK_LEVEL) / (SON_ARTIS_LEVELI - ILK_LEVEL), 1);
  }

  function hedefZorluk(no, rastgele) {
    const hedef = ILK_ZORLUK + (SON_ZORLUK - ILK_ZORLUK) * ilerleme(no);
    const oynama = 100 + rastgele(2 * OYNAMA_YUZDESI + 1) - OYNAMA_YUZDESI;
    return (hedef * oynama * (nefesMi(no) ? NEFES_ORANI : 1)) / 100;
  }

  // Dış duvarlar dahil. Oynanan alan 13-17 satır, 10-13 sütundur ve levelle
  // büyür; nefes levelleri biraz daha küçüktür.
  function boyutSec(no, rastgele) {
    const nefes = nefesMi(no);
    const kayma = Math.floor((nefes ? 1.5 : 2.5) * ilerleme(no));
    return {
      m: 2 + Math.min(17, (nefes ? 11 : 13) + rastgele(3) + kayma),
      n: 2 + Math.min(13, (nefes ? 9 : 10) + rastgele(2) + Math.min(kayma, rastgele(3))),
    };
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

  // --- 1. Dikdörtgenler ---

  // Üretirken harita hızlı olsun diye tek boyutlu dizidir: h[satir * n + sutun].
  // m satır, n sütun sayısıdır. Bir yöne gitmek tek sayı eklemektir:
  // yukarı -n, aşağı +n, sol -1, sağ +1.
  const yonleri = (n) => [-n, n, -1, 1];
  const kose = (m, n) => (m - 2) * n + 1; // sol alt; hep yoldur, aramalar buradan başlar

  // { s, t, boy, en }: sol üst köşe ve kenar uzunlukları
  function dikdortgenYap(m, n, rastgele) {
    if (rastgele(2)) {
      return {
        s: 2 + rastgele(m - 4),
        t: 2 + rastgele(n - 4),
        boy: 1 + rastgele(4),
        en: 1 + rastgele(4),
      };
    }
    // Kenardan içeri girinti
    const derinlik = 1 + rastgele(3);
    const uzunluk = 2 + rastgele(4);
    const t = rastgele(n - 2);
    const s = rastgele(m - 2);
    return [
      { s: 1, t, boy: derinlik, en: uzunluk },
      { s: m - 1 - derinlik, t, boy: derinlik, en: uzunluk },
      { s, t: 1, boy: uzunluk, en: derinlik },
      { s, t: n - 1 - derinlik, boy: uzunluk, en: derinlik },
    ][rastgele(4)];
  }

  function haritaYap(h, m, n, duvarlar) {
    for (let yer = 0; yer < h.length; yer++) {
      const t = yer % n;
      h[yer] = yer < n || yer >= h.length - n || t === 0 || t === n - 1 ? DUVAR : YOL;
    }
    for (const d of duvarlar) {
      const [altS, sagT] = [Math.min(m - 1, d.s + d.boy), Math.min(n - 1, d.t + d.en)];
      for (let s = Math.max(1, d.s); s < altS; s++) {
        for (let t = Math.max(1, d.t); t < sagT; t++) h[s * n + t] = DUVAR;
      }
    }
  }

  // --- 2. Kusurlar ---

  // Topun gidebildiği her yeri gezer (BFS):
  // - duruslar, hedefler: hedefler[4 * i + y], i. duruştan y yönüne kayınca varılan
  // - sikisan: başlangıca geri dönülemeyen duruş sayısı
  // - boyanamayan: hiçbir kaymanın geçmediği yol kareleri
  // - varis, secimli: varış sayısı ve kaçında geri dönmek dışında 2 yön açık
  // Sıkışan ve boyanamayan yoksa level her zaman bitirilebilir: oyuncu nerede
  // olursa olsun istediği kareye ulaşabilir, top herhangi bir duruşta başlayabilir.
  function topuGezdir(h, n, ilk) {
    const yonler = yonleri(n);
    const gecildi = new Uint8Array(h.length);
    const sira = new Int16Array(h.length).fill(-1); // duruşun listedeki yeri
    const duruslar = [ilk];
    const hedefler = [];
    gecildi[ilk] = 1;
    sira[ilk] = 0;
    for (let i = 0; i < duruslar.length; i++) {
      for (const yon of yonler) {
        let yer = duruslar[i];
        while (h[yer + yon] === YOL) {
          yer += yon;
          gecildi[yer] = 1;
        }
        if (sira[yer] === -1) sira[yer] = duruslar.push(yer) - 1;
        hedefler.push(sira[yer]);
      }
    }

    // Dönebilen bir duruşa kayabilen duruş da dönebilir.
    // Yeni bir şey öğrenilmeyene kadar tekrarla.
    const donebilir = new Uint8Array(duruslar.length);
    donebilir[0] = 1;
    let sikisan = duruslar.length - 1;
    for (let degisti = true; degisti; ) {
      degisti = false;
      for (let i = duruslar.length - 1; i > 0; i--) {
        if (donebilir[i]) continue;
        for (let y = 0; y < 4; y++) {
          if (!donebilir[hedefler[4 * i + y]]) continue;
          donebilir[i] = 1;
          sikisan--;
          degisti = true;
          break;
        }
      }
    }

    let varis = 0;
    let secimli = 0;
    hedefler.forEach((j, e) => {
      if (j === e >> 2) return; // duvar, top kıpırdamaz
      varis++;
      let acik = 0;
      for (let y = 0; y < 4; y++) {
        if (y !== ((e % 4) ^ 1) && hedefler[4 * j + y] !== j) acik++;
      }
      if (acik >= 2) secimli++;
    });

    let boyanamayan = 0;
    for (let i = 0; i < h.length; i++) if (h[i] === YOL && !gecildi[i]) boyanamayan++;
    return { duruslar, hedefler, sikisan, boyanamayan, varis, secimli };
  }

  // Yan yana duvar karelerinden oluşan parçalar: dışarıya değmeyen adalar ve
  // kenara bağlı girintiler
  function parcalariSay(h, n) {
    const gorulen = new Uint8Array(h.length);
    const icte = (yer) => yer >= n && yer < h.length - n && yer % n > 0 && yer % n < n - 1;
    let ada = 0;
    let tek = 0;
    let fazlaBuyuk = 0;
    for (let bas = n; bas < h.length - n; bas++) {
      if (h[bas] !== DUVAR || gorulen[bas] || !icte(bas)) continue;
      const parca = [bas];
      gorulen[bas] = 1;
      let kenarda = false;
      for (const yer of parca) {
        for (const yon of yonleri(n)) {
          const komsu = yer + yon;
          if (!icte(komsu)) kenarda = true;
          else if (h[komsu] === DUVAR && !gorulen[komsu]) {
            gorulen[komsu] = 1;
            parca.push(komsu);
          }
        }
      }
      if (!kenarda) ada++;
      if (!kenarda && parca.length === 1) tek++;
      fazlaBuyuk += Math.max(0, parca.length - (kenarda ? EN_BUYUK_GIRINTI : EN_BUYUK_ADA));
    }
    return { ada, tek, fazlaBuyuk };
  }

  function sekliOlc(h, m, n) {
    const acik = (yer) => h[yer] === YOL;
    let yol = 0;
    let cikmaz = 0; // tek komşulu yol
    let dar = 0; // 2x2'lik hiçbir açık alanda olmayan yol
    let capraz = 0; // iki duvarın yalnızca köşesi değiyor, kirli görünür
    for (let yer = n; yer < h.length - n; yer++) {
      if (acik(yer)) {
        yol++;
        const [u, a, l, r] = yonleri(n).map((yon) => acik(yer + yon));
        if (u + a + l + r < 2) cikmaz++;
        const genis =
          (u && l && acik(yer - n - 1)) ||
          (u && r && acik(yer - n + 1)) ||
          (a && l && acik(yer + n - 1)) ||
          (a && r && acik(yer + n + 1));
        if (!genis) dar++;
      }
      if (yer % n === n - 1) continue;
      const sagi = acik(yer + 1);
      if (acik(yer) !== sagi && acik(yer + n) === sagi && acik(yer + n + 1) === acik(yer)) capraz++;
    }

    let bosluk = 0; // engelsiz büyük pencereler
    const k = BOS_PENCERE;
    for (let s = 1; s + k < m; s++) {
      for (let t = 1; t + k < n; t++) {
        let engelsiz = true;
        for (let i = 0; i < k * k && engelsiz; i++) {
          engelsiz = acik((s + Math.floor(i / k)) * n + t + (i % k));
        }
        if (engelsiz) bosluk++;
      }
    }

    // Yol dört kenara da (en az üçer kareyle) ulaşsın, harita boyutunu doldursun
    const kenar = [0, 0, 0, 0];
    for (let t = 1; t < n - 1; t++) {
      kenar[0] += acik(n + t);
      kenar[1] += acik((m - 2) * n + t);
    }
    for (let s = 1; s < m - 1; s++) {
      kenar[2] += acik(s * n + 1);
      kenar[3] += acik(s * n + n - 2);
    }
    const uzakKenar = kenar.reduce((toplam, x) => toplam + Math.max(0, 3 - x), 0);
    return { yol, cikmaz, dar, capraz, bosluk, uzakKenar };
  }

  // 0: harita bütün şartları sağlıyor. Büyüdükçe daha kötü.
  // Şekil puanı sınırı geçtiyse harita zaten kabul edilmeyecektir; o zaman en
  // yavaş adım olan topuGezdir atlanır.
  function kusurPuani(h, m, n, sinir = Infinity) {
    if (h[kose(m, n)] !== YOL) return Infinity;
    const alan = (m - 2) * (n - 2);
    const fazla = (deger, izin) => Math.max(0, deger - izin);
    const { yol, cikmaz, dar, capraz, bosluk, uzakKenar } = sekliOlc(h, m, n);
    const { ada, tek, fazlaBuyuk } = parcalariSay(h, n);
    const sekil =
      3 * cikmaz +
      3 * capraz +
      2 * bosluk +
      2 * uzakKenar +
      fazla(Math.ceil(EN_AZ_YOL * alan), yol) +
      fazla(yol, Math.floor(EN_COK_YOL * alan)) +
      fazla(dar, Math.floor(EN_COK_DAR * yol)) +
      3 * fazla(Math.round(alan / ADA_ALANI), ada) +
      2 * fazla(tek, EN_COK_TEK) +
      fazlaBuyuk;
    if (sekil > sinir) return sekil;

    const { sikisan, boyanamayan, varis, secimli } = topuGezdir(h, n, kose(m, n));
    const secimEksigi = Math.ceil(fazla(SECIM_ORANI * varis, secimli) / 6);
    return sekil + 2 * sikisan + boyanamayan + secimEksigi;
  }

  // --- 3. Aday harita ---

  // Bir dikdörtgeni biraz değiştirir ya da listeye ekler, siler
  function degistir(duvarlar, m, n, enCok, rastgele) {
    const yeni = duvarlar.map((d) => ({ ...d }));
    const i = rastgele(yeni.length);
    const d = yeni[i];
    const secim = rastgele(11);
    if (secim < 4) {
      if (secim < 2) d.s += secim ? 1 : -1;
      else d.t += secim === 3 ? 1 : -1;
    } else if (secim < 8) {
      // Bir kenarını dışarı ya da içeri al
      const fark = rastgele(2) ? 1 : -1;
      if (secim === 4 || secim === 5) d.boy += fark;
      else d.en += fark;
      if (secim === 5) d.s -= fark;
      if (secim === 7) d.t -= fark;
      if (d.boy < 1 || d.en < 1 || d.boy > 7 || d.en > 6) return null;
    } else if (secim === 8) yeni[i] = dikdortgenYap(m, n, rastgele);
    else if (secim === 9 && yeni.length < enCok) yeni.push(dikdortgenYap(m, n, rastgele));
    else if (secim === 10 && yeni.length > 4) yeni.splice(i, 1);
    else return null;
    return yeni;
  }

  // Bütün şartları sağlayan bir harita
  function adayUret(m, n, rastgele) {
    const h = new Uint8Array(m * n);
    const adet = Math.round(((m - 2) * (n - 2)) / 15);
    for (;;) {
      let duvarlar = Array.from({ length: adet }, () => dikdortgenYap(m, n, rastgele));
      haritaYap(h, m, n, duvarlar);
      let puan = kusurPuani(h, m, n);
      for (let i = 0; i < IYILESTIRME_SAYISI && puan > 0; i++) {
        const yeni = degistir(duvarlar, m, n, adet + 4, rastgele);
        if (!yeni) continue;
        haritaYap(h, m, n, yeni);
        // Arada bir az kötüleşmeye izin ver, yoksa ilerleyemeyip takılır
        const sinir = puan + (rastgele(12) === 0 ? 1 + rastgele(3) : 0);
        const yeniPuan = kusurPuani(h, m, n, sinir);
        if (yeniPuan > sinir) continue;
        puan = yeniPuan;
        duvarlar = yeni;
      }
      if (puan > 0) continue; // olmadı, baştan
      haritaYap(h, m, n, duvarlar);
      return h;
    }
  }

  // Top herhangi bir duruşta başlayabilir; en az iki yönü açık olan birini seç
  function baslangicSec(h, n, ilk, rastgele) {
    const uygun = topuGezdir(h, n, ilk).duruslar.filter(
      (yer) => yonleri(n).filter((yon) => h[yer + yon] === YOL).length >= 2
    );
    return uygun[rastgele(uygun.length)];
  }

  // --- 4. Zorluk tahmini ---

  // Bir hamlede boyanan yeni kare sayısının değeri: çok boyamak iyidir ama
  // yakındaki hamle daha önemlidir (yaklaşık sayı üssü 0,3). Hazır tablo
  // kullanıyoruz, çünkü üs alma sonucu tarayıcıdan tarayıcıya değişebilir.
  const YENI_KARE_DEGERI = [
    0, 1, 1.23, 1.39, 1.52, 1.62, 1.71, 1.79, 1.87, 1.93, 2, 2.05, 2.11, 2.16, 2.21, 2.25, 2.3, 2.34,
  ];

  // Tam en kısa çözüm büyük haritada çok yavaş bulunur. Bunun yerine leveli
  // biraz rastgele davranan, aceleci bir oyuncuya defalarca çözdürürüz.
  // Döndürdüğü: cozum (en kısası; her hamle yonleri(n) içindeki sıra) ve
  // farkli (en kısadan en çok %15 uzun, birbirinden farklı çözüm sayısı).
  function leveliCoz(h, n, ilk, rastgele) {
    const { duruslar, hedefler } = topuGezdir(h, n, ilk);
    const gecilenler = []; // e = 4 * duruş + yön kaymasında geçilen kareler
    for (const durus of duruslar) {
      for (const yon of yonleri(n)) {
        const gecilen = [];
        for (let yer = durus + yon; h[yer] === YOL; yer += yon) gecilen.push(yer);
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

    const cozumler = new Map(); // "0312..." -> uzunluk
    let enIyi = null;
    const sinir = () => (enIyi ? Math.floor(enIyi.length * 1.15) : Infinity);
    for (let deneme = 0; deneme < COZME_DENEMESI; deneme++) {
      const boyali = new Uint8Array(h.length);
      let kalan = yolSayisi;
      const boya = (yer) => {
        if (boyali[yer]) return;
        boyali[yer] = 1;
        kalan--;
      };
      boya(ilk);

      let top = 0;
      const cozum = [];
      while (kalan > 0 && cozum.length < sinir()) {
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
      if (kalan > 0) continue;
      cozumler.set(cozum.join(""), cozum.length);
      if (!enIyi || cozum.length < enIyi.length) enIyi = cozum;
    }
    const farkli = [...cozumler.values()].filter((uzunluk) => uzunluk <= sinir()).length;
    return { cozum: enIyi, farkli };
  }

  // --- Üretim ---

  return function seviyeUret(no) {
    const rastgele = rastgeleYap(no);
    const hedef = hedefZorluk(no, rastgele);

    let secilen = null;
    for (let i = 0; i < ADAY_SAYISI || !secilen; i++) {
      const { m, n } = boyutSec(no, rastgele);
      const h = adayUret(m, n, rastgele);
      const ilk = baslangicSec(h, n, kose(m, n), rastgele);
      const { cozum, farkli } = leveliCoz(h, n, ilk, rastgele);
      if (farkli < EN_AZ_COZUM) continue; // tek bir yoldan ezberlenmesin
      const fark = Math.abs(cozum.length - hedef);
      if (!secilen || fark < secilen.fark) secilen = { h, m, n, ilk, cozum, fark };
      if (fark <= 1) break; // yeterince yakın
    }

    const { h, m, n, ilk, cozum } = secilen;
    const oklar = ["↑", "↓", "←", "→"]; // yonleri(n) ile aynı sırada
    const harita = Array.from({ length: m }, (_, s) => [...h.slice(s * n, (s + 1) * n)]);
    const baslangic = { satir: Math.floor(ilk / n), sutun: ilk % n };
    // Rastgele aynala: kose() hep yoldur, her haritada sol altta kalmasın
    if (rastgele(2)) {
      harita.reverse();
      [oklar[0], oklar[1]] = [oklar[1], oklar[0]]; // çözüm de aynalanır
      baslangic.satir = m - 1 - baslangic.satir;
    }
    if (rastgele(2)) {
      harita.forEach((satir) => satir.reverse());
      [oklar[2], oklar[3]] = [oklar[3], oklar[2]];
      baslangic.sutun = n - 1 - baslangic.sutun;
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
