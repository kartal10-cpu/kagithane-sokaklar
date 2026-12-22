// Ara sahneler ve konuşma kamerası.
import * as THREE from 'three';
import { byId } from '../core/utils.js';
import { camera, scene, skyDome } from '../core/renderer.js';
import { cityX, cityZ } from '../world/layout.js';
import { places } from '../world/cityBuild.js';
import { obstacleAt } from '../world/collision.js';
import { npcs, player } from '../core/state.js';
import { dialogue } from '../ui/dialogue.js';
import { findShop } from '../npc/npcs.js';
import { chapterKey } from './story.js';

// ---------- ARA SAHNELER ----------
export const cutscene = { on: false };

export function playCutscene(shots, onEnd) {
  if (!shots || !shots.length) {
    onEnd && onEnd();
    return;
  }
  cutscene.on = true;
  cutscene.shots = shots;
  cutscene.i = 0;
  cutscene.t = 0;
  cutscene.onEnd = onEnd;
  document.body.classList.add('cine');
}

export function cutsceneTick(dt) {
  const s = cutscene.shots[cutscene.i];
  cutscene.t += dt;
  const k = Math.min(1, cutscene.t / s.dur);
  const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const f = s.from(), to = s.to ? s.to() : f, l = s.look(), l2 = s.look2 ? s.look2() : l;
  camera.position.set(f[0] + (to[0] - f[0]) * e, f[1] + (to[1] - f[1]) * e, f[2] + (to[2] - f[2]) * e);
  camera.lookAt(l[0] + (l2[0] - l[0]) * e, l[1] + (l2[1] - l[1]) * e, l[2] + (l2[2] - l[2]) * e);
  skyDome.position.set(camera.position.x, 0, camera.position.z);
  scene.fog.near = Math.max(scene.fog.near, 300);
  scene.fog.far = Math.max(scene.fog.far, 1700);
  byId('cineTxt').textContent = s.text || '';
  if (k >= 1) {
    cutscene.i++;
    cutscene.t = 0;
    if (cutscene.i >= cutscene.shots.length) endCutscene();
  }
}

export function endCutscene() {
  if (!cutscene.on) return;
  cutscene.on = false;
  document.body.classList.remove('cine');
  byId('cineTxt').textContent = '';
  const f = cutscene.onEnd;
  cutscene.onEnd = null;
  if (f) f();
}

export const shopCameraShot = (id, dist, h, side, text, dur) => {
  return {
    from: () => {
      const s = findShop(id);
      return [s.fx + s.nx * dist * 1.6 - s.nz * side * dist, h * 1.8, s.fz + s.nz * dist * 1.6 + s.nx * side * dist];
    },
    to: () => {
      const s = findShop(id);
      return [s.fx + s.nx * dist - s.nz * side * dist * .3, h, s.fz + s.nz * dist + s.nx * side * dist * .3];
    },
    look: () => {
      const s = findShop(id);
      return [s.fx, 2.4, s.fz];
    },
    dur: dur || 5,
    text,
  };
};
export const chapterCutscenes = {
  donus: () => [
    {
      from: () => [cityX(-120), 210, cityZ(720)],
      to: () => [cityX(160), 140, cityZ(420)],
      look: () => [cityX(0), 0, cityZ(0)],
      look2: () => [cityX(0), 0, cityZ(100)],
      dur: 6,
      text: 'Kağıthane. Bir İstanbul mahallesi: kahve, çarşı, sanayi… ve bitmeyen dertler.',
    },
    {
      from: () => [places.prison.x + 34, 16, places.prison.z + 26],
      to: () => [places.prison.x + 16, 6, places.prison.z + 12],
      look: () => [places.prison.x - 3, 3, places.prison.z],
      dur: 4.5,
      text: 'Şehrin kenarında bir kapı. Beş yıldır hep içeriden bakıyordu.',
    },
    {
      from: () => [player.x + 9, 3.4, player.z + 7],
      to: () => [player.x + 4.5, 2.2, player.z + 3],
      look: () => [player.x, 1.6, player.z],
      dur: 4,
      text: 'Burak bugün çıktı.',
    },
  ],
  taksit: () => [shopCameraShot('derya', 18, 6, 1, 'Çarşı. Derya\'nın Çay Ocağı\'nda su kaynıyor, sabır da.', 5)],
  motor: () => [shopCameraShot('rifat', 22, 9, 1, 'Sanayi. Köşede bir motosiklet yatıyor. Emekli olmuş gibi.', 5.5)],
  yaka: () => [shopCameraShot('jilet', 22, 8, -1, 'Nurtepe. Gökhan\'ın çetesinin karargâhı. Gürültü var, tabela yok.', 5.5)],
  koli: () => [shopCameraShot('emekli', 20, 7, 1, 'Emekliler Kahvesi. Masada bir çay, bir makbuz, bir koli. Çay soğuyor.', 5)],
  mac: () => [
    {
      from: () => [places.pitch.x + 48, 26, places.pitch.z + 40],
      to: () => [places.pitch.x + 26, 11, places.pitch.z + 24],
      look: () => [places.pitch.x, 1, places.pitch.z],
      dur: 5.5,
      text: 'Emniyetevler. Bu akşam burada tarih yazılacak. Ya da birinin beli tutulacak.',
    },
  ],
};

