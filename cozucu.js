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

    // Karşılanan istekler 31'er bitlik üç sayıda tutulur (en çok 93 istek)
    const altMaske = new Int32Array(4 * D);
    const ortaMaske = new Int32Array(4 * D);
    const ustMaske = new Int32Array(4 * D);
    istekler.forEach((kaymalar, r) => {
      for (const e of kaymalar) {
        if (r < 31) altMaske[e] |= 1 << r;
        else if (r < 62) ortaMaske[e] |= 1 << (r - 31);
        else ustMaske[e] |= 1 << (r - 62);
      }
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

    const p = { D, R, varis, altMaske, ortaMaske, ustMaske, durustan, aralik };
    const dolu = (adet) => (adet >= 31 ? 0x7fffffff : adet > 0 ? (1 << adet) - 1 : 0);
    p.altHepsi = dolu(R);
    p.ortaHepsi = dolu(R - 31);
    p.ustHepsi = dolu(R - 62);
    if (R > 93) throw new Error("çok fazla istek: " + R);
    return p;
  }

  // --- Tahmin: buradan sonra yaklaşık kaç hamle gerekir? ---
  //
  // Kalan istekler uzaklıklarına göre en ucuz ağaçla birbirine bağlanır
  // (minimum spanning tree, Prim algoritması). Birbirinden uzak istekler
  // bırakan durumlar böylece kötü puan alır.
  function agacMaliyeti(p, alt, orta, ust) {
    const { R, aralik } = p;
    const kalan = [];
    for (let r = 0; r < R; r++) {
      if (!tamamMi(r, alt, orta, ust)) kalan.push(r);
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

  // Topun durduğu yerden en yakın isteğe
  function ilkAdim(p, durus, alt, orta, ust) {
    let enAz = Infinity;
    for (let r = 0; r < p.R; r++) {
      if (tamamMi(r, alt, orta, ust)) continue;
      enAz = Math.min(enAz, p.durustan[durus * p.R + r]);
    }
    return enAz;
  }

  function tamamMi(r, alt, orta, ust) {
    return ((r < 31 ? alt : r < 62 ? orta : ust) >> (r % 31)) & 1;
  }

  function bittiMi(p, alt, orta, ust) {
    return alt === p.altHepsi && orta === p.ortaHepsi && ust === p.ustHepsi;
  }

  // --- Durum deposu: (duruş, karşılanan istekler) ikilileri, tekrar etmeden ---

  function depoKur(kapasite) {
    let boy = 1;
    while (boy < 2 * kapasite) boy *= 2;
    return {
      kapasite,
      adet: 0,
      tablo: new Int32Array(boy).fill(-1),
      durus: new Int32Array(kapasite),
      alt: new Int32Array(kapasite),
      orta: new Int32Array(kapasite),
      ust: new Int32Array(kapasite),
      onceki: new Int32Array(kapasite),
      yon: new Int8Array(kapasite),
    };
  }

  // Sayılardan dağınık bir tablo adresi üretir (hash)
  function karistir(a, b, c, d) {
    let h = Math.imul(a, 0x9e3779b1);
    h = Math.imul(h ^ (h >>> 15) ^ b, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13) ^ c, 0xc2b2ae35);
    h = Math.imul(h ^ (h >>> 16) ^ d, 0x2c1b3c6d);
    return h ^ (h >>> 15);
  }

  // Yeni durumun sırasını döndürür; daha önce görüldüyse -1
  function depoyaEkle(depo, durus, alt, orta, ust, onceki, yon) {
    const h = karistir(alt, orta, ust, durus);
    const son = depo.tablo.length - 1;
    for (let i = h & son; ; i = (i + 1) & son) {
      const k = depo.tablo[i];
      if (k === -1) {
        const yeni = depo.adet++;
        depo.tablo[i] = yeni;
        depo.durus[yeni] = durus;
        depo.alt[yeni] = alt;
        depo.orta[yeni] = orta;
        depo.ust[yeni] = ust;
        depo.onceki[yeni] = onceki;
        depo.yon[yeni] = yon;
        return yeni;
      }
      if (
        depo.durus[k] === durus &&
        depo.alt[k] === alt &&
        depo.orta[k] === orta &&
        depo.ust[k] === ust
      ) {
        return -1;
      }
    }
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
  function isinArama(p, genislik) {
    const depo = depoKur(genislik * 4 * 90);
    let katman = [depoyaEkle(depo, 0, 0, 0, 0, -1, 0)];
    while (katman.length > 0) {
      const adaylar = [];
      for (const k of katman) {
        for (let y = 0; y < 4; y++) {
          const e = 4 * depo.durus[k] + y;
          const varis = p.varis[e];
          if (varis === depo.durus[k]) continue;
          const alt = depo.alt[k] | p.altMaske[e];
          const orta = depo.orta[k] | p.ortaMaske[e];
          const ust = depo.ust[k] | p.ustMaske[e];
          if (depo.adet >= depo.kapasite) return null;
          const yeni = depoyaEkle(depo, varis, alt, orta, ust, k, y);
          if (yeni === -1) continue;
          if (bittiMi(p, alt, orta, ust)) return cozumuYaz(depo, yeni);
          const puan = agacMaliyeti(p, alt, orta, ust) + ilkAdim(p, varis, alt, orta, ust);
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
  // Süre (ms) veya durum sınırı (1 milyon durum yaklaşık 35 MB) yetmezse kesin
  // false döner.
  function kesinArama(p, bilinen, sure, durumSiniri) {
    const bitis = Date.now() + sure;
    const depo = depoKur(durumSiniri);
    depoyaEkle(depo, 0, 0, 0, 0, -1, 0);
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
          const alt = depo.alt[k] | p.altMaske[e];
          const orta = depo.orta[k] | p.ortaMaske[e];
          const ust = depo.ust[k] | p.ustMaske[e];
          const yeni = depoyaEkle(depo, varis, alt, orta, ust, k, y);
          if (yeni !== -1 && bittiMi(p, alt, orta, ust)) {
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
