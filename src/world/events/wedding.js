// Sokak düğünü: halay, zurna.
import * as THREE from 'three';
import { linearColor, randomPick, random } from '../../core/utils.js';
import { scene } from '../../core/renderer.js';
import { GeometryBuilder } from '../geometry.js';
import { createPerson, animateWalk } from '../models.js';
import { aiCars, player, cameraYaw, setCameraYaw } from '../../core/state.js';
import { toast } from '../../ui/dialogue.js';
import { nightFactor } from '../../npc/population.js';
import { settings } from '../../systems/settings.js';
import { isPaused } from '../../ui/pause.js';
import { audioCtx, drums, masterGain, envelopeGain, midiToFreq } from '../../systems/audio.js';
import { applySittingPose } from '../../npc/routines.js';
import { propHolder, setRigMode, attachToRightHand } from '../peopleAssets.js';
import { eventDefs, isEventActive } from './calendar.js';
import { addColliderReturn } from './market.js';

// ---------- düğün ----------
export const wedding = {
  e: null,
  built: false,
  open: false,
  g: null,
  dancers: [],
  music: { next: 0, step: 0 },
  cols: [],
};
// Işık hep sahnede durur (kullanılmazken gücü 0): ışık sayısı değişirse ekran kartı bütün programları baştan derler ve oyun donar.
wedding.lamp = new THREE.PointLight(0xffc98a, 0, 30, 1.5);
scene.add(wedding.lamp);

