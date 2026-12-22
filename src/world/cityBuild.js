// Şehri inşa eder: binalar, parklar, meydan, tabelalar, ağaçlar, lambalar.
import * as THREE from 'three';
import { linearColor, seededRandom, seededPick, seededInt, seededRange } from '../core/utils.js';
import { camera, scene } from '../core/renderer.js';
import { facadeTextures, materials, textures } from './textures.js';
import { GeometryBuilder, whiteColor } from './geometry.js';
import {
  cityBlocks,
  districtInfo,
  mainRoadWidth,
  districtEdgesZ,
  roadNodes,
  roads,
  riverX,
  sidewalkWidth,
  cityScale,
  cityBounds,
  cityX,
  cityZ,
  RIVER_HALF,
  RIVER_WATER_HALF,
} from './layout.js';
import { businessList, businessTypes } from './businesses.js';
import { houseModelsReady, placeHouseModels } from './houseAssets.js';
import { ChunkedInstances, addSplitByArea } from './chunkedInstances.js';
import { apartmentFacadeVariants, railMaterial, paneMaterial, flagMaterial } from './apartmentFacades.js';
import { buildShopFrontProps } from './shopFronts.js';
import { buildTrees, buildLamps, buildBenches, buildStreetFurniture } from './streetProps.js';
import {
  buildingRng,
  addFloorBands,
  addBalcony,
  pickBalconyType,
  addAirConditioners,
  addEntrance,
} from './apartmentDetails.js';

// ---------------- city build ----------------
export const buildings = [];
export const buildingLots = [];
export const shops = [];
export const collisionGrid = {};
export const collisionCellSize = 32;
export const collisionCellKey = (x, z) => Math.floor(x / collisionCellSize) + ',' + Math.floor(z / collisionCellSize);

export function addCollider(o) {
  for (let gx = Math.floor((o.x0 - 1) / collisionCellSize); gx <= Math.floor((o.x1 + 1) / collisionCellSize); gx++) {
    for (let gz = Math.floor((o.z0 - 1) / collisionCellSize); gz <= Math.floor((o.z1 + 1) / collisionCellSize); gz++) {
      const k = gx + ',' + gz;
      (collisionGrid[k] || (collisionGrid[k] = [])).push(o);
    }
  }
}

export const colorPalettes = {
  apt: [
    '#e9dcc6', '#dcc7a8', '#d7b9a0', '#e6d2b5', '#cfd3cf', '#e8c9a8', '#d6c2b0', '#efe4d0', '#c9b59b', '#e2b99a',
    '#d8d0bd', '#bfc9c4',
  ],
  old: ['#d9c2a0', '#c8a77f', '#b88a65', '#e0cfae', '#a97c5c', '#cdb99a'],
  tower: ['#e8eef2', '#dfe6ea', '#f2f2f2', '#d5dde2'],
  ware: ['#9aa3a8', '#b4b1a7', '#8f9a8f', '#a49582', '#bfc4c6', '#7f8c8d'],
  house: ['#f1e7d4', '#e8d5b5', '#f4efe3', '#dfc8a7', '#e9d8c2', '#f0d9c4'],
};

export function lotsForBlock(b) {
  const W = b.x1 - b.x0 - 2 * sidewalkWidth, D = b.z1 - b.z0 - 2 * sidewalkWidth;
  const x0 = b.x0 + sidewalkWidth, x1 = b.x1 - sidewalkWidth, z0 = b.z0 + sidewalkWidth, z1 = b.z1 - sidewalkWidth;
  const di = districtInfo[b.d];
  const L = [];
  if (W < 8 || D < 8) return L;
  const kind = di.kind;
  if (kind === 'apt' || kind === 'old') {
    const dp = Math.min(seededRange(11, 15), D / 2 - 2.5, W / 2 - 2.5);
    if (W < 26 || D < 26 || dp < 7) {
      L.push({ x0, z0, x1, z1, face: seededPick(['n', 's']), corner: true });
      return L;
    }
    const row = (axis, from, to, fixed0, fixed1, face) => {
      let p = from;
      while (p < to - 4) {
        let w = seededRange(9, 17);
        if (to - p - w < 8) w = to - p;
        const r = axis === 'x'
          ? { x0: p, x1: p + w, z0: fixed0, z1: fixed1 }
          : { x0: fixed0, x1: fixed1, z0: p, z1: p + w };
        r.face = face;
        r.corner = (p === from || p + w >= to - 0.01);
        L.push(r);
        p += w;
      }
    };
    row('x', x0, x1, z0, z0 + dp, 'n');
    row('x', x0, x1, z1 - dp, z1, 's');
    row('z', z0 + dp, z1 - dp, x0, x0 + dp, 'w');
    row('z', z0 + dp, z1 - dp, x1 - dp, x1, 'e');
    L.court = { x0: x0 + dp, x1: x1 - dp, z0: z0 + dp, z1: z1 - dp };
  } else if (kind === 'tower') {
    const n = Math.max(1, Math.floor(W / 48)), m = Math.max(1, Math.floor(D / 48));
    const cw = W / n, cd = D / m;
    for (let a = 0; a < n; a++) {
      for (let c = 0; c < m; c++) {
        const s = Math.min(cw, cd) * seededRange(.42, .55);
        const cx = x0 + cw * (a + .5), cz = z0 + cd * (c + .5);
        L.push({
          x0: cx - s / 2,
          x1: cx + s / 2,
          z0: cz - s / 2,
          z1: cz + s / 2,
          face: c === 0 ? 'n' : 's',
          tower: true,
        });
      }
    }
  } else if (kind === 'ware') {
    const n = W > 60 ? 2 : 1, m = D > 60 ? 2 : 1;
    const cw = W / n, cd = D / m;
    for (let a = 0; a < n; a++) {
      for (let c = 0; c < m; c++) {
        const pad = seededRange(2, 6);
        L.push({
          x0: x0 + cw * a + pad,
          x1: x0 + cw * (a + 1) - pad,
          z0: z0 + cd * c + pad,
          z1: z0 + cd * c + Math.min(cd - pad, Math.max(cd * .8, seededRange(16, 26))),
          face: c === 0 ? 'n' : 's',
          ware: true,
        });
        if (c === 1) {
          const l = L[L.length - 1];
          l.z0 = z1 - (l.z1 - l.z0) - pad;
          l.z1 = z1 - pad;
        }
      }
    }
  } else if (kind === 'house') {
    const n = Math.max(1, Math.floor(W / 19)), m = Math.max(1, Math.floor(D / 19));
    const cw = W / n, cd = D / m;
    for (let a = 0; a < n; a++) {
      for (let c = 0; c < m; c++) {
        if (m > 2 && c > 0 && c < m - 1 && a > 0 && a < n - 1) continue;
        const s = seededRange(8.5, 11);
        const cx = x0 + cw * (a + .5), cz = z0 + cd * (c + .5);
        L.push({
          x0: cx - s / 2,
          x1: cx + s / 2,
          z0: cz - s / 2,
          z1: cz + s / 2,
          face: c === 0 ? 'n' : c === m - 1 ? 's' : a === 0 ? 'w' : 'e',
          house: true,
          lot: { x0: x0 + cw * a, x1: x0 + cw * (a + 1), z0: z0 + cd * c, z1: z0 + cd * (c + 1) },
        });
      }
    }
  }
  return L;
}

