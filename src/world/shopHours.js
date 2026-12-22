// Dükkânların açılış-kapanış saatleri, kepenkler ve vitrin ışıkları.
import * as THREE from 'three';
import { scene } from '../core/renderer.js';
import { makeCanvas, canvasTexture } from './textures.js';
import { shops, signMaterials, signs, lotFront } from './cityBuild.js';
import { addMoney, toast } from '../ui/dialogue.js';
import { currentStep } from '../story/story.js';
import { currentJob, setCurrentJob, updateSideJobText } from '../systems/jobs.js';
import { dayIndex, dayOfWeek, formatHour, hourOfDay } from '../systems/calendar.js';

// ---------- dükkân saatleri ----------
export const shopHours = {
  bakkal: [7, 23],
  market: [8, 22],
  berber: [9, 20, [6]],
  kahve: [7, 24],
  kafe: [9, 24],
  restoran: [11, 23],
  tamir: [8, 19, [6]],
  benzin: [0, 24],
  firin: [6, 21],
  eczane: [9, 19, [6]],
  galeri: [9, 19, [6]],
  parca: [8, 19, [6]],
  dukkan: [9, 20, [6]],
  saglik: [8, 17, [5, 6]],
  ofis: [9, 18, [5, 6]],
  depo: [0, 24],
};
export const dutyPharmacy = () => dayIndex() % 2 ? 'sifa' : 'dereecz';

export function isOpen(s) {
  if (!s || s === 'home' || !s.type) return true;
  if (s.type === 'eczane' && s.id === dutyPharmacy()) return true;
  const H = shopHours[s.type] || [9, 20];
  const h = hourOfDay();
  if (H[2] && H[2].includes(dayOfWeek())) return false;
  return h >= H[0] && h < H[1];
}

export function hoursText(s) {
  if (!s || s === 'home') return '';
  if (s.type === 'eczane' && s.id === dutyPharmacy()) return 'Nöbetçi · 24 saat';
  const H = shopHours[s.type] || [9, 20];
  if (H[1] - H[0] >= 24) return '24 saat açık';
  if (isOpen(s)) return 'Açık · kapanış ' + formatHour(H[1]);
  if (H[2] && H[2].includes(dayOfWeek())) return 'Bugün kapalı';
  return 'Kapalı · açılış ' + formatHour(H[0]);
}

export function shopGate(Sh) {
  if (Sh === 'home' || isOpen(Sh)) return true;
  const st = currentStep();
  if (st && (st.enter === Sh.id || st.in === Sh.id)) return true;
  if (currentJob && currentJob.to === Sh) {
    const pay = Math.round(currentJob.pay * .85);
    addMoney(pay);
    toast('Teslimat kapıya bırakıldı', 'Dükkân kapalıydı · ₺ ' + pay);
    setCurrentJob(null);
    updateSideJobText();
    return false;
  }
  toast(Sh.name + ' kapalı', hoursText(Sh));
  return false;
}

export let shutters = null;

export function buildShutters() {
  shutters = [];
  const tx = canvasTexture(makeCanvas(64, 128, (c, w, h) => {
      for (let y = 0; y < h; y += 8) {
        const g = c.createLinearGradient(0, y, 0, y + 8);
        g.addColorStop(0, '#b9bcbf');
        g.addColorStop(.5, '#8d9196');
        g.addColorStop(1, '#6e7276');
        c.fillStyle = g;
        c.fillRect(0, y, w, 8);
      }
    }));
  const mat = new THREE.MeshStandardMaterial({ map: tx, roughness: .55, metalness: .55 });
  for (const s of shops) {
    if (!s.lot || s.lot.ware || s.type === 'benzin' || s.type === 'depo') continue;
    const f = lotFront(s.lot);
    const w = Math.min(f.w - 1, 9);
    let m;
    if (f.nz) {
      const z = f.nz < 0 ? s.lot.z0 : s.lot.z1;
      m = new THREE.Mesh(new THREE.BoxGeometry(w + .1, 2.7, .05), mat);
      m.position.set(f.x, 1.5, z + f.nz * .14);
    } else {
      const x = f.nx < 0 ? s.lot.x0 : s.lot.x1;
      m = new THREE.Mesh(new THREE.BoxGeometry(.05, 2.7, w + .1), mat);
      m.position.set(x + f.nx * .14, 1.5, f.z);
    }
    m.material.map.repeat.set(w / 3, 1);
    m.visible = false;
    scene.add(m);
    shutters.push({ s, m });
  }
}

export function updateShopLights() {
  if (!shutters) return;
  for (let i = 0; i < signs.length; i++) {
    const S_ = signs[i];
    if (S_ && S_.type && !isOpen(S_)) signMaterials[i].emissiveIntensity = .02;
  }
}
