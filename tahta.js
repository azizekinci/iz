// Tahtanın görünüşü: yukarıdan hafif eğik bakılan bir labirentin içi. Zemin
// aşağıda, duvarlar yükselen bloklardır.
// Oyun, "Nasıl oynanır" örneği ve giriş ekranındaki logo aynı kodu kullanır.
//
// Haritada bir yer (u, v) ile gösterilir: u soldan kaçıncı sütun, v üstten
// kaçıncı satır; kesirli olabilir. (3, 2) o karenin sol üst köşesidir.
// Yükseklik z: 0 zemin, 1 duvarların üstü.

const TAHTA_EGIMI = 0.11; // alt kenar üst kenardan ne kadar geniş
const TAHTA_BASIKLIGI = 0.95; // eğik bakınca boy kısalır; kareler kareye yakın kalsın
// Duvarın üstü dibinden ne kadar kayık görünür (kare). Oyuncuya bakan yüzler
// uzakta kalın, yakında ince; yan yüzler ortadan dışa doğru genişler.
const UZAK_YUZ = 0.38;
const YAKIN_YUZ = 0.14;
const YAN_YUZ = 0.2;

// Haritadaki yerleri ekrana çevirir. kare: en alttaki karelerin genişliği
// (piksel), pay: yolun çevresinde bırakılan boşluk (kare).
function bakisKur(harita, kare, pay) {
  const satirlar = harita.length - 2; // dış duvarlar görünmez
  const sutunlar = harita[0].length - 2;
  const orta = 1 + sutunlar / 2;
  const ortaX = (pay + sutunlar / 2) * kare;
  const yakinlik = (v) => (v - 1) / satirlar; // 0: en üst, 1: en alt kenar
  // Uzaktaki (üstteki) satırlar küçülür
  const olcek = (v) => 1 / (1 + TAHTA_EGIMI * (1 - yakinlik(v)));
  const yer = (v) => pay * kare + TAHTA_BASIKLIGI * (v - 1) * kare * olcek(v);
  // Satır sınırları tam piksele otursun, kareler arasında ince boşluk kalmasın
  const kenar = (v) => (Number.isInteger(v) ? Math.round(yer(v)) : yer(v));
  return {
    kare,
    orta,
    olcek,
    x: (u, v, z = 0) =>
      ortaX + (u - orta) * kare * olcek(v) * (1 + (z * YAN_YUZ) / (sutunlar / 2)),
    y: (v, z = 0) =>
      yer(v) - z * kare * olcek(v) * (UZAK_YUZ + (YAKIN_YUZ - UZAK_YUZ) * yakinlik(v)),
    kenarY: (v, z = 0) =>
      kenar(v) - z * kare * olcek(v) * (UZAK_YUZ + (YAKIN_YUZ - UZAK_YUZ) * yakinlik(v)),
    en: Math.round((sutunlar + 2 * pay) * kare),
    boy: Math.ceil(yer(satirlar + 1) + pay * kare),
  };
}

function dortgenEkle(yol, noktalar) {
  noktalar.forEach(([x, y], i) => (i ? yol.lineTo(x, y) : yol.moveTo(x, y)));
  yol.closePath();
}

// z yüksekliğinde (u1, v1) ile (u2, v2) arasındaki dikdörtgen
function yatayDortgen(yol, b, u1, v1, u2, v2, z = 0) {
  const [ust, alt] = [b.kenarY(v1, z), b.kenarY(v2, z)];
  dortgenEkle(yol, [
    [b.x(u1, v1, z), ust],
    [b.x(u2, v1, z), ust],
    [b.x(u2, v2, z), alt],
    [b.x(u1, v2, z), alt],
  ]);
}

// Değişmeyen çizimi bir kez hazırlar:
//   bos:    boyanmamış tahta
//   boyali: aynı tahtanın bütün kareleri boyanmış hali; boyanan yerler
//           oradan kopyalanır
//   ustler: duvarların üstleri. Topu ve izi örten kısımlar bununla silinir.
// Duvarların üstü arka planla aynı renktir; çizmek yerine silinir, böylece
// arkadaki sayfa görünür.
function tahtayiHazirla(harita, b, renkler) {
  const resimYap = () => {
    const resim = document.createElement("canvas");
    resim.width = b.en;
    resim.height = b.boy;
    return resim;
  };
  const resimler = { bos: resimYap(), boyali: resimYap(), ustler: resimYap() };

  const ustler = new Path2D();
  harita.forEach((dizi, s) => {
    for (let u = 0; u < dizi.length; u++) {
      if (dizi[u] !== 1) continue;
      const sol = u;
      while (dizi[u + 1] === 1) u++;
      yatayDortgen(ustler, b, sol, s, u + 1, s + 1, 1);
    }
  });
  resimler.ustler.getContext("2d").fill(ustler);

  for (const [ad, renk] of [["bos", renkler.yol], ["boyali", renkler.boyali]]) {
    const c = resimler[ad].getContext("2d");
    zeminiCiz(c, harita, b, renk);
    yuzleriCiz(c, harita, b, renkler);
    ustleriSil(c, resimler.ustler);
  }
  return resimler;
}

