// Toplu taşıma: otobüs hatları, duraklar ve metro.
import * as THREE from 'three';
import { linearColor, angleDiff, randomPick, random } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { materials } from '../world/textures.js';
import { GeometryBuilder, whiteColor } from '../world/geometry.js';
import {
  mainRoadWidth,
  districtEdgesX,
  districtEdgesZ,
  roads,
  neighborhoodAt,
  cityScale,
  riverX,
  RIVER_HALF,
} from '../world/layout.js';
import { addCollider, signTexture, trees } from '../world/cityBuild.js';
import { hideTreesInArea } from '../world/streetProps.js';

// Şehir (ağaçlar) kurulduktan sonra çağrılır: durakların önündeki ağaçları kaldırır.
export function clearTreesAtBusStops() {
  for (const p of busStops) hideTreesInArea(trees, p.x - 5, p.x + 5, p.z - 5, p.z + 5);
}

import { pushOutOfObstacles } from '../world/collision.js';
import { aiCars, player, clockMinutes, money, setCameraYaw, setClockMinutes } from '../core/state.js';
import { addMoney, fadeThen, say } from '../ui/dialogue.js';
import { applyTime } from '../systems/time.js';
import { createBusMesh } from './vehicleModels.js';
import { trafficRelation } from '../game.js';

// ---------- toplu taşıma: otobüs hatları, duraklar, metro ----------
export const busLines = [
  {
    id: '15',
    short: 'ÇARŞI HALKASI',
    col: '#c0392b',
    pts: [
      [districtEdgesX[1], districtEdgesZ[1]],
      [districtEdgesX[4], districtEdgesZ[1]],
      [districtEdgesX[4], districtEdgesZ[4]],
      [districtEdgesX[1], districtEdgesZ[4]],
    ],
  },
  {
    id: '34',
    short: 'DERE – YENİKENT',
    col: '#1f6fb2',
    pts: [
      [districtEdgesX[2], districtEdgesZ[0]],
      [districtEdgesX[2], districtEdgesZ[5]],
      [districtEdgesX[0], districtEdgesZ[5]],
      [districtEdgesX[0], districtEdgesZ[0]],
    ],
  },
];
export const busStops = [], buses = [];

// Durak derenin taş kenarına ya da bir kavşağın/ara sokağın ağzına denk gelmesin (yoksa yolun üstünde kalır).
function badStopSpot(p, q) {
  const alongX = Math.abs(q.fx) > .5;
  if (alongX && Math.abs(p.x - riverX) < RIVER_HALF + 6 && p.z > districtEdgesZ[2]) return true;
  return roads.some(r =>
    alongX
      ? (r.v && Math.abs(p.x - r.c) < r.w / 2 + 6 && p.z >= r.a - 2 && p.z <= r.b + 2)
      : (!r.v && Math.abs(p.z - r.c) < r.w / 2 + 6 && p.x >= r.a - 2 && p.x <= r.b + 2));
}

