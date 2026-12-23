// Köşedeki küçük harita ve büyük harita ekranı.
import { byId } from '../core/utils.js';
import { CITY_HALF, CITY_SCALE } from '../world/layout.js';
import { buildBigImage, buildMiniImage, mapView } from './mapDrawing.js';
import { places } from '../world/cityBuild.js';
import { player } from '../core/state.js';
import { stepTarget } from '../story/story.js';
import { currentJob } from '../systems/jobs.js';
import {
  waypoint,
  drawWorkMark,
  workMarks,
  drawChaseMini,
  drawOwnedBig,
  drawOwnedMini,
  drawRouteBig,
  drawRouteMini,
} from '../game.js';

// ---------------- minimap ----------------
// Harita resmi şehrin kenarından 50 m taşar
const MAP_HALF = CITY_HALF + 50;
const MINI_ZOOM = 1.9, BIG_SIZE = 1000, BIG_DENSITY = 2;
let miniMapCanvas = null, bigMapCanvas = null;
export const mapScale = 0.25 / CITY_SCALE;

export function buildMiniMap() {
  miniMapCanvas = buildMiniImage(MAP_HALF, mapScale * MINI_ZOOM);
}

export const miniMapCtx = byId('mini').getContext('2d'), bigMapCtx = byId('bigc').getContext('2d');

export function drawMiniMap() {
  const W = 380;
  const z = MINI_ZOOM;
  miniMapCtx.save();
  miniMapCtx.fillStyle = '#5b6b45';
  miniMapCtx.fillRect(0, 0, W, W);
  // Küçük harita sabit: kuzey hep yukarıda, sadece oyuncunun oku döner (simgeler ve yazılar dönmesin).
  const k = mapScale * z;
  miniMapCtx.drawImage(miniMapCanvas, W / 2 - (player.x + MAP_HALF) * k, W / 2 - (player.z + MAP_HALF) * k);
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
  drawChaseMini(miniMapCtx, W, z);
  drawOwnedMini(miniMapCtx, W, z);
  for (const m of workMarks()) {
    const x = (m.x - player.x) * k, y = (m.z - player.z) * k;
    if (Math.hypot(x, y) < W / 2 - 10) drawWorkMark(miniMapCtx, W / 2 + x + (m.big ? 0 : 9), W / 2 + y - (m.big ? 0 : 9), m.big ? 12 : 7);
  }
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
  // Yollar ve yazılar bir kere çizilir (ilk açılışta); üstüne her seferinde rota, araçlar, hedef ve oyuncu gelir.
  if (!bigMapCanvas) bigMapCanvas = buildBigImage(BIG_SIZE, BIG_DENSITY);
  const view = mapView(), s = BIG_SIZE / view.size;
  const T_ = (x, z) => [(x - view.x0) * s, (z - view.z0) * s];
  bigMapCtx.setTransform(BIG_DENSITY, 0, 0, BIG_DENSITY, 0, 0);
  bigMapCtx.drawImage(bigMapCanvas, 0, 0, BIG_SIZE, BIG_SIZE);
  drawRouteBig(bigMapCtx, T_);
  drawOwnedBig(bigMapCtx, T_);
  for (const m of workMarks()) {
    const [x, y] = T_(m.x, m.z);
    drawWorkMark(bigMapCtx, x + (m.big ? 0 : 10), y - (m.big ? 0 : 10), m.big ? 13 : 7);
  }
  const t = stepTarget();
  if (t) {
    const [x, y] = T_(t.x, t.z);
    bigMapCtx.fillStyle = '#f2b134';
    bigMapCtx.strokeStyle = '#000';
    bigMapCtx.lineWidth = 2;
    bigMapCtx.beginPath();
    bigMapCtx.arc(x, y, 11, 0, 7);
    bigMapCtx.fill();
    bigMapCtx.stroke();
  }
  const [px, py] = T_(player.x, player.z);
  bigMapCtx.save();
  bigMapCtx.translate(px, py);
  bigMapCtx.scale(1.4, 1.4);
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
