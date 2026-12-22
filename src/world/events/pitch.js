// Halı saha: saha, skor tabelası, seyirci.
import * as THREE from 'three';
import { linearColor, randomPick, random } from '../../core/utils.js';
import { scene } from '../../core/renderer.js';
import { makeCanvas } from '../textures.js';
import { GeometryBuilder } from '../geometry.js';
import { places, trees, addCollider, signTexture } from '../cityBuild.js';
import { hideTreesInArea } from '../streetProps.js';
import { createPerson, animateWalk } from '../models.js';
import { player } from '../../core/state.js';
import { toast } from '../../ui/dialogue.js';
import { nightFactor } from '../../npc/population.js';
import { keysDown, runToggle } from '../../core/input.js';
import { randomRange } from '../../core/periodic.js';
import { audioCtx, ambienceBus, whiteNoise, sfxBus, playTone } from '../../systems/audio.js';
import { weather } from '../weather.js';
import { isPitchOpen, isStoryPitch } from './calendar.js';

// ---------- halı saha ----------
export const pitch = { built: false, players: [], score: [0, 0], ball: null };
// Işık hep sahnede durur (kullanılmazken gücü 0): ışık sayısı değişirse ekran kartı bütün programları baştan derler ve oyun donar.
pitch.light = new THREE.PointLight(0xfff4e0, 0, 70, 1.2);
scene.add(pitch.light);
export function hideTreesIn(x0, x1, z0, z1) { hideTreesInArea(trees, x0, x1, z0, z1); }

export function buildPitch() {
  if (pitch.built || !places.park) return;
  pitch.built = true;
  const cx = places.park.x, cz = places.park.z + 32, W = 44, D = 26;
  /* göletin güneyinde (park dar) */ pitch.cx = cx;
  pitch.cz = cz;
  pitch.W = W;
  pitch.D = D;
  hideTreesIn(cx - W / 2 - 4, cx + W / 2 + 4, cz - D / 2 - 4, cz + D / 2 + 4);
  const tx = new THREE.CanvasTexture(makeCanvas(704, 416, (c, w, h) => {
      for (let i = 0; i < 11; i++) {
        c.fillStyle = i % 2 ? '#3f8a3a' : '#4a9a42';
        c.fillRect(i * w / 11, 0, w / 11 + 1, h);
      }
      c.strokeStyle = '#f4f4f4';
      c.lineWidth = 5;
      const m = 16;
      c.strokeRect(m, m, w - 2 * m, h - 2 * m);
      c.beginPath();
      c.moveTo(w / 2, m);
      c.lineTo(w / 2, h - m);
      c.stroke();
      c.beginPath();
      c.arc(w / 2, h / 2, 52, 0, 7);
      c.stroke();
      c.strokeRect(m, h / 2 - 80, 72, 160);
      c.strokeRect(w - m - 72, h / 2 - 80, 72, 160);
      c.fillStyle = '#f4f4f4';
      c.beginPath();
      c.arc(w / 2, h / 2, 5, 0, 7);
      c.fill();
    }));
  tx.colorSpace = THREE.SRGBColorSpace;
  const turf = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({ map: tx, roughness: .95 })
  );
  turf.rotation.x = -Math.PI / 2;
  turf.position.set(cx, .24, cz);
  turf.receiveShadow = true;
  scene.add(turf);
  const gb = new GeometryBuilder();
  const wh = linearColor('#f4f4f4');
  for (const s of [-1, 1]) {
    const gx = cx + s * (W / 2 - .6);
    gb.box(gx - .06, .24, cz - 2.5, gx + .06, 2.2, cz - 2.38, wh);
    gb.box(gx - .06, .24, cz + 2.38, gx + .06, 2.2, cz + 2.5, wh);
    gb.box(gx - .06, 2.1, cz - 2.5, gx + .06, 2.22, cz + 2.5, wh);
  }
  const pc = linearColor('#2f5f3a');
  for (let x = -W / 2; x <= W / 2; x += 4) {
    for (const z of [cz - D / 2 - .3, cz + D / 2 + .3]) {
      gb.box(cx + x - .06, 0, z - .06, cx + x + .06, 4, z + .06, pc);
    }
  }
  for (let z = -D / 2; z <= D / 2; z += 4) {
    for (const x of [cx - W / 2 - .3, cx + W / 2 + .3]) {
      gb.box(x - .06, 0, cz + z - .06, x + .06, 4, cz + z + .06, pc);
    }
  }
  for (const [x, z] of [
    [cx - W / 2 - 1, cz - D / 2 - 1],
    [cx + W / 2 + 1, cz - D / 2 - 1],
    [cx - W / 2 - 1, cz + D / 2 + 1],
    [cx + W / 2 + 1, cz + D / 2 + 1],
  ]) {
    gb.box(x - .12, 0, z - .12, x + .12, 8, z + .12, linearColor('#888'));
    gb.box(x - .5, 7.8, z - .3, x + .5, 8.4, z + .3, linearColor('#eee'));
  }
  scene.add(gb.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 })));
  const net = new THREE.MeshBasicMaterial({
    color: 0x1f3a24,
    transparent: true,
    opacity: .28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (const z of [cz - D / 2 - .3, cz + D / 2 + .3]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(W + .6, 4), net);
    p.position.set(cx, 2, z);
    scene.add(p);
  }
  for (const x of [cx - W / 2 - .3, cx + W / 2 + .3]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(D + .6, 4), net);
    p.position.set(x, 2, cz);
    p.rotation.y = Math.PI / 2;
    scene.add(p);
  }
  for (const s of [-1, 1]) {
    const gn = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.1), new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: .25,
        side: THREE.DoubleSide,
        depthWrite: false,
      }));
    gn.position.set(cx + s * (W / 2 - .1), 1.25, cz);
    gn.rotation.y = Math.PI / 2;
    scene.add(gn);
  }
  // çit çarpışması (girişler köşelerde)
  for (const z of [cz - D / 2 - .3, cz + D / 2 + .3]) {
    addCollider({ x0: cx - W / 2 + 3, x1: cx + W / 2 - 3, z0: z - .1, z1: z + .1, h: 4, kind: 'fence' });
  }
  for (const x of [cx - W / 2 - .3, cx + W / 2 + .3]) {
    addCollider({ x0: x - .1, x1: x + .1, z0: cz - D / 2, z1: cz + D / 2, h: 4, kind: 'fence' });
  }
  pitch.ball = new THREE.Mesh(
    new THREE.SphereGeometry(.22, 14, 10),
    new THREE.MeshStandardMaterial({ color: 0xf8f8f8, roughness: .5 })
  );
  pitch.ball.castShadow = true;
  scene.add(pitch.ball);
  pitch.b = { x: cx, z: cz, vx: 0, vz: 0, y: 0, vy: 0 };
  const POS = [[-.45, 0, 'gk'], [-.3, -.3], [-.3, .3], [-.12, -.15], [-.08, .2]];
  for (let t = 0; t < 2; t++) {
    for (let i = 0; i < 5; i++) {
      const gk = i === 0;
      const m = createPerson({
        shirt: gk ? (t ? '#2f8a4c' : '#e0a02a') : (t ? '#1f4e9a' : '#c0392b'),
        pants: t ? '#f4f4f4' : '#1f1f1f',
        model: true,
        gender: 'm',
        player: true,
      });
      m.visible = false;
      const hx = cx + (t ? -1 : 1) * POS[i][0] * W, hz = cz + POS[i][1] * D;
      m.position.set(hx, .24, hz);
      pitch.players.push({ m, t, gk, hx, hz, cd: 0, ph: random() * 6 });
    }
  }
  pitch.light.position.set(cx, 12, cz);
  pitch.board = null;
  updateScoreboard();
}

