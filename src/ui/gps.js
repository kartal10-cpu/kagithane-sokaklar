// Haritada işaret koyma ve en kısa yolu (GPS rotası) bulma.
import { byId } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { roadNodes } from '../world/layout.js';
import { isInsideCity } from '../world/collision.js';
import { player } from '../core/state.js';
import { toast } from './dialogue.js';
import { stepTarget } from '../story/story.js';
import { currentJob } from '../systems/jobs.js';
import { mapScale, drawBigMap } from './minimap.js';
import { CITY_HALF } from '../world/layout.js';
import { objectiveBeam } from '../core/loop.js';

// ---------- GPS / işaret ----------
export let waypoint = null, route = null, routeTimer = 0, routeGoal = null;

export function setWaypoint(p) {
  waypoint = p ? { x: p.x, z: p.z } : null;
  routeTimer = 0;
}

export function nearestNodeTo(x, z) {
  let b = null, bd = 1e9;
  for (const n of roadNodes.values()) {
    const d = (n.x - x) * (n.x - x) + (n.z - z) * (n.z - z);
    if (d < bd) {
      bd = d;
      b = n;
    }
  }
  return b;
}

export function shortestPath(a, b) {
  const dist = new Map([[a.k, 0]]), prev = new Map(), done = new Set();
  const open = [[0, a]];
  while (open.length) {
    let mi = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i][0] < open[mi][0]) mi = i;
    }
    const [d, n] = open[mi];
    open[mi] = open[open.length - 1];
    open.pop();
    if (done.has(n.k)) continue;
    done.add(n.k);
    if (n === b) break;
    for (const e of n.e) {
      const o = e.A === n ? e.B : e.A;
      const nd = d + e.len;
      if (nd < (dist.has(o.k) ? dist.get(o.k) : 1e9)) {
        dist.set(o.k, nd);
        prev.set(o.k, n);
        open.push([nd, o]);
      }
    }
  }
  if (!done.has(b.k)) return null;
  const path = [];
  let c = b;
  while (c && path.length < 5000) {
    path.unshift(c);
    c = prev.get(c.k);
  }
  return path;
}

export function routeTarget() {
  if (waypoint) return waypoint;
  const t = stepTarget();
  if (t) return t;
  if (currentJob) return { x: currentJob.to.x, z: currentJob.to.z };
  return null;
}

export function updateRoute() {
  const t = routeTarget();
  routeGoal = t;
  if (!t || player.inside) {
    route = null;
    return;
  }
  const d = Math.hypot(t.x - player.x, t.z - player.z);
  if (d < 35) {
    route = [{ x: player.x, z: player.z }, { x: t.x, z: t.z }];
    return;
  }
  const a = nearestNodeTo(player.x, player.z), b = nearestNodeTo(t.x, t.z);
  const path = a && b ? shortestPath(a, b) : null;
  if (!path) {
    route = null;
    return;
  }
  const pts = [{ x: player.x, z: player.z }];
  // ilk düğüm arkadaysa atla
  if (path.length > 1) {
    const p0 = path[0], p1 = path[1];
    const dot = (p0.x - player.x) * (p1.x - p0.x) + (p0.z - player.z) * (p1.z - p0.z);
    if (dot < 0) path.shift();
  }
  for (const n of path) pts.push({ x: n.x, z: n.z });
  pts.push({ x: t.x, z: t.z });
  route = pts;
}

export function routeLength() {
  if (!route) return 0;
  let L = 0;
  for (let i = 1; i < route.length; i++) L += Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z);
  return L;
}

export function drawRouteMini(ctx, W, z) {
  if (!route) return;
  ctx.save();
  ctx.translate(W / 2, W / 2);
  ctx.scale(z, z);
  ctx.lineJoin = ctx.lineCap = 'round';
  const col = waypoint ? '#c08cff' : '#f2b134';
  for (const [lw, c] of [[11 / z, 'rgba(0,0,0,.55)'], [7 / z, col]]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = lw;
    ctx.beginPath();
    route.forEach((p, i) => {
      const x = (p.x - player.x) * mapScale, y = (p.z - player.z) * mapScale;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.stroke();
  }
  ctx.restore();
}

export function drawRouteBig(ctx, T_) {
  if (!route) return;
  ctx.save();
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const [lw, c] of [[7, 'rgba(0,0,0,.6)'], [4, waypoint ? '#c08cff' : '#f2b134']]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = lw;
    ctx.beginPath();
    route.forEach((p, i) => {
      const [x, y] = T_(p.x, p.z);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.stroke();
  }
  if (waypoint) {
    const [x, y] = T_(waypoint.x, waypoint.z);
    ctx.fillStyle = '#c08cff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y - 16, 9, Math.PI * .8, Math.PI * 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x, y - 16, 3.5, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

export const waypointBeam = objectiveBeam.clone();
waypointBeam.material = objectiveBeam.material.clone();
waypointBeam.material.color.set(0xb97cff);
scene.add(waypointBeam);
waypointBeam.visible = false;
byId('bigc').addEventListener('click', e => {
  e.stopPropagation();
  const r = byId('bigc').getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width * (CITY_HALF + 50) * 2 - (CITY_HALF + 50),
    z = (e.clientY - r.top) / r.height * (CITY_HALF + 50) * 2 - (CITY_HALF + 50);
  if (waypoint && Math.hypot(waypoint.x - x, waypoint.z - z) < 40) {
    setWaypoint(null);
    toast('İşaret kaldırıldı', '');
  } else if (isInsideCity(x, z)) {
    setWaypoint({ x, z });
    toast('İşaret kondu', 'Mor rota seni oraya götürür');
  }
  updateRoute();
  drawBigMap();
});

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function assignWaypoint(value) { return (waypoint = value); }
export function setRouteTimer(value) { return (routeTimer = value); }
