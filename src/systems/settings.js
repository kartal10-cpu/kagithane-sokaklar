// Ayarlar: ses, grafik kalitesi, fare hassasiyeti.
import { reportError } from '../core/errors.js';
import { byId } from '../core/utils.js';
import { setBaseResolution } from '../core/autoResolution.js';
import { isTouch, renderer, resizeRenderer, scene, sunLight } from '../core/renderer.js';
import { interiorScene } from '../world/interiors.js';
import { gameStarted } from '../core/input.js';
import { applyTime } from './time.js';
import { rainParticles, buildPrecipitation, rainCount } from '../game.js';

// ================= AŞAMA A: ayarlar, duraklatma, telefon, GPS =================
export const settings = Object.assign(
  { q: isTouch ? 'dusuk' : 'orta', sens: 1, invY: false, txt: 1, fps: false, mini: true },
  (() => {
    try {
      return JSON.parse(localStorage.getItem('ks_set') || '{}');
    } catch (e) {
      reportError('Ayarlar okunamadı', e);
      return {};
    }
  })()
);

export function saveSettings() {
  try {
    localStorage.setItem('ks_set', JSON.stringify(settings));
  } catch (e) {
    reportError('Ayarlar kaydedilemedi', e);
  }
}

export const qualityLevels = {
  dusuk: { pr: 1, sh: false, sm: 512, fog: .62, pop: .55 },
  orta: { pr: Math.min(devicePixelRatio, 1.25), sh: true, sm: 1024, fog: .85, pop: .8 },
  yuksek: { pr: Math.min(devicePixelRatio, 2), sh: true, sm: 2048, fog: 1, pop: 1 },
};
export let quality = qualityLevels[settings.q] || qualityLevels.orta;

export function applySettings(first) {
  quality = qualityLevels[settings.q] || qualityLevels.orta;
  setBaseResolution(quality.pr);
  resizeRenderer();
  const shChanged = renderer.shadowMap.enabled !== quality.sh;
  renderer.shadowMap.enabled = quality.sh;
  if (sunLight.shadow.mapSize.x !== quality.sm) {
    sunLight.shadow.mapSize.set(quality.sm, quality.sm);
    if (sunLight.shadow.map) {
      sunLight.shadow.map.dispose();
      sunLight.shadow.map = null;
    }
  }
  if (shChanged && !first) {
    for (const sc of [scene, interiorScene]) {
      sc.traverse(o => {
        if (o.material) {
          (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true);
        }
      });
    }
  }
  document.documentElement.style.setProperty('--txt', settings.txt);
  if (
    !first &&
    typeof rainParticles !== 'undefined' &&
    rainParticles &&
    rainCount !== ({ dusuk: 900, orta: 2200, yuksek: 3800 }[settings.q])
  ) buildPrecipitation();
  byId('mini').style.display = settings.mini ? '' : 'none';
  byId('fps').style.display = settings.fps ? 'block' : 'none';
  if (gameStarted) applyTime();
}
