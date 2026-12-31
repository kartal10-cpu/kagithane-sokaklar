// Klavye, fare ve dokunmatik girdiler; etkileşim tuşu (E) ve araca binme.
import { byId, randomPick } from './utils.js';
import { canvas, isTouch } from './renderer.js';
import { places, shops } from '../world/cityBuild.js';
import { obstacleAt, pushOutOfObstacles } from '../world/collision.js';
import { vehicleHalfSize, pushOutOfVehicleBox } from '../vehicles/vehicleBox.js';
import {
  cameraLook, cameraPitch, cameraYaw, LOOK_UP, npcs, parkedCars, pedestrians, player, setCameraPitch, setCameraYaw,
} from './state.js';
import { storyFlags, choose, dialogue, nextLine, toast } from '../ui/dialogue.js';
import { currentStep } from '../story/story.js';
import { enterShop, interactInside } from '../world/interiors.js';
import { currentSideQuestStep, cutscene, miniGame, isPointerLocked, phoneState, settings, animalInteract, debtTalk, findLostCat, toggleBlinker, buyFuel, carInteract, drawBigMap, endCutscene, eventInteract, honkHorn, jobInteract, jump, lockLostTime, lockedHint, miniGameKey, onEnterCar, onExitCar, isPaused, pedTalk, togglePhone, nextRadioStation, relationshipTalk, setPause, sitToggle, snack, toggleLights, fineInteract, tryLockPointer, isUiOpen, unlockPointer, wave } from '../game.js';

// ---------------- input ----------------
export const keysDown = {};
export let isDragging = false, lastMouseX = 0, lastMouseY = 0, gameStarted = false;
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  keysDown[k] = true;
  if (!gameStarted) return;
  if (miniGame.on) {
    miniGameKey(k, e);
    if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
    return;
  }
  if (cutscene.on) {
    if (['e', ' ', 'enter', 'escape'].includes(k)) endCutscene();
    e.preventDefault();
    return;
  }
  if (k === 'escape' && performance.now() - lockLostTime < 450) {
    e.preventDefault();
    return;
  }
  if (k === 'escape' || k === 'p') {
    e.preventDefault();
    if (phoneState.open) {
      togglePhone(false);
      return;
    }
    if (isMapOpen) {
      toggleMap();
      return;
    }
    if (isPaused) {
      setPause(false);
      return;
    }
    if (dialogue.open) return;
    setPause(true);
    return;
  }
  if (isPaused) {
    keysDown[k] = false;
    return;
  }
  if (k === 't' && !dialogue.open) {
    togglePhone(!phoneState.open);
    return;
  }
  if (phoneState.open) {
    keysDown[k] = false;
    return;
  }
  if (dialogue.open) {
    if ((k === 'e' || k === ' ' || k === 'enter') && !dialogue.cur.ch) nextLine();
    if (k >= '0' && k <= '9' && k.length === 1) choose(k === '0' ? 9 : +k - 1);
    /* 0 tuşu 10. seçenek */ e.preventDefault();
    return;
  }
  if (k === 'r') nextRadioStation();
  if (k === 'h') honkHorn();
  if (k === 'l') toggleLights();
  if (k === 'z') toggleBlinker('L');
  if (k === 'x') toggleBlinker('R');
  if (k === 'e') interact();
  if (k === 'f') enterOrExitCar();
  if (k === 'm') toggleMap();
  if (k === ' ') {
    e.preventDefault();
    jump();
  }
  if (k === 'c') sitToggle();
  if (k === 'g') wave();
  if (k === 'y') snack();
});
addEventListener('keyup', e => { keysDown[e.key.toLowerCase()] = false; });
canvas.addEventListener('mousedown', e => {
  if (!isTouch && canvas.requestPointerLock && gameStarted) {
    if (!isPointerLocked()) tryLockPointer();
    return;
  }
  isDragging = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});
