// Tag: motorla yolcu taşıma. Günde en çok 5 kişi (Kartal'ın isteği), sabah yenilenir.
// Telefon › İşler'den açılır; müşteri kaldırımda bekler, motorla yanında durup E ile alınır.
import { escapeHtml, randomPick, random } from '../core/utils.js';
import { player } from '../core/state.js';
import { shops } from '../world/cityBuild.js';
import { ontoSidewalk, sidewalkWidth } from '../world/layout.js';
import { pushOutOfObstacles } from '../world/collision.js';
import { createPerson } from '../world/models.js';
import { setRigMode } from '../world/peopleAssets.js';
import { addMoney, say, toast } from '../ui/dialogue.js';
import { setWaypoint } from '../ui/gps.js';
import { edgePosition, randomEdgeNear } from '../npc/population.js';
import { applySeatPose } from '../vehicles/vehicleModels.js';
import { careerState } from '../player/stats.js';
import { addSkillXp } from '../player/skills.js';
import { addDailyCount, dailyCount } from './jobs.js';
import { addReputation } from './reputation.js';
import { saveGame } from './save.js';

export const TAG_LIMIT = 5;
const PICK_REACH = 7, DROP_REACH = 11; // müşteriyi alma / indirme uzaklığı (m)
const HELLO = ['Atladım, bas gaza!', 'Kaskın var mı? Yoksa da olur.', 'Yavaş sür bilader, midem kötü.', 'Geç kaldım, uçur beni.'];
const BYE = ['Eyvallah, tam zamanında.', 'Taksi bunun üç katı yazardı.', 'Beş yıldız senin.', 'Saçım dağıldı ama değdi.'];
const SLOW = ['Yürüsem daha hızlı gelirdim.', 'Biraz ağır oldu ama neyse.'];

// ride: { m, x, z, name, to, pay, fast, riding, time }
export const tag = { on: false, ride: null };
export const tagLeft = () => TAG_LIMIT - dailyCount('tag');
const onMoto = () => !!player.car && player.car.type === 'moto' && !!player.car.owned;
const stopped = () => onMoto() && Math.abs(player.car.v) < 1.5;

export function toggleTag() {
  if (tag.on) {
    stopTag();
    return;
  }
  if (tagLeft() <= 0) return;
  tag.on = true;
  nextCustomer();
}

export function stopTag() {
  if (tag.ride) {
    tag.ride.m.removeFromParent();
    setWaypoint(null);
  }
  tag.on = false;
  tag.ride = null;
}

function nextCustomer() {
  const e = randomEdgeNear(player.x, player.z, 45, 150) || randomEdgeNear(player.x, player.z, 0, 300);
  if (!e) return;
  const q = edgePosition(e, e.len * (.3 + random() * .4), 1, e.r.w / 2 + sidewalkWidth * .35);
  const [x, z] = pushOutOfObstacles(...ontoSidewalk(q.x, q.z), .4);
  const far = shops.filter(s => Math.hypot(s.x - x, s.z - z) > 150);
  const to = randomPick(far.length ? far : shops), d = Math.hypot(to.x - x, to.z - z);
  const m = createPerson({ model: true, gender: 'm', young: true });
  m.position.set(x, .16, z);
  m.rotation.y = Math.atan2(q.x - x + q.fz, q.z - z - q.fx);
  setRigMode(m, 'idle');
  tag.ride = {
    m, x, z, to: { x: to.x, z: to.z, name: to.name }, riding: false, time: 0,
    pay: Math.round((50 + d * .4) / 10) * 10, fast: 20 + d / 5,
  };
  setWaypoint({ x, z });
  toast('Tag müşterisi bekliyor', `${to.name} · ₺ ${tag.ride.pay}`);
}

export function tagPrompt() {
  const r = tag.ride;
  if (!r) return '';
  if (!r.riding && Math.hypot(r.x - player.x, r.z - player.z) < PICK_REACH) {
    if (!onMoto()) return player.car ? '' : '<kbd>!</kbd>Müşteriyi motorla almalısın';
    return '<kbd>E</kbd>Müşteriyi al → ' + escapeHtml(r.to.name);
  }
  if (r.riding && onMoto() && Math.hypot(r.to.x - player.x, r.to.z - player.z) < DROP_REACH) {
    return '<kbd>E</kbd>Müşteriyi indir';
  }
  return '';
}

export function tagInteract() {
  const r = tag.ride;
  if (!r || !tagPrompt() || !onMoto()) return false;
  if (!stopped()) {
    toast('Önce dur!', '');
    return true;
  }
  if (r.riding) dropOff();
  else pickUp();
  return true;
}

function pickUp() {
  const r = tag.ride, bike = player.car.m, seat = bike.userData.seat;
  r.riding = true;
  r.bike = player.car;
  applySeatPose(r.m);
  // sürücünün hemen arkasına oturur
  r.m.position.set(0, seat ? seat[0] - .66 : .34, (seat ? seat[1] : -.25) - .42);
  r.m.rotation.set(0, 0, 0);
  bike.add(r.m);
  setWaypoint({ x: r.to.x, z: r.to.z });
  toast(randomPick(HELLO), 'Gidilecek yer: ' + r.to.name);
}

function dropOff() {
  const r = tag.ride, quick = r.time < r.fast, tip = quick ? Math.round(r.pay * .3 / 10) * 10 : 0;
  r.m.removeFromParent();
  tag.ride = null;
  setWaypoint(null);
  addDailyCount('tag');
  careerState.earn.tag = (careerState.earn.tag || 0) + r.pay + tip;
  addSkillXp('drive', 20);
  const last = tagLeft() <= 0;
  say('Müşteri', [randomPick(quick ? BYE : SLOW)], () => {
    addMoney(r.pay + tip);
    if (last) {
      tag.on = false;
      addReputation(2);
    }
    toast(`+${r.pay + tip} ₺` + (tip ? ` · bahşiş ${tip}` : ''), last ? 'Bugünlük 5 kişi bitti · +2 itibar' : `Bugün ${tagLeft()} kişi daha`);
    saveGame();
  });
}

// Saniyede bir: yolcu varken süre sayılır, inince sıradaki müşteri çıkar.
export function tagTick() {
  const r = tag.ride;
  if (r && r.riding) {
    r.time++;
    // motor değiştiyse ya da satıldıysa yolcu gider
    if (!r.bike.m.parent) stopTag();
  }
  if (tag.on && !r && !document.body.classList.contains('cine')) nextCustomer();
}
