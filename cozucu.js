// Bir leveli en az hamleyle bitirmeye çalışır. İki arama var:
//   isinArama: hızlı; çok iyi bir çözüm bulur ama en kısa olduğunu kanıtlamaz.
//   kesinArama: yavaş olabilir; süre yeterse en kısa çözümü kanıtlar.
//
// Oyun (hedefler.js'te olmayan leveller için) ve hedef-hesapla.js kullanır.
// ureticiKur gibi tek bir fonksiyonun içinde durur; böylece metni arka
// plandaki işçiye verilebilir.
function cozucuKur() {
  const OKLAR = ["↑", "↓", "←", "→"];
  const YONLER = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const HIZLI_GENISLIK = 300; // oyundaki aramanın genişliği
  const EN_COK_HAMLE = 150; // aramanın vazgeçeceği uzunluk
  const KALAN_AGIRLIGI = 0.45; // puanda her karşılanmamış isteğin bedeli

  // --- Hazırlık: haritayı küçük bir probleme çevir ---
  //
  // Düğümler topun durabildiği yerler, oklar kaymalardır: e = 4 * duruş + yön.
  // Her yol karesi bir istektir: "beni boyayan kaymalardan en az biri yapılsın".
  // A'yı boyayan her kayma B'yi de boyuyorsa B'yi ayrıca izlemek gerekmez.
  // Geriye az sayıda istek kalır; durum = topun yeri + karşılanan istekler.
  //
  // Haritada 2 olan (oyunda boyanmış) kareler istek sayılmaz; böylece yarım
  // kalmış bir oyun da çözülebilir. O zaman baslangic topun şu anki yeridir.
  function hazirla({ harita, baslangic }) {
    const n = harita[0].length;
    const ilkYer = baslangic.satir * n + baslangic.sutun;
    const duruslar = [ilkYer];
    const sira = new Map([[ilkYer, 0]]);
    const varis = []; // varis[e]: kaymanın bittiği duruş
    const boyayanlar = new Map(); // kare -> onu boyayan kaymalar

    for (let i = 0; i < duruslar.length; i++) {
      YONLER.forEach(([ds, dt], y) => {
        let s = Math.floor(duruslar[i] / n);
        let t = duruslar[i] % n;
        while (harita[s + ds][t + dt] !== 1) {
          s += ds;
          t += dt;
          const kare = s * n + t;
          if (!boyayanlar.has(kare)) boyayanlar.set(kare, []);
          boyayanlar.get(kare).push(4 * i + y);
        }
        const son = s * n + t;
        if (!sira.has(son)) sira.set(son, duruslar.push(son) - 1);
        varis.push(sira.get(son));
      });
    }
    boyayanlar.delete(ilkYer); // baştan boyalı
    for (const kare of [...boyayanlar.keys()]) {
      if (harita[Math.floor(kare / n)][kare % n] === 2) boyayanlar.delete(kare);
    }

    // Aynı istekleri birleştir, başka bir isteğin zaten kapsadıklarını at
    const farkli = [...new Map([...boyayanlar.values()].map((k) => [k.join(), k])).values()];
    const istekler = farkli.filter(
      (a) => !farkli.some((b) => b !== a && b.length < a.length && b.every((e) => a.includes(e)))
    );
    const R = istekler.length;
    const D = duruslar.length;

    // Karşılanan istekler bit olarak tutulur, 31 istek bir sayıya sığar.
    // S sayı gerekir; e kaymasının karşıladıkları maske[e * S] ile başlar.
    const S = Math.max(1, Math.ceil(R / 31));
    const maske = new Int32Array(4 * D * S);
    const hepsi = new Int32Array(S);
    istekler.forEach((kaymalar, r) => {
      const sayi = Math.floor(r / 31);
      const bit = 1 << r % 31;
      hepsi[sayi] |= bit;
      for (const e of kaymalar) maske[e * S + sayi] |= bit;
    });

    // uzaklik[a * D + b]: a duruşundan b duruşuna en az hamle
    const uzaklik = new Int32Array(D * D).fill(-1);
    for (let a = 0; a < D; a++) {
      const kuyruk = [a];
      uzaklik[a * D + a] = 0;
      for (const x of kuyruk) {
        for (let y = 0; y < 4; y++) {
          const b = varis[4 * x + y];
          if (uzaklik[a * D + b] !== -1) continue;
          uzaklik[a * D + b] = uzaklik[a * D + x] + 1;
          kuyruk.push(b);
        }
      }
    }

    // durustan[d * R + r]: d duruşundan r isteğini karşılamak için en az hamle
    const durustan = new Float64Array(D * R).fill(Infinity);
    for (let d = 0; d < D; d++) {
      istekler.forEach((kaymalar, r) => {
        for (const e of kaymalar) {
          const u = uzaklik[d * D + (e >> 2)] + 1;
          if (u < durustan[d * R + r]) durustan[d * R + r] = u;
        }
      });
    }
    // aralik[i * R + j]: biri karşılandıktan sonra ötekini karşılamak için en az
    // hamle (hangisi önce olursa olsun). Aynı kayma ikisini karşılıyorsa 0.
    const aralik = new Float64Array(R * R).fill(Infinity);
    for (let i = 0; i < R; i++) {
      for (const e of istekler[i]) {
        for (let j = 0; j < R; j++) {
          const u = istekler[j].includes(e) ? 0 : durustan[varis[e] * R + j];
          if (u < aralik[i * R + j]) aralik[i * R + j] = aralik[j * R + i] = Math.min(u, aralik[j * R + i]);
        }
      }
    }

    return { D, R, S, varis, maske, hepsi, durustan, aralik };
  }

  // --- Tahmin: buradan sonra yaklaşık kaç hamle gerekir? ---
  //
  // Kalan istekler uzaklıklarına göre en ucuz ağaçla birbirine bağlanır
  // (minimum spanning tree, Prim algoritması). Birbirinden uzak istekler
  // bırakan durumlar böylece kötü puan alır.
  // tamam: karşılanan isteklerin bitleri (S sayı)
  function agacMaliyeti(p, tamam) {
    const { R, aralik } = p;
    const kalan = [];
    for (let r = 0; r < R; r++) {
      if (!tamamMi(r, tamam)) kalan.push(r);
    }
    const enYakin = new Float64Array(kalan.length).fill(Infinity);
    let toplam = 0;
    let k = kalan.length - 1;
    let son = kalan[k];
    while (k > 0) {
      let secilen = 0;
      for (let i = 0; i < k; i++) {
        const u = aralik[son * R + kalan[i]];
        if (u < enYakin[i]) enYakin[i] = u;
        if (enYakin[i] < enYakin[secilen]) secilen = i;
      }
      toplam += enYakin[secilen];
      son = kalan[secilen];
      k--;
      kalan[secilen] = kalan[k];
      enYakin[secilen] = enYakin[k];
    }
    return toplam;
  }

  // Kaç istek kaldı? Tek başına ağaç yetmez: geniş alanlarda birbirine yakın
  // çok istek kalır, ağaç onları ucuz sanır.
  function kalanSayisi(p, tamam) {
    let sayi = 0;
    for (let r = 0; r < p.R; r++) if (!tamamMi(r, tamam)) sayi++;
    return sayi;
  }

  // Topun durduğu yerden en yakın isteğe
  function ilkAdim(p, durus, tamam) {
    let enAz = Infinity;
    for (let r = 0; r < p.R; r++) {
      if (tamamMi(r, tamam)) continue;
      enAz = Math.min(enAz, p.durustan[durus * p.R + r]);
    }
    return enAz;
  }

  function tamamMi(r, tamam) {
    return (tamam[Math.floor(r / 31)] >> r % 31) & 1;
  }

  function bittiMi(p, tamam) {
    for (let i = 0; i < p.S; i++) if (tamam[i] !== p.hepsi[i]) return false;
    return true;
  }

  // --- Durum deposu: (duruş, karşılanan istekler) ikilileri, tekrar etmeden ---

  // k. durumun istekleri istek[k * S] ile başlar
  function depoKur(kapasite, S) {
    let boy = 1;
    while (boy < 2 * kapasite) boy *= 2;
    return {
      kapasite,
      S,
      adet: 0,
      tablo: new Int32Array(boy).fill(-1),
      durus: new Int32Array(kapasite),
      istek: new Int32Array(kapasite * S),
      onceki: new Int32Array(kapasite),
      yon: new Int8Array(kapasite),
    };
  }

  // Sayılardan dağınık bir tablo adresi üretir (hash)
  function karistir(durus, tamam, S) {
    let h = Math.imul(durus + 1, 0x9e3779b1);
    for (let i = 0; i < S; i++) {
      h = Math.imul(h ^ (h >>> 15) ^ tamam[i], 0x85ebca6b);
      h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    }
    return h ^ (h >>> 16);
  }

  // Yeni durumun sırasını döndürür; daha önce görüldüyse -1
  function depoyaEkle(depo, durus, tamam, onceki, yon) {
    const { S, istek } = depo;
    const son = depo.tablo.length - 1;
    for (let i = karistir(durus, tamam, S) & son; ; i = (i + 1) & son) {
      const k = depo.tablo[i];
      if (k === -1) {
        const yeni = depo.adet++;
        depo.tablo[i] = yeni;
        depo.durus[yeni] = durus;
        for (let j = 0; j < S; j++) istek[yeni * S + j] = tamam[j];
        depo.onceki[yeni] = onceki;
        depo.yon[yeni] = yon;
        return yeni;
      }
      if (depo.durus[k] !== durus) continue;
      let ayni = true;
      for (let j = 0; j < S && ayni; j++) ayni = istek[k * S + j] === tamam[j];
      if (ayni) return -1;
    }
  }

  // k durumundan e kaymasını yapınca karşılanmış olacak istekleri tamam'a yazar
  function ilerlet(p, depo, k, e, tamam) {
    const { S, maske } = p;
    for (let i = 0; i < S; i++) tamam[i] = depo.istek[k * S + i] | maske[e * S + i];
  }

  function cozumuYaz(depo, k) {
    let cozum = "";
    for (; depo.onceki[k] !== -1; k = depo.onceki[k]) cozum = OKLAR[depo.yon[k]] + cozum;
    return cozum;
  }

  // --- Işın araması (beam search) ---
  //
  // Her hamlede bütün durumları ilerletir ama yalnızca en umutlu "genislik"
  // tanesini tutar. Genişlik arttıkça sonuç iyileşir, süre uzar.
  // Çözümü ("↓→↑" gibi), bulamazsa null döndürür.
  function isinArama(p, genislik, kalanAgirligi = KALAN_AGIRLIGI) {
    const depo = depoKur(genislik * 4 * EN_COK_HAMLE, p.S);
    const tamam = new Int32Array(p.S);
    let katman = [depoyaEkle(depo, 0, tamam, -1, 0)];
    if (bittiMi(p, tamam)) return "";
    while (katman.length > 0) {
      const adaylar = [];
      for (const k of katman) {
        for (let y = 0; y < 4; y++) {
          const e = 4 * depo.durus[k] + y;
          const varis = p.varis[e];
          if (varis === depo.durus[k]) continue;
          ilerlet(p, depo, k, e, tamam);
          if (depo.adet >= depo.kapasite) return null;
          const yeni = depoyaEkle(depo, varis, tamam, k, y);
          if (yeni === -1) continue;
          if (bittiMi(p, tamam)) return cozumuYaz(depo, yeni);
          const puan =
            agacMaliyeti(p, tamam) +
            ilkAdim(p, varis, tamam) +
            kalanAgirligi * kalanSayisi(p, tamam);
          adaylar.push({ yeni, puan });
        }
      }
      adaylar.sort((a, b) => a.puan - b.puan || a.yeni - b.yeni);
      katman = adaylar.slice(0, genislik).map((a) => a.yeni);
    }
    return null;
  }

  // --- Kesin arama ---
  //
  // Bilinen çözümden kısa bir çözüm var mı? Bütün durumları hamle hamle gezer
  // (BFS); bu yüzden ilk bulduğu çözüm en kısasıdır. Bir hamle kısasına kadar
  // hiçbir şey çıkmazsa bilinen çözümün en kısa olduğu kanıtlanmış olur.
  // Süre (ms) veya durum sınırı (1 milyon durum yaklaşık 40 MB) yetmezse kesin
  // false döner.
  function kesinArama(p, bilinen, sure, durumSiniri) {
    const bitis = Date.now() + sure;
    const depo = depoKur(durumSiniri, p.S);
    const tamam = new Int32Array(p.S);
    depoyaEkle(depo, 0, tamam, -1, 0);
    let bas = 0; // bu hamleden önce ulaşılan durumların ilki
    for (let hamle = 1; hamle < bilinen.length; hamle++) {
      const son = depo.adet;
      for (let k = bas; k < son; k++) {
        const sureBitti = k % 1024 === 0 && Date.now() > bitis;
        if (sureBitti || depo.adet + 4 > durumSiniri) return { cozum: bilinen, kesin: false };
        for (let y = 0; y < 4; y++) {
          const e = 4 * depo.durus[k] + y;
          const varis = p.varis[e];
          if (varis === depo.durus[k]) continue;
          ilerlet(p, depo, k, e, tamam);
          const yeni = depoyaEkle(depo, varis, tamam, k, y);
          if (yeni !== -1 && bittiMi(p, tamam)) {
            return { cozum: cozumuYaz(depo, yeni), kesin: true };
          }
        }
      }
      bas = son;
    }
    return { cozum: bilinen, kesin: true };
  }

  // Oyunun hedefi: hızlı aramanın çözümü, üreticininki daha kısaysa o
  function hizliHedef(seviye) {
    const cozum = isinArama(hazirla(seviye), HIZLI_GENISLIK);
    return cozum ? Math.min(cozum.length, seviye.cozum.length) : seviye.cozum.length;
  }

  // Yarım kalmış oyunun çözümündeki ilk hamle ("→" gibi), bulunamazsa null
  function ipucuYonu(durum) {
    const cozum = isinArama(hazirla(durum), HIZLI_GENISLIK);
    return cozum ? cozum[0] : null;
  }

  return { hazirla, isinArama, kesinArama, hizliHedef, ipucuYonu };
}
