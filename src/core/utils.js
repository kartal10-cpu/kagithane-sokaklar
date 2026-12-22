// Küçük yardımcılar: sayfadan öğe bulma, rastgele sayı üretme, renk ve açı hesapları.
import * as THREE from 'three';

export const byId = id => document.getElementById(id);
// ---------------- RNG / helpers ----------------
export let rngSeed = 1337;
export const seededRandom = () => {
  rngSeed |= 0;
  rngSeed = rngSeed + 0x6D2B79F5 | 0;
  let t = Math.imul(rngSeed ^ rngSeed >>> 15, 1 | rngSeed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
export const seededRange = (a, b) => a + seededRandom() * (b - a),
  seededInt = (a, b) => Math.floor(seededRange(a, b + 1)),
  seededPick = a => a[Math.floor(seededRandom() * a.length)];
export const random = Math.random, randomPick = a => a[Math.floor(random() * a.length)];
export const linearColor = h => new THREE.Color(h).convertSRGBToLinear();
export const angleDiff = (a, b) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};
export const escapeHtml = s => String(s).replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));
