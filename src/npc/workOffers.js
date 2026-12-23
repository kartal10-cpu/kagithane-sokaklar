// "Bu kişide / bu dükkânda ne iş var?" sorusunun tek yeri: konuşmadaki iş seçenekleri ve haritadaki ünlemler.
import * as THREE from 'three';
import { shops } from '../world/cityBuild.js';
import { isOpen } from '../world/shopHours.js';
import { npcs, storyState } from '../core/state.js';
import { dialogue } from '../ui/dialogue.js';
import { createNameTag } from './npcs.js';
import { activeQuest, offeredQuests, questsOf, questUnlocked, startQuest } from '../story/story.js';
import { currentJob, dailyJobChoices, hasDailyJob } from '../systems/jobs.js';

// Dükkânın sahibi: işi hem kapıdaki kişiden hem içerideki tezgâhtan alınır.
const OWNERS = { derya: 'deniz', yasar: 'yasar', rifat: 'kemal', sukru: 'sukru', kuyumcu: 'ferhat' };
const ownShop = id => shops.find(s => OWNERS[s.id] === id);

// Hikâye işleri. Seçilince konuşma kapanır, işin ilk adımı açılır.
export function questChoices(npcId) {
  return questsOf(npcId).map(q => {
    if (!questUnlocked(q)) return { t: `★ ${q.t} (itibar ${q.rep} lazım)`, if: () => false };
    const half = storyState.progress[q.id] !== undefined;
    return {
      t: `★ ${q.t}` + (half ? ' · devam' : q.pay ? ` · ${q.pay} ₺` : ''),
      go: () => {
        dialogue.q = [];
        dialogue.end = () => startQuest(q.id, npcId);
      },
    };
  });
}

export function npcWorkChoices(id) {
  return [...questChoices(id), ...dailyJobChoices(ownShop(id) || npcs[id])];
}

export function shopWorkChoices(shop) {
  const owner = OWNERS[shop.id];
  return [...(owner ? questChoices(owner) : []), ...dailyJobChoices(shop)];
}

// ---------- ünlemler ----------
const hasQuest = id => questsOf(id).some(questUnlocked);
let marks = [];
// Haritadaki ünlemler: { x, z, big } — büyük olan hikâye işi. Saniyede bir yenilenir.
export const workMarks = () => marks;

export function workMarksTick() {
  marks = [];
  // elinde teslimat varken yeni günlük iş alınamaz: küçük ünlemler gizlenir
  if (!currentJob && !(activeQuest() && !activeQuest().giver)) {
    // kapalı dükkânda ünlem çıkmaz (sahibi kapıda duruyorsa işi ondan alınır)
    for (const s of shops) if ((isOpen(s) || OWNERS[s.id]) && hasDailyJob(s)) marks.push({ x: s.fx, z: s.fz });
  }
  const givers = new Set(offeredQuests().filter(questUnlocked).map(q => q.giver));
  for (const id in npcs) {
    const n = npcs[id], quest = givers.has(id) || hasQuest(id);
    if (quest) marks.push({ x: n.x, z: n.z, big: true });
    else if (!currentJob && !ownShop(id) && !activeQuest() && hasDailyJob(n)) marks.push({ x: n.x, z: n.z });
    showHeadMark(n, quest);
  }
}

// Kişinin başının üstündeki ünlem
function showHeadMark(n, on) {
  if (!n.mark) {
    if (!on) return;
    n.mark = createNameTag('!');
    n.mark.material.color = new THREE.Color('#ffd34d');
    const tag = n.m.children.find(c => c.isSprite), k = tag.scale.y / .45;
    n.mark.scale.multiplyScalar(k * 1.3);
    n.mark.position.set(0, tag.position.y + .55 * k, 0);
    n.m.add(n.mark);
  }
  n.mark.visible = on && !dialogue.open;
}

export function drawWorkMark(ctx, x, y, r) {
  ctx.fillStyle = '#ffd34d';
  ctx.strokeStyle = '#1a1206';
  ctx.lineWidth = r * .22;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1a1206';
  ctx.font = `900 ${r * 1.7}px Barlow,system-ui,sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', x, y + r * .08);
}
