// Tahtanın görünüşü: hafif eğik bakış ve duvarların arasına gömülü yol.
// Oyun, "Nasıl oynanır" örneği ve giriş ekranındaki logo aynı kodu kullanır.
//
// Haritada bir yer (u, v) ile gösterilir: u soldan kaçıncı sütun, v üstten
// kaçıncı satır; kesirli olabilir. (3, 2) o karenin sol üst köşesidir.

const TAHTA_EGIMI = 0.11; // alt kenar üst kenardan ne kadar geniş
const TAHTA_BASIKLIGI = 0.95; // eğik bakınca boy kısalır; kareler kareye yakın kalsın
const DUVAR_YUZU = 0.3; // üstteki duvarların oyuncuya bakan yüzü (kare)
const YAN_YUZ = 0.17; // en dıştaki yan duvarların yüzü; ortaya doğru incelir
const TOP_YUKSEKLIGI = 0.11; // topun merkezi yerden yukarıda (kare)

// Haritadaki yerleri ekrana çevirir. kare: en alttaki karelerin genişliği
// (piksel), pay: yolun çevresinde bırakılan boşluk (kare).
function bakisKur(harita, kare, pay) {
  const satirlar = harita.length - 2; // dış duvarlar görünmez
  const sutunlar = harita[0].length - 2;
  const orta = 1 + sutunlar / 2;
  const ortaX = (pay + sutunlar / 2) * kare;
  // Uzaktaki (üstteki) satırlar küçülür
  const olcek = (v) => 1 / (1 + TAHTA_EGIMI * (1 - (v - 1) / satirlar));
  const x = (u, v) => ortaX + (u - orta) * kare * olcek(v);
  const y = (v) => pay * kare + TAHTA_BASIKLIGI * (v - 1) * kare * olcek(v);
  return {
    kare,
    orta,
    olcek,
    x,
    y,
    // Satır sınırları tam piksele otursun, kareler arasında ince boşluk kalmasın
    kenarY: (v) => (Number.isInteger(v) ? Math.round(y(v)) : y(v)),
    // Duvarın üst kenarı, dibinden biraz daha dışarıda görünür
    ustX: (u, v) => x(u, v) + ((u - orta) / (sutunlar / 2)) * YAN_YUZ * kare * olcek(v),
    en: Math.round((sutunlar + 2 * pay) * kare),
    boy: Math.ceil(y(satirlar + 1) + pay * kare),
  };
}

function dortgenEkle(yol, noktalar) {
  noktalar.forEach(([x, y], i) => (i ? yol.lineTo(x, y) : yol.moveTo(x, y)));
  yol.closePath();
}

// Zeminde (u1, v1) ile (u2, v2) arasındaki dikdörtgenin ekrandaki dörtgeni
function zeminDortgeni(yol, b, u1, v1, u2, v2) {
  const [ust, alt] = [b.kenarY(v1), b.kenarY(v2)];
  dortgenEkle(yol, [
    [b.x(u1, v1), ust],
    [b.x(u2, v1), ust],
    [b.x(u2, v2), alt],
    [b.x(u1, v2), alt],
  ]);
}

// Değişmeyen çizimi bir kez hazırlar: { bos, boyali }. boyali, aynı tahtanın
// bütün kareleri boyanmış halidir; boyanan yerler oradan kopyalanır.
function tahtayiHazirla(harita, b, renkler) {
  const bos = document.createElement("canvas");
  const boyali = document.createElement("canvas");
  for (const resim of [bos, boyali]) {
    resim.width = b.en;
    resim.height = b.boy;
  }
  duvarlariCiz(bos.getContext("2d"), harita, b, renkler);
  zeminiCiz(bos.getContext("2d"), harita, b, renkler.yol);
  zeminiCiz(boyali.getContext("2d"), harita, b, renkler.boyali);
  return { bos, boyali };
}

function zeminiCiz(c, harita, b, renk) {
  const yolMu = (s, u) => harita[s][u] !== 1;
  const zemin = new Path2D();
  const cizgiler = new Path2D();
  harita.forEach((dizi, s) =>
    dizi.forEach((_, u) => {
      if (!yolMu(s, u)) return;
      zeminDortgeni(zemin, b, u, s, u + 1, s + 1);
      if (yolMu(s, u - 1)) {
        cizgiler.moveTo(b.x(u, s), b.kenarY(s));
        cizgiler.lineTo(b.x(u, s + 1), b.kenarY(s + 1));
      }
      if (yolMu(s - 1, u)) {
        cizgiler.moveTo(b.x(u, s), b.kenarY(s));
        cizgiler.lineTo(b.x(u + 1, s), b.kenarY(s));
      }
    })
  );
  c.fillStyle = renk;
  c.fill(zemin);
  c.strokeStyle = RENKLER.cizgi;
  c.lineWidth = Math.max(1, Math.round(b.kare * 0.025));
  c.stroke(cizgiler);

  // Işık sol üstten gelir: üstteki ve soldaki duvarların gölgesi yola düşer
  const golge = (x1, y1, x2, y2) => {
    const g = c.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, RENKLER.duvarGolgesi);
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    return g;
  };
  harita.forEach((dizi, s) =>
    dizi.forEach((_, u) => {
      if (!yolMu(s, u)) return;
      if (!yolMu(s - 1, u)) {
        const parca = new Path2D();
        zeminDortgeni(parca, b, u, s, u + 1, s + 0.3);
        c.fillStyle = golge(0, b.kenarY(s), 0, b.y(s + 0.3));
        c.fill(parca);
      }
      if (!yolMu(s, u - 1)) {
        const parca = new Path2D();
        zeminDortgeni(parca, b, u, s, u + 0.18, s + 1);
        c.fillStyle = golge(b.x(u, s + 0.5), 0, b.x(u + 0.18, s + 0.5), 0);
        c.fill(parca);
      }
    })
  );
}

