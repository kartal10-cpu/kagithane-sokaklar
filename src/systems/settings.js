// Ayarlar: ses, grafik kalitesi, fare hassasiyeti.
import { byId } from '../core/utils.js';
import { isTouch, renderer, resizeRenderer, scene, sunLight } from '../core/renderer.js';
import { ISC } from '../world/interiors.js';
import { gameStarted } from '../core/input.js';
import { applyTime } from './time.js';
import { RAIN, buildPrecip, rainN } from '../game.js';

// ================= AŞAMA A: ayarlar, duraklatma, telefon, GPS =================
export const SET=Object.assign({q:isTouch?'dusuk':'orta',sens:1,invY:false,txt:1,fps:false,mini:true},(()=>{try{return JSON.parse(localStorage.getItem('ks_set')||'{}');}catch(e){return {};}})());
export function saveSet(){try{localStorage.setItem('ks_set',JSON.stringify(SET));}catch(e){}}
export const QL={dusuk:{pr:1,sh:false,sm:512,fog:.62,pop:.55},orta:{pr:Math.min(devicePixelRatio,1.25),sh:true,sm:1024,fog:.85,pop:.8},yuksek:{pr:Math.min(devicePixelRatio,2),sh:true,sm:2048,fog:1,pop:1}};
export let Q=QL[SET.q]||QL.orta;
export function applySet(first){Q=QL[SET.q]||QL.orta;renderer.setPixelRatio(Q.pr);resizeRenderer();const shChanged=renderer.shadowMap.enabled!==Q.sh;renderer.shadowMap.enabled=Q.sh;
 if(sunLight.shadow.mapSize.x!==Q.sm){sunLight.shadow.mapSize.set(Q.sm,Q.sm);if(sunLight.shadow.map){sunLight.shadow.map.dispose();sunLight.shadow.map=null;}}
 if(shChanged&&!first){for(const sc of [scene,ISC])sc.traverse(o=>{if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true);}});}
 document.documentElement.style.setProperty('--txt',SET.txt);if(!first&&typeof RAIN!=='undefined'&&RAIN&&rainN!==({dusuk:900,orta:2200,yuksek:3800}[SET.q]))buildPrecip();byId('mini').style.display=SET.mini?'':'none';byId('fps').style.display=SET.fps?'block':'none';if(gameStarted)applyTime();}
