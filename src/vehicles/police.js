// Polis ve trafik kuralları: hız sınırı, ihlaller, kovalamaca.
import { byId, angleDiff, random } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { places } from '../world/cityBuild.js';
import { isInsideCity, pushOutOfObstacles, streetAt } from '../world/collision.js';
import { aiCars, player, clockMinutes, money } from '../core/state.js';
import { storyFlags, addMoney, dialogue, say, toast } from '../ui/dialogue.js';
import { isPaused } from '../ui/pause.js';
import { contacts, nameToId, phoneState, sendMsg } from '../ui/phone.js';
import { audioCtx, sfxBus, ambientSounds } from '../systems/audio.js';
import { skillLevel, addSkillXp } from '../game.js';

// ---------- polis ve trafik kuralları ----------
contacts.trafik = { n: 'Trafik Denetim', r: 'Otomatik bildirim', c: '#1f4e79' };
nameToId['Trafik Denetim'] = 'trafik';
phoneState.fines = phoneState.fines || 0;
phoneState.wanted = phoneState.wanted || 0;
export let chase = null, speedingTimer = 0, lastViolationTime = {};
export const speedLimitAt = (x, z) => {
  const r = streetAt(x, z);
  return r && r.main ? 70 : 50;
};
// Bisiklette trafik cezası yok, polis de peşine düşmez.
export const onBike = () => ! !(player.car && player.car.spec && player.car.spec.bike);
// Trafik kuralları kapalı (Kartal'ın isteği, Aralık 2026): hız, kırmızı ışık, yaya ve radar cezası yok,
// polis kovalamaz. Geri açmak için true yap.
export const trafficRules = false;
export const noTrafficRules = () => !trafficRules || onBike();

export function reportViolation(kind, info) {
  if (noTrafficRules()) return;
  const now_ = performance.now() / 1000;
  if (lastViolationTime[kind] && now_ - lastViolationTime[kind] < 12) return;
  lastViolationTime[kind] = now_;
  const fine = { hiz: 400, kirmizi: 600, yaya: 1500 }[kind] || 0;
  const label = { hiz: 'Hız sınırı aşıldı', kirmizi: 'Kırmızı ışıkta geçtin', yaya: 'Yayaya çarptın' }[kind];
  const cop = aiCars.filter(a => a.police).sort((a, b) =>
    Math.hypot(a.m.position.x - player.x, a.m.position.z - player.z) -
      Math.hypot(b.m.position.x - player.x, b.m.position.z - player.z))[0];
  const cd = cop ? Math.hypot(cop.m.position.x - player.x, cop.m.position.z - player.z) : 1e9;
  if (cop && !chase && (cd < 95 || (kind === 'yaya' && cd < 220))) {
    startChase(cop, kind, fine);
  } else if (!chase) {
    toast(label, kind === 'kirmizi' ? 'Polis görseydi ceza yerdin' : 'Dikkatli ol');
  }
}

export function startChase(cop, kind, fine) {
  chase = { cop, kind, fine, t: 0, far: 0, stopT: 0 };
  cop.chase = true;
  byId('chase').classList.add('on');
  toast('Polis!', 'Kenara çek ve dur');
}

export function endChase() {
  if (!chase) return;
  const c = chase.cop;
  c.chase = false;
  places.polR.emissiveIntensity = places.polB.emissiveIntensity = 0;
  scene.remove(c.m);
  const ci = aiCars.indexOf(c);
  if (ci >= 0) aiCars.splice(ci, 1);
  chase = null;
  byId('chase').classList.remove('on');
  if (ambientSounds.siren) {
    ambientSounds.siren.g.gain.setTargetAtTime(0, audioCtx.currentTime, .1);
  }
}

