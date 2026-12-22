// Gelen arama ekranı: telefon çalar, oyuncu açar, konuşma bitince kapanır.
// Hikâyede { "call": "cengo" } satırıyla başlar (bkz. data/story/README.md).
import { byId } from '../core/utils.js';
import { contacts, isPaused, nextLine, soundEffects, unlockPointer } from '../game.js';

let ringTimer = 0;

function stopRinging() {
  clearInterval(ringTimer);
  ringTimer = 0;
  document.body.classList.remove('ringing');
}

function ring() {
  if (!isPaused) soundEffects.ring();
}

// Konuşmada her yeni satırda çağrılır: arama satırıysa telefonu çaldırır, sonraki satırda açılmış sayar.
export function updateCallScreen(line) {
  const screen = byId('call');
  if (line.call) {
    const caller = contacts[line.call];
    byId('callAv').textContent = caller.n[0];
    byId('callAv').style.background = caller.c;
    byId('callN').textContent = caller.n;
    byId('callS').textContent = 'arıyor…';
    screen.classList.add('on');
    document.body.classList.add('ringing');
    unlockPointer();
    clearInterval(ringTimer);
    ring();
    ringTimer = setInterval(ring, 2200);
  } else if (ringTimer) {
    stopRinging();
    byId('callS').textContent = 'görüşme sürüyor';
  }
}

export function closeCallScreen() {
  stopRinging();
  byId('call').classList.remove('on');
}

byId('callB').addEventListener('click', () => nextLine());
