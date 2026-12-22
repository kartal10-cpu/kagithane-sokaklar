// Ek para işleri (getir-götür görevleri).
import { byId, randomPick } from '../core/utils.js';
import { shops } from '../world/cityBuild.js';
import { player } from '../core/state.js';

// ---------------- jobs (side money) ----------------
export let currentJob = null;

export function offerJob(fromShop) {
  const c = shops.filter(s => s !== fromShop && s.type !== 'depo' && s.type !== 'ofis').map(s => [
    Math.hypot(s.x - fromShop.x, s.z - fromShop.z),
    s,
  ]).filter(a => a[0] > 200 && a[0] < 1300);
  if (!c.length) return null;
  const [d, s] = randomPick(c);
  return {
    from: fromShop,
    to: s,
    d,
    pay: Math.round(60 + d * .25),
    item: randomPick(['koli', 'poşet', 'paket', 'sipariş', 'fatura zarfı', 'yedek parça', 'çay tepsisi']),
  };
}

export function updateSideJobText() {
  const e = byId('side');
  if (!currentJob) {
    e.style.display = 'none';
    return;
  }
  e.style.display = 'block';
  const d = Math.hypot(currentJob.to.x - player.x, currentJob.to.z - player.z);
  e.textContent = `Yan iş: ${currentJob.item} → ${currentJob.to.name} · ${d>1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m'} · ${currentJob.pay} ₺`;
}

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setCurrentJob(value) { return (currentJob = value); }