export function policeDialog() {
  const C_ = chase;
  const kindT = {
    hiz: 'Hız sınırını epey aşıyordun.',
    kirmizi: 'Kırmızı ışıkta geçtin, gördüm.',
    yaya: 'Bir yayaya çarptın! Çok şükür ciddi değil ama bu iş böyle olmaz.',
    aranma: 'Plakan sistemde çıktı. Ödenmemiş cezaların var.',
  }[C_.kind] ||
    '';
  const total = C_.fine + phoneState.fines;
  const ch = [];
  ch.push({
    t: `Cezayı öde (₺ ${total.toLocaleString('tr-TR')})`,
    if: () => money >= total,
    go: () => {
      addMoney(-total);
      phoneState.fines = 0;
      phoneState.wanted = 0;
      return ['Makbuzun. İyi yolculuklar, dikkatli sür.'];
    },
  });
  ch.push({
    t: 'Özür dilerim memur bey, bir daha olmayacak.',
    go: () => {
      if (
        C_.kind !== 'yaya' &&
        C_.kind !== 'aranma' &&
        (storyFlags.itibar >= 2 || skillLevel('ikna') >= 3) &&
        random() < .45 + .07 * skillLevel('ikna')
      ) {
        addSkillXp('ikna', 30);
        return ['Seni tanıyorum, Hayri Usta\'nın oğlusun. Bu seferlik uyarı. Bir daha görmeyeyim.'];
      }
      phoneState.fines += C_.fine;
      return ['Özür kabul ama kural kural. Ceza sistemine işlendi, belediyeden ya da bana ödersin.'];
    },
  });
  ch.push({
    t: 'Param yok, borç yazın.',
    go: () => {
      phoneState.fines += C_.fine;
      return ['Yazıyorum. Ödenmemiş cezan birikiyor, haberin olsun.'];
    },
  });
  say('Trafik Polisi', [kindT, { t: 'Ehliyet, ruhsat lütfen.', ch }], () => { endChase(); });
}

export function updateChase(dt) {
  if (!chase) return;
  const c = chase.cop, m = c.m;
  chase.t += dt;
  const dx = player.x - m.position.x, dz = player.z - m.position.z;
  const d = Math.hypot(dx, dz);
  const tt = performance.now() / 1000;
  const ph = Math.floor(tt * 6) % 2;
  places.polR.emissiveIntensity = ph ? 3 : 0;
  places.polB.emissiveIntensity = ph ? 0 : 3;
  if (audioCtx) {
    if (!ambientSounds.siren) {
      const o = audioCtx.createOscillator();
      o.type = 'square';
      const fl = audioCtx.createBiquadFilter();
      fl.type = 'lowpass';
      fl.frequency.value = 1600;
      const g = audioCtx.createGain();
      g.gain.value = 0;
      o.connect(fl).connect(g).connect(sfxBus);
      o.start();
      ambientSounds.siren = { o, g };
    }
    const k = Math.max(0, 1 - d / 260);
    ambientSounds.siren.o.frequency.setTargetAtTime(Math.floor(tt * 1.6) % 2 ? 660 : 880, audioCtx.currentTime, .02);
    ambientSounds.siren.g.gain.setTargetAtTime(.05 * k * (isPaused ? 0 : 1), audioCtx.currentTime, .1);
  }
  const want = Math.atan2(dx, dz);
  c.h = c.h || m.rotation.y;
  c.h += Math.max(-2.4 * dt, Math.min(2.4 * dt, angleDiff(c.h, want)));
  const tv = d > 30 ? 25 : d > 12 ? 11 : 0;
  c.cv = c.cv || 0;
  c.cv += (tv - c.cv) * Math.min(1, dt * 1.8);
  let nx = m.position.x + Math.sin(c.h) * c.cv * dt, nz = m.position.z + Math.cos(c.h) * c.cv * dt;
  [nx, nz] = pushOutOfObstacles(nx, nz, 1);
  if (isInsideCity(nx, nz)) {
    m.position.x = nx;
    m.position.z = nz;
  }
  m.rotation.y = c.h;
  const pv = player.car ? Math.abs(player.car.v) : 0;
  if (d < 14 && pv < .7) {
    chase.stopT += dt;
    if (chase.stopT > 1.1 && !dialogue.open) {
      if (player.car) player.car.v = 0;
      policeDialog();
    }
  } else {
    chase.stopT = 0;
  }
  if (d > 230) {
    chase.far += dt;
    if (chase.far > 12) {
      phoneState.fines += chase.fine * 2;
      phoneState.wanted = clockMinutes + 180;
      sendMsg(
        'trafik',
        `Polisten kaçma tespit edildi. Cezan iki katına çıkarıldı: ₺ ${(chase.fine*2).toLocaleString('tr-TR')}. 3 saat boyunca devriyeler seni arayacak.`
      );
      toast('Polisi atlattın', 'Ama plakan kaydedildi');
      endChase();
    }
  } else {
    chase.far = 0;
  }
  byId('chase').textContent = d < 14 ? 'Dur ve bekle…' : 'POLİS · Kenara çek ve dur (' + Math.round(d) + ' m)';
}

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setSpeedingTimer(value) { return (speedingTimer = value); }