export function playChapterCutscene(i) {
  const f = chapterCutscenes[chapterKey(i)];
  if (f) playCutscene(f());
}

// konuşma kamerası
export let dialogCamState = { n: null };

export function dialogCamera(dt) {
  for (const id in npcs) {
    const sp = npcs[id].m.children.find(c => c.isSprite);
    if (sp) sp.visible = !dialogue.open;
  }
  if (!dialogue.open || player.inside || player.car || !dialogue.cur) return;
  const nm = dialogue.cur.w && dialogue.cur.w.includes(' · ')
    ? dialogue.cur.w.split(' · ')[0]
    : (dialogue.cur.w || dialogue.cur.who);
  let n = null;
  for (const id in npcs) {
    const q = npcs[id];
    if (q.name === nm && q.m.visible) {
      n = q;
      break;
    }
  }
  if (n) {
    dialogCamState.n = n;
  } else if (nm === 'Burak' && dialogCamState.n) {
    n = dialogCamState.n;
  } else {
    return;
  }
  const d = Math.hypot(n.x - player.x, n.z - player.z);
  if (d > 7) return;
  let vx = n.x - player.x, vz = n.z - player.z;
  const l = Math.hypot(vx, vz) || 1;
  vx /= l;
  vz /= l;
  const px = -vz, pz = vx;
  const spk = nm === 'Burak';
  const A = spk
    ? [n.x + vx * 2.4 + px * 1.3, n.z + vz * 2.4 + pz * 1.3]
    : [player.x - vx * 2.4 + px * 1.3, player.z - vz * 2.4 + pz * 1.3],
    B = spk
      ? [n.x + vx * 2.4 - px * 1.3, n.z + vz * 2.4 - pz * 1.3]
      : [player.x - vx * 2.4 - px * 1.3, player.z - vz * 2.4 - pz * 1.3],
    Cc = [(player.x + n.x) / 2 + px * 3.4, (player.z + n.z) / 2 + pz * 3.4],
    D = [(player.x + n.x) / 2 - px * 3.4, (player.z + n.z) / 2 - pz * 3.4];
  const tgx = spk ? player.x : n.x, tgz = spk ? player.z : n.z;
  let pos = null;
  for (const c of [A, B, Cc, D]) {
    if (!obstacleAt(c[0], c[1], .3, 1.9, true) && !obstacleAt((c[0] + tgx) / 2, (c[1] + tgz) / 2, .1, 1.8, true)) {
      pos = c;
      break;
    }
  }
  if (!pos) return;
  const hs = spk ? 1.6 : 1.55 * n.m.scale.y + .05;
  const tgt = spk ? [player.x, hs, player.z] : [n.x, hs, n.z];
  const w = new THREE.Vector3(pos[0], Math.max(1.55, hs + .3), pos[1]);
  camera.position.lerp(w, Math.min(1, dt * 4));
  camera.lookAt(tgt[0], tgt[1], tgt[2]);
}
