// Sokak hayvanları (kedi, köpek) ve güvercin sürüleri.
import * as THREE from 'three';
import { linearColor, randomPick, random } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { roadEdges, sidewalkWidth, districtAt } from '../world/layout.js';
import { places } from '../world/cityBuild.js';
import { pushOutOfObstacles } from '../world/collision.js';
import { bag, player } from '../core/state.js';
import { addItem, toast } from '../ui/dialogue.js';
import { findShop } from './npcs.js';
import { edgePosition } from './population.js';
import { keysDown, runToggle } from '../core/input.js';
import { quality } from '../systems/settings.js';
import { phoneState } from '../ui/phone.js';
import { randomRange } from '../core/periodic.js';
import { audioCtx, brownNoise, soundEffects, sfxBus, envelopeGain, playNoiseHit } from '../systems/audio.js';
import { weather } from '../world/weather.js';
import { addBox } from '../vehicles/vehicleModels.js';
import { hourOfDay } from '../systems/calendar.js';
import { addFarCopy } from '../world/farModels.js';
import { market } from '../game.js';
import { addReputation } from '../game.js';

// ---------- hayvanlar ----------
export const animals = [];

export function createCatMesh() {
  const g = new THREE.Group();
  const pal = randomPick([
    ['#d9822b', '#f0c08a'],
    ['#2a2a2a', '#2a2a2a'],
    ['#e8e4dc', '#e8e4dc'],
    ['#8a8a8a', '#5a5a5a'],
    ['#d9822b', '#f4f1ea'],
    ['#6b5240', '#3a2a20'],
  ]);
  const m1 = new THREE.MeshStandardMaterial({ color: linearColor(pal[0]), roughness: .9 }),
    m2 = new THREE.MeshStandardMaterial({ color: linearColor(pal[1]), roughness: .9 });
  const body = addBox(g, .2, .18, .46, m1, 0, .25, 0);
  const head = addBox(g, .17, .16, .16, m2, 0, .36, .29);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(.035, .07, 4), m1);
    ear.position.set(s * .055, .47, .29);
    g.add(ear);
  }
  const legs = [];
  for (const [x, z] of [[-.07, .16], [.07, .16], [-.07, -.16], [.07, -.16]]) {
    const l = addBox(g, .05, .17, .05, m1, x, .085, z);
    legs.push(l);
  }
  const tail = addBox(g, .04, .04, .3, m1, 0, .36, -.33);
  tail.rotation.x = -.8;
  addFarCopy(g, 'kedi' + pal);
  scene.add(g);
  g.userData = { legs, tail, head, body };
  return g;
}

export function createDogMesh() {
  const g = new THREE.Group();
  const c = randomPick(['#c9a46a', '#2a2420', '#e8e0d0', '#8a6a4a', '#5a4a3a']);
  const m1 = new THREE.MeshStandardMaterial({ color: linearColor(c), roughness: .95 });
  const dk = new THREE.MeshStandardMaterial({ color: linearColor('#2a2420'), roughness: .9 });
  const body = addBox(g, .32, .3, .78, m1, 0, .5, 0);
  const head = addBox(g, .24, .24, .28, m1, 0, .68, .48);
  addBox(g, .14, .11, .16, m1, 0, .62, .66);
  addBox(g, .06, .05, .04, dk, 0, .66, .75);
  for (const s of [-1, 1]) {
    addBox(g, .06, .12, .04, m1, s * .1, .84, .42);
  }
  const tag = addBox(
    g,
    .05,
    .03,
    .08,
    new THREE.MeshStandardMaterial({ color: linearColor('#e0a02a') }),
    .13,
    .84,
    .44
  );
  const legs = [];
  for (const [x, z] of [[-.11, .28], [.11, .28], [-.11, -.28], [.11, -.28]]) {
    legs.push(addBox(g, .08, .36, .08, m1, x, .18, z));
  }
  const tail = addBox(g, .05, .05, .32, m1, 0, .62, -.5);
  tail.rotation.x = -.6;
  addFarCopy(g, 'kopek' + c);
  scene.add(g);
  g.userData = { legs, tail, head, body };
  return g;
}

