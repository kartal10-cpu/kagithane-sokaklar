// Şehrin planı: sokaklar, kavşaklar, yol ağı ve bina adaları.
import { seededRandom, seededRange } from '../core/utils.js';
import neighborhoodData from '../../data/map/neighborhoods.json';

// ---------------- city layout ----------------
// Şehrin ölçeği: ilk şehir 1,6 km × 1,6 km idi (her semt ~320 m). Kartal'ın isteğiyle yerler yakın olsun diye
// semtler daraltıldı: bütün semt sınırları ve elle yazılmış konumlar bu sayıyla çarpılır. Sokak ve bina boyları değişmez.
export const CITY_SCALE = 0.5;
// Ara sokakların sıklığı: semt türündeki aralık (districtInfo.sp) bununla çarpılır. Küçük ada = binalar arası boşluk az.
export const BLOCK_SCALE = 0.65;
export const cityScale = v => Math.round(v * CITY_SCALE);
// Semtlerin eni (soldan sağa) ve boyu (üstten alta), metre. Üst şerit Yeşilce'den Yahya Kemal'e toplam 250 m
// (ilk dört sütun). Merkez (3. sütun/satır) 100 m: meydan, belediye ve cami buna göre yerleşiyor, daha dar olmasın.
// Emniyetevler de halı saha sığsın diye 100 m'lik sütunda.
export const DISTRICT_WIDTHS_X = [40, 66, 100, 44, 110], DISTRICT_WIDTHS_Z = [55, 76, 100, 95];
const half = ws => ws.reduce((a, b) => a + b, 0) / 2;
export const CITY_HALF = Math.max(half(DISTRICT_WIDTHS_X), half(DISTRICT_WIDTHS_Z)); // haritanın yarı boyu (m)
const edgesFromWidths = (ws, end) => {
  const e = [end];
  for (let k = ws.length - 1; k >= 0; k--) e.unshift(e[0] - ws[k]);
  return e;
};
export const districtEdgesX = edgesFromWidths(DISTRICT_WIDTHS_X, half(DISTRICT_WIDTHS_X)),
  districtEdgesZ = edgesFromWidths(DISTRICT_WIDTHS_Z, half(DISTRICT_WIDTHS_Z));
// İlk şehirde (1,6 km) semt sınırları buradaydı. Elle yazılmış konumlar hâlâ o ölçüde yazılı;
// cityX / cityZ onları aynı semtte, semt içinde aynı orana düşecek şekilde bugünkü şehre çevirir.
const ORIGINAL_EDGES_X = [-800, -470, -150, 170, 480, 800], ORIGINAL_EDGES_Z = [-800, -490, -170, 150, 470];
const mapToEdges = (v, from, to) => {
  let k = 0;
  while (k < from.length - 2 && v > from[k + 1]) k++;
  return Math.round(to[k] + (v - from[k]) / (from[k + 1] - from[k]) * (to[k + 1] - to[k]));
};
export const cityX = v => mapToEdges(v, ORIGINAL_EDGES_X, districtEdgesX),
  cityZ = v => mapToEdges(v, ORIGINAL_EDGES_Z, districtEdgesZ);