export function buildLineGeometry(L) {
  L.seg = [];
  let s = 0;
  for (let i = 0; i < L.pts.length; i++) {
    const a = L.pts[i], b = L.pts[(i + 1) % L.pts.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const fx = (b[0] - a[0]) / len, fz = (b[1] - a[1]) / len;
    L.seg.push({ a, b, len, fx, fz, s0: s });
    s += len;
  }
  L.len = s;
}

export function linePosition(L, s, lane) {
  s = ((s % L.len) + L.len) % L.len;
  let sg = L.seg[0];
  for (const q of L.seg) {
    if (s >= q.s0) sg = q;
  }
  const t = s - sg.s0;
  const rx = -sg.fz, rz = sg.fx;
  return { x: sg.a[0] + sg.fx * t + rx * lane, z: sg.a[1] + sg.fz * t + rz * lane, fx: sg.fx, fz: sg.fz, t, sg };
}

export function nameForStop(x, z) {
  const d = neighborhoodAt(x, z);
  let best = null, bd = 1e9;
  for (const r of roads) {
    if (r.main) continue;
    const dd = r.v ? Math.abs(r.c - x) : Math.abs(r.c - z);
    const inr = r.v ? (z >= r.a - 20 && z <= r.b + 20) : (x >= r.a - 20 && x <= r.b + 20);
    if (inr && dd < bd) {
      bd = dd;
      best = r;
    }
  }
  return d + ' · ' + (best && bd < 70 ? best.name.replace(' Sokak', ' Sk.') : 'Merkez');
}

// Otobüsler oyun açılırken (modeller yüklenmeden) kurulur; modeller gelince gerçek otobüsle değiştirilir.
export function upgradeBusModels() {
  for (const b of buses) {
    scene.remove(b.m);
    b.m = createBusMesh(b.L);
    b.box = null;
  }
}

export function buildTransit() {
  const sh = new GeometryBuilder(), gl = new GeometryBuilder(), seat = new GeometryBuilder();
  for (const L of busLines) {
    buildLineGeometry(L);
    L.stops = [];
    for (const q of L.seg) {
      for (let t = cityScale(120); t < q.len - cityScale(80); t += cityScale(330)) {
        let s = q.s0 + t;
        let p = linePosition(L, s, mainRoadWidth / 2 + 1.3);
        for (let k = 0; k < 12 && badStopSpot(p, q); k++) {
          s += 4;
          p = linePosition(L, s, mainRoadWidth / 2 + 1.3);
        }
        let ex = busStops.find(o => Math.hypot(o.x - p.x, o.z - p.z) < 35);
        if (!ex) {
          ex = { x: p.x, z: p.z, fx: q.fx, fz: q.fz, name: nameForStop(p.x, p.z), lines: [] };
          busStops.push(ex);
          const rx = -q.fz, rz = q.fx;
          const bx = p.x + rx * .6, bz = p.z + rz * .6;
          const along = q.fx !== 0;
          const hl = 1.7, hd = .6;
          const x0 = bx - (along ? hl : hd),
            x1 = bx + (along ? hl : hd),
            z0 = bz - (along ? hd : hl),
            z1 = bz + (along ? hd : hl);
          sh.box(x0, 2.45, z0, x1, 2.6, z1, linearColor('#3a4350'));
          const bk = along
            ? [x0, z1 - .06 + (rz > 0 ? 0 : -(z1 - z0) + .12)]
            : [x1 - .06 + (rx > 0 ? 0 : -(x1 - x0) + .12), z0];
          if (along) {
            const zz = rz > 0 ? z1 - .05 : z0 + .05;
            gl.box(x0, .2, zz - .03, x1, 2.45, zz + .03, whiteColor);
            sh.box(x0, .2, zz - .06, x0 + .08, 2.45, zz + .06, linearColor('#3a4350'));
            sh.box(x1 - .08, .2, zz - .06, x1, 2.45, zz + .06, linearColor('#3a4350'));
            seat.box(
              x0 + .3,
              .5,
              zz - (rz > 0 ? .45 : -.05),
              x1 - .3,
              .6,
              zz - (rz > 0 ? .05 : -.45),
              linearColor('#8a5a36')
            );
          } else {
            const xx = rx > 0 ? x1 - .05 : x0 + .05;
            gl.box(xx - .03, .2, z0, xx + .03, 2.45, z1, whiteColor);
            sh.box(xx - .06, .2, z0, xx + .06, 2.45, z0 + .08, linearColor('#3a4350'));
            sh.box(xx - .06, .2, z1 - .08, xx + .06, 2.45, z1, linearColor('#3a4350'));
            seat.box(
              xx - (rx > 0 ? .45 : -.05),
              .5,
              z0 + .3,
              xx - (rx > 0 ? .05 : -.45),
              .6,
              z1 - .3,
              linearColor('#8a5a36')
            );
          }
          const [tx] = signTexture('DURAK · ' + ex.name, '#1f4e79');
          const sp = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .42), new THREE.MeshBasicMaterial({ map: tx }));
          sp.position.set(bx, 2.85, bz);
          sp.rotation.y = Math.atan2(q.fx, q.fz) + Math.PI / 2;
          scene.add(sp);
          const sp2 = sp.clone();
          sp2.rotation.y += Math.PI;
          scene.add(sp2);
        }
        if (!ex.lines.includes(L)) ex.lines.push(L);
        L.stops.push({ stop: ex, s });
      }
    }
    L.stops.sort((a, b) => a.s - b.s);
    for (let k = 0; k < 2; k++) {
      const m = createBusMesh(L);
      buses.push({ L, m, s: L.len * k / 2 + 20, v: 0, dwell: 0, lastStop: null, h: 0 });
    }
  }
  const glm = new THREE.MeshStandardMaterial({
    color: 0x9fc4d8,
    transparent: true,
    opacity: .35,
    roughness: .1,
    metalness: .3,
    depthWrite: false,
  });
  const a = sh.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }));
  if (a) scene.add(a);
  const b = gl.mesh(glm, false);
  if (b) scene.add(b);
  const c = seat.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }));
  if (c) scene.add(c);
  // metro girişleri
  const MP = [
    ['Dereboyu', 1, 3],
    ['Çarşı Meydanı', 2, 2],
    ['Kuyulu', 3, 3],
    ['Sanayi', 4, 2],
    ['Yenikent', 1, 1],
    ['Gülbahçe', 3, 1],
  ];
  const mg = new GeometryBuilder(), mr = new GeometryBuilder();
  for (const [n, i, j] of MP) {
    const x = districtEdgesX[i] + mainRoadWidth / 2 + 1.7, z = districtEdgesZ[j] - mainRoadWidth / 2 - 6;
    const st = { name: neighborhoodAt(x, z + 2), x: x, z: z + 2 };
    metroStations.push(st);
    mg.box(x - .9, .17, z, x + .9, .19, z + 4, linearColor('#1a1a1a'));
    for (let k = 0; k < 6; k++) {
      mg.box(x - .85, .19, z + .3 + k * .6, x + .85, .2, z + .36 + k * .6, linearColor('#6a6a6a'));
    }
    for (const s of [-1, 1]) {
      mr.box(x + s * 1.0 - .04, .17, z, x + s * 1.0 + .04, 1.1, z + 4, whiteColor);
    }
    mr.box(x - 1.04, 1.05, z + 4 - .04, x + 1.04, 1.13, z + 4 + .04, whiteColor);
    mg.box(x + 1.4, .17, z - .1, x + 1.55, 3.6, z + .05, linearColor('#2b2d30'));
    const [mt] = signTexture('M', '#c0392b', true);
    const mm = new THREE.Mesh(new THREE.BoxGeometry(.9, .9, .12), [
      materials.dark,
      materials.dark,
      materials.dark,
      materials.dark,
      new THREE.MeshBasicMaterial({ map: mt }),
      new THREE.MeshBasicMaterial({ map: mt }),
    ]);
    mm.position.set(x + 1.47, 3.9, z);
    scene.add(mm);
    const [nt] = signTexture('METRO · ' + n, '#c0392b');
    const np = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .36), new THREE.MeshBasicMaterial({ map: nt }));
    np.position.set(x, 1.4, z + 4.06);
    scene.add(np);
    addCollider({ x0: x + 1.35, x1: x + 1.6, z0: z - .15, z1: z + .1, h: 4, kind: 'pole' });
  }
  const m1 = mg.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), false);
  if (m1) scene.add(m1);
  const m2 = mr.mesh(materials.metal);
  if (m2) scene.add(m2);
  // radarlar
  const RP = [
    [true, 1, (districtEdgesZ[1] + districtEdgesZ[2]) / 2],
    [true, 4, (districtEdgesZ[3] + districtEdgesZ[4]) / 2],
    [false, 2, (districtEdgesX[0] + districtEdgesX[1]) / 2],
    [false, 4, (districtEdgesX[3] + districtEdgesX[4]) / 2],
    [true, 3, (districtEdgesZ[0] + districtEdgesZ[1]) / 2],
    [false, 1, (districtEdgesX[2] + districtEdgesX[3]) / 2],
  ];
  const rg = new GeometryBuilder();
  for (const [v, i, c] of RP) {
    const r = roads.find(o => o.main && o.v === v && o.c === (v ? districtEdgesX[i] : districtEdgesZ[i]));
    if (!r) continue;
    const x = v ? r.c + mainRoadWidth / 2 + .7 : c, z = v ? c : r.c + mainRoadWidth / 2 + .7;
    rg.box(x - .08, 0, z - .08, x + .08, 4.4, z + .08, linearColor('#d8d8d8'));
    rg.box(x - .3, 4.2, z - .3, x + .3, 4.8, z + .3, linearColor('#e0e0e0'));
    rg.box(x - .12, 4.3, z - .33, x + .12, 4.55, z - .29, linearColor('#111111'));
    speedCameras.push({ r, x, z, v, last: -999 });
    addCollider({ x0: x - .12, x1: x + .12, z0: z - .12, z1: z + .12, h: 4, kind: 'pole' });
  }
  const rm = rg.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }));
  if (rm) scene.add(rm);
}

