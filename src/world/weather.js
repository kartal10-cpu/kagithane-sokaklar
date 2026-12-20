// Hava durumu: yağmur, kar, bulutlar ve bunların ışığa etkisi.
import { byId, linearColor, randomPick, random } from '../core/utils.js';
import { camera, hemiLight, scene, skyUniforms, sunLight } from '../core/renderer.js';
import { MAT, cvs } from './textures.js';
import { PL } from './cityBuild.js';
import { player, pedestrians } from '../core/state.js';
import { toast } from '../ui/dialogue.js';
import { nightK } from '../npc/population.js';
import { gameStarted } from '../core/input.js';
import { settings } from '../systems/settings.js';
import { randomRange } from '../core/periodic.js';
import { soundEffects } from '../systems/audio.js';
import { ambientSoundTick } from '../game.js';

// ================= HAVA DURUMU =================
export const WXS={acik:{n:'Açık',i:'☀',cloud:.08,rain:0,snow:0,fog:0,storm:0,tmp:20},bulutlu:{n:'Bulutlu',i:'☁',cloud:.72,rain:0,snow:0,fog:0,storm:0,tmp:15},yagmur:{n:'Yağmurlu',i:'☂',cloud:.95,rain:1,snow:0,fog:.15,storm:0,tmp:11},
 firtina:{n:'Fırtına',i:'⚡',cloud:1,rain:1.5,snow:0,fog:.2,storm:1,tmp:9},sis:{n:'Sisli',i:'≋',cloud:.5,rain:0,snow:0,fog:1,storm:0,tmp:10},kar:{n:'Karlı',i:'❄',cloud:.85,rain:0,snow:1,fog:.25,storm:0,tmp:-1}};
export const WXT={acik:[['acik',4],['bulutlu',4],['sis',1]],bulutlu:[['acik',3],['bulutlu',2],['yagmur',3],['firtina',1],['kar',.7]],yagmur:[['bulutlu',3],['yagmur',2],['firtina',1.2],['acik',1]],firtina:[['yagmur',3],['bulutlu',2]],sis:[['acik',3],['bulutlu',2]],kar:[['kar',2],['bulutlu',3],['acik',.6]]};
export const WX={cur:'acik',next:'bulutlu',tLeft:150,cloud:.08,rain:0,snow:0,fog:0,storm:0,wet:0,acc:0,flash:0,baseHemi:.8,popK:1};
export const WXU={uSnow:{value:0},uWet:{value:0}};
export function wpick(a){let s=a.reduce((p,c)=>p+c[1],0),r=random()*s;for(const [k,w] of a){r-=w;if(r<=0)return k;}return a[0][0];}
export function setWeather(k,instant){WX.cur=k;WX.next=wpick(WXT[k]);WX.tLeft=randomRange(140,300);if(instant){const T=WXS[k];for(const p of ['cloud','rain','snow','fog','storm'])WX[p]=T[p];WX.wet=T.rain>0?1:0;WX.acc=T.snow>0?1:0;}if(gameStarted){toast(WXS[k].i+' '+WXS[k].n,'Hava değişiyor');}}
// yüzeylere ıslaklık ve kar
export function snowify(m,wetK,snK){snK=snK||1;m.onBeforeCompile=sh=>{sh.uniforms.uSnow=WXU.uSnow;sh.uniforms.uWet=WXU.uWet;
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vUp;').replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 wn_=objectNormal;\n#ifdef USE_INSTANCING\nwn_=mat3(instanceMatrix)*wn_;\n#endif\nvUp=normalize(mat3(modelMatrix)*wn_).y;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vUp;\nuniform float uSnow;\nuniform float uWet;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=1.0-uWet*'+wetK.toFixed(2)+';\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.91,.96),uSnow*'+snK.toFixed(2)+'*smoothstep(.5,.93,vUp));');};m.customProgramCacheKey=()=>'wx'+wetK+'_'+snK;}
[[MAT.asphalt,.38,.62],[MAT.pave,.3,.95],[MAT.grass,.15,1],[MAT.roof,.2,1],[MAT.leaf,.1,.8],[MAT.curb,.25,1],[MAT.stone,.25,1]].forEach(([m,k,n])=>snowify(m,k,n));
export const nightLamp=new THREE.PointLight(0xffd29a,0,44,1.4);scene.add(nightLamp);
// yağmur ve kar parçacıkları
export const RB={x:34,y0:-14,y1:26};export let RAIN=null,SNOW=null,rainN=0,snowN=0;
export function buildPrecip(){if(RAIN){scene.remove(RAIN.m);scene.remove(SNOW.m);}const qn={dusuk:900,orta:2200,yuksek:3800}[settings.q]||2200;rainN=qn;snowN=Math.round(qn*.6);
 const rp=new Float32Array(rainN*6),rd=new Float32Array(rainN*3);for(let i=0;i<rainN;i++){rd[i*3]=randomRange(-RB.x,RB.x);rd[i*3+1]=randomRange(RB.y0,RB.y1);rd[i*3+2]=randomRange(-RB.x,RB.x);}
 const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(rp,3));const rm=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0xb4c4d4,transparent:true,opacity:0,depthWrite:false}));rm.frustumCulled=false;rm.visible=false;scene.add(rm);RAIN={m:rm,p:rp,d:rd};
 const sp=new Float32Array(snowN*3),ph=new Float32Array(snowN);for(let i=0;i<snowN;i++){sp[i*3]=randomRange(-RB.x,RB.x);sp[i*3+1]=randomRange(RB.y0,RB.y1);sp[i*3+2]=randomRange(-RB.x,RB.x);ph[i]=random()*6.28;}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));const st=new THREE.CanvasTexture(cvs(32,32,(c)=>{const g=c.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,32,32);}));
 const sm=new THREE.Points(sg,new THREE.PointsMaterial({map:st,size:.22,transparent:true,opacity:0,depthWrite:false,color:0xffffff}));sm.frustumCulled=false;sm.visible=false;scene.add(sm);SNOW={m:sm,p:sp,ph};}
