// Yapay zekâ trafiği: kendi kendine dolaşan arabalar.
import { angleDiff, randomPick, random } from '../core/utils.js';
import { aiCars, player, clockMinutes } from '../core/state.js';
import { edgePosition } from '../npc/population.js';
import { phoneState } from '../ui/phone.js';
import { randomRange } from '../core/periodic.js';
import { vehicleSpecs, createMotoMesh, createVehicleMesh } from './vehicleModels.js';
import { signals, signalState } from './trafficLights.js';
import { chase, startChase, noTrafficRules } from './police.js';
import { market, wedding } from '../game.js';

// ---------- yol verme ----------
// Eskiden kavşakta iki araba birbirini "önümde" görüp sonsuza kadar bekliyordu. Şimdi:
// - aynı yöne giden: arkasında durulur (kuyruk),
// - karşı şeritten gelen: engel sayılmaz,
// - yandan gelen: iki arabadan sadece biri yol verir (numarası büyük olan). Bekleyen
//   YIELD_PATIENCE saniyede geçemezse kısa süre kimseye yol vermeden kavşaktan çıkar.
const YIELD_PATIENCE = 3, PUSH_TIME = 2.5;
let nextCarNumber = 1;

// Önündeki araçla ilişkisi: 'same' (aynı yön), 'oncoming' (karşıdan), 'cross' (yandan)
export function trafficRelation(heading, otherHeading) {
  const d = Math.abs(angleDiff(heading, otherHeading));
  return d < 0.8 ? 'same' : d > 2.3 ? 'oncoming' : 'cross';
}

// ---------- AI trafik ----------
export function spawnAiCar(e) {
  const r = random();
  const copN = aiCars.filter(a => a.police).length;
  let type = r < .72
    ? 'sedan'
    : r < .86
      ? 'panelvan'
    : r < .93
      ? 'sedan'
    : 'moto';
  if (copN < 2 && random() < .06) type = 'police';
  const m = type === 'moto' ? createMotoMesh({ rider: true }) : createVehicleMesh(type, {});
  const sp = vehicleSpecs[type];
  aiCars.push({
    no: nextCarNumber++,
    yieldFor: 0,
    push: 0,
    m,
    e,
    s: random() * e.len,
    dir: random() < .5 ? 1 : -1,
    v: (e.r.main ? randomRange(10, 14) : randomRange(6, 9)) * (type === 'moto' ? 1.15 : 1),
    cur: 0,
    h: 0,
    type,
    L: sp.L,
    police: type === 'police',
  });
}

// Oyuncunun aracı dar yolda sıkışmasın: burnunun dibinde bekleyen araba biraz sonra geri çekilip yer açar.
const BACK_AFTER = 3, BACK_ROOM = 8, BACK_SPEED = -2.5;
function shouldBackUp(a, p, dt) {
  const near = player.car && Math.abs(player.car.v) < 2 && Math.hypot(player.x - p.x, player.z - p.z) < BACK_ROOM;
  a.stuckFor = near ? (a.stuckFor || 0) + dt : 0;
  return a.stuckFor >= BACK_AFTER && canBackUp(a, p);
}

// Arkadaki kavşaktan geri geri girilebilecek yol: varsa düz devam eden, yoksa yandaki.
function roadBehind(a, fx, fz) {
  const node = a.dir > 0 ? a.e.A : a.e.B;
  let best = null, bestFit = -.5;
  for (const e of node.e) {
    if (e === a.e || (market.open && e === market.e) || (wedding.open && e === wedding.e)) continue;
    const dir = e.B === node ? 1 : -1, q = edgePosition(e, e.len / 2, dir, 0);
    const fit = q.fx * fx + q.fz * fz; // 1: düz devam, 0: yan yol
    if (fit > bestFit) {
      bestFit = fit;
      best = { e, dir };
    }
  }
  return best;
}

function canBackUp(a, p) {
  const behind = a.dir > 0 ? a.s : a.e.len - a.s; // bu yolda arkasında kalan mesafe
  const free = aiCars.every(b => {
    const vx = b.m.position.x - p.x, vz = b.m.position.z - p.z, back = -(vx * p.fx + vz * p.fz);
    return b === a || back < 0 || back > a.L + 3 || Math.abs(vz * p.fx - vx * p.fz) > 2;
  });
  return free && (behind > 3 || !!roadBehind(a, p.fx, p.fz));
}

// Kuyrukta önündeki araba geri çekilmek istiyor mu? İstiyorsa bu da çekilir ki yer açılsın.
function leaderBacksUp(a, p) {
  return aiCars.some(b => {
    if (b === a || !(b.stuckFor >= BACK_AFTER)) return false;
    const vx = b.m.position.x - p.x, vz = b.m.position.z - p.z, ahead = vx * p.fx + vz * p.fz;
    return ahead > 0 && ahead < (a.L + b.L) / 2 + 6 && Math.abs(vz * p.fx - vx * p.fz) < 2 &&
      trafficRelation(Math.atan2(p.fx, p.fz), b.h) === 'same';
  });
}

