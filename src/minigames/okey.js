// Okey mini oyunu.
import { byId, random } from '../core/utils.js';
import { MG, closeMG, mgMsg, rrect, setButtons } from './core.js';

// ---------- OKEY ----------
export const OKC=['#c0392b','#1f1f1f','#2c6fbb','#d4a017'],OKN=['Kırmızı','Siyah','Mavi','Sarı'];
export const OK={title:'Okey'};
OK.init=function(o){this.opps=o.opps||['Hüsnü Amca','Cengo','Emekli Rıfat'];let id=0;const T=[];for(let c=0;c<4;c++)for(let n=1;n<=13;n++)for(let k=0;k<2;k++)T.push({c,n,id:id++});T.push({fake:true,id:id++},{fake:true,id:id++});for(let i=T.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[T[i],T[j]]=[T[j],T[i]];}
 let ind;do{ind=T.pop();if(ind.fake)T.unshift(ind);}while(ind.fake);this.ind=ind;this.okey={c:ind.c,n:ind.n%13+1};
 this.hands=[T.splice(0,15),T.splice(0,14),T.splice(0,14),T.splice(0,14)];this.pile=T;this.disc=[[],[],[],[]];this.turn=0;this.drawn=true;this.sel=null;this.done=false;this.sortRun();byId('mgS').textContent='Okey: '+OKN[this.okey.c]+' '+this.okey.n;mgMsg('İlk sen başlıyorsun: 15 taşın var, bir taş seç ve at. Elini seri (aynı renk sıralı) ve per (aynı sayı farklı renk) gruplarına ayır.');this.btns();};
OK.btns=function(){setButtons([{t:'Seriye diz',f:()=>this.sortRun()},{t:'Sayıya diz',f:()=>this.sortSet()},{t:'Taşı at',f:()=>this.discard(),dis:this.turn!==0||!this.drawn},{t:'Okey bitir',f:()=>this.finishTry(),dis:this.turn!==0||!this.drawn}]);};
export const okJ=(t,ok)=>!t.fake&&t.c===ok.c&&t.n===ok.n,okN=(t,ok)=>t.fake?{c:ok.c,n:ok.n}:{c:t.c,n:t.n};
OK.sortRun=function(){const ok=this.okey;this.hands[0].sort((a,b)=>(okJ(a,ok)-okJ(b,ok))||(okN(a,ok).c-okN(b,ok).c)||(okN(a,ok).n-okN(b,ok).n));};
OK.sortSet=function(){const ok=this.okey;this.hands[0].sort((a,b)=>(okJ(a,ok)-okJ(b,ok))||(okN(a,ok).n-okN(b,ok).n)||(okN(a,ok).c-okN(b,ok).c));};
export function okWin(hand,ok){let J=0;const L=[];for(const t of hand){if(okJ(t,ok))J++;else L.push(okN(t,ok));}
 // çift
 const cnt={};for(const t of L){const k=t.c*20+t.n;cnt[k]=(cnt[k]||0)+1;}let pairs=0,sing=0;for(const k in cnt){pairs+=Math.floor(cnt[k]/2);sing+=cnt[k]%2;}if(sing<=J&&pairs+sing+Math.floor((J-sing)/2)>=7&&hand.length===14)return 'cift';
 L.sort((a,b)=>a.c-b.c||a.n-b.n);const memo=new Map();
 const solve=(arr,j)=>{if(!arr.length)return true;const key=arr.map(t=>t.c*20+t.n).join(',')+'|'+j;if(memo.has(key))return memo.get(key);const t=arr[0],rest=arr.slice(1);let ok_=false;
  // per (aynı sayı farklı renk)
  const others=[];const usedC=new Set([t.c]);for(let i=0;i<rest.length;i++){const u=rest[i];if(u.n===t.n&&!usedC.has(u.c)){usedC.add(u.c);others.push(i);}}
  const subsets=[[]];for(const i of others){const L2=subsets.length;for(let k=0;k<L2;k++)subsets.push(subsets[k].concat([i]));}
  for(const sb of subsets){const size=1+sb.length;for(let jj=0;jj<=j&&size+jj<=4;jj++){if(size+jj<3)continue;const r2=rest.filter((_,i)=>!sb.includes(i));if(solve(r2,j-jj)){ok_=true;break;}}if(ok_)break;}
  // seri (aynı renk sıralı)
  if(!ok_){let r2=rest.slice(),jj=j,v=t.n,len=1;while(v<14&&!ok_){v++;const val=v===14?1:v;const k=r2.findIndex(u=>u.c===t.c&&u.n===val);if(k>=0)r2.splice(k,1);else if(jj>0)jj--;else break;len++;if(len>=3&&solve(r2,jj))ok_=true;}}
  memo.set(key,ok_);return ok_;};
 return hand.length===14&&solve(L,J)?'seri':false;}
