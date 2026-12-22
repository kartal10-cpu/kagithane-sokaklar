// İlişkiler: karakterlerle yakınlık puanı, hediyeler.
import { randomPick } from '../core/utils.js';
import { bag, storyState } from '../core/state.js';
import { storyFlags, addItem, say, toast } from '../ui/dialogue.js';
import { contacts, phoneState } from '../ui/phone.js';
import { dayIndex } from '../systems/calendar.js';
import { needs } from '../player/stats.js';
import { edibleItems } from '../player/needs.js';
import { sideQuest, sideQuestDefs, startSideQuest, sideQuestTalk, startGame } from '../game.js';

// ---------- İLİŞKİLER ----------
export const relationships = {
  anne: 40,
  elif: 40,
  ali: 15,
  husnu: 15,
  cengo: 20,
  sukru: 10,
  yasar: 10,
  kemal: 15,
  deniz: 10,
  gulsum: 10,
};
export const sideQuestFlags = {};
export const relationshipBonus = id => (
  {
    cengo: (storyFlags.cengo || 0) * 8,
    deniz: (storyFlags.deniz || 0) * 8,
    elif: (storyFlags.elif || 0) * 8,
    husnu: storyFlags.hastane ? 15 : 0,
    sukru: storyState.sig && storyState.sig.sukru ? 5 : 0,
    yasar: storyState.sig && storyState.sig.yasar ? 5 : 0,
    gulsum: storyState.sig && storyState.sig.gulsum ? 8 : 0,
    kemal: storyState.sig && storyState.sig.kemal ? 5 : 0,
  }[id] ||
    0
) +
  (storyFlags.itibar || 0) * 2;
export const relationshipOf = id => Math.max(0, Math.min(100, (relationships[id] || 0) + relationshipBonus(id)));
export const relationshipLabel = v => v >= 75 ? 'Can dostu' : v >= 50 ? 'Yakın dost' : v >= 25 ? 'Dost' : 'Tanıdık';

export function addRelationship(id, v) {
  if (relationships[id] == null) return;
  const b = relationshipOf(id);
  relationships[id] += v;
  const a = relationshipOf(id);
  if (Math.floor(a / 25) > Math.floor(b / 25)) {
    toast(
      (contacts[id] || { n: id }).n + ': ' + relationshipLabel(a),
      a >= 50 && sideQuestDefs[id] && !sideQuest.done.has(id) ? 'Sana özel bir derdi var, konuş' : 'Aranız daha iyi'
    );
  }
}

export const giftLikes = {
  cengo: ['Çikolata', 'Dürüm', 'Pide'],
  deniz: ['Çiçek buketi', 'Latte', 'Limonata'],
  husnu: ['Türk kahvesi', 'Simit', 'Çay'],
  kemal: ['Çay', 'Simit', 'Poğaça'],
  sukru: ['Çikolata', 'Kolonya'],
  yasar: ['Kolonya', 'Türk kahvesi'],
  gulsum: ['Çiçek buketi', 'Kolonya', 'Beyaz peynir'],
  ali: ['Çikolata', 'Bayram şekeri', 'Simit'],
  elif: ['Çikolata', 'Çiçek buketi'],
  anne: ['Çiçek buketi', 'Kolonya'],
};
export const isGiftable = n => ! !(edibleItems[n] || ['Çiçek buketi', 'Kolonya', 'Hediyelik'].includes(n));

export function relationshipTalk(n, line) {
  const id = n.id, day = dayIndex();
  if (relationships[id] == null) {
    say(n.name, [line]);
    return;
  }
  if (!phoneState.sent['rt' + id + day]) {
    phoneState.sent['rt' + id + day] = 1;
    addRelationship(id, 2);
  }
  // yan görev adımı?
  if (sideQuest.active && sideQuestTalk(id)) return;
  const ch = [];
  const gifts = Object.keys(bag).filter(k => bag[k] > 0 && isGiftable(k));
  if (gifts.length) {
    ch.push({ t: 'Hediye ver', go: () => [{ t: 'Ne vereceksin?', ch: gifts.slice(0, 7).map(g => ({
            t: g,
            go: () => {
              addItem(g, -1);
              const lk = (giftLikes[id] || []).includes(g);
              addRelationship(id, lk ? 9 : 4);
              return [lk ? randomPick([
                    'Ooo! En sevdiğim, nereden bildin?',
                    'Bayıldım, sağ ol evladım!',
                    'Vay be, tam da canım çekiyordu!',
                  ]) : randomPick(['Sağ ol, ne gerek vardı.', 'Teşekkür ederim, düşünmen yeter.'])];
            },
          })).concat([{ t: 'Vazgeç', go: () => [] }]) }] });
  }
  if (id === 'husnu') {
    ch.push(
      {
        t: 'Tavla atalım mı Amca?',
        go: () => {
          startGame('tavla', 'Hüsnü Amca', id);
          return [];
        },
      },
      {
        t: 'Okey masası kuralım',
        go: () => {
          startGame('okey', null, id);
          return [];
        },
      }
    );
  }
  if (id === 'cengo') {
    ch.push(
      {
        t: 'Bilardo oynayalım mı kanka?',
        go: () => {
          startGame('bilardo', 'Cengo', id);
          return [];
        },
      },
      {
        t: 'Langırt?',
        go: () => {
          startGame('langirt', 'Cengo', id);
          return [];
        },
      }
    );
  }
  if (id === 'cengo' && sideQuestFlags.cengoOcak && !phoneState.sent['cay' + day]) {
    ch.push({
      t: 'Bir çay ver kanka',
      go: () => {
        phoneState.sent['cay' + day] = 1;
        needs.su = Math.min(100, needs.su + 15);
        return ['Al kardeşim, ocağın ilk çayı hep senin. Bedava, söz söz!'];
      },
    });
  }
  const q = sideQuestDefs[id];
  if (q && !sideQuest.done.has(id) && !sideQuest.active && relationshipOf(id) >= 50) {
    ch.unshift({
      t: '★ ' + q.t,
      go: () => [
        {
          t: q.intro,
          ch: [
            {
              t: 'Tamam, hallederim.',
              go: () => {
                startSideQuest(id);
                return ['Sağ ol! Biliyordum, sana güvenilir.'];
              },
            },
            { t: 'Şimdi olmaz.', go: () => ['Peki, aklında olsun.'] },
          ],
        },
      ],
    });
  }
  ch.push({ t: 'Görüşürüz', go: () => [] });
  const v = relationshipOf(id);
  say(n.name, [{ t: line, ch, w: n.name + ' · ' + relationshipLabel(v) }]);
}
