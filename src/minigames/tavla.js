// Tavla mini oyunu.
import { byId, randomPick, random } from '../core/utils.js';
import { miniGame, closeMiniGame, setMiniGameMessage, roundRect, setMiniGameButtons } from './core.js';

// ---------- TAVLA ----------
export const diceNames = ['', 'yek', 'dü', 'se', 'cihar', 'beş', 'şeş'],
  doubleNames = ['', 'Hep yek', 'Dubara', 'Düse', 'Dört cihar', 'Dübeş', 'Düşeş'];
export const tavlaGame = { title: 'Tavla' };
tavlaGame.init = function (o) {
  this.opp = o.opp || 'Hakan Abi';
  this.st = { p: new Array(24).fill(0), bar: [0, 0], off: [0, 0] };
  const p = this.st.p;
  p[23] = 2;
  p[12] = 5;
  p[7] = 3;
  p[5] = 5;
  p[0] = -2;
  p[11] = -5;
  p[16] = -3;
  p[18] = -5;
  this.dice = [];
  this.sel = null;
  this.phase = 'roll';
  this.done = false;
  this.anim = [];
  this.aiT = 0;
  byId('mgS').textContent = 'Sen (beyaz) – ' + this.opp + ' (siyah)';
  setMiniGameMessage('Zar at! Beyaz taşlarla oynuyorsun, taşlarını sağ alttaki evine topla.');
  setMiniGameButtons([{ t: 'Zar at', f: () => this.roll() }]);
};
export const tavlaOwns = (st, s, i) => s ? st.p[i] < 0 : st.p[i] > 0;

export function tavlaCanBearOff(st, s) {
  if (st.bar[s]) return false;
  for (let i = 0; i < 24; i++) {
    if (tavlaOwns(st, s, i) && (s ? i < 18 : i > 5)) return false;
  }
  return true;
}

export function tavlaTarget(st, s, from, d) {
  if (from === 'B') return s ? d - 1 : 24 - d;
  return s ? from + d : from - d;
}

export function tavlaIsLegal(st, s, from, d) {
  if (st.bar[s] && from !== 'B') return false;
  if (from === 'B') {
    if (!st.bar[s]) return false;
  } else if (!tavlaOwns(st, s, from)) {
    return false;
  }
  const t = tavlaTarget(st, s, from, d);
  if (t < 0 || t > 23) {
    if (from === 'B' || !tavlaCanBearOff(st, s)) return false;
    if (s ? t === 24 : t === -1) return true;
    if (s) {
      for (let j = 18; j < from; j++) {
        if (tavlaOwns(st, 1, j)) return false;
      }
    } else {
      for (let j = from + 1; j < 6; j++) {
        if (tavlaOwns(st, 0, j)) return false;
      }
    }
    return true;
  }
  return s ? st.p[t] < 2 : st.p[t] > -2;
}

export function tavlaApply(st, s, from, d) {
  const n = { p: st.p.slice(), bar: st.bar.slice(), off: st.off.slice() };
  const sg = s ? -1 : 1;
  const t = tavlaTarget(n, s, from, d);
  let hit = false;
  if (from === 'B') {
    n.bar[s]--;
  } else {
    n.p[from] -= sg;
  }
  if (t < 0 || t > 23) {
    n.off[s]++;
  } else {
    if (n.p[t] === -sg) {
      n.p[t] = 0;
      n.bar[1 - s]++;
      hit = true;
    }
    n.p[t] += sg;
  }
  return [n, t, hit];
}

export function tavlaMoveSequences(st, s, dice) {
  const out = [];
  const seen = new Set();
  const rec = (st, dice, path) => {
    let any = false;
    const tried = new Set();
    for (let k = 0; k < dice.length; k++) {
      const d = dice[k];
      if (tried.has(d)) continue;
      tried.add(d);
      const froms = st.bar[s] ? ['B'] : [...Array(24).keys()].filter(i => tavlaOwns(st, s, i));
      for (const f of froms) {
        if (!tavlaIsLegal(st, s, f, d)) continue;
        any = true;
        const [n] = tavlaApply(st, s, f, d);
        const rest = dice.slice(0, k).concat(dice.slice(k + 1));
        rec(n, rest, path.concat([{ f, d }]));
      }
    }
    if (!any) {
      const key = JSON.stringify(st) + path.length;
      if (!seen.has(key)) {
        seen.add(key);
        out.push({ path, st });
      }
    }
  };
  rec(st, dice, []);
  let max = Math.max(0, ...out.map(o => o.path.length));
  let L = out.filter(o => o.path.length === max);
  if (max === 1 && dice.length === 2 && dice[0] !== dice[1]) {
    const hi = Math.max(...dice);
    const H = L.filter(o => o.path[0].d === hi);
    if (H.length) L = H;
  }
  return L;
}