export function updateScoreboard() {
  if (pitch.board) scene.remove(pitch.board);
  const [t] = signTexture(`KIRMIZI ${pitch.score[0]} – ${pitch.score[1]} MAVİ`, '#1b1b1b');
  const s = new THREE.Mesh(
    new THREE.PlaneGeometry(6, .8),
    new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })
  );
  s.position.set(pitch.cx, 4.6, pitch.cz - pitch.D / 2 - .35);
  pitch.board = s;
  scene.add(s);
}

export function playCheer() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  const s = audioCtx.createBufferSource();
  s.buffer = whiteNoise;
  const fl = audioCtx.createBiquadFilter();
  fl.type = 'bandpass';
  fl.frequency.value = 900;
  fl.Q.value = .6;
  const g = audioCtx.createGain();
  const k = Math.max(0, 1 - Math.hypot(pitch.cx - player.x, pitch.cz - player.z) / 150);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(.25 * k, t + .3);
  g.gain.linearRampToValueAtTime(0, t + 2.4);
  s.connect(fl).connect(g).connect(ambienceBus);
  s.start(t, 0, 2.5);
}

export function pitchTick(dt) {
  if (!places.park) return;
  const d = Math.hypot(places.park.x - player.x, places.park.z + 32 - player.z);
  if (!pitch.built && d < 300) buildPitch();
  if (!pitch.built) return;
  const on = isPitchOpen() && (weather.rain < .6 || isStoryPitch());
  pitch.players.forEach(p => p.m.visible = on && !p.out);
  pitch.light.intensity = on ? nightFactor() * 1.8 : 0;
  if (d > 240) return;
  const b = pitch.b, W = pitch.W, D = pitch.D, cx = pitch.cx, cz = pitch.cz;
  if (pitch.reset > 0) {
    pitch.reset -= dt;
    if (pitch.reset <= 0) {
      b.x = cx;
      b.z = cz;
      b.vx = b.vz = 0;
    }
  }
  // oyuncu topa dokunursa
  if (!player.car && Math.hypot(player.x - b.x, player.z - b.z) < .8) {
    const sp = (keysDown['shift'] || runToggle) ? 14 : 9;
    b.vx = Math.sin(player.h) * sp;
    b.vz = Math.cos(player.h) * sp;
    b.vy = 2;
    if (audioCtx) playTone('sine', 120, audioCtx.currentTime, .002, .25, .08, sfxBus, 60);
  }
  if (on) {
    const tt = performance.now() / 1000;
    const closest = [0, 1].map(t => pitch.players.filter(p => p.t === t && !p.gk).reduce((a, p) =>
      Math.hypot(p.m.position.x - b.x, p.m.position.z - b.z) < Math.hypot(a.m.position.x - b.x, a.m.position.z - b.z)
        ? p
        : a));
    for (const p of pitch.players) {
      if (p.out) continue;
      const m = p.m;
      p.cd -= dt;
      const dir = p.t ? -1 : 1;
      /* hücum yönü: kırmızı sağa, mavi sola (karşı kaleye) */ let tx, tz;
      if (p.gk) {
        tx = p.hx;
        tz = Math.max(cz - 2.3, Math.min(cz + 2.3, b.z));
        if (Math.abs(b.x - p.hx) < 6) {
          tx = p.hx + Math.sign(b.x - p.hx) * Math.min(3, Math.abs(b.x - p.hx));
        }
      } else if (p === closest[p.t]) {
        tx = b.x - dir * .4;
        tz = b.z;
      } else {
        tx = p.hx + (b.x - cx) * .55;
        tz = p.hz + (b.z - cz) * .3;
      }
      const dx = tx - m.position.x, dz = tz - m.position.z, dd = Math.hypot(dx, dz);
      const sp = p.gk ? 3.2 : 4.6;
      if (dd > .2) {
        m.position.x += dx / dd * Math.min(sp * dt, dd);
        m.position.z += dz / dd * Math.min(sp * dt, dd);
        m.rotation.y = Math.atan2(dx, dz);
        p.ph += dt * 11;
        animateWalk(m, p.ph, .75);
      } else {
        animateWalk(m, 0, 0);
        m.rotation.y = Math.atan2(b.x - m.position.x, b.z - m.position.z);
      }
      if (p.cd <= 0 && Math.hypot(m.position.x - b.x, m.position.z - b.z) < .75 && !(pitch.reset > 0)) {
        p.cd = .6;
        const gx = cx + dir * W / 2, gz = cz + randomRange(-2, 2);
        const mate = pitch.players.filter(q =>
          q.t === p.t && q !== p && !q.gk && (q.m.position.x - m.position.x) * dir > 2);
        let ax, az, spd;
        if (Math.abs(gx - m.position.x) < 15 || !mate.length || random() < .35) {
          ax = gx - m.position.x;
          az = gz - m.position.z;
          spd = randomRange(11, 16);
        } else {
          const q = randomPick(mate);
          ax = q.m.position.x - m.position.x;
          az = q.m.position.z - m.position.z;
          spd = randomRange(7, 10);
        }
        const al = Math.hypot(ax, az) || 1;
        b.vx = ax / al * spd + randomRange(-1, 1);
        b.vz = az / al * spd + randomRange(-1, 1);
        b.vy = random() < .3 ? 3 : 0;
        if (audioCtx && d < 80) playTone('sine', 120, audioCtx.currentTime, .002, .2 * (1 - d / 80), .08, sfxBus, 60);
      }
    }
  }
  b.x += b.vx * dt;
  b.z += b.vz * dt;
  b.vy -= 9.8 * dt;
  b.y = Math.max(0, b.y + b.vy * dt);
  if (b.y === 0 && b.vy < 0) b.vy = -b.vy * .4 < .5 ? 0 : -b.vy * .4;
  const fr = Math.pow(.45, dt);
  b.vx *= fr;
  b.vz *= fr;
  if (Math.abs(b.z - cz) > D / 2 - .25) {
    b.z = cz + Math.sign(b.z - cz) * (D / 2 - .25);
    b.vz *= -.6;
  }
  if (Math.abs(b.x - cx) > W / 2 - .3) {
    if (pitch.reset > 0) {
      b.vx = b.vz = 0; /* gol az önce sayıldı: top ortaya dönene kadar kalede bekler, yeniden sayılmaz */
    } else if (Math.abs(b.z - cz) < 2.3 && b.y < 2) {
      const t = b.x > cx ? 0 : 1;
      pitch.score[t]++;
      updateScoreboard();
      playCheer();
      pitch.reset = 2.5;
      b.vx = b.vz = 0;
      toast('GOOOL!', `Kırmızı ${pitch.score[0]} – ${pitch.score[1]} Mavi`);
    } else {
      b.vx *= -.6;
    }
    b.x = cx + Math.sign(b.x - cx) * (W / 2 - .3);
  }
  pitch.ball.position.set(b.x, .46 + b.y, b.z);
  pitch.ball.rotation.x += b.vz * dt * 4;
  pitch.ball.rotation.z -= b.vx * dt * 4;
}
