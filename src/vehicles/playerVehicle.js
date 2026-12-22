// Oyuncunun aracı: sürüş, farlar, yakıt, hasar, tamir ve araç göstergesi.
import * as THREE from 'three';
import { byId, angleDiff, escapeHtml, randomPick, random } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { materials } from '../world/textures.js';
import { places, shops } from '../world/cityBuild.js';
import { isInsideCity, pushOutOfObstacles } from '../world/collision.js';
import { animateWalk } from '../world/models.js';
import {
  aiCars,
  player,
  parkedCars,
  pedestrians,
  cameraYaw,
  clockMinutes,
  money,
  setCameraYaw,
  setClockMinutes,
} from '../core/state.js';
import { addMoney, dialogue, fadeThen, say, toast } from '../ui/dialogue.js';
import { nightFactor } from '../npc/population.js';
import { gameStarted } from '../core/input.js';
import { mapScale } from '../ui/minimap.js';
import { applyTime } from '../systems/time.js';
import { isPaused } from '../ui/pause.js';
import { phoneState, phoneElement, renderPhone, sendMsg, setRenderPhone } from '../ui/phone.js';
import { soundEffects } from '../systems/audio.js';
import { weather } from '../world/weather.js';
import { msToKmh, vehicleSpecs, vehicleSpecsByName, applySeatPose } from './vehicleModels.js';
import { resetRigPose, setRideVehicle } from '../world/peopleAssets.js';
import { vehicleHalfSize, pushOutOfVehicleBox } from './vehicleBox.js';
import { signals, buildSignals, setSignalTime, signalState, signalTime, updateSignalLamps } from './trafficLights.js';
import {
  buses,
  metroStations,
  speedCameras,
  busStops,
  waitingAtStop,
  buildTransit,
  busArrivalTime,
  findNearbyMetro,
  findNearbyStop,
  rideBus,
  rideMetro,
  setWaitingAtStop,
  updateBuses,
} from './transit.js';
import {
  chase,
  speedLimitAt,
  speedingTimer,
  setSpeedingTimer,
  updateChase,
  reportViolation,
  noTrafficRules,
} from './police.js';
import { jobPrompt, skillMultiplier } from '../game.js';

// ---------- oyuncu aracı ----------
export function initVehicle(c, o) {
  c.type = (o && o.type) || 'sedan';
  c.spec = vehicleSpecs[c.type] || vehicleSpecs.sedan;
  {
    const own = vehicleSpecsByName[(o && o.name) || c.name];
    if (own) c.spec = { ...c.spec, ...own };
  }
  c.fuel = c.fuel != null ? c.fuel : (o && o.fuel != null ? o.fuel : .25 + random() * .65);
  c.dmg = c.dmg || 0;
  c.body = [];
  c.m.traverse(x => {
    if (
      x.isMesh &&
      x.material &&
      !Array.isArray(x.material) &&
      x.material.metalness > .4 &&
      x.material.color &&
      x.material !== places.rim &&
      x.material !== materials.metal &&
      !c.body.includes(x.material)
    ) c.body.push(x.material);
  });
  c.baseCol = c.body.map(m => m.color.clone());
  return c;
}

export let lastDamageSmoke = 0;
export const smokePuffs = [];

export function spawnSmoke(x, y, z, dark) {
  const m = new THREE.Mesh(
    places.smg || (places.smg = new THREE.SphereGeometry(.35, 7, 5)),
    new THREE.MeshBasicMaterial({
      color: dark ? 0x333333 : 0x9a9a9a,
      transparent: true,
      opacity: .55,
      depthWrite: false,
    })
  );
  m.position.set(x, y, z);
  scene.add(m);
  smokePuffs.push({ m, t: 0 });
}

// Hasar kapalı (Kartal'ın isteği, Aralık 2026): çarpınca araç seker ama bozulmaz. Geri açmak için true yap.
export const vehicleDamage = false;

