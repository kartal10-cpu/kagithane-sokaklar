// Bölüm 12: Yahya Kemal'deki gizli şantiye. Çevresi kapalı arsa, iki bekçi (fenerli) ve çekilecek 3 fotoğraf.
// Hikâyede adımın "site": true (fotoğraf görevi) ya da "showSite": true (sadece görünsün) olması yeter.
import * as THREE from 'three';
import { byId, linearColor } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { GeometryBuilder } from '../world/geometry.js';
import { addCollider, signTexture, trees } from '../world/cityBuild.js';
import { hideTreesInArea } from '../world/streetProps.js';
import { obstacleAt } from '../world/collision.js';
import { createPerson, animateWalk } from '../world/models.js';
import { player, clockMinutes, setClockMinutes } from '../core/state.js';
import { storyFlags, fadeThen, toast, dialogue } from '../ui/dialogue.js';
import { currentStep } from './story.js';
import { cutscene } from './cutscenes.js';
import { enterOrExitCar } from '../core/input.js';

// Boş arsa (şehirde binasız tek geniş alan). Kapısı güneyde, kaldırıma bakar.
const X0 = 79, X1 = 107, Z0 = -219, Z1 = -204;
const GATE = { x: 93, z: -204 };          // kapı boşluğunun ortası
const OUTSIDE = { x: 93, z: -199.5 };     // yakalanınca dönülen yer
const VIEW = 7.5, HALF_ANGLE = .5;        // bekçi fenerinin boyu (m) ve yarı açısı (radyan)

export const nightSite = { built: false, on: false, taken: [], busy: false, guards: [], colliders: [], group: null };
// Fotoğrafı çekilecek üç nokta
export const sitePhotos = [
  { x: 85, z: -211, name: 'kanal çukuru' },
  { x: 102, z: -215, name: 'dev borular' },
  { x: 92, z: -216.5, name: 'su pompası' },
];
// Bekçilerin turu: noktalar sırayla gezilir, sonra başa dönülür
const patrols = [
  [[82, -206], [98.5, -206], [98.5, -210], [98.5, -206]],
  [[98, -213.5], [91, -213.5], [91, -215.8], [98, -215.8]],
];

const siteCenter = { x: (X0 + X1) / 2, z: (Z0 + Z1) / 2 };
export function siteTarget() {
  const inside = player.x > X0 && player.x < X1 && player.z > Z0 && player.z < Z1;
  if (!inside) return GATE;
  return sitePhotos.find((p, i) => !nightSite.taken.includes(i)) || null;
}