export const trees = [], lamps = [], benches = [], decorations = [], streetEdges = [], shopFronts = [];

export function buildCity() {
  // ground
  window.__cam = camera;
  const g0 = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), materials.grass);
  textures.grass.repeat.set(400, 400);
  g0.rotation.x = -Math.PI / 2;
  g0.position.y = -0.05;
  g0.receiveShadow = true;
  scene.add(g0);
  const ga = new THREE.Mesh(
    new THREE.PlaneGeometry(
      cityBounds.x1 - cityBounds.x0 + mainRoadWidth,
      cityBounds.z1 - cityBounds.z0 + mainRoadWidth
    ),
    materials.asphalt
  );
  ga.rotation.x = -Math.PI / 2;
  ga.position.set((cityBounds.x0 + cityBounds.x1) / 2, 0, (cityBounds.z0 + cityBounds.z1) / 2);
  ga.receiveShadow = true;
  scene.add(ga);
  const side = new GeometryBuilder(),
    grassG = new GeometryBuilder(),
    curb = new GeometryBuilder(),
    lines = new GeometryBuilder(),
    yl = new GeometryBuilder(),
    stoneG = new GeometryBuilder(),
    waterG = new GeometryBuilder();
  for (const b of cityBlocks) {
    const di = districtInfo[b.d];
    // sidewalk slab (pavement)
    side.box(b.x0, 0, b.z0, b.x1, 0.16, b.z1, whiteColor, null, false);
    side.quad(
      [b.x0, .16, b.z1],
      [b.x1, .16, b.z1],
      [b.x1, .16, b.z0],
      [b.x0, .16, b.z0],
      [0, 1, 0],
      [b.x0 / 3.2, b.z0 / 3.2, b.x1 / 3.2, b.z1 / 3.2],
      whiteColor
    );
    curb.box(b.x0 - .12, 0, b.z0 - .12, b.x1 + .12, .17, b.z0 + .12, whiteColor);
    curb.box(b.x0 - .12, 0, b.z1 - .12, b.x1 + .12, .17, b.z1 + .12, whiteColor);
    curb.box(b.x0 - .12, 0, b.z0, b.x0 + .12, .17, b.z1, whiteColor);
    curb.box(b.x1 - .12, 0, b.z0, b.x1 + .12, .17, b.z1, whiteColor);
    if (di.kind === 'plaza') {
      buildPlaza(b, side, grassG);
      continue;
    }
    if (di.kind === 'park') {
      buildPark(b, grassG);
      continue;
    }
    const lots = lotsForBlock(b);
    if (lots.court && lots.court.x1 - lots.court.x0 > 8 && lots.court.z1 - lots.court.z0 > 8) {
      const c = lots.court;
      grassG.quad(
        [c.x0 + 1, .18, c.z1 - 1],
        [c.x1 - 1, .18, c.z1 - 1],
        [c.x1 - 1, .18, c.z0 + 1],
        [c.x0 + 1, .18, c.z0 + 1],
        [0, 1, 0],
        [0, 0, (c.x1 - c.x0) / 4, (c.z1 - c.z0) / 4],
        whiteColor
      );
      for (let k = 0; k < Math.min(5, (c.x1 - c.x0) * (c.z1 - c.z0) / 220); k++) {
        trees.push([seededRange(c.x0 + 3, c.x1 - 3), seededRange(c.z0 + 3, c.z1 - 3), seededRange(.8, 1.2), 'yard']);
      }
    }
    for (const l of lots) {
      l.d = b.d;
      l.block = b;
      buildingLots.push(l);
    }
    // street trees & lamps along block edges
    const per = [
      [b.x0, b.z0, b.x1, b.z0, 'n'],
      [b.x0, b.z1, b.x1, b.z1, 's'],
      [b.x0, b.z0, b.x0, b.z1, 'w'],
      [b.x1, b.z0, b.x1, b.z1, 'e'],
    ];
    for (const [ax, az, bx, bz, f] of per) {
      const len = Math.hypot(bx - ax, bz - az);
      const nx = f === 'w' ? 1 : f === 'e' ? -1 : 0, nz = f === 'n' ? 1 : f === 's' ? -1 : 0;
      for (let s = 8; s < len - 6; s += seededRange(14, 22)) {
        const t = s / len;
        const x = ax + (bx - ax) * t + nx * 0.9, z = az + (bz - az) * t + nz * 0.9;
        if (seededRandom() < (di.kind === 'ware' ? .15 : di.kind === 'tower' ? .8 : .45)) {
          trees.push([x, z, seededRange(.7, 1), 'street']);
        }
      }
      for (let s = 12; s < len - 6; s += 34) {
        lamps.push([ax + (bx - ax) * s / len + nx * 0.5, az + (bz - az) * s / len + nz * 0.5, f]);
      }
      streetEdges.push([ax, az, bx, bz, f, di.kind]);
    }
  }
  // river (dere): water + stone banks + railings
  {
    const z0 = districtEdgesZ[2] + mainRoadWidth / 2, z1 = cityBounds.z1 + mainRoadWidth / 2;
    const hs = roads.filter(r => !r.v && r.a < riverX && r.b > riverX && r.c > districtEdgesZ[2] - 1).map(r => r).sort((
      a,
      b,
    ) =>
      a.c - b.c);
    let zs = [z0];
    for (const h of hs) {
      if (h.c <= z0) continue;
      zs.push(h.c - h.w / 2, h.c + h.w / 2);
    }
    zs.push(z1);
    for (let k = 0; k < zs.length - 1; k += 2) {
      const a = zs[k], b = zs[k + 1];
      if (b - a < 1) continue;
      waterG.quad(
        [riverX - RIVER_WATER_HALF, .02, b],
        [riverX + RIVER_WATER_HALF, .02, b],
        [riverX + RIVER_WATER_HALF, .02, a],
        [riverX - RIVER_WATER_HALF, .02, a],
        [0, 1, 0],
        [0, a / 14, 1, b / 14],
        whiteColor
      );
      stoneG.box(riverX - RIVER_HALF, 0, a, riverX - RIVER_WATER_HALF, .5, b, whiteColor, null);
      stoneG.box(riverX + RIVER_WATER_HALF, 0, a, riverX + RIVER_HALF, .5, b, whiteColor, null);
      for (let z = a + 2; z < b - 1; z += 2.5) {
        decorations.push(['rail', riverX - (RIVER_WATER_HALF + RIVER_HALF) / 2, z]);
        decorations.push(['rail', riverX + (RIVER_WATER_HALF + RIVER_HALF) / 2, z]);
      }
      places.riverSeg = (places.riverSeg || []).concat([[a, b]]);
    }
    // bridges: low parapets
    for (const h of hs) {
      stoneG.box(riverX - RIVER_HALF, .16, h.c - h.w / 2 - .5, riverX + RIVER_HALF, 1.1, h.c - h.w / 2, whiteColor);
      stoneG.box(riverX - RIVER_HALF, .16, h.c + h.w / 2, riverX + RIVER_HALF, 1.1, h.c + h.w / 2 + .5, whiteColor);
    }
  }
  // road markings
  for (const r of roads) {
    const L = r.b - r.a;
    if (r.main) {
      for (let s = r.a + 4; s < r.b - 4; s += 1) {}
      const g = yl;
      const w = .22;
      if (r.v) {
        g.quad(
          [r.c - .35, .03, r.b],
          [r.c - .35 + w, .03, r.b],
          [r.c - .35 + w, .03, r.a],
          [r.c - .35, .03, r.a],
          [0, 1, 0],
          [0, 0, 1, 1],
          whiteColor
        );
        g.quad(
          [r.c + .13, .03, r.b],
          [r.c + .13 + w, .03, r.b],
          [r.c + .13 + w, .03, r.a],
          [r.c + .13, .03, r.a],
          [0, 1, 0],
          [0, 0, 1, 1],
          whiteColor
        );
      } else {
        g.quad(
          [r.a, .03, r.c + .35],
          [r.b, .03, r.c + .35],
          [r.b, .03, r.c + .35 - w],
          [r.a, .03, r.c + .35 - w],
          [0, 1, 0],
          [0, 0, 1, 1],
          whiteColor
        );
        g.quad(
          [r.a, .03, r.c - .13],
          [r.b, .03, r.c - .13],
          [r.b, .03, r.c - .13 - w],
          [r.a, .03, r.c - .13 - w],
          [0, 1, 0],
          [0, 0, 1, 1],
          whiteColor
        );
      }
      for (const off of [-3.7, 3.7]) {
        for (let s = r.a + 3; s < r.b - 3; s += 9) {
          if (r.v) {
            lines.quad(
              [r.c + off - .08, .03, s + 3.5],
              [r.c + off + .08, .03, s + 3.5],
              [r.c + off + .08, .03, s],
              [r.c + off - .08, .03, s],
              [0, 1, 0],
              [0, 0, 1, 1],
              whiteColor
            );
          } else {
            lines.quad(
              [s, .03, r.c + off + .08],
              [s + 3.5, .03, r.c + off + .08],
              [s + 3.5, .03, r.c + off - .08],
              [s, .03, r.c + off - .08],
              [0, 1, 0],
              [0, 0, 1, 1],
              whiteColor
            );
          }
        }
      }
    } else {
      for (let s = r.a + 3; s < r.b - 3; s += 6) {
        if (r.v) {
          lines.quad(
            [r.c - .07, .03, s + 2.5],
            [r.c + .07, .03, s + 2.5],
            [r.c + .07, .03, s],
            [r.c - .07, .03, s],
            [0, 1, 0],
            [0, 0, 1, 1],
            whiteColor
          );
        } else {
          lines.quad(
            [s, .03, r.c + .07],
            [s + 2.5, .03, r.c + .07],
            [s + 2.5, .03, r.c - .07],
            [s, .03, r.c - .07],
            [0, 1, 0],
            [0, 0, 1, 1],
            whiteColor
          );
        }
      }
    }
  }
  // crosswalks at intersections (zebra on each approach)
  for (const n of roadNodes.values()) {
    const rs = n.e.map(e => e.r);
    const vr = rs.find(r => r.v), hr = rs.find(r => !r.v);
    if (!vr || !hr) continue;
    const hw = hr.w / 2, vw = vr.w / 2;
    for (const sgn of [-1, 1]) {
      const zc = n.z + sgn * (hw + 2.2);
      if (zc > vr.a && zc < vr.b) {
        for (let x = -vw + .6; x < vw - .6; x += 1.1) {
          lines.quad(
            [n.x + x, .035, zc + 1.4],
            [n.x + x + .55, .035, zc + 1.4],
            [n.x + x + .55, .035, zc - 1.4],
            [n.x + x, .035, zc - 1.4],
            [0, 1, 0],
            [0, 0, 1, 1],
            whiteColor
          );
        }
      }
      const xc = n.x + sgn * (vw + 2.2);
      if (xc > hr.a && xc < hr.b) {
        for (let z = -hw + .6; z < hw - .6; z += 1.1) {
          lines.quad(
            [xc - 1.4, .035, n.z + z + .55],
            [xc + 1.4, .035, n.z + z + .55],
            [xc + 1.4, .035, n.z + z],
            [xc - 1.4, .035, n.z + z],
            [0, 1, 0],
            [0, 0, 1, 1],
            whiteColor
          );
        }
      }
    }
  }
  const add = (g, m, sh) => {
    const mm = g.mesh(m, sh);
    if (mm) scene.add(mm);
    return mm;
  };
  add(side, materials.pave, false).receiveShadow = true;
  add(grassG, materials.grass, false);
  add(curb, materials.curb, false);
  add(lines, materials.line, false);
  add(yl, materials.yline, false);
  add(stoneG, materials.stone);
  add(waterG, materials.water, false);
  placeBusinesses();
  buildBuildings();
  buildProps();
}

