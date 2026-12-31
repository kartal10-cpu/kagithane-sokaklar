// Ana oyun döngüsü: her karede oyuncuyu, kamerayı ve dünyayı günceller.
import * as THREE from 'three';
import { byId, angleDiff, escapeHtml, seededInt } from './utils.js';
import { keyText } from './touchText.js';
import { camera, isTouch, renderWithLegacyLights, scene, SHADOW_REACH, skyDome, sunLight } from './renderer.js';
import { updateDistanceCulling } from './distanceCulling.js';
import { cityBlocks, neighborhoodAt, cityScale, cityX, cityZ } from '../world/layout.js';
import { collisionGrid, places, collisionCellKey } from '../world/cityBuild.js';
import { isInsideCity, pushOutOfObstacles, obstacleAt, streetAt } from '../world/collision.js';
import { animateWalk } from '../world/models.js';
import { tickPeopleRigs } from '../world/peopleAssets.js';
import { tickVehicleShadows } from '../world/realVehicles.js';
import { tickFarModels } from '../world/farModels.js';
import { autoResolutionTick } from './autoResolution.js';
import { vehicleHalfSize, pushOutOfVehicleBox } from '../vehicles/vehicleBox.js';
import { npcs, player, parkedCars, cameraPitch, cameraYaw, clockMinutes, setClockMinutes } from './state.js';
import { addMoney, dialogue, toast } from '../ui/dialogue.js';
import { findShop } from '../npc/npcs.js';
import { finishChase, currentStep, stepTarget } from '../story/story.js';
import { currentJob, updateSideJobText } from '../systems/jobs.js';
import { interiorScene, updateInside } from '../world/interiors.js';
import { edgePosition, makeParkedCar, randomEdgeNear, updatePopulation } from '../npc/population.js';
import {
  joystick,
  pedals,
  keysDown,
  isMapOpen,
  findNearbyCar,
  findNearbyNpc,
  findNearbyPedestrian,
  findNearbyShop,
  runToggle,
  gameStarted,
  enterOrExitCar,
} from './input.js';
import { drawBigMap, drawMiniMap } from '../ui/minimap.js';
import { applyTime } from '../systems/time.js';
import {
  cutscene,
  careerState,
  fuelPrompt,
  miniGame,
  isPointerLocked,
  needs,
  phoneState,
  animalPrompt,
  findLostCat,
  canRun,
  carPrompt,
  cutsceneTick,
  dialogCamera,
  driveCar,
  eventPrompt,
  hoursText,
  jobPrompt,
  miniGameTick,
  isPaused,
  periodicTick,
  vehiclesTick,
  liveCityTick,
  economyTick,
  sideQuestTick,
  skillMultiplier,
  addSkillXp,
  updateAiCars,
  updatePedestrians,
  finePrompt,
  weatherTick,
  groundShadowsTick,
} from '../game.js';

// ---------------- main loop ----------------
export let populationTimer = 0, hudTimer = 0, lastDistrictName = '', frameCount = 0;
export const frameClock = new THREE.Clock();

export function showPrompt(pr) {
  const e = byId('prompt');
  e.style.display = pr ? 'block' : 'none';
  pr = keyText(pr);
  if (e.innerHTML !== pr) e.innerHTML = pr;
}