// bulut katmanı
export const cloudTex=new THREE.CanvasTexture(cvs(512,512,(c,w,h)=>{c.fillStyle='#000';c.fillRect(0,0,w,h);for(let i=0;i<170;i++){const x=random()*w,y=random()*h,r=randomRange(18,70);for(const ox of [-w,0,w])for(const oy of [-h,0,h]){const g=c.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);g.addColorStop(0,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x+ox-r,y+oy-r,r*2,r*2);}}}));cloudTex.wrapS=cloudTex.wrapT=THREE.RepeatWrapping;
export const cloudU={map:{value:cloudTex},off:{value:new THREE.Vector2()},op:{value:.2},col:{value:new THREE.Color(1,1,1)}};
export const clouds=new THREE.Mesh(new THREE.PlaneGeometry(4200,4200),new THREE.ShaderMaterial({uniforms:cloudU,transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide,
 vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform sampler2D map;uniform vec2 off;uniform float op;uniform vec3 col;varying vec2 vU;void main(){float a=texture2D(map,vU*3.+off).r;float b=texture2D(map,vU*5.3-off*1.7).r;float c=smoothstep(.12,.75,a*.7+b*.5);float f=1.-smoothstep(.22,.5,length(vU-.5));gl_FragColor=vec4(col,c*op*f);}'}));
clouds.rotation.x=-Math.PI/2;clouds.position.y=430;clouds.renderOrder=-1;scene.add(clouds);
// gündüz/gece hesabından sonra hava etkisini uygula
export const _gC=new THREE.Color(),_skyBaseT=new THREE.Color(),_skyBaseH=new THREE.Color();
export function wxApplyTime(nk,el,dusk){const c=WX.cloud,f=WX.fog;_gC.set(nk>.5?0x0b0d12:0x7d8791);skyUniforms.top.value.lerp(_gC,Math.min(.9,c*.88*(1-nk*.5)));_gC.set(nk>.5?0x151820:0xaab1b8);skyUniforms.hor.value.lerp(_gC,Math.min(.85,c*.8*(1-nk*.5)));
 sunLight.intensity*=1-.8*c;skyUniforms.sunCol.value.setRGB(1,.9,.7).multiplyScalar(1-c*.95);hemiLight.intensity*=1-.12*c;
 let near=scene.fog.near,far=scene.fog.far;near+=(10-near)*f;far+=(110-far)*f;far*=1-.42*Math.min(1,WX.rain)-.35*WX.snow;near*=1-.5*Math.min(1,WX.rain+WX.snow);scene.fog.near=Math.max(5,near);scene.fog.far=Math.max(60,far);
 _gC.set(nk>.5?0x1d2128:0xb6bdc3);scene.fog.color.lerp(_gC,Math.min(1,Math.max(f,c*.55)));
 cloudU.op.value=.12+.78*c;cloudU.col.value.set(nk>.6?0x2a2f3a:dusk>.3?0xe8b89a:0xffffff).lerp(new THREE.Color(0x8d949b),c*.55*(1-nk));
 PL.hlm&&(PL.hlm.emissiveIntensity+=f*1.2+WX.rain*.6);
 for(const m of [MAT.asphalt,MAT.pave]){m.roughness=(m===MAT.asphalt?.95:.9)-WX.wet*(m===MAT.asphalt?.62:.45);}
 WXU.uWet.value=WX.wet;WXU.uSnow.value=WX.acc;nightLamp.intensity=nk*1.25*(1-.25*f);hemiLight.intensity=Math.max(hemiLight.intensity,.34*nk+hemiLight.intensity*(1-nk));
 WX.baseHemi=hemiLight.intensity;_skyBaseT.copy(skyUniforms.top.value);_skyBaseH.copy(skyUniforms.hor.value);
 const T=WXS[WX.cur];const tmp=Math.round(T.tmp+(nk>.5?-4:Math.max(0,el)*4));byId('wx').textContent=T.i+' '+T.n+' · '+tmp+'°';}
export let lightT=5,ambT=0,lastStepPh=0,lastCar=null,lastInside=null,prevV=0;
export function wxTick(dt){if(!gameStarted)return;
 // durum makinesi
 if(settings.wxOn){WX.tLeft-=dt;if(WX.tLeft<=0)setWeather(WX.next);}else if(WX.cur!=='acik')setWeather('acik');
 const T=WXS[WX.cur];const k=Math.min(1,dt/35);for(const p of ['cloud','rain','snow','fog','storm'])WX[p]+=(T[p]-WX[p])*k;
 WX.wet=Math.max(0,Math.min(1,WX.wet+(WX.rain>.2?dt/18:-dt/200)));WX.acc=Math.max(0,Math.min(1,WX.acc+(WX.snow>.3?dt/70:-dt/320)));WX.popK=1-.5*Math.min(1,WX.rain)-.35*WX.snow;
 const nk=nightK();
 // şimşek
 if(WX.storm>.5){lightT-=dt;if(lightT<=0){lightT=randomRange(5,16);WX.flash=1;soundEffects.thunder(Math.min(1,WX.storm));}}
 if(WX.flash>0){WX.flash=Math.max(0,WX.flash-dt*5);const fl=WX.flash>.5||WX.flash<.2&&WX.flash>.1?WX.flash:WX.flash*.3;hemiLight.intensity=WX.baseHemi+fl*2.6;skyUniforms.top.value.copy(_skyBaseT).lerp(new THREE.Color(.8,.82,.9),fl*.7);skyUniforms.hor.value.copy(_skyBaseH).lerp(new THREE.Color(.9,.9,1),fl*.7);}
 // parçacıklar
 const vis=!player.inside;const cp=camera.position;
 if(RAIN){const ri=Math.min(1.5,WX.rain);RAIN.m.visible=vis&&ri>.03;if(RAIN.m.visible){RAIN.m.material.opacity=Math.min(.55,ri*.45)*(nk>.5?.6:1);const n=Math.floor(rainN*Math.min(1,ri));const p=RAIN.p,d=RAIN.d;const sp=22+ri*6,wx=1.5+WX.storm*4;
   for(let i=0;i<rainN;i++){let y=d[i*3+1]-sp*dt;if(y<RB.y0){y+=RB.y1-RB.y0;d[i*3]=randomRange(-RB.x,RB.x);d[i*3+2]=randomRange(-RB.x,RB.x);}d[i*3+1]=y;const j=i*6;if(i<n){const x=d[i*3]+cp.x,z=d[i*3+2]+cp.z,yy=y+cp.y;p[j]=x;p[j+1]=yy;p[j+2]=z;p[j+3]=x-wx*.045;p[j+4]=yy+.7;p[j+5]=z;}else{p[j+1]=p[j+4]=-999;}}RAIN.m.geometry.attributes.position.needsUpdate=true;}}
 if(SNOW){const si=WX.snow;SNOW.m.visible=vis&&si>.03;if(SNOW.m.visible){SNOW.m.material.opacity=Math.min(.95,si);const p=SNOW.p,ph=SNOW.ph;const tt=performance.now()/1000;SNOW.m.position.set(Math.floor(cp.x),Math.floor(cp.y),Math.floor(cp.z));
   for(let i=0;i<snowN;i++){let y=p[i*3+1]-1.4*dt;if(y<RB.y0){y+=RB.y1-RB.y0;}p[i*3+1]=y;p[i*3]+=Math.sin(tt*.8+ph[i])*dt*.5+WX.storm*dt;p[i*3+2]+=Math.cos(tt*.6+ph[i])*dt*.4;if(p[i*3]>RB.x)p[i*3]-=RB.x*2;if(p[i*3]<-RB.x)p[i*3]+=RB.x*2;if(p[i*3+2]>RB.x)p[i*3+2]-=RB.x*2;if(p[i*3+2]<-RB.x)p[i*3+2]+=RB.x*2;}SNOW.m.geometry.attributes.position.needsUpdate=true;}}
 nightLamp.position.set(player.x,7.5,player.z);cloudU.off.value.x+=dt*(.0015+WX.storm*.004);cloudU.off.value.y+=dt*.0006;clouds.position.x=cp.x;clouds.position.z=cp.z;
 // şemsiyeler
 for(const a of pedestrians){if(WX.rain>.35&&!a.umb&&a.noUmb===undefined){a.noUmb=random()<.3;if(!a.noUmb){const g=new THREE.Group();const top=new THREE.Mesh(PL.umbG||(PL.umbG=new THREE.ConeGeometry(.78,.38,8,1,true)),new THREE.MeshStandardMaterial({color:linearColor(randomPick(['#1f1f22','#7a1f2b','#1f3a6b','#2f5f3f','#5a3a6a','#c9a43a'])),side:THREE.DoubleSide,roughness:.6}));top.position.y=2.45;const st=new THREE.Mesh(PL.umbS||(PL.umbS=new THREE.CylinderGeometry(.015,.015,1.1,4)),MAT.dark);st.position.set(.18,1.9,.1);g.add(top,st);top.castShadow=true;a.m.add(g);a.umb=g;}}
  else if(WX.rain<.15&&(a.umb||a.noUmb!==undefined)){if(a.umb){a.m.remove(a.umb);a.umb=null;}a.noUmb=undefined;}}
 ambientSoundTick(dt,nk);}

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setAmbT(value) { return (ambT = value); }
export function setLastStepPh(value) { return (lastStepPh = value); }
export function setLastCar(value) { return (lastCar = value); }
export function setPrevV(value) { return (prevV = value); }
export function setLastInside(value) { return (lastInside = value); }
