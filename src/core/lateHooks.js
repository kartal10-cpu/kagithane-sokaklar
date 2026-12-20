// Yan görev ve halı saha istemlerini mevcut sistemlere bağlar.
import { gameStarted } from './input.js';
import { paused } from '../ui/pause.js';
import { eventInteract, eventPrompt, setEventInteract, setEventPrompt } from '../world/events/interactions.js';
import { jobInteract, jobPrompt, setJobInteract, setJobPrompt } from '../systems/economyTick.js';
import { pitchInteract, pitchPrompt, pitchMatchTick } from '../world/events/pitchMatch.js';
import { sqInteract, sqPrompt, sqTick } from '../story/sideQuests.js';

// ---------- tik ----------
export function sideQuestTick(dt){if(!gameStarted||paused)return;pitchMatchTick(dt);sqTick(dt);}
export const baseJobPrompt=jobPrompt;setJobPrompt(function(){return sqPrompt()||baseJobPrompt();});export const baseJobInteract=jobInteract;setJobInteract(function(){return sqInteract()||baseJobInteract();});
export const baseEventPrompt=eventPrompt;setEventPrompt(function(){return pitchPrompt()||baseEventPrompt();});
export const baseEventInteract=eventInteract;setEventInteract(function(){return pitchInteract()||baseEventInteract();});