// Şehrin dış sınırları
export const cityBounds = {
  x0: districtEdgesX[0],
  x1: districtEdgesX[5],
  z0: districtEdgesZ[0],
  z1: districtEdgesZ[4],
};
export const districtMap = [
  ['site', 'site', 'bahce', 'bahce', 'sanayi'],
  ['cezaevi', 'carsi', 'carsi', 'bahce', 'sanayi'],
  ['dere', 'dere', 'plaza', 'kuyulu', 'sanayi'],
  ['dere', 'dere', 'carsi', 'kuyulu', 'ihlamur'],
];
export const districtInfo = {
  carsi: { n: 'Çarşı', sp: 85, kind: 'apt', fl: [3, 5] },
  plaza: { n: 'Çarşı', kind: 'plaza' },
  dere: { n: 'Batı semtler', sp: 92, kind: 'old', fl: [2, 4] },
  kuyulu: { n: 'Kuyulu', sp: 72, kind: 'apt', fl: [4, 6] },
  ihlamur: { n: 'Ihlamurlu', sp: 82, kind: 'apt', fl: [5, 8] },
  sanayi: { n: 'Sanayi', sp: 85, kind: 'apt', fl: [3, 5] },
  site: { n: 'Üst semtler', sp: 80, kind: 'apt', fl: [3, 4] },
  bahce: { n: 'Kuzey semtler', sp: 80, kind: 'apt', fl: [3, 5] },
  cezaevi: { n: 'Cezaevi', kind: 'prison' }, // ada tek parça, yapısını story/prison.js çizer
};
// Halı sahanın olduğu semt karesi (sütun, satır): Emniyetevler. Bu karede ara sokak olmaz.
export const PITCH_CELL = [2, 0];
// Caddeler de sokaklar gibi tek şerit gidiş, tek şerit geliş (Kartal'ın isteği)
export const mainRoadWidth = 9, localRoadWidth = 8, sidewalkWidth = 3.2;
// Yeşil şeridin (eski derenin yeri) genişliğinin yarısı (m)
export const STRIP_HALF = 6.5;
// Yeşil şerit, Değirmen Caddesi'nin hemen yanındadır; caddeyle arasında sadece kaldırım var.
export const stripX = districtEdgesX[1] + mainRoadWidth / 2 + sidewalkWidth + STRIP_HALF;
export const streetNames = [
  'Gül', 'Menekşe', 'Lale', 'Kiraz', 'Ayva', 'Dut', 'Kuyu', 'Fırın', 'Kalaycı', 'Tulumba', 'Yasemin', 'Papatya',
  'Çeşme', 'Bakır', 'Hamam', 'Arı', 'Kumru', 'Serçe', 'Bülbül', 'Leylek', 'Çam', 'Söğüt', 'Kavak', 'Zeytin', 'İncir',
  'Nar', 'Badem', 'Fındık', 'Ceviz', 'Defne', 'Mimoza', 'Nergis', 'Sümbül', 'Karanfil', 'Akasya', 'Erik', 'Elma',
  'Armut', 'Kestane', 'Hurma', 'Turna', 'Martı', 'Kırlangıç', 'Güvercin', 'Saka', 'İskele', 'Değirmen', 'Bostan',
  'Pınar', 'Yıldız', 'Ay', 'Güneş', 'Bulut', 'Rüzgâr', 'Şimşek', 'Gelincik', 'Lavanta', 'Mercan', 'İnci', 'Sedef',
  'Kehribar', 'Çınar', 'Meşe', 'Ardıç', 'Ladin', 'Sarmaşık', 'Hanımeli', 'Begonya', 'Zambak', 'Orkide', 'Kamelya',
  'Ebru', 'Tezhip', 'Hat', 'Ney', 'Saz', 'Bağlama', 'Kemençe', 'Ud', 'Kanun', 'Dümbelek',
];
export const mainRoadNamesX = [
  'Gökkuşağı Bulvarı', 'Değirmen Caddesi', 'Çınar Caddesi', 'Pazar Caddesi', 'Fabrika Caddesi', 'Bostan Caddesi',
],
  mainRoadNamesZ = [
    'Kuzey Yolu', 'Yenikent Bulvarı', 'Kervan Caddesi', 'Dere Caddesi', 'Güney Yolu',
  ];
export const roads = []; // {v:true/false, c (const coord), a,b (range), w, name, main}
// Ekranda görünen semt adı: haritadaki 20 karenin her birinin kendi adı var (data/map/neighborhoods.json).
// districtAt ise karenin TÜRÜNÜ verir (çarşı, sanayi...): bina yüksekliği, dükkân türü ona göre seçilir.
export const cellAt = (x, z) => {
  let i = 0, j = 0;
  for (let k = 0; k < districtMap[0].length; k++) if (x >= districtEdgesX[k]) i = k;
  for (let k = 0; k < districtMap.length; k++) if (z >= districtEdgesZ[k]) j = k;
  return [i, j];
};
export const neighborhoodAt = (x, z) => {
  const [i, j] = cellAt(x, z);
  return neighborhoodData.grid[j][i];
};
export const districtAt = (x, z) => {
  const [i, j] = cellAt(x, z);
  return districtMap[j][i];
};

export function generateRoads() {
  let si = 0;
  const sn = () => streetNames[(si++) % streetNames.length] + ' Sokak';
  const addMainX = (k, a, b) => roads.push({
    v: true, c: districtEdgesX[k], a, b, w: mainRoadWidth, name: mainRoadNamesX[k], main: true,
  });
  // En batıdaki cadde cezaevinin arkasından geçmez, iki parçadır
  addMainX(0, cityBounds.z0, districtEdgesZ[1]);
  addMainX(0, districtEdgesZ[2], cityBounds.z1);
  for (let k = 1; k < districtEdgesX.length; k++) addMainX(k, cityBounds.z0, cityBounds.z1);
  districtEdgesZ.forEach((z, k) => roads.push({
    v: false,
    c: z,
    a: cityBounds.x0,
    b: cityBounds.x1,
    w: mainRoadWidth,
    name: mainRoadNamesZ[k],
    main: true,
  }));
  for (let j = 0; j < districtMap.length; j++) {
    for (let i = 0; i < districtMap[j].length; i++) {
      const d = districtInfo[districtMap[j][i]];
      if (!d.sp || (i === PITCH_CELL[0] && j === PITCH_CELL[1])) continue;
      const x0 = districtEdgesX[i], x1 = districtEdgesX[i + 1], z0 = districtEdgesZ[j], z1 = districtEdgesZ[j + 1];
      const spx = d.sp * BLOCK_SCALE * seededRange(.9, 1.15), spz = d.sp * BLOCK_SCALE * seededRange(.9, 1.15);
      for (let x = x0 + spx * seededRange(.8, 1.1); x < x1 - spx * .55; x += spx * seededRange(.85, 1.2)) {
        if (Math.abs(x - stripX) < STRIP_HALF + 22 && z1 > districtEdgesZ[2] + 1) continue;
        const cut = seededRandom() < .18;
        const zm = (z0 + z1) / 2 + seededRange(-15, 15);
        if (cut) {
          roads.push({ v: true, c: x, a: z0, b: zm, w: localRoadWidth, name: sn() });
        } else {
          roads.push({ v: true, c: x, a: z0, b: z1, w: localRoadWidth, name: sn() });
        }
      }
      for (let z = z0 + spz * seededRange(.8, 1.1); z < z1 - spz * .55; z += spz * seededRange(.85, 1.2)) {
        roads.push({ v: false, c: z, a: x0, b: x1, w: localRoadWidth, name: sn() });
      }
    }
  }
}

