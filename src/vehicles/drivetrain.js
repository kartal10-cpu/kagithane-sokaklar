// Oyuncunun aracında gaz ve fren pedalı, vites, devir, stop lambaları ve motorla ön kaldırma.
import * as THREE from 'three';
import { keysDown, pedals } from '../core/input.js';
import { carLightMaterials } from '../world/models.js';
import { soundEffects } from '../systems/audio.js';

const PEDAL_RATE = 6; // pedal saniyede bu kadar basılır (1 = sonuna kadar)
const BRAKE = 18; // tam frende yavaşlama (m/sn²)
const REVERSE_ACC = 5;
const GEARS = 5, SHIFT_TIME = .16;
const WHEELIE_ANGLE = .62, WHEELIE_MIN_SPEED = 2.5; // ön kaldırma açısı (radyan) ve en düşük hız (m/sn)
const WHEEL_RADIUS = .3;

const approach = (value, target, step) => value + Math.max(-step, Math.min(step, target - value));

// iz: 1 gaz, -1 fren. Durunca fren pedalı geri vites olur.
export function updatePedals(c, dt, iz) {
  c.gas = approach(c.gas || 0, Math.max(0, iz), PEDAL_RATE * dt);
  c.brake = approach(c.brake || 0, Math.max(0, -iz), PEDAL_RATE * dt);
  c.braking = c.v > .3 ? c.brake : c.v < -.3 ? c.gas : 0;
}

// Pedala göre yeni hız. Tepe hıza yaklaştıkça hızlanma azalır (hava direnci).
export function pedalSpeed(c, dt, iz, spec, { grip, dry, max }) {
  if (iz > 0) {
    if (c.v < 0) return c.v + BRAKE * c.gas * dt;
    const ratio = Math.min(1, c.v / max);
    return c.v + spec.acc * (dry ? .3 : 1) * c.gas * (1 - .85 * ratio * ratio) * dt;
  }
  if (iz < 0) {
    if (c.v > 0) return Math.max(0, c.v - BRAKE * (.55 + .45 * grip) * c.brake * dt);
    return c.v - REVERSE_ACC * c.brake * dt;
  }
  return c.v * Math.pow(.55 + .2 * (1 - grip), dt); // ayak pedalda değil: araç kendi kendine yavaşlar
}

// Vites kendiliğinden değişir; her viteste devir baştan yükselir. rpm: 0 rölanti, 1 son devir.
export function updateGears(c, dt, max) {
  const v = Math.abs(c.v), span = max / GEARS;
  const gear = c.v < -.1 ? -1 : v < .1 ? 0 : Math.min(GEARS, 1 + Math.floor(v / span));
  if (gear > 1 && gear > (c.gear || 0)) c.shift = SHIFT_TIME;
  c.gear = gear;
  c.shift = Math.max(0, (c.shift || 0) - dt);
  const inGear = gear > 0 ? Math.min(1, (v - (gear - 1) * span) / span) : gear < 0 ? Math.min(1, v / c.spec.rev) : 0;
  const base = gear > 1 ? .42 + .58 * inGear : inGear;
  const target = c.shift > 0 ? .3 : Math.max(base, .35 * (c.gas || 0));
  c.rpm = approach(c.rpm || 0, target, 4 * dt);
}

export const gearLabel = c => (c.gear < 0 ? 'R' : c.gear > 0 ? String(c.gear) : 'N');

// Stop lambaları: fren yapınca bu aracın arka lambaları parlak malzemeye geçer (ışık eklenmez, ışık sayısı değişmez).
// Lambası ayrı parça olmayan motora (CG) küçük bir lamba takılır, sadece frende görünür.
let brakeLamp = null;
function addMotoLamp(c) {
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(.13, .08, .05), brakeLamp);
  lamp.position.set(0, .72, -c.spec.L * .4);
  lamp.visible = false;
  c.m.add(lamp);
  return lamp;
}

export function updateBrakeLamps(c, on) {
  brakeLamp ||= new THREE.MeshStandardMaterial({ color: 0xff2a1a, emissive: 0xff1a0a, emissiveIntensity: 2.6 });
  if (!c.tailLamps) {
    const tail = carLightMaterials()[1];
    c.tailLamps = [];
    c.m.traverse(o => {
      if (o.isMesh && o.material === tail) c.tailLamps.push({ mesh: o, normal: tail });
    });
    if (!c.tailLamps.length && c.spec.moto) c.motoLamp = addMotoLamp(c);
  }
  if (c.brakeLampOn === on) return;
  c.brakeLampOn = on;
  if (c.motoLamp) c.motoLamp.visible = on;
  for (const lamp of c.tailLamps) lamp.mesh.material = on ? brakeLamp : lamp.normal;
}

// ---------- ön kaldırma ----------
// Boşluk (telefonda KALDIR) basılıyken gaza da basılıyorsa motorun önü kalkar, bırakınca iner.
export function updateWheelie(c, dt, iz) {
  if (!c.spec.moto) return;
  const angle = c.wheelie || 0;
  if ((keysDown[' '] || pedals.wheelie) && iz > 0 && c.v > WHEELIE_MIN_SPEED) {
    c.wheelieFall = 0;
    c.wheelieTime = (c.wheelieTime || 0) + dt;
    const target = WHEELIE_ANGLE + Math.sin(c.wheelieTime * 3) * .06; // dengede hafifçe sallanır
    c.wheelie = angle + (target - angle) * Math.min(1, dt * 3.5);
  } else if (angle > 0) {
    c.wheelieFall = (c.wheelieFall || 0) + 5 * dt;
    c.wheelie = Math.max(0, angle - c.wheelieFall * dt);
    if (c.wheelie === 0) {
      if (c.wheelieFall > 1) soundEffects.wheelDrop();
      c.wheelieTime = 0;
    }
  }
}

// Aracı ve (motorda) sürücüyü yerine koyar. Ön kalkınca motor arka tekerleğin etrafında döner.
export function placeOnRoad(object, c, lean, up = 0, back = 0) {
  const a = c.wheelie || 0, sin = Math.sin(a), cos = Math.cos(a), rear = c.spec.L * .29;
  const y = WHEEL_RADIUS * (1 - cos) + rear * sin + up * cos - back * sin;
  const forward = WHEEL_RADIUS * sin + rear * cos - rear - up * sin - back * cos;
  object.position.set(c.x + Math.sin(c.h) * forward, y, c.z + Math.cos(c.h) * forward);
  object.rotation.set(-a, c.h, lean, 'YXZ');
}

// Araçtan inince pedallar bırakılır, motor iki tekerleğinin üstüne iner.
export function resetDrivetrain(c) {
  c.gas = c.brake = c.braking = c.rpm = c.wheelie = 0;
  updateBrakeLamps(c, false);
  if (c.spec.moto) placeOnRoad(c.m, c, 0);
}
