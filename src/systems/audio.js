// Ses motoru: ses kanalları, sentezleyiciler ve ses efektleri (kodla üretilen sesler).
import { SET } from './settings.js';

// ================= AŞAMA B: ses, müzik/radyo, ortam sesleri, hava durumu =================
Object.keys({vol:.8,mus:.55,sfx:.8,amb:.7,walkMus:false,wxOn:true}).forEach(k=>{if(SET[k]===undefined)SET[k]={vol:.8,mus:.55,sfx:.8,amb:.7,walkMus:false,wxOn:true}[k];});
export let AC=null,MASTER,MUSB,SFXB,AMBB,AMBF,NB,BNB;export const SN={};
export const mtof=m=>440*Math.pow(2,(m-69)/12);
export function sndVol(){if(!AC)return;const t=AC.currentTime;MASTER.gain.setTargetAtTime(SET.vol,t,.05);SFXB.gain.setTargetAtTime(SET.sfx,t,.05);AMBB.gain.setTargetAtTime(SET.amb,t,.05);}
export function sndInit(){if(AC)return;try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
 MASTER=AC.createGain();const comp=AC.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=3;MASTER.connect(comp).connect(AC.destination);
 MUSB=AC.createGain();MUSB.gain.value=0;const mf=AC.createBiquadFilter();mf.type='lowpass';mf.frequency.value=12000;SN.musF=mf;MUSB.connect(mf).connect(MASTER);
 SFXB=AC.createGain();SFXB.connect(MASTER);AMBB=AC.createGain();AMBF=AC.createBiquadFilter();AMBF.type='lowpass';AMBF.frequency.value=16000;AMBB.connect(AMBF).connect(MASTER);
 const mk=(len,brown)=>{const b=AC.createBuffer(1,AC.sampleRate*len,AC.sampleRate);const d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;if(brown){l=(l+.02*w)/1.02;d[i]=l*3.5;}else d[i]=w;}return b;};NB=mk(2,false);BNB=mk(4,true);
 const bed=(buf,type,f,q)=>{const s=AC.createBufferSource();s.buffer=buf;s.loop=true;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q||.7;const g=AC.createGain();g.gain.value=0;s.connect(fl).connect(g).connect(AMBB);s.start(0,Math.random()*1.5);return {g,f:fl};};
 SN.traffic=bed(BNB,'lowpass',420);SN.water=bed(NB,'bandpass',1300,.6);SN.rain=bed(NB,'highpass',900);SN.rain2=bed(BNB,'lowpass',700);SN.wind=bed(BNB,'bandpass',380,1.2);SN.murmur=bed(BNB,'bandpass',600,1.5);
 // motor
 const e1=AC.createOscillator(),e2=AC.createOscillator();e1.type='sawtooth';e2.type='square';const ef=AC.createBiquadFilter();ef.type='lowpass';ef.frequency.value=500;ef.Q.value=4;const eg=AC.createGain();eg.gain.value=0;e1.connect(ef);e2.connect(ef);ef.connect(eg).connect(SFXB);e1.start();e2.start();SN.eng={e1,e2,ef,eg};
 const sk=AC.createBufferSource();sk.buffer=NB;sk.loop=true;const skf=AC.createBiquadFilter();skf.type='bandpass';skf.frequency.value=2400;skf.Q.value=3;const skg=AC.createGain();skg.gain.value=0;sk.connect(skf).connect(skg).connect(SFXB);sk.start();SN.skid=skg;
 sndVol();}
