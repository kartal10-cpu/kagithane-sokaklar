// Canlı şehir güncellemesi: etkinlikleri ve hayvanları her karede ilerletir.
import { SHOPS } from '../cityBuild.js';
import { player } from '../../core/state.js';
import { BUY } from '../interiors.js';
import { gameStarted } from '../../core/input.js';
import { paused } from '../../ui/pause.js';
import { SHUT, buildShutters, isOpen } from '../shopHours.js';
import { extrasTick } from '../../npc/routines.js';
import { animTick, flockTick, spawnAnimals } from '../../npc/animals.js';
import { announce } from './calendar.js';
import { MK, marketTick, pickEdge } from './market.js';
import { WED, weddingTick } from './wedding.js';
import { pitchTick } from './pitch.js';
import { bayramTick } from './bayram.js';

// ---------- ana tik ----------
export let dT=0,dT2=0;
export function phaseDTick(dt){if(!gameStarted||paused)return;dT-=dt;dT2-=dt;if(!SHUT&&SHOPS.length)buildShutters();
 if(dT<=0){dT=.5;for(const o of SHUT||[]){const op=isOpen(o.s);o.m.visible=!op&&Math.hypot(o.s.x-player.x,o.s.z-player.z)<200;}announce();spawnAnimals();extrasTick();}
 animTick(dt);flockTick(dt);marketTick(dt);weddingTick(dt);pitchTick(dt);bayramTick(dt);}
export function initPhaseD(){MK.e=pickEdge(325,310,70);WED.e=pickEdge(325,635,50,[MK.e]);BUY.market.push(['Kedi maması',20],['Bayram şekeri',30]);BUY.bakkal=BUY.market;}
initPhaseD();
