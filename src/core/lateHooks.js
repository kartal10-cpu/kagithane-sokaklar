// Yan görev ve halı saha istemlerini mevcut sistemlere bağlar.
import { started } from './input.js';
import { paused } from '../ui/pause.js';
import { eventInteract, eventPrompt, setEventInteract, setEventPrompt } from '../world/events/interactions.js';
import { jobInteract, jobPrompt, setJobInteract, setJobPrompt } from '../systems/economyTick.js';
import { hsInteract, hsPrompt, hsTick } from '../world/events/pitchMatch.js';
import { sqInteract, sqPrompt, sqTick } from '../story/sideQuests.js';

// ---------- tik ----------
export function phaseFTick(dt){if(!started||paused)return;hsTick(dt);sqTick(dt);}
export const _jpF=jobPrompt;setJobPrompt(function(){return sqPrompt()||_jpF();});export const _jiF=jobInteract;setJobInteract(function(){return sqInteract()||_jiF();});
export const _epF=eventPrompt;setEventPrompt(function(){return hsPrompt()||_epF();});
export const _eiF=eventInteract;setEventInteract(function(){return hsInteract()||_eiF();});