export function edgeAround(x, z, r0, r1) {
  const a = random() * Math.PI * 2, r = randomRange(r0, r1);
  const px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
  let best = null, bd = 1e9;
  for (const e of roadEdges) {
    const r_ = e.r;
    let d;
    if (r_.v) {
      const z0 = Math.min(e.A.z, e.B.z), z1 = Math.max(e.A.z, e.B.z);
      d = Math.abs(px - r_.c) + Math.max(0, z0 - pz, pz - z1);
    } else {
      const x0 = Math.min(e.A.x, e.B.x), x1 = Math.max(e.A.x, e.B.x);
      d = Math.abs(pz - r_.c) + Math.max(0, x0 - px, px - x1);
    }
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  return bd < 40 ? best : null;
}

export function targetAnimalCounts() {
  const h = hourOfDay();
  const night = h < 6 || h >= 21;
  return { cat: Math.round((night ? 7 : 5) * (quality.pop > .7 ? 1 : .6)), dog: weather.rain > .5 ? 1 : 3 };
}

export function spawnAnimals() {
  const T_ = targetAnimalCounts();
  for (const kind of ['cat', 'dog']) {
    const n = animals.filter(a => a.kind === kind).length;
    if (n >= T_[kind]) continue;
    const e = edgeAround(player.x, player.z, 28, 100);
    if (!e || e.len < 10 || e === market.e && market.open) continue;
    const d = districtAt((e.A.x + e.B.x) / 2, (e.A.z + e.B.z) / 2);
    if (kind === 'dog' && !['dere', 'sanayi', 'site', 'bahce', 'kuyulu'].includes(d) && random() < .6) continue;
    const side = random() < .5 ? 1 : -1;
    const off = e.r.w / 2 + sidewalkWidth * (kind === 'cat' ? .82 : .7);
    const m = kind === 'cat' ? createCatMesh() : createDogMesh();
    const s0 = randomRange(3, e.len - 3);
    const q0 = edgePosition(e, s0, 1, side * off);
    m.position.set(q0.x, .16, q0.z);
    animals.push({
      kind,
      m,
      e,
      s: s0,
      dir: 1,
      side,
      off,
      st: 'sit',
      t: randomRange(1, 6),
      ph: random() * 6,
      free: false,
      follow: 0,
      v: kind === 'cat' ? .55 : .75,
      name: kind === 'cat'
        ? randomPick(['Sarman', 'Tekir', 'Pamuk', 'Duman', 'Karabaş', 'Minnoş'])
        : randomPick(['Karabaş', 'Çomar', 'Paşa', 'Boncuk']),
    });
  }
}

export function animalsTick(dt) {
  for (let i = animals.length - 1; i >= 0; i--) {
    const a = animals[i], m = a.m, u = m.userData;
    if (Math.hypot(m.position.x - player.x, m.position.z - player.z) > 140 && !a.follow && !a.keep) {
      scene.remove(m);
      animals.splice(i, 1);
      continue;
    }
    a.t -= dt;
    a.ph += dt;
    const pd = Math.hypot(m.position.x - player.x, m.position.z - player.z);
    const run = (keysDown['shift'] || runToggle) && !player.car;
    if (a.follow > 0) {
      a.follow -= dt;
      const dx = player.x - m.position.x, dz = player.z - m.position.z, d = Math.hypot(dx, dz);
      if (d > 1.7) {
        const sp = Math.min(d > 8 ? 4 : 2.2, d);
        let nx = m.position.x + dx / d * sp * dt, nz = m.position.z + dz / d * sp * dt;
        [nx, nz] = pushOutOfObstacles(nx, nz, .25);
        m.position.x = nx;
        m.position.z = nz;
        m.rotation.y = Math.atan2(dx, dz);
        a.moving = true;
      } else {
        a.moving = false;
      }
      if (a.follow <= 0) {
        a.free = true;
        a.st = 'sit';
        a.t = 8;
      }
      if (a.special && d > 25) {
        // görevdeki kedi (Sarman) kaybolmaz: çok geride kalınca ya da takılınca oyuncunun 10 m gerisine gelir
        const [cx, cz] = pushOutOfObstacles(player.x - dx / d * 10, player.z - dz / d * 10, .25);
        m.position.x = cx;
        m.position.z = cz;
      } else if (d > 60) {
        a.follow = 0;
        a.free = true;
      }
    } else if (!a.free) {
      if (a.kind === 'cat' && pd < 2.8 && (run || player.car && Math.abs(player.car.v) > 2) && a.st !== 'flee') {
        a.st = 'flee';
        a.t = 2.5;
        const pp = edgePosition(a.e, a.s, 1, 0);
        const dot = (player.x - pp.x) * pp.fx + (player.z - pp.z) * pp.fz;
        a.dir = dot > 0 ? -1 : 1;
      }
      if (a.t <= 0) {
        a.st = a.st === 'walk' || a.st === 'flee'
          ? randomPick(a.kind === 'cat' ? ['sit', 'groom', 'sit'] : ['lie', 'sit'])
          : 'walk';
        a.t = a.st === 'walk' ? randomRange(3, 9) : randomRange(3, 10);
        if (a.st === 'walk' && random() < .5) a.dir *= -1;
      }
      if (a.st === 'walk' || a.st === 'flee') {
        const sp = a.st === 'flee' ? 3.2 : a.v;
        a.s += a.dir * sp * dt;
        if (a.s < 2 || a.s > a.e.len - 2) {
          a.dir *= -1;
          a.s = Math.max(2, Math.min(a.e.len - 2, a.s));
        }
        a.moving = true;
      } else {
        a.moving = false;
      }
      const q = edgePosition(a.e, a.s, 1, a.side * a.off);
      m.position.set(q.x, .16, q.z);
      if (a.moving) m.rotation.y = Math.atan2(q.fx * a.dir, q.fz * a.dir);
    } else {
      a.moving = false;
    }
    // animasyon
    const k = a.moving ? Math.sin(a.ph * (a.st === 'flee' || a.follow > 0 ? 16 : 9)) * .6 : 0;
    u.legs.forEach((l, j) => l.rotation.x = (j % 2 ? k : -k) * (j < 2 ? 1 : -1));
    if (a.kind === 'cat') {
      u.tail.rotation.x = -.8 + Math.sin(a.ph * 2) * .25;
      const sit = a.st === 'sit' && !a.moving;
      u.body.rotation.x = sit ? -.45 : 0;
      u.body.position.y = sit ? .27 : .25;
      u.head.position.y = sit ? .45 : .36;
      u.head.rotation.x = a.st === 'groom' ? Math.sin(a.ph * 6) * .3 + .3 : 0;
    } else {
      const lie = a.st === 'lie' && !a.moving;
      m.position.y = lie ? .0 : .16;
      u.body.position.y = lie ? .22 : .5;
      u.head.position.y = lie ? .36 : .68;
      u.legs.forEach(l => l.visible = !lie);
      u.tail.rotation.y = Math.sin(a.ph * (a.follow > 0 ? 14 : 3)) * .5;
    }
  }
}

// Görevdeki kayıp kedi yanındaysa ve henüz peşinden gelmiyorsa onu verir.
export function findLostCat() {
  return animals.find(a =>
    a.special && !(a.follow > 0) && Math.hypot(a.m.position.x - player.x, a.m.position.z - player.z) < 2.2);
}

export function findNearbyAnimal() {
  const lost = findLostCat();
  if (lost) return lost;
  let b = null, bd = 2.2;
  for (const a of animals) {
    const d = Math.hypot(a.m.position.x - player.x, a.m.position.z - player.z);
    if (d < bd) {
      bd = d;
      b = a;
    }
  }
  return b;
}

export function animalPrompt() {
  const a = findNearbyAnimal();
  if (!a) return '';
  if (a.kind === 'cat') {
    return bag['Kedi maması'] ? '<kbd>E</kbd>' + a.name + '\'a mama ver' : '<kbd>E</kbd>Kediyi sev (' + a.name + ')';
  }
  return '<kbd>E</kbd>Köpeği sev (' + a.name + ')';
}

export function playMeow() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  const o = audioCtx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(620, t);
  o.frequency.linearRampToValueAtTime(980, t + .15);
  o.frequency.exponentialRampToValueAtTime(520, t + .5);
  const fl = audioCtx.createBiquadFilter();
  fl.type = 'bandpass';
  fl.frequency.value = 1400;
  fl.Q.value = 3;
  const g = envelopeGain(t, .05, .06, .45);
  o.connect(fl).connect(g).connect(sfxBus);
  o.start(t);
  o.stop(t + .6);
}