export const places = {};

export function buildPlaza(b, side, grassG) {
  // Çarşı Meydanı: belediye, cami, park, fountain
  const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
  places.plaza = { x: cx, z: cz, b };
  const pg = new GeometryBuilder();
  pg.quad(
    [b.x0 + 6, .2, b.z1 - 6],
    [b.x1 - 6, .2, b.z1 - 6],
    [b.x1 - 6, .2, b.z0 + 6],
    [b.x0 + 6, .2, b.z0 + 6],
    [0, 1, 0],
    [0, 0, (b.x1 - b.x0) / 3, (b.z1 - b.z0) / 3],
    whiteColor
  );
  const pm = pg.mesh(materials.stone, false);
  scene.add(pm);
  /* meydan ~85 m: kuzeyde belediye, ortada havuz, doğuda cami, güneyde iki çimen */ for (const [x0, z0, x1, z1] of [
    [b.x0 + 6, cz + 12, cx - 6, b.z1 - 6],
    [cx + 6, cz + 12, b.x1 - 6, b.z1 - 6],
  ]) {
    grassG.quad(
      [x0, .22, z1],
      [x1, .22, z1],
      [x1, .22, z0],
      [x0, .22, z0],
      [0, 1, 0],
      [0, 0, (x1 - x0) / 4, (z1 - z0) / 4],
      whiteColor
    );
    for (let k = 0; k < 14; k++) {
      trees.push([seededRange(x0 + 3, x1 - 3), seededRange(z0 + 3, z1 - 3), seededRange(.9, 1.4), 'park']);
    }
  }
  // belediye (north side) & cami (east side) registered as special buildings
  specialLots.push({ type: 'belediye', x0: cx - 24, x1: cx + 24, z0: b.z0 + 5, z1: b.z0 + 21 });
  specialLots.push({ type: 'cami', x0: b.x1 - 27, x1: b.x1 - 5, z0: cz - 11, z1: cz + 11 });
  decorations.push(['fountain', cx, cz]);
  for (let a = 0; a < 8; a++) {
    benches.push([
      cx + Math.cos(a / 8 * 6.28) * 11,
      cz + Math.sin(a / 8 * 6.28) * 11,
      a / 8 * 6.28 + Math.PI / 2,
      cx,
      cz,
    ]);
  }
  places.busStop = { x: cx - 60, z: b.z1 + 2 };
}