export function updateAiCars(dt) {
  for (const a of aiCars) {
    if (a.chase) continue;
    const lane = Math.min(2.4, a.e.r.w / 4) * (a.type === 'moto' ? 1.25 : 1);
    const p = edgePosition(a.e, a.s, a.dir, lane);
    const fx = p.fx, fz = p.fz;
    const look = a.L / 2 + 6;
    const chk = (x, z, rad, wide = 2.3) => {
      const vx = x - p.x, vz = z - p.z;
      const ah = vx * fx + vz * fz;
      const lat = Math.abs(-vx * fz + vz * fx);
      return ah > 0 && ah < rad && lat < wide;
    };
    let desired = a.v;
    const heading = Math.atan2(fx, fz);
    let yielding = false;
    a.waitFor = null;
    if (a.push > 0) a.push -= dt;
    /* true: bu araç yüzünden dur */ const blocks = (x, z, h, rad, goesFirst) => {
      if (!chk(x, z, rad)) return false;
      const rel = trafficRelation(heading, h);
      if (rel === 'same') return true;
      if (rel === 'oncoming' || a.push > 0 || !goesFirst) return false;
      yielding = true;
      return true;
    };
    if (leaderBacksUp(a, p)) {
      a.stuckFor = BACK_AFTER;
      desired = canBackUp(a, p) ? BACK_SPEED : 0;
    } else /* kaldırımda duran oyuncu arabayı durdurmasın */ if (chk(player.x, player.z, look + 4, player.car ? 2 : 1.5)) {
      desired = shouldBackUp(a, p, dt) ? BACK_SPEED : 0;
    } else {
      a.stuckFor = 0;
      for (const b of aiCars) {
        if (b !== a && blocks(b.m.position.x, b.m.position.z, b.h, look + b.L / 2, b.chase || b.no < a.no)) {
          desired = 0;
          a.waitFor = b;
          break;
        }
      }
    }
    a.yieldFor = yielding ? a.yieldFor + dt : 0;
    if (a.yieldFor > YIELD_PATIENCE) {
      a.yieldFor = 0;
      a.push = PUSH_TIME;
    }
    // ışıklar
    const nn = a.dir > 0 ? a.e.B : a.e.A;
    const sg = signals[nn.k];
    if (sg && desired > 0) {
      const rem = a.dir > 0 ? a.e.len - a.s : a.s;
      const crossHalf = (a.e.r.v ? sg.hw : sg.vw) / 2;
      const stopAt = crossHalf + 4.2;
      const st = signalState(sg, a.e.r.v);
      if (st !== 'g' && rem > stopAt - .8 && rem < stopAt + 22 && !(st === 'y' && rem < stopAt + 5)) {
        desired = Math.min(desired, Math.max(0, (rem - stopAt) * 1.1));
      }
    }
    a.cur += (desired - a.cur) * Math.min(1, dt * (desired < a.cur ? 4.5 : 1.3));
    const ds = a.cur * dt;
    a.s += a.dir > 0 ? ds : -ds;
    if (ds < 0 && (a.dir > 0 ? a.s < 0 : a.s > a.e.len)) {
      const back = roadBehind(a, fx, fz);
      if (back) {
        a.e = back.e;
        a.dir = back.dir;
      } else {
        a.cur = 0;
      }
      a.s = !!back === a.dir > 0 ? a.e.len : 0;
    } else if (a.s > a.e.len || a.s < 0) {
      const n = a.s > a.e.len ? a.e.B : a.e.A;
      const opts = n.e.filter(e =>
        e !== a.e &&
          !(market.open && e === market.e) &&
          !(wedding.open && e === wedding.e));
      const ne = opts.length ? randomPick(opts) : a.e;
      a.dir = ne.A === n ? 1 : -1;
      a.s = a.dir > 0 ? 0 : ne.len;
      /* çıkmaz sokakta ne===a.e olur: araba aynı sokaktan geri döner */ a.e = ne;
    }
    const q = edgePosition(a.e, a.s, a.dir, lane);
    // Kavşakta yumuşak dönüş: görünen araç (a.vx, a.vz) yoldaki noktanın biraz arkasından gelir; köşede kavis çizer, yönü de gittiği yöne bakar.
    if (a.vx == null || Math.hypot(q.x - a.vx, q.z - a.vz) > 20) {
      a.vx = q.x;
      a.vz = q.z;
    }
    const follow = Math.min(1, dt * 5), ox = a.vx, oz = a.vz;
    a.vx += (q.x - a.vx) * follow;
    a.vz += (q.z - a.vz) * follow;
    a.m.position.set(a.vx, 0, a.vz);
    const moved = Math.hypot(a.vx - ox, a.vz - oz);
    const hh = moved > .004 && a.cur >= 0 ? Math.atan2(a.vx - ox, a.vz - oz) : Math.atan2(q.fx, q.fz);
    const dh = angleDiff(a.h, hh);
    a.h += dh * Math.min(1, dt * 7);
    a.m.rotation.y = a.h;
    if (a.type === 'moto') a.m.rotation.z = -dh * .5;
    // aranan oyuncu: devriye görürse kovalar
    if (
      a.police &&
      !chase &&
      phoneState.wanted > clockMinutes &&
      player.car &&
      !noTrafficRules() &&
      Math.hypot(player.x - q.x, player.z - q.z) < 60
    ) {
      startChase(a, 'aranma', 0);
    }
  }
}
