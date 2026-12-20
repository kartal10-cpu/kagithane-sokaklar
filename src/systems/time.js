// Günün saati: gökyüzü renkleri ve ışığın saate göre değişmesi.
import { byId } from '../core/utils.js';
import { hemiLight, renderer, scene, skyUniforms, sunLight } from '../core/renderer.js';
import { FAC, MAT } from '../world/textures.js';
import { PL, SIGNMATS } from '../world/cityBuild.js';
import { npcs, player, clockMinutes } from '../core/state.js';
import { NPC_OVR, placeNPC } from '../npc/npcs.js';
import { nightK } from '../npc/population.js';
import { DOW3, Q, dowI, shopLights, wxApplyTime } from '../game.js';

// ---------------- time of day ----------------
export const SKYD={top:new THREE.Color(0x4a86c5),hor:new THREE.Color(0xcfdde8)},SKYS={top:new THREE.Color(0x3a4a7a),hor:new THREE.Color(0xf0a070)},SKYN={top:new THREE.Color(0x05070f),hor:new THREE.Color(0x1a2236)};export const tc=new THREE.Color(),th=new THREE.Color();
export function applyTime(){const h=(clockMinutes/60)%24;const a=(h-6)/12*Math.PI;const el=Math.sin(a);const nk=nightK();const dusk=Math.max(0,1-Math.abs(el)*3.5);
 tc.copy(SKYD.top).lerp(SKYS.top,dusk*.7).lerp(SKYN.top,nk);th.copy(SKYD.hor).lerp(SKYS.hor,dusk).lerp(SKYN.hor,nk);skyUniforms.top.value.copy(tc);skyUniforms.hor.value.copy(th);scene.fog.color.copy(th);
 const sd=new THREE.Vector3(-Math.cos(a)*.8,Math.max(.08,el),.45).normalize();skyUniforms.sunDir.value.copy(el>-0.1?sd:new THREE.Vector3(0,-1,0));PL.sunDir=sd;
 sunLight.intensity=Math.max(0,el)*1.7+dusk*.35*(el>-.1?1:0);sunLight.color.setHSL(.09,.6+dusk*.3,.85-dusk*.2);sunLight.castShadow=el>.03&&Q.sh;hemiLight.intensity=.28+.55*(1-nk);hemiLight.color.copy(new THREE.Color(0xdfe9f5)).lerp(new THREE.Color(0x5a6a9a),nk);
 for(const k in FAC)FAC[k].emissiveIntensity=nk*1.1;MAT.glass.emissiveIntensity=nk*.8;MAT.lamp.color.copy(new THREE.Color(0x8a8070)).lerp(new THREE.Color(0xffe3a0),Math.min(1,nk*1.4+dusk*.3));for(const m of SIGNMATS)m.emissiveIntensity=.05+nk*.9;
 PL.hlm&&(PL.hlm.emissiveIntensity=.3+nk*2);PL.tlm&&(PL.tlm.emissiveIntensity=.3+nk*1.5);renderer.toneMappingExposure=1.05+nk*.35;
 scene.fog.near=(180-nk*60)*Q.fog;scene.fog.far=(900-nk*350)*Q.fog;const hh=Math.floor(h),mm=Math.floor(clockMinutes%60);byId('clock').textContent=DOW3[dowI()]+' '+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+(nk>.5?' · gece':el>.25?' · gündüz':' · akşamüstü');
 wxApplyTime(nk,el,dusk);shopLights();
 // NPC schedules
 for(const id in npcs){if(NPC_OVR[id])continue;const n=npcs[id];const p=n.def.pos(hh);if(Math.hypot(p.x-n.x,p.z-n.z)>4&&Math.hypot(n.x-player.x,n.z-player.z)>60)placeNPC(id);}}