export function buildPark(b, grassG) {
  const x0 = b.x0 + sidewalkWidth, x1 = b.x1 - sidewalkWidth, z0 = b.z0 + sidewalkWidth, z1 = b.z1 - sidewalkWidth;
  grassG.quad(
    [x0, .2, z1],
    [x1, .2, z1],
    [x1, .2, z0],
    [x0, .2, z0],
    [0, 1, 0],
    [0, 0, (x1 - x0) / 4, (z1 - z0) / 4],
    whiteColor
  );
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  places.park = { x: cx, z: cz };
  decorations.push(['pond', cx, cz - 10]);
  /* gölet biraz kuzeyde, güneyine halı saha sığsın */ for (let k = 0; k < 160; k++) {
    const x = seededRange(x0 + 4, x1 - 4), z = seededRange(z0 + 4, z1 - 4);
    if (Math.hypot(x - cx, z - cz + 10) < 34) continue;
    trees.push([x, z, seededRange(.9, 1.6), 'park']);
  }
  /* oturaklar [x, z, açı, baktığı x, baktığı z]: göletin kuzeyi ve güneyi gölete, bir sıra da halı sahaya bakar */
  for (const x of [-22, -13, -4, 5]) benches.push([cx + x, cz - 31.5, Math.PI, cx + x, cz - 10]);
  for (const x of [-21, -7, 7, 21]) {
    benches.push([cx + x, cz + 11.5, 0, cx + x, cz - 10]);
    benches.push([cx + x, cz + 14.5, Math.PI, cx + x, cz + 32]);
  }
  decorations.push(['play', cx + 18, cz - 36]);
}

export const specialLots = [];

export function lotFront(l) {
  const cx = (l.x0 + l.x1) / 2, cz = (l.z0 + l.z1) / 2;
  switch (l.face) {
    case 'n':
      return { x: cx, z: l.z0, nx: 0, nz: -1, w: l.x1 - l.x0 };
    case 's':
      return { x: cx, z: l.z1, nx: 0, nz: 1, w: l.x1 - l.x0 };
    case 'w':
      return { x: l.x0, z: cz, nx: -1, nz: 0, w: l.z1 - l.z0 };
    default:
      return { x: l.x1, z: cz, nx: 1, nz: 0, w: l.z1 - l.z0 };
  }
}

export function placeBusinesses() {
  // Hikâye dükkânlarının tercih ettiği yerler (ilk şehrin ölçüsünde yazılı, cityScale ile küçültülür).
  const pref = Object.fromEntries(Object.entries({
      sukru: [60, 560],
      cinaralti: [-300, 330],
      kose: [30, -230],
      yasar: [-120, -230],
      kemal: [620, -40],
      demir: [640, 40],
      depo: [760, -700],
      ferhat: [-600, -600],
      saglik: [-60, 40],
      galeri: [600, -300],
      parca: [650, -420],
      sifa: [-310, -330],
      dereecz: [-635, -10],
      dem: [-635, -330],
      cicek: [620, 280],
      mahmarket: [660, 340],
      home: [300, 420],
    }).map(([k, [x, z]]) => [k, [cityX(x), cityZ(z)]]));
  const free = buildingLots.filter(l => lotFront(l).w >= 8);
  const used = new Set();
  const placed = [];
  const choose = (id, type, dist, near) => {
    let best = null, bs = 1e9;
    for (const l of free) {
      if (used.has(l)) continue;
      if (l.d !== dist && !(dist === 'carsi' && l.d === 'carsi')) continue;
      const f = lotFront(l);
      if (type === 'benzin' && !l.corner) continue;
      let s = near ? Math.hypot(f.x - near[0], f.z - near[1]) : seededRange(0, cityScale(400));
      for (const p of placed) {
        const d = Math.hypot(p.x - f.x, p.z - f.z);
        if (d < 14) s += 1000;
        if (p.type === type && d < cityScale(160)) s += 500;
      }
      if (type === 'bakkal' && l.corner) s -= 60;
      if (s < bs) {
        bs = s;
        best = l;
      }
    }
    return best;
  };
  for (const [id, name, type, dist] of businessList) {
    const l = choose(id, type, dist, pref[id]);
    if (!l) continue;
    used.add(l);
    const f = lotFront(l);
    const S = {
      id,
      name,
      type,
      lab: businessTypes[type].lab,
      col: businessTypes[type].col,
      int: businessTypes[type].int,
      lot: l,
      x: f.x + f.nx * 1.6,
      z: f.z + f.nz * 1.6,
      fx: f.x,
      fz: f.z,
      nx: f.nx,
      nz: f.nz,
      d: dist,
    };
    l.shop = S;
    shops.push(S);
    placed.push({ x: f.x, z: f.z, type });
  }
  // player's home (Lale Apartmanı) in Kuyulu
  {
    let best = null, bs = 1e9;
    for (const l of free) {
      if (used.has(l) || l.d !== 'kuyulu') continue;
      const f = lotFront(l);
      const s = Math.hypot(f.x - pref.home[0], f.z - pref.home[1]);
      if (s < bs) {
        bs = s;
        best = l;
      }
    }
    used.add(best);
    const f = lotFront(best);
    best.home = true;
    places.home = {
      lot: best,
      x: f.x + f.nx * 1.6,
      z: f.z + f.nz * 1.6,
      fx: f.x,
      fz: f.z,
      nx: f.nx,
      nz: f.nz,
      name: 'Lale Apartmanı No:7',
    };
  }
  // gas stations: 2 corner lots on main roads
  const gs = [['Yol Akaryakıt', [cityX(-200), cityZ(200)]], ['Kent Petrol', [cityX(300), cityZ(-160)]]];
  for (const [n, near] of gs) {
    let bb = null, bs = 1e9;
    for (const b of cityBlocks) {
      const di = districtInfo[b.d];
      if (!di.sp || di.kind === 'tower' || b.x1 - b.x0 < 40 || b.z1 - b.z0 < 34) continue;
      // Benzinlik bir dükkânın ya da evin üstüne gelmesin (gelirse o dükkân haritadan silinirdi; ör. Cengo'nun gittiği Emekliler Kahvesi)
      const gx0 = b.x0 + sidewalkWidth, gz0 = b.z0 + sidewalkWidth;
      if (
        buildingLots.some(l => (l.shop || l.home) && l.x0 < gx0 + 24 && l.x1 > gx0 && l.z0 < gz0 + 18 && l.z1 > gz0)
      ) continue;
      const s = Math.hypot(b.x0 - near[0], b.z0 - near[1]);
      if (s < bs) {
        bs = s;
        bb = b;
      }
    }
    if (!bb) continue;
    const g = {
      x0: bb.x0 + sidewalkWidth,
      z0: bb.z0 + sidewalkWidth,
      x1: bb.x0 + sidewalkWidth + 24,
      z1: bb.z0 + sidewalkWidth + 18,
    };
    for (let i = buildingLots.length - 1; i >= 0; i--) {
      const l = buildingLots[i];
      if (l.x0 < g.x1 && l.x1 > g.x0 && l.z0 < g.z1 && l.z1 > g.z0) {
        if (l.shop) {
          const k = shops.indexOf(l.shop);
          if (k >= 0) shops.splice(k, 1);
        }
        buildingLots.splice(i, 1);
      }
    }
    const best = Object.assign(g, { face: 'n', corner: true, gas: true, d: bb.d, block: bb });
    buildingLots.push(best);
    used.add(best);
    const f = lotFront(best);
    const S = {
      id: 'gas' + shops.length,
      name: n,
      type: 'benzin',
      lab: 'Benzinlik',
      col: '#e67e22',
      int: 'market',
      lot: best,
      x: f.x + f.nx * 1.6,
      z: f.z + f.nz * 1.6,
      fx: f.x,
      fz: f.z,
      nx: f.nx,
      nz: f.nz,
      d: best.d,
    };
    best.shop = S;
    shops.push(S);
  }
  // bus stop for intro: Dereboyu south main road
  places.busStopDere = { x: riverX + 40, z: districtEdgesZ[5] - mainRoadWidth / 2 - 1.5 };
}