export function driveCar(dt, ix, iz) {
  const c = player.car, sp = c.spec || vehicleSpecs.sedan;
  const dead = c.dmg >= 1, dry = c.fuel <= 0;
  const grip = 1 - .22 * weather.wet - .38 * weather.acc;
  const maxV = sp.max * skillMultiplier('drive', .035) * (1 - .42 * Math.min(1, c.dmg)) * (dry ? .07 : 1);
  const v0 = c.v;
  if (iz > 0 && !dead) {
    c.v += (c.v < 0 ? 20 : sp.acc * (dry ? .3 : 1)) * dt;
  } else if (iz < 0 && !dead) {
    c.v -= (c.v > 0 ? 20 * (.55 + .45 * grip) : 6) * dt;
  } else {
    c.v *= Math.pow(.55 + .2 * (1 - grip), dt);
  }
  if ((dead || dry) && iz && !c.warned) {
    c.warned = true;
    toast(
      dead ? 'Motor çalışmıyor' : 'Benzin bitti',
      dead ? 'Arabayı tamirciye götürmen lazım' : 'Yedek depoyla en yakın benzinliğe yavaşça git'
    );
  }
  c.v = Math.max(-sp.rev, Math.min(maxV, c.v));
  if (Math.abs(c.v) < .05 && !iz) c.v = 0;
  // Gerçekçi dönüş: direksiyon (c.steer, radyan) yavaş yavaş kırılır ve bırakınca toplanır. Araç kendi ortasında
  // fırıl fırıl dönmez; dönüş hızı = hız ÷ dingil mesafesi × tan(direksiyon). Yani durunca dönmez, yavaşken dar,
  // hızlıyken geniş döner (hızlanınca direksiyon daha az kırılır).
  const steerBase = (sp.moto ? .35 : .6 * (sp.turn / 2)) * skillMultiplier('drive', .03), steerFade = sp.moto ? 12 : 14;
  const steerTarget = -ix * steerBase / (1 + (c.v / steerFade) ** 2);
  c.steer = c.steer || 0;
  const steerRate = (ix && Math.sign(steerTarget) === Math.sign(c.steer) ? 2.2 : 3.5) * dt;
  c.steer += Math.max(-steerRate, Math.min(steerRate, steerTarget - c.steer));
  c.h += c.v / (sp.L * .58) * Math.tan(c.steer) * (.75 + .25 * grip) * dt;
  let nx = c.x + Math.sin(c.h) * c.v * dt, nz = c.z + Math.cos(c.h) * c.v * dt;
  const pr = sp.L * .37;
  let hit = 0, ax = 0, az = 0;
  for (const f of [pr, -pr]) {
    const px = nx + Math.sin(c.h) * f, pz = nz + Math.cos(c.h) * f;
    const [qx, qz] = pushOutOfObstacles(px, pz, sp.rad);
    hit += Math.hypot(qx - px, qz - pz);
    ax += qx - px;
    az += qz - pz;
  }
  // Bisiklette kaza yok: duvardan sadece kayarak itilir; arabalar, otobüs ve yayalar hızını etkilemez.
  const bikeRide = ! !sp.bike;
  let impact = 0;
  if (hit > .01) {
    nx += ax / 2;
    nz += az / 2;
    if (hit > .12 && !bikeRide) {
      impact = Math.abs(v0);
      c.v *= -.25;
    }
  }
  const col = (ox, oz, rad, o) => {
    if (Math.hypot(ox - nx, oz - nz) < rad) {
      impact = Math.max(impact, Math.abs(v0));
      c.v *= -.3;
      nx = c.x;
      nz = c.z;
      if (o) o.cur = 0;
      return true;
    }
    return false;
  };
  // Diğer araçlar: kendi aracımızın ön, orta ve arka noktası (yarı eni kadar payla, yani tamponu ve yanları)
  // onların gerçek ölçüdeki kutusuna değerse çarpışma.
  const own = c.box || (c.box = vehicleHalfSize(c.m, c.type));
  const hitBox = (ox, oz, oh, size, o) => {
    if (Math.abs(ox - nx) > own[1] + size[1] + 1 || Math.abs(oz - nz) > own[1] + size[1] + 1) return;
    const tip = own[1] - own[0] * .9;
    /* iki araç zaten iç içeyse uzaklaşan hareket serbest; yoksa ikisi de sonsuza kadar kilitli kalır */
    if (
      Math.hypot(ox - nx, oz - nz) > Math.hypot(ox - c.x, oz - c.z) &&
      [tip, 0, -tip].some(f =>
        pushOutOfVehicleBox(
          c.x + Math.sin(c.h) * f,
          c.z + Math.cos(c.h) * f,
          ox,
          oz,
          oh,
          size[0],
          size[1],
          own[0] * .9
        )[2])
    ) return;
    for (const f of [tip, 0, -tip]) {
      const px = nx + Math.sin(c.h) * f, pz = nz + Math.cos(c.h) * f;
      if (pushOutOfVehicleBox(px, pz, ox, oz, oh, size[0], size[1], own[0] * .9)[2]) {
        col(ox, oz, 1e9, o);
        return;
      }
    }
  };
  if (!bikeRide) {
    for (const a of aiCars) {
      hitBox(a.m.position.x, a.m.position.z, a.m.rotation.y, a.box || (a.box = vehicleHalfSize(a.m, a.type)), a);
    }
    for (const o of parkedCars) {
      if (o !== c) hitBox(o.x, o.z, o.h, o.box || (o.box = vehicleHalfSize(o.m, o.type)));
    }
    for (const b of buses) hitBox(b.x, b.z, b.h, b.box || (b.box = vehicleHalfSize(b.m, 'bus')));
  }
  if (vehicleDamage && impact > 4.5) {
    c.dmg = Math.min(1, c.dmg + (impact - 3.5) / 38);
    if (c.dmg >= 1) toast('Araç hurdaya döndü', 'Motor çalışmıyor, tamir lazım');
  }
  // yaya çarpması
  if (Math.abs(c.v) > 3 && !bikeRide) {
    for (const a of pedestrians) {
      if (a.knock > 0 || a.m.position.y > 1) continue;
      if (Math.hypot(a.m.position.x - nx, a.m.position.z - nz) < sp.rad + .9) {
        a.knock = 3.2;
        c.v *= .6;
        soundEffects.crash(.4);
        reportViolation('yaya');
      }
    }
  }
  if (isInsideCity(nx, nz)) {
    c.x = nx;
    c.z = nz;
  } else {
    c.v *= -.3;
  }
  c.fuel = Math.max(0, c.fuel - Math.abs(c.v) * dt / 7000 * sp.fuel);
  if (c.fuel <= 0 && !c.dryT) {
    c.dryT = 1;
  }
  c.m.position.set(c.x, 0, c.z);
  const lean = sp.moto ? -ix * Math.min(1, Math.abs(c.v) / 10) * .4 : Math.max(-.05, Math.min(.05, -ix * c.v * .004));
  c.m.rotation.set(0, c.h, lean, 'YXZ');
  player.x = c.x;
  player.z = c.z;
  if (sp.moto) {
    const st = c.m.userData.seat, bk = st ? -st[1] : .25, sy = st && player.m.userData.rig ? st[0] - .7 : .3;
    player.m.position.set(c.x - Math.sin(c.h) * bk, sy, c.z - Math.cos(c.h) * bk);
    player.m.rotation.set(0, c.h, lean, 'YXZ');
    applySeatPose(player.m);
    setRideVehicle(player.m, c.m);
  }
  setCameraYaw(cameraYaw + (angleDiff(cameraYaw, c.h) * Math.min(1, dt * 2.4)));
  // hasar dumanı, gövde kirlenmesi
  if (c.dmg > .55) {
    lastDamageSmoke -= dt;
    if (lastDamageSmoke <= 0) {
      lastDamageSmoke = c.dmg > .85 ? .08 : .2;
      spawnSmoke(c.x + Math.sin(c.h) * sp.L * .42, 1.1, c.z + Math.cos(c.h) * sp.L * .42, c.dmg > .85);
    }
  }
  c.body.forEach((m, i) => m.color.copy(c.baseCol[i]).multiplyScalar(1 - .45 * c.dmg));
  // kurallar: hız, kırmızı ışık, radar
  const kmh = Math.abs(c.v) * msToKmh, lim = speedLimitAt(c.x, c.z);
  if (kmh > lim + 8) {
    setSpeedingTimer(speedingTimer + (dt));
    if (speedingTimer > 1.5) {
      setSpeedingTimer(0);
      reportViolation('hiz');
    }
  } else {
    setSpeedingTimer(Math.max(0, speedingTimer - dt));
  }
  for (const k in signals) {
    const sg = signals[k];
    const n = sg.n;
    if (Math.abs(c.x - n.x) < sg.vw / 2 && Math.abs(c.z - n.z) < sg.hw / 2 && Math.abs(c.v) > 4) {
      const alongX = Math.abs(Math.sin(c.h)) > Math.abs(Math.cos(c.h));
      if (signalState(sg, !alongX) === 'r' && !(sg.last.t > performance.now() / 1000 - 8)) {
        sg.last.t = performance.now() / 1000;
        reportViolation('kirmizi');
      }
    }
  }
  for (const r of speedCameras) {
    if (noTrafficRules()) break;
    if (Math.hypot(c.x - r.x, c.z - r.z) < 16 && kmh > lim + 5 && performance.now() / 1000 - r.last > 25) {
      r.last = performance.now() / 1000;
      const fine = 250 + Math.round((kmh - lim) * 12 / 10) * 10;
      phoneState.fines += fine;
      cameraFlash();
      sendMsg(
        'trafik',
        `Radar: ${r.r.name}, ${Math.round(kmh)} km/sa (sınır ${lim}). Ceza ₺ ${fine.toLocaleString('tr-TR')} ödenmemiş cezalarına eklendi.`
      );
    }
  }
  if (c.blink) {
    c.blinkT = (c.blinkT || 0) + dt;
    const on = (c.blinkT * 2.6) % 1 < .5;
    if (on !== c.blinkOn) {
      c.blinkOn = on;
      if (on) soundEffects.click();
    }
    for (const b of c.blinkM || []) b.material.emissiveIntensity = b.userData.side === c.blink && on ? 3 : 0;
    if (c.blinkT > 14 || (Math.abs(angleDiff(c.blinkH, c.h)) > 1.1 && Math.abs(ix) < .1)) {
      c.blink = null;
      for (const b of c.blinkM || []) b.material.emissiveIntensity = 0;
    }
  }
}

