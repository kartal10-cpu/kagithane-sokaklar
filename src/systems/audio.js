// Ses motoru: ses kanalları, sentezleyiciler ve ses efektleri (kodla üretilen sesler).
import { reportError } from '../core/errors.js';
import { settings } from './settings.js';

// ================= AŞAMA B: ses, müzik/radyo, ortam sesleri, hava durumu =================
Object.keys({ vol: .8, mus: .55, sfx: .8, amb: .7, walkMus: false, wxOn: true }).forEach(k => {
  if (settings[k] === undefined) settings[k] = { vol: .8, mus: .55, sfx: .8, amb: .7, walkMus: false, wxOn: true }[k];
});
export let audioCtx = null, masterGain, musicBus, sfxBus, ambienceBus, ambienceFilter, whiteNoise, brownNoise;
export const ambientSounds = {};
export const midiToFreq = m => 440 * Math.pow(2, (m - 69) / 12);

export function applyVolume() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  masterGain.gain.setTargetAtTime(settings.vol, t, .05);
  sfxBus.gain.setTargetAtTime(settings.sfx, t, .05);
  ambienceBus.gain.setTargetAtTime(settings.amb, t, .05);
}

export function initAudio() {
  if (audioCtx) {
    // iPhone sesi kapalı başlatır, arama gelince de durdurur: her dokunuşta yeniden açmayı dene
    if (audioCtx.state !== 'running') audioCtx.resume().catch(e => reportError('Ses başlatılamadı', e));
    return;
  }
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) {
    reportError('Ses sistemi açılamadı', e);
    return;
  }
  masterGain = audioCtx.createGain();
  const comp = audioCtx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 3;
  masterGain.connect(comp).connect(audioCtx.destination);
  musicBus = audioCtx.createGain();
  musicBus.gain.value = 0;
  const mf = audioCtx.createBiquadFilter();
  mf.type = 'lowpass';
  mf.frequency.value = 12000;
  ambientSounds.musF = mf;
  musicBus.connect(mf).connect(masterGain);
  sfxBus = audioCtx.createGain();
  sfxBus.connect(masterGain);
  ambienceBus = audioCtx.createGain();
  ambienceFilter = audioCtx.createBiquadFilter();
  ambienceFilter.type = 'lowpass';
  ambienceFilter.frequency.value = 16000;
  ambienceBus.connect(ambienceFilter).connect(masterGain);
  const mk = (len, brown) => {
    const b = audioCtx.createBuffer(1, audioCtx.sampleRate * len, audioCtx.sampleRate);
    const d = b.getChannelData(0);
    let l = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) {
        l = (l + .02 * w) / 1.02;
        d[i] = l * 3.5;
      } else {
        d[i] = w;
      }
    }
    return b;
  };
  whiteNoise = mk(2, false);
  brownNoise = mk(4, true);
  const bed = (buf, type, f, q) => {
    const s = audioCtx.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    const fl = audioCtx.createBiquadFilter();
    fl.type = type;
    fl.frequency.value = f;
    fl.Q.value = q || .7;
    const g = audioCtx.createGain();
    g.gain.value = 0;
    s.connect(fl).connect(g).connect(ambienceBus);
    s.start(0, Math.random() * 1.5);
    return { g, f: fl };
  };
  ambientSounds.traffic = bed(brownNoise, 'lowpass', 420);
  ambientSounds.rain = bed(whiteNoise, 'highpass', 900);
  ambientSounds.rain2 = bed(brownNoise, 'lowpass', 700);
  ambientSounds.wind = bed(brownNoise, 'bandpass', 380, 1.2);
  ambientSounds.murmur = bed(brownNoise, 'bandpass', 600, 1.5);
  // motor
  const e1 = audioCtx.createOscillator(), e2 = audioCtx.createOscillator();
  e1.type = 'sawtooth';
  e2.type = 'square';
  const ef = audioCtx.createBiquadFilter();
  ef.type = 'lowpass';
  ef.frequency.value = 500;
  ef.Q.value = 4;
  const eg = audioCtx.createGain();
  eg.gain.value = 0;
  e1.connect(ef);
  e2.connect(ef);
  ef.connect(eg).connect(sfxBus);
  e1.start();
  e2.start();
  ambientSounds.eng = { e1, e2, ef, eg };
  const sk = audioCtx.createBufferSource();
  sk.buffer = whiteNoise;
  sk.loop = true;
  const skf = audioCtx.createBiquadFilter();
  skf.type = 'bandpass';
  skf.frequency.value = 2400;
  skf.Q.value = 3;
  const skg = audioCtx.createGain();
  skg.gain.value = 0;
  sk.connect(skf).connect(skg).connect(sfxBus);
  sk.start();
  ambientSounds.skid = skg;
  applyVolume();
}