export function tavlaEvaluate(st) {
  let pipP = st.bar[0] * 25, pipA = st.bar[1] * 25, sc = 0;
  for (let i = 0; i < 24; i++) {
    const v = st.p[i];
    if (v > 0) pipP += v * (i + 1);
    if (v < 0) {
      pipA += -v * (24 - i);
      if (v === -1) {
        let threat = 0;
        for (let j = i + 1; j < Math.min(24, i + 13); j++) {
          if (st.p[j] > 0) threat++;
        }
        if (st.bar[0]) threat += 2;
        sc -= threat ? 6 + threat : 1;
      }
      if (v <= -2) {
        sc += 2.5;
        if (i >= 18) sc += 3;
      }
    }
  }
  return pipP - pipA + sc + st.bar[0] * 9 + st.off[1] * 6;
}

tavlaGame.roll = function () {
  if (this.phase !== 'roll' || this.done) return;
  const a = 1 + Math.floor(random() * 6), b = 1 + Math.floor(random() * 6);
  this.dice = a === b ? [a, a, a, a] : [a, b];
  this.call = a === b ? doubleNames[a] : diceNames[Math.max(a, b)] + ' ' + diceNames[Math.min(a, b)];
  this.phase = 'move';
  this.refresh();
  setMiniGameMessage(
    '"' +
      this.call[0].toLocaleUpperCase('tr-TR') +
      this.call.slice(1) +
      '!" ' +
      (
        this.allowed.length && this.allowed[0].path.length
          ? 'Taşını seç, sonra gideceği yere tıkla.'
          : 'Oynayacak taş yok.'
      )
  );
  setMiniGameButtons([]);
  if (!this.allowed[0].path.length) setTimeout(() => this.aiTurn(), 1300);
};
tavlaGame.refresh = function () { this.allowed = tavlaMoveSequences(this.st, 0, this.dice); };
tavlaGame.firsts = function (from) {
  const R = [];
  for (const o of this.allowed) {
    const m = o.path[0];
    if (m && m.f === from && !R.some(r => r.d === m.d)) R.push(m);
  }
  return R;
};
tavlaGame.down = function (x, y) {
  if (this.done) {
    return;
  }
  if (this.phase !== 'move') return;
  const hit = this.hitTest(x, y);
  if (hit == null) return;
  if (this.sel != null) {
    const opts = this.firsts(this.sel);
    for (const m of opts) {
      const t = tavlaTarget(this.st, 0, m.f, m.d);
      const tt = (t < 0) ? 'OFF' : t;
      if (tt === hit) {
        this.doMove(m);
        return;
      }
    }
  }
  if (hit === 'B' && this.st.bar[0]) {
    this.sel = 'B';
    return;
  }
  if (typeof hit === 'number' && this.st.p[hit] > 0 && this.firsts(hit).length) {
    this.sel = hit;
    return;
  }
  this.sel = null;
};
tavlaGame.doMove = function (m) {
  const [n, t, hit] = tavlaApply(this.st, 0, m.f, m.d);
  this.st = n;
  this.dice.splice(this.dice.indexOf(m.d), 1);
  this.sel = null;
  if (hit) {
    setMiniGameMessage(randomPick(['Kırdın! ' + this.opp + ': "Vay vay, genç adam!"', 'Taş kırıldı! "Hele hele…"']));
  }
  if (this.st.off[0] === 15) return this.finish(0);
  this.refresh();
  if (!this.dice.length || !this.allowed[0].path.length) {
    setTimeout(() => this.aiTurn(), 700);
    this.phase = 'wait';
  }
};
tavlaGame.aiTurn = function () {
  if (this.done) return;
  const a = 1 + Math.floor(random() * 6), b = 1 + Math.floor(random() * 6);
  const dice = a === b ? [a, a, a, a] : [a, b];
  this.dice = dice.slice();
  const call = a === b ? doubleNames[a] : diceNames[Math.max(a, b)] + ' ' + diceNames[Math.min(a, b)];
  const L = tavlaMoveSequences(this.st, 1, dice);
  let best = L[0], bs = -1e9;
  for (const o of L) {
    const v = tavlaEvaluate(o.st) + random() * 1.5;
    if (v > bs) {
      bs = v;
      best = o;
    }
  }
  setMiniGameMessage(this.opp + ': "' + call[0].toLocaleUpperCase('tr-TR') + call.slice(1) + '!"');
  this.phase = 'ai';
  const steps = best.path.slice();
  const go = () => {
    if (this.done) return;
    if (!steps.length) {
      this.dice = [];
      this.phase = 'roll';
      setMiniGameButtons([{ t: 'Zar at', f: () => this.roll() }]);
      setMiniGameMessage(this.opp + ' oynadı. Sıra sende, zar at.');
      return;
    }
    const m = steps.shift();
    const [n, t, hit] = tavlaApply(this.st, 1, m.f, m.d);
    this.st = n;
    this.dice.splice(this.dice.indexOf(m.d), 1);
    if (hit) {
      setMiniGameMessage(
        this.opp + ': ' + randomPick(['"Kırdım seni evlat!"', '"Bu taş benim!"', '"Tavla sabır ister."'])
      );
    }
    if (this.st.off[1] === 15) return this.finish(1);
    setTimeout(go, 480);
  };
  setTimeout(go, 650);
};

