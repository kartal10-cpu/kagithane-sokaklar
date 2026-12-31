// Telefon ve tablet kontrolleri: yürüme kolu, parmakla kamera, ekrandaki düğmeler ve dokunmatiğe göre yazılar.
// Yerleşimi src/mobile.css'te. "pointer" olayları kullanılır: her parmağın kendi numarası (pointerId) vardır,
// bir parmak yürürken öbürü kamerayı çevirebilir.
import { byId } from '../core/utils.js';
import { canvas, isTouch } from '../core/renderer.js';
import { cameraLook, cameraPitch, cameraYaw, LOOK_UP, player, setCameraPitch, setCameraYaw } from '../core/state.js';
import {
  enterOrExitCar,
  gameStarted,
  interact,
  isMapOpen,
  joystick,
  pedals,
  runToggle,
  setRunToggle,
  toggleMap,
} from '../core/input.js';
import { honkHorn } from '../systems/ambientSound.js';
import { nextRadioStation } from '../systems/radio.js';
import { settings } from '../systems/settings.js';
import { jump } from '../player/poses.js';
import { pitch } from '../world/events/pitch.js';
import { cutscene, endCutscene } from '../story/cutscenes.js';
import { isUiOpen } from '../core/pointerLock.js';
import { mapView } from './mapDrawing.js';
import { isPaused } from './pause.js';
import { phoneState, togglePhone } from './phone.js';
import { dialogue, nextLine } from './dialogue.js';

const JOY_REACH = 48; // topuzun ortadan en çok uzaklaşacağı mesafe (piksel)
const LEFT_SIDE = .42; // ekranın bu kadarı yürüme, gerisi kamera

let joyBase = { x: 0, y: 0 };
let cameraFinger = null;

function moveKnob(x, y) {
  byId('knob').style.transform = `translate(${x * JOY_REACH}px,${y * JOY_REACH}px)`;
}

function startJoystick(e) {
  joystick.id = e.pointerId;
  // Kol, parmağın bastığı yere gelir: başparmak tam yerini aramasın. Ekranın dışına taşmaz.
  const joy = byId('joy'), half = joy.offsetWidth / 2;
  joyBase = {
    x: Math.max(half + 6, e.clientX),
    y: Math.min(innerHeight - half - 6, Math.max(half + 6, e.clientY)),
  };
  joy.style.left = joyBase.x - half + 'px';
  joy.style.top = joyBase.y - half + 'px';
  joy.style.bottom = 'auto';
  joy.classList.add('held');
  moveJoystick(e);
}

function moveJoystick(e) {
  let x = (e.clientX - joyBase.x) / JOY_REACH, y = (e.clientY - joyBase.y) / JOY_REACH;
  const l = Math.hypot(x, y);
  if (l > 1) {
    x /= l;
    y /= l;
  }
  joystick.x = x;
  joystick.y = y;
  moveKnob(x, y);
}

function releaseJoystick() {
  joystick.id = null;
  joystick.x = joystick.y = 0;
  const joy = byId('joy');
  joy.style.left = joy.style.top = joy.style.bottom = '';
  joy.classList.remove('held');
  moveKnob(0, 0);
}

function moveCamera(e) {
  const dx = e.clientX - cameraFinger.x, dy = e.clientY - cameraFinger.y;
  cameraFinger.x = e.clientX;
  cameraFinger.y = e.clientY;
  cameraLook.at = performance.now();
  setCameraYaw(cameraYaw - dx * .007 * settings.sens);
  const pitch = cameraPitch + dy * .005 * settings.sens * (settings.invY ? -1 : 1);
  setCameraPitch(Math.max(LOOK_UP, Math.min(1.1, pitch)));
}

function release(e) {
  const name = pedalFingers[e.pointerId];
  if (name) {
    delete pedalFingers[e.pointerId];
    pedals[name] = Object.values(pedalFingers).includes(name);
  }
  if (e.pointerId === joystick.id) releaseJoystick();
  if (cameraFinger && e.pointerId === cameraFinger.id) cameraFinger = null;
}

// Parmak kalkınca tarayıcı bir de "tıklama" üretir; o arada açılan konuşma kutusuna denk gelip satır atlatmasın.
function stopGhostClick(e) {
  e.addEventListener('touchstart', t => t.preventDefault(), { passive: false });
}

function onPress(id, action) {
  stopGhostClick(byId(id));
  byId(id).addEventListener('pointerdown', e => {
    e.preventDefault();
    action();
  });
}

// Basılı tutulan düğme (GAZ, FREN, KALDIR): parmak nereye kayarsa kaysın, kalkana kadar basılı sayılır.
const pedalFingers = {};
function onHold(id, name) {
  stopGhostClick(byId(id));
  byId(id).addEventListener('pointerdown', e => {
    e.preventDefault();
    pedalFingers[e.pointerId] = name;
    pedals[name] = true;
  });
}

function releasePedals() {
  for (const id in pedalFingers) delete pedalFingers[id];
  pedals.gas = pedals.brake = pedals.wheelie = false;
}

function setLabel(id, text) {
  const e = byId(id);
  if (e.textContent !== text) e.textContent = text;
}

