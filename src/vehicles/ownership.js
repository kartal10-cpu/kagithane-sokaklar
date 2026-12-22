// Araç sahipliği: galeri, araç alma-satma, park yerleri.
import { byId, randomPick, random } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { roadEdges } from '../world/layout.js';
import { shops } from '../world/cityBuild.js';
import { obstacleAt } from '../world/collision.js';
import { npcs, player, parkedCars, clockMinutes, money } from '../core/state.js';
import { addMoney, toast } from '../ui/dialogue.js';
import { findShop } from '../npc/npcs.js';
import { edgePosition, makeParkedCar, randomEdgeNear } from '../npc/population.js';
import { mapScale } from '../ui/minimap.js';
import { saveGame } from '../systems/save.js';
import { formatTime } from '../ui/pause.js';
import {
  phoneApps,
  phoneState,
  phoneElement,
  phoneHeader,
  togglePhone,
  renderPhone,
  sendMsg,
  setRenderPhone,
} from '../ui/phone.js';
import { setWaypoint } from '../ui/gps.js';
import { randomRange } from '../core/periodic.js';
import { vehicleNames } from './vehicleModels.js';
import { currentStep, market, wedding } from '../game.js';

// ================= AŞAMA C+: araç sahipliği, galeri, düzenli park =================
export const ownedVehicles = [];
// Eski kayıtlardaki araç adları → galerideki yeni adları (fiyatı bulmak için)
const oldCatalogNames = {
  'Scooter': 'Honda PCX 125',
  'Motosiklet 125cc': 'CG 125',
  'Fiat Tempra': 'VW Golf 7',
  'Panelvan': 'Fiat Doblo',
};
export const vehicleCatalog = [
  { type: 'moto', name: 'CG 125', price: 1200 },
  { type: 'moto', name: 'Honda PCX 125', price: 1800 },
  { type: 'sedan', name: 'Tofaş Şahin', price: 4000 },
  { type: 'panelvan', name: 'Fiat Doblo', price: 6500 },
  { type: 'sedan', name: 'VW Golf 7', price: 12000 },
];
export const paintColors = [
  ['Kırmızı', '#b32b25'],
  ['Beyaz', '#f1efe8'],
  ['Siyah', '#2a2a2a'],
  ['Lacivert', '#1f3a6b'],
  ['Gümüş', '#a9adb1'],
  ['Yeşil', '#3a6a3a'],
];

export function findCurbSpot(x, z, moto) {
  let best = null, bd = 1e9;
  for (const e of roadEdges) {
    const r = e.r;
    const a = Math.min(r.v ? e.A.z : e.A.x, r.v ? e.B.z : e.B.x),
      b = Math.max(r.v ? e.A.z : e.A.x, r.v ? e.B.z : e.B.x);
    const along = r.v ? z : x;
    if (along < a + 12 || along > b - 12) continue;
    const d = Math.abs((r.v ? x : z) - r.c);
    if (d < bd) {
      bd = d;
      best = { e, along };
    }
  }
  if (!best || bd > 60) return null;
  const r = best.e.r;
  const side = Math.sign((r.v ? x : z) - r.c) || 1;
  const off = moto ? r.w / 2 + 1.3 : r.w / 2 + .15;
  let along = best.along;
  for (let k = 0; k < 8; k++) {
    const px = r.v ? r.c + side * off : along, pz = r.v ? along : r.c + side * off;
    let free = !parkedCars.some(c => Math.hypot(c.x - px, c.z - pz) < 5.5);
    if (free) {
      return { x: px, z: pz, h: r.v ? 0 : Math.PI / 2, half: !moto, side, v: r.v, road: r };
    }
    along += (k % 2 ? -1 : 1) * 6 * (k + 1);
  }
  return null;
}

export function parkHalfOnCurb(c, sp) {
  if (sp && sp.half) {
    c.m.position.y = .09;
    c.m.rotation.set(0, c.h, (sp.v ? -1 : 1) * sp.side * .05, 'YXZ');
  }
}