addEventListener('mouseup', () => isDragging = false);
addEventListener('mousemove', e => {
  if (isPointerLocked()) {
    if (miniGame.on || isUiOpen()) return;
    if (Math.abs(e.movementX) > 1) cameraLook.at = performance.now();
    setCameraYaw(cameraYaw - (e.movementX * .0026 * settings.sens));
    setCameraPitch(
      Math.max(LOOK_UP, Math.min(1.2, cameraPitch + e.movementY * .0022 * settings.sens * (settings.invY ? -1 : 1)))
    );
    return;
  }
  if (!isDragging) return;
  cameraLook.at = performance.now();
  setCameraYaw(cameraYaw - ((e.clientX - lastMouseX) * .006 * settings.sens));
  setCameraPitch(
    Math.max(
      LOOK_UP,
      Math.min(1.1, cameraPitch + (e.clientY - lastMouseY) * .004 * settings.sens * (settings.invY ? -1 : 1))
    )
  );
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});
// Dokunmatik ekrandaki yürüme kolu ve KOŞ düğmesi (src/ui/touchControls.js doldurur)
export const joystick = { x: 0, y: 0, id: null };
// Telefonda araç sürerken ekrandaki GAZ, FREN ve KALDIR düğmeleri (touchControls.js doldurur)
export const pedals = { gas: false, brake: false, wheelie: false };
export let runToggle = false;
export let isMapOpen = false;

export function toggleMap() {
  if (player.inside) return;
  isMapOpen = !isMapOpen;
  byId('big').style.display = isMapOpen ? 'flex' : 'none';
  if (isMapOpen) {
    unlockPointer();
  } else {
    tryLockPointer();
  }
  if (isMapOpen) drawBigMap();
}

byId('big').addEventListener('click', e => {
  if (e.target.id === 'big') toggleMap();
});

export function findNearbyShop() {
  let b = null, bd = 3.2;
  for (const s of shops) {
    const d = Math.hypot(s.x - player.x, s.z - player.z);
    if (d < bd) {
      bd = d;
      b = s;
    }
  }
  const dh = Math.hypot(places.home.x - player.x, places.home.z - player.z);
  if (dh < bd) return 'home';
  return b;
}

export function findNearbyNpc() {
  /* yan yana iki kişi varsa görevdeki kişi önce gelir, yoksa E tuşu yanındakiyle konuşur */ const st = currentStep(),
    side = currentSideQuestStep(),
    isGoal = n =>
      (st && st.who === n.id) ||
        (side && side.talk === n.id);
  /* görev "şuraya gir" diyorsa kapı her zaman önce */ const door = st && st.enter && findNearbyShop();
  if (door && st.enter === (door === 'home' ? 'home' : door.id)) return null;
  let b = null, bd = 3;
  for (const id in npcs) {
    const n = npcs[id];
    if (!n.m.visible || !isGoal(n)) continue;
    const d = Math.hypot(n.x - player.x, n.z - player.z);
    if (d < bd) {
      bd = d;
      b = n;
    }
  }
  if (b) return b;
  for (const id in npcs) {
    const n = npcs[id];
    if (!n.m.visible) continue;
    const d = Math.hypot(n.x - player.x, n.z - player.z);
    if (d < bd) {
      bd = d;
      b = n;
    }
  }
  /* kapı kişiden yakınsa kapı seçilir; yoksa kapının önünde duran kişi yüzünden dükkâna girilemez */ const s = b &&
    findNearbyShop();
  if (s) {
    const q = s === 'home' ? places.home : s;
    if (Math.hypot(q.x - player.x, q.z - player.z) < bd) return null;
  }
  return b;
}

export function findNearbyPedestrian() {
  let b = null, bd = 2.6;
  for (const a of pedestrians) {
    const d = Math.hypot(a.m.position.x - player.x, a.m.position.z - player.z);
    if (d < bd) {
      bd = d;
      b = a;
    }
  }
  return b;
}

export function findNearbyCar() {
  let b = null, bd = 3.8;
  for (const c of parkedCars) {
    if (c.locked || c.ambient) continue;
    const d = Math.hypot(c.x - player.x, c.z - player.z);
    if (d < bd) {
      bd = d;
      b = c;
    }
  }
  return b;
}

export function interact() {
  if (player.inside) {
    interactInside();
    return;
  }
  if (jobInteract()) return;
  if (player.car) {
    carInteract();
    return;
  }
  // Kayıp kedi durağın ya da dükkânın yanında olsa bile E önce onu alır
  if (findLostCat()) {
    animalInteract();
    return;
  }
  const st = currentStep();
  const n = findNearbyNpc();
  if (n) {
    if (st && st.who === n.id) {
      st.act();
      return;
    }
    chatWithNpc(n);
    return;
  }
  if (buyFuel()) return;
  const s = findNearbyShop();
  if (s) {
    enterShop(s);
    return;
  }
  if (eventInteract()) return;
  if (fineInteract()) return;
  if (animalInteract()) return;
  const p = findNearbyPedestrian();
  if (p) {
    if (!p.stay) p.pause = 5;
    if (!p.sit) p.m.rotation.y = Math.atan2(player.x - p.m.position.x, player.z - p.m.position.z);
    pedTalk(p);
  }
}

