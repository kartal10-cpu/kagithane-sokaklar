// Köşedeki küçük harita ve büyük harita ekranı.
import { byId } from '../core/utils.js';
import {
  cityBlocks,
  districtInfo,
  districtEdgesX,
  districtEdgesZ,
  roads,
  riverX,
  CITY_HALF,
  CITY_SCALE,
  cityBounds,
  RIVER_WATER_HALF,
} from '../world/layout.js';
// Harita resmi şehrin kenarından 50 m taşar; ölçek şehirle birlikte büyür ki haritada aynı ayrıntı görünsün.
const MAP_HALF = CITY_HALF + 50;
import neighborhoodData from '../../data/map/neighborhoods.json';
import { buildings, places, shops } from '../world/cityBuild.js';
import { player } from '../core/state.js';
import { stepTarget } from '../story/story.js';
import { currentJob } from '../systems/jobs.js';
import {
  waypoint,
  drawBusesMini,
  drawOwnedBig,
  drawOwnedMini,
  drawRouteBig,
  drawRouteMini,
  drawStaticMapIcons,
} from '../game.js';

// ---------------- minimap ----------------
export let miniMapCanvas = null;
export const mapScale = 0.25 / CITY_SCALE;

export function buildMiniMap() {
  const s = mapScale;
  const W = Math.ceil((MAP_HALF * 2) * s);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = W;
  const x = c.getContext('2d');
  x.fillStyle = '#4d5a3a';
  x.fillRect(0, 0, W, W);
  x.save();
  x.scale(s, s);
  x.translate(MAP_HALF, MAP_HALF);
  x.fillStyle = '#3a3a3c';
  x.fillRect(
    cityBounds.x0 - 20,
    cityBounds.z0 - 20,
    cityBounds.x1 - cityBounds.x0 + 40,
    cityBounds.z1 - cityBounds.z0 + 40
  );
  for (const b of cityBlocks) {
    x.fillStyle = districtInfo[b.d].kind === 'park' ? '#5f7d3e' : '#9b958a';
    x.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0);
  }
  x.fillStyle = '#5f7d3e';
  for (const b of cityBlocks) {
    if (districtInfo[b.d].kind === 'plaza') {
      x.fillStyle = '#b9ad95';
      x.fillRect(b.x0 + 6, b.z0 + 6, b.x1 - b.x0 - 12, b.z1 - b.z0 - 12);
    }
  }
  x.fillStyle = '#d1c9b8';
  for (const B of buildings) x.fillRect(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
  x.fillStyle = '#3f7fa0';
  x.fillRect(riverX - RIVER_WATER_HALF, districtEdgesZ[2], RIVER_WATER_HALF * 2, cityBounds.z1 - districtEdgesZ[2]);
  for (const r of roads) {
    x.fillStyle = r.main ? '#efe3c2' : '#cfcabe';
    if (r.v) {
      x.fillRect(r.c - r.w / 2, r.a, r.w, r.b - r.a);
    } else {
      x.fillRect(r.a, r.c - r.w / 2, r.b - r.a, r.w);
    }
  }
  for (const S_ of shops) {
    x.fillStyle = S_.col;
    x.beginPath();
    x.arc(S_.fx, S_.fz, 5, 0, 7);
    x.fill();
  }
  x.fillStyle = '#63b3ff';
  x.beginPath();
  x.arc(places.home.fx, places.home.fz, 7, 0, 7);
  x.fill();
  drawStaticMapIcons(x);
  x.restore();
  miniMapCanvas = c;
}

export const miniMapCtx = byId('mini').getContext('2d'), bigMapCtx = byId('bigc').getContext('2d');