export function okScore(t,hand,ok){if(okJ(t,ok))return 99;const a=okN(t,ok);let s=0;for(const u of hand){if(u===t)continue;if(okJ(u,ok))continue;const b=okN(u,ok);if(b.n===a.n&&b.c!==a.c)s+=2;if(b.c===a.c){const d=Math.abs(b.n-a.n);if(d===1)s+=2.2;else if(d===2)s+=1;else if(d===0)s+=.6;}}return s;}
OK.discard=function(){if(this.turn!==0||!this.drawn||this.sel==null||this.done){if(this.sel==null)mgMsg('Önce atacağın taşa tıkla.');return;}const t=this.hands[0].splice(this.sel,1)[0];this.disc[0].push(t);this.sel=null;this.drawn=false;this.next();};
OK.finishTry=function(){if(this.sel==null){mgMsg('Bitirmek için atacağın son taşı seç, sonra "Okey bitir".');return;}const h=this.hands[0].filter((_,i)=>i!==this.sel);const w=okWin(h,this.okey);if(w){this.end(0,w);}else mgMsg('Eliniz henüz bitmiyor. Tüm taşlar seri ya da per olmalı.');};
OK.next=function(){this.turn=(this.turn+1)%4;this.btns();if(this.turn===0){mgMsg('Sıra sende: ortadaki desteden çek ya da soldaki rakibin attığı taşı al.');return;}setTimeout(()=>this.aiPlay(),650);};
OK.aiPlay=function(){if(this.done)return;const i=this.turn,h=this.hands[i],ok=this.okey;const left=(i+3)%4;const ld=this.disc[left];const top=ld[ld.length-1];
 let took=false;if(top&&(okJ(top,ok)||okScore(top,h,ok)>=3.5)){h.push(ld.pop());took=true;}else{if(!this.pile.length)return this.end(-1);h.push(this.pile.pop());}
 for(let k=0;k<h.length;k++){const h2=h.filter((_,x)=>x!==k);if(okWin(h2,ok)){this.disc[i].push(h[k]);this.hands[i]=h2;return this.end(i,'seri');}}
 let mi=0,ms=1e9;h.forEach((t,k)=>{const s=okScore(t,h,ok)+random()*.4;if(s<ms){ms=s;mi=k;}});this.disc[i].push(h.splice(mi,1)[0]);mgMsg(this.opps[i-1]+(took?' yerden aldı.':' desteden çekti.'));this.next();};
OK.end=function(w,how){this.done=true;this.result={win:w===0,draw:w<0};setButtons([{t:'Kapat',f:()=>closeMG(this.result)}]);mgMsg(w<0?'Deste bitti, oyun berabere.':w===0?'OKEY! '+(how==='cift'?'Çiftten bitirdin! ':'')+'Masadakiler: "Bu çocuk okeyi bilir!"':this.opps[w-1]+' bitirdi: "Okeyyy!" Bir el daha atarız.');};
OK.layout=function(){const W=MG.W,H=MG.H;return {tw:46,th:64,rx:(W-46*8-6*7)/2,ry:H-160};};
OK.tileAt=function(x,y){const L=this.layout();const h=this.hands[0];for(let i=0;i<h.length;i++){const row=i<8?0:1,col=i%8;const tx=L.rx+col*(L.tw+6)+(row?26:0),ty=L.ry+row*(L.th+8)-(this.sel===i?10:0);if(x>=tx&&x<tx+L.tw&&y>=ty&&y<ty+L.th)return i;}return -1;};
OK.down=function(x,y){if(this.done)return;const W=MG.W,H=MG.H;if(this.turn!==0)return;
 if(!this.drawn){if(Math.hypot(x-W/2,y-(H/2-40))<50){if(!this.pile.length)return this.end(-1);this.hands[0].push(this.pile.pop());this.drawn=true;this.btns();mgMsg('Bir taş at ya da elin bittiyse son taşı seçip "Okey bitir".');return;}
  const ld=this.disc[3];if(ld.length&&x<170&&y>H/2-60&&y<H/2+60){this.hands[0].push(ld.pop());this.drawn=true;this.btns();mgMsg('Taşı aldın. Şimdi bir taş at.');return;}mgMsg('Önce ortadaki desteye ya da soldaki atılan taşa tıkla.');return;}
 const t=this.tileAt(x,y);if(t>=0){if(this.sel===t){this.discard();return;}this.sel=t;return;}
 if(x>W-190&&y>H/2-60&&y<H/2+80)this.discard();};
