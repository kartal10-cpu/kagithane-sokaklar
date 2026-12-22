// Halı saha maçına katılma.
import { byId } from '../../core/utils.js';
import { player, money } from '../../core/state.js';
import { addMoney, toast } from '../../ui/dialogue.js';
import { randomRange } from '../../core/periodic.js';
import { audioCtx, sfxBus, playTone } from '../../systems/audio.js';
import { isPitchOpen } from './calendar.js';
import { pitch, updateScoreboard } from './pitch.js';
import { addSkillXp } from '../../player/skills.js';
import { addRelationship } from '../../npc/relationships.js';
import { currentStep, storyMatchEnd } from '../../game.js';

// ---------- HALI SAHA MAÇINA KATILMA ----------
export function isInPitch(m) {
  return pitch.built &&
    Math.abs(player.x - pitch.cx) < pitch.W / 2 + m &&
    Math.abs(player.z - pitch.cz) < pitch.D / 2 + m;
}

export function pitchPrompt() {
  if (!pitch.built || !isPitchOpen() || player.car) return '';
  if (pitch.join) {
    if (Math.hypot(player.x - pitch.b.x, player.z - pitch.b.z) < 1.8) return '<kbd>E</kbd>Şut çek!';
    return '';
  }
  if (isInPitch(5)) return '<kbd>E</kbd>Maça katıl (5\'e 5, kırmızı takım)';
  return '';
}

export function pitchInteract() {
  if (!pitch.built || !isPitchOpen() || player.car) return false;
  if (pitch.join) {
    if (Math.hypot(player.x - pitch.b.x, player.z - pitch.b.z) < 1.8) {
      const b = pitch.b;
      const gx = pitch.cx + pitch.W / 2, gz = pitch.cz + randomRange(-1.8, 1.8);
      const ax = Math.sin(player.h) * .5 + (gx - b.x) / Math.hypot(gx - b.x, gz - b.z) * .5,
        az = Math.cos(player.h) * .5 + (gz - b.z) / Math.hypot(gx - b.x, gz - b.z) * .5;
      const l = Math.hypot(ax, az) || 1;
      b.vx = ax / l * 18;
      b.vz = az / l * 18;
      b.vy = 1.5;
      if (audioCtx) playTone('sine', 110, audioCtx.currentTime, .002, .3, .1, sfxBus, 55);
      return true;
    }
    return false;
  }
  if (!isInPitch(5)) return false;
  const sub = pitch.players.find(p => p.t === 0 && !p.gk);
  sub.out = true;
  sub.m.visible = false;
  const st = currentStep();
  pitch.join = { t: st && st.match ? 100 : 150, story: ! !(st && st.match) };
  pitch.score = [0, 0];
  updateScoreboard();
  pitch.b.x = pitch.cx;
  pitch.b.z = pitch.cz;
  pitch.b.vx = pitch.b.vz = 0;
  player.x = pitch.cx - 6;
  player.z = pitch.cz;
  toast('Maça katıldın!', 'Kırmızı takım · topa koşarak dokun, E ile şut çek');
  return true;
}

export function pitchMatchTick(dt) {
  const e = byId('hsHud');
  if (!pitch.join) {
    e.classList.remove('on');
    return;
  }
  pitch.join.t -= dt;
  const t = Math.max(0, pitch.join.t);
  e.classList.add('on');
  e.textContent = `MAÇ · Kırmızı ${pitch.score[0]} – ${pitch.score[1]} Mavi · ${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
  if (!isInPitch(12) || player.car) {
    endPitchMatch(true);
    return;
  }
  if (pitch.join.t <= 0) endPitchMatch(false);
}

export function endPitchMatch(forfeit) {
  const [a, b] = pitch.score, story = pitch.join && pitch.join.story;
  pitch.players.forEach(p => { p.out = false; });
  pitch.join = null;
  byId('hsHud').classList.remove('on');
  if (forfeit && story) {
    toast('Maç yarım kaldı', 'Sahaya dön, E ile yeniden başla');
    return;
  }
  if (forfeit) {
    toast('Maçı bıraktın', 'Saha parasını sen ödedin (₺ 50)');
    addMoney(-Math.min(50, money));
    return;
  }
  if (a > b) {
    addMoney(150);
    addRelationship('cengo', 4);
    addSkillXp('stam', 60);
    toast(`Kazandınız ${a}–${b}!`, 'Maç parası karşı takımdan: +₺ 150');
  } else if (a < b) {
    addMoney(-Math.min(50, money));
    addSkillXp('stam', 40);
    toast(`Kaybettiniz ${a}–${b}`, 'Saha parası senden: ₺ 50');
  } else {
    addSkillXp('stam', 45);
    toast(`Berabere ${a}–${b}`, 'Rövanş haftaya!');
  }
  if (story) storyMatchEnd(a, b);
}