function ustleriSil(c, ustler) {
  c.globalCompositeOperation = "destination-out";
  c.drawImage(ustler, 0, 0);
  c.globalCompositeOperation = "source-over";
}

function zeminiCiz(c, harita, b, renk) {
  const yolMu = (s, u) => harita[s][u] !== 1;
  const zemin = new Path2D();
  const cizgiler = new Path2D();
  harita.forEach((dizi, s) =>
    dizi.forEach((_, u) => {
      if (!yolMu(s, u)) return;
      yatayDortgen(zemin, b, u, s, u + 1, s + 1);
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
  c.lineWidth = Math.max(1, Math.round(b.kare * 0.03));
  c.stroke(cizgiler);

  // Işık sol üstten gelir: üstteki ve soldaki duvarların gölgesi yola düşer
  const golge = (parca, x1, y1, x2, y2) => {
    const g = c.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, RENKLER.duvarGolgesi);
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    c.fillStyle = g;
    c.fill(parca);
  };
  harita.forEach((dizi, s) =>
    dizi.forEach((_, u) => {
      if (!yolMu(s, u)) return;
      if (!yolMu(s - 1, u)) {
        const parca = new Path2D();
        yatayDortgen(parca, b, u, s, u + 1, s + 0.3);
        golge(parca, 0, b.kenarY(s), 0, b.y(s + 0.3));
      }
      if (!yolMu(s, u - 1)) {
        const parca = new Path2D();
        yatayDortgen(parca, b, u, s, u + 0.2, s + 1);
        golge(parca, b.x(u, s + 0.5), 0, b.x(u + 0.2, s + 0.5), 0);
      }
    })
  );
}

// Duvarların yola bakan ve görünen yüzleri: oyuncuya bakanlar ile ortaya
// bakan yanlar. Diğer yüzler bloğun arkasında kalır.
function yuzleriCiz(c, harita, b, renkler) {
  const yolMu = (s, u) => harita[s]?.[u] !== undefined && harita[s][u] !== 1;
  const yanlar = new Path2D();
  const onler = new Path2D();
  const kenarlar = new Path2D(); // yüzlerin üst kenarı, ışık alan ince çizgi
  const yuzEkle = (yol, u1, v1, u2, v2) => {
    const ust = [
      [b.x(u2, v2, 1), b.kenarY(v2, 1)],
      [b.x(u1, v1, 1), b.kenarY(v1, 1)],
    ];
    dortgenEkle(yol, [[b.x(u1, v1), b.kenarY(v1)], [b.x(u2, v2), b.kenarY(v2)], ...ust]);
    kenarlar.moveTo(...ust[0]);
    kenarlar.lineTo(...ust[1]);
  };
  harita.forEach((dizi, s) =>
    dizi.forEach((_, u) => {
      if (yolMu(s, u)) return;
      if (yolMu(s + 1, u)) yuzEkle(onler, u, s + 1, u + 1, s + 1);
      if (yolMu(s, u + 1) && u + 1 < b.orta) yuzEkle(yanlar, u + 1, s, u + 1, s + 1);
      if (yolMu(s, u - 1) && u > b.orta) yuzEkle(yanlar, u, s, u, s + 1);
    })
  );
  // Komşu yüzlerin arasında ince boşluk kalmasın diye aynı renkle çevrelenir
  for (const [yol, renk] of [[yanlar, renkler.duvarYani], [onler, renkler.duvarOnu]]) {
    c.fillStyle = c.strokeStyle = renk;
    c.lineWidth = 1;
    c.fill(yol);
    c.stroke(yol);
  }
  c.strokeStyle = renkler.duvarKenari;
  c.lineWidth = Math.max(1, b.kare * 0.05); // dış yarısı duvarın üstüyle silinir
  c.stroke(kenarlar);
}

// Zeminin verilen parçasını boyalı gösterir
function boyaliGoster(c, b, boyali, u1, v1, u2, v2) {
  const parca = new Path2D();
  yatayDortgen(parca, b, u1, v1, u2, v2);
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