export function cameraFlash() {
  const f = byId('flashFx');
  f.style.transition = 'none';
  f.style.opacity = .85;
  requestAnimationFrame(() => {
    f.style.transition = 'opacity .6s';
    f.style.opacity = 0;
  });
}

// farlar ve sinyal
export const headlight = new THREE.SpotLight(0xfff1d6, 0, 55, .5, .5, 1.3);
export const headlightTarget = new THREE.Object3D();
headlight.target = headlightTarget;
// Far ışığı hep sahnede durur (kapalıyken gücü 0). Işık sayısı değişirse ekran kartı bütün programları baştan derler ve oyun donar.
scene.add(headlight);
scene.add(headlightTarget);

export function toggleLights(force) {
  if (!player.car) return;
  const c = player.car;
  c.lights = force != null ? force : !c.lights;
  if (c.lights) {
    c.m.add(headlight);
    c.m.add(headlightTarget);
    headlight.position.set(0, 1.1, (c.spec.L || 4.3) / 2);
    headlightTarget.position.set(0, 0, 18);
    headlight.intensity = 2.6;
  } else {
    headlight.intensity = 0;
    scene.add(headlight);
    scene.add(headlightTarget);
  }
  if (force == null) toast(c.lights ? 'Farlar açık' : 'Farlar kapalı', '');
}