function buildNightSite() {
  nightSite.built = true;
  const g = nightSite.group = new THREE.Group();
  hideTreesInArea(trees, X0 - 1, X1 + 1, Z0 - 1, Z1 + 1);
  const gb = new GeometryBuilder();
  const box = (x0, y0, z0, x1, y1, z1, color) => gb.box(x0, y0, z0, x1, y1, z1, linearColor(color));
  // görünen kutunun aynısı çarpma da yapar; şantiye gizliyken "off" ile kapatılır
  const solid = (x0, y0, z0, x1, y1, z1, color, kind = 'fence') => {
    box(x0, y0, z0, x1, y1, z1, color);
    const c = { x0, x1, z0, z1, h: y1, kind, off: true };
    addCollider(c); nightSite.colliders.push(c);
  };
  // lacivert branda çit, güneyde 4 m kapı
  const blue = '#22384f';
  solid(X0, 0, Z0 - .1, X1, 2.3, Z0 + .1, blue);
  solid(X0 - .1, 0, Z0, X0 + .1, 2.3, Z1, blue);
  solid(X1 - .1, 0, Z0, X1 + .1, 2.3, Z1, blue);
  solid(X0, 0, Z1 - .1, GATE.x - 2, 2.3, Z1 + .1, blue);
  solid(GATE.x + 2, 0, Z1 - .1, X1, 2.3, Z1 + .1, blue);
  // çamur zemin ve kanal çukuru (koyu şerit)
  box(X0, .17, Z0, X1, .2, Z1, '#5b4a38');
  box(81, .2, -214.5, 84, .22, -209, '#17110c');
  // toprak yığınları: bekçiden saklanma yerleri
  for (const [x, z, w, h] of [[87.5, -209.5, 1.6, 1.7], [93, -211.5, 1.8, 1.8], [88.5, -214.5, 1.4, 1.6]]) {
    solid(x - w, 0, z - .9, x + w, h * .6, z + .9, '#6d583f', 'prop');
    box(x - w * .6, h * .6, z - .6, x + w * .6, h, z + .6, '#77624a');
  }
  // sarı kepçe
  solid(100, .2, -208.5, 103.6, 1.1, -206.4, '#2b2b2b', 'prop');
  box(100.2, 1.1, -208.4, 103.2, 2.1, -206.5, '#e0a51e');
  box(101.8, 2.1, -208.2, 103.1, 3.2, -206.7, '#2a3a44');
  box(99.2, 1.8, -207.7, 100.4, 3.6, -207.2, '#e0a51e');
  box(97.9, 3.2, -207.7, 99.6, 3.6, -207.2, '#e0a51e');
  box(97.6, 1.9, -208.1, 98.3, 3.3, -206.8, '#8a8a8a');
  // pompa ve hortumu
  solid(91.2, .2, -218.4, 92.8, 1.3, -217.6, '#b03a2e', 'prop');
  box(92.8, .2, -218.2, 98, .45, -217.9, '#1d1d1d');
  const body = gb.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }));
  body.castShadow = body.receiveShadow = true; g.add(body);
  // dev beton borular
  const pipe = new THREE.CylinderGeometry(.75, .75, 5, 18, 1, true);
  const concrete = new THREE.MeshStandardMaterial({ color: linearColor('#a7a49c'), roughness: .9, side: THREE.DoubleSide });
  for (const [z, y] of [[-217.6, .95], [-216.1, .95], [-216.85, 2.25]]) {
    const m = new THREE.Mesh(pipe, concrete); m.rotation.z = Math.PI / 2; m.position.set(103, y, z); m.castShadow = true; g.add(m);
  }
  const pipes = { x0: 100.5, x1: 105.5, z0: -218.4, z1: -215.6, h: 3, kind: 'prop', off: true };
  addCollider(pipes); nightSite.colliders.push(pipes);
  // kapının yanındaki levha
  const [tx] = signTexture('İNŞAAT ALANI · GİRMEK YASAK', '#8c1f17');
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, .8), new THREE.MeshBasicMaterial({ map: tx }));
  sign.position.set(GATE.x + 5, 1.5, Z1 + .13); g.add(sign);
  // bekçiler ve yerdeki fener ışığı (gerçek ışık değil: ışık sayısı değişirse oyun donar)
  const beamShape = new THREE.CircleGeometry(VIEW, 20, Math.PI / 2 - HALF_ANGLE, HALF_ANGLE * 2);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide });
  for (const path of patrols) {
    const m = createPerson({ shirt: '#1f2a36', jacket: '#1f2a36', pants: '#1a1a1a', cap: '#111', template: 'joe', toon: 'y_sakalli', model: true });
    const beam = new THREE.Mesh(beamShape, beamMat); beam.rotation.x = -Math.PI / 2; beam.rotation.order = 'YXZ';
    scene.remove(m); g.add(m, beam);
    nightSite.guards.push({ m, beam, path, i: 1, x: path[0][0], z: path[0][1], h: 0, wait: 0, ph: 0 });
  }
}

function showSite(on) {
  if (nightSite.on === on) return;
  if (on && !nightSite.built) buildNightSite();
  nightSite.on = on;
  for (const c of nightSite.colliders) c.off = !on;
  if (on) scene.add(nightSite.group); else scene.remove(nightSite.group);
}

// Bekçi oyuncuyu görüyor mu: fenerin içinde ve arada yığın/boru yoksa; burnunun dibindeyse her yönden.
export function guardSees(guard, x, z) {
  const dx = x - guard.x, dz = z - guard.z, d = Math.hypot(dx, dz);
  if (d > VIEW) return false;
  if (d > 1.3) {
    let a = Math.atan2(dx, dz) - guard.h; a = Math.atan2(Math.sin(a), Math.cos(a));
    if (Math.abs(a) > HALF_ANGLE) return false;
  }
  for (let k = .15; k < .95; k += .1) if (obstacleAt(guard.x + dx * k, guard.z + dz * k, .05, .8)) return false;
  return true;
}