export const metroStations = [], speedCameras = [];

export function updateBuses(dt) {
  for (const b of buses) {
    const L = b.L;
    let tv = 11;
    const p0 = linePosition(L, b.s, 2.4);
    // duraktaysa bekle
    const next = L.stops.find(o => {
      let d = o.s - b.s;
      if (d < -L.len / 2) d += L.len;
      return d >= -.5 && d < 14;
    });
    if (next && b.lastStop !== next) {
      let d = next.s - b.s;
      if (d < -L.len / 2) d += L.len;
      tv = Math.min(tv, Math.max(1.6, d * 1.1));
      if (d < .6) {
        b.dwell = b.dwell || 7;
        b.lastStop = next;
        b.atStop = next.stop;
      }
    }
    if (b.dwell > 0) {
      b.dwell -= dt;
      tv = 0;
      if (b.dwell <= 0) {
        b.dwell = 0;
        b.atStop = null;
      }
    }
    // köşe yaklaşımı ve önündeki oyuncu
    const tl = L.seg.find(q => q === p0.sg);
    if (tl && tl.len - p0.t < 18) tv = Math.min(tv, 6);
    const ax = p0.x + p0.fx * 7, az = p0.z + p0.fz * 7;
    if (Math.hypot(player.x - ax, player.z - az) < 5.5) tv = 0;
    /* otobüs sadece önünde aynı yöne giden arabayı bekler; yandan gelenler ona yol verir (aiTraffic.js) */ for (const a of aiCars) {
      if (
        Math.hypot(a.m.position.x - ax, a.m.position.z - az) < 4.5 &&
        trafficRelation(Math.atan2(p0.fx, p0.fz), a.h) === 'same'
      ) tv = 0;
    }
    b.v += (tv - b.v) * Math.min(1, dt * (tv < b.v ? 3 : .8));
    b.s = (b.s + b.v * dt) % L.len;
    const p = linePosition(L, b.s, 2.4);
    const h = Math.atan2(p.fx, p.fz);
    b.h += angleDiff(b.h, h) * Math.min(1, dt * 2.5);
    const back = linePosition(L, b.s - 4, 2.4);
    b.m.position.set((p.x + back.x) / 2 + p.fx * 1.5, 0, (p.z + back.z) / 2 + p.fz * 1.5);
    b.m.rotation.y = b.h;
    b.x = b.m.position.x;
    b.z = b.m.position.z;
  }
}

