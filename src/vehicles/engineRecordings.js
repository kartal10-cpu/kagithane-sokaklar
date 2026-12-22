// Gerçek motor kayıtları. Her kayıt sabit devirde dönen kısa bir parçadır (public/sounds/engines).
// Devir arttıkça parça hızlanır ve bir sonraki devrin kaydına yumuşakça geçilir.
// hz: kaydın saniyedeki ateşleme sayısı. idle / top: aracın rölantideki ve son devirdeki ateşleme sayısı.
import { audioCtx, sfxBus } from '../systems/audio.js';
import { reportError } from '../core/errors.js';

const loops = {
  xr125: [['xr125-34', 34]],
  honda125: [['honda125-13', 13.1], ['honda125-20', 20.5], ['honda125-31', 31.2]],
  renault19: [['renault19-26', 25.6], ['renault19-83', 83.5], ['renault19-118', 118], ['renault19-193', 193]]
};
const engines = {
  cg: { loops: 'xr125', idle: 15, top: 60, bright: 2600 },
  scooter: { loops: 'honda125', idle: 13.5, top: 56, bright: 2200 },
  sahin: { loops: 'renault19', idle: 26, top: 185, bright: 2000 },
  // Golf ve Doblo'nun kendi kaydı henüz yok: Renault 19 kaydı farklı devir aralığıyla çalar.
  golf: { loops: 'renault19', idle: 28, top: 205, bright: 2600 },
  doblo: { loops: 'renault19', idle: 25, top: 145, bright: 1300 }
};

const ready = {}; // kayıt adı → çalan parçalar; 'loading' ve 'failed' de olabilir
let playing = null;

function engineOf(c) {
  if (c.spec.moto) return /scooter|pcx/i.test(c.name) || c.type === 'scooter' ? engines.scooter : engines.cg;
  if (/golf/i.test(c.name)) return engines.golf;
  return /doblo|transit|panelvan/i.test(c.name) || c.type === 'panelvan' ? engines.doblo : engines.sahin;
}

async function loadLoops(name) {
  ready[name] = 'loading';
  try {
    const base = import.meta.env.BASE_URL + 'sounds/engines/';
    const buffers = await Promise.all(loops[name].map(async ([file]) => {
      const res = await fetch(base + file + '.wav');
      if (!res.ok) throw new Error(file + '.wav: ' + res.status);
      return audioCtx.decodeAudioData(await res.arrayBuffer());
    }));
    ready[name] = createPlayer(name, buffers);
  } catch (e) {
    ready[name] = 'failed';
    reportError('motor sesi', e);
  }
}

function createPlayer(name, buffers) {
  const filter = audioCtx.createBiquadFilter(), out = audioCtx.createGain();
  filter.type = 'lowpass';
  out.gain.value = 0;
  filter.connect(out).connect(sfxBus);
  const parts = buffers.map((buffer, i) => {
    const source = audioCtx.createBufferSource(), gain = audioCtx.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = 0;
    source.connect(gain).connect(filter);
    source.start();
    return { source, gain, hz: loops[name][i][1] };
  });
  return { filter, out, parts };
}

// Her parçanın payı: iki komşu kaydın arasında kalan devirde ikisi karışır.
export function loopShares(hzList, hz) {
  const last = hzList.length - 1;
  if (hz <= hzList[0]) return hzList.map((_, i) => (i ? 0 : 1));
  if (hz >= hzList[last]) return hzList.map((_, i) => (i === last ? 1 : 0));
  const k = hzList.findIndex(h => h > hz) - 1;
  const m = Math.log(hz / hzList[k]) / Math.log(hzList[k + 1] / hzList[k]);
  return hzList.map((_, i) => (i === k ? Math.cos(m * Math.PI / 2) : i === k + 1 ? Math.sin(m * Math.PI / 2) : 0));
}

export function stopEngineRecording() {
  if (!playing) return;
  playing.out.gain.setTargetAtTime(0, audioCtx.currentTime, .08);
  playing = null;
}

// Kayıt çalıyorsa true döner; henüz inmediyse ya da inemediyse false (o zaman kodla yapılan ses çalar).
export function playEngineRecording(c, gas, on) {
  const engine = engineOf(c), player = ready[engine.loops], t = audioCtx.currentTime;
  if (!player) loadLoops(engine.loops);
  if (!player?.parts) {
    stopEngineRecording();
    return false;
  }
  if (playing !== player) stopEngineRecording();
  playing = player;
  const rpm = c.rpm || 0, hz = engine.idle * Math.pow(engine.top / engine.idle, rpm);
  const shares = loopShares(player.parts.map(p => p.hz), hz);
  player.parts.forEach((p, i) => {
    p.source.playbackRate.setTargetAtTime(hz / p.hz, t, .04);
    p.gain.gain.setTargetAtTime(shares[i], t, .05);
  });
  player.filter.frequency.setTargetAtTime(engine.bright * (1 + rpm + gas * 1.6), t, .06);
  player.out.gain.setTargetAtTime((.26 + gas * .3 + rpm * .16) * on, t, .06);
  return true;
}
