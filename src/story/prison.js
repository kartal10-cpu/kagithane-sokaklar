// Oyunun açılışı: cezaevi kapısı, yol kenarındaki büfe ve Cengo'nun getirdiği iki CG.
import * as THREE from 'three';
import { linearColor } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { npcs, player, parkedCars } from '../core/state.js';
import { cityBounds, cityBlocks, districtEdgesX, mainRoadWidth, ontoSidewalk, sidewalkWidth } from '../world/layout.js';
import { addOwned, findCurbSpot } from '../vehicles/ownership.js';
import { createMotoMesh } from '../vehicles/vehicleModels.js';
import { addCollider, places, signTexture } from '../world/cityBuild.js';
import { GeometryBuilder } from '../world/geometry.js';
import { createPerson } from '../world/models.js';
import { makeParkedCar } from '../npc/population.js';
import { createNameTag, npcDefs, setNpcPosition } from '../npc/npcs.js';
import { enterOrExitCar } from '../core/input.js';
import { currentStep, stepTarget } from './story.js';

const WALL_HEIGHT = 5, GATE_HALF = 2.6;
const CENGO_MOTO = "Cengo'nun CG'si", CG_COLOR = '#b32b25';
const DISMOUNT = 25; // hedefe bu kadar yakında inilirse yol bitmiş sayılır (m)
const RIDE_GAP = 7; // Cengo arkadan gelirken bıraktığı mesafe (m)
// Bunlar kayda yazılmaz, adım yeniden başlayınca yine kurulur.
let cengoMoto = null; // Cengo'nun duran motoru
let giftMoto = null; // Burak'a vereceği motor
let ride = null; // Cengo'nun yolda, üstünde kendisiyle giden motoru
let arrivedStep = null; // yolu biten adım: konuşma sürerken Cengo yeniden yola çıkmasın

// Adanın içini duvarla çevirir: kapı doğuda (Değirmen Caddesi), dört köşede kule, ortada koğuş binası. Çevresinde
// kaldırım kalır, yayalar duvara girmez.
export function buildPrison() {
  const block = cityBlocks.find(b => b.d === 'cezaevi'), GAP = sidewalkWidth + .2;
  const x0 = block.x0 + GAP, x1 = block.x1 - GAP, z0 = block.z0 + GAP, z1 = block.z1 - GAP, z = (z0 + z1) / 2;
  places.prison = { x: x1 + 1.7, z, box: { x0, x1, z0, z1 } };
  const gb = new GeometryBuilder();
  const wall = linearColor('#a9a59a'), dark = linearColor('#5d6063'), gate = linearColor('#2f4a5c');
  const solid = (ax, az, bx, bz, h, color) => {
    gb.box(ax, 0, az, bx, h, bz, color);
    addCollider({ x0: ax, x1: bx, z0: az, z1: bz, h, kind: 'wall' });
  };
  const T = .5; // duvar kalınlığı
  solid(x1 - T, z0, x1, z - GATE_HALF, WALL_HEIGHT, wall);
  solid(x1 - T, z + GATE_HALF, x1, z1, WALL_HEIGHT, wall);
  solid(x0, z0, x0 + T, z1, WALL_HEIGHT, wall);
  solid(x0, z0, x1, z0 + T, WALL_HEIGHT, wall);
  solid(x0, z1 - T, x1, z1, WALL_HEIGHT, wall);
  solid(x1 - T + .1, z - GATE_HALF, x1 - .1, z + GATE_HALF, 3.8, gate);
  gb.box(x1 - T, 3.8, z - GATE_HALF, x1, WALL_HEIGHT, z + GATE_HALF, wall);
  // tel örgü
  const wire = (ax, az, bx, bz) => gb.box(ax, WALL_HEIGHT, az, bx, WALL_HEIGHT + .5, bz, dark);
  wire(x1 - .3, z0, x1 - .2, z1);
  wire(x0 + .2, z0, x0 + .3, z1);
  wire(x0, z0 + .2, x1, z0 + .3);
  wire(x0, z1 - .3, x1, z1 - .2);
  // köşe kuleleri
  for (const ax of [x0, x1 - 3]) {
    for (const az of [z0, z1 - 3]) {
      solid(ax, az, ax + 3, az + 3, 8, wall);
      gb.box(ax - .4, 8, az - .4, ax + 3.4, 8.3, az + 3.4, dark);
      gb.box(ax + .2, 8.3, az + .2, ax + 2.8, 10, az + 2.8, gate);
      gb.box(ax - .4, 10, az - .4, ax + 3.4, 10.3, az + 3.4, dark);
    }
  }
  // koğuş binası
  const bx = x1 - 7;
  gb.box(x0 + 2.5, 0, z0 + 6, bx, 9, z1 - 6, wall);
  for (let k = z0 + 8; k <= z1 - 10; k += 4) {
    for (const y of [2.5, 6]) gb.box(bx - .05, y, k, bx + .05, y + 1.1, k + 1.6, dark);
  }
  scene.add(gb.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), true));

  const [texture, aspect] = signTexture('KAPALI CEZAEVİ', '#2f4a5c');
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(.9 * aspect, .9), new THREE.MeshBasicMaterial({ map: texture }));
  sign.position.set(x1 + .04, 4.4, z);
  sign.rotation.y = Math.PI / 2;
  scene.add(sign);
}

