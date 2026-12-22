// Araba radyosu: kodla üretilen müzik istasyonları.
import { reportError } from '../core/errors.js';
import { byId } from '../core/utils.js';
import { isTouch } from '../core/renderer.js';
import { player } from '../core/state.js';
import { toast } from '../ui/dialogue.js';
import { settings } from './settings.js';
import { isPaused } from '../ui/pause.js';
import {
  audioCtx,
  drums,
  musicBus,
  soundEffects,
  ambientSounds,
  playBass,
  playEPiano,
  midiToFreq,
  playPad,
  playPluck,
  playTone,
} from './audio.js';

// Oyuncu bisiklette mi? (bisiklette radyo çalmaz)
export const onBicycle = () => ! !(player.car && player.car.spec && player.car.spec.bike);

// ---- radyo istasyonları (üretken müzik) ----
export const hicazScale = [62, 63, 66, 67, 69, 70, 72, 74, 75, 78, 79, 81];
export const radioStations = [
  { id: 'dere', n: 'Dere FM', s: 'Türk halk · arabesk', bpm: 96 },
  { id: 'lofi', n: 'Lo-fi Sokak', s: 'Sakin ritimler', bpm: 76 },
  { id: 'sanayi', n: 'Sanayi Beat', s: 'Sokak ritmi', bpm: 88 },
  { id: 'off', n: 'Radyo kapalı', s: '', bpm: 90 },
];
export const musicState = { st: 0, next: 0, step: 0, mel: 4, mel2: 0, on: false, want: 0, cur: 0 };

export function musicStep(stp, t) {
  const st = radioStations[musicState.st];
  const s16 = stp % 16, bar = Math.floor(stp / 16);
  const D = musicBus;
  const sd = 60 / st.bpm / 4;
  if (st.id === 'dere') {
    const ch = [[50, 54, 57], [48, 51, 55], [43, 46, 50], [50, 54, 57]][Math.floor(bar / 2) % 4];
    if (s16 === 0 || s16 === 8) drums.dum(t, 1, D);
    if (s16 === 3 || s16 === 6 || s16 === 12) drums.tek(t, .9, D);
    if ((s16 === 10 || s16 === 14 || s16 === 15) && Math.random() < .6) drums.ka(t, .8, D);
    if (s16 === 0 && bar % 2 === 0) {
      playPad(t, ch.map(midiToFreq), sd * 32, .022, D);
      playBass(t, midiToFreq(ch[0] - 12), sd * 14, .25, D);
    }
    if (s16 % 2 === 0 && Math.random() < (s16 % 4 === 0 ? .85 : .6)) {
      let m = musicState.mel + (Math.random() < .5 ? -1 : 1) * (Math.random() < .8 ? 1 : 2);
      if (bar % 4 === 3 && s16 >= 12) m = Math.max(0, m - 1);
      m = Math.max(0, Math.min(hicazScale.length - 1, m));
      musicState.mel = m;
      if (bar % 4 === 3 && s16 === 14) musicState.mel = 0;
      if (Math.random() < .18) {
        playPluck(t - sd * .5, midiToFreq(hicazScale[Math.min(hicazScale.length - 1, m + 1)]), .15, .06, D);
      }
      playPluck(t, midiToFreq(hicazScale[musicState.mel]), sd * 3.5, .13, D);
    }
  } else if (st.id === 'lofi') {
    const sw = (s16 % 2 === 1) ? sd * .33 : 0;
    t += sw;
    const chords = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]];
    const ch = chords[bar % 4];
    if (s16 === 0 || s16 === 10) drums.kick(t, .8, D);
    if (s16 === 4 || s16 === 12) drums.snare(t, .55, D);
    if (s16 % 2 === 0) drums.hat(t, s16 % 4 === 0 ? .7 : .45, D);
    if (Math.random() < .35) drums.crackle(t + Math.random() * sd, D);
    if (s16 === 0) {
      ch.forEach((m, i) => playEPiano(t + i * .012, midiToFreq(m), sd * 14, .05, D));
      playBass(t, midiToFreq(ch[0] - 24), sd * 8, .22, D);
    }
    if (s16 === 10) playBass(t, midiToFreq(ch[0] - 24 + 7), sd * 5, .18, D);
    if (s16 % 2 === 0 && Math.random() < .22) {
      const pen = [72, 74, 76, 79, 81, 84];
      playEPiano(t, midiToFreq(pen[Math.floor(Math.random() * pen.length)]), sd * 4, .04, D);
    }
  } else if (st.id === 'sanayi') {
    const roots = [45, 41, 48, 43];
    const r = roots[bar % 4];
    if (s16 === 0 || s16 === 7 || s16 === 10) drums.kick(t, 1, D);
    if (s16 === 4 || s16 === 12) drums.snare(t, .8, D);
    drums.hat(t, [.8, .35, .55, .35][s16 % 4], D, s16 === 14);
    if ([0, 3, 6, 10].includes(s16)) playBass(t, midiToFreq(r - 12), sd * 2.5, .3, D);
    if (s16 === 0 || s16 === 6) {
      const mn = [r + 12, r + 15, r + 19];
      mn.forEach(m => playEPiano(t, midiToFreq(m), sd * 3, .045, D));
    }
    if (bar % 4 === 2 && s16 % 2 === 0 && Math.random() < .6) {
      const pen = [69, 72, 74, 76, 79];
      playTone('square', midiToFreq(pen[Math.floor(Math.random() * 5)]), t, .005, .025, sd * 1.6, D);
    }
  }
}

