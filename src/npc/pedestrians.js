// Yayalar: ışıkta bekleme ve araçla çarpışma.
import { randomPick } from '../core/utils.js';
import { sidewalkWidth } from '../world/layout.js';
import { animateWalk } from '../world/models.js';
import { player, pedestrians } from '../core/state.js';
import { dialogue } from '../ui/dialogue.js';
import { edgePosition } from './population.js';
import { signals, signalState } from '../vehicles/trafficLights.js';

// ---------- yayalar: ışıkta bekleme, çarpma ----------
export function updatePedestrians(dt) {
  for (const a of pedestrians) {
    if (a.custom) continue;
    if (a.knock > 0) {
      a.knock -= dt;
      a.m.rotation.x = a.knock > 1.2 ? -1.45 : -1.45 * Math.max(0, (a.knock) / 1.2);
      animateWalk(a.m, 0, 0);
      if (a.knock <= 0) {
        a.m.rotation.x = 0;
        a.v = 2.6;
        a.pause = 0;
      }
      continue;
    }
    if (a.pause > 0 || (dialogue.open && Math.hypot(a.m.position.x - player.x, a.m.position.z - player.z) < 5)) {
      a.pause -= dt;
      if (!a.sit) animateWalk(a.m, 0, 0);
      continue;
    }
    const nn = a.dir > 0 ? a.e.B : a.e.A;
    const sg = signals[nn.k];
    const rem = a.dir > 0 ? a.e.len - a.s : a.s;
    if (sg) {
      const crossHalf = (a.e.r.v ? sg.hw : sg.vw) / 2;
      if (rem < crossHalf + 2.2 && rem > crossHalf - .2 && signalState(sg, a.e.r.v) !== 'g') {
        animateWalk(a.m, 0, 0);
        continue;
      }
    }
    const ds = a.v * dt;
    a.s += a.dir > 0 ? ds : -ds;
    if (a.s > a.e.len || a.s < 0) {
      const n = a.s > a.e.len ? a.e.B : a.e.A;
      const opts = n.e.filter(e => e !== a.e);
      const ne = opts.length ? randomPick(opts) : a.e;
      a.dir = ne.A === n ? 1 : -1;
      a.s = a.dir > 0 ? 0 : ne.len;
      if (ne === a.e) {
        a.dir *= -1;
        a.s = a.dir > 0 ? 0 : a.e.len;
      }
      a.e = ne;
    }
    const off = (a.e.r.w / 2 + sidewalkWidth * .55) * a.side;
    const q = edgePosition(a.e, a.s, a.dir, off);
    a.m.position.set(q.x, .16, q.z);
    a.m.rotation.y = Math.atan2(q.fx, q.fz);
    a.t += dt * 6.5 * (a.v / 1.4);
    animateWalk(a.m, a.t, .5);
  }
}
