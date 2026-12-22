// Fare kilidi: fareyi oyun ekranına kilitleme ve bırakma.
import { reportError } from './errors.js';
import { byId } from './utils.js';
import { canvas, isTouch } from './renderer.js';
import { dialogue } from '../ui/dialogue.js';
import { isMapOpen, gameStarted } from './input.js';
import { isPaused, setPause } from '../ui/pause.js';
import { phoneState } from '../ui/phone.js';
import { miniGame } from '../minigames/core.js';
import { cutscene } from '../story/cutscenes.js';

// ================= Fare kilidi (Minecraft tarzı kamera) =================
export const isPointerLocked = () => document.pointerLockElement === canvas;
export let expectingUnlock = false, lockLostTime = 0;
export function isUiOpen() {
  return !gameStarted ||
    dialogue.open ||
    phoneState.open ||
    isPaused ||
    isMapOpen ||
    miniGame.on ||
    byId('card').style.display === 'flex';
}

export function tryLockPointer() {
  if (isTouch || !canvas.requestPointerLock || isUiOpen() || isPointerLocked()) return;
  try {
    const r = canvas.requestPointerLock();
    if (r && r.catch) r.catch(e => reportError('Fare kilidi', e));
  } catch (e) {
    reportError('Fare kilidi', e);
  }
}

export function unlockPointer() {
  if (isPointerLocked()) {
    expectingUnlock = true;
    try {
      document.exitPointerLock();
    } catch (e) {
      reportError('Fare kilidini bırakma', e);
    }
  }
}

document.addEventListener('pointerlockchange', () => {
  document.body.classList.toggle('locked', isPointerLocked());
  if (!isPointerLocked()) {
    if (expectingUnlock) {
      expectingUnlock = false;
    } else {
      lockLostTime = performance.now();
      if (gameStarted && !isUiOpen() && !cutscene.on) setPause(true);
    }
  }
  updateLockHint();
});

export function updateLockHint() {
  const h = byId('lockHint');
  if (!h) return;
  h.style.display = (!isTouch && gameStarted && !isPointerLocked() && !isUiOpen() && !cutscene.on) ? 'block' : 'none';
}

setInterval(updateLockHint, 400);
byId('cB').addEventListener('click', () => setTimeout(tryLockPointer, 0));
