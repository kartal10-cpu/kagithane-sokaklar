// İtibar: mahallede adının ne kadar geçtiği. İş yaptıkça artar, daha büyük işlerin kapısını açar.
import { byId } from '../core/utils.js';
import { storyState } from '../core/state.js';
import { storyFlags, dialogue, toast } from '../ui/dialogue.js';
import { offeredQuests, questUnlocked } from '../story/story.js';
import { phoneState, sendMsg } from '../ui/phone.js';

const RANKS = [[0, 'Yeni çıktı'], [8, 'Tanınıyor'], [20, 'Sözü geçer'], [40, 'Sayılır'], [70, 'Mahallenin abisi']];

export const reputation = () => storyFlags.itibar || 0;
export const reputationRank = () => RANKS.filter(([min]) => reputation() >= min).pop()[1];

export function addReputation(n) {
  const before = reputationRank();
  storyFlags.itibar = Math.max(0, reputation() + n);
  updateReputationText();
  // iş bitti yazısının üstüne binmesin
  if (reputationRank() !== before && n > 0) setTimeout(() => toast(reputationRank(), 'Mahallede adın büyüdü'), 2600);
}

export function updateReputationText() {
  // rütbe adı telefonda gizlenir (mobile.css): "Telefon" düğmesinin altında kalıyordu
  byId('rep').innerHTML = `İtibar ${reputation()}<span> · ${reputationRank()}</span>`;
}

// Yeni açılan işin sahibi bir kere mesaj atar. Mesajlar üst üste gelmesin diye arada beklenir.
let wait = 5;
export function inviteTick() {
  if (dialogue.open || storyState.quest || --wait > 0) return;
  const q = offeredQuests().find(x => x.invite && questUnlocked(x) && !phoneState.sent['davet.' + x.id]);
  if (!q) return;
  phoneState.sent['davet.' + q.id] = true;
  sendMsg(...q.invite);
  wait = 12;
}
