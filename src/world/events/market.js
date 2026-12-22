// Semt pazarı: tezgâhlar, satıcı bağırışları.
import * as THREE from 'three';
import { linearColor, randomPick, random } from '../../core/utils.js';
import { scene } from '../../core/renderer.js';
import { GeometryBuilder } from '../geometry.js';
import { roadEdges } from '../layout.js';
import { addCollider } from '../cityBuild.js';
import { createPerson, animateWalk } from '../models.js';
import { aiCars, player, pedestrians, money } from '../../core/state.js';
import { addItem, addMoney, say } from '../../ui/dialogue.js';
import { randomRange } from '../../core/periodic.js';
import { pedestrianLinesByType } from '../../npc/routines.js';
import { attachToRightHand } from '../peopleAssets.js';
import { eventDefs, isEventActive } from './calendar.js';
import { skillLevel, addSkillXp } from '../../game.js';

// ---------- semt pazarı ----------
export const market = { e: null, g: null, stalls: [], vend: [], shop: [], cols: [], built: false, open: false };

export function pickEdge(cx, cz, minLen, ex) {
  let best = null, bd = 1e9;
  for (const e of roadEdges) {
    if (e.r.main || e.r.v || e.len < minLen || ex && ex.includes(e)) continue;
    const d = Math.hypot((e.A.x + e.B.x) / 2 - cx, (e.A.z + e.B.z) / 2 - cz);
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  return best;
}

export const produce = [
  ['Domates', '#c8352a', 25],
  ['Biber', '#3a8a3a', 30],
  ['Patlıcan', '#4a2a5a', 28],
  ['Limon', '#e5c83a', 35],
  ['Portakal', '#e67e22', 30],
  ['Elma', '#b8312a', 32],
  ['Salatalık', '#2f6f2f', 20],
  ['Patates', '#b08a5a', 18],
  ['Soğan', '#c9a46a', 15],
  ['Kiraz', '#8a1a2a', 80],
  ['Beyaz peynir', '#f0e8d0', 140],
  ['Zeytin', '#3a3a2a', 120],
];

export function buildMarket() {
  if (market.built) return;
  market.built = true;
  const e = market.e;
  const z = e.r.c,
    mc = (e.A.x + e.B.x) / 2,
    xa = Math.max(Math.min(e.A.x, e.B.x) + 10, mc - 33),
    xb = Math.min(Math.max(e.A.x, e.B.x) - 10, mc + 33);
  const g = new THREE.Group();
  const gb = new GeometryBuilder(), wood = new GeometryBuilder();
  const AW = ['#c0392b', '#2c6fbb', '#2f8a4c', '#e0a02a', '#7a3fa0', '#d35400'];
  let k = 0;
  for (const sd of [-1, 1]) {
    for (let x = xa; x < xb - 2; x += 6.5) {
      const zc = z + sd * 2.85;
      const fx = x + 1.2;
      wood.box(x, .82, zc - .55, x + 2.4, .9, zc + .55, linearColor('#8a6a4a'));
      for (const [lx, lz] of [[x + .1, zc - .5], [x + 2.3, zc - .5], [x + .1, zc + .5], [x + 2.3, zc + .5]]) {
        wood.box(lx - .04, 0, lz - .04, lx + .04, .82, lz + .04, linearColor('#6a4a32'));
      }
      for (const [lx, lz] of [[x, zc - .65], [x + 2.4, zc - .65], [x, zc + .75], [x + 2.4, zc + .75]]) {
        wood.box(lx - .03, 0, lz - .03, lx + .03, 2.3, lz + .03, linearColor('#9a9a9a'));
      }
      gb.box(x - .1, 2.3, zc - .8, x + 2.5, 2.38, zc + .9, linearColor(AW[k % AW.length]));
      const items = [produce[(k * 2) % produce.length], produce[(k * 2 + 1) % produce.length]];
      for (let c = 0; c < 4; c++) {
        const it = items[c % 2];
        const cx = x + .35 + c * .58;
        gb.box(cx - .25, .9, zc - .2, cx + .25, 1.08, zc + .22, linearColor('#a07a4a'));
        gb.box(cx - .22, 1.08, zc - .17, cx + .22, 1.17, zc + .19, linearColor(it[1]));
      }
      const v = createPerson({
        apron: randomPick(['#2c6fbb', '#e8e0d0', '#7a3b2e']),
        hairc: randomPick(['#1d1611', '#555']),
        mustache: random() < .5,
        model: true,
      });
      scene.remove(v);
      v.position.set(fx, 0, zc + sd * 1.0);
      v.rotation.y = sd > 0 ? Math.PI : 0;
      g.add(v);
      market.stalls.push({ x: fx, z: z + sd * 1.4, items, v, sd });
      market.cols.push(addColliderReturn({
          x0: x - .1,
          x1: x + 2.5,
          z0: Math.min(zc - .6, zc + sd * 1.3),
          z1: Math.max(zc + .6, zc + sd * 1.3),
          h: 1.2,
          kind: 'stall',
          off: true,
        }));
      k++;
    }
  }
  for (const xx of [xa - 4, xb + 4]) {
    gb.box(xx - .1, 0, z - 3.8, xx + .1, 1, z + 3.8, linearColor('#d62b20'));
    for (let q = -3; q <= 3; q += 2) {
      gb.box(xx - .12, .45, z + q - .4, xx + .12, .85, z + q + .4, linearColor('#f4f4f4'));
    }
    market.cols.push(
      addColliderReturn({ x0: xx - .15, x1: xx + .15, z0: z - 3.8, z1: z + 3.8, h: 1, kind: 'barrier', off: true })
    );
  }
  const m1 = gb.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }));
  const m2 = wood.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }));
  g.add(m1, m2);
  g.visible = false;
  scene.add(g);
  market.g = g;
  market.xa = xa;
  market.xb = xb;
}