export function addOwned(v) {
  const c = makeParkedCar(v.x, v.z, v.h || 0, {
    type: v.type,
    name: v.name,
    col: v.col,
    fuel: v.fuel != null ? v.fuel : 1,
  });
  c.owned = true;
  c.keep = true;
  c.dmg = v.dmg || 0;
  c.col = v.col;
  c.price = v.price ||
    (vehicleCatalog.find(o => o.name === (oldCatalogNames[v.name] || v.name)) || { price: 3000 }).price;
  ownedVehicles.push(c);
  return c;
}

export function buyVehicle(item, col) {
  const g = findShop('jilet');
  addMoney(-item.price);
  const sp = findCurbSpot(g.x + g.nx * 5, g.z + g.nz * 5, item.type === 'moto') ||
    { x: g.x + g.nx * 6, z: g.z + g.nz * 6, h: 0 };
  const c = addOwned({ type: item.type, name: item.name, col, fuel: 1, x: sp.x, z: sp.z, h: sp.h, price: item.price });
  parkHalfOnCurb(c, sp);
  setWaypoint({ x: sp.x, z: sp.z });
  saveGame();
  sendMsg('cengo', randomPick([
      "Kanka hayırlı olsun! İlk tur benimle, söz mü?",
      "Araba mı aldın? Vay vay vay! Arka koltuk benim, ayran tutucusu var mı?",
      "Hayırlı olsun! Bak yavaş sür, radarlar her yerde.",
    ]));
}

export function dealerMenu() {
  return [{ t: 'Hangisini istersin? Hepsi elden geçti, garantili. (Fiyatlar: peşin)', ch: vehicleCatalog.map(it => ({
        t: `${it.name} · ₺ ${it.price.toLocaleString('tr-TR')}`,
        if: () => money >= it.price,
        go: () => {
          return [{ t: 'Rengi ne olsun?', ch: paintColors.slice(0, 6).map(([n, h]) => ({
                t: n,
                go: () => {
                  buyVehicle(it, h);
                  return [randomPick([
                      'Hayırlı olsun! Kapının önünde, anahtar üstünde. Rotası haritada.',
                      'Güle güle kullan kardeşim. Kapının önünde bekliyor.',
                      'Hayırlı uğurlu olsun! Bir de çay iç git.',
                    ])];
                },
              })) }];
        },
      })).concat([{ t: 'Vazgeç', go: () => ['Ne zaman istersen, buradayız.'] }]) }];
}

export function sellMenu() {
  // görevin istediği araç satılmaz, yoksa hikâye takılır
  const needed = (currentStep() || {}).needCar;
  const L = ownedVehicles.filter(c => c !== player.car && c.name !== needed).slice(0, 7);
  return [{ t: 'Hangisini satıyorsun? Yarı fiyatına alırım, hasarı varsa düşerim.', ch: L.map(c => {
        const pr = Math.round(c.price * .5 * (1 - .6 * c.dmg) / 50) * 50;
        return {
          t: `${c.name} · ₺ ${pr.toLocaleString('tr-TR')}`,
          go: () => {
            addMoney(pr);
            scene.remove(c.m);
            parkedCars.splice(parkedCars.indexOf(c), 1);
            ownedVehicles.splice(ownedVehicles.indexOf(c), 1);
            saveGame();
            return ['Anlaştık. Paran burada. Hayırlı olsun bana!'];
          },
        };
      }).concat([{ t: 'Vazgeç', go: () => [] }]) }];
}

// ---------- boya ----------
const PAINT_PRICE = 300;
// CG'nin boyanacak kaportası yok; içinde oturulan araç da boyanmaz
export const isPaintable = c => c !== player.car && !/CG 125|Yusuf/.test(c.name);

function repaint(c, col) {
  scene.remove(c.m);
  parkedCars.splice(parkedCars.indexOf(c), 1);
  ownedVehicles.splice(ownedVehicles.indexOf(c), 1);
  addOwned({ type: c.type, name: c.name, col, fuel: c.fuel, dmg: c.dmg, price: c.price, x: c.x, z: c.z, h: c.h });
  saveGame();
}