tavlaGame.finish = function (w) {
  this.done = true;
  const mars = this.st.off[1 - w] === 0;
  this.result = { win: w === 0, mars };
  setMiniGameButtons([{ t: 'Kapat', f: () => closeMiniGame(this.result) }]);
  setMiniGameMessage(
    w === 0
      ? (mars ? 'MARS! ' + this.opp + ' hiç taş toplayamadı! ' : 'Kazandın! ') +
        this.opp +
        ': "Helal olsun, babana çekmişsin."'
      : this.opp + ' kazandı' + (mars ? ', üstelik mars!' : '.') + ' "Bir dahakine evlat, çay benden."'
  );
};
tavlaGame.geo = function () {
  const W = miniGame.W, H = miniGame.H, m = 18, offW = 54, barW = 40;
  const pw = (W - 2 * m - barW - offW) / 12;
  return { W, H, m, offW, barW, pw, ph: H * .4 };
};
tavlaGame.ptX = function (i) {
  const g = this.geo();
  let col, top;
  if (i >= 12) {
    col = i - 12;
    top = true;
  } else {
    col = 11 - i;
    top = false;
  }
  let x = g.m + col * g.pw;
  if (col >= 6) x += g.barW;
  return [x, top];
};
tavlaGame.hitTest = function (x, y) {
  const g = this.geo();
  const bx = g.m + 6 * g.pw;
  if (x > bx && x < bx + g.barW) return 'B';
  if (x > g.W - g.m - g.offW) return 'OFF';
  for (let i = 0; i < 24; i++) {
    const [px, top] = this.ptX(i);
    if (x >= px && x < px + g.pw && (top ? y < g.H / 2 : y > g.H / 2)) return i;
  }
  return null;
};
tavlaGame.draw = function (c) {
  const g = this.geo(), W = g.W, H = g.H;
  c.fillStyle = '#5a3a22';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#c9a26b';
  c.fillRect(g.m, g.m, W - 2 * g.m - g.offW, H - 2 * g.m);
  const bx = g.m + 6 * g.pw;
  c.fillStyle = '#5a3a22';
  c.fillRect(bx, g.m, g.barW, H - 2 * g.m);
  c.fillStyle = '#3e2716';
  c.fillRect(W - g.m - g.offW + 6, g.m, g.offW - 6, H - 2 * g.m);
  const tgts = new Set();
  if (this.sel != null) {
    for (const m of this.firsts(this.sel)) {
      const t = tavlaTarget(this.st, 0, m.f, m.d);
      tgts.add(t < 0 ? 'OFF' : t);
    }
  }
  for (let i = 0; i < 24; i++) {
    const [x, top] = this.ptX(i);
    const y0 = top ? g.m : H - g.m, y1 = top ? g.m + g.ph : H - g.m - g.ph;
    c.fillStyle = i % 2 ? '#7a2a1e' : '#efe3c4';
    if (tgts.has(i)) c.fillStyle = '#6fbf5a';
    c.beginPath();
    c.moveTo(x, y0);
    c.lineTo(x + g.pw, y0);
    c.lineTo(x + g.pw / 2, y1);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(0,0,0,.35)';
    c.font = '11px sans-serif';
    c.textAlign = 'center';
    c.fillText(String(i + 1), x + g.pw / 2, top ? g.m - 4 + 12 + g.ph + 12 : H - g.m - g.ph - 6);
    const v = this.st.p[i];
    const n = Math.abs(v);
    const r = Math.min(g.pw * .46, 20);
    const step = n > 5 ? (g.ph - r * 2) / (n - 1) : r * 2;
    for (let k = 0; k < n; k++) {
      const cy = top ? g.m + r + k * step : H - g.m - r - k * step;
      this.chk(c, x + g.pw / 2, cy, r, v > 0, this.sel === i && k === n - 1);
    }
  }
  const r = 18;
  for (let k = 0; k < this.st.bar[0]; k++) this.chk(c, bx + g.barW / 2, H / 2 + 30 + k * 16, r, true, this.sel === 'B');
  for (let k = 0; k < this.st.bar[1]; k++) this.chk(c, bx + g.barW / 2, H / 2 - 30 - k * 16, r, false);
  if (tgts.has('OFF')) {
    c.fillStyle = 'rgba(111,191,90,.6)';
    c.fillRect(W - g.m - g.offW + 6, H / 2, g.offW - 6, H / 2 - g.m);
  }
  for (let k = 0; k < this.st.off[0]; k++) {
    c.fillStyle = '#f4efe4';
    c.fillRect(W - g.m - g.offW + 10, H - g.m - 8 - k * 12, g.offW - 14, 9);
  }
  for (let k = 0; k < this.st.off[1]; k++) {
    c.fillStyle = '#1c1c1c';
    c.fillRect(W - g.m - g.offW + 10, g.m + k * 12, g.offW - 14, 9);
  }
  const dx = g.m + 9 * g.pw + g.barW - 20;
  this.dice.forEach((d, i) => this.die(c, dx + i * 46 - (this.dice.length * 23), H / 2 - 20, d, this.phase === 'ai'));
};
tavlaGame.chk = function (c, x, y, r, white, sel) {
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fillStyle = white ? '#f6f1e6' : '#1d1d1d';
  c.fill();
  c.lineWidth = sel ? 4 : 2;
  c.strokeStyle = sel ? '#f2b134' : white ? '#b9ab90' : '#555';
  c.stroke();
  c.beginPath();
  c.arc(x, y, r * .6, 0, 7);
  c.strokeStyle = white ? '#d8ccb4' : '#333';
  c.lineWidth = 1.5;
  c.stroke();
};
tavlaGame.die = function (c, x, y, d, dark) {
  roundRect(c, x, y, 40, 40, 7);
  c.fillStyle = dark ? '#2a2a2a' : '#fbfaf6';
  c.fill();
  c.strokeStyle = '#888';
  c.lineWidth = 1;
  c.stroke();
  c.fillStyle = dark ? '#f4f4f4' : '#1a1a1a';
  const P = {
    1: [[20, 20]],
    2: [[11, 11], [29, 29]],
    3: [[10, 10], [20, 20], [30, 30]],
    4: [[11, 11], [29, 11], [11, 29], [29, 29]],
    5: [[11, 11], [29, 11], [20, 20], [11, 29], [29, 29]],
    6: [[11, 10], [29, 10], [11, 20], [29, 20], [11, 30], [29, 30]],
  }[d];
  for (const [px, py] of P) {
    c.beginPath();
    c.arc(x + px, y + py, 3.6, 0, 7);
    c.fill();
  }
};