export function buildBuildings() {
  // Ev modelleri yüklendiyse bahçeli evlerin kutu duvar/çatısı çizilmez ("throwaway"e yazılıp atılır), yerine model konur.
  // Rastgele sayı sırası bozulmasın diye geri kalan kod aynen çalışır; böylece şehrin geri kalanı değişmez.
  const throwaway = new GeometryBuilder(), useHouseModels = houseModelsReady(), houseSpots = [];
  const G = {
    apt: new GeometryBuilder(),
    old: new GeometryBuilder(),
    tower: new GeometryBuilder(),
    ware: new GeometryBuilder(),
    house: new GeometryBuilder(),
  };
  const roofG = new GeometryBuilder(),
    dark = new GeometryBuilder(),
    glass = new GeometryBuilder(),
    white = new GeometryBuilder(),
    awn = new GeometryBuilder(),
    metal = new GeometryBuilder();
  const FH = 3.1;
  // Apartman ayrıntıları için ek parçalar: cephe çeşitleri, taş kaplama, korkuluk, kapı lambası
  const aptG = apartmentFacadeVariants.map(() => new GeometryBuilder()),
    stoneG = new GeometryBuilder(),
    railG = new GeometryBuilder(),
    lampG = new GeometryBuilder(),
    paneG = new GeometryBuilder(),
    flagG = new GeometryBuilder();
  const D = { white, glass, pane: paneG, flag: flagG, stone: stoneG, rail: railG, lamp: lampG };
  let prevVariant = -2;
  for (const l of buildingLots) {
    if (l.gas) {
      buildGas(l, white, metal);
      continue;
    }
    const di = districtInfo[l.d];
    let kind = di.kind;
    let fl = seededInt(di.fl[0], di.fl[1]);
    if (l.house) kind = 'house';
    if (l.shop && l.shop.type === 'depo') {
      kind = 'ware';
      fl = 2;
    }
    if (l.shop && l.shop.type === 'ofis') {
      kind = 'tower';
      fl = 24;
    }
    if (l.d === 'carsi' && seededRandom() < .25) fl += 1;
    if (kind === 'apt' && l.corner && seededRandom() < .4) fl += 1;
    const h = kind === 'ware' ? seededRange(6, 9) : fl * FH + (kind === 'house' ? .5 : 0);
    const inset = kind === 'apt' || kind === 'old' ? 0 : 0;
    const x0 = l.x0 + inset, x1 = l.x1 - inset, z0 = l.z0 + inset, z1 = l.z1 - inset;
    let col = linearColor(seededPick(colorPalettes[kind]));
    col.offsetHSL(0, 0, seededRange(-.03, .03));
    // Apartman/eski binaya kendi zarı: cephe çeşidi (yan yanaki iki bina aynı olmasın) ve renk farkı. Şehrin ortak zarına dokunmaz.
    const rng = (kind === 'apt' || kind === 'old') ? buildingRng(x0, z0) : null;
    let variant = -1;
    if (kind === 'apt') {
      const n = apartmentFacadeVariants.length + 1;
      variant = Math.floor(rng() * n) - 1;
      if (variant === prevVariant) variant = (variant + 2) % n - 1;
      prevVariant = variant;
      const pal = variant >= 0 && apartmentFacadeVariants[variant].palette;
      if (pal) col = linearColor(rng.pick(pal));
      col.offsetHSL(rng.range(-.015, .015), rng.range(-.06, .04), rng.range(-.03, .03));
    }
    const asModel = useHouseModels && kind === 'house' && !l.shop;
    const g = asModel ? throwaway : variant >= 0 ? aptG[variant] : G[kind];
    const um = kind === 'tower' ? [3.2, 3.4, 0] : kind === 'ware' ? [4, h, 0] : [3.4, FH, 0];
    g.box(x0, 0.16, z0, x1, h, z1, col, [um[0] * 4, um[1] * 4, 0.16], false);
    const B = { x0, x1, z0, z1, h, kind, lot: l };
    buildings.push(B);
    addCollider(B);
    if (rng) {
      addFloorBands(D, x0, x1, z0, z1, fl, col, rng);
      if (kind === 'apt') addAirConditioners(D, lotFront(l), x0, x1, z0, z1, fl, rng);
    }
    if (asModel) houseSpots.push({ x0, x1, z0, z1, front: lotFront(l), box: B });
    // roof
    if (kind === 'house') {
      const rh = seededRange(2, 3), rc = linearColor(seededPick(['#a4513a', '#8e4a35', '#b0603f', '#7d4b3a']));
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      for (const [a, b] of [
        [[x0 - .4, h, z1 + .4], [x1 + .4, h, z1 + .4]],
        [[x1 + .4, h, z1 + .4], [x1 + .4, h, z0 - .4]],
        [[x1 + .4, h, z0 - .4], [x0 - .4, h, z0 - .4]],
        [[x0 - .4, h, z0 - .4], [x0 - .4, h, z1 + .4]],
      ]) {
        (asModel ? throwaway : roofG).quad(a, b, [cx, h + rh, cz], [cx, h + rh, cz], [0, 1, 0], [0, 0, 1, 1], rc);
      }
      // garden fence & trees
      if (l.lot) {
        const L = l.lot;
        for (let k = 0; k < 2; k++) {
          trees.push([seededRange(L.x0 + 2, L.x1 - 2), seededRange(L.z0 + 2, L.z1 - 2), seededRange(.7, 1.1), 'yard']);
        }
        decorations.push(['fence', L]);
      }
    } else {
      const rc = linearColor(
        kind === 'tower'
          ? '#c9cdd0'
          : kind === 'ware'
            ? '#7f878c'
          : seededPick(['#9b9a95', '#8f8a80', '#a8a39a', '#7e7a73'])
      );
      roofG.box(x0, h, z0, x1, h + .12, z1, rc, null);
      roofG.box(x0, h, z0, x1, h + .9, z0 + .3, rc);
      roofG.box(x0, h, z1 - .3, x1, h + .9, z1, rc);
      roofG.box(x0, h, z0, x0 + .3, h + .9, z1, rc);
      roofG.box(x1 - .3, h, z0, x1, h + .9, z1, rc);
      if (kind === 'apt' || kind === 'old') {
        if (seededRandom() < .7) {
          decorations.push(['tank', seededRange(x0 + 1.5, x1 - 1.5), h, seededRange(z0 + 1.5, z1 - 1.5)]);
        }
        if (seededRandom() < .6) {
          decorations.push(['dish', seededRange(x0 + 1, x1 - 1), h, seededRange(z0 + 1, z1 - 1)]);
        }
        if (seededRandom() < .3 && kind === 'apt') {
          const rc2 = linearColor(seededPick(['#a4513a', '#8e4a35', '#b0603f']));
          const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
          for (const [a, b] of [
            [[x0, h, z1], [x1, h, z1]],
            [[x1, h, z1], [x1, h, z0]],
            [[x1, h, z0], [x0, h, z0]],
            [[x0, h, z0], [x0, h, z1]],
          ]) roofG.quad(a, b, [cx, h + 2.2, cz], [cx, h + 2.2, cz], [0, 1, 0], [0, 0, 1, 1], rc2);
        }
      }
    }
    // balconies / cumba
    if (kind === 'apt') {
      const f = lotFront(l);
      const bc = linearColor(seededPick(['#efe9df', '#d9d3c8', '#c9c2b5']));
      const mainType = pickBalconyType(rng),
        railCol = linearColor(rng.pick(['#2a2a2a', '#e8e8e8', '#5a4636', '#3b4a5a']));
      for (let k = 1; k < fl; k++) {
        const y = k * FH + .16;
        const nb = Math.floor(f.w / 4.5);
        for (let q = 0; q < nb; q++) {
          if (seededRandom() < .45) continue;
          const t = (q + .5) / nb;
          const s = f.nz ? x0 + (x1 - x0) * t : z0 + (z1 - z0) * t;
          const type = rng() < .2 ? 'camli' : mainType;
          addBalcony(D, f, x0, x1, z0, z1, s, y, type, bc, col, railCol, rng);
        }
      }
    }
    if (kind === 'old' && fl >= 2) {
      const f = lotFront(l);
      const wc = linearColor(seededPick(['#8a5a3a', '#a06a45', '#7a4e33']));
      if (f.nz) {
        const z = f.nz < 0 ? z0 : z1;
        const xm = (x0 + x1) / 2;
        G.old.box(
          xm - 2.5,
          FH + .16,
          Math.min(z, z + f.nz * 1.1),
          xm + 2.5,
          fl * FH,
          Math.max(z, z + f.nz * 1.1),
          wc,
          [3.4 * 4, FH * 4, .16],
          false
        );
      } else {
        const x = f.nx < 0 ? x0 : x1;
        const zm = (z0 + z1) / 2;
        G.old.box(
          Math.min(x, x + f.nx * 1.1),
          FH + .16,
          zm - 2.5,
          Math.max(x, x + f.nx * 1.1),
          fl * FH,
          zm + 2.5,
          wc,
          [3.4 * 4, FH * 4, .16],
          false
        );
      }
    }
    // ground floor: shopfront or entrance
    const f = lotFront(l);
    if (kind === 'tower' && !l.shop) {
      continue;
    }
    if (l.shop || ((l.d === 'carsi' || l.d === 'dere') && seededRandom() < .35 && kind !== 'ware')) {
      const S = l.shop;
      const w = Math.min(f.w - 1, S ? 9 : 7);
      if (S && !['depo', 'ofis', 'benzin'].includes(S.type)) shopFronts.push({ s: S, f, x0, x1, z0, z1, w });
      const col2 = linearColor(S ? S.col : seededPick(['#7a3b2e', '#2e4a7a', '#4a6a3a', '#6a4a6a', '#555']));
      if (f.nz) {
        const z = f.nz < 0 ? z0 : z1, x = f.x;
        glass.box(x - w / 2, .16, Math.min(z, z + f.nz * .08), x + w / 2, 2.8, Math.max(z, z + f.nz * .08), whiteColor);
        awn.box(
          x - w / 2 - .2,
          3.0,
          Math.min(z, z + f.nz * 1.4),
          x + w / 2 + .2,
          3.15,
          Math.max(z, z + f.nz * 1.4),
          col2
        );
        addCollider({
          x0: x - w / 2 - .2,
          x1: x + w / 2 + .2,
          z0: Math.min(z, z + f.nz * 1.4),
          z1: Math.max(z, z + f.nz * 1.4),
          y0: 2.9,
          h: 3.25,
          kind: 'awn',
          cam: true,
        });
      } else {
        const x = f.nx < 0 ? x0 : x1, z = f.z;
        glass.box(Math.min(x, x + f.nx * .08), .16, z - w / 2, Math.max(x, x + f.nx * .08), 2.8, z + w / 2, whiteColor);
        awn.box(
          Math.min(x, x + f.nx * 1.4),
          3.0,
          z - w / 2 - .2,
          Math.max(x, x + f.nx * 1.4),
          3.15,
          z + w / 2 + .2,
          col2
        );
        addCollider({
          x0: Math.min(x, x + f.nx * 1.4),
          x1: Math.max(x, x + f.nx * 1.4),
          z0: z - w / 2 - .2,
          z1: z + w / 2 + .2,
          y0: 2.9,
          h: 3.25,
          kind: 'awn',
          cam: true,
        });
      }
      if (S) {
        signs.push(S);
      } else if (seededRandom() < .6) {
        signs.push({
          name: seededPick([
            'Tekel', 'Kırtasiye', 'Terzi', 'Manav', 'Kuruyemiş', 'Çay Ocağı', 'Ayakkabı', 'Telefon', 'Emlak',
            'Kuaför', 'Kasap', 'Nalbur', 'Züccaciye', 'Elektrik',
          ]),
          col: '#' + col2.clone().convertLinearToSRGB().getHexString(),
          fx: f.x,
          fz: f.z,
          nx: f.nx,
          nz: f.nz,
          generic: true,
        });
      }
    } else if (kind !== 'ware' && kind !== 'house' && rng) {
      addEntrance(D, f, x0, x1, z0, z1, rng);
    } else if (kind !== 'ware' && kind !== 'house') {
      const w = 1.6;
      if (f.nz) {
        const z = f.nz < 0 ? z0 : z1;
        dark.box(
          f.x - w / 2,
          .16,
          Math.min(z, z + f.nz * .06),
          f.x + w / 2,
          2.5,
          Math.max(z, z + f.nz * .06),
          whiteColor
        );
        white.box(
          f.x - 1.4,
          2.6,
          Math.min(z, z + f.nz * 1.1),
          f.x + 1.4,
          2.75,
          Math.max(z, z + f.nz * 1.1),
          whiteColor
        );
      } else {
        const x = f.nx < 0 ? x0 : x1;
        dark.box(
          Math.min(x, x + f.nx * .06),
          .16,
          f.z - w / 2,
          Math.max(x, x + f.nx * .06),
          2.5,
          f.z + w / 2,
          whiteColor
        );
        white.box(
          Math.min(x, x + f.nx * 1.1),
          2.6,
          f.z - 1.4,
          Math.max(x, x + f.nx * 1.1),
          2.75,
          f.z + 1.4,
          whiteColor
        );
      }
    } else if (kind === 'ware') {
      const w = Math.min(6, f.w - 2);
      if (f.nz) {
        const z = f.nz < 0 ? z0 : z1;
        metal.box(
          f.x - w / 2,
          .16,
          Math.min(z, z + f.nz * .08),
          f.x + w / 2,
          4.5,
          Math.max(z, z + f.nz * .08),
          whiteColor
        );
      } else {
        const x = f.nx < 0 ? x0 : x1;
        metal.box(
          Math.min(x, x + f.nx * .08),
          .16,
          f.z - w / 2,
          Math.max(x, x + f.nx * .08),
          4.5,
          f.z + w / 2,
          whiteColor
        );
      }
      if (l.shop) signs.push(l.shop);
    }
  }
  placeHouseModels(houseSpots);
  buildShopFrontProps(scene, shopFronts);
  for (const S of specialLots) buildSpecial(S, white, roofG, dark, glass);
  for (const k in G) {
    const m = G[k].mesh(facadeTextures[k]);
    if (m) addSplitByArea(scene, m);
  }
  aptG.forEach((g, i) => {
    const m = g.mesh(apartmentFacadeVariants[i].material);
    if (m) addSplitByArea(scene, m);
  });
  {
    const m = stoneG.mesh(new THREE.MeshStandardMaterial({ map: textures.stone, vertexColors: true, roughness: .85 }));
    if (m) addSplitByArea(scene, m);
  }
  {
    const m = railG.mesh(railMaterial, false);
    if (m) addSplitByArea(scene, m);
  }
  {
    const m = lampG.mesh(materials.lamp, false);
    if (m) addSplitByArea(scene, m);
  }
  {
    const m = paneG.mesh(paneMaterial);
    if (m) addSplitByArea(scene, m);
  }
  {
    const m = flagG.mesh(flagMaterial, false);
    if (m) addSplitByArea(scene, m);
  }
  const m2 = [
    [roofG, materials.roof],
    [dark, materials.dark],
    [glass, materials.glass],
    [white, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 })],
    [awn, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 })],
    [metal, materials.metal],
  ];
  for (const [g, mm] of m2) {
    const m = g.mesh(mm);
    if (m) addSplitByArea(scene, m);
  }
  buildSigns();
}