export function paintMenu() {
  return [{
    t: `Boya ₺ ${PAINT_PRICE}. Hangisini boyayalım?`,
    ch: ownedVehicles.filter(isPaintable).slice(0, 6).map(c => ({
      t: c.name,
      if: () => money >= PAINT_PRICE,
      go: () => [{
        t: 'Rengi ne olsun?',
        ch: paintColors.map(([n, col]) => ({
          t: n,
          go: () => {
            addMoney(-PAINT_PRICE);
            repaint(c, col);
            return ['Çırak gitti, olduğu yerde boyadı. Biraz da asfaltı boyadı, onu sayma.'];
          },
        })),
      }],
    })).concat([{ t: 'Vazgeç', go: () => [] }]),
  }];
}

export let lockedHintTime = 0;

export function lockedHint() {
  if (player.car || player.inside) return;
  const c = parkedCars.find(c => c.ambient && Math.hypot(c.x - player.x, c.z - player.z) < 3.8);
  if (c && performance.now() - lockedHintTime > 2500) {
    lockedHintTime = performance.now();
    toast('Bu araç senin değil', 'Jilet Modifiye\'den (Nurtepe) araç satın alabilirsin');
  }
}

export function spawnParkedNear() {
  if (parkedCars.filter(c => c.ambient).length >= 12) return;
  const e = randomEdgeNear(player.x, player.z, 25, 200);
  if (!e || e.len < 36 || e === market.e || e === wedding.e) return;
  const s = randomRange(14, e.len - 14);
  const side = random() < .5 ? 1 : -1;
  const r = random();
  const type = r < .68 ? 'sedan' : r < .85 ? 'panelvan' : 'moto';
  const moto = type === 'moto';
  const off = moto ? e.r.w / 2 + 1.3 : e.r.w / 2 + .15;
  const p = edgePosition(e, s, 1, side * off);
  if (obstacleAt(p.x, p.z, 1.1)) return;
  if (parkedCars.some(c => Math.hypot(c.x - p.x, c.z - p.z) < 6)) return;
  /* kişilerin ve dükkân kapılarının önünü kapatmasın */ if (
    [...shops, ...Object.values(npcs)].some(o => Math.hypot(o.x - p.x, o.z - p.z) < 4.5)
  ) return;
  const h = Math.atan2(p.fx, p.fz) +
    (random() < .5 ? Math.PI : 0) +
    (moto ? Math.PI / 2 * (side > 0 ? 1 : -1) * .85 : 0);
  const c = makeParkedCar(p.x, p.z, h, { type, name: randomPick(vehicleNames[type]) });
  c.ambient = true;
  if (!moto) {
    c.m.position.y = .09;
    c.m.rotation.set(0, h, -side * .05 * (e.r.v ? 1 : -1), 'YXZ');
  }
  if (moto) c.m.position.y = .16;
}

// Bölüm 3: Yusuf'un motosikleti Rıfat Usta'nın önünde oyuncuya verilir
export function giveYusufMotor() {
  const s = findShop('rifat');
  const sp = findCurbSpot(s.x + s.nx * 5, s.z + s.nz * 5, true) || { x: s.x + s.nx * 6, z: s.z + s.nz * 6, h: 0 };
  const c = addOwned({
    type: 'moto', name: 'Yusuf\'un motosikleti', col: '#8a3a2a', fuel: .8, dmg: 0, price: 600, x: sp.x, z: sp.z, h: sp.h,
  });
  parkHalfOnCurb(c, sp);
}

export function spawnStoryCar(shopId, name) {
  const s = findShop(shopId);
  const sp = findCurbSpot(s.x + s.nx * 5, s.z + s.nz * 5) || { x: s.x + s.nx * 6, z: s.z + s.nz * 6, h: 0 };
  const c = makeParkedCar(sp.x, sp.z, sp.h, { type: 'sedan', name, col: '#7d8d6a', fuel: .8 });
  c.story = 'cengo';
  c.keep = true;
  parkHalfOnCurb(c, sp);
  return c;
}

