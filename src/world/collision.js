// Çarpışma: bir noktada duvar ya da engel var mı, karakteri engelden dışarı itme.
import { roads, cityBounds } from './layout.js';
import { collisionGrid, collisionCellKey } from './cityBuild.js';

// ---------------- collision ----------------
export function obstacleAt(x, z, r, y, cam) {
  const L = collisionGrid[collisionCellKey(x, z)];
  if (!L) return null;
  for (const o of L) {
    if (o.off) continue;
    if (cam && o.kind === 'crown') continue;
    if (y === undefined) {
      if (o.cam) continue;
    } else if (y > o.h || (o.y0 && y < o.y0)) {
      continue;
    }
    if (x > o.x0 - r && x < o.x1 + r && z > o.z0 - r && z < o.z1 + r) return o;
  }
  return null;
}

export function pushOutOfObstacles(x, z, r) {
  for (let it = 0; it < 3; it++) {
    const o = obstacleAt(x, z, r);
    if (!o) break;
    if (o.kind === 'tree' && r < 0.6) {}
    const dl = x - (o.x0 - r), dr = (o.x1 + r) - x, dt = z - (o.z0 - r), db = (o.z1 + r) - z;
    const m = Math.min(dl, dr, dt, db);
    if (m === dl) {
      x = o.x0 - r;
    } else if (m === dr) {
      x = o.x1 + r;
    } else if (m === dt) {
      z = o.z0 - r;
    } else {
      z = o.z1 + r;
    }
  }
  return [x, z];
}

export const isInsideCity = (x, z) =>
  x > cityBounds.x0 - 15 && x < cityBounds.x1 + 15 && z > cityBounds.z0 - 15 && z < cityBounds.z1 + 15;

export function streetAt(x, z) {
  let best = null, bd = 1e9;
  for (const r of roads) {
    let d;
    if (r.v) {
      if (z < r.a - 5 || z > r.b + 5) continue;
      d = Math.abs(x - r.c);
    } else {
      if (x < r.a - 5 || x > r.b + 5) continue;
      d = Math.abs(z - r.c);
    }
    if (d < bd) {
      bd = d;
      best = r;
    }
  }
  return bd < 30 ? best : null;
}