export function updateWorld(dt) {
  const Tm = performance.now() / 1000;
  setClockMinutes(clockMinutes + dt);
  let ix = 0, iz = 0;
  if (keysDown['w'] || keysDown['arrowup']) iz += 1;
  if (keysDown['s'] || keysDown['arrowdown']) iz -= 1;
  if (keysDown['a'] || keysDown['arrowleft']) ix -= 1;
  if (keysDown['d'] || keysDown['arrowright']) ix += 1;
  if (isTouch && joystick.id !== null) {
    ix += joystick.x;
    iz -= joystick.y;
  }
  if (player.car && pedals.gas) iz = 1;
  if (player.car && pedals.brake) iz = -1;
  if (
    dialogue.open ||
    isMapOpen ||
    phoneState.open ||
    player.danceT > 0 ||
    cutscene.on
  ) {
    ix = 0;
    iz = 0;
  }
  if (player.inside) {
    updateInside(dt, ix, iz);
    return;
  }
  if (player.car) {
    driveCar(dt, ix, iz);
  } else {
    const run = (keysDown['shift'] || runToggle) && canRun();
    const l = Math.hypot(ix, iz);
    if (l > .05) {
      const fx = Math.sin(cameraYaw), fz = Math.cos(cameraYaw);
      let vx = fx * iz - fz * ix, vz = fz * iz + fx * ix;
      const vl = Math.hypot(vx, vz) || 1;
      vx /= vl;
      vz /= vl;
      const k = Math.min(1, l);
      const sp = (run ? 7.5 * skillMultiplier('stam', .04) : 3.6) * k * (needs.hun < 8 ? .85 : 1);
      let nx = player.x + vx * sp * dt, nz = player.z + vz * sp * dt;
      [nx, nz] = pushOutOfObstacles(nx, nz, .35);
      for (const c of parkedCars) {
        if (Math.abs(c.x - nx) > 9 || Math.abs(c.z - nz) > 9) continue;
        const [hw, hl] = c.box || (c.box = vehicleHalfSize(c.m, c.type));
        /* zaten aracın içinde kaldıysa itme: yürüyüp çıkabilsin */ if (
          pushOutOfVehicleBox(player.x, player.z, c.x, c.z, c.h, hw, hl, .25)[2]
        ) continue;
        let hit;
        const ox = nx, oz = nz;
        [nx, nz, hit] = pushOutOfVehicleBox(nx, nz, c.x, c.z, c.h, hw, hl, .35);
        /* araç oyuncuyu duvarın içine itmesin; duvarla araç arasında sıkıştıysa araçtan geçsin */ if (
          hit &&
          obstacleAt(nx, nz, .3)
        ) {
          if (obstacleAt(player.x, player.z, .3)) {
            nx = ox;
            nz = oz;
          } else {
            nx = player.x;
            nz = player.z;
          }
        }
      }
      if (isInsideCity(nx, nz)) {
        player.x = nx;
        player.z = nz;
      }
      player.h = Math.atan2(vx, vz);
      player.t += dt * (run ? 11 : 7.5) * k;
      animateWalk(player.m, player.t, (run ? .85 : .6) * k);
      if (isPointerLocked()) player.h = cameraYaw;
    } else {
      // dururken karakter dönmez: kamera etrafında 360 derece dolaşır
      animateWalk(player.m, 0, 0);
    }
    const onSlab = b => player.x > b.x0 && player.x < b.x1 && player.z > b.z0 && player.z < b.z1;
    const onWalk = cityBlocks.some(onSlab) || places.parkStrips.some(onSlab);
    player.m.position.set(player.x, onWalk ? .16 : 0, player.z);
    player.m.rotation.y += angleDiff(player.m.rotation.y, player.h) * Math.min(1, dt * 12);
  }
  if (places.buyCar) {
    places.buyCar = false;
    const s = player.inside ? null : { x: player.x, z: player.z };
    const e = randomEdgeNear(player.x, player.z, 0, 40, e => !e.r.main) || randomEdgeNear(player.x, player.z, 0, 90);
    if (e) {
      const p = edgePosition(e, e.len / 2, 1, e.r.w / 2 - 1.1);
      const c = makeParkedCar(p.x, p.z, Math.atan2(p.fx, p.fz), { col: '#b32b25', name: "Senin Şahin'in", fuel: 1 });
      c.keep = true;
      places.ownCar = c;
    }
  }
  updateAiCars(dt);
  updatePedestrians(dt);
  tickPeopleRigs(dt, player.x, player.z);
  tickVehicleShadows(dt, player.x, player.z);
  tickFarModels(dt, player.x, player.z);
  for (const id in npcs) {
    const n = npcs[id];
    const d = Math.hypot(n.x - player.x, n.z - player.z);
    if (d < 9) {
      n.m.rotation.y += angleDiff(n.m.rotation.y, Math.atan2(player.x - n.x, player.z - n.z)) * Math.min(1, dt * 3);
    }
    n.m.userData.armR.rotation.x = Math.sin(Tm * 2 + n.x) * .12;
  }
  populationTimer -= dt;
  if (populationTimer <= 0) {
    populationTimer = .25;
    updatePopulation();
  }
  // story checks
  const st = currentStep();
  if (st && (st.goto) && !dialogue.open) {
    const t = st.goto();
    // needCar: "any" → herhangi bir araç; araç adı → o araç
    const okCar = !st.needCar || !!player.car && (st.needCar === 'any' || st.needCar === player.car.name);
    const near = !!t && Math.hypot(player.x - t.x, player.z - t.z) < st.r;
    // konuşma yolun ortasında, motorun üstünde başlamasın: önce inilir ("fromCar": true olan adım hariç)
    const mustGetOff = !!player.car && !st.needCar && !st.fromCar;
    if (near && okCar && !mustGetOff) {
      if (st.needCar && player.car) {
        player.car.v = 0;
      }
      st.act();
    } else if (near && !okCar) {
      showPrompt('<kbd>!</kbd>' + (st.needCar === 'any' ? 'Buraya araçla gelmelisin' : 'Lazım olan araç: ' + st.needCar));
    }
  }
  if (st && st.follow && places.van) updateVanChase(dt);
  if (places.repairJob && player.car === places.repairJob) {
    const k = findShop('rifat');
    if (Math.hypot(player.x - k.x, player.z - k.z) < 14 && Math.abs(player.car.v) < 2) {
      enterOrExitCar();
      const c = places.repairJob;
      scene.remove(c.m);
      parkedCars.splice(parkedCars.indexOf(c), 1);
      places.repairJob = null;
      const rp = Math.round(seededInt(350, 650) * skillMultiplier('usta', .1));
      addMoney(rp);
      careerState.earn.tamir += rp;
      addSkillXp('usta', 50);
      toast('Tamir işi tamam', 'Rıfat Usta ödedi');
    }
  }
  // prompt
  let pr = '';
  if (!dialogue.open && !isMapOpen) {
    if (player.car) {
      pr = carPrompt();
    } else {
      const n = findNearbyNpc(), s = findNearbyShop(), p = findNearbyPedestrian(), c = findNearbyCar();
      if (jobPrompt()) {
        pr = jobPrompt();
      } else if (findLostCat()) {
        pr = animalPrompt();
      } else if (n) {
        pr = '<kbd>E</kbd>Konuş: ' +
          escapeHtml(n.name) +
          (st && st.who === n.id ? ' ★' : '');
      } else if (fuelPrompt()) {
        pr = fuelPrompt();
      } else if (s) {
        pr = '<kbd>E</kbd>Gir: ' + escapeHtml(s === 'home' ? 'Evin (Lale Apt.)' : s.name + ' · ' + hoursText(s));
      } else if (eventPrompt()) {
        pr = eventPrompt();
      } else if (p) {
        pr = '<kbd>E</kbd>Konuş: ' + escapeHtml(p.name);
      } else if (c) {
        pr = '<kbd>F</kbd>Bin: ' + escapeHtml(c.name);
      }
      if (!pr) pr = eventPrompt() || finePrompt() || animalPrompt();
    }
  }
  if (!(st && st.goto && byId('prompt').innerHTML.includes('!') && !pr)) showPrompt(pr);
  hudTimer -= dt;
  if (hudTimer <= 0) {
    hudTimer = .4;
    const nm = neighborhoodAt(player.x, player.z);
    if (nm !== lastDistrictName) {
      lastDistrictName = nm;
      byId('loc').textContent = nm;
      toast(nm, 'Kağıthane Sokaklar');
    }
    const r = streetAt(player.x, player.z);
    byId('street').textContent = r ? r.name : '';
    applyTime();
    updateSideJobText();
    const t = stepTarget();
    byId('oX').textContent = t
      ? (() => {
        const dd = Math.hypot(t.x - player.x, t.z - player.z);
        return dd > 1000 ? (dd / 1000).toFixed(1) + ' km' : Math.round(dd) + ' m';
      })()
      : '';
  }
  // marker
  const t = stepTarget();
  if (t) {
    objectiveBeam.visible = true;
    objectiveBeam.position.set(t.x, 30, t.z);
  } else {
    objectiveBeam.visible = false;
  }
  if (currentJob) {
    jobBeam.visible = true;
    jobBeam.position.set(currentJob.to.x, 25, currentJob.to.z);
  } else {
    jobBeam.visible = false;
  }
  // camera
  const dist = player.car ? (player.car.spec ? player.car.spec.cam : 10.5) : 5.2,
    ht = player.car ? (player.car.spec ? player.car.spec.camH : 2.3) : 1.75;
  const tx = player.x, tz = player.z, ty = ht;
  let cxp, czp, cyp, f = 1, best = null;
  for (const pt of [
    Math.max(cameraPitch, -.22),
    Math.max(cameraPitch, .6),
    Math.max(cameraPitch, .95),
    Math.min(cameraPitch, .12),
  ]) {
    const ax = tx - Math.sin(cameraYaw) * dist * Math.cos(pt),
      az = tz - Math.cos(cameraYaw) * dist * Math.cos(pt),
      ay = ty + dist * Math.sin(pt);
    let ff = 1;
    for (let k = 1; k <= 10; k++) {
      const tt = k / 10;
      const o = obstacleAt(tx + (ax - tx) * tt, tz + (az - tz) * tt, .25, ty + (ay - ty) * tt, true);
      if (o) {
        ff = Math.max(.2, (k - 1) / 10);
        break;
      }
    }
    if (!best || ff > best[3] + .05) best = [ax, az, ay, ff];
    if (ff >= .8) break;
  }
  [cxp, czp, cyp, f] = best;
  for (let k = 0; k < 6 && f > .3; k++) {
    const qx = tx + (cxp - tx) * f, qz = tz + (czp - tz) * f, qy = ty + (cyp - ty) * f;
    const L = collisionGrid[collisionCellKey(qx, qz)];
    let inC = false;
    if (L) {
      for (const o of L) {
        if (
          o.kind === 'crown' &&
          qx > o.x0 - .3 &&
          qx < o.x1 + .3 &&
          qz > o.z0 - .3 &&
          qz < o.z1 + .3 &&
          qy > o.y0 - .3 &&
          qy < o.h
        ) {
          inC = true;
          break;
        }
      }
    }
    if (!inC) break;
    f -= .12;
  }
  const want = new THREE.Vector3(tx + (cxp - tx) * f, ty + (cyp - ty) * f, tz + (czp - tz) * f);
  if (camera.position.distanceTo(want) > 30) {
    camera.position.copy(want);
  } else {
    camera.position.lerp(want, Math.min(1, dt * (f < 1 ? 14 : 8)));
  }
  // duvara sıkışan kamera yaklaşınca karakterin ilerisine değil kendisine bakar, yoksa karakter ekrandan çıkar
  const ahead = 2 * Math.min(1, Math.hypot(camera.position.x - tx, camera.position.z - tz) / dist);
  camera.lookAt(
    tx + Math.sin(cameraYaw) * ahead,
    ty - .1 + Math.max(0, .2 - cameraPitch) * 7,
    tz + Math.cos(cameraYaw) * ahead
  );
  const sd = places.sunDir || new THREE.Vector3(-.5, .8, .4);
  aimSun(tx, tz, sd);
  skyDome.position.set(camera.position.x, 0, camera.position.z);
}

