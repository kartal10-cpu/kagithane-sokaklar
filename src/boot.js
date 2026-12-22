// Oyunun açılışı: bütün parçaları yükler, şehri kurar ve "Yeni oyun / Devam et" düğmelerini bağlar. (main.js bunu, tarayıcı uygun mu diye baktıktan sonra yükler.)
import { reportError, showFatalError } from './core/errors.js';
import { loadCarModels } from './world/vehicleAssets.js';
import { loadRealVehicles } from './world/realVehicles.js';
import { loadHouseModels } from './world/houseAssets.js';
import { loadPeopleModels } from './world/peopleAssets.js';
import { warmUpShaders } from './core/shaderWarmup.js';

import {
  showSaveFileButtons,
  clearTreesAtBusStops,
  upgradeBusModels,
  playerLook,
  byId,
  audioCtx,
  aiCars,
  animals,
  bank,
  bayram,
  bilardoGame,
  buildings,
  buses,
  vehicleCatalog,
  chapters,
  chase,
  cutscene,
  roadEdges,
  eventDefs,
  pigeonFlocks,
  furnitureCatalog,
  pitch,
  careerState,
  langirtGame,
  metroStations,
  miniGame,
  market,
  isPointerLocked,
  musicState,
  needs,
  npcs,
  okeyGame,
  ownedVehicles,
  player,
  parkedCars,
  pedestrians,
  phoneState,
  places,
  propertyListings,
  speedCameras,
  relationships,
  roads,
  currentRoom,
  route,
  storyState,
  settings,
  soundEffects,
  shops,
  signals,
  skills,
  sideQuest,
  sideQuestDefs,
  busStops,
  tavlaGame,
  waitingAtStop,
  wedding,
  waypoint,
  weather,
  addMoney,
  addOwned,
  advanceStory,
  targetAnimalCounts,
  animalInteract,
  applySettings,
  applyTime,
  barberMenu,
  buildCity,
  buildMiniMap,
  buyVehicle,
  callContact,
  cameraYaw,
  camera,
  carInteract,
  chapterCard,
  choose,
  closeMiniGame,
  clothMenu,
  currentStep,
  findCurbSpot,
  dayIndex,
  defineStory,
  dialogue,
  dayOfWeek,
  driveCar,
  eatItem,
  endCutscene,
  enterShop,
  isEventActive,
  eventInteract,
  exitShop,
  gameLoop,
  furnitureMenu,
  dealerMenu,
  hourOfDay,
  pitchInteract,
  interact,
  interactInside,
  isOpen,
  jump,
  courierTick,
  loadGame,
  makeParkedCar,
  money,
  findNearbyStall,
  nextLine,
  isOkeyWinningHand,
  openApp,
  openMiniGame,
  pedTalk,
  createPerson,
  togglePhone,
  playChapterCutscene,
  playCutscene,
  setupExtraShopInteriors,
  pushOutOfObstacles,
  nextRadioStation,
  rebuildPlayer,
  addRelationship,
  relationshipOf,
  relationshipTalk,
  sendMsg,
  setCameraPitch,
  setCameraYaw,
  setClockMinutes,
  setPause,
  setGameStarted,
  setWaypoint,
  setWeather,
  sitToggle,
  skillLevel,
  addSkillXp,
  snack,
  spawnAiCar,
  spawnAnimals,
  spawnNpcs,
  startSideQuest,
  startChase,
  startGame,
  stepTarget,
  talkKeeper,
  taxiTick,
  enterOrExitCar,
  toggleLights,
  toggleMap,
  transportInteract,
  tryLockPointer,
  tavlaMoveSequences,
  isUiOpen,
  updateObjective,
  reportViolation,
  wave,
  weeklyTick,
  parkHalfOnCurb,
  loadSurfaceTextures,
} from './game.js';

// ---------------- boot ----------------
export let saved = null;
try {
  saved = JSON.parse(localStorage.getItem('ks_save') || 'null');
} catch (e) {
  reportError('Kayıt okunamadı (bozuk olabilir)', e);
}
export const H = window.claude && window.claude.hot;
if (H && H.data && H.data.ch !== undefined) saved = H.data;
// Önce araç ve ev modellerini yükle (başarısız olsa da devam eder), sonra şehri kur. Şehir kurulana kadar "Yeni oyun" kapalı.
byId('bNew').disabled = true;
loadSurfaceTextures();
Promise.all([loadCarModels(), loadRealVehicles(), loadHouseModels(), loadPeopleModels()]).then(() => setTimeout(
  () => {
    try {
      upgradeBusModels();
      buildCity();
      clearTreesAtBusStops();
      setupExtraShopInteriors();
      defineStory();
      spawnNpcs();
      buildMiniMap();
      player.m = createPerson(playerLook());
      player.x = places.busStopDere.x - 4;
      player.z = places.busStopDere.z;
      [player.x, player.z] = pushOutOfObstacles(player.x, player.z, .4);
      player.h = Math.PI / 2;
      setCameraYaw(Math.PI / 2);
      applyTime();
      applySettings(true);
      warmUpShaders();
      byId('ld').textContent = 'Hazır · ' +
        buildings.length +
        ' bina · ' +
        shops.length +
        ' işletme · ' +
        roads.length +
        ' sokak';
      if (saved && saved.ch !== undefined) {
        byId('bCont').style.display = '';
      }
      byId('bNew').disabled = false;
      showSaveFileButtons(! !(saved && saved.ch !== undefined));
      gameLoop();
    } catch (error) {
      showFatalError(
        'Şehir kurulurken bir hata oldu.',
        'Sayfayı yenilemeyi dene (F5). Sorun sürerse farklı bir tarayıcıda aç.',
        error
      );
    }
  },
  30
));