addEventListener('pointerdown', initAudio, { once: false, passive: true });
addEventListener('keydown', initAudio, { passive: true });
// Telefonlar sesi ancak parmak kalkınca açtırır
addEventListener('pointerup', initAudio, { passive: true });
addEventListener('touchend', initAudio, { passive: true });

// ---- yardımcı sentezleyiciler ----
export function envelopeGain(t, a, peak, d) {
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(.0001, t + a + d);
  return g;
}

export function playTone(type, f, t, a, peak, d, dest, f2) {
  if (!audioCtx) return;
  const o = audioCtx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  const g = envelopeGain(t, a, peak, d);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + a + d + .05);
}

export function playNoiseHit(t, d, peak, type, f, q, dest, buf) {
  if (!audioCtx) return;
  const s = audioCtx.createBufferSource();
  s.buffer = buf || whiteNoise;
  const fl = audioCtx.createBiquadFilter();
  fl.type = type;
  fl.frequency.value = f;
  fl.Q.value = q || 1;
  const g = envelopeGain(t, .003, peak, d);
  s.connect(fl).connect(g).connect(dest);
  s.start(t, Math.random() * 1.4, d + .1);
}

export const audioNow = () => audioCtx ? audioCtx.currentTime : 0;
// ---- efektler ----
export const soundEffects = {
  step(kind, run) {
    if (!audioCtx) return;
    const t = audioNow();
    const v = (run ? .32 : .2) * (.85 + Math.random() * .3);
    if (kind === 'snow') {
      playNoiseHit(t, .09, v * 1.2, 'highpass', 2500, .7, sfxBus);
    } else if (kind === 'wood') {
      playNoiseHit(t, .06, v, 'bandpass', 520, 1.6, sfxBus);
      playTone('sine', 90, t, .002, v * .5, .05, sfxBus);
    } else if (kind === 'wet') {
      playNoiseHit(t, .07, v, 'bandpass', 1500, 1, sfxBus);
      playNoiseHit(t + .01, .12, v * .5, 'highpass', 3500, .5, sfxBus);
    } else {
      playNoiseHit(t, .05, v, 'bandpass', 950 + Math.random() * 300, 1.3, sfxBus);
    }
  },
  coin(v) {
    if (!audioCtx) return;
    const t = audioNow();
    if (v > 0) {
      playTone('triangle', 1568, t, .002, .12, .18, sfxBus);
      playTone('triangle', 2093, t + .07, .002, .12, .35, sfxBus);
    } else {
      playNoiseHit(t, .05, .2, 'bandpass', 3000, 2, sfxBus);
      playTone('square', 880, t + .03, .002, .05, .08, sfxBus);
    }
  },
  door(shop) {
    if (!audioCtx) return;
    const t = audioNow();
    playNoiseHit(t, .18, .25, 'lowpass', 500, 1, sfxBus);
    playTone('sine', 70, t, .004, .3, .18, sfxBus);
    if (shop) {
      playTone('sine', 2637, t + .05, .002, .09, .6, sfxBus);
      playTone('sine', 3520, t + .12, .002, .06, .5, sfxBus);
    }
  },
  carDoor() {
    if (!audioCtx) return;
    const t = audioNow();
    playTone('sine', 110, t, .003, .4, .12, sfxBus, 55);
    playNoiseHit(t, .1, .3, 'lowpass', 900, 1, sfxBus);
  },
  horn() {
    if (!audioCtx) return;
    const t = audioNow();
    for (const f of [415, 523]) {
      const o = audioCtx.createOscillator();
      o.type = 'square';
      o.frequency.value = f;
      const fl = audioCtx.createBiquadFilter();
      fl.type = 'lowpass';
      fl.frequency.value = 1800;
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(.06, t + .02);
      g.gain.setValueAtTime(.06, t + .42);
      g.gain.linearRampToValueAtTime(0, t + .48);
      o.connect(fl).connect(g).connect(sfxBus);
      o.start(t);
      o.stop(t + .5);
    }
  },
  crash(k) {
    if (!audioCtx) return;
    const t = audioNow();
    playTone('sine', 80, t, .003, .5 * k, .3, sfxBus, 35);
    playNoiseHit(t, .25, .35 * k, 'lowpass', 1800, 1, sfxBus);
    playNoiseHit(t + .02, .4, .12 * k, 'highpass', 4000, 1, sfxBus);
  },
  wheelDrop() {
    if (!audioCtx) return;
    const t = audioNow();
    playTone('sine', 95, t, .003, .35, .14, sfxBus, 45);
    playNoiseHit(t, .08, .16, 'bandpass', 1300, 1, sfxBus);
  },
  blip() {
    if (!audioCtx) return;
    playTone('sine', 660, audioNow(), .003, .035, .05, sfxBus);
  },
  click() {
    if (!audioCtx) return;
    playTone('sine', 1200, audioNow(), .002, .04, .03, sfxBus);
  },
  ping() {
    if (!audioCtx) return;
    const t = audioNow();
    playTone('sine', 880, t, .01, .08, .18, sfxBus);
    playTone('sine', 1320, t + .12, .01, .08, .22, sfxBus);
  },
  ring() {
    if (!audioCtx) return;
    const t = audioNow();
    [76, 80, 83, 80, 76, 80, 83].forEach((m, i) => playTone('triangle', midiToFreq(m), t + i * .15, .01, .1, .16, sfxBus));
  },
  sting() {
    if (!audioCtx) return;
    const t = audioNow();
    [62, 63, 66, 69, 74].forEach((m, i) => playPluck(t + i * .13, midiToFreq(m), .9, .22, sfxBus));
    playTone('sawtooth', midiToFreq(50), t, .3, .05, 2.2, sfxBus);
  },
  thunder(k) {
    if (!audioCtx) return;
    const t = audioNow() + .2 + Math.random() * 2.2;
    const s = audioCtx.createBufferSource();
    s.buffer = brownNoise;
    const fl = audioCtx.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = 260;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(.45 * k, t + .08);
    g.gain.exponentialRampToValueAtTime(.15 * k, t + .6);
    /* gök gürültüsü yarı sesle (rahatsız etmesin) */ g.gain.exponentialRampToValueAtTime(.0001, t + 3.5);
    s.connect(fl).connect(g).connect(ambienceBus);
    s.start(t, Math.random() * 2, 4);
  },
  bird() {
    if (!audioCtx) return;
    const t = audioNow();
    const f = 2200 + Math.random() * 1800;
    const n = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      playTone(
        'sine',
        f * (1 + Math.random() * .2),
        t + i * .11,
        .005,
        .035,
        .07,
        ambienceBus,
        f * (1.3 + Math.random() * .4)
      );
    }
  },
  gull() {
    if (!audioCtx) return;
    const t = audioNow();
    for (let i = 0; i < 3; i++) {
      const o = audioCtx.createOscillator();
      o.type = 'sawtooth';
      const st = t + i * .32;
      o.frequency.setValueAtTime(1500, st);
      o.frequency.exponentialRampToValueAtTime(900, st + .28);
      const fl = audioCtx.createBiquadFilter();
      fl.type = 'bandpass';
      fl.frequency.value = 1500;
      fl.Q.value = 4;
      const g = envelopeGain(st, .03, .035, .25);
      o.connect(fl).connect(g).connect(ambienceBus);
      o.start(st);
      o.stop(st + .35);
    }
  },
  cricket() {
    if (!audioCtx) return;
    const t = audioNow();
    for (let i = 0; i < 3; i++) playTone('sine', 4400, t + i * .06, .004, .018, .03, ambienceBus);
  },
  dog() {
    if (!audioCtx) return;
    const t = audioNow();
    for (let i = 0; i < 2; i++) {
      const st = t + i * .28;
      const o = audioCtx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(420, st);
      o.frequency.exponentialRampToValueAtTime(230, st + .12);
      const fl = audioCtx.createBiquadFilter();
      fl.type = 'bandpass';
      fl.frequency.value = 900;
      fl.Q.value = 2;
      const g = envelopeGain(st, .01, .05, .13);
      o.connect(fl).connect(g).connect(ambienceBus);
      o.start(st);
      o.stop(st + .2);
    }
  },
  clank() {
    if (!audioCtx) return;
    const t = audioNow();
    for (const f of [1870, 2730, 3910]) playTone('sine', f * (.95 + Math.random() * .1), t, .001, .03, .5, ambienceBus);
  },
  farHorn() {
    if (!audioCtx) return;
    const t = audioNow();
    const o = audioCtx.createOscillator();
    o.type = 'square';
    o.frequency.value = 380 + Math.random() * 120;
    const fl = audioCtx.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = 900;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(.018, t + .02);
    g.gain.setValueAtTime(.018, t + .25);
    g.gain.linearRampToValueAtTime(0, t + .3);
    o.connect(fl).connect(g).connect(ambienceBus);
    o.start(t);
    o.stop(t + .32);
  },
  tavla() {
    if (!audioCtx) return;
    const t = audioNow();
    for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) {
      playNoiseHit(t + i * .07, .03, .12, 'bandpass', 2200, 3, ambienceBus);
    }
  },
};

