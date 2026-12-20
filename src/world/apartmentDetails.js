// Apartmanların 3B ayrıntıları: kat silmeleri, zemin kat kaplaması, balkon türleri,
// klima dış üniteleri ve giriş kapısı (çerçeve, saçak, basamak, numara levhası, lamba).
// Bütün parçalar GeometryBuilder ile büyük tek parçalara eklenir; ayrı ayrı nesne olmadıkları için hızlıdır.
// Şehrin ortak zarı yerine binanın konumundan üretilen kendi zarımızı kullanırız (bkz. apartmentFacades.js).
import * as THREE from 'three';
import { linearColor } from '../core/utils.js';
import { makeRng } from './apartmentFacades.js';

export const FLOOR_HEIGHT = 3.1;

// Bina konumundan tohum: aynı bina her açılışta aynı görünür.
export function buildingRng(x0, z0) {
  return makeRng(Math.round(x0 * 10) * 73856093 ^ Math.round(z0 * 10) * 19349663);
}

// Ön cepheye göre kutu: s = cephe boyunca konum, d = cepheden dışarı uzaklık, y = yükseklik.
// Böylece aynı kodu kuzeye, güneye, doğuya, batıya bakan cephelerde kullanabiliriz.
export function frontBox(builder, f, x0, x1, z0, z1, s0, s1, y0, y1, d0, d1, col, top) {
  if (f.nz) {
    const z = f.nz < 0 ? z0 : z1;
    const za = z + f.nz * d0, zb = z + f.nz * d1;
    builder.box(s0, y0, Math.min(za, zb), s1, y1, Math.max(za, zb), col, null, top);
  } else {
    const x = f.nx < 0 ? x0 : x1;
    const xa = x + f.nx * d0, xb = x + f.nx * d1;
    builder.box(Math.min(xa, xb), y0, s0, Math.max(xa, xb), y1, s1, col, null, top);
  }
}

// Ön cepheye göre dik bir yüzey (korkuluk için). Önden bakınca soldan sağa a→b.
function frontQuad(builder, f, x0, x1, z0, z1, sA, dA, sB, dB, y0, y1, nrm, uw, col) {
  const p = (s, d) => f.nz ? [s, f.nz < 0 ? z0 - d : z1 + d] : [f.nx < 0 ? x0 - d : x1 + d, s];
  const [ax, az] = p(sA, dA), [bx, bz] = p(sB, dB);
  builder.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], nrm, [0, 0, uw, 1], col);
}

// Cephe boyunca ekseni: önden bakınca "sağ" hangi yön? (s artıyor mu azalıyor mu)
function rightSign(f) { return f.nz ? f.nz : -f.nx; }

// Kat silmeleri (katlar arası çıkıntılı şerit) ve zemin kat taş kaplaması
export function addFloorBands(B, x0, x1, z0, z1, floors, wallCol, rng) {
  const band = wallCol.clone().lerp(new THREE.Color(1, 1, 1), 0.45);
  for (let k = 1; k < floors; k++) {
    const y = k * FLOOR_HEIGHT + 0.16;
    B.white.box(x0 - 0.1, y - 0.08, z0 - 0.1, x1 + 0.1, y + 0.1, z1 + 0.1, band, null, false);
  }
  const stone = linearColor(rng.pick(['#8a8580', '#6f6b67', '#b5a892', '#9c9286', '#7b746c']));
  B.stone.box(x0 - 0.05, 0.16, z0 - 0.05, x1 + 0.05, rng() < 0.5 ? 0.9 : 1.4, z1 + 0.05, stone, [2, 1, 0], false);
}

const BALCONY_TYPES = ['acik', 'camli', 'beton'];

// Bir balkon. type: 'acik' (demir korkuluk), 'camli' (camla kapatılmış), 'beton' (dolu korkuluk)
// Balkon yerleri: balkonda oturan/bakan komşular buralarda belirir (npc/streetLife.js)
export const balconySpots = [];

const LAUNDRY = ['#f2f0ea', '#c0392b', '#2c6fbb', '#e0a02a', '#7a3fa0', '#3d7a5a', '#e88fa8', '#9aa4ad', '#3a3a44'];