OK.tile=function(c,x,y,t,small,hidden){const w=small?34:46,h=small?48:64;rrect(c,x,y,w,h,5);c.fillStyle=hidden?'#c9b48a':'#fbf6e8';c.fill();c.strokeStyle='#a8977a';c.lineWidth=1;c.stroke();if(hidden)return;
 if(t.fake){c.fillStyle='#2a7a3a';c.font=`bold ${small?20:26}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('♣',x+w/2,y+h/2);return;}c.fillStyle=OKC[t.c];c.font=`900 ${small?20:26}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(t.n,x+w/2,y+h*.42);c.beginPath();c.arc(x+w/2,y+h*.78,small?3:4,0,7);c.fill();if(okJ(t,this.okey)){c.strokeStyle='#f2b134';c.lineWidth=3;rrect(c,x+2,y+2,w-4,h-4,4);c.stroke();}};
OK.draw=function(c){const W=MG.W,H=MG.H;c.fillStyle='#2f5a3a';c.fillRect(0,0,W,H);c.fillStyle='#386b45';rrect(c,20,20,W-40,H-40,24);c.fill();
 c.fillStyle='#c9b48a';rrect(c,W/2-28,H/2-72,56,64,6);c.fill();c.fillStyle='#4a3a22';c.font='bold 14px sans-serif';c.textAlign='center';c.fillText(this.pile.length,W/2,H/2-36);c.fillStyle='#fff';c.font='12px sans-serif';c.fillText(this.turn===0&&!this.drawn?'Çek':'Deste',W/2,H/2+6);
 this.tile(c,W/2+40,H/2-70,this.ind,true);c.fillStyle='#fff';c.font='11px sans-serif';c.fillText('Gösterge',W/2+57,H/2-78);
 const names=['Sen',...this.opps];const pos=[[W-110,H/2],[W/2,70],[110,H/2]];for(let i=1;i<4;i++){const [px,py]=pos[i-1];c.fillStyle=this.turn===i?'#f2b134':'#fff';c.font='bold 15px sans-serif';c.textAlign='center';c.fillText(names[i]+' · '+this.hands[i].length+' taş',px,py-56);const d=this.disc[i];if(d.length)this.tile(c,px-17,py-40,d[d.length-1],true);}
 // senin attığın
 c.fillStyle='rgba(255,255,255,.12)';rrect(c,W-190,H/2+40,150,80,10);c.fill();c.fillStyle='#fff';c.font='12px sans-serif';c.fillText(this.turn===0&&this.drawn?'Taşı buraya at':'Attığın taş',W-115,H/2+58);const md=this.disc[0];if(md.length)this.tile(c,W-132,H/2+64,md[md.length-1],true);
 const L=this.layout();c.fillStyle='#6a4a2a';rrect(c,L.rx-14,L.ry-16,8*(L.tw+6)+40,2*(L.th+8)+24,10);c.fill();
 this.hands[0].forEach((t,i)=>{const row=i<8?0:1,col=i%8;this.tile(c,L.rx+col*(L.tw+6)+(row?26:0),L.ry+row*(L.th+8)-(this.sel===i?10:0),t);});};
