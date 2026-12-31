// Otomatik netlik: oyun yavaşlayınca çizilen resmin boyunu biraz küçültür, rahatlayınca geri büyütür.
// Yazılar ve düğmeler etkilenmez, sadece 3B görüntü hafif yumuşar. Her bilgisayar ve telefon kendi hızına göre ayarlanır.
import { renderer } from './renderer.js';

const STEPS = [1, .87, .75];
const SLOW = 1 / 32, FAST = 1 / 46; // kare süresi (sn): SLOW'dan uzunsa küçült, FAST'ten kısaysa büyüt
const WINDOW = 1.5;                 // bu kadar saniyenin ortalamasına bakılır
let base = 1, step = 0, time = 0, frames = 0, calm = 0, patience = 8;

function apply() {
  renderer.setPixelRatio(base * STEPS[step]);
}

// Ayarlar'daki kalite değişince baştan başlar
export function setBaseResolution(pixelRatio) {
  base = pixelRatio;
  step = 0;
  calm = 0;
  apply();
}

export function resolutionStep() { return step; }

// seconds: son karenin gerçek süresi
export function autoResolutionTick(seconds) {
  if (seconds > .25 || document.hidden) { // sekme değişti ya da yükleme oldu: sayma
    time = frames = 0;
    return;
  }
  time += seconds;
  frames++;
  if (time < WINDOW) return;
  const average = time / frames;
  time = frames = 0;
  if (average > SLOW) {
    if (step < STEPS.length - 1) {
      // büyütür büyütmez yavaşladıysa bir daha denemeden önce daha uzun bekle
      if (calm < 0) patience = Math.min(120, patience * 2);
      step++;
      apply();
    }
    calm = 0;
  } else if (average < FAST && step) {
    calm += WINDOW;
    if (calm >= patience) {
      step--;
      calm = -WINDOW * 2;
      apply();
    }
  } else if (calm < 0) {
    calm += WINDOW;
  } else {
    calm = 0;
  }
}