export function drawOwnedBig(ctx, T_) {
  for (const c of ownedVehicles) {
    if (c === player.car) continue;
    const [x, y] = T_(c.x, c.z);
    ctx.fillStyle = '#4caf50';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x - 8, y - 6, 16, 12, 3) : ctx.rect(x - 8, y - 6, 16, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A', x, y + 1);
  }
}

export function drawOwnedMini(ctx, W, z) {
  for (const c of ownedVehicles) {
    if (c === player.car) continue;
    const dx = (c.x - player.x) * mapScale * z, dz = (c.z - player.z) * mapScale * z;
    const a = /* harita sabit, kuzey yukarıda */ 0, cc = Math.cos(a), s = Math.sin(a);
    let rx = cc * dx - s * dz, rz = s * dx + cc * dz;
    const l = Math.hypot(rx, rz);
    if (l > W / 2 - 12) {
      rx *= (W / 2 - 12) / l;
      rz *= (W / 2 - 12) / l;
    }
    ctx.fillStyle = '#4caf50';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.fillRect(W / 2 + rx - 8, W / 2 + rz - 6, 16, 12);
    ctx.strokeRect(W / 2 + rx - 8, W / 2 + rz - 6, 16, 12);
  }
}

phoneApps.splice(6, 0, ['cars', 'Araçlarım', '#4a8a3a', '⛍']);
export const renderPhoneBeforeCars = renderPhone;
setRenderPhone(function () {
  if (phoneState.view !== 'cars') {
    renderPhoneBeforeCars();
    return;
  }
  const B = byId('pBody');
  B.innerHTML = '';
  byId('pTime').textContent = formatTime(clockMinutes);
  B.append(phoneHeader('Araçlarım'));
  if (!ownedVehicles.length) {
    const d = phoneElement('div', 'pcard hi');
    d.append(
      phoneElement('small', '', 'HENÜZ ARACIN YOK'),
      phoneElement(
        'div',
        '',
        'Nurtepe\'deki Jilet Modifiye\'den scooter, motosiklet, araba ya da panelvan alabilirsin. En ucuzu ₺ 1.200.'
      )
    );
    const b = phoneElement('button', 'pbtn', 'Modifiyeciyi işaretle');
    b.onclick = () => {
      const g = findShop('jilet');
      setWaypoint({ x: g.x, z: g.z });
      togglePhone(false);
      toast('Jilet Modifiye işaretlendi', 'Mor rotayı takip et');
    };
    d.append(b);
    B.append(d);
    return;
  }
  for (const c of ownedVehicles) {
    const d = phoneElement('div', 'pcard');
    const dist = Math.round(Math.hypot(c.x - player.x, c.z - player.z));
    d.append(
      phoneElement('b', '', c.name),
      phoneElement(
        'div',
        '',
        (c === player.car ? 'Şu an içindesin' : dist + ' m uzakta') +
          ' · Yakıt %' +
          Math.round(c.fuel * 100) +
          ' · Hasar %' +
          Math.round(c.dmg * 100)
      )
    );
    const row = phoneElement('div', 'prow');
    if (c !== player.car) {
      const b1 = phoneElement('button', 'pbtn', 'İşaretle');
      b1.onclick = () => {
        setWaypoint({ x: c.x, z: c.z });
        togglePhone(false);
        toast('İşaret kondu', c.name);
      };
      const b2 = phoneElement('button', 'pbtn alt', 'Yanıma getir · ₺ 80');
      b2.disabled = ! !(player.inside || player.car || money < 80 || dist < 25);
      b2.onclick = () => {
        const sp = findCurbSpot(player.x, player.z, c.type === 'moto');
        if (!sp) {
          toast('Yakında uygun park yeri yok', '');
          return;
        }
        addMoney(-80);
        c.x = sp.x;
        c.z = sp.z;
        c.h = sp.h;
        c.m.position.set(sp.x, 0, sp.z);
        c.m.rotation.set(0, sp.h, 0);
        parkHalfOnCurb(c, sp);
        saveGame();
        togglePhone(false);
        toast('Vale aracını getirdi', c.name);
      };
      row.append(b1, b2);
    }
    d.append(row);
    B.append(d);
  }
});