export function playPurr() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  const s = audioCtx.createBufferSource();
  s.buffer = brownNoise;
  const fl = audioCtx.createBiquadFilter();
  fl.type = 'lowpass';
  fl.frequency.value = 140;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0, t);
  const lfo = audioCtx.createOscillator();
  lfo.frequency.value = 24;
  const lg = audioCtx.createGain();
  lg.gain.value = .12;
  lfo.connect(lg).connect(g.gain);
  g.gain.linearRampToValueAtTime(.14, t + .2);
  g.gain.linearRampToValueAtTime(0, t + 1.8);
  s.connect(fl).connect(g).connect(sfxBus);
  s.start(t, 0, 2);
  lfo.start(t);
  lfo.stop(t + 2);
}

export function animalInteract() {
  const a = findNearbyAnimal();
  if (!a) return false;
  if (a.special) {
    if (!(a.follow > 0)) {
      a.follow = 1e9;
      a.free = false;
      playMeow();
      toast('Sarman peşinden geliyor', "Ali'ye götür");
    }
    return true;
  }
  phoneState.stats.pets = (phoneState.stats.pets || 0) + 1;
  if (a.kind === 'cat') {
    if (bag['Kedi maması']) {
      addItem('Kedi maması', -1);
      a.follow = 70;
      playMeow();
      toast(a.name + ' mamayı bayıldı!', 'Bir süre peşinden gelecek');
      phoneState.stats.fed = (phoneState.stats.fed || 0) + 1;
      if (phoneState.stats.fed === 3) {
        addReputation(1);
        toast('Mahallenin kedi dostu', 'İtibarın arttı');
      }
    } else {
      a.st = 'sit';
      a.t = 5;
      playPurr();
      toast('Mırrr…', a.name + ' başını eline sürttü');
    }
  } else {
    a.follow = 40;
    a.st = 'sit';
    soundEffects.dog && random() < .4 && soundEffects.dog();
    toast(a.name + ' kuyruk sallıyor', 'Kulağındaki küpe: belediye aşılı');
  }
  return true;
}

