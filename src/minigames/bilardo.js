// Bilardo mini oyunu.
import { byId } from '../core/utils.js';
import { randomRange } from '../core/periodic.js';
import { audioCtx, sfxBus, playTone } from '../systems/audio.js';
import { miniGame, closeMiniGame, setMiniGameMessage, roundRect, setMiniGameButtons } from './core.js';

// ---------- BİLARDO ----------
export const bilardoGame = { title: 'Bilardo' };
export const ballColors = [
  '#f4f4f4', '#e8c51a', '#1f4fb0', '#c0392b', '#6a2a8a', '#e67e22', '#1f8a4c', '#7a1f1f', '#111111',
];
bilardoGame.init = function (o) {
  this.opp = o.opp || 'Cengo';
  const W = 900, H = 480;
  this.r = 11;
  this.X0 = 34;
  this.Y0 = 34;
  this.X1 = W - 34;
  this.Y1 = H - 34;
  this.pk = [
    [this.X0, this.Y0],
    [W / 2, this.Y0 - 4],
    [this.X1, this.Y0],
    [this.X0, this.Y1],
    [W / 2, this.Y1 + 4],
    [this.X1, this.Y1],
  ];
  this.b = [{ n: 0, x: 240, y: H / 2, vx: 0, vy: 0, in: false }];
  const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
  let k = 0;
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i <= row; i++) {
      this.b.push({
        n: order[k++],
        x: 620 + row * this.r * 1.75,
        y: H / 2 + (i - row / 2) * this.r * 2.02,
        vx: 0,
        vy: 0,
        in: false,
      });
    }
  }
  this.turn = 0;
  this.grp = [null, null];
  this.state = 'aim';
  this.aim = 0;
  this.power = 0;
  this.charge = false;
  this.done = false;
  byId('mgS').textContent = 'Sen – ' + this.opp;
  setMiniGameMessage(
    'Fareyle nişan al, basılı tut ve gücü ayarlayıp bırak. Önce kendi grubundaki topları (düz ya da çizgili) sok, en son 8 numarayı.'
  );
};
bilardoGame.move = function (x, y) {
  if (this.turn !== 0 || this.state !== 'aim') return;
  const c = this.b[0];
  this.aim = Math.atan2(y - c.y, x - c.x);
};
bilardoGame.down = function (x, y) {
  if (this.done || this.turn !== 0 || this.state !== 'aim') return;
  this.move(x, y);
  this.charge = true;
  this.ct = 0;
};
bilardoGame.up = function () {
  if (!this.charge) return;
  this.charge = false;
  this.shoot(this.aim, Math.max(.08, this.power));
};
bilardoGame.key = function (k) {
  if (k === ' ' && this.turn === 0 && this.state === 'aim') {
    if (!this.charge) {
      this.charge = true;
      this.ct = 0;
    } else {
      this.charge = false;
      this.shoot(this.aim, Math.max(.08, this.power));
    }
  }
  if (k === 'a' || k === 'arrowleft') this.aim -= .03;
  if (k === 'd' || k === 'arrowright') this.aim += .03;
};
bilardoGame.shoot = function (a, p) {
  const c = this.b[0];
  const sp = p * 1500;
  c.vx = Math.cos(a) * sp;
  c.vy = Math.sin(a) * sp;
  this.state = 'move';
  this.first = null;
  this.potted = [];
  if (audioCtx) playTone('sine', 300, audioCtx.currentTime, .002, .15, .05, sfxBus, 150);
};
bilardoGame.update = function (dt) {
  if (this.charge) {
    this.ct += dt;
    this.power = (1 - Math.cos(this.ct * 2.6)) / 2;
  }
  if (this.state !== 'move') return;
  const r = this.r, S = 8;
  const h = Math.min(dt, .03) / S;
  let moving = false;
  for (let s = 0; s < S; s++) {
    for (const b of this.b) {
      if (b.in) continue;
      b.x += b.vx * h;
      b.y += b.vy * h;
      const f = Math.exp(-1.6 * h);
      b.vx *= f;
      b.vy *= f;
      if (Math.hypot(b.vx, b.vy) < 9) {
        b.vx = b.vy = 0;
      }
      for (const [px, py] of this.pk) {
        if (Math.hypot(b.x - px, b.y - py) < (px === 450 ? 18 : 21)) {
          b.in = true;
          b.vx = b.vy = 0;
          this.potted.push(b.n);
          if (audioCtx) playTone('sine', 180, audioCtx.currentTime, .003, .12, .15, sfxBus, 90);
          break;
        }
      }
      if (b.in) continue;
      if (b.x < this.X0 + r) {
        b.x = this.X0 + r;
        b.vx = -b.vx * .82;
      }
      if (b.x > this.X1 - r) {
        b.x = this.X1 - r;
        b.vx = -b.vx * .82;
      }
      if (b.y < this.Y0 + r) {
        b.y = this.Y0 + r;
        b.vy = -b.vy * .82;
      }
      if (b.y > this.Y1 - r) {
        b.y = this.Y1 - r;
        b.vy = -b.vy * .82;
      }
    }
    for (let i = 0; i < this.b.length; i++) {
      const a = this.b[i];
      if (a.in) continue;
      for (let j = i + 1; j < this.b.length; j++) {
        const c = this.b[j];
        if (c.in) continue;
        const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy);
        if (d < 2 * r && d > 0) {
          const nx = dx / d, ny = dy / d;
          const ov = 2 * r - d;
          a.x -= nx * ov / 2;
          a.y -= ny * ov / 2;
          c.x += nx * ov / 2;
          c.y += ny * ov / 2;
          const rv = (a.vx - c.vx) * nx + (a.vy - c.vy) * ny;
          if (rv > 0) {
            a.vx -= rv * nx * .98;
            a.vy -= rv * ny * .98;
            c.vx += rv * nx * .98;
            c.vy += rv * ny * .98;
            if (this.first == null && (a.n === 0 || c.n === 0)) this.first = a.n === 0 ? c.n : a.n;
            if (audioCtx && rv > 60) {
              playTone('sine', 1400, audioCtx.currentTime, .001, Math.min(.1, rv / 4000), .03, sfxBus);
            }
          }
        }
      }
    }
  }
  for (const b of this.b) {
    if (!b.in && (b.vx || b.vy)) moving = true;
  }
  if (!moving) this.resolve();
};
export const ballGroup = n => n === 0 || n === 8 ? null : n < 8 ? 'düz' : 'çizgili';
bilardoGame.resolve = function () {
  const t = this.turn, me = this.grp[t];
  let foul = false, keep = false, why = '';
  const cueIn = this.potted.includes(0);
  if (cueIn) {
    foul = true;
    why = 'Beyaz top deliğe gitti, faul!';
  } else if (this.first == null) {
    foul = true;
    why = 'Hiçbir topa değmedi, faul!';
  } else if (me && ballGroup(this.first) !== me && !(this.first === 8 && this.cleared(t))) {
    foul = true;
    why = 'Önce kendi grubuna vurmalıydı, faul!';
  }
  const objs = this.potted.filter(n => n !== 0 && n !== 8);
  if (!me && objs.length && !foul) {
    this.grp[t] = ballGroup(objs[0]);
    this.grp[1 - t] = this.grp[t] === 'düz' ? 'çizgili' : 'düz';
  }
  if (this.potted.includes(8)) {
    const win = !foul && this.cleared(t, true);
    return this.end(win ? t : 1 - t, win ? '8 numarayı soktu!' : '8 numara erken gitti!');
  }
  if (!foul && objs.some(n => ballGroup(n) === this.grp[t])) keep = true;
  if (cueIn) {
    const c = this.b[0];
    c.in = false;
    c.x = 240;
    c.y = 240;
    c.vx = c.vy = 0;
  }
  if (!keep) this.turn = 1 - t;
  this.state = 'aim';
  const nm = this.turn === 0 ? 'Sen' : this.opp;
  setMiniGameMessage(
    (why ? why + ' ' : '') +
      (keep ? 'Bir top daha soktu, sıra yine ' + (t === 0 ? 'sende' : this.opp + '\'da') + '.' : 'Sıra: ' + nm + '.') +
      (this.grp[0] ? ' (Senin grubun: ' + this.grp[0] + ')' : '')
  );
  if (this.turn === 1) setTimeout(() => this.ai(), 900);
};
bilardoGame.cleared = function (t, after) {
  const g = this.grp[t];
  if (!g) return false;
  return this.b.every(b => b.n === 0 || b.n === 8 || ballGroup(b.n) !== g || b.in);
};
bilardoGame.ai = function () {
  if (this.done) return;
  const c = this.b[0], r = this.r, g = this.grp[1];
  const tg = this.b.filter(b =>
    !b.in && b.n !== 0 && (g ? (ballGroup(b.n) === g || (b.n === 8 && this.cleared(1))) : b.n !== 8));
  let best = null, bs = -1e9;
  const clear = (ax, ay, bx, by, ign) => {
    for (const o of this.b) {
      if (o.in || ign.includes(o)) continue;
      const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
      const t = Math.max(0, Math.min(1, ((o.x - ax) * dx + (o.y - ay) * dy) / (L * L)));
      if (Math.hypot(ax + dx * t - o.x, ay + dy * t - o.y) < 2 * r) return false;
    }
    return true;
  };
  for (const b of tg) {
    for (const [px, py] of this.pk) {
      const dx = px - b.x, dy = py - b.y, L = Math.hypot(dx, dy);
      const gx = b.x - dx / L * 2 * r, gy = b.y - dy / L * 2 * r;
      const ax = gx - c.x, ay = gy - c.y, AL = Math.hypot(ax, ay);
      const cut = (ax * dx + ay * dy) / (AL * L);
      if (cut < .25) continue;
      const ok = clear(c.x, c.y, gx, gy, [c, b]) && clear(b.x, b.y, px, py, [b]);
      const sc = cut * 3 - (AL + L) / 700 + (ok ? 2 : -3);
      if (sc > bs) {
        bs = sc;
        best = { a: Math.atan2(ay, ax), p: Math.min(.95, .25 + (AL + L) / 1400) };
      }
    }
  }
  if (!best) {
    const b = tg[0] || this.b.find(b => !b.in && b.n !== 0);
    best = { a: Math.atan2(b.y - c.y, b.x - c.x), p: .45 };
  }
  this.aim = best.a;
  setMiniGameMessage(this.opp + ' nişan alıyor…');
  setTimeout(() => this.shoot(best.a + randomRange(-.025, .025), best.p), 700);
};
bilardoGame.end = function (w, why) {
  this.done = true;
  this.result = { win: w === 0 };
  setMiniGameButtons([{ t: 'Kapat', f: () => closeMiniGame(this.result) }]);
  setMiniGameMessage(
    why +
      ' ' +
      (
        w === 0
          ? 'Kazandın! ' + this.opp + ': "Kanka bilardoda da mı yenildim?"'
          : this.opp + ' kazandı: "Hadi kanka, bir el daha!"'
      )
  );
};
bilardoGame.draw = function (c) {
  const W = miniGame.W, H = miniGame.H;
  c.fillStyle = '#5a3418';
  roundRect(c, 0, 0, W, H, 22);
  c.fill();
  c.fillStyle = '#1f7a45';
  c.fillRect(this.X0 - 6, this.Y0 - 6, this.X1 - this.X0 + 12, this.Y1 - this.Y0 + 12);
  c.fillStyle = '#238a4e';
  c.fillRect(this.X0, this.Y0, this.X1 - this.X0, this.Y1 - this.Y0);
  for (const [px, py] of this.pk) {
    c.beginPath();
    c.arc(px, py, px === 450 ? 17 : 20, 0, 7);
    c.fillStyle = '#0c0c0c';
    c.fill();
  }
  c.strokeStyle = 'rgba(255,255,255,.15)';
  c.beginPath();
  c.moveTo(240, this.Y0);
  c.lineTo(240, this.Y1);
  c.stroke();
  const cb = this.b[0];
  if (this.state === 'aim' && !cb.in && !this.done) {
    const ca = Math.cos(this.aim), sa = Math.sin(this.aim);
    if (this.turn === 0) {
      c.setLineDash([6, 6]);
      c.strokeStyle = 'rgba(255,255,255,.55)';
      c.beginPath();
      c.moveTo(cb.x, cb.y);
      c.lineTo(cb.x + ca * 420, cb.y + sa * 420);
      c.stroke();
      c.setLineDash([]);
    }
    const back = 14 + this.power * 60;
    c.strokeStyle = '#d9b77a';
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(cb.x - ca * back, cb.y - sa * back);
    c.lineTo(cb.x - ca * (back + 300), cb.y - sa * (back + 300));
    c.stroke();
    c.lineWidth = 1;
  }
  for (const b of this.b) {
    if (b.in) continue;
    c.beginPath();
    c.arc(b.x, b.y, this.r, 0, 7);
    const col = b.n === 0 ? '#f8f8f2' : ballColors[b.n > 8 ? b.n - 8 : b.n];
    c.fillStyle = b.n > 8 ? '#f8f8f2' : col;
    c.fill();
    if (b.n > 8) {
      c.save();
      c.beginPath();
      c.arc(b.x, b.y, this.r, 0, 7);
      c.clip();
      c.fillStyle = col;
      c.fillRect(b.x - this.r, b.y - this.r * .55, this.r * 2, this.r * 1.1);
      c.restore();
    }
    if (b.n) {
      c.beginPath();
      c.arc(b.x, b.y, this.r * .48, 0, 7);
      c.fillStyle = '#fff';
      c.fill();
      c.fillStyle = '#111';
      c.font = 'bold 9px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(b.n, b.x, b.y + .5);
    }
    c.beginPath();
    c.arc(b.x - 3, b.y - 4, 3, 0, 7);
    c.fillStyle = 'rgba(255,255,255,.5)';
    c.fill();
  }
  if (this.charge) {
    c.fillStyle = 'rgba(0,0,0,.5)';
    c.fillRect(W / 2 - 100, H - 26, 200, 14);
    c.fillStyle = this.power > .8 ? '#e74c3c' : '#f2b134';
    c.fillRect(W / 2 - 100, H - 26, 200 * this.power, 14);
  }
  const pr = (t, x) => {
    const g = this.grp[t];
    c.fillStyle = '#fff';
    c.font = 'bold 13px sans-serif';
    c.textAlign = x < W / 2 ? 'left' : 'right';
    c.fillText((t ? this.opp : 'Sen') + (g ? ' · ' + g : '') + (this.turn === t ? ' ◀' : ''), x, 22);
  };
  pr(0, 40);
  pr(1, W - 40);
};
