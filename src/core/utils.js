// Küçük yardımcılar: sayfadan öğe bulma, rastgele sayı üretme, renk ve açı hesapları.

export const $=id=>document.getElementById(id);
// ---------------- RNG / helpers ----------------
export let _s=1337;export const R=()=>{_s|=0;_s=_s+0x6D2B79F5|0;let t=Math.imul(_s^_s>>>15,1|_s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
export const rr=(a,b)=>a+R()*(b-a),ri=(a,b)=>Math.floor(rr(a,b+1)),pick=a=>a[Math.floor(R()*a.length)];
export const rnd=Math.random,pk=a=>a[Math.floor(rnd()*a.length)];
export const C=h=>new THREE.Color(h).convertSRGBToLinear();
export const angDiff=(a,b)=>{let d=b-a;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d;};
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