export function toggleBlinker(side) {
  const c = player.car;
  if (!c || c.spec.moto && false) return;
  if (!c.blinkM) {
    c.blinkM = [];
    const L = c.spec.L || 4.3, w = (c.spec.moto ? .25 : .95);
    for (const s of ['L', 'R']) {
      for (const z of [L / 2 - .1, -L / 2 + .1]) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(.14, .1, .14),
          new THREE.MeshStandardMaterial({ color: 0x7a4a00, emissive: 0xffa000, emissiveIntensity: 0 })
        );
        m.position.set((s === 'L' ? 1 : -1) * w, .85, z);
        m.userData.side = s;
        c.m.add(m);
        c.blinkM.push(m);
      }
    }
  }
  c.blink = c.blink === side ? null : side;
  c.blinkT = 0;
  c.blinkH = c.h;
  if (!c.blink) {
    for (const b of c.blinkM) b.material.emissiveIntensity = 0;
  }
}

export function onEnterCar(c) {
  if (c.spec && c.spec.moto) {
    player.m.visible = true;
  }
  if (nightFactor() > .5 || weather.fog > .5) toggleLights(true);
  byId('carhud').classList.add('on');
}

export function onExitCar(c) {
  if (c.lights) toggleLights(false);
  if (c.blinkM) {
    c.blink = null;
    for (const b of c.blinkM) b.material.emissiveIntensity = 0;
  }
  player.m.rotation.set(0, player.m.rotation.y, 0);
  resetRigPose(player.m);
  animateWalk(player.m, 0, 0);
  c.warned = false;
  byId('carhud').classList.remove('on');
}