// Duvarların üstü arka planla aynı renktir, yani çizilmez; yalnızca yola
// bakan iç yüzleri çizilir. Yüzler köşelerde birbirine eğik birleşir.
function duvarlariCiz(c, harita, b, renkler) {
  const yolMu = (s, u) => harita[s][u] !== 1;
  const [satirSayisi, sutunSayisi] = [harita.length, harita[0].length];
  // Yan yüz yalnızca ortaya bakıyorsa görünür: solda sağa, sağda sola bakanlar
  const gorunur = (u, duvarSolda) => (duvarSolda ? u < b.orta : u > b.orta);
  const ustKose = (u, v, duvarSolda) => (gorunur(u, duvarSolda) ? b.ustX(u, v) : b.x(u, v));
  const yukseklik = (v) => DUVAR_YUZU * b.kare * b.olcek(v);

  const kenarlar = new Path2D(); // duvarların üst kenarı, ışık alan ince çizgi
  const yanlar = new Path2D();
  for (let u = 1; u < sutunSayisi; u++) {
    for (const duvarSolda of [true, false]) {
      if (!gorunur(u, duvarSolda)) continue;
      const yolSutunu = duvarSolda ? u : u - 1;
      const duvarSutunu = duvarSolda ? u - 1 : u;
      const yuzVar = (s) => yolMu(s, yolSutunu) && !yolMu(s, duvarSutunu);
      for (let s = 1; s < satirSayisi - 1; s++) {
        if (!yuzVar(s)) continue;
        const ust = s;
        while (yuzVar(s + 1)) s++;
        const alt = s + 1;
        // Üst duvarın yüzüyle ya da bloğun ön yüzüyle birleşen uçlar yukarı kalkar
        const ustKalkik = yolMu(ust - 1, yolSutunu) ? 0 : yukseklik(ust);
        const altKalkik = yolMu(alt, duvarSutunu) ? yukseklik(alt) : 0;
        dortgenEkle(yanlar, [
          [b.x(u, ust), b.kenarY(ust)],
          [b.x(u, alt), b.kenarY(alt)],
          [b.ustX(u, alt), b.kenarY(alt) - altKalkik],
          [b.ustX(u, ust), b.kenarY(ust) - ustKalkik],
        ]);
        kenarlar.moveTo(b.ustX(u, ust), b.kenarY(ust) - ustKalkik);
        kenarlar.lineTo(b.ustX(u, alt), b.kenarY(alt) - altKalkik);
      }
    }
  }
  c.fillStyle = renkler.duvarYani;
  c.fill(yanlar);

  const onler = new Path2D();
  for (let s = 1; s < satirSayisi - 1; s++) {
    const yuzVar = (u) => yolMu(s, u) && !yolMu(s - 1, u);
    for (let u = 1; u < sutunSayisi - 1; u++) {
      if (!yuzVar(u)) continue;
      const sol = u;
      while (yuzVar(u + 1)) u++;
      const sag = u + 1;
      const tepe = b.kenarY(s) - yukseklik(s);
      const solUst = ustKose(sol, s, !yolMu(s, sol - 1));
      const sagUst = ustKose(sag, s, yolMu(s, sag));
      dortgenEkle(onler, [
        [b.x(sol, s), b.kenarY(s)],
        [b.x(sag, s), b.kenarY(s)],
        [sagUst, tepe],
        [solUst, tepe],
      ]);
      kenarlar.moveTo(solUst, tepe);
      kenarlar.lineTo(sagUst, tepe);
    }
  }
  c.fillStyle = renkler.duvarOnu;
  c.fill(onler);

  c.strokeStyle = renkler.duvarKenari;
  c.lineWidth = Math.max(1, b.kare * 0.03);
  c.lineCap = "square"; // köşeler keskin birleşsin
  c.stroke(kenarlar);
}

// Zeminin verilen parçasını boyalı gösterir
function boyaliGoster(c, b, boyali, u1, v1, u2, v2) {
  const parca = new Path2D();
  zeminDortgeni(parca, b, u1, v1, u2, v2);
  const sol = Math.floor(Math.min(b.x(u1, v1), b.x(u1, v2)));
  const sag = Math.ceil(Math.max(b.x(u2, v1), b.x(u2, v2)));
  const ust = Math.floor(b.kenarY(v1));
  const [en, boy] = [sag - sol, Math.ceil(b.kenarY(v2)) - ust];
  if (en <= 0 || boy <= 0) return;
  c.save();
  c.clip(parca);
  c.drawImage(boyali, sol, ust, en, boy, sol, ust, en, boy);
  c.restore();
}
