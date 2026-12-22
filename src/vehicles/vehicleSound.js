// Oyuncunun aracının sesleri: devre göre motor (gerçek kayıt), egzoz patlaması, fren gıcırtısı, lastik kayması.
import { ambientSounds, audioCtx, playNoiseHit, sfxBus, whiteNoise } from '../systems/audio.js';
import { playEngineRecording, stopEngineRecording } from './engineRecordings.js';

let brakeNoise = null; // fren sesi (sürekli çalar, sadece sesi açılıp kısılır)
let lastGas = 0;

function brakeGain() {
  if (brakeNoise) return brakeNoise;
  const source = audioCtx.createBufferSource(), filter = audioCtx.createBiquadFilter();
  source.buffer = whiteNoise;
  source.loop = true;
  filter.type = 'bandpass';
  filter.frequency.value = 3100;
  filter.Q.value = 9;
  brakeNoise = audioCtx.createGain();
  brakeNoise.gain.value = 0;
  source.connect(filter).connect(brakeNoise).connect(sfxBus);
  source.start();
  return brakeNoise;
}

export function silenceVehicle() {
  const t = audioCtx.currentTime;
  stopEngineRecording();
  ambientSounds.eng.eg.gain.setTargetAtTime(0, t, .1);
  ambientSounds.skid.gain.setTargetAtTime(0, t, .05);
  if (brakeNoise) brakeNoise.gain.setTargetAtTime(0, t, .05);
  lastGas = 0;
}

export function vehicleSoundTick(c, turning, paused) {
  const t = audioCtx.currentTime, E = ambientSounds.eng, on = paused ? 0 : 1;
  const v = Math.abs(c.v), moto = !!c.spec.moto, rpm = c.rpm || 0;
  const gas = c.v < -.1 ? c.brake || 0 : c.gas || 0, braking = c.braking || 0;
  const recorded = playEngineRecording(c, gas, on);
  // Yedek: kayıt inene kadar (ya da inemezse) kodla yapılan motor sesi. Motosiklet tiz, otomobil tok.
  const f = moto ? 28 + rpm * 118 : 32 + rpm * 88;
  E.e1.frequency.setTargetAtTime(f, t, .04);
  E.e2.frequency.setTargetAtTime(f * .5, t, .04);
  E.ef.frequency.setTargetAtTime(moto ? 480 + rpm * 1300 + gas * 700 : 280 + rpm * 700 + gas * 450, t, .06);
  E.eg.gain.setTargetAtTime(recorded ? 0 : (.04 + gas * .05 + rpm * .012) * on, t, .06);
  if (on && moto && lastGas > .7 && gas < lastGas && rpm > .6) {
    for (const wait of [.05, .14, .2]) playNoiseHit(t + wait, .05, .1 + Math.random() * .06, 'lowpass', 700, 1, sfxBus);
    lastGas = 0;
  } else if (gas === 1 || gas === 0) {
    lastGas = gas;
  }
  brakeGain().gain.setTargetAtTime(braking > .3 && v > 2 ? Math.min(.09, .02 + v * .004) * braking * on : 0, t, .04);
  const turnSkid = turning && v > 13 ? Math.min(.08, (v - 13) * .01) : 0;
  const brakeSkid = braking > .8 && v > 12 ? Math.min(.07, (v - 12) * .008) : 0;
  ambientSounds.skid.gain.setTargetAtTime(Math.max(turnSkid, brakeSkid) * on, t, .05);
}
