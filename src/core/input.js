// Klavye, fare ve dokunmatik girdiler; etkileşim tuşu (E) ve araca binme.
import { byId, randomPick } from './utils.js';
import { canvas, isTouch } from './renderer.js';
import { places, shops } from '../world/cityBuild.js';
import { obstacleAt, pushOutOfObstacles } from '../world/collision.js';
import { vehicleHalfSize, pushOutOfVehicleBox } from '../vehicles/vehicleBox.js';
import {
  npcs,
  player,
  parkedCars,
  pedestrians,
  storyState,
  cameraPitch,
  cameraYaw,
  setCameraPitch,
  setCameraYaw,
} from './state.js';
import { storyFlags, choose, dialogue, nextLine, toast } from '../ui/dialogue.js';
import { currentStep } from '../story/story.js';
import { enterShop, interactInside } from '../world/interiors.js';
import {
  currentSideQuestStep,
  cutscene,
  miniGame,
  isPointerLocked,
  phoneState,
  settings,
  animalInteract,
  findLostCat,
  toggleBlinker,
  carInteract,
  drawBigMap,
  endCutscene,
  eventInteract,
  honkHorn,
  jobInteract,
  jump,
  lockLostTime,
  lockedHint,
  miniGameKey,
  onEnterCar,
  onExitCar,
  isPaused,
  pedTalk,
  togglePhone,
  nextRadioStation,
  relationshipTalk,
  setPause,
  sitToggle,
  snack,
  toggleLights,
  transportInteract,
  tryLockPointer,
  isUiOpen,
  unlockPointer,
  wave,
} from '../game.js';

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
    if (dialogue.open || byId('card').style.display === 'flex') return;
    setPause(true);
    return;
  }
  if (isPaused) {
    keysDown[k] = false;
    return;
  }
  if (k === 't' && !dialogue.open && byId('card').style.display !== 'flex') {
    togglePhone(!phoneState.open);
    return;
  }
  if (phoneState.open) {
    keysDown[k] = false;
    return;
  }
  if (byId('card').style.display === 'flex') {
    if (k === 'enter' || k === ' ' || k === 'e') byId('cB').click();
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
    setCameraYaw(cameraYaw - (e.movementX * .0026 * settings.sens));
    setCameraPitch(
      Math.max(-.45, Math.min(1.2, cameraPitch + e.movementY * .0022 * settings.sens * (settings.invY ? -1 : 1)))
    );
    return;
  }
  if (!isDragging) return;
  setCameraYaw(cameraYaw - ((e.clientX - lastMouseX) * .006 * settings.sens));
  setCameraPitch(
    Math.max(
      .05,
      Math.min(1.1, cameraPitch + (e.clientY - lastMouseY) * .004 * settings.sens * (settings.invY ? -1 : 1))
    )
  );
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});
export let joystick = { x: 0, y: 0, id: null }, cameraTouch = null, runToggle = false;
if (isTouch) {
  document.body.classList.add('touch');
  byId('touch').style.display = 'block';
  const J = byId('joy'), K = byId('knob');
  J.addEventListener(
    'touchstart',
    e => {
      joystick.id = e.changedTouches[0].identifier;
      e.preventDefault();
    },
    { passive: false }
  );
  addEventListener(
    'touchmove',
    e => {
      for (const t of e.changedTouches) {
        if (t.identifier === joystick.id) {
          const r = J.getBoundingClientRect();
          let x = (t.clientX - r.left - 65) / 50, y = (t.clientY - r.top - 65) / 50;
          const l = Math.hypot(x, y);
          if (l > 1) {
            x /= l;
            y /= l;
          }
          joystick.x = x;
          joystick.y = y;
          K.style.left = (40 + x * 40) + 'px';
          K.style.top = (40 + y * 40) + 'px';
        } else if (cameraTouch && t.identifier === cameraTouch.id) {
          setCameraYaw(cameraYaw - ((t.clientX - cameraTouch.x) * .008 * settings.sens));
          setCameraPitch(
            Math.max(
              .05,
              Math.min(1.1, cameraPitch + (t.clientY - cameraTouch.y) * .005 * settings.sens * (settings.invY ? -1 : 1))
            )
          );
          cameraTouch.x = t.clientX;
          cameraTouch.y = t.clientY;
        }
      }
      e.preventDefault();
    },
    { passive: false }
  );
  addEventListener('touchend', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joystick.id) {
        joystick = { x: 0, y: 0, id: null };
        K.style.left = '40px';
        K.style.top = '40px';
      }
      if (cameraTouch && t.identifier === cameraTouch.id) cameraTouch = null;
    }
  });
  canvas.addEventListener(
    'touchstart',
    e => {
      const t = e.changedTouches[0];
      if (t.clientX > innerWidth * .4) cameraTouch = { id: t.identifier, x: t.clientX, y: t.clientY };
    },
    { passive: true }
  );
  byId('tE').addEventListener(
    'touchstart',
    e => {
      e.preventDefault();
      if (dialogue.open) {
        if (!dialogue.cur.ch) nextLine();
      } else {
        interact();
      }
    },
    { passive: false }
  );
  byId('tF').addEventListener(
    'touchstart',
    e => {
      e.preventDefault();
      enterOrExitCar();
    },
    { passive: false }
  );
  byId('tR').addEventListener(
    'touchstart',
    e => {
      e.preventDefault();
      runToggle = !runToggle;
      byId('tR').style.background = runToggle ? 'rgba(242,177,52,.88)' : 'rgba(255,255,255,.3)';
    },
    { passive: false }
  );
  byId('tM').addEventListener(
    'touchstart',
    e => {
      e.preventDefault();
      toggleMap();
    },
    { passive: false }
  );
  byId('tJ').addEventListener(
    'touchstart',
    e => {
      e.preventDefault();
      jump();
    },
    { passive: false }
  );
}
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
      (st && (st.who === n.id || (st.multi && st.multi.includes(n.id) && !storyState.sig[n.id]))) ||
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
    if (st && st.multi && st.multi.includes(n.id) && !storyState.sig[n.id]) {
      st.act(n.id);
      return;
    }
    chatWithNpc(n);
    return;
  }
  const s = findNearbyShop();
  if (s) {
    enterShop(s);
    return;
  }
  if (eventInteract()) return;
  if (transportInteract()) return;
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
  const E = storyState.ending;
  const L = {
    ali: [
      "Abi bana bi su alır mısın? Şaka şaka. Sana bi şey diyim: Kadir'in minibüsü hep gece çıkıyo.",
      "Elif abla bana matematik çalıştırıyo. Ben de ona mahallenin dedikodusunu anlatıyom.",
    ],
    husnu: [
      "Otur bir çay iç. Acele eden yolda kalır.",
      "Baban bu masada tavla oynardı. Hiç yenemedi beni, ama hiç kızmadı.",
    ],
    cengo: [
      storyFlags.cengo >= 2 ? "Kardeşim benim! Ne lazımsa söyle." : "Ne var ne yok kanka?",
      "Deniz seni soruyodu. Ben bi şey demedim, merak etme.",
    ],
    sukru: ["Duydun mu, Yaşar'ın kızı nişanlanmış... yok ben laf taşımam.", "Veresiye defteri kalın, kalbim ince."],
    yasar: [
      "Gel otur, saçın uzamış! Ha bu arada, Ferhat İnşaat'ın müdürü de buraya tıraşa geliyo. Ağzı çok laf yapar.",
    ],
    kemal: ["İş bitmez burada. Tamir işi lazımsa içeri gir, çırak verir.", "Baban vidayı sıkarken türkü söylerdi."],
    deniz: [
      storyFlags.deniz >= 2
        ? "Gelsene, sana bir kahve borcum var."
        : "Selam Barış. Afişleri asıyorum, yardım edersen sevinirim.",
      "Bu mahallenin hafızası insanlarda, binalarda değil. Ama binalar da gitmesin.",
    ],
    tuna: [storyFlags.rusvet ? "Kanka! Para işine yaradı mı?" : "Barış. Hâlâ inat ediyor musun?"],
    kadir: [storyFlags.odedi ? "Hesap kapandı delikanlı. Yolun açık olsun." : "Saat işliyor, Barış Demir."],
    ferhat: ["Genç adam, gelecek beton ve camdan yapılır. Nostalji karın doyurmaz."],
    gulsum: ["Evladım, annene selam söyle. Nermin'in dolmaları gibisi yoktur."],
  }[n.id] ||
    ["Merhaba."];
  let t = randomPick(L);
  if (E === 'zafer' && ['husnu', 'cengo', 'deniz', 'sukru', 'yasar', 'kemal', 'gulsum', 'ali'].includes(n.id)) {
    t = randomPick([
      "Mahallenin kahramanı geliyor!",
      "Sen olmasan bu mahalle şimdi beton yığınıydı.",
      "Demir Oto açılmış, hayırlı olsun!",
    ]);
  }
  if (E === 'yalniz' && ['husnu', 'cengo', 'deniz', 'sukru'].includes(n.id)) {
    t = randomPick(["...", "Senin gibilerle konuşacak bir şeyim yok.", "Git, paranla mutlu ol."]);
  }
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
  player.m.visible = false;
  onEnterCar(c);
  byId('speed').style.display = 'block';
  toast(c.name, 'F ile in');
  const st = currentStep();
  if (st && st.car === 'cust' && c === places.custCar) st.act();
}

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setIsDragging(value) { return (isDragging = value); }
export function setGameStarted(value) { return (gameStarted = value); }
