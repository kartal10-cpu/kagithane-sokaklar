// Canlı şehir güncellemesi: etkinlikleri ve hayvanları her karede ilerletir.
import { shops } from '../cityBuild.js';
import { player } from '../../core/state.js';
import { shopItems } from '../interiors.js';
import { gameStarted } from '../../core/input.js';
import { isPaused } from '../../ui/pause.js';
import { shutters, buildShutters, isOpen } from '../shopHours.js';
import { seatedPeopleTick } from '../../npc/routines.js';
import { streetLifeTick } from '../../npc/streetLife.js';
import { animalsTick, pigeonsTick, spawnAnimals } from '../../npc/animals.js';
import { announceEvents } from './calendar.js';
import { market, marketTick, pickEdge } from './market.js';
import { wedding, weddingTick } from './wedding.js';
import { pitchTick } from './pitch.js';
import { bayramTick } from './bayram.js';

// ---------- ana tik ----------
export let liveCityTimer=0,liveCityTimer2=0;
export function liveCityTick(dt){if(!gameStarted||isPaused)return;liveCityTimer-=dt;liveCityTimer2-=dt;if(!shutters&&shops.length)buildShutters();
 if(liveCityTimer<=0){liveCityTimer=.5;for(const o of shutters||[]){const op=isOpen(o.s);o.m.visible=!op&&Math.hypot(o.s.x-player.x,o.s.z-player.z)<200;}announceEvents();spawnAnimals();seatedPeopleTick();streetLifeTick();}
 animalsTick(dt);pigeonsTick(dt);marketTick(dt);weddingTick(dt);pitchTick(dt);bayramTick(dt);}
export function initLiveCity(){market.e=pickEdge(325,310,70);wedding.e=pickEdge(325,635,50,[market.e]);shopItems.market.push(['Kedi maması',20],['Bayram şekeri',30]);shopItems.bakkal=shopItems.market;}
initLiveCity();