export const signs = [];

export function buildGas(l, white, metal) {
  const f = lotFront(l);
  const x0 = l.x0, x1 = l.x1, z0 = l.z0, z1 = l.z1;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  white.box(cx - 9, 5.2, cz - 6, cx + 9, 5.8, cz + 6, linearColor('#f4f4f4'));
  metal.box(cx - 9, 4.9, cz - 6.05, cx + 9, 5.2, cz + 6.05, whiteColor);
  for (const [ox, oz] of [[-7, -4], [7, -4], [-7, 4], [7, 4]]) {
    white.box(cx + ox - .3, .16, cz + oz - .3, cx + ox + .3, 5.2, cz + oz + .3, linearColor('#dddddd'));
  }
  for (const ox of [-3, 3]) {
    white.box(cx + ox - .5, .16, cz - 1.5, cx + ox + .5, 1.8, cz + 1.5, linearColor('#e67e22'));
  }
  const bx0 = f.nz ? cx - 8 : (f.nx < 0 ? x1 - 8 : x0),
    bx1 = f.nz ? cx + 8 : (f.nx < 0 ? x1 : x0 + 8),
    bz0 = f.nz ? (f.nz < 0 ? z1 - 7 : z0) : cz - 6,
    bz1 = f.nz ? (f.nz < 0 ? z1 : z0 + 7) : cz + 6;
  const kiosk = { x0: bx0, x1: bx1, z0: bz0, z1: bz1, h: 4, kind: 'kiosk' };
  white.box(bx0, .16, bz0, bx1, 4, bz1, linearColor('#efe9df'));
  buildings.push(kiosk);
  addCollider(kiosk);
  l.shop && signs.push(l.shop);
}