export // Yeni oyunda Barış'ın bisikleti: başladığı yerin yanındaki kaldırıma park edilir
function giveStarterBike() {
  const sp = findCurbSpot(player.x, player.z, true);
  if (!sp) {
    reportError('Bisiklet için park yeri bulunamadı', new Error('findCurbSpot null'));
    return;
  }
  if (sp.v) {
    sp.z += 3.5;
  } else {
    sp.x += 3.5;
  }
  /* oyuncunun tam üstünde durmasın, yolun boyunca biraz ileride olsun */ const c = addOwned({
    type: 'bisiklet',
    name: 'Bisiklet',
    col: '#2a6db0',
    fuel: 1,
    x: sp.x,
    z: sp.z,
    h: sp.h,
    price: 300,
  });
  parkHalfOnCurb(c, sp);
}

function begin(cont) {
  byId('start').style.display = 'none';
  document.body.classList.add('on');
  setGameStarted(true);
  setTimeout(tryLockPointer, 0);
  if (cont && saved) {
    loadGame(saved);
  } else {
    try {
      localStorage.removeItem('ks_save');
    } catch (e) {
      reportError('Eski kayıt silinemedi', e);
    }
    chapterCard(0);
    giveStarterBike();
  }
  [player.x, player.z] = pushOutOfObstacles(player.x, player.z, .45);
  updateObjective();
  addMoney(0);
  applyTime();
  camera.position.set(player.x - Math.sin(cameraYaw) * 6, 4, player.z - Math.cos(cameraYaw) * 6);
}

byId('bNew').addEventListener('click', () => begin(false));
byId('bCont').addEventListener('click', () => begin(true));
window.__g = {
  setPitch: v => { setCameraPitch(v); },
  setYaw: v => { setCameraYaw(v); },
  MLOCK: () => isPointerLocked(),
  uiOpen: () => isUiOpen(),
  MG: miniGame,
  startGame,
  openMG: openMiniGame,
  closeMG: closeMiniGame,
  TV: tavlaGame,
  OK: okeyGame,
  BL: bilardoGame,
  LG: langirtGame,
  REL: relationships,
  relOf: relationshipOf,
  relAdd: addRelationship,
  relTalk: relationshipTalk,
  SQ: sideQuest,
  SQDEF: sideQuestDefs,
  sqStart: startSideQuest,
  CUT: cutscene,
  playCut: playCutscene,
  playChapterCut: playChapterCutscene,
  endCut: endCutscene,
  hsInteract: pitchInteract,
  okWin: isOkeyWinningHand,
  tvSeqs: tavlaMoveSequences,
  NEED: needs,
  SK: skills,
  BANK: bank,
  JB: careerState,
  PROPS: propertyListings,
  FURN: furnitureCatalog,
  skLvl: skillLevel,
  skXP: addSkillXp,
  jump,
  sitToggle,
  wave,
  snack,
  eat: eatItem,
  rebuildPlayer,
  taxiTick,
  kuryeTick: courierTick,
  weeklyTick,
  clothMenu,
  barberMenu,
  furnMenu: furnitureMenu,
  spawnAnimals,
  animTarget: targetAnimalCounts,
  MK: market,
  WED: wedding,
  HS: pitch,
  BAY: bayram,
  ANIM: animals,
  FLOCKS: pigeonFlocks,
  EVDEF: eventDefs,
  isOpen,
  evActive: isEventActive,
  dayI: dayIndex,
  dowI: dayOfWeek,
  hourF: hourOfDay,
  nearStall: findNearbyStall,
  eventInteract,
  animalInteract,
  pedTalk,
  OWN: ownedVehicles,
  CATALOG: vehicleCatalog,
  buyVeh: buyVehicle,
  addOwned,
  curbSpot: findCurbSpot,
  galeriMenu: dealerMenu,
  spawnAI: spawnAiCar,
  EDGES: roadEdges,
  get WAIT() { return waitingAtStop; },
  SIG: signals,
  STOPS: busStops,
  BUSES: buses,
  METRO: metroStations,
  RADARS: speedCameras,
  get CHASE() { return chase; },
  violation: reportViolation,
  startChase,
  driveCar,
  toggleLights,
  carInteract,
  transportInteract,
  AI: aiCars,
  PEDS: pedestrians,
  makeParked: makeParkedCar,
  WX: weather,
  setWeather,
  SFX: soundEffects,
  MUS: musicState,
  radioNext: nextRadioStation,
  get AC() { return audioCtx; },
  PH: phoneState,
  SET: settings,
  setPause,
  phone: togglePhone,
  openApp,
  setWP: setWaypoint,
  get WP() { return waypoint; },
  get ROUTE() { return route; },
  sendMsg,
  callC: callContact,
  toggleMap,
  P: player,
  S: storyState,
  CH: () => chapters,
  NPCS: npcs,
  SHOPS: shops,
  PL: places,
  adv: advanceStory,
  curStep: currentStep,
  interact,
  toggleCar: enterOrExitCar,
  enterShop,
  exitShop,
  talkKeeper,
  dlg: dialogue,
  nextLine,
  choose,
  setClock: v => {
    setClockMinutes(v);
    applyTime();
  },
  get money() { return money; },
  addMoney,
  BLD: buildings,
  ROADS: roads,
  PARKED: parkedCars,
  stepTarget,
  interactInside,
  ROOM: () => currentRoom,
};