addEventListener('pointerdown',sndInit,{once:false,passive:true});addEventListener('keydown',sndInit,{passive:true});
// ---- yardımcı sentezleyiciler ----
export function envG(t,a,peak,d){const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);return g;}
export function tone(type,f,t,a,peak,d,dest,f2){if(!AC)return;const o=AC.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+a+d);const g=envG(t,a,peak,d);o.connect(g).connect(dest);o.start(t);o.stop(t+a+d+.05);}
export function nhit(t,d,peak,type,f,q,dest,buf){if(!AC)return;const s=AC.createBufferSource();s.buffer=buf||NB;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q||1;const g=envG(t,.003,peak,d);s.connect(fl).connect(g).connect(dest);s.start(t,Math.random()*1.4,d+.1);}
export const now=()=>AC?AC.currentTime:0;
// ---- efektler ----
export const SFX={
 step(kind,run){if(!AC)return;const t=now();const v=(run?.32:.2)*(.85+Math.random()*.3);if(kind==='snow'){nhit(t,.09,v*1.2,'highpass',2500,.7,SFXB);}else if(kind==='wood'){nhit(t,.06,v,'bandpass',520,1.6,SFXB);tone('sine',90,t,.002,v*.5,.05,SFXB);}else if(kind==='wet'){nhit(t,.07,v,'bandpass',1500,1,SFXB);nhit(t+.01,.12,v*.5,'highpass',3500,.5,SFXB);}else{nhit(t,.05,v,'bandpass',950+Math.random()*300,1.3,SFXB);}},
 coin(v){if(!AC)return;const t=now();if(v>0){tone('triangle',1568,t,.002,.12,.18,SFXB);tone('triangle',2093,t+.07,.002,.12,.35,SFXB);}else{nhit(t,.05,.2,'bandpass',3000,2,SFXB);tone('square',880,t+.03,.002,.05,.08,SFXB);}},
 door(shop){if(!AC)return;const t=now();nhit(t,.18,.25,'lowpass',500,1,SFXB);tone('sine',70,t,.004,.3,.18,SFXB);if(shop){tone('sine',2637,t+.05,.002,.09,.6,SFXB);tone('sine',3520,t+.12,.002,.06,.5,SFXB);}},
 carDoor(){if(!AC)return;const t=now();tone('sine',110,t,.003,.4,.12,SFXB,55);nhit(t,.1,.3,'lowpass',900,1,SFXB);},
 horn(){if(!AC)return;const t=now();for(const f of [415,523]){const o=AC.createOscillator();o.type='square';o.frequency.value=f;const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=1800;const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.06,t+.02);g.gain.setValueAtTime(.06,t+.42);g.gain.linearRampToValueAtTime(0,t+.48);o.connect(fl).connect(g).connect(SFXB);o.start(t);o.stop(t+.5);}},
 crash(k){if(!AC)return;const t=now();tone('sine',80,t,.003,.5*k,.3,SFXB,35);nhit(t,.25,.35*k,'lowpass',1800,1,SFXB);nhit(t+.02,.4,.12*k,'highpass',4000,1,SFXB);},
 blip(){if(!AC)return;tone('sine',660,now(),.003,.035,.05,SFXB);},
 click(){if(!AC)return;tone('sine',1200,now(),.002,.04,.03,SFXB);},
 ping(){if(!AC)return;const t=now();tone('sine',880,t,.01,.08,.18,SFXB);tone('sine',1320,t+.12,.01,.08,.22,SFXB);},
 sting(){if(!AC)return;const t=now();[62,63,66,69,74].forEach((m,i)=>pluck(t+i*.13,mtof(m),.9,.22,SFXB));tone('sawtooth',mtof(50),t,.3,.05,2.2,SFXB);},
 thunder(k){if(!AC)return;const t=now()+.2+Math.random()*2.2;const s=AC.createBufferSource();s.buffer=BNB;const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=260;const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.9*k,t+.08);g.gain.exponentialRampToValueAtTime(.3*k,t+.6);g.gain.exponentialRampToValueAtTime(.0001,t+3.5);s.connect(fl).connect(g).connect(AMBB);s.start(t,Math.random()*2,4);},
 bird(){if(!AC)return;const t=now();const f=2200+Math.random()*1800;const n=2+Math.floor(Math.random()*4);for(let i=0;i<n;i++)tone('sine',f*(1+Math.random()*.2),t+i*.11,.005,.035,.07,AMBB,f*(1.3+Math.random()*.4));},
 gull(){if(!AC)return;const t=now();for(let i=0;i<3;i++){const o=AC.createOscillator();o.type='sawtooth';const st=t+i*.32;o.frequency.setValueAtTime(1500,st);o.frequency.exponentialRampToValueAtTime(900,st+.28);const fl=AC.createBiquadFilter();fl.type='bandpass';fl.frequency.value=1500;fl.Q.value=4;const g=envG(st,.03,.035,.25);o.connect(fl).connect(g).connect(AMBB);o.start(st);o.stop(st+.35);}},
 cricket(){if(!AC)return;const t=now();for(let i=0;i<3;i++)tone('sine',4400,t+i*.06,.004,.018,.03,AMBB);},
 dog(){if(!AC)return;const t=now();for(let i=0;i<2;i++){const st=t+i*.28;const o=AC.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(420,st);o.frequency.exponentialRampToValueAtTime(230,st+.12);const fl=AC.createBiquadFilter();fl.type='bandpass';fl.frequency.value=900;fl.Q.value=2;const g=envG(st,.01,.05,.13);o.connect(fl).connect(g).connect(AMBB);o.start(st);o.stop(st+.2);}},
 clank(){if(!AC)return;const t=now();for(const f of [1870,2730,3910])tone('sine',f*(.95+Math.random()*.1),t,.001,.03,.5,AMBB);},
 farHorn(){if(!AC)return;const t=now();const o=AC.createOscillator();o.type='square';o.frequency.value=380+Math.random()*120;const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=900;const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.018,t+.02);g.gain.setValueAtTime(.018,t+.25);g.gain.linearRampToValueAtTime(0,t+.3);o.connect(fl).connect(g).connect(AMBB);o.start(t);o.stop(t+.32);},
 tavla(){if(!AC)return;const t=now();for(let i=0;i<2+Math.floor(Math.random()*3);i++)nhit(t+i*.07,.03,.12,'bandpass',2200,3,AMBB);}
};
export function pluck(t,f,d,peak,dest){if(!AC)return;const fl=AC.createBiquadFilter();fl.type='lowpass';fl.Q.value=2;fl.frequency.setValueAtTime(5200,t);fl.frequency.exponentialRampToValueAtTime(500,t+.35);const g=envG(t,.004,peak,d);fl.connect(g).connect(dest);for(const dt of [0,4]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dt;o.connect(fl);o.start(t);o.stop(t+d+.05);}}
export function epiano(t,f,d,peak,dest){if(!AC)return;const g=envG(t,.008,peak,d);const g2=envG(t,.004,peak*.25,d*.4);const o=AC.createOscillator();o.type='sine';o.frequency.value=f;const o2=AC.createOscillator();o2.type='triangle';o2.frequency.value=f*2;o.connect(g).connect(dest);o2.connect(g2).connect(dest);o.start(t);o2.start(t);o.stop(t+d+.05);o2.stop(t+d+.05);}
export function bassN(t,f,d,peak,dest){if(!AC)return;const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=380;const g=envG(t,.01,peak,d);const o=AC.createOscillator();o.type='triangle';o.frequency.value=f;const o2=AC.createOscillator();o2.type='sine';o2.frequency.value=f/2;o.connect(fl);o2.connect(fl);fl.connect(g).connect(dest);o.start(t);o2.start(t);o.stop(t+d+.05);o2.stop(t+d+.05);}
export function padC(t,fs,d,peak,dest){if(!AC)return;const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=900;const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+d*.35);g.gain.linearRampToValueAtTime(.0001,t+d);fl.connect(g).connect(dest);for(const f of fs)for(const dt of [-7,7]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dt;o.connect(fl);o.start(t);o.stop(t+d+.05);}}
export const DR={kick(t,v,dest){tone('sine',150,t,.002,.7*v,.18,dest,42);},snare(t,v,dest){nhit(t,.16,.35*v,'highpass',1400,.7,dest);tone('triangle',190,t,.002,.2*v,.08,dest);},hat(t,v,dest,open){nhit(t,open?.14:.035,.13*v,'highpass',7500,.7,dest);},
 dum(t,v,dest){tone('sine',105,t,.003,.6*v,.24,dest,68);nhit(t,.05,.12*v,'lowpass',600,1,dest);},tek(t,v,dest){nhit(t,.05,.3*v,'bandpass',3600,3,dest);},ka(t,v,dest){nhit(t,.03,.13*v,'bandpass',4400,4,dest);},crackle(t,dest){nhit(t,.006,.08,'highpass',3000,1,dest);}};