// Gölge karesi oyuncunun biraz ilerisini ortalar (arkayı kimse görmüyor). Kare, gölge resminin piksellerine
// oturtularak kayar; yoksa yürürken gölgelerin kenarı titrer.
const sunRight = new THREE.Vector3(), sunUp = new THREE.Vector3(), sunSpot = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
function aimSun(x, z, dir) {
  sunSpot.set(x + Math.sin(cameraYaw) * SHADOW_REACH * .45, 0, z + Math.cos(cameraYaw) * SHADOW_REACH * .45);
  sunRight.crossVectors(UP, dir).normalize();
  sunUp.crossVectors(dir, sunRight);
  const pixel = SHADOW_REACH * 2 / sunLight.shadow.mapSize.x;
  for (const axis of [sunRight, sunUp]) {
    const p = sunSpot.dot(axis);
    sunSpot.addScaledVector(axis, Math.round(p / pixel) * pixel - p);
  }
  sunLight.target.position.copy(sunSpot);
  sunLight.position.copy(sunSpot).addScaledVector(dir, 250);
}

export function updateVanChase(dt) {
  const V = places.van;
  const tgt = V.path[V.i + 1];
  const d = Math.hypot(player.x - V.m.position.x, player.z - V.m.position.z);
  if (!tgt) {
    finishChase(d < 70);
    return;
  }
  const sp = d > 110 ? 2 : d > 70 ? 6 : 10;
  const vx = tgt.x - V.m.position.x, vz = tgt.z - V.m.position.z;
  const l = Math.hypot(vx, vz);
  if (l < 1.5) {
    V.i++;
    return;
  }
  V.m.position.x += vx / l * sp * dt;
  V.m.position.z += vz / l * sp * dt;
  V.m.rotation.y = Math.atan2(vx, vz);
  if (d > 260) finishChase(false);
}