export function chatWithNpc(n) {
  n.m.rotation.y = Math.atan2(player.x - n.x, player.z - n.z);
  if (debtTalk(n)) return;
  const L = {
    gardiyan: ["Hadi Burak, bir daha görmeyeyim seni."],
    bilo: [
      "Bıyık nasıl moruk? Yaklaş, görünüyor.",
      "Okeye dördüncü lazım moruk.",
    ],
    ali: [
      "Abi sokak bende. Ama ezanda eve giriyorum.",
      "Abi bir tur attırsana motorla!",
    ],
    husnu: [
      "Otur yeğenim, bir çay iç.",
      "Demli mi olsun, açık mı?",
    ],
    cengo: [
      storyFlags.cengo >= 2 ? "İki gözüm benim!" : "Naber lan iki gözüm?",
      "Yusuf'un altı dürüm borcu var. Gelsin de vermesin.",
    ],
    sukru: ["Yaşar'ın kızı nişanlanmış. Benden duymadın yeğenim.", "Veresiye yok yeğenim, hiç sorma."],
    yasar: ["Gel ciğerim, yanları bir alalım."],
    kemal: ["İş lazımsa gir içeri aslanım.", "O motorun sesi ne öyle aslanım?"],
    deniz: [
      storyFlags.deniz >= 1 ? "Gel, çayın hazır." : "Selam Burak.",
      "Dilini tut, çayını iç.",
    ],
    sedat: [
      storyFlags.sedat >= 1 ? "Gel yeğenim, otur." : "Otur yeğenim. Dert mi var?",
      "Nurtepe sessiz. Sevmedim bunu.",
    ],
    tuna: [
      storyFlags.kaan > 0
        ? "Selam koçum. Dost değiliz, ona göre."
        : "Ne bakıyorsun lan? Yürü.",
    ],
    kadir: ["Buyur Burak Bey."],
    ferhat: ["Bak, ama dokunma."],
    gulsum: ["Yemek yedin mi kuzum?"],
    haydar: ["Para lazımsa kapım açık. Faizi de açık."],
  }[n.id] ||
    ["Merhaba."];
  const t = randomPick(L);
  relationshipTalk(n, t);
}

// Araçtan inilecek yer: önce sol kapı, orası doluysa (duvar, dere, başka araç) sağ, arka, ön.
function exitSpot(c) {
  const s = Math.sin(c.h), k = Math.cos(c.h), L = vehicleHalfSize(c.m, c.type)[1] + .8;
  const spots = [[-2.2, 0], [2.2, 0], [-2.2, -1.6], [2.2, -1.6], [0, -L], [0, L]].map(([side, ahead]) => [
    c.x + k * side + s * ahead,
    c.z - s * side + k * ahead,
  ]);
  const free = ([x, z]) => !obstacleAt(x, z, .4) && !parkedCars.some(o => {
        const [hw, hl] = vehicleHalfSize(o.m, o.type);
        return pushOutOfVehicleBox(x, z, o.x, o.z, o.h, hw, hl, .35)[2];
      });
  return spots.find(free) || pushOutOfObstacles(spots[0][0], spots[0][1], .45);
}

export function enterOrExitCar() {
  if (player.inside) return;
  if (player.car) {
    const c = player.car;
    if (Math.abs(c.v) > 3) {
      toast('Önce dur!', '');
      return;
    }
    const [ex, ez] = exitSpot(c);
    player.x = ex;
    player.z = ez;
    onExitCar(c);
    player.car = null;
    player.m.visible = true;
    c.v = 0;
    byId('speed').style.display = 'none';
    return;
  }
  const c = findNearbyCar();
  if (!c) {
    lockedHint();
    return;
  }
  player.car = c;
  c.boardedAt = performance.now();
  cameraLook.at = -1e9; // binince kamera arkaya geçsin
  c.cameraH = c.h;
  player.m.visible = false;
  onEnterCar(c);
  byId('speed').style.display = 'block';
  toast(c.name, 'F ile in');
}

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setIsDragging(value) { return (isDragging = value); }
export function setRunToggle(value) { return (runToggle = value); }
export function setGameStarted(value) { return (gameStarted = value); }
