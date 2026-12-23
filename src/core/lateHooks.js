// Yan görev ve halı saha istemlerini mevcut sistemlere bağlar.
import { gameStarted } from './input.js';
import { isPaused } from '../ui/pause.js';
import { eventInteract, eventPrompt, setEventInteract, setEventPrompt } from '../world/events/interactions.js';
import { jobInteract, jobPrompt, setJobInteract, setJobPrompt } from '../systems/economyTick.js';
import { pitchInteract, pitchPrompt, pitchMatchTick } from '../world/events/pitchMatch.js';
import { sideQuestInteract, sideQuestPrompt, sideQuestStepTick } from '../story/sideQuests.js';
import { jobsTick, prisonTick, stepExtrasTick } from '../game.js';

// ---------- tik ----------
export function sideQuestTick(dt) {
  if (!gameStarted || isPaused) return;
  pitchMatchTick(dt);
  sideQuestStepTick(dt);
  stepExtrasTick(dt);
  jobsTick(dt);
  prisonTick(dt);
}

export const baseJobPrompt = jobPrompt;
setJobPrompt(function () { return sideQuestPrompt() || baseJobPrompt(); });
export const baseJobInteract = jobInteract;
setJobInteract(function () { return sideQuestInteract() || baseJobInteract(); });
export const baseEventPrompt = eventPrompt;
setEventPrompt(function () { return pitchPrompt() || baseEventPrompt(); });
export const baseEventInteract = eventInteract;
setEventInteract(function () { return pitchInteract() || baseEventInteract(); });
