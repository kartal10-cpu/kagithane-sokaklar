// Ortam sesleri (kuş, trafik, adım sesleri), korna ve telefondaki hava durumu ekranı.
import { byId, random } from '../core/utils.js';
import { isTouch } from '../core/renderer.js';
import { districtEdgesZ, riverX, districtAt } from '../world/layout.js';
import { places } from '../world/cityBuild.js';
import { aiCars, player, pedestrians, clockMinutes } from '../core/state.js';
import { joystick, keysDown, runToggle } from '../core/input.js';
import { settings, saveSettings } from './settings.js';
import { formatTime, isPaused } from '../ui/pause.js';
import { phoneApps, phoneState, phoneElement, phoneHeader, renderPhone, setRenderPhone } from '../ui/phone.js';
import { randomRange } from '../core/periodic.js';
import { audioCtx, ambienceFilter, soundEffects, ambientSounds } from './audio.js';
import { musicState, radioStations, radioStation, setRadioStation, showRadioName, onBicycle } from './radio.js';
import {
  weather,
  weatherTypes,
  ambientTimer,
  buildPrecipitation,
  lastPlayerCar,
  lastInsideState,
  lastStepPhase,
  prevSpeed,
  setAmbientTimer,
  setLastPlayerCar,
  setLastInsideState,
  setLastStepPhase,
  setPrevSpeed,
} from '../world/weather.js';

// ---- ortam sesleri ve efekt tetikleyicileri ----
export function ambientSoundTick(dt, nk) {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  const ins = ! !player.inside;
  ambienceFilter.frequency.setTargetAtTime(ins ? 700 : 16000, t, .15);
  const d = districtAt(player.x, player.z);
  const base = {
    carsi: .55,
    plaza: .5,
    sanayi: .6,
    site: .45,
    kuyulu: .4,
    ihlamur: .42,
    dere: .35,
    bahce: .22,
    park: .15,
  }[d] ||
    .4;
  let nearCars = 0;
  for (const a of aiCars) {
    if (Math.hypot(a.m.position.x - player.x, a.m.position.z - player.z) < 45) nearCars++;
  }
  ambientSounds.traffic.g.gain.setTargetAtTime(
    Math.min(.5, (base * .35 + nearCars * .03) * (1 - nk * .55)) * (ins ? .5 : 1),
    t,
    .4
  );
  const dw = (player.z > districtEdgesZ[2]) ? Math.abs(player.x - riverX) : 999;
  const dp = places.park ? Math.hypot(player.x - places.park.x, player.z - places.park.z) : 999;
  const dfn = places.plaza ? Math.hypot(player.x - places.plaza.x, player.z - places.plaza.z) : 999;
  ambientSounds.water.g.gain.setTargetAtTime(
    Math.max(0, 1 - dw / 45) * .045 + Math.max(0, 1 - dp / 60) * .02 + Math.max(0, 1 - dfn / 25) * .04,
    t,
    .3
  );
  const ri = Math.min(1.5, weather.rain);
  /* yağmur ve dere sesleri yarı sesle (rahatsız etmesin) */ ambientSounds.rain.g.gain.setTargetAtTime(
    ri * .065 * (ins ? .6 : 1),
    t,
    .5
  );
  ambientSounds.rain2.g.gain.setTargetAtTime(ri * .05, t, .5);
  ambientSounds.wind.g.gain.setTargetAtTime(
    (weather.storm * .14 + weather.snow * .05 + weather.cloud * .012) * (ins ? .4 : 1),
    t,
    .6
  );
  ambientSounds.wind.f.frequency.setTargetAtTime(300 + Math.sin(t * .3) * 120, t, .5);
  const kahve = ins && player.inside !== 'home' && ['kahve', 'kafe'].includes(player.inside.int);
  ambientSounds.murmur.g.gain.setTargetAtTime(kahve ? .05 : 0, t, .4);
  // rastgele ortam olayları
  setAmbientTimer(ambientTimer - (dt));
  if (ambientTimer <= 0) {
    setAmbientTimer(randomRange(.6, 1.6));
    const h = (clockMinutes / 60) % 24;
    if (!ins) {
      const green = ['bahce', 'park'].includes(d) ? 2.5 : d === 'dere' ? 1.4 : .8;
      if (nk < .5 && weather.rain < .3 && random() < .22 * green) soundEffects.bird();
      if (nk < .5 && weather.rain < .5 && random() < .035 * (d === 'dere' ? 2.5 : 1)) soundEffects.gull();
      if (nk > .5 && weather.rain < .2 && random() < .5 * (green > 1 ? 1.4 : .6)) soundEffects.cricket();
      if (nk > .6 && random() < .03) soundEffects.dog();
      if (d === 'sanayi' && h > 8 && h < 19 && random() < .25) soundEffects.clank();
      if (['carsi', 'plaza', 'kuyulu'].includes(d) && nk < .6 && random() < .06) soundEffects.farHorn();
    } else if (player.inside !== 'home' && player.inside.int === 'kahve' && random() < .5) {
      soundEffects.tavla();
    }
  }
  // ayak sesleri
  if (!player.car) {
    const ph = Math.floor(player.t / Math.PI);
    if (ph !== lastStepPhase) {
      setLastStepPhase(ph);
      const kind = ins ? 'wood' : weather.acc > .4 ? 'snow' : weather.wet > .4 ? 'wet' : 'hard';
      soundEffects.step(kind, keysDown['shift'] || runToggle);
    }
  }
  // araç: kapı, motor, kayma, çarpma
  if (player.car !== lastPlayerCar) {
    soundEffects.carDoor();
    if (player.car && !onBicycle()) {
      showRadioName();
    }
    setLastPlayerCar(player.car);
  }
  const E = ambientSounds.eng;
  if (player.car && !(player.car.spec && player.car.spec.bike)) {
    const v = Math.abs(player.car.v);
    const gear = Math.min(4, Math.floor(v / 6.5));
    const rpm = (v - gear * 6.5) / 6.5;
    const thr = (
      keysDown['w'] ||
        keysDown['arrowup'] ||
        keysDown['s'] ||
        keysDown['arrowdown'] ||
        (isTouch && Math.abs(joystick.y) > .2)
    )
      ? 1
      : 0;
    const f = 38 + rpm * 48 + gear * 9 + thr * 6;
    E.e1.frequency.setTargetAtTime(f, t, .06);
    E.e2.frequency.setTargetAtTime(f * .5, t, .06);
    E.ef.frequency.setTargetAtTime(300 + rpm * 600 + thr * 500, t, .08);
    E.eg.gain.setTargetAtTime((.045 + thr * .04) * (isPaused ? 0 : 1), t, .08);
    const turn = (
      keysDown['a'] ||
        keysDown['d'] ||
        keysDown['arrowleft'] ||
        keysDown['arrowright'] ||
        (isTouch && Math.abs(joystick.x) > .6)
    );
    ambientSounds.skid.gain.setTargetAtTime(turn && v > 13 ? Math.min(.08, (v - 13) * .01) : 0, t, .05);
    if (prevSpeed > 5 && v < prevSpeed * .45) soundEffects.crash(Math.min(1, prevSpeed / 18));
    setPrevSpeed(v);
  } else {
    E.eg.gain.setTargetAtTime(0, t, .1);
    ambientSounds.skid.gain.setTargetAtTime(0, t, .05);
    setPrevSpeed(0);
  }
  if (player.inside !== lastInsideState) {
    soundEffects.door(
      ! !(player.inside && player.inside !== 'home') || ! !(lastInsideState && lastInsideState !== 'home')
    );
    setLastInsideState(player.inside);
  }
}