export function playPluck(t, f, d, peak, dest) {
  if (!audioCtx) return;
  const fl = audioCtx.createBiquadFilter();
  fl.type = 'lowpass';
  fl.Q.value = 2;
  fl.frequency.setValueAtTime(5200, t);
  fl.frequency.exponentialRampToValueAtTime(500, t + .35);
  const g = envelopeGain(t, .004, peak, d);
  fl.connect(g).connect(dest);
  for (const dt of [0, 4]) {
    const o = audioCtx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    o.detune.value = dt;
    o.connect(fl);
    o.start(t);
    o.stop(t + d + .05);
  }
}

export function playEPiano(t, f, d, peak, dest) {
  if (!audioCtx) return;
  const g = envelopeGain(t, .008, peak, d);
  const g2 = envelopeGain(t, .004, peak * .25, d * .4);
  const o = audioCtx.createOscillator();
  o.type = 'sine';
  o.frequency.value = f;
  const o2 = audioCtx.createOscillator();
  o2.type = 'triangle';
  o2.frequency.value = f * 2;
  o.connect(g).connect(dest);
  o2.connect(g2).connect(dest);
  o.start(t);
  o2.start(t);
  o.stop(t + d + .05);
  o2.stop(t + d + .05);
}

export function playBass(t, f, d, peak, dest) {
  if (!audioCtx) return;
  const fl = audioCtx.createBiquadFilter();
  fl.type = 'lowpass';
  fl.frequency.value = 380;
  const g = envelopeGain(t, .01, peak, d);
  const o = audioCtx.createOscillator();
  o.type = 'triangle';
  o.frequency.value = f;
  const o2 = audioCtx.createOscillator();
  o2.type = 'sine';
  o2.frequency.value = f / 2;
  o.connect(fl);
  o2.connect(fl);
  fl.connect(g).connect(dest);
  o.start(t);
  o2.start(t);
  o.stop(t + d + .05);
  o2.stop(t + d + .05);
}

