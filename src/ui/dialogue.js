// Konuşma kutusu, para ekleme, çanta, kısa bildirimler (toast) ve ekran kararması.
import { byId } from '../core/utils.js';
import { isTouch } from '../core/renderer.js';
import { keyText } from '../core/touchText.js';
import { bag, storyState, money, setMoney } from '../core/state.js';
import {
  closeCallScreen,
  gameStarted,
  markMet,
  phoneState,
  soundEffects,
  tryLockPointer,
  unlockPointer,
  updateCallScreen,
} from '../game.js';

// ---------------- dialogue ----------------
export const dialogue = { open: false, q: [], cur: null, end: null };

export function say(who, lines, end) {
  dialogue.q = lines.map(l => typeof l === 'string' ? { who, t: l } : Object.assign({ who }, l));
  dialogue.end = end || null;
  dialogue.open = true;
  byId('dlg').style.display = 'block';
  nextLine();
}

export function nextLine() {
  if (!dialogue.q.length) {
    closeDialogue();
    return;
  }
  const L = dialogue.q.shift();
  if (L.fn) {
    L.fn();
    if (!L.t) {
      nextLine();
      return;
    }
  }
  dialogue.cur = L;
  const speaker = L.w === '' ? '' : (L.w || L.who);
  if (speaker) markMet(speaker);
  updateCallScreen(L);
  soundEffects.blip();
  byId('dWho').textContent = speaker;
  byId('dTxt').textContent = L.t;
  const ch = byId('dCh');
  ch.innerHTML = '';
  if (L.ch) {
    unlockPointer();
    byId('dNext').style.display = 'none';
    L.ch.forEach((c, i) => {
      const b = document.createElement('button');
      b.textContent = (i === 9 ? 0 : i + 1) + '. ' + c.t;
      if (c.if && !c.if()) b.disabled = true;
      b.addEventListener('click', e => {
        e.stopPropagation();
        choose(i);
      });
      ch.appendChild(b);
    });
    const f = ch.querySelector('button:not(:disabled)');
    if (f && !isTouch) f.focus({ preventScroll: true });
  } else {
    byId('dNext').style.display = 'block';
  }
}

export function choose(i) {
  const L = dialogue.cur;
  if (!L || !L.ch) return;
  const c = L.ch[i];
  if (!c || (c.if && !c.if())) return;
  const r = c.go && c.go();
  if (r && r.length) {
    dialogue.q = r.map(l => typeof l === 'string' ? { who: L.who, t: l } : Object.assign({ who: L.who }, l)).concat(
      dialogue.q
    );
  }
  nextLine();
}

export function closeDialogue() {
  dialogue.open = false;
  byId('dlg').style.display = 'none';
  closeCallScreen();
  tryLockPointer();
  const e = dialogue.end;
  dialogue.end = null;
  if (e) e();
}

byId('dlg').addEventListener('click', () => {
  if (dialogue.cur && !dialogue.cur.ch) nextLine();
});

export function addMoney(v) {
  setMoney(money + (v));
  if (v && gameStarted) soundEffects.coin(v);
  if (v > 0) {
    phoneState.stats.earn += v;
  } else {
    phoneState.stats.spend -= v;
  }
  byId('money').textContent = '₺ ' + money.toLocaleString('tr-TR');
  if (v) toast((v > 0 ? '+' : '') + v.toLocaleString('tr-TR') + ' ₺', '');
}

export function updateBagText() {
  const e = Object.entries(bag).filter(a => a[1] > 0);
  byId('bag').textContent = e.length ? 'Çanta: ' + e.map(([k, v]) => v > 1 ? k + ' ×' + v : k).join(', ') : '';
}

export function addItem(n, c) {
  bag[n] = (bag[n] || 0) + (c || 1);
  if (bag[n] <= 0) delete bag[n];
  updateBagText();
}

export function toast(a, b) {
  const t = byId('toast');
  t.innerHTML = '';
  t.append(a);
  if (b) {
    const s = document.createElement('small');
    s.textContent = keyText(b);
    t.append(s);
  }
  t.style.opacity = 1;
  clearTimeout(toast.h);
  toast.h = setTimeout(() => t.style.opacity = 0, 2400);
}

export function fadeThen(text, fn) {
  const f = byId('fade');
  f.textContent = text || '';
  f.style.opacity = 1;
  setTimeout(
    () => {
      fn();
      setTimeout(() => f.style.opacity = 0, 450);
    },
    500
  );
}

export const storyFlags = storyState.f;
 // speaker override
