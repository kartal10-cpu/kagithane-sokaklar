// Langırt mini oyunu.
import { byId, randomPick } from '../core/utils.js';
import { randomRange } from '../core/periodic.js';
import { audioCtx, sfxBus, playTone } from '../systems/audio.js';
import { playCheer } from '../world/events/pitch.js';
import { miniGame, closeMiniGame, setMiniGameMessage, roundRect, setMiniGameButtons } from './core.js';

// ---------- LANGIRT ----------
export const langirtGame = { title: 'Langırt' };
langirtGame.init = function (o) {
  this.opp = o.opp || 'Genç';
  const W = 800, H = 460;
  this.X0 = 40;
  this.X1 = 760;
  this.Y0 = 40;
  this.Y1 = 420;
  this.cy = 230;
  this.gy = [180, 280];
  this.rods = [
    [80, 1, 0],
    [180, 2, 0],
    [220, 3, 1],
    [380, 5, 0],
    [420, 5, 1],
    [580, 3, 0],
    [620, 2, 1],
    [720, 1, 1],
  ].map(([x, n, t]) => ({ x, n, t, o: 0, sp: n === 1 ? 0 : n === 2 ? 120 : n === 3 ? 110 : 70, kick: 0 }));
  this.ball = { x: 400, y: 230, vx: randomRange(-120, 120), vy: randomRange(-80, 80) };
  this.sc = [0, 0];
  this.target = 0;
  this.done = false;
  this.ky = 0;
  byId('mgS').textContent = 'Sen (kırmızı) 0 – 0 ' + this.opp + ' (mavi)';
  setMiniGameMessage(
    'Fareyle çubukları yukarı aşağı oynat, tıklayarak (ya da boşlukla) vuruş yap. 5 golü atan kazanır.'
  );
};
langirtGame.lim = r => (230 - 40 - (r.n - 1) / 2 * r.sp - 16);
langirtGame.move = function (x, y) { this.target = y - this.cy; };
langirtGame.down = function (x, y) {
  this.move(x, y);
  this.kickAll(0);
};
langirtGame.key = function (k) {
  if (k === ' ') this.kickAll(0);
  if (k === 'w' || k === 'arrowup') this.target -= 30;
  if (k === 's' || k === 'arrowdown') this.target += 30;
};
langirtGame.kickAll = function (t) {
  for (const r of this.rods) {
    if (r.t === t && r.kick <= 0) r.kick = .24;
  }
};
langirtGame.men = function (r) {
  const L = [];
  for (let i = 0; i < r.n; i++) L.push(this.cy + r.o + (i - (r.n - 1) / 2) * r.sp);
  return L;
};
langirtGame.update = function (dt) {
  if (this.done) return;
  dt = Math.min(dt, .033);
  const b = this.ball;
  for (const r of this.rods) {
    const lim = langirtGame.lim(r);
    let want;
    if (r.t === 0) {
      want = this.target;
    } else {
      const ms = this.men(r);
      let best = 0, bd = 1e9;
      ms.forEach((m, i) => {
        const d = Math.abs(m - b.y);
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      want = r.o + (b.y - ms[best]) * .9;
    }
    want = Math.max(-lim, Math.min(lim, want));
    const max = (r.t === 0 ? 900 : 330) * dt;
    r.o += Math.max(-max, Math.min(max, want - r.o));
    r.kick -= dt;
    if (r.t === 1 && r.kick <= 0) {
      const ms = this.men(r);
      if (Math.abs(b.x - r.x) < 36 && b.x > r.x - 6 && ms.some(m => Math.abs(m - b.y) < 22)) r.kick = .24;
    }
  }
  const S = 4, h = dt / S;
  for (let s = 0; s < S; s++) {
    b.x += b.vx * h;
    b.y += b.vy * h;
    const f = Math.exp(-.35 * h);
    b.vx *= f;
    b.vy *= f;
    if (b.y < this.Y0 + 9) {
      b.y = this.Y0 + 9;
      b.vy = Math.abs(b.vy) * .9;
    }
    if (b.y > this.Y1 - 9) {
      b.y = this.Y1 - 9;
      b.vy = -Math.abs(b.vy) * .9;
    }
    if (b.x < this.X0 + 9) {
      if (b.y > this.gy[0] && b.y < this.gy[1]) return this.goal(1);
      b.x = this.X0 + 9;
      b.vx = Math.abs(b.vx) * .9;
    }
    if (b.x > this.X1 - 9) {
      if (b.y > this.gy[0] && b.y < this.gy[1]) return this.goal(0);
      b.x = this.X1 - 9;
      b.vx = -Math.abs(b.vx) * .9;
    }
    for (const r of this.rods) {
      for (const my of this.men(r)) {
        if (Math.abs(b.x - r.x) < 7 + 9 && Math.abs(b.y - my) < 12 + 9) {
          const dir = r.t === 0 ? 1 : -1;
          if (r.kick > 0) {
            b.vx = dir * randomRange(650, 820);
            b.vy = (b.y - my) * 16 + randomRange(-60, 60);
            if (audioCtx) playTone('sine', 220, audioCtx.currentTime, .002, .15, .05, sfxBus, 110);
          } else {
            b.vx = -b.vx * .7 || dir * 60;
            b.vy += (b.y - my) * 3;
          }
          b.x = r.x + Math.sign(b.x - r.x || dir) * (16 + .5);
        }
      }
    }
  }
  if (Math.hypot(b.vx, b.vy) < 25) {
    b.vx += randomRange(-30, 30);
    b.vy += randomRange(-30, 30);
  }
};
langirtGame.goal = function (t) {
  this.sc[t]++;
  byId('mgS').textContent = 'Sen (kırmızı) ' + this.sc[0] + ' – ' + this.sc[1] + ' ' + this.opp + ' (mavi)';
  if (audioCtx) playCheer && playCheer();
  setMiniGameMessage(
    t === 0 ? randomPick(['GOOOL! Köşeye!', 'Gol! Rakip bakakaldı!']) : this.opp + ': "Gol! Hadi bakalım!"'
  );
  const b = this.ball;
  b.x = 400;
  b.y = 230;
  b.vx = (t === 0 ? -1 : 1) * randomRange(80, 140);
  b.vy = randomRange(-80, 80);
  if (this.sc[t] >= 5) {
    this.done = true;
    this.result = { win: t === 0 };
    setMiniGameButtons([{ t: 'Kapat', f: () => closeMiniGame(this.result) }]);
    setMiniGameMessage(
      t === 0
        ? 'Kazandın ' + this.sc[0] + '–' + this.sc[1] + '! ' + this.opp + ': "Rövanş istiyorum!"'
        : this.opp + ' kazandı ' + this.sc[1] + '–' + this.sc[0] + '. "Antrenman yap, gel!"'
    );
  }
};
langirtGame.draw = function (c) {
  const W = miniGame.W, H = miniGame.H;
  c.fillStyle = '#3a2a1c';
  roundRect(c, 0, 0, W, H, 18);
  c.fill();
  c.fillStyle = '#2f8a4a';
  c.fillRect(this.X0, this.Y0, this.X1 - this.X0, this.Y1 - this.Y0);
  c.strokeStyle = 'rgba(255,255,255,.7)';
  c.lineWidth = 2;
  c.strokeRect(this.X0, this.Y0, this.X1 - this.X0, this.Y1 - this.Y0);
  c.beginPath();
  c.moveTo(W / 2, this.Y0);
  c.lineTo(W / 2, this.Y1);
  c.stroke();
  c.beginPath();
  c.arc(W / 2, this.cy, 48, 0, 7);
  c.stroke();
  c.fillStyle = '#111';
  c.fillRect(this.X0 - 10, this.gy[0], 10, this.gy[1] - this.gy[0]);
  c.fillRect(this.X1, this.gy[0], 10, this.gy[1] - this.gy[0]);
  for (const r of this.rods) {
    c.fillStyle = '#c9ccd0';
    c.fillRect(r.x - 2, 8, 4, H - 16);
    for (const my of this.men(r)) {
      const k = r.kick > 0 ? (r.t === 0 ? 6 : -6) : 0;
      c.fillStyle = r.t === 0 ? '#c0392b' : '#1f4e9a';
      roundRect(c, r.x - 7 + k, my - 12, 14, 24, 4);
      c.fill();
      c.fillStyle = '#e8c9a0';
      c.beginPath();
      c.arc(r.x + k * .3, my, 5, 0, 7);
      c.fill();
    }
  }
  const b = this.ball;
  c.beginPath();
  c.arc(b.x, b.y, 9, 0, 7);
  c.fillStyle = '#f8f8f2';
  c.fill();
  c.strokeStyle = '#999';
  c.lineWidth = 1;
  c.stroke();
};