// benzinlik ve tamirci
export function findNearbyGasStation() {
  if (!player.car) return null;
  for (const s of shops) {
    if (s.type !== 'benzin') continue;
    const l = s.lot;
    const cx = (l.x0 + l.x1) / 2, cz = (l.z0 + l.z1) / 2;
    if (Math.hypot(player.x - cx, player.z - cz) < 14) return s;
  }
  return null;
}

export function findNearbyRepairShop() {
  if (!player.car) return null;
  for (const s of shops) {
    if (s.type !== 'tamir') continue;
    if (Math.hypot(player.x - s.x, player.z - s.z) < 13) return s;
  }
  return null;
}

export function carPrompt() {
  const c = player.car;
  if (jobPrompt()) return jobPrompt();
  if (Math.abs(c.v) < 1) {
    const g = findNearbyGasStation();
    if (g && c.fuel < .97) return `<kbd>E</kbd>Depoyu doldur (₺ ${Math.ceil((1-c.fuel)*300)})`;
    const r = findNearbyRepairShop();
    if (r && c.dmg > .02) return `<kbd>E</kbd>${escapeHtml(r.name)}: tamir (₺ ${Math.ceil(c.dmg*650)})`;
  }
  return '<kbd>F</kbd>Araçtan in';
}

export function carInteract() {
  const c = player.car;
  if (Math.abs(c.v) > 1) return;
  const g = findNearbyGasStation();
  if (g && c.fuel < .97) {
    const cost = Math.ceil((1 - c.fuel) * 300);
    const pay = Math.min(cost, money);
    if (pay <= 0) {
      toast('Paran yok', 'Pompacı: "Abi bedavaya olmaz!"');
      return;
    }
    const add = pay / 300;
    c.fuel = Math.min(1, c.fuel + add);
    c.warned = false;
    addMoney(-pay);
    say('Pompacı · ' + g.name, [pay < cost ? `${pay} liralık koydum abi, paran o kadar.` : randomPick([
            'Fulledim abi, camları da sildim. Kolay gelsin!',
            'Depo full. Yağına suyuna baktım, sorun yok.',
            'Buyur abi, full. Çay içer misin?',
          ])]);
    return;
  }
  const r = findNearbyRepairShop();
  if (r && c.dmg > .02) {
    const cost = Math.ceil(c.dmg * 650);
    if (money < cost) {
      say('Tamirci', [`Bu iş ${cost} lira tutar evlat. Paran yetmiyor, biraz biriktir gel.`]);
      return;
    }
    say(
      'Tamirci · ' + r.name,
      [
        {
          t: `Kaporta, far, motor... ${cost} lira tutar. Yapalım mı?`,
          ch: [
            {
              t: `Tamir et (₺ ${cost})`,
              go: () => {
                fadeThen('Tamir ediliyor…', () => {
                  addMoney(-cost);
                  c.dmg = 0;
                  c.warned = false;
                  setClockMinutes(clockMinutes + (40));
                  applyTime();
                });
                return ['Gıcır gıcır oldu. Yavaş sür, bir daha gelme!'];
              },
            },
            { t: 'Sonra', go: () => [] },
          ],
        },
      ]
    );
  }
}