// Büyük harita ekrana sığmaz; açılınca oyuncunun olduğu yer ortaya gelir.
function openMap() {
  if (isUiOpen()) return;
  toggleMap();
  if (!isMapOpen) return;
  const box = byId('big'), map = byId('bigc'), view = mapView();
  box.scrollLeft = (player.x - view.x0) / view.size * map.offsetWidth - box.clientWidth / 2;
  box.scrollTop = (player.z - view.z0) / view.size * map.offsetHeight - box.clientHeight / 2;
}

// Düğmeler duruma göre değişir: araçta KOŞ → KORNA, ZIPLA → RADYO; yapılacak iş yoksa E ve ARAÇ solar.
function updateButtons() {
  if (!gameStarted) return;
  const driving = !!player.car, busy = isUiOpen();
  const prompt = byId('prompt').style.display === 'none' ? '' : byId('prompt').innerHTML;
  document.body.classList.toggle('uiopen', busy);
  document.body.classList.toggle('driving', driving);
  document.body.classList.toggle('onmoto', driving && !!player.car.spec.moto);
  byId('tE').classList.toggle('dim', !prompt.includes('<kbd>E') && !pitch.join);
  byId('tF').classList.toggle('dim', !driving && !prompt.includes('<kbd>ARAÇ'));
  setLabel('tF', driving ? 'İN' : 'ARAÇ');
  setLabel('tR', driving ? 'KORNA' : 'KOŞ');
  setLabel('tJ', driving ? 'RADYO' : 'ZIPLA');
  byId('tR').classList.toggle('active', runToggle && !driving);
  if (busy || cutscene.on) {
    if (joystick.id !== null) releaseJoystick();
    cameraFinger = null;
  }
  if (busy || cutscene.on || !driving) releasePedals();
}

function adaptTexts() {
  byId('dNext').textContent = 'Devam etmek için dokun';
  byId('cineSkip').textContent = 'Geçmek için dokun';
  byId('bigHint').textContent = 'Dokun: işaret koy / kaldır · kaydırarak gez';
  byId('callB').textContent = 'Aç';
  document.querySelector('#start .keys').innerHTML =
    'Solda <kbd>kol</kbd> yürü / sür · Sağda <kbd>parmağını kaydır</kbd> etrafa bak · <kbd>E</kbd> konuş / gir · ' +
    '<kbd>ARAÇ</kbd> bin / in · <kbd>küçük harita</kbd> haritayı aç<br>Telefonu yan tutarsan ekran daha geniş olur.';
}

// Oyun başlarken tam ekrana geçer ve ekranı yan çevirir. iPhone buna izin vermez, oyun orada olduğu gibi sürer.
export async function enterMobileFullscreen() {
  if (!isTouch || !document.documentElement.requestFullscreen) return;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
  } catch (e) {
    console.info('[Kağıthane] Tam ekran açılamadı, oyun normal ekranda sürüyor:', e.message);
  }
}

if (isTouch) {
  document.body.classList.add('touch');
  adaptTexts();
  stopGhostClick(canvas);
  stopGhostClick(byId('joy'));
  byId('joy').addEventListener('pointerdown', e => {
    e.preventDefault();
    if (joystick.id === null) startJoystick(e);
  });
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault(); // tarayıcının dokunuştan ürettiği sahte fare olaylarını durdurur
    if (!gameStarted) return;
    if (dialogue.open) {
      if (dialogue.cur && !dialogue.cur.ch) nextLine();
      return;
    }
    if (isUiOpen()) return;
    if (e.clientX < innerWidth * LEFT_SIDE && joystick.id === null) startJoystick(e);
    else if (!cameraFinger) cameraFinger = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  addEventListener('pointermove', e => {
    if (e.pointerId === joystick.id) moveJoystick(e);
    else if (cameraFinger && e.pointerId === cameraFinger.id) moveCamera(e);
  });
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release); // arama gelince ya da bildirim çekilince kol takılı kalmasın

  onPress('tE', () => {
    if (!isPaused) interact();
  });
  onPress('tF', enterOrExitCar);
  onPress('tR', () => player.car ? honkHorn() : setRunToggle(!runToggle));
  onPress('tJ', () => player.car ? nextRadioStation() : jump());
  onHold('tG', 'gas');
  onHold('tB', 'brake');
  onHold('tW', 'wheelie');
  onPress('mini', openMap);
  // telefonun dışına dokunmak telefonu kapatır (yatayda "Telefon" düğmesi telefonun altında kalıyor)
  document.addEventListener('pointerdown', e => {
    if (phoneState.open && !e.target.closest('#phone, #hudBtns, #dlg')) togglePhone(false);
  }, true);
  byId('mapClose').addEventListener('click', () => {
    if (isMapOpen) toggleMap();
  });
  byId('cine').addEventListener('click', endCutscene);
  // yazının kendisine dokunmak da düğmeye basmakla aynı işi yapar
  onPress('prompt', () => {
    const html = byId('prompt').innerHTML;
    if (html.includes('<kbd>ARAÇ')) enterOrExitCar();
    else if (html.includes('<kbd>E')) interact();
  });
  setInterval(updateButtons, 120);
}
