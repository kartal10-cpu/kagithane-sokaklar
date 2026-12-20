// Ekonomi güncellemesi: iş istemleri, yetenek puanı kazanma.
import { escapeHtml } from '../core/utils.js';
import { player } from '../core/state.js';
import { toast } from '../ui/dialogue.js';
import { shop } from '../npc/npcs.js';
import { keysDown, runToggle, gameStarted } from '../core/input.js';
import { paused } from '../ui/pause.js';
import { JB, SK } from '../player/stats.js';
import { SKN, skLvl } from '../player/skills.js';
import { needTick } from '../player/needs.js';
import { poseTick } from '../player/poses.js';
import { courierDeliver, courierTick, isNearCourierTarget, taxiTick } from './careers.js';
import { billsTick, weeklyTick } from './bank.js';

// ---------- istemler ----------
export function jobPrompt(){if(isNearCourierTarget())return '<kbd>E</kbd>Teslim et: '+escapeHtml(JB.kjob.item)+' → '+escapeHtml(JB.kjob.to.name);return '';}
export function jobInteract(){if(isNearCourierTarget()){courierDeliver();return true;}return false;}
// ---------- ana tik ----------
export let economyTimer=0,lastPlayerX=0,lastPlayerZ=0;
export function economyTick(dt){if(!gameStarted||paused)return;const mv=Math.hypot(player.x-lastPlayerX,player.z-lastPlayerZ);player.lastMove=(!player.car&&mv>.001)?mv:0;
 if(player.car)SK.drive+=mv/100*2*(mv<5?1:0);else if((keysDown['shift']||runToggle)&&mv>.001&&mv<5)SK.stam+=mv/100*3;if(SK.drive>0)checkSkillLevelUp();lastPlayerX=player.x;lastPlayerZ=player.z;
 needTick(dt);poseTick(dt);taxiTick(dt);economyTimer-=dt;if(economyTimer<=0){economyTimer=1;weeklyTick();billsTick();if(JB.kurye&&!JB.kjob)courierTick();}}
export let lastSkillLevels={};export function checkSkillLevelUp(){for(const k of ['drive','stam']){const l=skLvl(k);if(lastSkillLevels[k]&&l>lastSkillLevels[k])toast(SKN[k]+' seviye '+l+'!',k==='drive'?'Araç daha hızlı ve çevik':'Daha uzun ve hızlı koşarsın');lastSkillLevels[k]=l;}}
export function setupExtraShopInteriors(){const a=shop('ayakkabi');if(a&&a.lot)a.int='giyim';const n=shop('nalbur');if(n&&n.lot)n.int='mobilya';}

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setJobPrompt(value) { return (jobPrompt = value); }
export function setJobInteract(value) { return (jobInteract = value); }