export function addColliderReturn(o) {
  addCollider(o);
  return o;
}

export const vendorShouts = [
  'Domatesin kilosu 25, gel abla gel!', 'Taze taze, bahçeden yeni geldi!', 'Bu fiyata yok, bitti bitiyor!',
  'Kiraz bal gibi, tadına bak!', 'Ucuz ucuz, seç beğen al!', 'Limon sulu sulu!', 'Abla gel, sana özel fiyat!',
];

export function speechBubble(obj, text, y) {
  const c = document.createElement('canvas');
  const x = c.getContext('2d');
  x.font = '700 30px Barlow,system-ui';
  const w = Math.min(620, x.measureText(text).width + 34);
  c.width = w;
  c.height = 60;
  x.fillStyle = '#fff';
  x.beginPath();
  x.roundRect ? x.roundRect(2, 2, w - 4, 48, 14) : x.rect(2, 2, w - 4, 48);
  x.fill();
  x.beginPath();
  x.moveTo(w / 2 - 8, 50);
  x.lineTo(w / 2 + 8, 50);
  x.lineTo(w / 2, 59);
  x.fill();
  x.font = '700 30px Barlow,system-ui';
  x.fillStyle = '#222';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, w / 2, 27);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
  s.scale.set(w / 60 * .55, .55, 1);
  s.position.y = y || 2.5;
  s.renderOrder = 5;
  obj.add(s);
  setTimeout(
    () => {
      obj.remove(s);
      t.dispose();
    },
    3200
  );
}

export let shoutTimer = 2;