export const objectiveBeam = new THREE.Mesh(
  new THREE.CylinderGeometry(1.2, 1.2, 60, 16, 1, true),
  new THREE.MeshBasicMaterial({
    color: 0xf2b134,
    transparent: true,
    opacity: .28,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  })
);
scene.add(objectiveBeam);
export const jobBeam = objectiveBeam.clone();
jobBeam.material = objectiveBeam.material.clone();
jobBeam.material.color.set(0x63b3ff);
scene.add(jobBeam);

export function gameLoop() {
  requestAnimationFrame(gameLoop);
  const elapsed = frameClock.getDelta(), dt = Math.min(.05, elapsed);
  autoResolutionTick(elapsed);
  periodicTick(dt);
  if (miniGame.on) {
    miniGameTick(dt);
  } else if (gameStarted && !isPaused) {
    updateWorld(dt);
    weatherTick(dt);
    vehiclesTick(dt);
    liveCityTick(dt);
    economyTick(dt);
    sideQuestTick(dt);
    if (cutscene.on) {
      cutsceneTick(dt);
    } else {
      dialogCamera(dt);
    }
  } else if (!gameStarted) {
    const T_ = performance.now() / 1000;
    camera.position.set(
      Math.sin(T_ * .05) * cityScale(260) + cityX(80),
      120,
      Math.cos(T_ * .05) * cityScale(260) + cityZ(200)
    );
    camera.lookAt(cityX(0), 0, cityZ(100));
    skyDome.position.copy(camera.position);
  }
  if (!player.inside) {
    groundShadowsTick();
    updateDistanceCulling(scene, camera, dt);
  }
  renderWithLegacyLights(player.inside ? interiorScene : scene, camera);
  frameCount++;
  if (gameStarted && !player.inside && frameCount % 2 === 0) drawMiniMap();
  if (isMapOpen && frameCount % 20 === 0) drawBigMap();
}
