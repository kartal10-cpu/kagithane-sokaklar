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
import { kuryeDeliver, kuryeTick, nearKurye, taxiTick } from './careers.js';
import { billTick, weeklyTick } from './bank.js';

// ---------- istemler ----------
export function jobPrompt(){if(nearKurye())return '<kbd>E</kbd>Teslim et: '+escapeHtml(JB.kjob.item)+' → '+escapeHtml(JB.kjob.to.name);return '';}
export function jobInteract(){if(nearKurye()){kuryeDeliver();return true;}return false;}
// ---------- ana tik ----------
export let eT=0,lastPX=0,lastPZ=0;
export function phaseETick(dt){if(!gameStarted||paused)return;const mv=Math.hypot(player.x-lastPX,player.z-lastPZ);player.lastMove=(!player.car&&mv>.001)?mv:0;
 if(player.car)SK.drive+=mv/100*2*(mv<5?1:0);else if((keysDown['shift']||runToggle)&&mv>.001&&mv<5)SK.stam+=mv/100*3;if(SK.drive>0)skLvlCheck();lastPX=player.x;lastPZ=player.z;
 needTick(dt);poseTick(dt);taxiTick(dt);eT-=dt;if(eT<=0){eT=1;weeklyTick();billTick();if(JB.kurye&&!JB.kjob)kuryeTick();}}
export let _lvC={};export function skLvlCheck(){for(const k of ['drive','stam']){const l=skLvl(k);if(_lvC[k]&&l>_lvC[k])toast(SKN[k]+' seviye '+l+'!',k==='drive'?'Araç daha hızlı ve çevik':'Daha uzun ve hızlı koşarsın');_lvC[k]=l;}}
export function postCityE(){const a=shop('ayakkabi');if(a&&a.lot)a.int='giyim';const n=shop('nalbur');if(n&&n.lot)n.int='mobilya';}

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setJobPrompt(value) { return (jobPrompt = value); }
export function setJobInteract(value) { return (jobInteract = value); }
