// Telefon uygulamaları: profil, işler, banka.
import { byId } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { bag, storyState, clockMinutes, money } from '../core/state.js';
import { F, addMoney, toast } from './dialogue.js';
import { findShop } from '../npc/npcs.js';
import { saveGame } from '../systems/save.js';
import { fmtT } from './pause.js';
import { APPS, PH, phEl, phHead, renderPhone, sendMsg, setRenderPhone } from './phone.js';
import { setWP } from './gps.js';
import { ownedVehicles } from '../vehicles/ownership.js';
import { dayNames, dayOfWeek } from '../systems/calendar.js';
import { bank, careerState, needs, skills } from '../player/stats.js';
import { skillNames, skillThresholds, skillLevel } from '../player/skills.js';
import { snack } from '../player/needs.js';
import { courierTick } from '../systems/careers.js';
import { propertyListings, autoPay } from '../systems/bank.js';

// ---------- telefon uygulamaları ----------
APPS.push(['profile','Profil','#2c6fbb','☺'],['jobs','İşler','#d35400','⚒'],['bank','Banka','#1f6f5a','₺'],['emlak','Emlak','#7a5a3a','⌂']);
export function bar(p,col){const i=phEl('i','pbarI');const e=phEl('em','');e.style.width=Math.round(p*100)+'%';e.style.background=col;i.append(e);return i;}
export const _rpF=renderPhone;setRenderPhone(function(){const v=PH.view;if(!['profile','jobs','bank','emlak'].includes(v)){_rpF();return;}const B=byId('pBody');B.innerHTML='';byId('pTime').textContent=fmtT(clockMinutes);
 if(v==='profile'){B.append(phHead('Profil'));const c=phEl('div','pcard hi');c.append(phEl('small','','BARIŞ DEMİR'),phEl('div','','İtibar: '+(F.itibar>=3?'Mahallenin sevgilisi':F.itibar>=2?'Sevilen biri':F.itibar>=1?'İyi biri':F.itibar<0?'Hakkında konuşuluyor':'Yeni dönmüş')));B.append(c);
  const n=phEl('div','pcard');n.append(phEl('small','','TOKLUK · '+Math.round(needs.hun)),bar(needs.hun/100,'#e0a02a'),phEl('small','','ENERJİ · '+Math.round(needs.en)),bar(needs.en/100,'#63b3ff'));const sb=phEl('button','pbtn alt','Atıştır (Y)');sb.onclick=()=>{snack();renderPhone();};n.append(sb);B.append(n);
  B.append(phEl('div','psec','YETENEKLER'));for(const k in skills){const l=skillLevel(k);const lo=skillThresholds[l-1],hi=skillThresholds[l]||skillThresholds[skillThresholds.length-1]*1.5;const r=phEl('div','pcard');r.append(phEl('b','',skillNames[k]+' · Seviye '+l),bar(l>=5?1:(skills[k]-lo)/(hi-lo),'#8fdc7a'),phEl('small','',{drive:'Araç sürdükçe ve taksi, kurye işleriyle gelişir',stam:'Koştukça gelişir',ikna:'Pazarlık, satış ve okumayla gelişir',usta:'Tamir işleri ve atölye vardiyasıyla gelişir'}[k]));B.append(r);}
  B.append(phEl('div','psec','İSTATİSTİK'));const st=PH.stats;for(const [a,b] of [['Toplam kazanç','₺ '+(st.earn||0).toLocaleString('tr-TR')],['Toplam harcama','₺ '+(st.spend||0).toLocaleString('tr-TR')],['Sevilen hayvan',st.pets||0],['Beslenen kedi',st.fed||0],['Taksi kazancı','₺ '+careerState.earn.taxi],['Kurye kazancı','₺ '+careerState.earn.kurye]])B.append(phEl('div','prow',a+': '+b));}
 else if(v==='jobs'){B.append(phHead('İşler'));
  const card=(title,desc,btn,act,extra)=>{const c=phEl('div','pcard');c.append(phEl('b','',title),phEl('div','',desc));if(extra)c.append(phEl('small','',extra));if(btn){const b=phEl('button','pbtn'+(btn.alt?' alt':''),btn.t);b.disabled=!!btn.dis;b.onclick=()=>{act();renderPhone();};c.append(b);}B.append(c);};
  const hasTaxi=ownedVehicles.some(c=>c.type==='taxi');card('Taksicilik','Kendi taksinle yolcu taşı. Rahat ve hızlı yolculuk bahşiş getirir.',{t:careerState.taxi?'Vardiyayı bitir':'Vardiyaya başla',dis:!hasTaxi&&!careerState.taxi,alt:careerState.taxi},()=>{careerState.taxi=!careerState.taxi;if(!careerState.taxi&&careerState.fare){if(careerState.fare.m)scene.remove(careerState.fare.m);careerState.fare=null;setWP(null);}toast(careerState.taxi?'Taksi vardiyası başladı':'Vardiya bitti',careerState.taxi?'Taksine bin, çağrılar gelecek':'');},hasTaxi?(careerState.fare?(careerState.fare.st==='pickup'?'Yolcu seni bekliyor':'Yolcu '+careerState.fare.dname+"'na gidiyor"):'Kazanç: ₺ '+careerState.earn.taxi):'Taksi gerekli · Kent Oto Galeri ₺ 9.000');
  card('Kuryelik','Paketleri kapıya teslim et. Motorla %30 fazla kazanırsın.',{t:careerState.kurye?'Kuryeliği bırak':'Kurye ol',alt:careerState.kurye},()=>{careerState.kurye=!careerState.kurye;if(careerState.kurye)courierTick();else{careerState.kjob=null;setWP(null);}},careerState.kjob?`Şu an: ${careerState.kjob.item} → ${careerState.kjob.to.name} · ₺ ${careerState.kjob.pay}`:'Kazanç: ₺ '+careerState.earn.kurye);
  card('Garsonluk','Köşe Kafe, Lezzet Lokantası, Dem Kafe ve lokantalarda vardiya: içeri gir, sahibiyle konuş.',{t:'Köşe Kafe\'yi işaretle'},()=>{const s=findShop('kose');setWP({x:s.x,z:s.z});},'Kazanç: ₺ '+careerState.earn.garson);
  card('Tamircilik','Kemal Usta\'da atölye vardiyası ve çekici işleri. Ustalık arttıkça yevmiye artar.',{t:'Kemal Usta\'yı işaretle'},()=>{const s=findShop('kemal');setWP({x:s.x,z:s.z});},'Kazanç: ₺ '+careerState.earn.tamir);
  card('Simitçilik','Fırından simit tablası al, sokakta insanlara sat (tanesi ₺ 15).',{t:'Taş Fırın\'ı işaretle'},()=>{const s=findShop('tasfirin');setWP({x:s.x,z:s.z});},'Elinde: '+(bag['Satılık simit']||0)+' simit · Kazanç: ₺ '+careerState.earn.simit);}
 else if(v==='bank'){B.append(phHead('Kent Bankası'));const c=phEl('div','pcard hi');c.append(phEl('small','','HESAP BAKİYESİ'),phEl('div','pbig','₺ '+bank.acct.toLocaleString('tr-TR')),phEl('small','','Cebinde: ₺ '+money.toLocaleString('tr-TR')+' · Haftalık faiz %1'));B.append(c);
  const row=phEl('div','prow');for(const [t,f] of [['Yatır 500',()=>{const v=Math.min(500,money);if(v>0){addMoney(-v);bank.acct+=v;}}],['Tümünü yatır',()=>{const v=money;if(v>0){addMoney(-v);bank.acct+=v;}}],['Çek 500',()=>{const v=Math.min(500,bank.acct);if(v>0){bank.acct-=v;addMoney(v);}}]]){const b=phEl('button','pbtn alt',t);b.onclick=()=>{f();saveGame();renderPhone();};row.append(b);}B.append(row);
  const l=phEl('div','pcard');l.append(phEl('b','','Kredi'),phEl('div','',bank.loan>0?'Kalan borç: ₺ '+bank.loan.toLocaleString('tr-TR')+' · haftalık faiz %5':'İhtiyaç kredisi: ₺ 5.000, haftalık %5 faiz. Toplam ₺ 2.000 kazanç geçmişi gerekir.'));
  if(bank.loan>0){const b=phEl('button','pbtn','Borç öde (hesaptan)');b.onclick=()=>{const v=Math.min(bank.loan,bank.acct);bank.acct-=v;bank.loan-=v;saveGame();renderPhone();};l.append(b);}else{const b=phEl('button','pbtn','Kredi çek');b.disabled=(PH.stats.earn||0)<2000;b.onclick=()=>{bank.loan=5000;bank.acct+=5000;sendMsg('banka','₺ 5.000 kredi hesabına yatırıldı. Haftalık %5 faiz işler.');saveGame();renderPhone();};l.append(b);}B.append(l);
  B.append(phEl('div','psec','FATURALAR'));const ub=bank.bills.filter(b=>!b.paid);if(!ub.length)B.append(phEl('div','pempty','Ödenmemiş fatura yok. Faturalar her pazartesi gelir.'));
  for(const b of ub){const r=phEl('div','pcard'+(b.late?' warn':''));r.append(phEl('b','',b.n+' · ₺ '+b.v),phEl('small','',b.late?'Gecikmiş! (+%10)':'Son ödeme: '+dayNames[dayOfWeek(b.due)]));const bt=phEl('button','pbtn','Öde');bt.disabled=bank.acct<b.v;bt.onclick=()=>{bank.acct-=b.v;b.paid=true;saveGame();renderPhone();};r.append(bt);B.append(r);}
  const ap=phEl('button','pbtn'+(bank.auto?'':' alt'),'Otomatik ödeme: '+(bank.auto?'açık':'kapalı'));ap.onclick=()=>{bank.auto=!bank.auto;if(bank.auto)autoPay();saveGame();renderPhone();};B.append(ap);}
 else if(v==='emlak'){B.append(phHead('Emlak'));B.append(phEl('div','pcard','Mülk al, haftalık kira geliri her pazartesi banka hesabına yatsın. Ödeme banka hesabından yapılır.'));
  for(const p of propertyListings){const own=bank.props.includes(p.id);const c=phEl('div','pcard'+(own?' hi':''));c.append(phEl('b','',p.n),phEl('div','',own?'Senin · haftalık kira +₺ '+p.inc.toLocaleString('tr-TR'):'₺ '+p.p.toLocaleString('tr-TR')+' · haftalık kira geliri ₺ '+p.inc.toLocaleString('tr-TR')));if(!own){const b=phEl('button','pbtn','Satın al');b.disabled=bank.acct<p.p;b.onclick=()=>{bank.acct-=p.p;bank.props.push(p.id);sendMsg('banka',p.n+' tapusu adına geçti. Hayırlı olsun!');saveGame();renderPhone();};c.append(b);}B.append(c);}
  if(['zafer','yarim','kurtulus'].includes(storyState.ending))B.append(phEl('div','pcard hi','Demir Oto artık açık: haftalık ₺ 700 işletme geliri.'));}});