export function buildWedding() {
  if (wedding.built) return;
  wedding.built = true;
  const e = wedding.e;
  const z = e.r.c,
    mc = (e.A.x + e.B.x) / 2,
    xa = Math.max(Math.min(e.A.x, e.B.x) + 8, mc - 24),
    xb = Math.min(Math.max(e.A.x, e.B.x) - 8, mc + 24);
  const cx = (xa + xb) / 2;
  wedding.cx = cx;
  wedding.cz = z;
  wedding.xa = xa;
  wedding.xb = xb;
  const g = new THREE.Group();
  const gb = new GeometryBuilder();
  // sahne
  const sx = xb - 3;
  gb.box(sx - 2.5, 0, z - 2.6, sx + 1.5, .5, z + 2.6, linearColor('#6a3a2a'));
  gb.box(sx + 1.2, .5, z - 2.6, sx + 1.5, 3, z + 2.6, linearColor('#c0392b'));
  wedding.cols.push(
    addColliderReturn({ x0: sx - 2.5, x1: sx + 1.5, z0: z - 2.6, z1: z + 2.6, h: .6, kind: 'stage', off: true })
  );
  const dav = createPerson({
    shirt: '#f4f4f4',
    pants: '#2a2a2a',
    mustache: true,
    hairc: '#2a1c12',
    model: true,
    gender: 'm',
  });
  setRigMode(dav, 'talk');
  scene.remove(dav);
  dav.position.set(sx - .8, .5, z - 1.2);
  dav.rotation.y = -Math.PI / 2;
  g.add(dav);
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(.35, .35, .4, 16),
    new THREE.MeshStandardMaterial({ color: linearColor('#c9a46a'), roughness: .6 })
  );
  drum.rotation.x = Math.PI / 2;
  drum.position.set(0, 1.1, .35);
  propHolder(dav).add(drum);
  wedding.dav = dav;
  const zur = createPerson({
    shirt: '#f4f4f4',
    jacket: '#3a2a20',
    pants: '#2a2a2a',
    mustache: true,
    model: true,
    gender: 'm',
  });
  scene.remove(zur);
  zur.position.set(sx - .8, .5, z + 1.2);
  zur.rotation.y = -Math.PI / 2;
  g.add(zur);
  const zz = new THREE.Mesh(
    new THREE.ConeGeometry(.08, .5, 10),
    new THREE.MeshStandardMaterial({ color: linearColor('#6a4a2a') })
  );
  zz.rotation.x = Math.PI / 2;
  if (zur.userData.rig && zur.userData.rig.toon) {
    zz.position.set(0, 1.55, .47);
  } else {
    zz.position.set(0, 1.75, .38);
  }
  propHolder(zur).add(zz);
  zur.userData.armL.rotation.x = zur.userData.armR.rotation.x = -1.3;
  wedding.zur = zur;
  const br = createPerson({
    shirt: '#fbfbf8',
    jacket: '#fbfbf8',
    pants: '#fbfbf8',
    hairc: '#3b2a1d',
    toon: 'y_abla',
    model: true,
    gender: 'f',
  });
  scene.remove(br);
  const sk = new THREE.Mesh(
    new THREE.ConeGeometry(.55, 1, 16),
    new THREE.MeshStandardMaterial({ color: linearColor('#fbfbf8'), roughness: .6 })
  );
  sk.position.y = .55;
  propHolder(br).add(sk);
  const vl = new THREE.Mesh(
    new THREE.ConeGeometry(.22, .5, 12),
    new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .6 })
  );
  vl.position.y = 1.95;
  if (br.userData.rig && br.userData.rig.toon) {
    vl.scale.setScalar(1.5);
    vl.position.set(0, 1.98, -.15);
  }
  propHolder(br).add(vl);
  br.position.set(sx - 3.6, 0, z + .5);
  br.rotation.y = -Math.PI / 2;
  g.add(br);
  const gr = createPerson({
    shirt: '#fbfbf8',
    jacket: '#141414',
    pants: '#141414',
    hairc: '#111',
    toon: 'y_memur',
    model: true,
    gender: 'm',
  });
  scene.remove(gr);
  gr.position.set(sx - 3.6, 0, z - .5);
  gr.rotation.y = -Math.PI / 2;
  g.add(gr);
  wedding.couple = { x: sx - 3.6, z };
  // masalar ve misafirler
  for (const sd of [-1, 1]) {
    for (let x = xa + 2; x < sx - 7; x += 4.5) {
      if (Math.abs(x - (cx - 3)) < 5.5) continue;
      const zc = z + sd * 2.9;
      const t = new THREE.Mesh(
        new THREE.CylinderGeometry(.75, .75, .78, 14),
        new THREE.MeshStandardMaterial({ color: linearColor('#f4f1ea'), roughness: .8 })
      );
      t.position.set(x, .39, zc);
      g.add(t);
      wedding.cols.push(
        addColliderReturn({ x0: x - .8, x1: x + .8, z0: zc - .8, z1: zc + .8, h: .8, kind: 'table', off: true })
      );
      for (const a of [0, Math.PI]) {
        const gu = createPerson(
          random() < .5
            ? { scarf: randomPick(['#8a3a4a', '#4a5a8a', '#c9a43a']), model: true }
            : { jacket: randomPick(['#2a2a2a', '#4a3f33']), model: true }
        );
        scene.remove(gu);
        applySittingPose(gu);
        gu.position.set(x + Math.sin(a + .6) * 1.45, .05, zc + Math.cos(a + .6) * 1.45);
        gu.rotation.y = a + .6 + Math.PI;
        g.add(gu);
      }
    }
  }
  // ışık zinciri
  const lp = [], bulbs = [];
  for (let i = 0; i < 7; i++) {
    const x0 = xa + i * (xb - xa) / 7, x1 = x0 + (xb - xa) / 7;
    const z0 = z + (i % 2 ? -1 : 1) * (e.r.w / 2 + 2.6), z1 = z - (i % 2 ? -1 : 1) * (e.r.w / 2 + 2.6);
    for (let k = 0; k <= 12; k++) {
      const t = k / 12;
      const x = x0 + (x1 - x0) * t, zz2 = z0 + (z1 - z0) * t, y = 5.6 - Math.sin(t * Math.PI) * .8;
      lp.push(new THREE.Vector3(x, y, zz2));
      if (k > 0) lp.push(new THREE.Vector3(x, y, zz2));
      if (k % 1 === 0) bulbs.push([x, y - .08, zz2]);
    }
    lp.pop();
  }
  const lg = new THREE.BufferGeometry().setFromPoints(lp);
  g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x222222 })));
  const bi = new THREE.InstancedMesh(
    new THREE.SphereGeometry(.07, 6, 4),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    bulbs.length
  );
  const o = new THREE.Object3D();
  bulbs.forEach((b, i) => {
    o.position.set(b[0], b[1], b[2]);
    o.updateMatrix();
    bi.setMatrixAt(i, o.matrix);
    bi.setColorAt(i, new THREE.Color(randomPick([0xffd27a, 0xff6a6a, 0x7ad2ff, 0x9aff8a, 0xffffff])));
  });
  g.add(bi);
  wedding.bulbs = bi;
  // halaycılar
  for (let i = 0; i < 11; i++) {
    const d = createPerson(
      i === 0
        ? { shirt: '#c0392b', mustache: true, model: true, gender: 'm' }
        : random() < .5
          ? { scarf: randomPick(['#8a3a4a', '#4a5a8a', '#c9a43a', '#2f5f4f']), model: true }
        : { shirt: randomPick(['#f4f4f4', '#2b3a52', '#7a3b2e']), model: true }
    );
    scene.remove(d);
    g.add(d);
    wedding.dancers.push(d);
    if (i === 0) {
      const hk = new THREE.Mesh(
        new THREE.PlaneGeometry(.3, .3),
        new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
      );
      hk.position.y = -.75;
      if (!(d.userData.rig && attachToRightHand(d, hk, -.12))) d.userData.armR.add(hk);
    }
  }
  g.visible = false;
  scene.add(g);
  wedding.g = g;
  wedding.lamp.position.set(cx, 5, z);
}