// ---------- güvercinler ----------
export const pigeonFlocks = [];

export function pigeonSpots() {
  const L = [];
  if (places.plaza) L.push([places.plaza.x + 14, places.plaza.z + 10]);
  const sk = findShop('cinaralti');
  if (sk) L.push([sk.x + sk.nx * 4, sk.z + sk.nz * 4]);
  return L;
}

export function pigeonsTick(dt) {
  if (!pigeonFlocks.spots) pigeonFlocks.spots = pigeonSpots();
  for (const sp of pigeonFlocks.spots) {
    let F_ = pigeonFlocks.find(f => f.sp === sp);
    const d = Math.hypot(sp[0] - player.x, sp[1] - player.z);
    if (!F_ && d < 140 && weather.rain < .5) {
      const birds = [];
      const bm = new THREE.MeshStandardMaterial({ color: linearColor('#8a8f96'), roughness: .8 }),
        hm = new THREE.MeshStandardMaterial({ color: linearColor('#5a6068'), roughness: .8 });
      for (let i = 0; i < 12; i++) {
        const g = new THREE.Group();
        const b = new THREE.Mesh(places.pgB || (places.pgB = new THREE.SphereGeometry(.1, 8, 6)), bm);
        b.scale.set(1, .9, 1.6);
        b.position.y = .1;
        g.add(b);
        const h = new THREE.Mesh(places.pgH || (places.pgH = new THREE.SphereGeometry(.055, 8, 6)), hm);
        h.position.set(0, .2, .12);
        g.add(h);
        const wl = new THREE.Mesh(places.pgW || (places.pgW = new THREE.BoxGeometry(.22, .015, .12)), bm);
        wl.position.set(-.12, .13, 0);
        const wr = wl.clone();
        wr.position.x = .12;
        g.add(wl, wr);
        const x = sp[0] + randomRange(-3, 3), z = sp[1] + randomRange(-3, 3);
        g.position.set(x, .2, z);
        g.rotation.y = random() * 6;
        scene.add(g);
        birds.push({ g, h, wl, wr, hx: x, hz: z, vy: 0, vx: 0, vz: 0, t: random() * 2, fly: 0 });
      }
      F_ = { sp, birds, cool: 0 };
      pigeonFlocks.push(F_);
    }
    if (!F_) continue;
    if (d > 190) {
      F_.birds.forEach(b => scene.remove(b.g));
      pigeonFlocks.splice(pigeonFlocks.indexOf(F_), 1);
      continue;
    }
    F_.cool -= dt;
    const run = (keysDown['shift'] || runToggle) && !player.car;
    const scare = (d < (run ? 9 : 5)) || (player.car && d < 12 && Math.abs(player.car.v) > 3);
    if (scare && F_.cool <= 0) {
      F_.cool = 14;
      for (const b of F_.birds) {
        const a = Math.atan2(b.g.position.x - player.x, b.g.position.z - player.z) + randomRange(-.6, .6);
        b.vx = Math.sin(a) * randomRange(3, 5);
        b.vz = Math.cos(a) * randomRange(3, 5);
        b.vy = randomRange(3, 5);
        b.fly = randomRange(4, 7);
      }
      if (audioCtx) {
        const t = audioCtx.currentTime;
        for (let i = 0; i < 10; i++) playNoiseHit(t + i * .03 + random() * .1, .05, .08, 'bandpass', 900, 1.5, sfxBus);
      }
    }
    for (const b of F_.birds) {
      const g = b.g;
      if (b.fly > 0) {
        b.fly -= dt;
        b.vy -= dt * .6;
        g.position.x += b.vx * dt;
        g.position.z += b.vz * dt;
        g.position.y = Math.max(.2, g.position.y + b.vy * dt);
        const fl = Math.sin(performance.now() / 40 + b.hx) * .9;
        b.wl.rotation.z = fl;
        b.wr.rotation.z = -fl;
        g.rotation.y = Math.atan2(b.vx, b.vz);
        if (b.fly <= 0) {
          b.ret = true;
        }
      } else if (b.ret) {
        const dx = b.hx - g.position.x, dz = b.hz - g.position.z, dd = Math.hypot(dx, dz);
        if (dd > .3 || g.position.y > .25) {
          g.position.x += dx * dt * .8;
          g.position.z += dz * dt * .8;
          g.position.y += (.2 - g.position.y) * dt * 1.2;
          const fl = Math.sin(performance.now() / 50 + b.hx) * .8;
          b.wl.rotation.z = fl;
          b.wr.rotation.z = -fl;
        } else {
          b.ret = false;
          b.wl.rotation.z = b.wr.rotation.z = 0;
        }
      } else {
        b.t -= dt;
        b.h.position.z = .12 + Math.max(0, Math.sin(performance.now() / 120 + b.hx * 3)) * .05;
        b.h.position.y = .2 - Math.max(0, Math.sin(performance.now() / 120 + b.hx * 3)) * .08;
        if (b.t <= 0) {
          b.t = randomRange(.6, 2.4);
          const nx = b.g.position.x + randomRange(-.4, .4), nz = b.g.position.z + randomRange(-.4, .4);
          if (Math.hypot(nx - sp[0], nz - sp[1]) < 4.5) {
            g.rotation.y = Math.atan2(nx - g.position.x, nz - g.position.z);
            g.position.x = nx;
            g.position.z = nz;
          }
        }
      }
    }
  }
}