export function transportPrompt() {
  if (
    places.belediye &&
    phoneState.fines > 0 &&
    Math.hypot(player.x - places.belediye.x, player.z - places.belediye.z) < 5
  ) {
    return `<kbd>E</kbd>Trafik cezalarını öde (₺ ${phoneState.fines.toLocaleString('tr-TR')})`;
  }
  const m = findNearbyMetro();
  if (m) return `<kbd>E</kbd>Metro · ${escapeHtml(m.name)}`;
  const s = findNearbyStop();
  if (s) {
    if (waitingAtStop && waitingAtStop.stop === s) {
      const b = buses.find(b => b.atStop === s);
      return b ? `<kbd>E</kbd>Hat ${b.L.id} otobüsüne bin` : 'Otobüs bekleniyor…';
    }
    const eta = Math.min(...s.lines.map(L => busArrivalTime(s, L)));
    return `<kbd>E</kbd>Otobüs bekle · Hat ${s.lines.map(L=>L.id).join(', ')} · ~${Math.max(1,Math.round(eta))} dk`;
  }
  return '';
}

export function transportInteract() {
  if (
    places.belediye &&
    phoneState.fines > 0 &&
    Math.hypot(player.x - places.belediye.x, player.z - places.belediye.z) < 5
  ) {
    const f = phoneState.fines;
    say(
      'Belediye Veznesi',
      [
        {
          t: `Ödenmemiş trafik cezanız ₺ ${f.toLocaleString('tr-TR')}.`,
          ch: [
            {
              t: 'Öde',
              if: () => money >= f,
              go: () => {
                addMoney(-f);
                phoneState.fines = 0;
                phoneState.wanted = 0;
                return ['Ödemeniz alındı. Kayıtlarınız temiz.'];
              },
            },
            { t: 'Sonra', go: () => [] },
          ],
        },
      ]
    );
    return true;
  }
  const m = findNearbyMetro();
  if (m) {
    rideMetro(m);
    return true;
  }
  const s = findNearbyStop();
  if (s) {
    const b = buses.find(b => b.atStop === s);
    if (b) {
      rideBus(b, s);
      return true;
    }
    setWaitingAtStop({ stop: s });
    toast('Otobüs bekleniyor', 'Hat ' + s.lines.map(L => L.id).join(' / '));
    return true;
  }
  return false;
}

export function transitTick(dt) {
  if (waitingAtStop) {
    if (
      player.car ||
      player.inside ||
      Math.hypot(player.x - waitingAtStop.stop.x, player.z - waitingAtStop.stop.z) > 12
    ) {
      setWaitingAtStop(null);
    } else {
      const b = buses.find(b => b.atStop === waitingAtStop.stop);
      if (b && !dialogue.open && !waitingAtStop.offered) {
        waitingAtStop.offered = true;
        b.dwell = Math.max(b.dwell, 6);
        rideBus(b, waitingAtStop.stop);
      }
      if (!b) waitingAtStop.offered = false;
    }
  }
}

// harita simgeleri
export function drawStaticMapIcons(x) {
  const ic = (px, pz, col, t, r) => {
    x.fillStyle = col;
    x.beginPath();
    x.arc(px, pz, r || 9, 0, 7);
    x.fill();
    x.strokeStyle = '#000';
    x.lineWidth = 2;
    x.stroke();
    x.fillStyle = '#fff';
    x.font = 'bold 12px sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(t, px, pz + 1);
  };
  for (const s of busStops) ic(s.x, s.z, '#1f6fb2', 'B', 8);
  for (const m of metroStations) ic(m.x, m.z, '#c0392b', 'M', 10);
  for (const s of shops) {
    if (s.type === 'benzin') ic(s.fx, s.fz, '#e67e22', '⛽', 9);
    if (s.type === 'tamir') ic(s.fx, s.fz, '#34495e', 'T', 8);
  }
}