// Büfe: şehrin güney kenarında, Nurtepe'nin karşısında yol kenarında küçük bir kulübe. İçine girilmez, sadece hikâyede kullanılır.
export function buildSnackKiosk() {
  const x = (districtEdgesX[0] + districtEdgesX[1]) / 2, front = cityBounds.z1 + mainRoadWidth / 2 + 3.4;
  places.bufe = { x: x + 1.5, z: front - 1.6 };
  const gb = new GeometryBuilder();
  const red = linearColor('#b8402f'), cream = linearColor('#efe6d2'), dark = linearColor('#3a332c');
  gb.box(x - 1.8, 0, front, x + 1.8, 1.05, front + 2, red);
  gb.box(x - 1.8, 1.05, front + 1.8, x + 1.8, 2.5, front + 2, cream);
  for (const side of [-1.8, 1.65]) gb.box(x + side, 1.05, front, x + side + .15, 2.5, front + 1.8, cream);
  gb.box(x - 2, 1.05, front - .25, x + 2, 1.13, front + .4, dark);
  gb.box(x - 2.1, 2.5, front - .9, x + 2.1, 2.68, front + 2.2, red);
  addCollider({ x0: x - 1.8, x1: x + 1.8, z0: front, z1: front + 2, h: 2.6, kind: 'wall' });
  scene.add(gb.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), true));

  const [texture, aspect] = signTexture('BÜFE · TOST · AYRAN', '#b8402f');
  const width = Math.min(3.8, .6 * aspect);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width / aspect),
    new THREE.MeshBasicMaterial({ map: texture })
  );
  sign.position.set(x, 3, front - .88);
  sign.rotation.y = Math.PI;
  scene.add(sign);

  const seller = createPerson({ shirt: '#f4f1ea', pants: '#333', toon: 'y_esnaf', template: 'brian', model: true });
  seller.position.set(x - .4, .1, front + 1);
  seller.rotation.y = Math.PI;
}

// Motorlar kapının önünde, kaldırımın dibinde arka arkaya durur; burunları büfeye (güneye) bakar.
const gateSpot = k => ({ x: districtEdgesX[1] - mainRoadWidth / 2 + .3, z: places.prison.z - 3.5 - k * 3, h: 0 });

function parkMoto(spot, name, col) {
  const c = makeParkedCar(spot.x, spot.z, spot.h, { type: 'moto', name, col, fuel: .8 });
  c.keep = true;
  c.locked = true;
  return c;
}

function removeParked(c) {
  if (!c) return;
  scene.remove(c.m);
  const i = parkedCars.indexOf(c);
  if (i >= 0) parkedCars.splice(i, 1);
}

// Adımda "motos": "gate" varsa Cengo iki CG ile kapıda bekler, "ride" varsa kendi motoruyla oyuncunun peşinden gelir.
export function prisonTick(dt) {
  const st = currentStep(), mode = st && st.motos;
  if (mode === 'gate' && !giftMoto) {
    giftMoto = parkMoto(gateSpot(0), 'CG 125', CG_COLOR);
    cengoMoto = parkMoto(gateSpot(1), CENGO_MOTO, CG_COLOR);
    setNpcPosition('cengo', places.prison.x - .2, places.prison.z - 5);
  }
  if (mode !== 'ride') arrivedStep = null;
  if (mode !== 'ride' || arrivedStep === st) return;
  if (!ride) {
    // motoru yakında duruyorsa oradan, yoksa oyuncunun yanından yola çıkar
    const near = cengoMoto && Math.hypot(cengoMoto.x - player.x, cengoMoto.z - player.z) < 40;
    const spot = near ? cengoMoto : findCurbSpot(player.x, player.z, true) || { x: player.x, z: player.z, h: 0 };
    removeParked(cengoMoto);
    cengoMoto = null;
    startRide(spot);
  }
  followPlayer(dt);
  // oyuncu gideceği yerde motordan indiyse Cengo da yanaşıp iner, konuşmayı ayakta bekler
  const t = stepTarget();
  if ((st.who || st.goto) && !player.car && ride.v < 1 && t && Math.hypot(t.x - player.x, t.z - player.z) < DISMOUNT) stopConvoy();
}