generateRoads();
// intersection nodes & edges (for traffic / pedestrians)
export const roadNodes = new Map(), roadEdges = [];
export const nodeKey = (x, z) => Math.round(x) + ',' + Math.round(z);

export function getNode(x, z) {
  const k = nodeKey(x, z);
  if (!roadNodes.has(k)) roadNodes.set(k, { k, x, z, e: [] });
  return roadNodes.get(k);
}

export function generateRoadGraph() {
  for (const r of roads) {
    const pts = [r.a, r.b];
    for (const o of roads) {
      if (o.v === r.v) continue;
      if (o.c >= r.a - 0.5 && o.c <= r.b + 0.5 && r.c >= o.a - 0.5 && r.c <= o.b + 0.5) pts.push(o.c);
    }
    const u = [...new Set(pts.map(p => Math.round(p * 10) / 10))].sort((a, b) => a - b);
    for (let i = 0; i < u.length - 1; i++) {
      if (u[i + 1] - u[i] < 4) continue;
      const A = r.v ? getNode(r.c, u[i]) : getNode(u[i], r.c),
        B = r.v ? getNode(r.c, u[i + 1]) : getNode(u[i + 1], r.c);
      const e = { A, B, r, len: u[i + 1] - u[i], i: roadEdges.length };
      roadEdges.push(e);
      A.e.push(e);
      B.e.push(e);
    }
  }
}

generateRoadGraph();
// blocks
export const cityBlocks = [];

export function generateBlocks() {
  for (let j = 0; j < districtMap.length; j++) {
    for (let i = 0; i < districtMap[j].length; i++) {
      const dk = districtMap[j][i];
      const x0 = districtEdgesX[i], x1 = districtEdgesX[i + 1], z0 = districtEdgesZ[j], z1 = districtEdgesZ[j + 1];
      const vs = roads.filter(r => r.v && r.c > x0 && r.c < x1 && !(r.b <= z0 || r.a >= z1));
      const hs = roads.filter(r => !r.v && r.c > z0 && r.c < z1 && r.a <= x0 + 1 && r.b >= x1 - 1);
      const zs = [{ c: z0, w: mainRoadWidth }, ...hs.map(h => ({ c: h.c, w: h.w })), { c: z1, w: mainRoadWidth }].sort((
        a,
        b,
      ) =>
        a.c - b.c);
      for (let b = 0; b < zs.length - 1; b++) {
        const za = zs[b], zb = zs[b + 1];
        const vv = vs.filter(v => v.a < (za.c + zb.c) / 2 && v.b > (za.c + zb.c) / 2);
        const xs = [
          { c: x0, w: mainRoadWidth },
          ...vv.map(v => ({ c: v.c, w: v.w })),
          { c: x1, w: mainRoadWidth },
        ].sort((a, b) => a.c - b.c);
        for (let a = 0; a < xs.length - 1; a++) {
          const r = {
            x0: xs[a].c + xs[a].w / 2,
            x1: xs[a + 1].c - xs[a + 1].w / 2,
            z0: za.c + za.w / 2,
            z1: zb.c - zb.w / 2,
            d: dk,
            ci: i,
            cj: j,
          };
          // cezaevinin arkasında yol yok: ada şehrin kenarına kadar uzar
          if (dk === 'cezaevi') r.x0 = cityBounds.x0 - mainRoadWidth / 2;
          if (stripX > r.x0 && stripX < r.x1 && r.z0 > districtEdgesZ[2]) {
            cityBlocks.push({ ...r, x1: stripX - STRIP_HALF, strip: 'e' });
            cityBlocks.push({ ...r, x0: stripX + STRIP_HALF, strip: 'w' });
          } else {
            cityBlocks.push(r);
          }
        }
      }
    }
  }
}

generateBlocks();

// Yola düşen noktayı en yakın kaldırıma çeker (kişiler yolda durmasın). Zaten kaldırımdaysa ya da yakında kaldırım
// yoksa (büfe, yeşil yol) dokunmaz.
export function ontoSidewalk(x, z) {
  const INSET = .9, REACH = mainRoadWidth / 2 + 1;
  let best = null, bestDistance = REACH;
  for (const b of cityBlocks) {
    const px = Math.max(b.x0 + INSET, Math.min(b.x1 - INSET, x)), pz = Math.max(b.z0 + INSET, Math.min(b.z1 - INSET, z));
    const d = Math.hypot(px - x, pz - z);
    if (d < bestDistance) {
      best = [px, pz];
      bestDistance = d;
    }
  }
  return best || [x, z];
}