export let danceRotation = 0;

export function weddingTick(dt) {
  if (!wedding.e) return;
  const open = isEventActive(eventDefs[1]);
  const d = Math.hypot(((wedding.cx != null) ? wedding.cx : wedding.e.A.x) - player.x, wedding.e.r.c - player.z);
  if (open && !wedding.built && d < 260) buildWedding();
  if (!wedding.built) return;
  if (open !== wedding.open) {
    wedding.open = open;
    wedding.g.visible = open;
    wedding.cols.forEach(c => c.off = !open);
    wedding.lamp.intensity = 0;
  }
  if (!open) return;
  for (let i = aiCars.length - 1; i >= 0; i--) {
    if (aiCars[i].e === wedding.e && !aiCars[i].chase) {
      scene.remove(aiCars[i].m);
      aiCars.splice(i, 1);
    }
  }
  const nk = nightFactor();
  wedding.lamp.intensity = nk * 1.6;
  wedding.bulbs.material.color.setScalar(.5 + nk * .8);
  danceRotation += dt * .35;
  const cx = wedding.cx - 3, cz = wedding.cz, R_ = 3.1, N = wedding.dancers.length;
  const tt = performance.now() / 1000;
  wedding.dancers.forEach((m, i) => {
    const a = danceRotation + i * (Math.PI * 1.55 / N);
    m.position.set(cx + Math.sin(a) * R_, .05 + Math.abs(Math.sin(tt * 4.6 + i)) * .06, cz + Math.cos(a) * R_);
    m.rotation.y = Math.atan2(cx - m.position.x, cz - m.position.z) + Math.PI / 2 * .5;
    const u = m.userData;
    if (u.rig) {
      animateWalk(m, tt * 4.6 + i * .3, .5);
      return;
    }
    const st = Math.sin(tt * 4.6 + i * .3);
    u.legL.rotation.x = st * .35;
    u.legR.rotation.x = -st * .35;
    if (i === 0) {
      u.armR.rotation.x = -2.7 + Math.sin(tt * 6) * .3;
      u.armL.rotation.x = -1.1;
      u.armL.rotation.z = .8;
    } else {
      u.armL.rotation.x = u.armR.rotation.x = -1.05;
      u.armL.rotation.z = .85;
      u.armR.rotation.z = -.85;
    }
  });
  wedding.dav.userData.armR.rotation.x = -1.2 + Math.max(0, Math.sin(tt * 14)) * .6;
  wedding.dav.userData.armL.rotation.x = -1.2 + Math.max(0, Math.sin(tt * 14 + 1.5)) * .4;
  if (player.danceT > 0) {
    player.danceT -= dt;
    const a = danceRotation - .45;
    player.x = cx + Math.sin(a) * R_;
    player.z = cz + Math.cos(a) * R_;
    player.m.position.set(player.x, .05, player.z);
    player.m.rotation.y = Math.atan2(cx - player.x, cz - player.z) + Math.PI / 4;
    const st = Math.sin(tt * 4.6);
    const u = player.m.userData;
    if (u.rig) animateWalk(player.m, tt * 4.6, .5);
    u.legL.rotation.x = st * .35;
    u.legR.rotation.x = -st * .35;
    u.armL.rotation.x = u.armR.rotation.x = -1.05;
    u.armL.rotation.z = .85;
    u.armR.rotation.z = -.85;
    setCameraYaw(cameraYaw + (dt * .25));
    if (player.danceT <= 0) {
      u.armL.rotation.z = u.armR.rotation.z = 0;
      animateWalk(player.m, 0, 0);
      toast('Halay bitti', 'Ayakların yoruldu ama gönlün şen');
    }
  }
  // davul zurna
  if (audioCtx) {
    if (!wedding.bus) {
      wedding.bus = audioCtx.createGain();
      wedding.bus.gain.value = 0;
      wedding.bus.connect(masterGain);
    }
    const k = Math.max(0, 1 - d / 170);
    wedding.bus.gain.setTargetAtTime(
      Math.pow(k, 1.5) * settings.mus * 1.1 * (player.inside ? .25 : 1) * (isPaused ? 0 : 1),
      audioCtx.currentTime,
      .3
    );
    if (k > 0) {
      const t = audioCtx.currentTime, sd = 60 / 138 / 4;
      if (wedding.music.next < t) wedding.music.next = t + .05;
      let n = 0;
      while (wedding.music.next < t + .2 && n < 10) {
        zurnaStep(wedding.music.step, wedding.music.next);
        wedding.music.next += sd;
        wedding.music.step++;
        n++;
      }
    }
  }
}

