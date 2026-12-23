// Haritanın değişmeyen kısmı: yollar, binalar, dükkân simgeleri ve yazılar. Küçük ve büyük harita bunu kullanır.
import {
  cityBlocks, cityBounds, districtEdgesX, districtEdgesZ, districtInfo, mainRoadWidth, roads,
} from '../world/layout.js';
import { buildings, places, shops } from '../world/cityBuild.js';
import { businessTypes } from '../world/businesses.js';
import neighborhoodData from '../../data/map/neighborhoods.json';

const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const TEXT_FONT = 'Barlow,system-ui,sans-serif';
const COLORS = {
  ground: '#5b6b45',
  block: '#b3ac9d',
  building: '#dcd4c3',
  plaza: '#cdbf9f',
  green: '#86b062',
  mainRoad: '#f7eed4',
  street: '#ebe5d6',
  prison: '#8d8a84',
  enemy: 'rgba(196,24,24,.42)',
};

// Haritada simgesi olan yerler. label: büyük haritadaki yazı.
function mapPlaces() {
  const list = shops.map(s => ({
    x: s.fx, z: s.fz, color: s.col, icon: businessTypes[s.type].icon, label: s.name,
  }));
  list.push({ x: places.bufe.x, z: places.bufe.z + 2, color: '#b8402f', icon: '🥪', label: 'Büfe' });
  list.push({ x: places.home.fx, z: places.home.fz, color: '#2f86d6', icon: '🏠', label: 'EVİN', home: true });
  return list;
}

// Şehrin zemini. ctx dünya metresiyle çizecek şekilde ayarlanmış olmalı.
export function drawMapGround(ctx) {
  const rect = (x0, z0, x1, z1) => ctx.fillRect(x0, z0, x1 - x0, z1 - z0);
  ctx.fillStyle = COLORS.street;
  // önce bütün şehir asfalt
  rect(cityBounds.x0, cityBounds.z0, cityBounds.x1, cityBounds.z1);
  for (const r of roads) {
    if (r.main) continue;
    if (r.v) rect(r.c - r.w / 2, r.a, r.c + r.w / 2, r.b);
    else rect(r.a, r.c - r.w / 2, r.b, r.c + r.w / 2);
  }
  ctx.fillStyle = COLORS.mainRoad;
  const e = mainRoadWidth / 2; // ana yollar köşelerde birbirine kadar uzar
  for (const r of roads) {
    if (!r.main) continue;
    if (r.v) rect(r.c - e, r.a - e, r.c + e, r.b + e);
    else rect(r.a - e, r.c - e, r.b + e, r.c + e);
  }
  for (const b of cityBlocks) {
    const plaza = districtInfo[b.d].kind === 'plaza';
    ctx.fillStyle = plaza ? COLORS.plaza : COLORS.block;
    rect(b.x0, b.z0, b.x1, b.z1);
  }
  ctx.fillStyle = COLORS.building;
  for (const b of buildings) rect(b.x0, b.z0, b.x1, b.z1);
  ctx.fillStyle = COLORS.green;
  for (const s of places.parkStrips) rect(s.x0, s.z0, s.x1, s.z1);
  if (places.pitch) {
    ctx.fillStyle = '#4f9d45';
    rect(places.pitch.x - 22, places.pitch.z - 13, places.pitch.x + 22, places.pitch.z + 13);
  }
  const p = places.prison.box;
  ctx.fillStyle = COLORS.prison;
  rect(p.x0, p.z0, p.x1, p.z1);
  // düşman mahalle kırmızı görünür
  ctx.fillStyle = COLORS.enemy;
  for (const n of neighborhoodAreas()) if (n.name === ENEMY) rect(n.x0, n.z0, n.x1, n.z1);
}

const ENEMY = 'Nurtepe';

// Semtlerin alanı: aynı adı taşıyan yan yana kareler tek alan sayılır.
function neighborhoodAreas() {
  const areas = [];
  neighborhoodData.grid.forEach((row, j) => row.forEach((name, i) => {
    if (!name) return;
    if (i && row[i - 1] === name) areas[areas.length - 1].x1 = districtEdgesX[i + 1];
    else {
      areas.push({
        name, x0: districtEdgesX[i], x1: districtEdgesX[i + 1], z0: districtEdgesZ[j], z1: districtEdgesZ[j + 1],
      });
    }
  }));
  return areas;
}