export function drawBusesMini(ctx, W, z) {
  for (const b of buses) {
    const dx = (b.x - player.x) * mapScale * z, dz = (b.z - player.z) * mapScale * z;
    const a = /* harita sabit, kuzey yukarıda */ 0, c = Math.cos(a), s = Math.sin(a);
    const rx = c * dx - s * dz, rz = s * dx + c * dz;
    if (Math.hypot(rx, rz) > W / 2 - 10) continue;
    ctx.fillStyle = b.L.col;
    ctx.fillRect(W / 2 + rx - 6, W / 2 + rz - 6, 12, 12);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(W / 2 + rx - 6, W / 2 + rz - 6, 12, 12);
  }
  if (chase) {
    const m = chase.cop.m;
    const dx = (m.position.x - player.x) * mapScale * z, dz = (m.position.z - player.z) * mapScale * z;
    const a = /* harita sabit */ 0, c = Math.cos(a), s = Math.sin(a);
    let rx = c * dx - s * dz, rz = s * dx + c * dz;
    const l = Math.hypot(rx, rz);
    if (l > W / 2 - 14) {
      rx *= (W / 2 - 14) / l;
      rz *= (W / 2 - 14) / l;
    }
    ctx.fillStyle = Math.floor(performance.now() / 200) % 2 ? '#ff2a2a' : '#2a6aff';
    ctx.beginPath();
    ctx.arc(W / 2 + rx, W / 2 + rz, 9, 0, 7);
    ctx.fill();
  }
}

// araç paneli
export function updateCarHud() {
  const c = player.car;
  if (!c) return;
  const kmh = Math.round(Math.abs(c.v) * msToKmh), lim = speedLimitAt(c.x, c.z);
  byId('chS').textContent = kmh;
  byId('chS').style.color = kmh > lim + 5 ? '#ff6b5a' : '';
  byId('chL').textContent = lim;
  byId('chF').parentElement.parentElement.style.display = c.spec && c.spec.bike ? 'none' : '';
  byId('chF').style.width = Math.round(c.fuel * 100) + '%';
  byId('chF').style.background = c.fuel < .15 ? '#e74c3c' : '#8fdc7a';
  byId('chD').style.width = Math.round(c.dmg * 100) + '%';
  byId('chN').textContent = c.name;
  byId('chI').textContent = (c.lights ? '◉ Far ' : '') +
    (c.blink === 'L' ? '◀ ' : c.blink === 'R' ? '▶ ' : '') +
    (phoneState.fines > 0 ? 'Ceza: ₺' + phoneState.fines.toLocaleString('tr-TR') : '');
}

export let carHudTimer = 0;

export function vehiclesTick(dt) {
  if (!gameStarted || isPaused) return;
  setSignalTime(signalTime + (dt));
  updateSignalLamps();
  updateBuses(dt);
  updateChase(dt);
  transitTick(dt);
  for (let i = smokePuffs.length - 1; i >= 0; i--) {
    const s = smokePuffs[i];
    s.t += dt;
    s.m.position.y += dt * 1.6;
    s.m.scale.setScalar(1 + s.t * 1.8);
    s.m.material.opacity = .55 * (1 - s.t / 1.6);
    if (s.t > 1.6) {
      scene.remove(s.m);
      s.m.material.dispose();
      smokePuffs.splice(i, 1);
    }
  }
  carHudTimer -= dt;
  if (carHudTimer <= 0) {
    carHudTimer = .15;
    updateCarHud();
  }
  // AI motorlar/polisler: oyuncu yakınındaki trafik kornası
}

export const renderPhoneBeforeWallet = renderPhone;
setRenderPhone(function () {
  renderPhoneBeforeWallet();
  if (phoneState.view === 'wallet') {
    const B = byId('pBody');
    if (phoneState.fines > 0) {
      const d = phoneElement('div', 'pcard warn');
      d.append(
        phoneElement('small', '', 'TRAFİK CEZASI'),
        phoneElement('div', '', 'Ödenmemiş: ₺ ' + phoneState.fines.toLocaleString('tr-TR')),
        phoneElement(
          'small',
          '',
          'Belediye veznesinde ya da trafik polisine ödenir' +
            (phoneState.wanted > clockMinutes ? ' · Devriyeler seni arıyor!' : '')
        )
      );
      B.insertBefore(d, B.children[2] || null);
    }
    if (player.car) {
      const c = player.car;
      const d = phoneElement('div', 'pcard');
      d.append(
        phoneElement('small', '', 'ARAÇ · ' + c.name),
        phoneElement('div', '', 'Yakıt: %' + Math.round(c.fuel * 100) + ' · Hasar: %' + Math.round(c.dmg * 100))
      );
      B.insertBefore(d, B.children[2] || null);
    }
  }
});
buildSignals();
buildTransit();