export function drawMiniMap() {
  const W = 380;
  const z = 1.9;
  miniMapCtx.save();
  miniMapCtx.fillStyle = '#4d5a3a';
  miniMapCtx.fillRect(0, 0, W, W);
  /* Küçük harita sabit: kuzey hep yukarıda, sadece oyuncunun oku döner (simgeler ve yazılar dönmesin). */ miniMapCtx.translate(
    W / 2,
    W / 2
  );
  miniMapCtx.scale(z, z);
  miniMapCtx.drawImage(miniMapCanvas, -(player.x + MAP_HALF) * mapScale, -(player.z + MAP_HALF) * mapScale);
  miniMapCtx.restore();
  miniMapCtx.save();
  miniMapCtx.translate(W / 2, W / 2);
  miniMapCtx.rotate(Math.PI - (player.car ? player.car.h : player.h));
  miniMapCtx.fillStyle = '#fff';
  miniMapCtx.strokeStyle = '#000';
  miniMapCtx.lineWidth = 2;
  miniMapCtx.beginPath();
  miniMapCtx.moveTo(0, -13);
  miniMapCtx.lineTo(9, 10);
  miniMapCtx.lineTo(0, 5);
  miniMapCtx.lineTo(-9, 10);
  miniMapCtx.closePath();
  miniMapCtx.fill();
  miniMapCtx.stroke();
  miniMapCtx.restore();
  const mk = (t, col) => {
    if (!t) return;
    const dx = (t.x - player.x) * mapScale * z, dz = (t.z - player.z) * mapScale * z;
    const a = 0, c = Math.cos(a), s = Math.sin(a);
    let rx = c * dx - s * dz, rz = s * dx + c * dz;
    const l = Math.hypot(rx, rz);
    if (l > W / 2 - 16) {
      rx *= (W / 2 - 16) / l;
      rz *= (W / 2 - 16) / l;
    }
    miniMapCtx.fillStyle = col;
    miniMapCtx.strokeStyle = '#000';
    miniMapCtx.lineWidth = 2;
    miniMapCtx.beginPath();
    miniMapCtx.arc(W / 2 + rx, W / 2 + rz, 10, 0, 7);
    miniMapCtx.fill();
    miniMapCtx.stroke();
  };
  drawRouteMini(miniMapCtx, W, z);
  drawBusesMini(miniMapCtx, W, z);
  drawOwnedMini(miniMapCtx, W, z);
  mk(stepTarget(), '#f2b134');
  if (waypoint) mk(waypoint, '#c08cff');
  if (currentJob) mk({ x: currentJob.to.x, z: currentJob.to.z }, '#63b3ff');
  if (places.repairJob) mk({ x: places.repairJob.x, z: places.repairJob.z }, '#9be37a');
  miniMapCtx.save();
  miniMapCtx.translate(W / 2, W / 2);
  miniMapCtx.fillStyle = '#f2c14e';
  miniMapCtx.font = 'bold 22px sans-serif';
  miniMapCtx.textAlign = 'center';
  miniMapCtx.textBaseline = 'middle';
  miniMapCtx.fillText('K', 0, -W / 2 + 20);
  miniMapCtx.restore();
}

export function drawBigMap() {
  const W = 1000, s = W / (MAP_HALF * 2);
  bigMapCtx.fillStyle = '#4d5a3a';
  bigMapCtx.fillRect(0, 0, W, W);
  bigMapCtx.drawImage(miniMapCanvas, 0, 0, W, W);
  const T_ = (x, z) => [(x + MAP_HALF) * s, (z + MAP_HALF) * s];
  bigMapCtx.textAlign = 'center';
  bigMapCtx.textBaseline = 'middle';
  const seen = new Set();
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < 5; i++) {
      const d = { n: neighborhoodData.grid[j][i] };
      const [x, y] = T_(
        (districtEdgesX[i] + districtEdgesX[i + 1]) / 2,
        (districtEdgesZ[j] + districtEdgesZ[j + 1]) / 2
      );
      const k = d.n + Math.floor(i / 2) + Math.floor(j / 2);
      if (seen.has(d.n + i + j)) continue;
      seen.add(d.n + i + j);
      bigMapCtx.font = '800 18px Barlow,system-ui';
      bigMapCtx.fillStyle = 'rgba(0,0,0,.55)';
      bigMapCtx.fillText(d.n.toUpperCase(), x + 1, y + 1);
      bigMapCtx.fillStyle = '#ffe2a8';
      bigMapCtx.fillText(d.n.toUpperCase(), x, y);
    }
  }
  bigMapCtx.font = '600 11px Barlow,system-ui';
  for (const S_ of shops) {
    if (['dukkan'].includes(S_.type)) continue;
    const [x, y] = T_(S_.fx, S_.fz);
    bigMapCtx.fillStyle = 'rgba(0,0,0,.7)';
    bigMapCtx.fillText(S_.name, x + 1, y - 9);
    bigMapCtx.fillStyle = '#fff';
    bigMapCtx.fillText(S_.name, x, y - 10);
  }
  const [hx, hy] = T_(places.home.fx, places.home.fz);
  bigMapCtx.font = '800 13px Barlow';
  bigMapCtx.fillStyle = '#63b3ff';
  bigMapCtx.fillText('EVİN', hx, hy - 12);
  drawRouteBig(bigMapCtx, T_);
  drawOwnedBig(bigMapCtx, T_);
  const t = stepTarget();
  if (t) {
    const [x, y] = T_(t.x, t.z);
    bigMapCtx.fillStyle = '#f2b134';
    bigMapCtx.strokeStyle = '#000';
    bigMapCtx.lineWidth = 2;
    bigMapCtx.beginPath();
    bigMapCtx.arc(x, y, 9, 0, 7);
    bigMapCtx.fill();
    bigMapCtx.stroke();
  }
  const [px, py] = T_(player.x, player.z);
  bigMapCtx.save();
  bigMapCtx.translate(px, py);
  bigMapCtx.rotate(-(player.car ? player.car.h : player.h) + Math.PI);
  bigMapCtx.fillStyle = '#fff';
  bigMapCtx.strokeStyle = '#000';
  bigMapCtx.lineWidth = 2;
  bigMapCtx.beginPath();
  bigMapCtx.moveTo(0, -11);
  bigMapCtx.lineTo(8, 8);
  bigMapCtx.lineTo(0, 4);
  bigMapCtx.lineTo(-8, 8);
  bigMapCtx.closePath();
  bigMapCtx.fill();
  bigMapCtx.stroke();
  bigMapCtx.restore();
}