export function honkHorn() {
  if (player.car) {
    soundEffects.horn();
    for (const a of pedestrians) {
      if (Math.hypot(a.m.position.x - player.x, a.m.position.z - player.z) < 14) a.pause = .8;
    }
  }
}

// telefon: hava ve radyo uygulamaları
phoneApps.splice(4, 0, ['wx', 'Hava', '#3a8fd0', '☁'], ['radio', 'Radyo', '#c0392b', '♫']);
export const renderPhoneBeforeWeather = renderPhone;
setRenderPhone(function () {
  if (phoneState.view === 'wx') {
    const B = byId('pBody');
    B.innerHTML = '';
    byId('pTime').textContent = formatTime(clockMinutes);
    B.append(phoneHeader('Hava Durumu'));
    const T = weatherTypes[weather.cur], N = weatherTypes[weather.next];
    const cd = phoneElement('div', 'pcard hi');
    cd.append(
      phoneElement('small', '', 'ŞU AN · KAĞITHANE'),
      phoneElement('div', 'pbig', T.i + ' ' + byId('wx').textContent.split('·')[1]),
      phoneElement('div', '', T.n)
    );
    B.append(cd);
    const n = phoneElement('div', 'pcard');
    n.append(
      phoneElement('small', '', 'SIRADAKİ'),
      phoneElement(
        'div',
        '',
        N.i + ' ' + N.n + ' · yaklaşık ' + Math.max(1, Math.round(weather.tLeft / 60)) + ' saat sonra'
      )
    );
    B.append(n);
    const tip = {
      acik: 'Bisiklet havası. Gülbahçe parkı kalabalık olur.',
      bulutlu: 'Şemsiyeni yanına al, belli olmaz.',
      yagmur: 'Yollar kaygan, yavaş sür. Esnaf erken kapatabilir.',
      firtina: 'Dışarı çıkma diyeceğim ama sen yine çıkarsın.',
      sis: 'Görüş düşük, farlarını yak, yavaş git.',
      kar: 'Kar yağıyor! Çocuklar sokakta, yollar buz.',
    }[weather.cur];
    B.append(phoneElement('div', 'pcard', tip));
    if (!settings.wxOn) B.append(phoneElement('div', 'pempty', 'Hava değişimi ayarlardan kapalı.'));
    return;
  }
  if (phoneState.view === 'radio') {
    const B = byId('pBody');
    B.innerHTML = '';
    byId('pTime').textContent = formatTime(clockMinutes);
    B.append(phoneHeader('Radyo'));
    radioStations.forEach((s, i) => {
      const r = phoneElement('button', 'pthr');
      const av = phoneElement('i', 'pav', s.id === 'off' ? '×' : '♫');
      av.style.background = i === radioStation ? '#f2b134' : '#3a3a42';
      const tx = phoneElement('div', '');
      tx.append(phoneElement('b', '', s.n), phoneElement('span', '', s.s || 'Sessizlik'));
      r.append(av, tx);
      r.onclick = () => {
        setRadioStation(i);
        musicState.st = i;
        showRadioName();
        renderPhone();
      };
      B.append(r);
    });
    const k = phoneElement('div', 'pcard');
    const b = phoneElement(
      'button',
      'pbtn' + (settings.walkMus ? '' : ' alt'),
      settings.walkMus ? 'Kulaklık: açık' : 'Kulaklık: kapalı'
    );
    b.onclick = () => {
      settings.walkMus = !settings.walkMus;
      saveSettings();
      renderPhone();
    };
    k.append(phoneElement('div', '', 'Yürürken de dinlemek için kulaklığı tak. Arabada radyo kendiliğinden çalar.'), b);
    B.append(k);
    return;
  }
  renderPhoneBeforeWeather();
});

buildPrecipitation();