function caught() {
  nightSite.busy = true;
  storyFlags.yakalandi = true;
  fadeThen('Bekçi seni gördü! Dışarı atıldın…', () => {
    if (player.car) { player.car.v = 0; enterOrExitCar(); }
    player.x = OUTSIDE.x; player.z = OUTSIDE.z; nightSite.busy = false;
    toast('Yakalandın', nightSite.taken.length ? 'Çektiğin fotoğraflar duruyor, tekrar dene' : 'Fenerin ışığına girme, yığınların arkasına saklan');
  });
}

const missionOn = () => { const st = currentStep(); return !!(st && st.site) && nightSite.on && !nightSite.busy; };
const nearPhoto = () => player.car ? -1 : sitePhotos.findIndex((p, i) => !nightSite.taken.includes(i) && Math.hypot(p.x - player.x, p.z - player.z) < 2.6);
export function sitePrompt() {
  if (!missionOn()) return '';
  const i = nearPhoto();
  return i < 0 ? '' : '<kbd>E</kbd>Fotoğraf çek: ' + sitePhotos[i].name;
}
export function siteInteract() {
  if (!missionOn()) return false;
  const i = nearPhoto(); if (i < 0) return false;
  nightSite.taken.push(i);
  const left = sitePhotos.length - nightSite.taken.length;
  toast('Fotoğraf çekildi: ' + sitePhotos[i].name, left ? 'Kalan: ' + left : 'Hepsi tamam!');
  if (!left) { nightSite.busy = true; const st = currentStep(); setTimeout(() => { nightSite.busy = false; nightSite.taken = []; st.act(); }, 900); }
  return true;
}

export function nightSiteTick(dt) {
  const st = currentStep();
  const d = Math.hypot(siteCenter.x - player.x, siteCenter.z - player.z);
  if (st && (st.site || st.showSite)) showSite(true);
  else if (nightSite.on && (d > 90 || player.inside)) showSite(false); // gözünün önünde yok olmasın
  if (!nightSite.on || player.inside) return;
  for (const n of nightSite.guards) {
    const [tx, tz] = n.path[n.i]; const dx = tx - n.x, dz = tz - n.z, l = Math.hypot(dx, dz);
    let want = n.h;
    if (l < .15) { n.wait += dt; animateWalk(n.m, 0, 0); if (n.wait > 1.6) { n.wait = 0; n.i = (n.i + 1) % n.path.length; } }
    else {
      want = Math.atan2(dx, dz);
      const turn = Math.atan2(Math.sin(want - n.h), Math.cos(want - n.h));
      n.h += Math.sign(turn) * Math.min(Math.abs(turn), 2.4 * dt);
      if (Math.abs(turn) < .3) { const s = Math.min(1.5 * dt, l); n.x += dx / l * s; n.z += dz / l * s; n.ph += dt * 6.5; animateWalk(n.m, n.ph, .55); }
      else animateWalk(n.m, 0, 0);
    }
    n.m.position.set(n.x, .2, n.z); n.m.rotation.y = n.h;
    n.beam.position.set(n.x, .26, n.z); n.beam.rotation.y = n.h + Math.PI;
  }
  if (!missionOn() || dialogue.open || cutscene.on || byId('card').style.display === 'flex') return;
  // Gündüz gelinirse gece olana kadar beklenir
  const h = (clockMinutes / 60) % 24;
  if (d < 32 && h >= 6 && h < 20.5) {
    nightSite.busy = true;
    fadeThen('Havanın kararmasını bekledin…', () => { setClockMinutes(Math.floor(clockMinutes / 1440) * 1440 + 22.5 * 60); nightSite.busy = false; });
    return;
  }
  if (nightSite.guards.some(n => guardSees(n, player.x, player.z))) caught();
}
