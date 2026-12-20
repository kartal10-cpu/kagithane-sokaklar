// Ek para işleri (getir-götür görevleri).
import { byId, randomPick } from '../core/utils.js';
import { SHOPS } from '../world/cityBuild.js';
import { player } from '../core/state.js';

// ---------------- jobs (side money) ----------------
export let JOB=null;
export function offerJob(fromShop){const c=SHOPS.filter(s=>s!==fromShop&&s.type!=='depo'&&s.type!=='ofis').map(s=>[Math.hypot(s.x-fromShop.x,s.z-fromShop.z),s]).filter(a=>a[0]>200&&a[0]<1300);if(!c.length)return null;const [d,s]=randomPick(c);return {from:fromShop,to:s,d,pay:Math.round(60+d*.25),item:randomPick(['koli','poşet','paket','sipariş','fatura zarfı','yedek parça','çay tepsisi'])};}
export function sideText(){const e=byId('side');if(!JOB){e.style.display='none';return;}e.style.display='block';const d=Math.hypot(JOB.to.x-player.x,JOB.to.z-player.z);e.textContent=`Yan iş: ${JOB.item} → ${JOB.to.name} · ${d>1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m'} · ${JOB.pay} ₺`;}

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setJOB(value) { return (JOB = value); }
