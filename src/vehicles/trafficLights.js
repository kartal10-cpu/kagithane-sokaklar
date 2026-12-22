// Trafik ışıkları ve sokak lambaları.
import * as THREE from 'three';
import { linearColor } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { materials } from '../world/textures.js';
import { GeometryBuilder, whiteColor } from '../world/geometry.js';
import { roadNodes } from '../world/layout.js';
import { addCollider } from '../world/cityBuild.js';

// ---------- trafik ışıkları ----------
export const signals = {};
export let signalTime = 0;
export const lampMaterials = [0, 1].map(() => [0, 1].map(() => [0, 1, 2].map(i => new THREE.MeshBasicMaterial({
  color: [0x3a0d0a, 0x3a2a0a, 0x0a3a1a][i],
}))));
export const lampOnColors = [new THREE.Color(0xff2a1a), new THREE.Color(0xffb01a), new THREE.Color(0x2aff6a)],
  lampOffColors = [new THREE.Color(0x2a0a08), new THREE.Color(0x2a1e08), new THREE.Color(0x082a12)];

export function signalState(sg, vAxis) {
  const t = (signalTime + sg.off) % 26;
  if (vAxis) return t < 10 ? 'g' : t < 12 ? 'y' : 'r';
  return t >= 13 && t < 23 ? 'g' : t >= 23 && t < 25 ? 'y' : 'r';
}

export function buildSignals() {
  const pole = new GeometryBuilder();
  const lamps = lampMaterials.map(a => a.map(b => b.map(() => new GeometryBuilder())));
  const dk = linearColor('#2b2d30');
  for (const n of roadNodes.values()) {
    const ve = n.e.filter(e => e.r.v), he = n.e.filter(e => !e.r.v);
    if (!ve.length || !he.length || n.e.length < 3) continue;
    const vr = ve[0].r, hr = he[0].r;
    if (!vr.main && !hr.main) continue;
    const grp = (Math.round(n.x / 7) + Math.round(n.z / 7)) & 1;
    const sg = { n, vw: vr.w, hw: hr.w, off: grp * 13, grp, last: {} };
    signals[n.k] = sg;
    const has = (axisV, sgn) => n.e.some(e =>
      e.r.v === axisV &&
        ((axisV ? (e.A === n ? e.B.z : e.A.z) : (e.A === n ? e.B.x : e.A.x)) - (axisV ? n.z : n.x)) * sgn > 0);
    const ox = vr.w / 2 + .8, oz = hr.w / 2 + .8;
    const corners = [
      [-ox, -oz, 0, -1, 0, has(true, -1)],
      [ox, oz, 0, 1, 0, has(true, 1)],
      [-ox, oz, -1, 0, 1, has(false, -1)],
      [ox, -oz, 1, 0, 1, has(false, 1)],
    ];
    for (const [cx, cz, dx, dz, ax, ok] of corners) {
      if (!ok) continue;
      const x = n.x + cx, z = n.z + cz;
      pole.box(x - .08, 0, z - .08, x + .08, 4.1, z + .08, dk);
      const hw = dz ? [.22, .16] : [.16, .22];
      pole.box(x - hw[0], 3.05, z - hw[1], x + hw[0], 4.15, z + hw[1], dk);
      for (let c = 0; c < 3; c++) {
        const y = 3.95 - c * .34;
        const fx = x + dx * .18, fz = z + dz * .18;
        const s = .11;
        if (dz) {
          lamps[grp][ax][2 - c < 0 ? 0 : [0, 1, 2][c]].box(
            fx - s,
            y - s,
            fz - .03,
            fx + s,
            y + s,
            fz + .03,
            whiteColor
          );
        } else {
          lamps[grp][ax][[0, 1, 2][c]].box(fx - .03, y - s, fz - s, fx + .03, y + s, fz + s, whiteColor);
        }
      }
      addCollider({ x0: x - .12, x1: x + .12, z0: z - .12, z1: z + .12, h: 4, kind: 'pole' });
    }
  }
  const pm = pole.mesh(materials.metal);
  if (pm) scene.add(pm);
  for (let g = 0; g < 2; g++) {
    for (let a = 0; a < 2; a++) {
      for (let c = 0; c < 3; c++) {
        const m = lamps[g][a][c].mesh(lampMaterials[g][a][c], false);
        if (m) scene.add(m);
      }
    }
  }
}

export function updateSignalLamps() {
  for (let g = 0; g < 2; g++) {
    for (let a = 0; a < 2; a++) {
      const st = signalState({ off: g * 13 }, a === 0);
      for (let c = 0; c < 3; c++) {
        const on = (c === 0 && st === 'r') || (c === 1 && st === 'y') || (c === 2 && st === 'g');
        lampMaterials[g][a][c].color.copy(on ? lampOnColors[c] : lampOffColors[c]);
      }
    }
  }
}

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setSignalTime(value) { return (signalTime = value); }