export function marketTick(dt) {
  if (!market.e) return;
  const open = eventDefs[0] && isEventActive(eventDefs[0]);
  const d = Math.hypot((market.xa || market.e.A.x) - player.x, market.e.r.c - player.z);
  if (open && !market.built && d < 260) buildMarket();
  if (!market.built) return;
  if (open !== market.open) {
    market.open = open;
    market.g.visible = open;
    market.cols.forEach(c => c.off = !open);
    if (!open) {
      market.shop.forEach(a => {
        scene.remove(a.m);
        const i = pedestrians.indexOf(a);
        if (i >= 0) pedestrians.splice(i, 1);
      });
      market.shop = [];
    }
  }
  if (!open) return;
  const near = Math.hypot((market.xa + market.xb) / 2 - player.x, market.e.r.c - player.z) < 140;
  for (let i = aiCars.length - 1; i >= 0; i--) {
    if (aiCars[i].e === market.e && !aiCars[i].chase) {
      scene.remove(aiCars[i].m);
      aiCars.splice(i, 1);
    }
  }
  market.shop = market.shop.filter(a => pedestrians.includes(a));
  if (near && market.shop.length < 12) {
    const m = createPerson(
      random() < .5 ? { scarf: randomPick(['#8a3a4a', '#4a5a8a', '#6a6a3a', '#7a5a3a']), model: true } : { model: true }
    );
    const bag = new THREE.Mesh(new THREE.BoxGeometry(.28, .32, .14), new THREE.MeshStandardMaterial({
        color: linearColor(randomPick(['#f4f1ea', '#e8d8b0', '#c0392b'])),
        roughness: .9,
      }));
    bag.position.set(0, -.8, 0);
    if (!(m.userData.rig && attachToRightHand(m, bag, -.2))) m.userData.armR.add(bag);
    const a = {
      m,
      e: market.e,
      s: 0,
      dir: 1,
      side: 1,
      v: 0,
      t: random() * 6,
      lines: randomPick(pedestrianLinesByType.shop),
      name: randomPick(['Teyze', 'Abla', 'Amca']),
      pause: 0,
      custom: true,
      stay: true,
      tx: randomRange(market.xa, market.xb),
      tz: market.e.r.c + randomRange(-1.2, 1.2),
      wait: 0,
    };
    m.position.set(randomRange(market.xa, market.xb), .02, market.e.r.c + randomRange(-1.3, 1.3));
    market.shop.push(a);
    pedestrians.push(a);
  }
  for (const a of market.shop) {
    if (a.knock > 0) continue;
    if (a.wait > 0) {
      a.wait -= dt;
      animateWalk(a.m, 0, 0);
      continue;
    }
    const dx = a.tx - a.m.position.x, dz = a.tz - a.m.position.z, dd = Math.hypot(dx, dz);
    if (dd < .3) {
      a.wait = randomRange(1.5, 6);
      a.tx = randomRange(market.xa, market.xb);
      a.tz = market.e.r.c + randomRange(-1.25, 1.25);
      const st = market.stalls.reduce(
        (b, s) => Math.abs(s.x - a.m.position.x) < Math.abs(b.x - a.m.position.x) ? s : b,
        market.stalls[0]
      );
      a.m.rotation.y = st.sd > 0 ? 0 : Math.PI;
      continue;
    }
    a.m.position.x += dx / dd * 1.1 * dt;
    a.m.position.z += dz / dd * 1.1 * dt;
    a.m.rotation.y = Math.atan2(dx, dz);
    a.t += dt * 6;
    animateWalk(a.m, a.t, .45);
  }
  if (near) {
    shoutTimer -= dt;
    if (shoutTimer <= 0) {
      shoutTimer = randomRange(2.5, 5);
      const s = randomPick(market.stalls);
      const it = s.items[0];
      speechBubble(s.v, random() < .5 ? `${it[0]}in kilosu ${it[2]}, gel gel!` : randomPick(vendorShouts), 2.5);
    }
  }
}

export function findNearbyStall() {
  if (!market.open) return null;
  let b = null, bd = 2.4;
  for (const s of market.stalls) {
    const d = Math.hypot(s.x - player.x, s.z - player.z);
    if (d < bd) {
      bd = d;
      b = s;
    }
  }
  return b;
}

export function stallTalk(s) {
  const ch = s.items.map(it => ({
    t: `1 kg ${it[0]} · ₺ ${it[2]}`,
    if: () => money >= it[2],
    go: () => {
      addMoney(-it[2]);
      addItem(it[0]);
      return [randomPick(['Afiyet olsun abla!', 'Al bakalım, bir tane de üstüne!', 'Bereketli olsun!'])];
    },
  }));
  ch.push({
    t: 'Pazarlık yap',
    go: () => {
      if (s.bargained) return ['Abi bir indirim yaptım zaten, beni batıracak mısın?'];
      s.bargained = true;
      if (random() < .45 + .07 * skillLevel('ikna')) {
        addSkillXp('ikna', 40);
        s.items = s.items.map(it => [it[0], it[1], Math.round(it[2] * .8)]);
        return ['Peki peki, senin için yüzde yirmi indirim. Ama kimseye söyleme!'];
      }
      return ['Olmaz abi, sabahtan beri siftah yapmadım. Fiyat bu.'];
    },
  });
  ch.push({ t: 'Sonra', go: () => [] });
  say(
    'Pazarcı',
    [
      {
        t: randomPick([
          'Buyur abla, buyur abi! Ne lazım?',
          'Gel gel, tadına bak, beğenmezsen alma!',
          'Bugün en tazesi bende!',
        ]),
        ch,
      },
    ]
  );
}