function drawIcon(ctx, x, y, r, place) {
  ctx.fillStyle = place.color;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = r * .18;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `${r * 1.15}px ${EMOJI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(place.icon, x, y + r * .08);
}

// Küçük haritanın resmi: half = kenara kadar metre, scale = metre başına piksel
export function buildMiniImage(half, scale) {
  const c = document.createElement('canvas');
  c.width = c.height = Math.ceil(half * 2 * scale);
  const ctx = c.getContext('2d');
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(half, half);
  drawMapGround(ctx);
  ctx.restore();
  for (const p of mapPlaces()) drawIcon(ctx, (p.x + half) * scale, (p.z + half) * scale, 12, p);
  return c;
}

// ---------- büyük harita ----------
// Büyük haritanın gösterdiği kare (dünya metresi). Tıklanan yer de bununla bulunur (gps.js).
export function mapView() {
  const { x0, x1, z0, z1 } = cityBounds;
  const size = Math.max(x1 - x0, z1 - z0) + mainRoadWidth + 24;
  return { x0: (x0 + x1 - size) / 2, z0: (z0 + z1 - size) / 2, size };
}

const overlap = (a, b) =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

// Yazıyı, dolu kutulara en az değen aday yere koyar (adaylar tercih sırasında) ve o yeri dolu sayar.
function placeLabel(taken, w, h, candidates, limit) {
  let best = null, bestScore = Infinity;
  candidates.forEach(([x, y], i) => {
    const box = { x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2, x, y };
    const outside = box.x0 < 4 || box.y0 < 4 || box.x1 > limit - 4 || box.y1 > limit - 4;
    const score = taken.reduce((sum, t) => sum + overlap(box, t), 0) + i * .5 + (outside ? 1e5 : 0);
    if (score < bestScore) {
      best = box;
      bestScore = score;
    }
  });
  taken.push(best);
  return best;
}

function drawLabel(ctx, text, x, y, color, outline) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(25,20,14,.9)';
  ctx.lineWidth = outline;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// W: haritanın çizim genişliği, density: keskinlik katı (2 = iki kat çözünürlük)
export function buildBigImage(W, density) {
  const view = mapView(), s = W / view.size;
  const c = document.createElement('canvas');
  c.width = c.height = W * density;
  const ctx = c.getContext('2d');
  ctx.scale(density, density);
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, 0, W, W);
  ctx.save();
  ctx.scale(s, s);
  ctx.translate(-view.x0, -view.z0);
  drawMapGround(ctx);
  ctx.restore();

  const at = (x, z) => [(x - view.x0) * s, (z - view.z0) * s];
  const R = 12, icons = mapPlaces().map(p => ({ ...p, at: at(p.x, p.z) }));
  const taken = icons.map(({ at: [x, y] }) => ({ x0: x - R - 2, x1: x + R + 2, y0: y - R - 2, y1: y + R + 2 }));

  // semt adları: adanın ortası doluysa yukarı ya da aşağı kayar
  const districts = [];
  for (const { name, x0, x1, z0, z1 } of neighborhoodAreas()) {
    const [x, y0] = at((x0 + x1) / 2, z0), [, y1] = at(0, z1);
    const room = (x1 - x0) * s - 8, text = name.toLocaleUpperCase('tr-TR');
    let size = 23;
    do ctx.font = `800 ${--size}px ${TEXT_FONT}`;
    while (size > 12 && ctx.measureText(text).width > room);
    const mid = (y0 + y1) / 2, reach = (y1 - y0) / 2 - 24;
    const ys = [0, -.3, .3, -.6, .6, -.9, .9].map(k => [x, mid + k * reach]);
    const box = placeLabel(taken, ctx.measureText(text).width, size, ys, W);
    districts.push([text, box.x, box.y, ctx.font, name === ENEMY ? '#ff8d7d' : '#ffe2a8']);
  }
  for (const p of icons) drawIcon(ctx, ...p.at, R, p);
  for (const [text, x, y, font, color] of districts) {
    ctx.font = font;
    drawLabel(ctx, text, x, y, color, 5);
  }

  ctx.font = `700 14px ${TEXT_FONT}`;
  for (const p of icons) {
    const [x, y] = p.at, w = ctx.measureText(p.label).width, side = R + 5 + w / 2;
    const spots = [[0, R + 10], [0, -R - 10], [side, 0], [-side, 0]];
    for (const dx of [-w / 3, w / 3]) spots.push([dx, R + 10], [dx, -R - 10]);
    const box = placeLabel(taken, w + 2, 15, spots.map(([dx, dy]) => [x + dx, y + dy]), W);
    drawLabel(ctx, p.label, box.x, box.y, p.home ? '#8fd0ff' : '#fff', 4);
  }
  return c;
}