export function desiredMusic() {
  if (!audioCtx) return 0;
  if (isPaused) return 0;
  if (player.inside && player.inside !== 'home') {
    const it = player.inside.int;
    if (it === 'kafe') {
      return { st: 1, v: .45 };
    }
    if (it === 'kahve') return { st: 0, v: .4 };
    return 0;
  }
  if (onBicycle()) return 0; // bisiklette radyo yok
  if (player.car && radioStations[musicState.st].id !== 'off') return { st: musicState.st, v: 1 };
  if (settings.walkMus && radioStations[musicState.st].id !== 'off') return { st: musicState.st, v: .6 };
  return 0;
}

export let radioStation = 0;

export function musicTick() {
  if (!audioCtx) return;
  const w = desiredMusic();
  const t = audioCtx.currentTime;
  const target = w ? w.v * settings.mus : 0;
  musicBus.gain.setTargetAtTime(target, t, .25);
  if (w) {
    if (musicState.st !== w.st) {
      musicState.st = w.st;
    }
    if (!musicState.on) {
      musicState.on = true;
      musicState.next = t + .05;
      musicState.step = 0;
    }
    const sd = 60 / radioStations[musicState.st].bpm / 4;
    let n = 0;
    while (musicState.next < t + .18 && n < 12) {
      musicStep(musicState.step, musicState.next);
      musicState.next += sd;
      musicState.step++;
      n++;
    }
  } else if (musicState.on && musicBus.gain.value < .002) {
    musicState.on = false;
  }
  ambientSounds.musF.frequency.setTargetAtTime(player.car ? 5200 : (player.inside ? 3500 : 9000), t, .2);
}

export function nextRadioStation() {
  if (onBicycle()) {
    toast('Radyo', 'Bisiklette radyo yok');
    return;
  }
  if (!player.car && !settings.walkMus) {
    toast('Radyo', 'Araçtayken R ile kanal değiştir');
    return;
  }
  radioStation = (radioStation + 1) % radioStations.length;
  musicState.st = radioStation;
  const s = radioStations[radioStation];
  showRadioName();
  soundEffects.click();
}

export function showRadioName() {
  const e = byId('radio');
  const s = radioStations[radioStation];
  e.textContent = '';
  const b = document.createElement('b');
  b.textContent = '♫ ' + s.n;
  e.append(b);
  if (s.s) {
    const sp = document.createElement('span');
    sp.textContent = ' · ' + s.s;
    e.append(sp);
  }
  const k = document.createElement('small');
  k.textContent = isTouch ? 'Telefon › Radyo' : 'R: kanal değiştir';
  e.append(k);
  e.classList.add('on');
  clearTimeout(showRadioName.h);
  showRadioName.h = setTimeout(() => e.classList.remove('on'), 3500);
}

setInterval(
  () => {
    try {
      musicTick();
    } catch (e) {
      reportError('Müzik', e);
    }
  },
  40
);

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setRadioStation(value) { return (radioStation = value); }
