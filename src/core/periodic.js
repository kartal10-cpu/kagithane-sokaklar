// Belli aralıklarla çalışan güncellemeler (rota yenileme, FPS sayacı).
import { $, rnd } from './utils.js';
import { P, clockMin } from './state.js';
import { dlg, toast } from '../ui/dialogue.js';
import { curStep } from '../story/story.js';
import { started } from './input.js';
import { SET } from '../systems/settings.js';
import { fmtT, paused, setPause } from '../ui/pause.js';
import { PH, phone, phoneHook } from '../ui/phone.js';
import { WP, beamWP, routeLen, routeT, setRouteT, setWP, updateRoute } from '../ui/gps.js';

// ---------- periyodik güncelleme ----------
export let aT=0,fpsN=0,fpsT=0;
export function phaseATick(dt){fpsN++;fpsT+=dt;if(fpsT>=.5){if(SET.fps)$('fps').textContent=Math.round(fpsN/fpsT)+' FPS';fpsN=0;fpsT=0;}
 if(!started||paused)return;aT-=dt;setRouteT(routeT - (dt));
 if(routeT<=0){setRouteT(.8);updateRoute();}
 if(aT<=0){aT=.5;phoneHook();if(WP&&!P.inside&&Math.hypot(WP.x-P.x,WP.z-P.z)<12){setWP(null);toast('Vardın','İşaret kaldırıldı');}
  const L=routeLen();const ox=$('oX');if(WP){ox.textContent='İşaretli yer · '+(L>1000?(L/1000).toFixed(1)+' km':Math.round(L)+' m')+' (mor rota)';}else if(L>0&&curStep())ox.textContent=(L>1000?(L/1000).toFixed(1)+' km':Math.round(L)+' m')+' yol';
  if(PH.open&&(PH.view==='home'))$('pTime').textContent=fmtT(clockMin);}
 if(WP&&!P.inside){beamWP.visible=true;beamWP.position.set(WP.x,30,WP.z);}else beamWP.visible=false;}
$('hbMenu').addEventListener('click',()=>{if(!paused)setPause(true);});$('hbPhone').addEventListener('click',()=>{if(!paused&&!dlg.open)phone(!PH.open);});

export const rrB=(a,b)=>a+rnd()*(b-a);