export const zurnaScale = [62, 63, 66, 67, 69, 70, 72, 74];
export let zurnaNote = 4;

export function zurnaStep(stp, t) {
  const B = wedding.bus;
  const s = stp % 16;
  if (s === 0 || s === 6 || s === 8 || (s === 14 && random() < .5)) drums.dum(t, 1.1, B);
  if (s === 4 || s === 12) drums.tek(t, 1, B);
  if (s % 2 === 1 && random() < .35) drums.ka(t, .6, B);
  if (s % 2 === 0) {
    zurnaNote = Math.max(
      0,
      Math.min(zurnaScale.length - 1, zurnaNote + (random() < .5 ? -1 : 1) * (random() < .75 ? 1 : 2))
    );
    if (stp % 64 >= 56) zurnaNote = Math.max(0, zurnaNote - 1);
    const f = midiToFreq(zurnaScale[zurnaNote] + 12);
    const o = audioCtx.createOscillator(), o2 = audioCtx.createOscillator();
    o.type = 'sawtooth';
    o2.type = 'square';
    o.frequency.value = f;
    o2.frequency.value = f * 1.003;
    const lfo = audioCtx.createOscillator();
    lfo.frequency.value = 6.5;
    const lg = audioCtx.createGain();
    lg.gain.value = f * .012;
    lfo.connect(lg);
    lg.connect(o.frequency);
    lg.connect(o2.frequency);
    const fl = audioCtx.createBiquadFilter();
    fl.type = 'bandpass';
    fl.frequency.value = 1800;
    fl.Q.value = 1.2;
    const g = envelopeGain(t, .01, .05, 60 / 138 / 4 * 1.9);
    o.connect(fl);
    o2.connect(fl);
    fl.connect(g).connect(B);
    o.start(t);
    o2.start(t);
    lfo.start(t);
    const e = t + .3;
    o.stop(e);
    o2.stop(e);
    lfo.stop(e);
  }
}

export function isNearHalay() {
  return wedding.open && Math.hypot(wedding.cx - 3 - player.x, wedding.cz - player.z) < 6.5;
}
export function isNearCouple() {
  return wedding.open && wedding.couple && Math.hypot(wedding.couple.x - player.x, wedding.couple.z - player.z) < 3;
}