export function buildSpecial(S, white, roofG, dark, glass) {
  if (S.type === 'belediye') {
    const c = linearColor('#e9e2d2');
    white.box(S.x0, .2, S.z0, S.x1, 14, S.z1, c);
    roofG.box(S.x0 - .5, 14, S.z0 - .5, S.x1 + .5, 15, S.z1 + .5, linearColor('#8d8a83'));
    for (let x = S.x0 + 3; x < S.x1 - 2; x += 5) {
      white.box(x - .6, .2, S.z1, x + .6, 13, S.z1 + 1.2, linearColor('#f4efe4'));
    }
    dark.box((S.x0 + S.x1) / 2 - 2, .2, S.z1 - .05, (S.x0 + S.x1) / 2 + 2, 4, S.z1 + .05, whiteColor);
    const B = { x0: S.x0, x1: S.x1, z0: S.z0, z1: S.z1 + 1.2, h: 15, kind: 'special' };
    buildings.push(B);
    addCollider(B);
    places.belediye = { x: (S.x0 + S.x1) / 2, z: S.z1 + 3.5, nx: 0, nz: 1, fx: (S.x0 + S.x1) / 2, fz: S.z1 };
    signs.push({
      name: 'KAĞITHANE BELEDİYESİ',
      col: '#24435f',
      fx: places.belediye.fx,
      fz: S.z1 + 1.3,
      nx: 0,
      nz: 1,
      big: true,
    });
  }
  if (S.type === 'cami') {
    const c = linearColor('#ece7dc');
    const cx = (S.x0 + S.x1) / 2, cz = (S.z0 + S.z1) / 2;
    white.box(S.x0, .2, S.z0, S.x1, 11, S.z1, c);
    decorations.push(['dome', cx, 11, cz, 8]);
    decorations.push(['minaret', S.x0 + 2, S.z0 + 2, 28]);
    decorations.push(['minaret', S.x0 + 2, S.z1 - 2, 28]);
    const B = { x0: S.x0, x1: S.x1, z0: S.z0, z1: S.z1, h: 11, kind: 'special' };
    buildings.push(B);
    addCollider(B);
  }
}

export function signTexture(text, col, big) {
  const fs = big ? 60 : 52;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = `800 ${fs}px Barlow,system-ui,sans-serif`;
  const w = Math.min(1024, Math.max(320, ctx.measureText(text).width + fs));
  c.width = w;
  c.height = fs * 1.6;
  const g = ctx.createLinearGradient(0, 0, 0, c.height);
  const base = new THREE.Color(col);
  g.addColorStop(0, '#' + base.clone().offsetHSL(0, 0, .08).getHexString());
  g.addColorStop(1, '#' + base.clone().offsetHSL(0, 0, -.06).getHexString());
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, c.height);
  ctx.strokeStyle = 'rgba(255,255,255,.65)';
  ctx.lineWidth = 4;
  ctx.strokeRect(5, 5, w - 10, c.height - 10);
  let f = fs;
  ctx.font = `800 ${f}px Barlow,system-ui,sans-serif`;
  while (ctx.measureText(text).width > w - fs * .6 && f > 16) {
    f -= 2;
    ctx.font = `800 ${f}px Barlow,system-ui,sans-serif`;
  }
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,.4)';
  ctx.shadowBlur = 4;
  ctx.fillText(text, w / 2, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return [t, w / c.height];
}

export const signMaterials = [];

export function buildSigns() {
  const geo = new THREE.PlaneGeometry(1, 1);
  for (const S of signs) {
    const [t, asp] = signTexture(S.name, S.col, S.big);
    const m = new THREE.MeshStandardMaterial({
      map: t,
      emissive: 0xffffff,
      emissiveMap: t,
      emissiveIntensity: .05,
      roughness: .6,
    });
    signMaterials.push(m);
    const h = S.big ? 1.6 : 0.95;
    const w = Math.min(S.big ? 18 : 8.5, h * asp);
    const me = new THREE.Mesh(geo, m);
    me.scale.set(w, h, 1);
    const y = S.big ? 11 : 3.85;
    me.position.set(S.fx + S.nx * 1.48, y, S.fz + S.nz * 1.48);
    me.rotation.y = Math.atan2(S.nx, S.nz);
    scene.add(me);
  }
}

