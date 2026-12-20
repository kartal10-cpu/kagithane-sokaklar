// 2. oyuna devam kodu (şimdilik rafta, dokunulmuyor).
import { byId } from '../core/utils.js';
import { places } from '../world/cityBuild.js';
import { storyState, money } from '../core/state.js';
import { storyFlags } from '../ui/dialogue.js';
import { gameStarted } from '../core/input.js';
import { isPaused, setPause } from '../ui/pause.js';
import { contacts } from '../ui/phone.js';
import { ownedVehicles } from '../vehicles/ownership.js';
import { dayIndex } from '../systems/calendar.js';
import { bank, skills } from '../player/stats.js';
import { skillLevel } from '../player/skills.js';
import { relationships, relationshipLabel, relationshipOf } from '../npc/relationships.js';
import { sideQuest } from './sideQuests.js';

// ---------- 2. OYUNA DEVAM KODU ----------
export function seriData(){return {v:1,g:'KS1',ending:storyState.ending,ch:storyState.ch,f:{rusvet:!!storyFlags.rusvet,kanit:!!storyFlags.kanit,tanik:!!storyFlags.tanik,odedi:!!storyFlags.odedi,itiraf:!!storyFlags.itiraf,hastane:!!storyFlags.hastane,itibar:storyFlags.itibar|0},rel:Object.fromEntries(Object.keys(relationships).map(k=>[k,Math.round(relationshipOf(k))])),money,bank:bank.acct,loan:bank.loan,props:bank.props,veh:ownedVehicles.map(c=>c.type+':'+c.name),sk:Object.fromEntries(Object.keys(skills).map(k=>[k,skillLevel(k)])),look:places.look,furn:[...places.furn],sq:[...sideQuest.done],day:dayIndex()};}
export function seriCode(){const j=JSON.stringify(seriData());const b=btoa(unescape(encodeURIComponent(j)));let h=7;for(let i=0;i<b.length;i++)h=(h*31+b.charCodeAt(i))>>>0;return 'KS1-'+b+'-'+(h%65536).toString(16).padStart(4,'0');}
export function showSeri(){const code=seriCode();try{localStorage.setItem('ks1_seri',code);}catch(e){}const d=seriData();byId('seriTxt').value=code;
 const sum=byId('seriSum');sum.textContent='';const L=[['Son',d.ending?{zafer:'Zafer',yarim:'Yarım zafer',kurtulus:'Geç gelen doğru',yalniz:'Yalnız'}[d.ending]:'Hikâye henüz bitmedi (bölüm '+(Math.min(d.ch,5)+1)+')'],['Rüşvet',d.f.rusvet?'Aldın':(storyState.ch>2||(storyState.ch===2&&storyState.st>3))?'Reddettin':'Henüz karar verilmedi'],['Kanıt',d.f.kanit?'Buldun':storyState.ch>3?'Bulunmadı':'Henüz yok'],['En yakın dost',Object.entries(d.rel).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([k,v])=>(contacts[k]||{n:k}).n+' ('+relationshipLabel(v)+')').join(', ')],['Varlık','₺ '+(d.money+d.bank).toLocaleString('tr-TR')+' · '+d.veh.length+' araç · '+d.props.length+' mülk']];for(const [a,b] of L){const r=document.createElement('div');const x=document.createElement('b');x.textContent=a+': ';r.append(x,b);sum.append(r);}
 byId('seri').style.display='flex';if(gameStarted&&!isPaused)setPause(false);}
byId('seriCopy').addEventListener('click',()=>{const t=byId('seriTxt');t.select();let ok=false;try{navigator.clipboard.writeText(t.value);ok=true;}catch(e){}try{document.execCommand('copy');ok=true;}catch(e){}byId('seriCopy').textContent=ok?'Kopyalandı ✓':'Seçip kopyala';});
byId('seriDl').addEventListener('click',async()=>{const txt=byId('seriTxt').value+'\n\nKağıthane Sokaklar 1 · devam kodu\nBu kodu Kağıthane Sokaklar 2\'de "Devam kodu gir" ekranına yapıştır.\n';const btn=byId('seriDl');let dl=null;try{dl=window.claude&&window.claude.use?await window.claude.use('downloads'):null;}catch(e){}if(dl){try{await dl.save({filename:'kagithane_sokaklar_1_devam_kodu.txt',data:txt});btn.textContent='İndirildi ✓';}catch(e){btn.textContent='İndirme iptal edildi';}return;}btn.textContent='İndirme burada kullanılamıyor, kopyala';});
byId('seriX').addEventListener('click',()=>{byId('seri').style.display='none';byId('seriCopy').textContent='Kopyala';});
