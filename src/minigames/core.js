// Mini oyun penceresi: açma, kapama, düğmeler, fare/dokunma.
import { byId } from '../core/utils.js';
import { keyText } from '../core/touchText.js';
import { clearKeys } from '../ui/pause.js';
import { tryLockPointer, unlockPointer } from '../game.js';

// ================= AŞAMA F: mini oyunlar =================
export const miniGame = { on: false, g: null, o: null, W: 900, H: 560 };
export const miniGameCanvas = byId('mgc'), miniGameCtx = miniGameCanvas.getContext('2d');

export function openMiniGame(game, o, W, H) {
  unlockPointer();
  miniGame.on = true;
  miniGame.g = game;
  miniGame.o = o || {};
  miniGame.W = W;
  miniGame.H = H;
  miniGameCanvas.width = W;
  miniGameCanvas.height = H;
  byId('mg').style.display = 'flex';
  byId('mgT').textContent = game.title;
  byId('mgMsg').textContent = '';
  byId('mgS').textContent = '';
  setMiniGameButtons([]);
  clearKeys();
  game.init(miniGame.o);
}

export function closeMiniGame(res) {
  if (!miniGame.on) return;
  miniGame.on = false;
  byId('mg').style.display = 'none';
  tryLockPointer();
  const o = miniGame.o;
  miniGame.g = null;
  if (o && o.onEnd) setTimeout(() => o.onEnd(res), 50);
}

export function setMiniGameButtons(L) {
  const b = byId('mgBar');
  b.innerHTML = '';
  for (const x of L) {
    const e = document.createElement('button');
    e.textContent = x.t;
    if (x.dis) e.disabled = true;
    e.onclick = ev => {
      ev.stopPropagation();
      x.f();
    };
    b.appendChild(e);
  }
}

export const setMiniGameMessage = t => byId('mgMsg').textContent = keyText(t);

export function miniGamePointer(e) {
  // Resim kutuya sığdırılırken yanlarda boşluk kalabilir (object-fit: contain); boşluğu hesaptan çıkar.
  const r = miniGameCanvas.getBoundingClientRect(), k = Math.min(r.width / miniGame.W, r.height / miniGame.H);
  const left = r.left + (r.width - miniGame.W * k) / 2, top = r.top + (r.height - miniGame.H * k) / 2;
  return [(e.clientX - left) / k, (e.clientY - top) / k];
}

miniGameCanvas.addEventListener('pointerdown', e => {
  if (!miniGame.on) return;
  e.preventDefault();
  miniGameCanvas.setPointerCapture(e.pointerId);
  const [x, y] = miniGamePointer(e);
  miniGame.g.down && miniGame.g.down(x, y);
});
miniGameCanvas.addEventListener('pointermove', e => {
  if (!miniGame.on) return;
  const [x, y] = miniGamePointer(e);
  miniGame.g.move && miniGame.g.move(x, y);
});
miniGameCanvas.addEventListener('pointerup', e => {
  if (!miniGame.on) return;
  const [x, y] = miniGamePointer(e);
  miniGame.g.up && miniGame.g.up(x, y);
});
byId('mgX').addEventListener('click', () => {
  if (miniGame.g && miniGame.g.done) {
    closeMiniGame(miniGame.g.result);
  } else {
    closeMiniGame({ quit: true });
  }
});

export function miniGameKey(k, e) {
  if (k === 'escape') {
    byId('mgX').click();
    return;
  }
  if (miniGame.g && miniGame.g.key) miniGame.g.key(k, e);
}

export function miniGameTick(dt) {
  if (!miniGame.on) return;
  miniGame.g.update && miniGame.g.update(dt);
  miniGame.g.draw(miniGameCtx);
}

export function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
