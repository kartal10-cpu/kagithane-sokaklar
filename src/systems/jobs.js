// Günlük işler: dükkânlar ve bazı kişiler her gün yeni iş verir. Yapılan iş ertesi sabah yenilenir.
// İşlerin metni data/jobs.json'da: by (kim verir: dükkân türü ya da kişi), stops (uğranacak yerler: dükkân türü, "home"
// ya da { npc }), base (taban para), gain (itibar), rep (gereken itibar), limit (saniye).
import { byId } from '../core/utils.js';
import { places, shops } from '../world/cityBuild.js';
import { bag, clockMinutes, npcs, player, storyState } from '../core/state.js';
import { addItem, addMoney, dialogue, say, toast } from '../ui/dialogue.js';
import { updateObjective } from '../story/story.js';
import jobList from '../../data/jobs.json';
import { addReputation, addSkillXp, careerState, isPaused, reputation, saveGame } from '../game.js';

const JOBS_PER_DAY = 2; // bir yerin bir günde verdiği en çok iş
const MORNING = 6 * 60; // işlerin yenilendiği saat (dakika)
const REACH = 3.6; // teslim etmek için kapıya uzaklık (m)

export let currentJob = null;

// ---------- günün defteri ----------
// storyState.daily: { day, done: { iş: true }, count: { tag: 3 } }. Sabah olunca boşalır.
export const jobDay = () => Math.floor((clockMinutes - MORNING) / 1440);
export function daily() {
  if (!storyState.daily || storyState.daily.day !== jobDay()) storyState.daily = { day: jobDay(), done: {}, count: {} };
  return storyState.daily;
}
export const dailyCount = key => daily().count[key] || 0;
export const addDailyCount = key => { daily().count[key] = dailyCount(key) + 1; };

// Yazıdan ve günden hep aynı sayı çıkar: aynı gün aynı dükkâna dönünce iş değişmez.
function dayHash(text) {
  let h = 2166136261;
  for (const c of text + '#' + jobDay()) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ h >>> 15, 2246822519);
  return (h ^ h >>> 13) >>> 0;
}

// ---------- kim ne iş veriyor ----------
// giver: dükkân ya da kişi. İkisi de { id, x, z, name } taşır; dükkânın türü (type) de vardır.
export function dailyJobs(giver) {
  const all = jobList.filter(j => j.by === giver.type || j.by === giver.id && !giver.type);
  return all
    .map(j => ({ job: j, key: giver.id + '/' + j.t, order: dayHash(giver.id + j.t) }))
    .sort((a, b) => a.order - b.order)
    .slice(0, JOBS_PER_DAY)
    .filter(o => !daily().done[o.key]);
}
export const canTake = job => reputation() >= (job.rep || 0);
export const hasDailyJob = giver => dailyJobs(giver).some(o => canTake(o.job));

function makeStop(spec, i, giver, used, key) {
  if (spec === 'home') {
    return { name: 'Lale Apartmanı', who: 'Komşu', x: places.home.x, z: places.home.z };
  }
  if (spec.npc) {
    const n = npcs[spec.npc];
    return { name: n.name, who: n.name, npc: spec.npc, x: n.x, z: n.z };
  }
  const options = shops.filter(s => s.type === spec && s.id !== giver.id && !used.includes(s));
  const s = options[dayHash(key + i) % options.length];
  used.push(s);
  return { name: s.name, who: s.name, x: s.x, z: s.z };
}

function makeJob({ job, key }, giver) {
  const used = [];
  const stops = job.stops.map((spec, i) => makeStop(spec, i, giver, used, key));
  let from = giver, length = 0;
  for (const s of stops) {
    s.d = (job.item ? job.item + ' → ' : 'Uğra: ') + s.name;
    length += Math.hypot(s.x - from.x, s.z - from.z);
    from = s;
  }
  return {
    key, t: job.t, item: job.item, from: giver.name, stops, i: 0, to: stops[0], gain: job.gain, done: job.done,
    pay: Math.round((job.base + length * .35) / 10) * 10,
    limit: job.limit ? Math.round(job.limit + length * .12) : 0,
    left: job.limit ? Math.round(job.limit + length * .12) : 0,
  };
}

