// Belli aralıklarla çalışan güncellemeler (rota yenileme, FPS sayacı).
import { byId, random } from './utils.js';
import { player, clockMinutes } from './state.js';
import { dlg, toast } from '../ui/dialogue.js';
import { curStep } from '../story/story.js';
import { gameStarted } from './input.js';
import { settings } from '../systems/settings.js';
import { fmtT, paused, setPause } from '../ui/pause.js';
import { PH, phone, phoneHook } from '../ui/phone.js';
import { WP, beamWP, routeLen, routeT, setRouteT, setWP, updateRoute } from '../ui/gps.js';

// ---------- periyodik güncelleme ----------
export let periodicTimer=0,fpsFrames=0,fpsTime=0;
export function periodicTick(dt){fpsFrames++;fpsTime+=dt;if(fpsTime>=.5){if(settings.fps)byId('fps').textContent=Math.round(fpsFrames/fpsTime)+' FPS';fpsFrames=0;fpsTime=0;}
 if(!gameStarted||paused)return;periodicTimer-=dt;setRouteT(routeT - (dt));
 if(routeT<=0){setRouteT(.8);updateRoute();}
 if(periodicTimer<=0){periodicTimer=.5;phoneHook();if(WP&&!player.inside&&Math.hypot(WP.x-player.x,WP.z-player.z)<12){setWP(null);toast('Vardın','İşaret kaldırıldı');}
  const L=routeLen();const ox=byId('oX');if(WP){ox.textContent='İşaretli yer · '+(L>1000?(L/1000).toFixed(1)+' km':Math.round(L)+' m')+' (mor rota)';}else if(L>0&&curStep())ox.textContent=(L>1000?(L/1000).toFixed(1)+' km':Math.round(L)+' m')+' yol';
  if(PH.open&&(PH.view==='home'))byId('pTime').textContent=fmtT(clockMinutes);}
 if(WP&&!player.inside){beamWP.visible=true;beamWP.position.set(WP.x,30,WP.z);}else beamWP.visible=false;}
byId('hbMenu').addEventListener('click',()=>{if(!paused)setPause(true);});byId('hbPhone').addEventListener('click',()=>{if(!paused&&!dlg.open)phone(!PH.open);});

export const randomRange=(a,b)=>a+random()*(b-a);
