// Hamur gibi şekil yapma araçları. Her şekil bir "uzaklık fonksiyonu"dur: bir noktanın yüzeye ne kadar
// uzak olduğunu söyler (içerisi eksi). Şekiller yumuşakça birleştirilir, sonra yüzeyleri üçgenlere çevrilir.
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function smin(a, b, k) { if (!k) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }
export const smax = (a, b, k) => -smin(-a, -b, k);

export function ellipsoid(p, c, r) {
  const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
  const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]);
  const k1 = Math.hypot(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2]));
  return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1;
}
export const ball = (p, c, r) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r;
// İki ucu farklı kalınlıkta yuvarlak çubuk
export function rod(p, a, b, ra, rb = ra) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2];
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1), 0, 1);
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - mix(ra, rb, t);
}
export function chain(p, pts, k = 1) {
  let d = 1e9;
  for (let i = 1; i < pts.length; i++) d = smin(d, rod(p, pts[i - 1], pts[i], pts[i - 1][3], pts[i][3]), i > 1 ? k : 0);
  return d;
}
export function segmentDistance(p, a, b) { return rod(p, a, b, 0, 0); }

export function gradient(f, p, e = .05) {
  const g = [f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])];
  const l = Math.hypot(...g) || 1;
  return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)];
}

// Uzaklık fonksiyonunu üçgenlere çevirir ("surface nets" yöntemi). step: kare büyüklüğü (cm).
export function toMesh(f, min, max, step) {
  const n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / step) + 1);
  const at = (i, j, k) => i + n[0] * (j + n[1] * k);
  const v = new Float32Array(n[0] * n[1] * n[2]);
  // Hız: 6'lık bloklar halinde bak; yüzeye uzak blokların içini tek tek hesaplama.
  const Q = 6, far = Q * step * .87 * 1.7 + 1.5;
  for (let K = 0; K < n[2]; K += Q) for (let J = 0; J < n[1]; J += Q) for (let I = 0; I < n[0]; I += Q) {
    const mid = f([min[0] + (I + Q / 2) * step, min[1] + (J + Q / 2) * step, min[2] + (K + Q / 2) * step]), skip = Math.abs(mid) > far;
    for (let k = K; k < Math.min(K + Q, n[2]); k++) for (let j = J; j < Math.min(J + Q, n[1]); j++) for (let i = I; i < Math.min(I + Q, n[0]); i++) v[at(i, j, k)] = skip ? mid : f([min[0] + i * step, min[1] + j * step, min[2] + k * step]);
  }
  const ids = new Int32Array(v.length).fill(-1), pos = [], tri = [];
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const c = C.map(o => v[at(i + o[0], j + o[1], k + o[2])]);
    let s = [0, 0, 0], m = 0;
    for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); for (let q = 0; q < 3; q++) s[q] += mix(C[a][q], C[b][q], t); m++; }
    if (!m) continue;
    let p = [min[0] + (i + s[0] / m) * step, min[1] + (j + s[1] / m) * step, min[2] + (k + s[2] / m) * step];
    for (let it = 0; it < 2; it++) { const g = gradient(f, p, step * .25), d = clamp(f(p) / Math.max(g[3], .3), -step * .4, step * .4); p = p.map((x, q) => x - g[q] * d); }
    ids[at(i, j, k)] = pos.length / 3; pos.push(...p);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? tri.push(a, c, b, a, d, c) : tri.push(a, b, c, a, c, d); };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const a = v[at(i, j, k)] < 0;
    if (a !== v[at(i + 1, j, k)] < 0) quad(ids[at(i, j - 1, k - 1)], ids[at(i, j, k - 1)], ids[at(i, j, k)], ids[at(i, j - 1, k)], !a);
    if (a !== v[at(i, j + 1, k)] < 0) quad(ids[at(i - 1, j, k - 1)], ids[at(i - 1, j, k)], ids[at(i, j, k)], ids[at(i, j, k - 1)], !a);
    if (a !== v[at(i, j, k + 1)] < 0) quad(ids[at(i - 1, j - 1, k)], ids[at(i, j - 1, k)], ids[at(i, j, k)], ids[at(i - 1, j, k)], !a);
  }
  return { pos, tri };
}