// Konuşmadaki iş seçenekleri. Aynı anda tek teslimat taşınır.
export function dailyJobChoices(giver) {
  return dailyJobs(giver).map(offer => {
    const { job } = offer;
    if (!canTake(job)) return { t: `${job.t} (itibar ${job.rep} lazım)`, if: () => false };
    return {
      t: 'İş: ' + job.t,
      go: () => {
        if (currentJob) return ['Önce elindeki işi bitir.'];
        const j = makeJob(offer, giver), time = j.limit ? ` Süren ${j.limit} saniye.` : '';
        return [{
          t: `${job.ask} ${j.pay} ₺ veririm.${time}`,
          ch: [
            { t: 'Tamam, bende.', go: () => { startJob(j); return ['Eyvallah.']; } },
            { t: 'Şimdi olmaz.', go: () => ['Sen bilirsin.'] },
          ],
        }];
      },
    };
  });
}

// ---------- işi yapmak ----------
function startJob(job) {
  currentJob = job;
  if (job.item) addItem(job.item, job.stops.length);
  updateObjective();
  saveGame();
}

function closeJob() {
  if (currentJob.item && bag[currentJob.item]) addItem(currentJob.item, -(currentJob.stops.length - currentJob.i));
  currentJob = null;
  updateSideJobText();
  updateObjective();
}

// İşi bırakınca para yok; iş o gün sahibinde durur, yeniden alınabilir.
export function dropJob() {
  if (!currentJob) return;
  closeJob();
  toast('İşi bıraktın', 'Sahibi seni bekler');
  saveGame();
}

export const isNearJobStop = () => !!currentJob && !player.car && !player.inside &&
  Math.hypot(currentJob.to.x - player.x, currentJob.to.z - player.z) < REACH;

export function reachJobStop() {
  const j = currentJob, stop = j.to, last = j.i === j.stops.length - 1;
  if (j.item) addItem(j.item, -1);
  j.i++;
  if (!last) {
    j.to = j.stops[j.i];
    say(stop.who, [j.done], () => toast('Sıradaki: ' + j.to.name, `${j.i}/${j.stops.length} tamam`));
    updateObjective();
    return;
  }
  const late = j.limit && j.left <= 0, pay = late ? Math.round(j.pay / 20) * 10 : j.pay;
  daily().done[j.key] = true;
  currentJob = null;
  updateSideJobText();
  updateObjective();
  say(stop.who, [late ? 'Nerede kaldın birader? Yarısını veririm.' : j.done], () => {
    addMoney(pay);
    careerState.earn.esnaf = (careerState.earn.esnaf || 0) + pay;
    addSkillXp('drive', 8);
    if (!late) addReputation(j.gain);
    toast(`+${pay} ₺`, late ? 'Geç kaldın, itibar yok' : `${j.t} tamam · +${j.gain} itibar`);
    saveGame();
  });
}

export function jobsTick(dt) {
  const j = currentJob;
  if (!j || !j.limit || j.left <= 0 || isPaused || dialogue.open || player.inside) return;
  j.left -= dt;
  if (j.left <= 0) toast('Süre doldu', 'Yine de götür, yarısını alırsın');
}

const clockText = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// Hikâye işi varken dükkân işi küçük mavi kutuda, yoksa ana kutuda yazar.
export function updateSideJobText() {
  const e = byId('side'), j = currentJob;
  if (!j) {
    e.style.display = 'none';
    return;
  }
  const time = j.limit ? (j.left > 0 ? ` · süre ${clockText(j.left)}` : ' · geç kaldın') : '';
  const d = Math.round(Math.hypot(j.to.x - player.x, j.to.z - player.z));
  if (storyState.quest) {
    e.textContent = `${j.t}: ${j.to.d} · ${d} m${time}`;
    e.style.display = 'block';
  } else {
    e.style.display = 'none';
    byId('oT').textContent = `${j.t} · ${j.pay} ₺${time}`; // uzaklığı loop.js zaten yazıyor
  }
}

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setCurrentJob(value) { return (currentJob = value); }