export function addBalcony(B, f, x0, x1, z0, z1, s, y, type, slabCol, wallCol, railCol, rng) {
  const w2 = 1.6, depth = 1.2, FH = FLOOR_HEIGHT;
  frontBox(B.white, f, x0, x1, z0, z1, s - w2, s + w2, y - 0.15, y + 0.05, 0, depth, slabCol);
  if (type !== 'camli') {
    const out = f.nz ? [s, (f.nz < 0 ? z0 : z1) + f.nz * 0.6] : [(f.nx < 0 ? x0 : x1) + f.nx * 0.6, s];
    balconySpots.push({ x: out[0], z: out[1], y: y + 0.05, nx: f.nx, nz: f.nz });
  }
  if (type === 'acik') {
    const n = [f.nx, 0, f.nz], r = rightSign(f);
    const sl = s - w2 * r, sr = s + w2 * r;
    frontQuad(B.rail, f, x0, x1, z0, z1, sl, depth, sr, depth, y + 0.05, y + 1.0, n, 3.2, railCol);
    frontQuad(B.rail, f, x0, x1, z0, z1, sl, 0, sl, depth, y + 0.05, y + 1.0, f.nz ? [-r, 0, 0] : [0, 0, -r], 1.2, railCol);
    frontQuad(B.rail, f, x0, x1, z0, z1, sr, depth, sr, 0, y + 0.05, y + 1.0, f.nz ? [r, 0, 0] : [0, 0, r], 1.2, railCol);
    if (rng() < 0.25) { // çamaşır ipi ve asılı çamaşırlar
      const ly = y + 1.75, ld0 = depth - 0.4, ld1 = depth - 0.37;
      frontBox(B.white, f, x0, x1, z0, z1, s - w2 + 0.15, s + w2 - 0.15, ly, ly + 0.02, ld0, ld1, linearColor('#d8d8d8'));
      let p = s - w2 + 0.3;
      while (p < s + w2 - 0.6) {
        const cw = rng.range(0.3, 0.55), ch = rng.range(0.35, 0.7);
        if (rng() < 0.8) frontBox(B.white, f, x0, x1, z0, z1, p, p + cw, ly - ch, ly, ld0 - 0.01, ld1 + 0.01, linearColor(rng.pick(LAUNDRY)));
        p += cw + rng.range(0.08, 0.25);
      }
    }
    if (rng() < 0.05) frontBox(B.flag, f, x0, x1, z0, z1, s - 0.6, s + 0.6, y + 0.15, y + 0.95, depth + 0.02, depth + 0.04, linearColor('#ffffff'));
    if (rng() < 0.45) { // saksılar
      const pot = linearColor(rng.pick(['#b0603f', '#9a5236', '#c9b8a0']));
      const leaf = linearColor(rng.pick(['#4f7a3a', '#5f8c45', '#3f6a33', '#8a4f7a']));
      for (let k = 0; k < 2; k++) {
        const ps = s + rng.range(-w2 + 0.4, w2 - 0.4);
        frontBox(B.white, f, x0, x1, z0, z1, ps - 0.18, ps + 0.18, y + 0.05, y + 0.38, depth - 0.45, depth - 0.1, pot);
        frontBox(B.white, f, x0, x1, z0, z1, ps - 0.22, ps + 0.22, y + 0.38, y + 0.7, depth - 0.5, depth - 0.05, leaf);
      }
    }
  } else if (type === 'camli') {
    frontBox(B.white, f, x0, x1, z0, z1, s - w2, s + w2, y + 0.05, y + 1.0, 0, depth, wallCol);
    frontBox(B.pane, f, x0, x1, z0, z1, s - w2 + 0.05, s + w2 - 0.05, y + 1.0, y + FH - 0.3, 0, depth - 0.05, slabCol);
    frontBox(B.white, f, x0, x1, z0, z1, s - w2, s + w2, y + FH - 0.3, y + FH - 0.15, 0, depth, slabCol);
  } else {
    frontBox(B.white, f, x0, x1, z0, z1, s - w2, s + w2, y + 0.05, y + 1.05, 0, depth, slabCol);
  }
}

export function pickBalconyType(rng) {
  const t = rng();
  return t < 0.45 ? BALCONY_TYPES[0] : t < 0.75 ? BALCONY_TYPES[1] : BALCONY_TYPES[2];
}

// Klima dış ünitesi: bazı pencerelerin yanında küçük beyaz kutu
export function addAirConditioners(B, f, x0, x1, z0, z1, floors, rng) {
  const along = f.nz ? [x0, x1] : [z0, z1];
  const col = linearColor('#e9e8e3');
  for (let k = 1; k < floors; k++) {
    if (rng() > 0.35) continue;
    const s = rng.range(along[0] + 1, along[1] - 1.8);
    const y = k * FLOOR_HEIGHT + 0.6;
    frontBox(B.white, f, x0, x1, z0, z1, s, s + 0.8, y, y + 0.55, 0, 0.3, col);
  }
}

// Apartman giriş kapısı: taş çerçeve, kapı, camlı panel, saçak, basamak, mavi numara levhası, lamba
export function addEntrance(B, f, x0, x1, z0, z1, rng) {
  const s = f.nz ? f.x : f.z, r = rightSign(f);
  const frame = linearColor(rng.pick(['#d9d2c4', '#b9b0a2', '#8c8680']));
  const door = linearColor(rng.pick(['#4a3424', '#2f3a33', '#5b5f63', '#3b2b22', '#6b4a2c']));
  frontBox(B.stone, f, x0, x1, z0, z1, s - 1.1, s + 1.1, 0.16, 2.75, 0, 0.1, frame);
  frontBox(B.white, f, x0, x1, z0, z1, s - 0.8, s + 0.8, 0.3, 2.45, 0, 0.14, door);
  frontBox(B.pane, f, x0, x1, z0, z1, s - 0.45, s + 0.45, 1.1, 2.2, 0.14, 0.16, door);
  frontBox(B.white, f, x0, x1, z0, z1, s - 1.4, s + 1.4, 2.75, 2.9, 0, 1.1, frame);
  frontBox(B.stone, f, x0, x1, z0, z1, s - 1.2, s + 1.2, 0.16, 0.3, 0, 0.45, frame);
  const plate = s + 1.35 * r;
  frontBox(B.white, f, x0, x1, z0, z1, Math.min(plate, plate + 0.3 * r), Math.max(plate, plate + 0.3 * r), 2.15, 2.4, 0, 0.04, linearColor('#1f4e9c'));
  const lamp = s - 1.3 * r;
  frontBox(B.lamp, f, x0, x1, z0, z1, Math.min(lamp, lamp - 0.2 * r), Math.max(lamp, lamp - 0.2 * r), 2.05, 2.35, 0, 0.16, linearColor('#ffffff'));
}
