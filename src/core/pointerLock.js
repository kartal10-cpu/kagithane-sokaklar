// Fare kilidi: fareyi oyun ekranına kilitleme ve bırakma.
import { $ } from './utils.js';
import { canvas, isTouch } from './renderer.js';
import { dlg } from '../ui/dialogue.js';
import { mapOpen, started } from './input.js';
import { paused, setPause } from '../ui/pause.js';
import { PH } from '../ui/phone.js';
import { MG } from '../minigames/core.js';
import { CUT } from '../story/cutscenes.js';

// ================= Fare kilidi (Minecraft tarzı kamera) =================
export const MLOCK=()=>document.pointerLockElement===canvas;export let lockIntent=false,lockLostAt=0;
export function uiOpen(){return !started||dlg.open||PH.open||paused||mapOpen||MG.on||$('card').style.display==='flex'||$('seri').style.display==='flex';}
export function tryLock(){if(isTouch||!canvas.requestPointerLock||uiOpen()||MLOCK())return;try{const r=canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(e){}}
export function unlock(){if(MLOCK()){lockIntent=true;try{document.exitPointerLock();}catch(e){}}}
document.addEventListener('pointerlockchange',()=>{document.body.classList.toggle('locked',MLOCK());if(!MLOCK()){if(lockIntent)lockIntent=false;else{lockLostAt=performance.now();if(started&&!uiOpen()&&!CUT.on)setPause(true);}}lockHint();});
export function lockHint(){const h=$('lockHint');if(!h)return;h.style.display=(!isTouch&&started&&!MLOCK()&&!uiOpen()&&!CUT.on)?'block':'none';}
setInterval(lockHint,400);
$('cB').addEventListener('click',()=>setTimeout(tryLock,0));$('seriX').addEventListener('click',()=>setTimeout(tryLock,0));
