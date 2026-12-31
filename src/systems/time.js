// Günün saati: gökyüzü renkleri ve ışığın saate göre değişmesi.
import * as THREE from 'three';
import { byId } from '../core/utils.js';
import { hemiLight, renderer, scene, skyUniforms, sunLight } from '../core/renderer.js';
import { updateSkyEnvironment } from '../core/skyEnvironment.js';
import { materials } from '../world/textures.js';
import { facadeTextures } from '../world/baseFacades.js';
import { setShopWindowLight } from '../world/shopWindow.js';
import { apartmentFacadeVariants } from '../world/apartmentFacades.js';
import { setHorizonLight } from '../world/landscape.js';
import { setLampGlow } from '../world/lampGlow.js';
import { places, signMaterials } from '../world/cityBuild.js';
import { npcs, player, clockMinutes } from '../core/state.js';
import { npcOverrides, placeNpc } from '../npc/npcs.js';
import { nightFactor } from '../npc/population.js';
import { dayNamesShort, quality, dayOfWeek, updateShopLights, applyWeatherToTime } from '../game.js';

// ---------------- time of day ----------------
export const skyDay = { top: new THREE.Color(0x3f7cc0), hor: new THREE.Color(0xc4d6e6) },
  skySunset = { top: new THREE.Color(0x3a4a7a), hor: new THREE.Color(0xf0a070) },
  skyNight = { top: new THREE.Color(0x05070f), hor: new THREE.Color(0x1a2236) };
export const tmpTopColor = new THREE.Color(), tmpHorizonColor = new THREE.Color();

export function applyTime() {
  const h = (clockMinutes / 60) % 24;
  const a = (h - 6) / 12 * Math.PI;
  const el = Math.sin(a);
  const nk = nightFactor();
  const dusk = Math.max(0, 1 - Math.abs(el) * 2.6);
  tmpTopColor.copy(skyDay.top).lerp(skySunset.top, dusk * .7).lerp(skyNight.top, nk);
  tmpHorizonColor.copy(skyDay.hor).lerp(skySunset.hor, dusk).lerp(skyNight.hor, nk);
  skyUniforms.top.value.copy(tmpTopColor);
  skyUniforms.hor.value.copy(tmpHorizonColor);
  scene.fog.color.copy(tmpHorizonColor);
  const sd = new THREE.Vector3(-Math.cos(a) * .8, Math.max(.08, el), .45).normalize();
  skyUniforms.sunDir.value.copy(el > -0.1 ? sd : new THREE.Vector3(0, -1, 0));
  places.sunDir = sd;
  sunLight.intensity = Math.pow(Math.max(0, el), .7) * 2.15 + dusk * .35 * (el > -.1 ? 1 : 0);
  sunLight.color.setHSL(.1 - dusk * .035, .62 + dusk * .3, .86 - dusk * .22);
  sunLight.castShadow = el > .03 && quality.sh;
  hemiLight.intensity = (.38 + .56 * (1 - nk)) * .55;
  scene.environmentIntensity = .16 + .62 * (1 - nk);
  skyUniforms.night.value = nk;
  setLampGlow(nk);
  setHorizonLight(tmpHorizonColor, nk);
  updateSkyEnvironment(nk);
  hemiLight.color.copy(new THREE.Color(0xcfe0f6)).lerp(new THREE.Color(0x6277ad), nk);
  for (const k in facadeTextures) facadeTextures[k].emissiveIntensity = nk * 1.1;
  for (const v of apartmentFacadeVariants) v.material.emissiveIntensity = nk * 1.1;
  materials.glass.emissiveIntensity = nk * .3;
  setShopWindowLight(nk);
  materials.lamp.color.copy(new THREE.Color(0x8a8070)).lerp(
    new THREE.Color(0xffe3a0),
    Math.min(1, nk * 1.4 + dusk * .3)
  );
  for (const m of signMaterials) m.emissiveIntensity = .05 + nk * .42;
  places.hlm && (places.hlm.emissiveIntensity = .3 + nk * 2);
  places.tlm && (places.tlm.emissiveIntensity = .3 + nk * 1.5);
  renderer.toneMappingExposure = 1.05 + nk * .35;
  scene.fog.near = (110 - nk * 30) * quality.fog;
  scene.fog.far = (820 - nk * 300) * quality.fog;
  const hh = Math.floor(h), mm = Math.floor(clockMinutes % 60);
  byId('clock').textContent = dayNamesShort[dayOfWeek()] +
    ' ' +
    String(hh).padStart(2, '0') +
    ':' +
    String(mm).padStart(2, '0') +
    (nk > .5 ? ' · gece' : el > .25 ? ' · gündüz' : ' · akşamüstü');
  applyWeatherToTime(nk, el, dusk);
  updateShopLights();
  // NPC schedules
  for (const id in npcs) {
    if (npcOverrides[id]) continue;
    const n = npcs[id];
    const p = n.def.pos(hh);
    if (Math.hypot(p.x - n.x, p.z - n.z) > 4 && Math.hypot(n.x - player.x, n.z - player.z) > 60) placeNpc(id);
  }
}