// Cengo hediyeyi verir: öndeki CG oyuncunun olur, Cengo kendi motoruna biner.
export function giveCg() {
  const spot = giftMoto || gateSpot(0), own = cengoMoto || gateSpot(1);
  removeParked(giftMoto);
  removeParked(cengoMoto);
  giftMoto = cengoMoto = null;
  addOwned({ type: 'moto', name: 'CG 125', col: CG_COLOR, fuel: .8, x: spot.x, z: spot.z, h: spot.h });
  startRide(own);
}

function startRide(spot) {
  const m = createMotoMesh({ name: CENGO_MOTO, col: CG_COLOR, rider: npcDefs.cengo.o });
  const tag = createNameTag('Cengo');
  tag.position.y = 2.3;
  m.add(tag);
  m.position.set(spot.x, 0, spot.z);
  m.rotation.y = spot.h;
  scene.add(m);
  ride = { m, x: spot.x, z: spot.z, h: spot.h, v: 0, trail: [] };
  npcs.cengo.m.visible = false; // yürüyen Cengo, yol bitene kadar görünmez
}

// Cengo oyuncunun geçtiği yerden gider: geçilen noktalar "trail" listesinde birikir, o da sırayla üstünden geçer.
function followPlayer(dt) {
  const r = ride, last = r.trail[r.trail.length - 1] || r;
  if (Math.hypot(player.x - r.x, player.z - r.z) < RIDE_GAP - 2) r.trail.length = 0;
  else if (Math.hypot(player.x - last.x, player.z - last.z) > .6) r.trail.push({ x: player.x, z: player.z });
  let left = 0, from = r;
  for (const p of r.trail) {
    left += Math.hypot(p.x - from.x, p.z - from.z);
    from = p;
  }
  const want = Math.max(0, Math.min(30, (left - RIDE_GAP) * 3));
  r.v += Math.max(-25 * dt, Math.min(12 * dt, want - r.v));
  let step = Math.min(r.v * dt, Math.max(0, left - RIDE_GAP + 2));
  while (step > 0 && r.trail.length) {
    const p = r.trail[0], d = Math.hypot(p.x - r.x, p.z - r.z), k = d > step ? step / d : 1;
    const heading = Math.atan2(p.x - r.x, p.z - r.z);
    if (d > .05) {
      const turn = Math.atan2(Math.sin(heading - r.h), Math.cos(heading - r.h));
      r.h += turn * Math.min(1, dt * 7);
      r.m.rotation.z = -turn * .4;
    }
    r.x += (p.x - r.x) * k;
    r.z += (p.z - r.z) * k;
    if (k === 1) r.trail.shift();
    step -= d;
  }
  r.m.position.set(r.x, 0, r.z);
  r.m.rotation.y = r.h;
}

// Yol bitti: oyuncu motordan iner, Cengo da motorunu "spot"a (verilmezse kaldırımın dibine) çeker.
export function stopConvoy(spot) {
  if (player.car) {
    player.car.v = 0;
    enterOrExitCar();
    [player.x, player.z] = ontoSidewalk(player.x, player.z);
  }
  arrivedStep = currentStep();
  npcs.cengo.m.visible = true;
  if (!ride) return;
  scene.remove(ride.m);
  cengoMoto = parkMoto(spot || findCurbSpot(ride.x, ride.z, true) || ride, CENGO_MOTO, CG_COLOR);
  cengoMoto.keep = false; // oyuncu uzaklaşınca silinebilir
  ride = null;
  if (!spot) standBesideMoto(cengoMoto);
}

// Cengo motorunun kaldırım tarafında durur.
function standBesideMoto(c) {
  const sides = [1, -1].map(k => ({ x: c.x + Math.cos(c.h) * k * 1.2, z: c.z - Math.sin(c.h) * k * 1.2 }));
  const onBlock = p => cityBlocks.some(b => p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1);
  const p = sides.find(onBlock) || sides[0];
  setNpcPosition('cengo', p.x, p.z);
}

export function arriveAtKiosk() {
  stopConvoy({ x: places.bufe.x + 3, z: places.bufe.z + .6, h: Math.PI / 2 });
  setNpcPosition('cengo', places.bufe.x + 1.3, places.bufe.z);
  player.h = 0; // tezgâha (güneye) bakar
}