// Ağaçların bölge bölge çizimleri (halı saha kurulurken bazı ağaçları gizlemek için dışarıya açık)
export function buildProps() {
  // ağaçlar, lambalar, banklar ve sokak eşyaları: world/streetProps.js
  buildTrees(scene, trees, materials, seededRandom, seededRange, seededPick, addCollider);
  buildLamps(scene, lamps, materials);
  buildBenches(scene, benches);
  buildStreetFurniture(scene, streetEdges, trees.map(t => [t[0], t[1]]).concat(lamps.map(l => [l[0], l[1]])));
  const o = new THREE.Object3D();
  // decor
  const g = new GeometryBuilder(), gm = new GeometryBuilder(), gw = new GeometryBuilder();
  const tanks = [], dishes = [], rails = [];
  for (const d of decorations) {
    if (d[0] === 'tank') {
      tanks.push(d);
    } else if (d[0] === 'dish') {
      dishes.push(d);
    } else if (d[0] === 'rail') {
      rails.push(d);
    } else if (d[0] === 'fountain') {
      const [_, x, z] = d;
      g.box(x - 5, .2, z - 5, x + 5, .9, z + 5, linearColor('#d8d0c0'));
      gw.quad(
        [x - 4.4, .85, z + 4.4],
        [x + 4.4, .85, z + 4.4],
        [x + 4.4, .85, z - 4.4],
        [x - 4.4, .85, z - 4.4],
        [0, 1, 0],
        [0, 0, 1, 1],
        whiteColor
      );
      g.box(x - .6, .9, z - .6, x + .6, 3, z + .6, linearColor('#e6dfd0'));
      addCollider({ x0: x - 5, x1: x + 5, z0: z - 5, z1: z + 5, h: 1, kind: 'f' });
    } else if (d[0] === 'pond') {
      const [_, x, z] = d;
      gw.quad(
        [x - 26, .24, z + 18],
        [x + 26, .24, z + 18],
        [x + 26, .24, z - 18],
        [x - 26, .24, z - 18],
        [0, 1, 0],
        [0, 0, 3, 2],
        whiteColor
      );
      g.box(x - 27, .2, z - 19, x + 27, .45, z - 18, linearColor('#a89e8c'));
      g.box(x - 27, .2, z + 18, x + 27, .45, z + 19, linearColor('#a89e8c'));
      g.box(x - 27, .2, z - 18, x - 26, .45, z + 18, linearColor('#a89e8c'));
      g.box(x + 26, .2, z - 18, x + 27, .45, z + 18, linearColor('#a89e8c'));
      addCollider({ x0: x - 26, x1: x + 26, z0: z - 18, z1: z + 18, h: .5, kind: 'water' });
    } else if (d[0] === 'play') {
      const [_, x, z] = d;
      g.box(x - .1, .2, z - 3, x + .1, 3, z - 2.8, linearColor('#c0392b'));
      g.box(x - .1, .2, z + 2.8, x + .1, 3, z + 3, linearColor('#c0392b'));
      g.box(x - .1, 3, z - 3, x + .1, 3.15, z + 3, linearColor('#c0392b'));
      g.box(x + 4, .2, z - 1, x + 7, 1.8, z + 1, linearColor('#2c6fbb'));
    } else if (d[0] === 'fence') {
      const L = d[1];
      const fc = linearColor('#d9d3c6');
      gm.box(L.x0 + .3, .16, L.z0 + .3, L.x1 - .3, 1.1, L.z0 + .4, fc);
      gm.box(L.x0 + .3, .16, L.z1 - .4, L.x1 - .3, 1.1, L.z1 - .3, fc);
      gm.box(L.x0 + .3, .16, L.z0 + .3, L.x0 + .4, 1.1, L.z1 - .3, fc);
      gm.box(L.x1 - .4, .16, L.z0 + .3, L.x1 - .3, 1.1, L.z1 - .3, fc);
    } else if (d[0] === 'dome') {
      const [_, x, y, z, r] = d;
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0x7c8a92, roughness: .4, metalness: .4 })
      );
      m.position.set(x, y, z);
      m.castShadow = true;
      scene.add(m);
    } else if (d[0] === 'minaret') {
      const [_, x, z, h] = d;
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(.9, 1.1, h, 12),
        new THREE.MeshStandardMaterial({ color: 0xf0ebe0, roughness: .7 })
      );
      m.position.set(x, h / 2, z);
      m.castShadow = true;
      scene.add(m);
      const c = new THREE.Mesh(
        new THREE.ConeGeometry(1.1, 4, 12),
        new THREE.MeshStandardMaterial({ color: 0x7c8a92, metalness: .4, roughness: .4 })
      );
      c.position.set(x, h + 2, z);
      scene.add(c);
      const b = new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 1.6, .4, 12),
        new THREE.MeshStandardMaterial({ color: 0xf0ebe0 })
      );
      b.position.set(x, h * .75, z);
      scene.add(b);
    }
  }
  const mm = g.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }));
  if (mm) scene.add(mm);
  const fm = gm.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }));
  if (fm) scene.add(fm);
  const wm = gw.mesh(materials.water, false);
  if (wm) scene.add(wm);
  const tk = new ChunkedInstances(
    new THREE.CylinderGeometry(.6, .6, 1.6, 10),
    new THREE.MeshStandardMaterial({ color: 0xe0ddd4, roughness: .6 }),
    tanks.length
  );
  tanks.forEach((d, i) => {
    o.position.set(d[1], d[2] + .9, d[3]);
    o.rotation.set(Math.PI / 2, 0, seededRandom() * 3);
    o.scale.set(1, 1, 1);
    o.updateMatrix();
    tk.setMatrixAt(i, o.matrix);
  });
  tk.addTo(scene);
  const ds = new ChunkedInstances(
    new THREE.CylinderGeometry(.45, .08, .2, 10),
    new THREE.MeshStandardMaterial({ color: 0xf2f2f2 }),
    dishes.length
  );
  dishes.forEach((d, i) => {
    o.position.set(d[1], d[2] + .6, d[3]);
    o.rotation.set(.9, seededRandom() * 6, 0);
    o.updateMatrix();
    ds.setMatrixAt(i, o.matrix);
  });
  ds.addTo(scene);
  const rl = new ChunkedInstances(new THREE.BoxGeometry(.08, 1, .08), materials.metal, rails.length);
  rails.forEach((d, i) => {
    o.position.set(d[1], .9, d[2]);
    o.rotation.set(0, 0, 0);
    o.updateMatrix();
    rl.setMatrixAt(i, o.matrix);
  });
  rl.addTo(scene);
  // river collision
  for (const [a, b] of places.riverSeg || []) {
    addCollider({ x0: riverX - RIVER_HALF, x1: riverX + RIVER_HALF, z0: a, z1: b, h: .5, kind: 'water' });
  }
}