export function busArrivalTime(stop, L) {
  let best = 1e9;
  for (const b of buses) {
    if (b.L !== L) continue;
    const so = L.stops.find(o => o.stop === stop);
    if (!so) continue;
    let d = so.s - b.s;
    if (d < 0) d += L.len;
    if (b.atStop === stop) return 0;
    const nst = L.stops.filter(o => {
      let dd = o.s - b.s;
      if (dd < 0) dd += L.len;
      return dd < d;
    }).length;
    best = Math.min(best, d / 10 + nst * 7);
  }
  return best;
}

export let waitingAtStop = null;

export function findNearbyStop() {
  let b = null, bd = 5;
  for (const s of busStops) {
    const d = Math.hypot(s.x - player.x, s.z - player.z);
    if (d < bd) {
      bd = d;
      b = s;
    }
  }
  return b;
}

export function findNearbyMetro() {
  let b = null, bd = 4;
  for (const s of metroStations) {
    const d = Math.hypot(s.x - player.x, s.z - player.z);
    if (d < bd) {
      bd = d;
      b = s;
    }
  }
  return b;
}

export function rideBus(b, stop) {
  const L = b.L;
  const so = L.stops.find(o => o.stop === stop);
  const list = [];
  for (let k = 1; k < L.stops.length; k++) {
    const i = (L.stops.indexOf(so) + k) % L.stops.length;
    list.push(L.stops[i]);
  }
  const ch = list.slice(0, 7).map(o => {
    let d = o.s - so.s;
    if (d < 0) d += L.len;
    const mins = Math.max(2, Math.round(d / 220));
    return {
      t: `${o.stop.name} · ${mins} dk`,
      go: () => {
        if (money < 15) return ['(Kartında yeterli bakiye yok. Bilet 15 ₺.)'];
        addMoney(-15);
        waitingAtStop = null;
        fadeThen('Hat ' + L.id + ' · ' + o.stop.name, () => {
          player.x = o.stop.x;
          player.z = o.stop.z;
          [player.x, player.z] = pushOutOfObstacles(player.x, player.z, .4);
          setClockMinutes(clockMinutes + (mins));
          b.s = o.s + .7;
          b.dwell = 4;
          b.lastStop = o;
          b.atStop = o.stop;
          setCameraYaw(Math.atan2(-o.stop.fz, o.stop.fx));
          applyTime();
        });
        return [];
      },
    };
  });
  ch.push({
    t: 'Vazgeç',
    go: () => {
      waitingAtStop = null;
      return [];
    },
  });
  say(
    'Otobüs şoförü · Hat ' + L.id,
    [
      {
        t: randomPick([
          'Buyur abla, buyur abi, arkaya doğru ilerleyelim!',
          'Kartını bas, geç. Nereye?',
          'Hadi hadi, kapı kapanıyor!',
        ]) + ' (Bilet 15 ₺)',
        ch,
      },
    ]
  );
}

export function rideMetro(st) {
  const ch = metroStations.filter(m => m !== st).map(m => {
    const d = Math.hypot(m.x - st.x, m.z - st.z);
    const mins = Math.max(3, Math.round(d / 300) + 2);
    return {
      t: `${m.name} · ${mins} dk`,
      go: () => {
        if (money < 20) return ['(Bakiye yetersiz. Metro 20 ₺.)'];
        addMoney(-20);
        fadeThen('Metro · ' + st.name + ' → ' + m.name, () => {
          player.x = m.x + (random() - .5);
          player.z = m.z + 5;
          [player.x, player.z] = pushOutOfObstacles(player.x, player.z, .4);
          setClockMinutes(clockMinutes + (mins));
          setCameraYaw(0);
          applyTime();
        });
        return [];
      },
    };
  });
  ch.push({ t: 'Vazgeç', go: () => [] });
  say('Metro · ' + st.name, [{ t: 'Turnikeden geçtin. Hangi istasyona? (Tek biniş 20 ₺)', ch }]);
}

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setWaitingAtStop(value) { return (waitingAtStop = value); }
