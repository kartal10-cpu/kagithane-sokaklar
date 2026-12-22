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
export const CITY_HALF = 250; // şehrin merkezden kenara uzaklığı (m); harita bunu kullanır. Kesin kenarlar cityBounds'ta
// Semtlerin eni (soldan sağa) ve boyu (üstten alta), metre. Seyrek semtler dar: üst satır (Yeşilce…Sanayi),
// sol sütun (Yeşilce…Gülbahçe) ve Merkez'in satırı/sütunu (meydan).
// Toplam 500 m × 500 m. Merkez (3. sütun/satır) 100 m: meydan, belediye ve cami buna göre yerleşiyor, daha dar olmasın.
export const DISTRICT_WIDTHS_X = [80, 115, 100, 95, 110], DISTRICT_WIDTHS_Z = [80, 115, 100, 95, 110];
const edgesFromWidths = (ws, end) => {
  const e = [end];
  for (let k = ws.length - 1; k >= 0; k--) e.unshift(e[0] - ws[k]);
  return e;
};
export const districtEdgesX = edgesFromWidths(DISTRICT_WIDTHS_X, 250),
  districtEdgesZ = edgesFromWidths(DISTRICT_WIDTHS_Z, 250);
// İlk şehirde (1,6 km) semt sınırları buradaydı. Elle yazılmış konumlar hâlâ o ölçüde yazılı;
// cityX / cityZ onları aynı semtte, semt içinde aynı orana düşecek şekilde bugünkü şehre çevirir.
const ORIGINAL_EDGES_X = [-800, -470, -150, 170, 480, 800], ORIGINAL_EDGES_Z = [-800, -490, -170, 150, 470, 800];
const mapToEdges = (v, from, to) => {
  let k = 0;
  while (k < from.length - 2 && v > from[k + 1]) k++;
  return Math.round(to[k] + (v - from[k]) / (from[k + 1] - from[k]) * (to[k + 1] - to[k]));
};
export const cityX = v => mapToEdges(v, ORIGINAL_EDGES_X, districtEdgesX),
  cityZ = v => mapToEdges(v, ORIGINAL_EDGES_Z, districtEdgesZ);
// Şehrin dış sınırları (artık merkeze göre simetrik değil)
export const cityBounds = {
  x0: districtEdgesX[0],
  x1: districtEdgesX[5],
  z0: districtEdgesZ[0],
  z1: districtEdgesZ[5],
};
export const districtMap = [
  ['site', 'site', 'bahce', 'bahce', 'sanayi'],
  ['site', 'carsi', 'carsi', 'bahce', 'sanayi'],
  ['dere', 'dere', 'plaza', 'kuyulu', 'sanayi'],
  ['dere', 'dere', 'carsi', 'kuyulu', 'ihlamur'],
  ['park', 'dere', 'kuyulu', 'ihlamur', 'ihlamur'],
];
export const districtInfo = {
  carsi: { n: 'Çarşı', sp: 85, kind: 'apt', fl: [3, 5] },
  plaza: { n: 'Çarşı', kind: 'plaza' },
  dere: { n: 'Dereboyu', sp: 92, kind: 'old', fl: [2, 4] },
  kuyulu: { n: 'Kuyulu', sp: 72, kind: 'apt', fl: [4, 6] },
  ihlamur: { n: 'Ihlamurlu', sp: 82, kind: 'apt', fl: [5, 8] },
  sanayi: { n: 'Sanayi', sp: 135, kind: 'ware', fl: [1, 2] },
  site: { n: 'Yenikent', sp: 160, kind: 'tower', fl: [12, 22] },
  bahce: { n: 'Gülbahçe', sp: 105, kind: 'house', fl: [2, 3] },
  park: { n: 'Gülbahçe', kind: 'park' },
};
export const riverX = cityX(-330); // dere (creek) x
// Derenin su genişliğinin yarısı ve iki yanındaki taş kenarla birlikte yarısı (m)
export const RIVER_WATER_HALF = 4, RIVER_HALF = 6.5;
export const mainRoadWidth = 15, localRoadWidth = 8, sidewalkWidth = 3.2;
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
    'Kuzey Yolu', 'Yenikent Bulvarı', 'Kervan Caddesi', 'Dere Caddesi', 'Ihlamur Caddesi', 'Güney Yolu',
  ];
export const roads = []; // {v:true/false, c (const coord), a,b (range), w, name, main}
// Ekranda görünen semt adı: haritadaki 25 karenin her birinin kendi adı var (data/map/neighborhoods.json).
// districtAt ise karenin TÜRÜNÜ verir (çarşı, sanayi...): bina yüksekliği, dükkân türü ona göre seçilir.
export const neighborhoodAt = (x, z) => {
  let i = 0, j = 0;
  for (let k = 0; k < 5; k++) {
    if (x >= districtEdgesX[k]) i = k;
    if (z >= districtEdgesZ[k]) j = k;
  }
  return neighborhoodData.grid[j][i];
};
export const districtAt = (x, z) => {
  let i = 0, j = 0;
  for (let k = 0; k < 5; k++) {
    if (x >= districtEdgesX[k]) i = k;
    if (z >= districtEdgesZ[k]) j = k;
  }
  return districtMap[j][i];
};

export function generateRoads() {
  let si = 0;
  const sn = () => streetNames[(si++) % streetNames.length] + ' Sokak';
  districtEdgesX.forEach((x, k) => roads.push({
    v: true,
    c: x,
    a: cityBounds.z0,
    b: cityBounds.z1,
    w: mainRoadWidth,
    name: mainRoadNamesX[k],
    main: true,
  }));
  districtEdgesZ.forEach((z, k) => roads.push({
    v: false,
    c: z,
    a: cityBounds.x0,
    b: cityBounds.x1,
    w: mainRoadWidth,
    name: mainRoadNamesZ[k],
    main: true,
  }));
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < 5; i++) {
      const d = districtInfo[districtMap[j][i]];
      if (!d.sp) continue;
      const x0 = districtEdgesX[i], x1 = districtEdgesX[i + 1], z0 = districtEdgesZ[j], z1 = districtEdgesZ[j + 1];
      const spx = d.sp * BLOCK_SCALE * seededRange(.9, 1.15), spz = d.sp * BLOCK_SCALE * seededRange(.9, 1.15);
      for (let x = x0 + spx * seededRange(.8, 1.1); x < x1 - spx * .55; x += spx * seededRange(.85, 1.2)) {
        if (Math.abs(x - riverX) < RIVER_HALF + 22 && z1 > districtEdgesZ[2] + 1) continue;
        const cut = seededRandom() < .18 && d.kind !== 'tower';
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
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < 5; i++) {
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
          if (riverX > r.x0 && riverX < r.x1 && r.z0 > districtEdgesZ[2]) {
            cityBlocks.push({ ...r, x1: riverX - RIVER_HALF, river: 'e' });
            cityBlocks.push({ ...r, x0: riverX + RIVER_HALF, river: 'w' });
          } else {
            cityBlocks.push(r);
          }
        }
      }
    }
  }
}

generateBlocks();
