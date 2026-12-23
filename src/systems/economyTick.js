// Ekonomi güncellemesi: iş istemleri, yetenek puanı kazanma.
import { escapeHtml } from '../core/utils.js';
import { player } from '../core/state.js';
import { toast } from '../ui/dialogue.js';
import { keysDown, runToggle, gameStarted } from '../core/input.js';
import { isPaused } from '../ui/pause.js';
import { careerState, skills } from '../player/stats.js';
import { skillNames, skillLevel } from '../player/skills.js';
import { needTick } from '../player/needs.js';
import { poseTick } from '../player/poses.js';
import { courierDeliver, courierTick, isNearCourierTarget } from './careers.js';
import { weeklyTick } from './bank.js';
import { debtTick } from './debt.js';
import { currentJob, isNearJobStop, reachJobStop } from './jobs.js';
import { inviteTick } from './reputation.js';
import { workMarksTick } from '../npc/workOffers.js';
import { tagInteract, tagPrompt, tagTick } from './tagRides.js';

// ---------- istemler ----------
export function jobPrompt() {
  if (isNearJobStop()) return '<kbd>E</kbd>' + escapeHtml(currentJob.to.d);
  if (tagPrompt()) return tagPrompt();
  if (isNearCourierTarget()) {
    return '<kbd>E</kbd>Teslim et: ' + escapeHtml(careerState.kjob.item) + ' → ' + escapeHtml(careerState.kjob.to.name);
  }
  return '';
}

export function jobInteract() {
  if (isNearJobStop()) {
    reachJobStop();
    return true;
  }
  if (tagInteract()) return true;
  if (isNearCourierTarget()) {
    courierDeliver();
    return true;
  }
  return false;
}

// ---------- ana tik ----------
export let economyTimer = 0, lastPlayerX = 0, lastPlayerZ = 0;

export function economyTick(dt) {
  if (!gameStarted || isPaused) return;
  const mv = Math.hypot(player.x - lastPlayerX, player.z - lastPlayerZ);
  player.lastMove = (!player.car && mv > .001) ? mv : 0;
  if (player.car) {
    skills.drive += mv / 100 * 2 * (mv < 5 ? 1 : 0);
  } else if ((keysDown['shift'] || runToggle) && mv > .001 && mv < 5) {
    skills.stam += mv / 100 * 3;
  }
  if (skills.drive > 0) checkSkillLevelUp();
  lastPlayerX = player.x;
  lastPlayerZ = player.z;
  needTick(dt);
  poseTick(dt);
  economyTimer -= dt;
  if (economyTimer <= 0) {
    economyTimer = 1;
    weeklyTick();
    debtTick();
    inviteTick();
    workMarksTick();
    tagTick();
    if (careerState.kurye && !careerState.kjob) courierTick();
  }
}

export let lastSkillLevels = {};

export function checkSkillLevelUp() {
  for (const k of ['drive', 'stam']) {
    const l = skillLevel(k);
    if (lastSkillLevels[k] && l > lastSkillLevels[k]) {
      toast(
        skillNames[k] + ' seviye ' + l + '!',
        k === 'drive' ? 'Araç daha hızlı ve çevik' : 'Daha uzun ve hızlı koşarsın'
      );
    }
    lastSkillLevels[k] = l;
  }
}

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setJobPrompt(value) { return (jobPrompt = value); }
export function setJobInteract(value) { return (jobInteract = value); }