export function playPad(t, fs, d, peak, dest) {
  if (!audioCtx) return;
  const fl = audioCtx.createBiquadFilter();
  fl.type = 'lowpass';
  fl.frequency.value = 900;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + d * .35);
  g.gain.linearRampToValueAtTime(.0001, t + d);
  fl.connect(g).connect(dest);
  for (const f of fs) {
    for (const dt of [-7, 7]) {
      const o = audioCtx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = dt;
      o.connect(fl);
      o.start(t);
      o.stop(t + d + .05);
    }
  }
}

export const drums = {
  kick(t, v, dest) { playTone('sine', 150, t, .002, .7 * v, .18, dest, 42); },
  snare(t, v, dest) {
    playNoiseHit(t, .16, .35 * v, 'highpass', 1400, .7, dest);
    playTone('triangle', 190, t, .002, .2 * v, .08, dest);
  },
  hat(t, v, dest, open) { playNoiseHit(t, open ? .14 : .035, .13 * v, 'highpass', 7500, .7, dest); },
  dum(t, v, dest) {
    playTone('sine', 105, t, .003, .6 * v, .24, dest, 68);
    playNoiseHit(t, .05, .12 * v, 'lowpass', 600, 1, dest);
  },
  tek(t, v, dest) { playNoiseHit(t, .05, .3 * v, 'bandpass', 3600, 3, dest); },
  ka(t, v, dest) { playNoiseHit(t, .03, .13 * v, 'bandpass', 4400, 4, dest); },
  crackle(t, dest) { playNoiseHit(t, .006, .08, 'highpass', 3000, 1, dest); },
};
