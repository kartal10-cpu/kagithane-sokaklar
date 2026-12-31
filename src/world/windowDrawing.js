// Cephe resimlerindeki pencerelerin ortak çizimleri. Ölçüler 64 birimlik hücreye göredir;
// resim FACADE_SCALE kat büyük çizildiği için yakından da net görünür.
import { isTouch } from '../core/renderer.js';
import { makeCanvas } from './textures.js';

export const FACADE_SCALE = isTouch ? 2 : 4;

export function scaledCanvas(scale, draw) {
  return makeCanvas(256 * scale, 256 * scale, c => {
    c.scale(scale, scale);
    draw(c, 256, 256);
  });
}

function gradient(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([t, col]) => g.addColorStop(t, col));
  return g;
}

const FOLD = [[0, 'rgba(40,38,34,.38)'], [.5, 'rgba(255,255,255,.12)'], [1, 'rgba(40,38,34,.1)']];

// Cam: üstü karanlık oda, altı gökyüzü yansıması; split kadarında kıvrımlı perde
export function drawGlass(c, x, y, w, h, split = .45) {
  c.fillStyle = gradient(c, x, y, x, y + h, [[0, '#1d2228'], [.55, '#39434c'], [1, '#5b6973']]);
  c.fillRect(x, y, w, h);
  const cw = w * split;
  c.fillStyle = gradient(c, x, y, x, y + h, [[0, '#8b8880'], [.3, '#b5b1a7'], [1, '#a5a198']]);
  c.fillRect(x, y, cw, h);
  for (let k = 0; k < cw; k += 2.4) {
    c.fillStyle = gradient(c, x + k, 0, x + k + 2.4, 0, FOLD);
    c.fillRect(x + k, y, Math.min(2.4, cw - k), h);
  }
  // çapraz ince yansıma
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = 'rgba(200,220,235,.1)';
  c.beginPath();
  c.moveTo(x + w * .55, y);
  c.lineTo(x + w * .8, y);
  c.lineTo(x + w * .45, y + h);
  c.lineTo(x + w * .2, y + h);
  c.fill();
  c.restore();
}

// Pencere duvarın içine gömülü dursun: üstte ve solda gölge, dışta ince koyu çizgi, altta yağmur izi
export function drawRecess(c, [x, y, w, h]) {
  c.fillStyle = gradient(c, 0, y, 0, y + 7, [[0, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]);
  c.fillRect(x, y, w, 7);
  c.fillStyle = gradient(c, x, 0, x + 3, 0, [[0, 'rgba(0,0,0,.4)'], [1, 'rgba(0,0,0,0)']]);
  c.fillRect(x, y, 3, h);
  c.strokeStyle = 'rgba(0,0,0,.45)';
  c.lineWidth = .5;
  c.strokeRect(x, y, w, h);
}

export function drawStains(c, [x, y, w, h]) {
  const y0 = y + h;
  c.fillStyle = gradient(c, 0, y0, 0, y0 + 2.5, [[0, 'rgba(30,26,20,.5)'], [1, 'rgba(30,26,20,0)']]);
  c.fillRect(x, y0, w, 2.5);
  for (const [t, len, a] of [[.04, 9, .2], [.13, 5, .12], [.9, 11, .22], [.8, 6, .1]]) {
    c.fillStyle = gradient(c, 0, y0, 0, y0 + len, [[0, `rgba(45,38,28,${a})`], [1, 'rgba(45,38,28,0)']]);
    c.fillRect(x + w * t, y0, 2.2, len);
  }
}

// Pürüzlülük resmi: yeşil kanal pürüz, kırmızı kanal "burası duvar" (wallSurfaces.js)
export function drawRoughness(c, w, h, frames, panes) {
  c.fillStyle = 'rgb(255,235,0)';
  c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgb(0,130,0)';
  for (const r of frames) c.fillRect(...r);
  c.fillStyle = 'rgb(0,22,0)';
  for (const r of panes) c.fillRect(...r);
}

// Yanan pencere: tepesi parlak, perdesi kıvrımlı
export function drawLitWindow(c, [x, y, w, h], color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
  c.fillStyle = gradient(c, 0, y, 0, y + h, [[0, 'rgba(60,25,0,.1)'], [.25, 'rgba(0,0,0,0)'], [1, 'rgba(50,20,0,.6)']]);
  c.fillRect(x, y, w, h);
  for (let k = 0; k < w; k += 2.6) {
    c.fillStyle = gradient(c, x + k, 0, x + k + 2.6, 0, [[0, 'rgba(70,35,0,.4)'], [1, 'rgba(0,0,0,0)']]);
    c.fillRect(x + k, y, Math.min(2.6, w - k), h);
  }
}
