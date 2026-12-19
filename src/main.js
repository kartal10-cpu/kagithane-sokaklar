// Oyunun bütün kodu. Şimdilik tek dosya; bir sonraki adımlarda klasörlere bölünecek.
import './style.css';

{
"use strict";
const $=id=>document.getElementById(id);
// ---------------- RNG / helpers ----------------
let _s=1337;const R=()=>{_s|=0;_s=_s+0x6D2B79F5|0;let t=Math.imul(_s^_s>>>15,1|_s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const rr=(a,b)=>a+R()*(b-a),ri=(a,b)=>Math.floor(rr(a,b+1)),pick=a=>a[Math.floor(R()*a.length)];
const rnd=Math.random,pk=a=>a[Math.floor(rnd()*a.length)];
const C=h=>new THREE.Color(h).convertSRGBToLinear();
const angDiff=(a,b)=>{let d=b-a;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d;};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------------- renderer ----------------
const canvas=$('c');const isTouch='ontouchstart' in window;
const renderer=new THREE.WebGLRenderer({canvas,antialias:!isTouch,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,isTouch?1.3:1.75));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xcfd8e0,180,900);
const camera=new THREE.PerspectiveCamera(58,1,0.25,2500);
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();
const hemi=new THREE.HemisphereLight(0xdfe9f5,0x5a5045,0.75);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1dc,1.6);sun.castShadow=true;sun.shadow.mapSize.set(isTouch?1024:2048,isTouch?1024:2048);
Object.assign(sun.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:5,far:600});sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.04;scene.add(sun,sun.target);
// sky dome
const skyU={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3(0,1,0)},sunCol:{value:new THREE.Color(1,.9,.7)}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(1800,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
 vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 top;uniform vec3 hor;uniform vec3 sunDir;uniform vec3 sunCol;varying vec3 vP;void main(){float h=clamp(vP.y,0.,1.);vec3 c=mix(hor,top,pow(h,.6));float s=max(dot(normalize(vP),normalize(sunDir)),0.);c+=sunCol*(pow(s,600.)*3.+pow(s,8.)*.25);gl_FragColor=vec4(c,1.);}'}));
scene.add(sky);

// ---------------- textures ----------------
function cvs(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c;}
function tex(c,rep){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=8;if(rep)t.repeat.set(rep,rep);return t;}
function noise(ctx,w,h,a,b,n){for(let i=0;i<n;i++){ctx.fillStyle=`rgba(${R()<.5?0:255},${R()<.5?0:255},${R()<.5?0:255},${rr(a,b)})`;ctx.fillRect(R()*w,R()*h,rr(1,3),rr(1,3));}}
const T={};
T.asphalt=tex(cvs(256,256,(c,w,h)=>{c.fillStyle='#3c3c3e';c.fillRect(0,0,w,h);for(let i=0;i<5000;i++){const v=ri(40,90);c.fillStyle=`rgb(${v},${v},${v+2})`;c.fillRect(R()*w,R()*h,rr(1,2.5),rr(1,2.5));}c.strokeStyle='rgba(20,20,20,.5)';for(let i=0;i<6;i++){c.beginPath();c.moveTo(R()*w,R()*h);c.lineTo(R()*w,R()*h);c.stroke();}}));T.asphalt.repeat.set(160,160);
T.pave=tex(cvs(128,128,(c,w,h)=>{c.fillStyle='#b9b2a6';c.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const v=ri(170,200);c.fillStyle=`rgb(${v},${v-6},${v-14})`;c.fillRect(x*32+1,y*32+1,30,30);}noise(c,w,h,.03,.08,600);}));
T.grass=tex(cvs(128,128,(c,w,h)=>{c.fillStyle='#5f7d3e';c.fillRect(0,0,w,h);for(let i=0;i<2500;i++){c.fillStyle=`hsl(${rr(75,105)},${rr(30,50)}%,${rr(22,38)}%)`;c.fillRect(R()*w,R()*h,1,rr(1,4));}}));
T.stone=tex(cvs(128,64,(c,w,h)=>{c.fillStyle='#8f877a';c.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const v=ri(120,160);c.fillStyle=`rgb(${v},${v-8},${v-18})`;c.fillRect(x*32+(y%2)*16+1,y*16+1,30,14);}}));
T.water=tex(cvs(128,128,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#3f6c78');g.addColorStop(1,'#33606c');c.fillStyle=g;c.fillRect(0,0,w,h);c.strokeStyle='rgba(255,255,255,.08)';for(let i=0;i<30;i++){c.beginPath();const x=R()*w,y=R()*h;c.moveTo(x,y);c.quadraticCurveTo(x+8,y-3,x+16,y);c.stroke();}}));
// facades: each texture = 4 window columns x 4 floors
function facade(kind,lit){return cvs(256,256,(c,w,h)=>{const cw=64,ch=64;
 c.fillStyle=lit?'#000':'#fff';c.fillRect(0,0,w,h);
 for(let fy=0;fy<4;fy++)for(let fx=0;fx<4;fx++){const x=fx*cw,y=fy*ch;const on=lit&&R()<.42;const glow=R()<.5?'#ffd28e':'#ffe7bd';
  if(kind==='apt'){if(lit){if(on){c.fillStyle=glow;c.fillRect(x+14,y+12,36,36);}continue;}c.fillStyle='#e8e2d8';c.fillRect(x,y+56,cw,8);c.fillStyle='#3d4148';c.fillRect(x+14,y+12,36,36);c.fillStyle='#9aa4ad';c.fillRect(x+15,y+13,16,34);c.globalAlpha=.25;c.fillStyle='#fff';c.fillRect(x+16,y+14,6,32);c.globalAlpha=1;c.fillStyle='#c9c2b6';c.fillRect(x+31,y+12,2,36);c.fillRect(x+12,y+48,40,4);if(R()<.35){c.fillStyle=pick(['#7a8f6a','#b5603e','#d9cfb0','#6b7f9a']);c.fillRect(x+14,y+12,36,10);}}
  else if(kind==='old'){if(lit){if(on){c.fillStyle=glow;c.fillRect(x+18,y+10,28,40);}continue;}c.fillStyle='#d8cdb9';c.fillRect(x,y+58,cw,6);c.fillStyle='#5b3e2a';c.fillRect(x+14,y+8,36,46);c.fillStyle='#2f3337';c.fillRect(x+18,y+10,28,40);c.fillStyle='#7c5a40';c.fillRect(x+31,y+10,2,40);c.fillRect(x+18,y+28,28,2);c.fillStyle='#6d4a32';c.fillRect(x+8,y+8,6,46);c.fillRect(x+50,y+8,6,46);}
  else if(kind==='tower'){if(lit){if(on){c.fillStyle=glow;c.fillRect(x+2,y+6,60,48);}continue;}const g=c.createLinearGradient(x,y,x+cw,y+ch);g.addColorStop(0,'#5d7891');g.addColorStop(1,'#8fb0c6');c.fillStyle=g;c.fillRect(x+2,y+6,60,48);c.fillStyle='#cfd8de';c.fillRect(x,y,cw,6);c.fillRect(x,y+54,cw,10);c.fillStyle='rgba(255,255,255,.18)';c.fillRect(x+4,y+8,10,44);}
  else if(kind==='ware'){if(lit)continue;c.fillStyle='#fff';c.fillRect(x,y,cw,ch);c.fillStyle='rgba(0,0,0,.12)';for(let k=0;k<8;k++)c.fillRect(x+k*8,y,3,ch);if(fy===0&&fx%2===0){c.fillStyle='#3a3f45';c.fillRect(x+12,y+20,40,14);}}
  else if(kind==='house'){if(lit){if(on){c.fillStyle=glow;c.fillRect(x+20,y+14,24,30);}continue;}c.fillStyle='#fff';c.fillRect(x,y,cw,ch);c.fillStyle='#f0ebe0';c.fillRect(x+16,y+10,32,38);c.fillStyle='#394047';c.fillRect(x+20,y+14,24,30);c.fillStyle='#5a7a54';c.fillRect(x+12,y+12,6,34);c.fillRect(x+46,y+12,6,34);}
 }
 if(!lit)noise(c,w,h,.02,.06,800);});}
const FAC={};for(const k of ['apt','old','tower','ware','house']){FAC[k]=new THREE.MeshStandardMaterial({map:tex(facade(k,false)),emissiveMap:tex(facade(k,true)),emissive:new THREE.Color(0xffc477),emissiveIntensity:0,vertexColors:true,roughness:k==='tower'?.35:.9,metalness:k==='tower'?.35:0});}
const MAT={
 asphalt:new THREE.MeshStandardMaterial({map:T.asphalt,roughness:.95}),
 pave:new THREE.MeshStandardMaterial({map:T.pave,roughness:.9}),
 grass:new THREE.MeshStandardMaterial({map:T.grass,roughness:1}),
 stone:new THREE.MeshStandardMaterial({map:T.stone,roughness:.9}),
 water:new THREE.MeshStandardMaterial({map:T.water,roughness:.15,metalness:.2,color:0xb8d0d8}),
 roof:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}),
 white:new THREE.MeshStandardMaterial({color:0xf2f0ea,roughness:.7}),
 line:new THREE.MeshBasicMaterial({color:0xe9e4d6}),
 yline:new THREE.MeshBasicMaterial({color:0xe2b437}),
 curb:new THREE.MeshStandardMaterial({color:0xcbc6bc,roughness:.8}),
 dark:new THREE.MeshStandardMaterial({color:0x2a2c2f,roughness:.6}),
 metal:new THREE.MeshStandardMaterial({color:0x5c6166,roughness:.4,metalness:.6}),
 glass:new THREE.MeshStandardMaterial({color:0x2c3a44,roughness:.1,metalness:.5,emissive:new THREE.Color(0xffd9a0),emissiveIntensity:0}),
 lamp:new THREE.MeshBasicMaterial({color:0x8a8070}),
 trunk:new THREE.MeshStandardMaterial({color:0x5a4434,roughness:1}),
 leaf:new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9}),
};T.pave.repeat.set(1,1);

// ---------------- geometry builder ----------------
class GB{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];}
 quad(a,b,c,d,nrm,uv,col){// a,b,c,d CCW seen from front
  const P=this.p,N=this.n,U=this.u,Cc=this.c;for(const v of [a,b,c,a,c,d])P.push(v[0],v[1],v[2]);for(let i=0;i<6;i++){N.push(nrm[0],nrm[1],nrm[2]);Cc.push(col.r,col.g,col.b);}const [u0,v0,u1,v1]=uv;U.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1);}
 box(x0,y0,z0,x1,y1,z1,col,uvm,top){// walls + optional top; uvm: units per u/v (window units)
  const uw=uvm||0,c=col;const W=x1-x0,D=z1-z0,H=y1-y0;const fu=l=>uw?l/uw[0]:1,fv=uw?H/uw[1]:1,vb=uw?(y0-uw[2])/uw[1]:0;
  this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],[0,vb,fu(W),vb+fv],c);
  this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],[0,vb,fu(W),vb+fv],c);
  this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],[0,vb,fu(D),vb+fv],c);
  this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],[0,vb,fu(D),vb+fv],c);
  if(top!==false)this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],top==='uv'?[0,0,W/4,D/4]:[.01,.99,.02,.99],c);}
 mesh(mat,shadow){if(!this.p.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);m.castShadow=shadow!==false;m.receiveShadow=true;return m;}}
const W1=new THREE.Color(1,1,1);

// ---------------- city layout ----------------
const MX=[-800,-470,-150,170,480,800],MZ=[-800,-490,-170,150,470,800];
const DMAP=[['site','site','bahce','bahce','sanayi'],['site','carsi','carsi','bahce','sanayi'],['dere','dere','plaza','kuyulu','sanayi'],['dere','dere','carsi','kuyulu','ihlamur'],['park','dere','kuyulu','ihlamur','ihlamur']];
const DI={carsi:{n:'Çarşı',sp:85,kind:'apt',fl:[3,5]},plaza:{n:'Çarşı',kind:'plaza'},dere:{n:'Dereboyu',sp:92,kind:'old',fl:[2,4]},kuyulu:{n:'Kuyulu',sp:72,kind:'apt',fl:[4,6]},ihlamur:{n:'Ihlamurlu',sp:82,kind:'apt',fl:[5,8]},sanayi:{n:'Sanayi',sp:135,kind:'ware',fl:[1,2]},site:{n:'Yenikent',sp:160,kind:'tower',fl:[12,22]},bahce:{n:'Gülbahçe',sp:105,kind:'house',fl:[2,3]},park:{n:'Gülbahçe',kind:'park'}};
const RX=-330; // dere (creek) x
const MAINW=15,LOCW=8,SW=3.2;
const STREETS=['Gül','Menekşe','Lale','Kiraz','Ayva','Dut','Kuyu','Fırın','Kalaycı','Tulumba','Yasemin','Papatya','Çeşme','Bakır','Hamam','Arı','Kumru','Serçe','Bülbül','Leylek','Çam','Söğüt','Kavak','Zeytin','İncir','Nar','Badem','Fındık','Ceviz','Defne','Mimoza','Nergis','Sümbül','Karanfil','Akasya','Erik','Elma','Armut','Kestane','Hurma','Turna','Martı','Kırlangıç','Güvercin','Saka','İskele','Değirmen','Bostan','Pınar','Yıldız','Ay','Güneş','Bulut','Rüzgâr','Şimşek','Gelincik','Lavanta','Mercan','İnci','Sedef','Kehribar','Çınar','Meşe','Ardıç','Ladin','Sarmaşık','Hanımeli','Begonya','Zambak','Orkide','Kamelya','Ebru','Tezhip','Hat','Ney','Saz','Bağlama','Kemençe','Ud','Kanun','Dümbelek'];
const MAINX_N=['Gökkuşağı Bulvarı','Değirmen Caddesi','Çınar Caddesi','Pazar Caddesi','Fabrika Caddesi','Bostan Caddesi'],MAINZ_N=['Kuzey Yolu','Yenikent Bulvarı','Kervan Caddesi','Dere Caddesi','Ihlamur Caddesi','Güney Yolu'];
const ROADS=[];// {v:true/false, c (const coord), a,b (range), w, name, main}
const dOf=(x,z)=>{let i=0,j=0;for(let k=0;k<5;k++){if(x>=MX[k])i=k;if(z>=MZ[k])j=k;}return DMAP[j][i];};
function genRoads(){let si=0;const sn=()=>STREETS[(si++)%STREETS.length]+' Sokak';
 MX.forEach((x,k)=>ROADS.push({v:true,c:x,a:-800,b:800,w:MAINW,name:MAINX_N[k],main:true}));
 MZ.forEach((z,k)=>ROADS.push({v:false,c:z,a:-800,b:800,w:MAINW,name:MAINZ_N[k],main:true}));
 for(let j=0;j<5;j++)for(let i=0;i<5;i++){const d=DI[DMAP[j][i]];if(!d.sp)continue;const x0=MX[i],x1=MX[i+1],z0=MZ[j],z1=MZ[j+1];
  const spx=d.sp*rr(.9,1.15),spz=d.sp*rr(.9,1.15);
  for(let x=x0+spx*rr(.8,1.1);x<x1-spx*.55;x+=spx*rr(.85,1.2)){if(Math.abs(x-RX)<34&&z1>MZ[2]+1)continue;const cut=R()<.18&&d.kind!=='tower';const zm=(z0+z1)/2+rr(-15,15);
   if(cut){ROADS.push({v:true,c:x,a:z0,b:zm,w:LOCW,name:sn()});}else ROADS.push({v:true,c:x,a:z0,b:z1,w:LOCW,name:sn()});}
  for(let z=z0+spz*rr(.8,1.1);z<z1-spz*.55;z+=spz*rr(.85,1.2)){ROADS.push({v:false,c:z,a:x0,b:x1,w:LOCW,name:sn()});}}}
genRoads();
// intersection nodes & edges (for traffic / pedestrians)
const NODES=new Map(),EDGES=[];const nk=(x,z)=>Math.round(x)+','+Math.round(z);
function node(x,z){const k=nk(x,z);if(!NODES.has(k))NODES.set(k,{k,x,z,e:[]});return NODES.get(k);}
function genGraph(){for(const r of ROADS){const pts=[r.a,r.b];for(const o of ROADS){if(o.v===r.v)continue;if(o.c>=r.a-0.5&&o.c<=r.b+0.5&&r.c>=o.a-0.5&&r.c<=o.b+0.5)pts.push(o.c);}
 const u=[...new Set(pts.map(p=>Math.round(p*10)/10))].sort((a,b)=>a-b);for(let i=0;i<u.length-1;i++){if(u[i+1]-u[i]<4)continue;const A=r.v?node(r.c,u[i]):node(u[i],r.c),B=r.v?node(r.c,u[i+1]):node(u[i+1],r.c);const e={A,B,r,len:u[i+1]-u[i],i:EDGES.length};EDGES.push(e);A.e.push(e);B.e.push(e);}}}
genGraph();
// blocks
const BLOCKS=[];
function genBlocks(){for(let j=0;j<5;j++)for(let i=0;i<5;i++){const dk=DMAP[j][i];const x0=MX[i],x1=MX[i+1],z0=MZ[j],z1=MZ[j+1];
 const vs=ROADS.filter(r=>r.v&&r.c>x0&&r.c<x1&&!(r.b<=z0||r.a>=z1));const hs=ROADS.filter(r=>!r.v&&r.c>z0&&r.c<z1&&r.a<=x0+1&&r.b>=x1-1);
 const zs=[{c:z0,w:MAINW},...hs.map(h=>({c:h.c,w:h.w})),{c:z1,w:MAINW}].sort((a,b)=>a.c-b.c);
 for(let b=0;b<zs.length-1;b++){const za=zs[b],zb=zs[b+1];const vv=vs.filter(v=>v.a<(za.c+zb.c)/2&&v.b>(za.c+zb.c)/2);const xs=[{c:x0,w:MAINW},...vv.map(v=>({c:v.c,w:v.w})),{c:x1,w:MAINW}].sort((a,b)=>a.c-b.c);
  for(let a=0;a<xs.length-1;a++){const r={x0:xs[a].c+xs[a].w/2,x1:xs[a+1].c-xs[a+1].w/2,z0:za.c+za.w/2,z1:zb.c-zb.w/2,d:dk,ci:i,cj:j};
   if(RX>r.x0&&RX<r.x1&&r.z0>MZ[2]){BLOCKS.push({...r,x1:RX-10,river:'e'});BLOCKS.push({...r,x0:RX+10,river:'w'});}else BLOCKS.push(r);}}}}
genBlocks();

// ---------------- businesses ----------------
const BIZ_TYPES={bakkal:{lab:'Bakkal',col:'#c0392b',int:'market'},market:{lab:'Market',col:'#d35400',int:'market'},berber:{lab:'Berber',col:'#2c6fbb',int:'berber'},kahve:{lab:'Kahvehane',col:'#7b4a26',int:'kahve'},kafe:{lab:'Kafe',col:'#3d7a5a',int:'kafe'},restoran:{lab:'Lokanta',col:'#a8322d',int:'kafe'},tamir:{lab:'Oto Tamir',col:'#34495e',int:'tamir'},benzin:{lab:'Benzinlik',col:'#e67e22',int:'market'},firin:{lab:'Fırın',col:'#b9770e',int:'firin'},eczane:{lab:'Eczane',col:'#1e8449',int:'eczane'},galeri:{lab:'Oto Galeri',col:'#222',int:'galeri'},parca:{lab:'Yedek Parça',col:'#5d6d7e',int:'dukkan'},dukkan:{lab:'Dükkân',col:'#6c5b4b',int:'dukkan'},saglik:{lab:'Sağlık Merkezi',col:'#c0392b',int:'saglik'},ofis:{lab:'Ofis',col:'#1b2631',int:'ofis'},depo:{lab:'Depo',col:'#4d4d4d',int:'depo'}};
const BIZ=[// id,name,type,district,(story)
 ['sukru',"Şükrü'nün Bakkalı",'bakkal','kuyulu'],['yildiz','Yıldız Bakkal','bakkal','ihlamur'],['kosebasi','Köşebaşı Bakkal','bakkal','bahce'],['derebakkal','Dere Bakkal','bakkal','dere'],
 ['ucuzcu','Ucuzcu Market','market','carsi'],['mahmarket','Mahalle Market','market','ihlamur'],['kentmarket','Kent Market','market','site'],
 ['yasar','Berber Yaşar','berber','carsi'],['makas','Makas Kuaför','berber','ihlamur'],['ustaberber','Usta Berber','berber','dere'],
 ['cinaralti','Çınaraltı Kahvesi','kahve','dere'],['emekli','Emekliler Kahvesi','kahve','kuyulu'],
 ['kose','Köşe Kafe','kafe','carsi'],['dem','Dem Kafe','kafe','site'],
 ['lezzet','Lezzet Lokantası','restoran','carsi'],['durumcu','Dürümcü Hasan','restoran','kuyulu'],['pide','Karadeniz Pide','restoran','ihlamur'],['balikci','Balıkçı Rıfat','restoran','dere'],
 ['kemal','Kemal Usta Oto','tamir','sanayi'],['demir','Demir Oto','tamir','sanayi'],['lastik','Hızlı Lastik','tamir','sanayi'],['parca','Usta Yedek Parça','parca','sanayi'],['galeri','Kent Oto Galeri','galeri','sanayi'],
 ['tasfirin','Taş Fırın','firin','kuyulu'],['sicakfirin','Sıcak Fırın','firin','carsi'],['sifa','Şifa Eczanesi','eczane','carsi'],['dereecz','Dere Eczanesi','eczane','dere'],
 ['saglik','Aile Sağlığı Merkezi','saglik','carsi'],['ferhat','Ferhat İnşaat','ofis','site'],['depo','Yıldırım Lojistik Deposu','depo','sanayi'],
 ['kirtasiye','Kalem Kırtasiye','dukkan','carsi'],['terzi','Terzi Nuri','dukkan','dere'],['manav','Bereket Manav','dukkan','kuyulu'],['tel','Hat İletişim','dukkan','carsi'],['cicek','Papatya Çiçekçi','dukkan','ihlamur'],['kasap','Kasap Necmi','dukkan','kuyulu'],['nalbur','Demirci Nalbur','dukkan','dere'],['tekel','Gece Tekel','dukkan','ihlamur'],['ayakkabi','Adım Ayakkabı','dukkan','carsi'],['kuyumcu','Altın Kuyumcu','dukkan','carsi']];

// ---------------- city build ----------------
const BLD=[];const LOTS=[];const SHOPS=[];const COLG={};const CG=32;const cgk=(x,z)=>Math.floor(x/CG)+','+Math.floor(z/CG);
function addCol(o){for(let gx=Math.floor((o.x0-1)/CG);gx<=Math.floor((o.x1+1)/CG);gx++)for(let gz=Math.floor((o.z0-1)/CG);gz<=Math.floor((o.z1+1)/CG);gz++){const k=gx+','+gz;(COLG[k]||(COLG[k]=[])).push(o);}}
const PALS={apt:['#e9dcc6','#dcc7a8','#d7b9a0','#e6d2b5','#cfd3cf','#e8c9a8','#d6c2b0','#efe4d0','#c9b59b','#e2b99a','#d8d0bd','#bfc9c4'],old:['#d9c2a0','#c8a77f','#b88a65','#e0cfae','#a97c5c','#cdb99a'],tower:['#e8eef2','#dfe6ea','#f2f2f2','#d5dde2'],ware:['#9aa3a8','#b4b1a7','#8f9a8f','#a49582','#bfc4c6','#7f8c8d'],house:['#f1e7d4','#e8d5b5','#f4efe3','#dfc8a7','#e9d8c2','#f0d9c4']};
function lotsForBlock(b){const W=b.x1-b.x0-2*SW,D=b.z1-b.z0-2*SW;const x0=b.x0+SW,x1=b.x1-SW,z0=b.z0+SW,z1=b.z1-SW;const di=DI[b.d];const L=[];if(W<8||D<8)return L;
 const kind=di.kind;
 if(kind==='apt'||kind==='old'){const dp=Math.min(rr(11,15),D/2-2.5,W/2-2.5);if(W<26||D<26||dp<7){L.push({x0,z0,x1,z1,face:pick(['n','s']),corner:true});return L;}
  const row=(axis,from,to,fixed0,fixed1,face)=>{let p=from;while(p<to-4){let w=rr(9,17);if(to-p-w<8)w=to-p;const r=axis==='x'?{x0:p,x1:p+w,z0:fixed0,z1:fixed1}:{x0:fixed0,x1:fixed1,z0:p,z1:p+w};r.face=face;r.corner=(p===from||p+w>=to-0.01);L.push(r);p+=w;}};
  row('x',x0,x1,z0,z0+dp,'n');row('x',x0,x1,z1-dp,z1,'s');row('z',z0+dp,z1-dp,x0,x0+dp,'w');row('z',z0+dp,z1-dp,x1-dp,x1,'e');L.court={x0:x0+dp,x1:x1-dp,z0:z0+dp,z1:z1-dp};}
 else if(kind==='tower'){const n=Math.max(1,Math.floor(W/48)),m=Math.max(1,Math.floor(D/48));const cw=W/n,cd=D/m;for(let a=0;a<n;a++)for(let c=0;c<m;c++){const s=Math.min(cw,cd)*rr(.42,.55);const cx=x0+cw*(a+.5),cz=z0+cd*(c+.5);L.push({x0:cx-s/2,x1:cx+s/2,z0:cz-s/2,z1:cz+s/2,face:c===0?'n':'s',tower:true});}}
 else if(kind==='ware'){const n=W>60?2:1,m=D>60?2:1;const cw=W/n,cd=D/m;for(let a=0;a<n;a++)for(let c=0;c<m;c++){const pad=rr(2,6);L.push({x0:x0+cw*a+pad,x1:x0+cw*(a+1)-pad,z0:z0+cd*c+pad,z1:z0+cd*c+Math.min(cd-pad,rr(16,26)),face:c===0?'n':'s',ware:true});if(c===1){const l=L[L.length-1];l.z0=z1-(l.z1-l.z0)-pad;l.z1=z1-pad;}}}
 else if(kind==='house'){const n=Math.max(1,Math.floor(W/19)),m=Math.max(1,Math.floor(D/19));const cw=W/n,cd=D/m;for(let a=0;a<n;a++)for(let c=0;c<m;c++){if(m>2&&c>0&&c<m-1&&a>0&&a<n-1)continue;const s=rr(8.5,11);const cx=x0+cw*(a+.5),cz=z0+cd*(c+.5);L.push({x0:cx-s/2,x1:cx+s/2,z0:cz-s/2,z1:cz+s/2,face:c===0?'n':c===m-1?'s':a===0?'w':'e',house:true,lot:{x0:x0+cw*a,x1:x0+cw*(a+1),z0:z0+cd*c,z1:z0+cd*(c+1)}});}}
 return L;}
const TREES=[],LAMPS=[],BENCHES=[],DECOR=[];
function buildCity(){
 // ground
 window.__cam=camera;const g0=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000),MAT.grass);T.grass.repeat.set(400,400);g0.rotation.x=-Math.PI/2;g0.position.y=-0.05;g0.receiveShadow=true;scene.add(g0);
 const ga=new THREE.Mesh(new THREE.PlaneGeometry(1640,1640),MAT.asphalt);ga.rotation.x=-Math.PI/2;ga.position.y=0;ga.receiveShadow=true;scene.add(ga);
 const side=new GB(),grassG=new GB(),curb=new GB(),lines=new GB(),yl=new GB(),stoneG=new GB(),waterG=new GB();
 for(const b of BLOCKS){const di=DI[b.d];
  // sidewalk slab (pavement)
  side.box(b.x0,0,b.z0,b.x1,0.16,b.z1,W1,null,false);side.quad([b.x0,.16,b.z1],[b.x1,.16,b.z1],[b.x1,.16,b.z0],[b.x0,.16,b.z0],[0,1,0],[b.x0/3.2,b.z0/3.2,b.x1/3.2,b.z1/3.2],W1);
  curb.box(b.x0-.12,0,b.z0-.12,b.x1+.12,.17,b.z0+.12,W1);curb.box(b.x0-.12,0,b.z1-.12,b.x1+.12,.17,b.z1+.12,W1);curb.box(b.x0-.12,0,b.z0,b.x0+.12,.17,b.z1,W1);curb.box(b.x1-.12,0,b.z0,b.x1+.12,.17,b.z1,W1);
  if(b.river){const rx0=b.river==='e'?b.x1:RX-10,rx1=b.river==='e'?RX+10:b.x0;}
  if(di.kind==='plaza'){buildPlaza(b,side,grassG);continue;}
  if(di.kind==='park'){buildPark(b,grassG);continue;}
  const lots=lotsForBlock(b);if(lots.court&&lots.court.x1-lots.court.x0>8&&lots.court.z1-lots.court.z0>8){const c=lots.court;grassG.quad([c.x0+1,.18,c.z1-1],[c.x1-1,.18,c.z1-1],[c.x1-1,.18,c.z0+1],[c.x0+1,.18,c.z0+1],[0,1,0],[0,0,(c.x1-c.x0)/4,(c.z1-c.z0)/4],W1);for(let k=0;k<Math.min(5,(c.x1-c.x0)*(c.z1-c.z0)/220);k++)TREES.push([rr(c.x0+3,c.x1-3),rr(c.z0+3,c.z1-3),rr(.8,1.2)]);}
  for(const l of lots){l.d=b.d;l.block=b;LOTS.push(l);}
  // street trees & lamps along block edges
  const per=[[b.x0,b.z0,b.x1,b.z0,'n'],[b.x0,b.z1,b.x1,b.z1,'s'],[b.x0,b.z0,b.x0,b.z1,'w'],[b.x1,b.z0,b.x1,b.z1,'e']];
  for(const [ax,az,bx,bz,f] of per){const len=Math.hypot(bx-ax,bz-az);const nx=f==='w'?1:f==='e'?-1:0,nz=f==='n'?1:f==='s'?-1:0;for(let s=8;s<len-6;s+=rr(14,22)){const t=s/len;const x=ax+(bx-ax)*t+nx*0.9,z=az+(bz-az)*t+nz*0.9;if(R()<(di.kind==='ware'?.15:di.kind==='tower'?.8:.45))TREES.push([x,z,rr(.7,1)]);}for(let s=12;s<len-6;s+=34)LAMPS.push([ax+(bx-ax)*s/len+nx*0.5,az+(bz-az)*s/len+nz*0.5,f]);}}
 // river (dere): water + stone banks + railings
 {const z0=MZ[2]+MAINW/2,z1=820;const hs=ROADS.filter(r=>!r.v&&r.a<RX&&r.b>RX&&r.c>MZ[2]-1).map(r=>r).sort((a,b)=>a.c-b.c);let zs=[z0];for(const h of hs){if(h.c<=z0)continue;zs.push(h.c-h.w/2,h.c+h.w/2);}zs.push(z1);
  for(let k=0;k<zs.length-1;k+=2){const a=zs[k],b=zs[k+1];if(b-a<1)continue;waterG.quad([RX-7,.02,b],[RX+7,.02,b],[RX+7,.02,a],[RX-7,.02,a],[0,1,0],[0,a/14,1,b/14],W1);stoneG.box(RX-10,0,a,RX-7,.5,b,W1,null);stoneG.box(RX+7,0,a,RX+10,.5,b,W1,null);
   for(let z=a+2;z<b-1;z+=2.5){DECOR.push(['rail',RX-8.5,z]);DECOR.push(['rail',RX+8.5,z]);}PL.riverSeg=(PL.riverSeg||[]).concat([[a,b]]);}
  // bridges: low parapets
  for(const h of hs){stoneG.box(RX-10,.16,h.c-h.w/2-.5,RX+10,1.1,h.c-h.w/2,W1);stoneG.box(RX-10,.16,h.c+h.w/2,RX+10,1.1,h.c+h.w/2+.5,W1);}}
 // road markings
 for(const r of ROADS){const L=r.b-r.a;if(r.main){for(let s=r.a+4;s<r.b-4;s+=1){}const g=yl;const w=.22;if(r.v){g.quad([r.c-.35,.03,r.b],[r.c-.35+w,.03,r.b],[r.c-.35+w,.03,r.a],[r.c-.35,.03,r.a],[0,1,0],[0,0,1,1],W1);g.quad([r.c+.13,.03,r.b],[r.c+.13+w,.03,r.b],[r.c+.13+w,.03,r.a],[r.c+.13,.03,r.a],[0,1,0],[0,0,1,1],W1);}else{g.quad([r.a,.03,r.c+.35],[r.b,.03,r.c+.35],[r.b,.03,r.c+.35-w],[r.a,.03,r.c+.35-w],[0,1,0],[0,0,1,1],W1);g.quad([r.a,.03,r.c-.13],[r.b,.03,r.c-.13],[r.b,.03,r.c-.13-w],[r.a,.03,r.c-.13-w],[0,1,0],[0,0,1,1],W1);}
   for(const off of [-3.7,3.7])for(let s=r.a+3;s<r.b-3;s+=9){if(r.v)lines.quad([r.c+off-.08,.03,s+3.5],[r.c+off+.08,.03,s+3.5],[r.c+off+.08,.03,s],[r.c+off-.08,.03,s],[0,1,0],[0,0,1,1],W1);else lines.quad([s,.03,r.c+off+.08],[s+3.5,.03,r.c+off+.08],[s+3.5,.03,r.c+off-.08],[s,.03,r.c+off-.08],[0,1,0],[0,0,1,1],W1);}}
  else{for(let s=r.a+3;s<r.b-3;s+=6){if(r.v)lines.quad([r.c-.07,.03,s+2.5],[r.c+.07,.03,s+2.5],[r.c+.07,.03,s],[r.c-.07,.03,s],[0,1,0],[0,0,1,1],W1);else lines.quad([s,.03,r.c+.07],[s+2.5,.03,r.c+.07],[s+2.5,.03,r.c-.07],[s,.03,r.c-.07],[0,1,0],[0,0,1,1],W1);}}}
 // crosswalks at intersections (zebra on each approach)
 for(const n of NODES.values()){const rs=n.e.map(e=>e.r);const vr=rs.find(r=>r.v),hr=rs.find(r=>!r.v);if(!vr||!hr)continue;const hw=hr.w/2,vw=vr.w/2;
  for(const sgn of [-1,1]){const zc=n.z+sgn*(hw+2.2);if(zc>vr.a&&zc<vr.b)for(let x=-vw+.6;x<vw-.6;x+=1.1)lines.quad([n.x+x,.035,zc+1.4],[n.x+x+.55,.035,zc+1.4],[n.x+x+.55,.035,zc-1.4],[n.x+x,.035,zc-1.4],[0,1,0],[0,0,1,1],W1);
   const xc=n.x+sgn*(vw+2.2);if(xc>hr.a&&xc<hr.b)for(let z=-hw+.6;z<hw-.6;z+=1.1)lines.quad([xc-1.4,.035,n.z+z+.55],[xc+1.4,.035,n.z+z+.55],[xc+1.4,.035,n.z+z],[xc-1.4,.035,n.z+z],[0,1,0],[0,0,1,1],W1);}}
 const add=(g,m,sh)=>{const mm=g.mesh(m,sh);if(mm)scene.add(mm);return mm;};
 add(side,MAT.pave,false).receiveShadow=true;add(grassG,MAT.grass,false);add(curb,MAT.curb,false);add(lines,MAT.line,false);add(yl,MAT.yline,false);add(stoneG,MAT.stone);add(waterG,MAT.water,false);
 placeBusinesses();buildBuildings();buildProps();}
const PL={};
function buildPlaza(b,side,grassG){// Çarşı Meydanı: belediye, cami, park, fountain
 const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;PL.plaza={x:cx,z:cz,b};
 const pg=new GB();pg.quad([b.x0+6,.2,b.z1-6],[b.x1-6,.2,b.z1-6],[b.x1-6,.2,b.z0+6],[b.x0+6,.2,b.z0+6],[0,1,0],[0,0,(b.x1-b.x0)/3,(b.z1-b.z0)/3],W1);const pm=pg.mesh(MAT.stone,false);scene.add(pm);
 for(const [x0,z0,x1,z1] of [[b.x0+30,cz+25,cx-25,b.z1-30],[cx+25,cz+25,b.x1-30,b.z1-30]]){grassG.quad([x0,.22,z1],[x1,.22,z1],[x1,.22,z0],[x0,.22,z0],[0,1,0],[0,0,(x1-x0)/4,(z1-z0)/4],W1);for(let k=0;k<14;k++)TREES.push([rr(x0+3,x1-3),rr(z0+3,z1-3),rr(.9,1.4)]);}
 // belediye (north side) & cami (east side) registered as special buildings
 SPECIAL.push({type:'belediye',x0:cx-38,x1:cx+38,z0:b.z0+12,z1:b.z0+40});SPECIAL.push({type:'cami',x0:b.x1-70,x1:b.x1-26,z0:cz-22,z1:cz+22});
 DECOR.push(['fountain',cx,cz]);for(let a=0;a<8;a++)BENCHES.push([cx+Math.cos(a/8*6.28)*16,cz+Math.sin(a/8*6.28)*16,a/8*6.28+Math.PI/2]);
 PL.busStop={x:cx-60,z:b.z1+2};}
function buildPark(b,grassG){const x0=b.x0+SW,x1=b.x1-SW,z0=b.z0+SW,z1=b.z1-SW;grassG.quad([x0,.2,z1],[x1,.2,z1],[x1,.2,z0],[x0,.2,z0],[0,1,0],[0,0,(x1-x0)/4,(z1-z0)/4],W1);
 const cx=(x0+x1)/2,cz=(z0+z1)/2;PL.park={x:cx,z:cz};DECOR.push(['pond',cx,cz]);for(let k=0;k<160;k++){const x=rr(x0+4,x1-4),z=rr(z0+4,z1-4);if(Math.hypot(x-cx,z-cz)<34)continue;TREES.push([x,z,rr(.9,1.6)]);}
 for(let a=0;a<12;a++)BENCHES.push([cx+Math.cos(a/12*6.28)*40,cz+Math.sin(a/12*6.28)*40,a/12*6.28+Math.PI/2]);DECOR.push(['play',cx+70,cz-60]);}
const SPECIAL=[];
function frontOf(l){const cx=(l.x0+l.x1)/2,cz=(l.z0+l.z1)/2;switch(l.face){case 'n':return {x:cx,z:l.z0,nx:0,nz:-1,w:l.x1-l.x0};case 's':return {x:cx,z:l.z1,nx:0,nz:1,w:l.x1-l.x0};case 'w':return {x:l.x0,z:cz,nx:-1,nz:0,w:l.z1-l.z0};default:return {x:l.x1,z:cz,nx:1,nz:0,w:l.z1-l.z0};}}
function placeBusinesses(){
 const pref={sukru:[60,560],cinaralti:[RX+30,330],kose:[30,-230],yasar:[-120,-230],kemal:[620,-40],demir:[640,40],depo:[760,-700],ferhat:[-600,-600],saglik:[-60,40],galeri:[600,-300],parca:[650,-420],home:[300,420]};
 const free=LOTS.filter(l=>frontOf(l).w>=8);
 const used=new Set();const placed=[];
 const choose=(id,type,dist,near)=>{let best=null,bs=1e9;for(const l of free){if(used.has(l))continue;if(l.d!==dist&&!(dist==='carsi'&&l.d==='carsi'))continue;const f=frontOf(l);if(type==='benzin'&&!l.corner)continue;
  let s=near?Math.hypot(f.x-near[0],f.z-near[1]):rr(0,400);for(const p of placed){const d=Math.hypot(p.x-f.x,p.z-f.z);if(d<14)s+=1000;if(p.type===type&&d<160)s+=500;}if(type==='bakkal'&&l.corner)s-=60;if(s<bs){bs=s;best=l;}}return best;};
 for(const [id,name,type,dist] of BIZ){const l=choose(id,type,dist,pref[id]);if(!l)continue;used.add(l);const f=frontOf(l);const S={id,name,type,lab:BIZ_TYPES[type].lab,col:BIZ_TYPES[type].col,int:BIZ_TYPES[type].int,lot:l,x:f.x+f.nx*1.6,z:f.z+f.nz*1.6,fx:f.x,fz:f.z,nx:f.nx,nz:f.nz,d:dist};l.shop=S;SHOPS.push(S);placed.push({x:f.x,z:f.z,type});}
 // player's home (Lale Apartmanı) in Kuyulu
 {let best=null,bs=1e9;for(const l of free){if(used.has(l)||l.d!=='kuyulu')continue;const f=frontOf(l);const s=Math.hypot(f.x-pref.home[0],f.z-pref.home[1]);if(s<bs){bs=s;best=l;}}used.add(best);const f=frontOf(best);best.home=true;PL.home={lot:best,x:f.x+f.nx*1.6,z:f.z+f.nz*1.6,fx:f.x,fz:f.z,nx:f.nx,nz:f.nz,name:'Lale Apartmanı No:7'};}
 // gas stations: 2 corner lots on main roads
 const gs=[['Yol Akaryakıt',[-200,200]],['Kent Petrol',[300,-160]]];for(const [n,near] of gs){let bb=null,bs=1e9;for(const b of BLOCKS){const di=DI[b.d];if(!di.sp||di.kind==='tower'||b.x1-b.x0<40||b.z1-b.z0<34)continue;const s=Math.hypot(b.x0-near[0],b.z0-near[1]);if(s<bs){bs=s;bb=b;}}if(!bb)continue;const g={x0:bb.x0+SW,z0:bb.z0+SW,x1:bb.x0+SW+24,z1:bb.z0+SW+18};for(let i=LOTS.length-1;i>=0;i--){const l=LOTS[i];if(l.x0<g.x1&&l.x1>g.x0&&l.z0<g.z1&&l.z1>g.z0){if(l.shop){const k=SHOPS.indexOf(l.shop);if(k>=0)SHOPS.splice(k,1);}LOTS.splice(i,1);}}const best=Object.assign(g,{face:'n',corner:true,gas:true,d:bb.d,block:bb});LOTS.push(best);used.add(best);const f=frontOf(best);const S={id:'gas'+SHOPS.length,name:n,type:'benzin',lab:'Benzinlik',col:'#e67e22',int:'market',lot:best,x:f.x+f.nx*1.6,z:f.z+f.nz*1.6,fx:f.x,fz:f.z,nx:f.nx,nz:f.nz,d:best.d};best.shop=S;SHOPS.push(S);}
 // bus stop for intro: Dereboyu south main road
 PL.busStopDere={x:RX+40,z:MZ[5]-MAINW/2-1.5};}
const SHOPCOL={};
function buildBuildings(){const G={apt:new GB(),old:new GB(),tower:new GB(),ware:new GB(),house:new GB()};const roofG=new GB(),dark=new GB(),glass=new GB(),white=new GB(),awn=new GB(),metal=new GB();
 const FH=3.1;
 for(const l of LOTS){if(l.gas){buildGas(l,white,metal);continue;}const di=DI[l.d];let kind=di.kind;let fl=ri(di.fl[0],di.fl[1]);if(l.house)kind='house';if(l.shop&&l.shop.type==='depo'){kind='ware';fl=2;}if(l.shop&&l.shop.type==='ofis'){kind='tower';fl=24;}
  if(l.d==='carsi'&&R()<.25)fl+=1;if(kind==='apt'&&l.corner&&R()<.4)fl+=1;
  const h=kind==='ware'?rr(6,9):fl*FH+(kind==='house'?.5:0);const inset=kind==='apt'||kind==='old'?0:0;
  const x0=l.x0+inset,x1=l.x1-inset,z0=l.z0+inset,z1=l.z1-inset;const col=C(pick(PALS[kind]));col.offsetHSL(0,0,rr(-.03,.03));
  const g=G[kind];const um=kind==='tower'?[3.2,3.4,0]:kind==='ware'?[4,h,0]:[3.4,FH,0];
  g.box(x0,0.16,z0,x1,h,z1,col,[um[0]*4,um[1]*4,0.16],false);
  const B={x0,x1,z0,z1,h,kind,lot:l};BLD.push(B);addCol(B);
  // roof
  if(kind==='house'){const rh=rr(2,3),rc=C(pick(['#a4513a','#8e4a35','#b0603f','#7d4b3a']));const cx=(x0+x1)/2,cz=(z0+z1)/2;for(const [a,b] of [[[x0-.4,h,z1+.4],[x1+.4,h,z1+.4]],[[x1+.4,h,z1+.4],[x1+.4,h,z0-.4]],[[x1+.4,h,z0-.4],[x0-.4,h,z0-.4]],[[x0-.4,h,z0-.4],[x0-.4,h,z1+.4]]]){roofG.quad(a,b,[cx,h+rh,cz],[cx,h+rh,cz],[0,1,0],[0,0,1,1],rc);}
   // garden fence & trees
   if(l.lot){const L=l.lot;for(let k=0;k<2;k++)TREES.push([rr(L.x0+2,L.x1-2),rr(L.z0+2,L.z1-2),rr(.7,1.1)]);DECOR.push(['fence',L]);}}
  else{const rc=C(kind==='tower'?'#c9cdd0':kind==='ware'?'#7f878c':pick(['#9b9a95','#8f8a80','#a8a39a','#7e7a73']));roofG.box(x0,h,z0,x1,h+.12,z1,rc,null);
   roofG.box(x0,h,z0,x1,h+.9,z0+.3,rc);roofG.box(x0,h,z1-.3,x1,h+.9,z1,rc);roofG.box(x0,h,z0,x0+.3,h+.9,z1,rc);roofG.box(x1-.3,h,z0,x1,h+.9,z1,rc);
   if(kind==='apt'||kind==='old'){if(R()<.7)DECOR.push(['tank',rr(x0+1.5,x1-1.5),h,rr(z0+1.5,z1-1.5)]);if(R()<.6)DECOR.push(['dish',rr(x0+1,x1-1),h,rr(z0+1,z1-1)]);if(R()<.3&&kind==='apt'){const rc2=C(pick(['#a4513a','#8e4a35','#b0603f']));const cx=(x0+x1)/2,cz=(z0+z1)/2;for(const [a,b] of [[[x0,h,z1],[x1,h,z1]],[[x1,h,z1],[x1,h,z0]],[[x1,h,z0],[x0,h,z0]],[[x0,h,z0],[x0,h,z1]]])roofG.quad(a,b,[cx,h+2.2,cz],[cx,h+2.2,cz],[0,1,0],[0,0,1,1],rc2);}}}
  // balconies / cumba
  if(kind==='apt'){const f=frontOf(l);const bc=C(pick(['#efe9df','#d9d3c8','#c9c2b5']));for(let k=1;k<fl;k++){const y=k*FH+.16;const nb=Math.floor(f.w/4.5);for(let q=0;q<nb;q++){if(R()<.45)continue;const t=(q+.5)/nb,w2=1.6;if(f.nz){const x=x0+(x1-x0)*t;const z=f.nz<0?z0:z1;white.box(x-w2,y-.15,Math.min(z,z+f.nz*1.2),x+w2,y+.05,Math.max(z,z+f.nz*1.2),bc);metal.box(x-w2,y+.05,f.nz<0?z-1.2:z+1.15,x+w2,y+1,f.nz<0?z-1.15:z+1.2,W1);}else{const z=z0+(z1-z0)*t;const x=f.nx<0?x0:x1;white.box(Math.min(x,x+f.nx*1.2),y-.15,z-w2,Math.max(x,x+f.nx*1.2),y+.05,z+w2,bc);metal.box(f.nx<0?x-1.2:x+1.15,y+.05,z-w2,f.nx<0?x-1.15:x+1.2,y+1,z+w2,W1);}}}}
  if(kind==='old'&&fl>=2){const f=frontOf(l);const wc=C(pick(['#8a5a3a','#a06a45','#7a4e33']));if(f.nz){const z=f.nz<0?z0:z1;const xm=(x0+x1)/2;G.old.box(xm-2.5,FH+.16,Math.min(z,z+f.nz*1.1),xm+2.5,fl*FH,Math.max(z,z+f.nz*1.1),wc,[3.4*4,FH*4,.16],false);}else{const x=f.nx<0?x0:x1;const zm=(z0+z1)/2;G.old.box(Math.min(x,x+f.nx*1.1),FH+.16,zm-2.5,Math.max(x,x+f.nx*1.1),fl*FH,zm+2.5,wc,[3.4*4,FH*4,.16],false);}}
  // ground floor: shopfront or entrance
  const f=frontOf(l);if(kind==='tower'&&!l.shop){continue;}
  if(l.shop||((l.d==='carsi'||l.d==='dere')&&R()<.35&&kind!=='ware')){const S=l.shop;const w=Math.min(f.w-1,S?9:7);const col2=C(S?S.col:pick(['#7a3b2e','#2e4a7a','#4a6a3a','#6a4a6a','#555']));
   if(f.nz){const z=f.nz<0?z0:z1,x=f.x;glass.box(x-w/2,.16,Math.min(z,z+f.nz*.08),x+w/2,2.8,Math.max(z,z+f.nz*.08),W1);awn.box(x-w/2-.2,3.0,Math.min(z,z+f.nz*1.4),x+w/2+.2,3.15,Math.max(z,z+f.nz*1.4),col2);addCol({x0:x-w/2-.2,x1:x+w/2+.2,z0:Math.min(z,z+f.nz*1.4),z1:Math.max(z,z+f.nz*1.4),y0:2.9,h:3.25,kind:'awn',cam:true});}
   else{const x=f.nx<0?x0:x1,z=f.z;glass.box(Math.min(x,x+f.nx*.08),.16,z-w/2,Math.max(x,x+f.nx*.08),2.8,z+w/2,W1);awn.box(Math.min(x,x+f.nx*1.4),3.0,z-w/2-.2,Math.max(x,x+f.nx*1.4),3.15,z+w/2+.2,col2);addCol({x0:Math.min(x,x+f.nx*1.4),x1:Math.max(x,x+f.nx*1.4),z0:z-w/2-.2,z1:z+w/2+.2,y0:2.9,h:3.25,kind:'awn',cam:true});}
   if(S)SIGNS.push(S);else if(R()<.6)SIGNS.push({name:pick(['Tekel','Kırtasiye','Terzi','Manav','Kuruyemiş','Çay Ocağı','Ayakkabı','Telefon','Emlak','Kuaför','Kasap','Nalbur','Züccaciye','Elektrik']),col:'#'+col2.clone().convertLinearToSRGB().getHexString(),fx:f.x,fz:f.z,nx:f.nx,nz:f.nz,generic:true});}
  else if(kind!=='ware'&&kind!=='house'){const w=1.6;if(f.nz){const z=f.nz<0?z0:z1;dark.box(f.x-w/2,.16,Math.min(z,z+f.nz*.06),f.x+w/2,2.5,Math.max(z,z+f.nz*.06),W1);white.box(f.x-1.4,2.6,Math.min(z,z+f.nz*1.1),f.x+1.4,2.75,Math.max(z,z+f.nz*1.1),W1);}else{const x=f.nx<0?x0:x1;dark.box(Math.min(x,x+f.nx*.06),.16,f.z-w/2,Math.max(x,x+f.nx*.06),2.5,f.z+w/2,W1);white.box(Math.min(x,x+f.nx*1.1),2.6,f.z-1.4,Math.max(x,x+f.nx*1.1),2.75,f.z+1.4,W1);}}
  else if(kind==='ware'){const w=Math.min(6,f.w-2);if(f.nz){const z=f.nz<0?z0:z1;metal.box(f.x-w/2,.16,Math.min(z,z+f.nz*.08),f.x+w/2,4.5,Math.max(z,z+f.nz*.08),W1);}else{const x=f.nx<0?x0:x1;metal.box(Math.min(x,x+f.nx*.08),.16,f.z-w/2,Math.max(x,x+f.nx*.08),4.5,f.z+w/2,W1);}if(l.shop)SIGNS.push(l.shop);}}
 for(const S of SPECIAL)buildSpecial(S,white,roofG,dark,glass);
 for(const k in G){const m=G[k].mesh(FAC[k]);if(m)scene.add(m);}const m2=[[roofG,MAT.roof],[dark,MAT.dark],[glass,MAT.glass],[white,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8})],[awn,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7})],[metal,MAT.metal]];for(const [g,mm] of m2){const m=g.mesh(mm);if(m)scene.add(m);}
 buildSigns();}
const SIGNS=[];
function buildGas(l,white,metal){const f=frontOf(l);const x0=l.x0,x1=l.x1,z0=l.z0,z1=l.z1;const cx=(x0+x1)/2,cz=(z0+z1)/2;white.box(cx-9,5.2,cz-6,cx+9,5.8,cz+6,C('#f4f4f4'));metal.box(cx-9,4.9,cz-6.05,cx+9,5.2,cz+6.05,W1);
 for(const [ox,oz] of [[-7,-4],[7,-4],[-7,4],[7,4]])white.box(cx+ox-.3,.16,cz+oz-.3,cx+ox+.3,5.2,cz+oz+.3,C('#dddddd'));for(const ox of [-3,3]){white.box(cx+ox-.5,.16,cz-1.5,cx+ox+.5,1.8,cz+1.5,C('#e67e22'));}
 const bx0=f.nz?cx-8:(f.nx<0?x1-8:x0),bx1=f.nz?cx+8:(f.nx<0?x1:x0+8),bz0=f.nz?(f.nz<0?z1-7:z0):cz-6,bz1=f.nz?(f.nz<0?z1:z0+7):cz+6;
 const kiosk={x0:bx0,x1:bx1,z0:bz0,z1:bz1,h:4,kind:'kiosk'};white.box(bx0,.16,bz0,bx1,4,bz1,C('#efe9df'));BLD.push(kiosk);addCol(kiosk);l.shop&&SIGNS.push(l.shop);}
function buildSpecial(S,white,roofG,dark,glass){if(S.type==='belediye'){const c=C('#e9e2d2');white.box(S.x0,.2,S.z0,S.x1,14,S.z1,c);roofG.box(S.x0-.5,14,S.z0-.5,S.x1+.5,15,S.z1+.5,C('#8d8a83'));for(let x=S.x0+3;x<S.x1-2;x+=5)white.box(x-.6,.2,S.z1,x+.6,13,S.z1+1.2,C('#f4efe4'));dark.box((S.x0+S.x1)/2-2,.2,S.z1-.05,(S.x0+S.x1)/2+2,4,S.z1+.05,W1);
  const B={x0:S.x0,x1:S.x1,z0:S.z0,z1:S.z1+1.2,h:15,kind:'special'};BLD.push(B);addCol(B);PL.belediye={x:(S.x0+S.x1)/2,z:S.z1+3.5,nx:0,nz:1,fx:(S.x0+S.x1)/2,fz:S.z1};SIGNS.push({name:'KUYULU BELEDİYESİ',col:'#24435f',fx:PL.belediye.fx,fz:S.z1+1.3,nx:0,nz:1,big:true});}
 if(S.type==='cami'){const c=C('#ece7dc');const cx=(S.x0+S.x1)/2,cz=(S.z0+S.z1)/2;white.box(S.x0,.2,S.z0,S.x1,11,S.z1,c);DECOR.push(['dome',cx,11,cz,15]);DECOR.push(['minaret',S.x0+3,S.z0+3,34]);DECOR.push(['minaret',S.x0+3,S.z1-3,34]);const B={x0:S.x0,x1:S.x1,z0:S.z0,z1:S.z1,h:11,kind:'special'};BLD.push(B);addCol(B);}}
function signTex(text,col,big){const fs=big?60:52;const c=document.createElement('canvas');const ctx=c.getContext('2d');ctx.font=`800 ${fs}px Barlow,system-ui,sans-serif`;const w=Math.min(1024,Math.max(320,ctx.measureText(text).width+fs));c.width=w;c.height=fs*1.6;
 const g=ctx.createLinearGradient(0,0,0,c.height);const base=new THREE.Color(col);g.addColorStop(0,'#'+base.clone().offsetHSL(0,0,.08).getHexString());g.addColorStop(1,'#'+base.clone().offsetHSL(0,0,-.06).getHexString());ctx.fillStyle=g;ctx.fillRect(0,0,w,c.height);ctx.strokeStyle='rgba(255,255,255,.65)';ctx.lineWidth=4;ctx.strokeRect(5,5,w-10,c.height-10);
 let f=fs;ctx.font=`800 ${f}px Barlow,system-ui,sans-serif`;while(ctx.measureText(text).width>w-fs*.6&&f>16){f-=2;ctx.font=`800 ${f}px Barlow,system-ui,sans-serif`;}ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='rgba(0,0,0,.4)';ctx.shadowBlur=4;ctx.fillText(text,w/2,c.height/2+2);
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return [t,w/c.height];}
const SIGNMATS=[];
function buildSigns(){const geo=new THREE.PlaneGeometry(1,1);for(const S of SIGNS){const [t,asp]=signTex(S.name,S.col,S.big);const m=new THREE.MeshStandardMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.05,roughness:.6});SIGNMATS.push(m);const h=S.big?1.6:0.95;const w=Math.min(S.big?18:8.5,h*asp);const me=new THREE.Mesh(geo,m);me.scale.set(w,h,1);
 const y=S.big?11:3.85;me.position.set(S.fx+S.nx*1.48,y,S.fz+S.nz*1.48);me.rotation.y=Math.atan2(S.nx,S.nz);scene.add(me);}}
function buildProps(){
 // trees
 const n=TREES.length;const tr=new THREE.InstancedMesh(new THREE.CylinderGeometry(.16,.24,2.6,6),MAT.trunk,n);const cr=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.9,1),MAT.leaf,n*2);const o=new THREE.Object3D();
 TREES.forEach(([x,z,s],i)=>{o.position.set(x,1.3*s+.16,z);o.scale.set(s,s,s);o.rotation.set(0,R()*6,0);o.updateMatrix();tr.setMatrixAt(i,o.matrix);for(let k=0;k<2;k++){o.position.set(x+rr(-.5,.5)*s,(3.2+k*1.1)*s+.16,z+rr(-.5,.5)*s);const q=s*(k?.75:1);o.scale.set(q,q*.85,q);o.updateMatrix();cr.setMatrixAt(i*2+k,o.matrix);cr.setColorAt(i*2+k,C(pick(['#4f7a32','#5d8a3a','#46702e','#6b8f3e','#3f6a2e'])));}addCol({x0:x-.3,x1:x+.3,z0:z-.3,z1:z+.3,h:3,kind:'tree'});addCol({x0:x-1.5*s,x1:x+1.5*s,z0:z-1.5*s,z1:z+1.5*s,y0:2.1*s,h:6*s,kind:'crown',cam:true});});
 tr.castShadow=cr.castShadow=true;tr.receiveShadow=cr.receiveShadow=true;scene.add(tr,cr);
 // lamps
 const lp=new THREE.InstancedMesh(new THREE.CylinderGeometry(.07,.11,6.5,6),MAT.metal,LAMPS.length),la=new THREE.InstancedMesh(new THREE.BoxGeometry(.25,.15,1.4),MAT.metal,LAMPS.length),lh=new THREE.InstancedMesh(new THREE.BoxGeometry(.4,.12,.6),MAT.lamp,LAMPS.length);
 LAMPS.forEach(([x,z,f],i)=>{o.scale.set(1,1,1);o.rotation.set(0,f==='n'||f==='s'?0:Math.PI/2,0);o.position.set(x,3.4,z);o.updateMatrix();lp.setMatrixAt(i,o.matrix);const dx=f==='w'?-.7:f==='e'?.7:0,dz=f==='n'?-.7:f==='s'?.7:0;o.position.set(x+dx,6.6,z+dz);o.updateMatrix();la.setMatrixAt(i,o.matrix);o.position.set(x+dx*1.6,6.5,z+dz*1.6);o.updateMatrix();lh.setMatrixAt(i,o.matrix);});lp.castShadow=true;scene.add(lp,la,lh);
 // benches
 const bg=new THREE.BoxGeometry(1.8,.08,.5),bl=new THREE.InstancedMesh(bg,new THREE.MeshStandardMaterial({color:0x7a5236,roughness:.9}),BENCHES.length);BENCHES.forEach(([x,z,a],i)=>{o.position.set(x,.62,z);o.rotation.set(0,a,0);o.scale.set(1,1,1);o.updateMatrix();bl.setMatrixAt(i,o.matrix);});scene.add(bl);
 // decor
 const g=new GB(),gm=new GB(),gw=new GB();const tanks=[],dishes=[],rails=[];
 for(const d of DECOR){if(d[0]==='tank')tanks.push(d);else if(d[0]==='dish')dishes.push(d);else if(d[0]==='rail')rails.push(d);
  else if(d[0]==='fountain'){const [_,x,z]=d;g.box(x-5,.2,z-5,x+5,.9,z+5,C('#d8d0c0'));gw.quad([x-4.4,.85,z+4.4],[x+4.4,.85,z+4.4],[x+4.4,.85,z-4.4],[x-4.4,.85,z-4.4],[0,1,0],[0,0,1,1],W1);g.box(x-.6,.9,z-.6,x+.6,3,z+.6,C('#e6dfd0'));addCol({x0:x-5,x1:x+5,z0:z-5,z1:z+5,h:1,kind:'f'});}
  else if(d[0]==='pond'){const [_,x,z]=d;gw.quad([x-26,.24,z+18],[x+26,.24,z+18],[x+26,.24,z-18],[x-26,.24,z-18],[0,1,0],[0,0,3,2],W1);g.box(x-27,.2,z-19,x+27,.45,z-18,C('#a89e8c'));g.box(x-27,.2,z+18,x+27,.45,z+19,C('#a89e8c'));g.box(x-27,.2,z-18,x-26,.45,z+18,C('#a89e8c'));g.box(x+26,.2,z-18,x+27,.45,z+18,C('#a89e8c'));addCol({x0:x-26,x1:x+26,z0:z-18,z1:z+18,h:.5,kind:'water'});}
  else if(d[0]==='play'){const [_,x,z]=d;g.box(x-.1,.2,z-3,x+.1,3,z-2.8,C('#c0392b'));g.box(x-.1,.2,z+2.8,x+.1,3,z+3,C('#c0392b'));g.box(x-.1,3,z-3,x+.1,3.15,z+3,C('#c0392b'));g.box(x+4,.2,z-1,x+7,1.8,z+1,C('#2c6fbb'));}
  else if(d[0]==='fence'){const L=d[1];const fc=C('#d9d3c6');gm.box(L.x0+.3,.16,L.z0+.3,L.x1-.3,1.1,L.z0+.4,fc);gm.box(L.x0+.3,.16,L.z1-.4,L.x1-.3,1.1,L.z1-.3,fc);gm.box(L.x0+.3,.16,L.z0+.3,L.x0+.4,1.1,L.z1-.3,fc);gm.box(L.x1-.4,.16,L.z0+.3,L.x1-.3,1.1,L.z1-.3,fc);}
  else if(d[0]==='dome'){const [_,x,y,z,r]=d;const m=new THREE.Mesh(new THREE.SphereGeometry(r,24,12,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0x7c8a92,roughness:.4,metalness:.4}));m.position.set(x,y,z);m.castShadow=true;scene.add(m);}
  else if(d[0]==='minaret'){const [_,x,z,h]=d;const m=new THREE.Mesh(new THREE.CylinderGeometry(.9,1.1,h,12),new THREE.MeshStandardMaterial({color:0xf0ebe0,roughness:.7}));m.position.set(x,h/2,z);m.castShadow=true;scene.add(m);const c=new THREE.Mesh(new THREE.ConeGeometry(1.1,4,12),new THREE.MeshStandardMaterial({color:0x7c8a92,metalness:.4,roughness:.4}));c.position.set(x,h+2,z);scene.add(c);const b=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,.4,12),new THREE.MeshStandardMaterial({color:0xf0ebe0}));b.position.set(x,h*.75,z);scene.add(b);}}
 const mm=g.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}));if(mm)scene.add(mm);const fm=gm.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}));if(fm)scene.add(fm);const wm=gw.mesh(MAT.water,false);if(wm)scene.add(wm);
 const tk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.6,.6,1.6,10),new THREE.MeshStandardMaterial({color:0xe0ddd4,roughness:.6}),tanks.length);tanks.forEach((d,i)=>{o.position.set(d[1],d[2]+.9,d[3]);o.rotation.set(Math.PI/2,0,R()*3);o.scale.set(1,1,1);o.updateMatrix();tk.setMatrixAt(i,o.matrix);});scene.add(tk);
 const ds=new THREE.InstancedMesh(new THREE.CylinderGeometry(.45,.08,.2,10),new THREE.MeshStandardMaterial({color:0xf2f2f2}),dishes.length);dishes.forEach((d,i)=>{o.position.set(d[1],d[2]+.6,d[3]);o.rotation.set(.9,R()*6,0);o.updateMatrix();ds.setMatrixAt(i,o.matrix);});scene.add(ds);
 const rl=new THREE.InstancedMesh(new THREE.BoxGeometry(.08,1,.08),MAT.metal,rails.length);rails.forEach((d,i)=>{o.position.set(d[1],.9,d[2]);o.rotation.set(0,0,0);o.updateMatrix();rl.setMatrixAt(i,o.matrix);});scene.add(rl);
 // river collision
 for(const [a,b] of PL.riverSeg||[])addCol({x0:RX-10,x1:RX+10,z0:a,z1:b,h:.5,kind:'water'});}

// ---------------- collision ----------------
function solidAt(x,z,r,y,cam){const L=COLG[cgk(x,z)];if(!L)return null;for(const o of L){if(o.off)continue;if(cam&&o.kind==='crown')continue;if(y===undefined){if(o.cam)continue;}else if(y>o.h||(o.y0&&y<o.y0))continue;if(x>o.x0-r&&x<o.x1+r&&z>o.z0-r&&z<o.z1+r)return o;}return null;}
function pushOut(x,z,r){for(let it=0;it<3;it++){const o=solidAt(x,z,r);if(!o)break;if(o.kind==='tree'&&r<0.6){}const dl=x-(o.x0-r),dr=(o.x1+r)-x,dt=z-(o.z0-r),db=(o.z1+r)-z;const m=Math.min(dl,dr,dt,db);if(m===dl)x=o.x0-r;else if(m===dr)x=o.x1+r;else if(m===dt)z=o.z0-r;else z=o.z1+r;}return [x,z];}
const inCity=(x,z)=>Math.abs(x)<815&&Math.abs(z)<815;
function streetAt(x,z){let best=null,bd=1e9;for(const r of ROADS){let d;if(r.v){if(z<r.a-5||z>r.b+5)continue;d=Math.abs(x-r.c);}else{if(x<r.a-5||x>r.b+5)continue;d=Math.abs(z-r.c);}if(d<bd){bd=d;best=r;}}return bd<30?best:null;}

// ---------------- characters & vehicles ----------------
const SKIN=['#e2b896','#c99a74','#d8a57e','#b98563','#eac4a0','#a87657'];
const PMAT={},PGEO={};const pmat=c=>PMAT[c]||(PMAT[c]=new THREE.MeshStandardMaterial({color:C(c),roughness:.82}));const pbox=(w,h,d)=>{const k=w+'_'+h+'_'+d;return PGEO[k]||(PGEO[k]=new THREE.BoxGeometry(w,h,d));};const psph=(r,ws,hs,a,b)=>{const k='s'+r+'_'+ws+'_'+(a||0)+'_'+(b||0);return PGEO[k]||(PGEO[k]=a!=null?new THREE.SphereGeometry(r,ws,hs,0,6.29,a,b):new THREE.SphereGeometry(r,ws,hs));};
function person(o){o=o||{};const g=new THREE.Group();const M=(geo,mat,x,y,z,par,sh)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);(par||g).add(m);if(sh)m.castShadow=true;return m;};
 const shirtC=o.shirt||pk(['#7a3b2e','#2e4a7a','#3c3c3c','#6b6b3a','#8a8a8a','#5a2d5a','#c9c2b0','#2f5f4f','#9b4f2a','#2b3a4a']);const shirt=pmat(shirtC),pants=pmat(o.pants||pk(['#2a2a2a','#3a3f55','#4a3c2c','#555555','#2b3a52'])),skinC=o.skin||pk(SKIN),skin=pmat(skinC),shoe=pmat(o.shoe||'#1d1b19'),sleeve=o.jacket?pmat(o.jacket):shirt;const dark=pmat('#1a1412');
 const hairC=o.hairc||pk(['#1d1611','#3b2a1d','#6b6b6b','#2a1c12','#4a3520']);const hairM=pmat(hairC);
 // gövde
 const hips=M(pbox(.5,.22,.3),pants,0,.92,0,null,true);const torso=M(pbox(.56,.6,.3),shirt,0,1.3,0,null,true);M(pbox(.6,.14,.32),o.jacket?sleeve:shirt,0,1.56,0);
 if(o.jacket){M(pbox(.6,.62,.33),sleeve,0,1.3,-.005);M(pbox(.16,.5,.01),shirt,0,1.33,.168);}
 if(o.apron)M(pbox(.48,.68,.02),pmat(o.apron),0,1.07,.17);
 if(o.skirt){const sk=new THREE.Mesh(PGEO.sk||(PGEO.sk=new THREE.ConeGeometry(.42,.75,12,1,true)),pmat(o.skirt));sk.material.side=THREE.DoubleSide;sk.position.y=.62;g.add(sk);}
 M(PGEO.nk||(PGEO.nk=new THREE.CylinderGeometry(.065,.075,.12,8)),skin,0,1.67,0);
 // baş ve yüz
 const head=new THREE.Group();head.position.y=1.85;g.add(head);const hm=M(psph(.155,16,12),skin,0,0,0,head,true);hm.scale.set(1,1.12,1.03);
 for(const s of [-1,1]){M(psph(.022,8,6),dark,s*.055,.02,.142,head);M(pbox(.06,.013,.012),hairM,s*.058,.064,.14,head);M(psph(.03,6,5),skin,s*.155,0,0,head);}
 M(pbox(.034,.05,.04),skin,0,-.02,.158,head);M(pbox(.06,.012,.01),pmat('#7a4038'),0,-.075,.148,head);
 if(o.mustache)M(pbox(.11,.025,.025),hairM,0,-.052,.155,head);
 if(o.beard){const b=M(pbox(.24,.12,.08),hairM,0,-.11,.1,head);M(pbox(.27,.16,.14),hairM,0,-.05,.03,head).scale.set(1,1,1);}
 let hair=null;const hs=o.hs||(o.scarf?'scarf':pk(['short','short','short','curly','long']));
 if(o.scarf){M(psph(.19,14,10,0,2.1),pmat(o.scarf),0,.03,0,head);M(pbox(.36,.3,.12),pmat(o.scarf),0,-.2,-.1,head);}
 else if(hs==='short'||hs==='long'||hs==='curly'){hair=M(psph(.168,14,10,0,1.35),hairM,0,.04,-.005,head);if(hs==='long'){M(pbox(.3,.36,.1),hairM,0,-.13,-.1,head);}if(hs==='curly'){for(let i=0;i<7;i++){const a=i/7*Math.PI*2;M(psph(.06,6,5),hairM,Math.sin(a)*.12,.1+Math.cos(a*2)*.02,Math.cos(a)*.1-.02,head);}}}
 if(o.cap){const c=M(PGEO.cp||(PGEO.cp=new THREE.CylinderGeometry(.17,.17,.08,14)),pmat(o.cap),0,.15,0,head);if(o.capType!=='bere')M(pbox(.2,.02,.12),pmat(o.cap),0,.12,.16,head);}
 // kollar ve bacaklar (iki parçalı)
 const arm=(s)=>{const sh=new THREE.Group();sh.position.set(s*.34,1.58,0);g.add(sh);M(pbox(.13,.32,.13),sleeve,0,-.16,0,sh,true);const el=new THREE.Group();el.position.y=-.32;sh.add(el);M(pbox(.115,.28,.115),o.jacket||o.long?sleeve:skin,0,-.14,0,el);M(pbox(.1,.11,.08),skin,0,-.33,0,el);return [sh,el];};
 const leg=(s)=>{const hp=new THREE.Group();hp.position.set(s*.13,.86,0);g.add(hp);M(pbox(.18,.42,.19),pants,0,-.21,0,hp,true);const kn=new THREE.Group();kn.position.y=-.42;hp.add(kn);M(pbox(.16,.38,.17),pants,0,-.19,0,kn);M(pbox(.17,.08,.28),shoe,0,-.4,.05,kn);return [hp,kn];};
 const [aL,eL]=arm(-1),[aR,eR]=arm(1),[lL,kL]=leg(-1),[lR,kR]=leg(1);
 g.userData={legL:lL,legR:lR,armL:aL,armR:aR,kneeL:kL,kneeR:kR,elbL:eL,elbR:eR,head,hair,torso};
 const s=o.scale||1;g.scale.set(s,s,s);scene.add(g);return g;}
function walkAnim(g,t,a){const u=g.userData;const v=Math.sin(t)*a;u.legL.rotation.x=v;u.legR.rotation.x=-v;u.armL.rotation.x=-v*.8;u.armR.rotation.x=v*.8;
 if(u.kneeL){u.kneeL.rotation.x=Math.max(0,Math.sin(t-1.4))*a*1.5;u.kneeR.rotation.x=Math.max(0,Math.sin(t+Math.PI-1.4))*a*1.5;u.elbL.rotation.x=-(.15+Math.max(0,Math.sin(t))*a*.6);u.elbR.rotation.x=-(.15+Math.max(0,-Math.sin(t))*a*.6);}}
const CARCOL=['#f1efe8','#b32b25','#d9c9a3','#3a5a8a','#2f2f2f','#7d8d6a','#9a9a9a','#e8e1cf','#5a3a2a','#1f4e79','#c8c8c8'];
function carMesh(o){o=o||{};const g=new THREE.Group();const col=C(o.col||pk(CARCOL));const body=new THREE.MeshStandardMaterial({color:col,roughness:.35,metalness:.55});const glassM=new THREE.MeshStandardMaterial({color:0x1d2630,roughness:.08,metalness:.6});const L=o.van?5.2:4.3,Wd=1.8;
 const b=new THREE.Mesh(new THREE.BoxGeometry(Wd,o.van?1.7:.62,L),body);b.position.y=o.van?1.25:.72;g.add(b);
 if(!o.van){const cab=new THREE.Mesh(new THREE.BoxGeometry(Wd-.12,.52,L*.52),glassM);cab.position.set(0,1.28,-.12);g.add(cab);const roof=new THREE.Mesh(new THREE.BoxGeometry(Wd-.14,.07,L*.46),body);roof.position.set(0,1.56,-.12);g.add(roof);
  const hood=new THREE.Mesh(new THREE.BoxGeometry(Wd-.02,.08,L*.3),body);hood.position.set(0,1.05,L*.34);hood.rotation.x=-.08;g.add(hood);}
 else{const w=new THREE.Mesh(new THREE.BoxGeometry(Wd+.01,.5,L*.25),glassM);w.position.set(0,1.6,L*.36);g.add(w);}
 if(o.taxi){const t=new THREE.Mesh(new THREE.BoxGeometry(.7,.2,.3),new THREE.MeshBasicMaterial({color:0xffd200}));t.position.set(0,1.7,-.1);g.add(t);}
 const bump=new THREE.MeshStandardMaterial({color:0x222222,roughness:.6});for(const z of [L/2,-L/2]){const bb=new THREE.Mesh(new THREE.BoxGeometry(Wd+.04,.2,.12),bump);bb.position.set(0,.5,z);g.add(bb);}
 const wg=PL.wg||(PL.wg=new THREE.CylinderGeometry(.34,.34,.24,14)),wm=PL.wm||(PL.wm=new THREE.MeshStandardMaterial({color:0x151515,roughness:.8})),rim=PL.rim||(PL.rim=new THREE.MeshStandardMaterial({color:0xbfc3c7,metalness:.8,roughness:.3})),rg=PL.rg||(PL.rg=new THREE.CylinderGeometry(.2,.2,.25,10));
 for(const [x,z] of [[-.86,L/2-.78],[.86,L/2-.78],[-.86,-L/2+.78],[.86,-L/2+.78]]){const w=new THREE.Mesh(wg,wm);w.rotation.z=Math.PI/2;w.position.set(x,.34,z);g.add(w);const r=new THREE.Mesh(rg,rim);r.rotation.z=Math.PI/2;r.position.set(x*1.01,.34,z);g.add(r);}
 const hl=PL.hlm||(PL.hlm=new THREE.MeshStandardMaterial({color:0xfff6dd,emissive:0xfff1c8,emissiveIntensity:.3})),tl=PL.tlm||(PL.tlm=new THREE.MeshStandardMaterial({color:0x8a1010,emissive:0xff2020,emissiveIntensity:.3}));
 for(const x of [-.6,.6]){const h=new THREE.Mesh(new THREE.BoxGeometry(.36,.14,.04),hl);h.position.set(x,.86,L/2+.01);g.add(h);const r=new THREE.Mesh(new THREE.BoxGeometry(.36,.12,.04),tl);r.position.set(x,.86,-L/2-.01);g.add(r);}
 g.traverse(m=>{if(m.isMesh)m.castShadow=true;});scene.add(g);g.userData.L=L;return g;}

// ---------------- player & world state ----------------
const P={x:0,z:0,h:0,t:0,car:null,m:null,inside:null,ix:0,iz:0};
let money=200,camYaw=0,camPitch=.28,clockMin=8*60;const BAG={};
const S={ch:0,st:0,f:{itibar:0,cengo:0,deniz:0,elif:0,rusvet:false,odedi:false,kanit:false,tanik:false,imzaBelediye:false,kadirOfke:false,depoBiliniyor:false,sona:false},done:{},sig:{},ending:null};
let AI=[],PEDS=[],PARKED=[];const NPCS={};

// ---------------- dialogue ----------------
const dlg={open:false,q:[],cur:null,end:null};
function say(who,lines,end){dlg.q=lines.map(l=>typeof l==='string'?{who,t:l}:Object.assign({who},l));dlg.end=end||null;dlg.open=true;$('dlg').style.display='block';nextLine();}
function nextLine(){if(!dlg.q.length){closeDlg();return;}const L=dlg.q.shift();if(L.fn){L.fn();if(!L.t){nextLine();return;}}dlg.cur=L;markMet(L.w||L.who);SFX.blip();$('dWho').textContent=L.w||L.who;$('dTxt').textContent=L.t;const ch=$('dCh');ch.innerHTML='';
 if(L.ch){unlock();$('dNext').style.display='none';L.ch.forEach((c,i)=>{const b=document.createElement('button');b.textContent=(i+1)+'. '+c.t;if(c.if&&!c.if())b.disabled=true;b.addEventListener('click',e=>{e.stopPropagation();choose(i);});ch.appendChild(b);});const f=ch.querySelector('button:not(:disabled)');if(f&&!isTouch)f.focus({preventScroll:true});}else $('dNext').style.display='block';}
function choose(i){const L=dlg.cur;if(!L||!L.ch)return;const c=L.ch[i];if(!c||(c.if&&!c.if()))return;const r=c.go&&c.go();if(r&&r.length)dlg.q=r.map(l=>typeof l==='string'?{who:L.who,t:l}:Object.assign({who:L.who},l)).concat(dlg.q);nextLine();}
function closeDlg(){dlg.open=false;$('dlg').style.display='none';tryLock();const e=dlg.end;dlg.end=null;if(e)e();}
$('dlg').addEventListener('click',()=>{if(dlg.cur&&!dlg.cur.ch)nextLine();});
function addMoney(v){money+=v;if(v&&started)SFX.coin(v);if(v>0)PH.stats.earn+=v;else PH.stats.spend-=v;$('money').textContent='₺ '+money.toLocaleString('tr-TR');if(v)toast((v>0?'+':'')+v.toLocaleString('tr-TR')+' ₺','');}
function bagText(){const e=Object.entries(BAG).filter(a=>a[1]>0);$('bag').textContent=e.length?'Çanta: '+e.map(([k,v])=>v>1?k+' ×'+v:k).join(', '):'';}
function addItem(n,c){BAG[n]=(BAG[n]||0)+(c||1);if(BAG[n]<=0)delete BAG[n];bagText();}
function toast(a,b){const t=$('toast');t.innerHTML='';t.append(a);if(b){const s=document.createElement('small');s.textContent=b;t.append(s);}t.style.opacity=1;clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.opacity=0,2400);}
function fadeDo(text,fn){const f=$('fade');f.textContent=text||'';f.style.opacity=1;setTimeout(()=>{fn();setTimeout(()=>f.style.opacity=0,450);},500);}
const F=S.f;const W_=(w,t)=>({w,t});// speaker override

// ---------------- NPC definitions ----------------
const shop=id=>SHOPS.find(s=>s.id===id)||{x:0,z:0,fx:0,fz:0,nx:0,nz:1,name:id,col:'#555',int:'dukkan',id};
const near=(s,dx,dz)=>({x:s.x+(dx||0),z:s.z+(dz||0)});
const NPC_DEF={
 ali:{name:'Minik Ali',o:{shirt:'#c0392b',pants:'#3a3f55',scale:.75,hairc:'#2a1c12'},pos:h=>h<21?{x:PL.busStopDere.x+3,z:PL.busStopDere.z-2}:{x:PL.home.x+6,z:PL.home.z}},
 husnu:{name:'Hüsnü Amca',o:{shirt:'#6b5a46',jacket:'#4a3f33',pants:'#3a3a3a',hairc:'#cfcfcf',mustache:true,cap:'#3a3530'},pos:h=>near(shop('cinaralti'),2,0)},
 cengo:{name:'Cengo',o:{shirt:'#1f1f1f',jacket:'#2f3b4f',pants:'#2b3a52',hairc:'#1d1611'},pos:h=>h<17?near(shop('cinaralti'),-2.5,0):h<22?{x:PL.park.x+38,z:PL.park.z+6}:near(shop('emekli'),2,0)},
 sukru:{name:'Bakkal Şükrü',o:{shirt:'#efe9df',apron:'#2c6fbb',pants:'#3a3a3a',hairc:'#5a4a3a',mustache:true},pos:h=>near(shop('sukru'),1.5,0)},
 yasar:{name:'Berber Yaşar',o:{shirt:'#f4f4f4',pants:'#222',hairc:'#111',mustache:true},pos:h=>near(shop('yasar'),1.5,0)},
 kemal:{name:'Kemal Usta',o:{shirt:'#34495e',pants:'#34495e',hairc:'#9a9a9a',mustache:true},pos:h=>near(shop('kemal'),2,0)},
 deniz:{name:'Deniz',o:{shirt:'#c86b3c',pants:'#2b3a52',hairc:'#3b2a1d'},pos:h=>near(shop('kose'),2,0)},
 tuna:{name:'Tuna',o:{shirt:'#ffffff',jacket:'#1b2631',pants:'#1b2631',hairc:'#2a1c12'},pos:h=>near(shop('dem'),2,0)},
 kadir:{name:'Sarı Kadir',o:{shirt:'#e5c35a',jacket:'#3b2f1f',pants:'#222',hairc:'#c9a33a'},pos:h=>near(shop('depo'),3,0)},
 ferhat:{name:'Ferhat Bey',o:{shirt:'#f4f4f4',jacket:'#2c2c2c',pants:'#2c2c2c',hairc:'#7a7a7a'},pos:h=>near(shop('ferhat'),2,0)},
 gulsum:{name:'Gülsüm Teyze',o:{scarf:'#7a3a5a',shirt:'#5a4a4a',pants:'#3a2f2f'},pos:h=>near(shop('cicek'),-3,0)},
};
function spawnNPCs(){for(const id in NPC_DEF){const d=NPC_DEF[id];const m=person(d.o);const tag=nameTag(d.name);tag.position.set(0,2.35,0);m.add(tag);NPCS[id]={id,name:d.name,m,def:d,visible:true};placeNPC(id);}}
function placeNPC(id){const n=NPCS[id];const p=n.def.pos(Math.floor(clockMin/60)%24);const [x,z]=pushOut(p.x,p.z,.4);n.m.position.set(x,.16,z);n.x=x;n.z=z;}
function nameTag(t){const c=document.createElement('canvas');const ctx=c.getContext('2d');ctx.font='700 40px Barlow,system-ui';const w=ctx.measureText(t).width+30;c.width=w;c.height=56;ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(0,0,w,56);ctx.font='700 40px Barlow,system-ui';ctx.fillStyle='#f2c14e';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,w/2,30);const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthWrite:false}));s.scale.set(.45*w/56,.45,1);return s;}
// story-temporary positions override
const NPC_OVR={};function setNPC(id,x,z){NPC_OVR[id]={x,z};const n=NPCS[id];const [px,pz]=pushOut(x,z,.4);n.m.position.set(px,.16,pz);n.x=px;n.z=pz;}
function clearOvr(id){delete NPC_OVR[id];placeNPC(id);}

// ---------------- STORY ----------------
// step: {d, who|goto|enter|multi|drive, tgt()->{x,z}, act()}
const home=()=>PL.home;
let CH=[];
function defineStory(){const sh=id=>{const s=shop(id);return {x:s.x,z:s.z};};
CH=[
{k:'BÖLÜM 1',t:'DÖNÜŞ',p:"İki yıl. Askerlik, sonra Ankara'da bir inşaatta işçilik. Barış şimdi otobüsten iniyor; Dereboyu'nun kokusu hâlâ aynı. Ama mahallede bir şeyler değişmiş.",on:()=>{},steps:[
 {d:'Durakta seni bekleyen Minik Ali ile konuş.',who:'ali',act:()=>say('Minik Ali',["Barış abiii! Döndün mü lan? Ay pardon, döndün mü abi?","Herkes seni soruyo. Annen her akşam pencerede. Elif abla üniversiteyi kazandı, biliyon mu?",{t:"Bi de... babanın dükkânı kapandı abi. Sarı Kadir diye biri geliyo, kapıya kâğıt yapıştırıyo.",ch:[{t:"Sarı Kadir kim?",go:()=>["Sanayideki depocu. Herkese borç verir, sonra faiziyle geri alır. Kimse sevmez ama herkes korkar."]},{t:"Önce eve gidiyim, sonra konuşuruz.",go:()=>["Tamam abi. Lale Apartmanı, Kuyulu'da. Unutmadın di mi? Haritaya bak, M tuşu."]}]}],adv)},
 {d:"Eve git: Kuyulu, Lale Apartmanı. Kapıya gelince E.",enter:'home',act:()=>say('Annen Nermin',["Barış... oğlum! Gel buraya, bırak o çantayı!",W_('Elif',"Abi! Saçların ne olmuş öyle? Ankara'da berber yok muydu?"),"Ağlatma beni şimdi Elif. Otur oğlum, çay koyayım.",W_('Elif',"Abi, annem söylemez ama ben söyleyeyim: Babamın tamirhanesi kapalı. Kemal Usta bakıyordu ama Sarı Kadir senet çıkardı. Beş bin lira, diyor. Babam ölmeden önce imzalamış güya."),
 {t:"Annen başını öne eğdi. Ne diyorsun?",w:'Barış',ch:[{t:"\"Ben hallederim. Babamın dükkânı kapalı kalmayacak.\"",go:()=>{F.elif++;return[W_('Elif',"İşte bu! Ama kafa kafaya girme, o adam tehlikeli."),"Allah yardımcın olsun oğlum. Kemal Usta'ya git bi, o bilir."];}},{t:"\"Neden bana söylemediniz? Ben orda boş boş çalışıyordum!\"",go:()=>["Telaşlanma diye oğlum... Askerdeydin, sonra uzaktaydın.",W_('Elif',"Kızma abi. Şimdi buradasın ya, o yeter.")]}]},
 "Hadi şimdi bi işe yara: Şükrü'nün bakkalına git, ekmek al. Bi de bizim veresiye defterini kapat, elli lira borcumuz var. Al bu parayı.",{fn:()=>addMoney(60),t:"(Annen avucuna 60 lira sıkıştırdı.)",w:''}],adv)},
 {d:"Şükrü'nün Bakkalı'na git, Bakkal Şükrü ile konuş.",who:'sukru',act:()=>say('Bakkal Şükrü',["Vay vay vay! Nermin Hanım'ın aslan oğlu! Hoş geldin. Duydun mu, Berber Yaşar'ın kızı nişanlanmış, Gülsüm Teyze'nin torunu da...","Neyse neyse, ben laf taşımam bilirsin. Ekmek mi? Al, sıcak.",{t:"Defterde elli lira var annenin. Acelesi yok ama...",ch:[{t:"Borcu öde (50 ₺)",if:()=>money>=50,go:()=>{addMoney(-50);F.itibar++;addItem('Ekmek');return["Aferin evlat. Baban da böyleydi, borcunu bir gün geciktirmezdi. Mahalle bunu unutmaz."];}},{t:"\"Sonra öderim Şükrü abi.\"",go:()=>{F.itibar--;addItem('Ekmek');return["Peki peki... (Şükrü defteri kapatmadan rafına koydu.)"];}}]},"Bak bi şey diyim: Hüsnü Amca seni sordu. Çınaraltı Kahvesi'ne uğra, Dereboyu'nda, derenin yanında."],adv)},
 {d:"Dereboyu'ndaki Çınaraltı Kahvesi'ne git, Hüsnü Amca ile konuş.",who:'husnu',act:()=>say('Hüsnü Amca',["Gel bakalım delikanlı. Otur şu tabureye. Çay! Bir de bizim Barış'a!","Baban burada otururdu, şu köşede. Tavlada beni hiç yenemedi, ama hiç şikâyet etmedi.",{t:"\"Su akar, yatağını bulur\" derler. Sen de yatağını bulacaksın. Ama acele etme.",w:'Hüsnü Amca'},W_('Cengo',"Lan! Barış! Kardeşim benim!"),W_('Cengo',"Gel sarılayım. Ooo, kas yapmışsın. Ankara inşaatı yaramış."),{t:"Cengo kulağına eğildi: \"Kadir'in adamları buraya da geliyo. Ferhat İnşaat diye bi firma var, derenin kenarını istiyolar. Kahveyi de, terziyi de...\"",w:'Cengo',ch:[{t:"\"Kimse bir yere gitmiyor.\"",go:()=>{F.cengo++;return[W_('Cengo',"İşte benim kardeşim! Ben senin arkandayım, bilesin.")];}},{t:"\"Önce babamın borcunu çözmem lazım.\"",go:()=>[W_('Cengo',"Haklısın. Adım adım. Ama yalnız değilsin.")]}]}],()=>{adv();setTimeout(()=>{const s=shop('cinaralti');setNPC('kadir',s.x+6,s.z+4);toast('Biri seni izliyor','Kahvenin önünde');},400);})},
 {d:"Kahvenin önünde biri seni bekliyor: Sarı Kadir.",who:'kadir',act:()=>say('Sarı Kadir',["Barış Demir. Rahmetli Hayri Demir'in oğlu. Başın sağolsun, geç de olsa.","Ben lafı dolandırmam. Babanın bana beş bin lira borcu var. Senet burada, imzası burada.",{t:"Sana bir ay veriyorum. Yoksa dükkân benim. Anlaştık mı?",ch:[{t:"\"Borcu ödeyeceğim. Bana zaman ver.\" (sakin)",go:()=>["Akıllı çocuk. Babana benzememişsin. Bir ay. Saymaya başladım."]},{t:"\"Babamın adını o pis ağzına alma.\" (dik)",go:()=>{F.kadirOfke=true;F.itibar++;F.cengo++;return["(Kahvedeki herkes sustu. Kadir gülümsedi ama gözleri gülmedi.)","Cesursun. Cesaret iyidir... bazen pahalıya mal olur. Bir ay."];}}]}],()=>{clearOvr('kadir');adv();})}
]},
{k:'BÖLÜM 2',t:'DEMİR OTO',p:"Babasının tamirhanesinin kepengi paslanmış. Sanayide Kemal Usta, eski ortağının oğlunu bekliyor. Borcu ödemenin tek yolu: çalışmak.",steps:[
 {d:"Sanayi'de Kemal Usta'yı bul.",who:'kemal',act:()=>say('Kemal Usta',["Hele hele... Hayri'nin oğlu. Gel bakayım ışığa. Tıpkı babası, aynı kaşlar.","Dükkânı ben kapatmadım, Kadir mühürletti. Ama kapının anahtarı bende. Önce para kazanman lazım, değil mi?","İşim çok, elim az. Ihlamurlu'da bir müşterinin arabası yolda kalmış. Git, getir buraya. Ama önce yedek parçacıdan bir triger kayışı al, Usta Yedek Parça. Parası benden."],()=>{addMoney(300);adv();})},
 {d:"Usta Yedek Parça'ya git (Sanayi) ve parçayı al.",goto:()=>sh('parca'),r:5,act:()=>say('Yedek Parçacı',["Kemal Usta mı yolladı? Al, triger kayışı. 250 lira, ustaya özel fiyat."],()=>{addMoney(-250);addItem('Triger kayışı');adv();spawnCustomerCar();})},
 {d:"Müşterinin arabası Ihlamurlu'da. Arabaya bin (F).",tgt:()=>PL.custCar&&{x:PL.custCar.x,z:PL.custCar.z},car:'cust',act:()=>{toast('Müşteri arabası','Kemal Usta\'nın dükkânına götür');adv();}},
 {d:"Arabayı Kemal Usta'nın dükkânına götür.",goto:()=>sh('kemal'),r:12,needCar:'cust',act:()=>say('Kemal Usta',["Getirdin mi? Bak sen, tek çizik yok. Babası gibi ince eller.","Al bu da emeğinin karşılığı. Yarın gene gel, iş bitmez burada.","Bu arada... gece dükkânına bi bak. Kepenk açıldı açılmasına ama mahallede gözler var."],()=>{addMoney(600);addItem('Triger kayışı',-1);if(clockMin%1440<21*60){clockMin=Math.floor(clockMin/1440)*1440+21*60+30;}adv();PL.custCar.locked=true;})},
 {d:"Gece oldu. Babanın dükkânı Demir Oto'ya git.",goto:()=>sh('demir'),r:8,act:()=>{spawnVanEvent();say('Barış',["(Demir Oto'nun camı kırılmış. Kepengin üstüne kırmızı spreyle SATILIK yazmışlar.)","(Köşede bir minibüs çalışıyor. İki adam aceleyle biniyor.)",{t:"Ne yapacaksın?",ch:[{t:"Bir arabaya atla, minibüsü takip et.",go:()=>{F.takip=true;return["(Hızlı ol, gözden kaybetme!)"];}},{t:"Peşlerine düşme. Hüsnü Amca'ya haber ver.",go:()=>{F.itibar++;F.takip=false;return["(Telefonu açtın. Hüsnü Amca: \"Sakın peşlerine düşme evlat. Sabah mahalle toplanacak. Biz buradayız.\")"];}}]}],()=>{if(F.takip){adv();}else{removeVan();S.st++;adv();}});}},
 {d:"Minibüsü takip et! Çok uzaklaşma.",follow:true,tgt:()=>PL.van&&{x:PL.van.m.position.x,z:PL.van.m.position.z},act:()=>{}},
 {d:"Kemal Usta'ya olanları anlat.",who:'kemal',act:()=>say('Kemal Usta',[F.depoBiliniyor?"Yıldırım Lojistik Deposu'na mı girdiler? Kadir'in deposu. Demek o kadar açık oynuyor.":"Camı kırmışlar ha? Bu Kadir'in işi, başka kimse cesaret edemez.",F.depoBiliniyor?"Bu bilgi kıymetli. Bir gün işimize yarar. Ama yalnız oraya gitme.":"Hüsnü'yü aradın, iyi ettin. Mahalle bir olursa Kadir'in kolu kısalır.","Camı ben taktırırım. Sen işine bak. Deniz diye bir kız var, Köşe Kafe'nin sahibi, Çarşı'da. Seni görmek istiyor. Ferhat İnşaat meselesi."],()=>{clockMin=Math.floor(clockMin/1440)*1440+1440+9*60;adv();})}
]},
{k:'BÖLÜM 3',t:'İMZA',p:"Ferhat İnşaat, Dereboyu'nu yıkıp yerine 'Dere Rezidans' dikmek istiyor. Çınaraltı Kahvesi, terzi, balıkçı... hepsi listede. Deniz bir dilekçe başlatıyor. Belediye beş imza olmadan dinlemeyecek.",steps:[
 {d:"Çarşı'da Köşe Kafe'nin önünde Deniz ile konuş.",who:'deniz',act:()=>say('Deniz',["Barış, değil mi? Cengo bahsetti. Otur, kahve ısmarlıyorum.","Ferhat İnşaat projeyi belediyeye sundu. Derenin iki yakası, kırk yıllık dükkânlar. 'Kentsel dönüşüm' diyorlar, ama içinde kimse için yer yok.","Mahalle Meclisi'ne dilekçe vereceğiz. Beş esnaf imzası lazım. Ben çok uğraştım, bana kapıyı kapatıyorlar. Seni tanıyorlar, babanı seviyorlardı.",{t:"Hüsnü Amca, Bakkal Şükrü, Berber Yaşar, Kemal Usta ve Gülsüm Teyze. Yardım eder misin?",ch:[{t:"\"Tabii. Bu benim de mahallem.\"",go:()=>{F.deniz++;return["Teşekkür ederim. Gerçekten."];}},{t:"\"Bende ne çıkar?\"",go:()=>["...Babanın dükkânının olduğu sokak da projede, biliyor musun? Ama peki, düşün."]}]}],()=>{adv();})},
 {d:"5 imza topla: Hüsnü Amca, Bakkal Şükrü, Berber Yaşar, Kemal Usta, Gülsüm Teyze.",multi:['husnu','sukru','yasar','kemal','gulsum'],act:id=>sigTalk(id)},
 {d:"İmzalar tamam. Deniz'e dön.",who:'deniz',act:()=>{setNPC('tuna',shop('kose').x+5,shop('kose').z+3);say('Deniz',["Beşi de mi? Barış, sen bir mucizesin!","Yarın belediyeye götür. Ben de afişleri asarım."],()=>{adv();toast('Biri seni çağırıyor','Takım elbiseli bir adam');});}},
 {d:"Takım elbiseli biri seni çağırıyor: Tuna.",who:'tuna',act:()=>say('Tuna',["Barış! Kanka! Liseden Tuna, hatırladın mı? Ne değişmişsin yahu.","Şimdi Ferhat İnşaat'ta proje müdürüyüm. Takım elbise falan, alıştık.","Bak, dolandırmayayım: O imzalar Ferhat Bey'e çok değerli. Sen o dosyayı bana verirsen, on bin lira. Peşin. Babanın borcu kapanır, üstüne kalır.",{t:"Kimse bilmez. Deniz'e 'kaybettim' dersin. Ne dersin?",ch:[{t:"Dosyayı ver, 10.000 ₺ al.",go:()=>{F.rusvet=true;F.deniz-=2;F.cengo-=1;addMoney(10000);addItem('İmza dosyası',-1);return["Akıllısın kanka. Gerçekten. Bu mahalle zaten bitmiş, sen kendini kurtardın.","(Tuna dosyayı çantasına koydu. İçinde bir şey ağırlaştı.)"];}},{t:"\"Babamın oğluyum Tuna. Satılık değilim.\"",go:()=>{F.deniz++;F.cengo++;F.itibar++;return["...Peki. Pişman olacaksın. Ferhat Bey hayır cevabını sevmez.","(Tuna gitti. Ellerin titriyordu ama doğru olanı yaptığını biliyordun.)"];}}]}],()=>{clearOvr('tuna');if(F.rusvet){S.st++;}adv();})},
 {d:"İmza dosyasını Çarşı Meydanı'ndaki Kuyulu Belediyesi'ne teslim et.",goto:()=>({x:PL.belediye.x,z:PL.belediye.z}),r:7,act:()=>say('Belediye Memuru',["Dilekçe mi? Beş esnaf imzalı. Tamam, Mahalle Meclisi gündemine alınacak.","Toplantı tarihi size bildirilecek. Kolay gelsin."],()=>{F.imzaBelediye=true;addItem('İmza dosyası',-1);adv();})}
]},
{k:'BÖLÜM 4',t:'SON GÜN',p:"Kadir'in verdiği süre doluyor. Senet masada. Ya parayı denkleştireceksin, ya da Kadir'in kendi oyununu ortaya çıkaracaksın.",steps:[
 {d:"Kemal Usta ile konuş: Kadir meselesi.",who:'kemal',act:()=>say('Kemal Usta',["Süre doluyor evlat. Kaç paran var?",`(Cebinde ${money.toLocaleString('tr-TR')} lira var.)`,"Bir şey daha var. Baban o senedi imzalamış olamaz. O gün hastanedeydi, ben yanındaydım. Senet sahte olabilir.",{t:"Ne yapacaksın?",ch:[{t:"Parayı öderim, bu iş kapansın. (5.000 ₺ lazım)",go:()=>{F.yol='ode';return["Peki. Parayı denkleştir, Kadir'e götür. Eksikse iş var: dükkânlardan teslimat alabilirsin, bende de tamir işi hep var."];}},{t:"Kanıt bulalım. Kadir'in deposuna gece girerim.",go:()=>{F.yol='kanit';return["Deli misin sen? ...Babası gibi. Peki. Gece git, Yıldırım Lojistik Deposu, Sanayi'nin dibinde. Masasında bir defter tutar, herkesin senedi orada.","Kimseye zarar verme, yakalanma. Gördüğünü al, çık."];}}]}],()=>{if(F.yol==='kanit')S.st++;adv();})},
 {d:"5.000 ₺ biriktir ve Sarı Kadir'e götür (Sanayi, depo önü).",who:'kadir',act:()=>{if(money<5000){say('Sarı Kadir',[`Beş bin dedim, ${money.toLocaleString('tr-TR')} değil. Para tamamlanınca gel. Saat işliyor.`]);return;}say('Sarı Kadir',["Bak sen. Tam beş bin. Babanın oğlu çıktın.",{t:"(Kadir senedi uzattı.)",ch:[{t:"Parayı ver, senedi al.",go:()=>{addMoney(-5000);F.odedi=true;return["Bitti. Dükkân senin. Ama bu mahallede işler daha bitmedi delikanlı. Ferhat Bey seni sordu.","(Senet artık sende. Ama Kadir'in son sözü kulağında kaldı: Ferhat Bey...)"];}}]}],()=>{if(F.odedi){S.st+=2;adv();}});}},
 {d:"Gece Yıldırım Lojistik Deposu'na gir (Sanayi). Gece olmasını bekle ya da evde uyu.",enter:'depo',night:true,act:()=>say('Barış',["(Depo karanlık. Yağ, lastik, karton kokusu. Masanın üstünde bir lamba yanıyor.)","(E ile masadaki defteri incele.)"],()=>{adv();})},
 {d:"Depoda Kadir'in masasındaki defteri bul (iç mekânda masaya git, E).",desk:true,act:()=>say('Barış',["(Defterde mahallenin yarısının adı var. Senetler, faiz hesapları...)","(Babanın senedinin fotokopisi. İmza tarihi: babanın hastanede olduğu hafta. Altında bir not: 'F.B. talimatı – dere hattı'.)","(F.B. ... Ferhat Bey. Kadir, Ferhat'ın tetikçisi.)",{t:"(Dışarıda ayak sesleri!)",ch:[{t:"Defterin sayfalarının fotoğrafını çek, arka kapıdan çık.",go:()=>{F.kanit=true;return["(Telefonla fotoğrafladın. Arka kapı... dışarıdasın. Kalbin göğsünden çıkacak.)"];}},{t:"Defteri komple al, koş!",go:()=>{F.kanit=true;F.kadirOfke=true;return["(Defteri kaptın, kapıdan fırladın. Arkanda bir ses: \"Hey! Kim var orda!\")"];}}]}],()=>{exitShop();setTimeout(adv,1200);})},
 {d:"Kemal Usta'ya dön, ne bulduğunu anlat.",who:'kemal',act:()=>say('Kemal Usta',[F.kanit?"Bu... bu her şeyi değiştirir. Senet sahte, arkasında da Ferhat var. Meclis toplantısında bunu herkes duymalı.":"Borcu kapattın ha? Helal olsun. Ama Kadir'in 'Ferhat Bey' demesi boşuna değil.","Dükkânın anahtarı. Al. Hayri'nin dükkânı artık senin.","Bu gece dinlen evlat. Yarın... yarın Dereboyu'nda bir şey olacak gibi içim sıkılıyor."],()=>{addItem('Demir Oto anahtarı');clockMin=Math.floor(clockMin/1440)*1440+22*60;adv();})}
]},
{k:'BÖLÜM 5',t:'YANGIN',p:"Gece yarısına doğru Dereboyu'ndan bir duman yükseliyor. Çınaraltı Kahvesi yanıyor.",on:()=>{fireOn();},steps:[
 {d:"Çınaraltı Kahvesi yanıyor! Hemen git.",goto:()=>sh('cinaralti'),r:14,act:()=>say('Cengo',["Barış! Hüsnü Amca içerideydi, dumandan bayıldı! Çıkardık ama nefesi zor!","İtfaiye köprüde sıkıştı! Yangın tüpü lazım, benzinlikte var!"],()=>{setNPC('husnu',shop('cinaralti').x+5,shop('cinaralti').z+5);adv();})},
 {d:"En yakın benzinlikten yangın tüpü getir.",goto:()=>{const g=SHOPS.filter(s=>s.type==='benzin').sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];return {x:g.x,z:g.z};},r:7,act:()=>say('Pompacı',["Yangın mı? Al abi, iki tüp! Koş!"],()=>{addItem('Yangın tüpü',2);adv();})},
 {d:"Tüplerle kahveye dön ve yangını söndür.",goto:()=>sh('cinaralti'),r:10,act:()=>{fireOff();say('Barış',["(Tüpün pimini çektin. Beyaz bulut... Cengo ikinci tüple yanında. Alevler sönüyor.)",W_('Cengo',"Söndü! Söndü lan! Kardeşim benim!"),W_('Cengo',"Hüsnü Amca'yı Sağlık Merkezi'ne götürmemiz lazım. Benim Doğan kahvenin önünde, anahtar üstünde! Sen sür, ben amcayı yanına oturturum.")],()=>{addItem('Yangın tüpü',-2);adv();});}},
 {d:"Cengo'nun arabasına (ya da kendi aracına) bin, Hüsnü Amca'yı Aile Sağlığı Merkezi'ne (Çarşı) götür.",goto:()=>sh('saglik'),r:12,needCar:'any',onStart:()=>{NPCS.husnu.m.visible=false;spawnStoryCar('cinaralti',"Cengo'nun Doğan'ı");},act:()=>say('Doktor',["Duman zehirlenmesi, ama zamanında getirmişsiniz. Yaşlı ama sağlam bir yürek.",W_('Hüsnü Amca',"(Zayıf bir sesle) Evlat... su yatağını buldu yine. Sağ ol.")],()=>{F.hastane=true;NPCS.husnu.m.visible=true;adv();})},
 {d:"Cengo'yla konuş. Bir şey görmüş.",who:'cengo',act:()=>say('Cengo',["Barış, yangından hemen önce bir araba gördüm. Siyah cip. Tuna'nın arabası.",{t:"Kafam atıyor. Ne yapalım?",ch:[{t:"\"Tuna'yla ben konuşurum. Sakin.\"",go:()=>{F.tunaYol='konus';return["Peki. Ama yanında ben de olurum, uzaktan."];}},{t:"\"Bırak, meclis toplantısında hesabını veririz.\"",go:()=>{F.tunaYol='birak';return["...Haklısın. Kafa kafaya girmeyelim."];}}]}],()=>{if(F.tunaYol==='birak')S.st++;adv();})},
 {d:"Yenikent'te Dem Kafe'nin önünde Tuna'yı bul.",who:'tuna',act:()=>say('Tuna',[F.rusvet?"Barış? Ne işin var burada? Sen de bizdensin artık kanka, unutma. Parayı aldın.":"Barış... Ne istiyorsun?",F.rusvet?"Yangın mı? Bilmem. Ben sadece... Ferhat Bey 'kahveyi boşaltın' dedi. Yakmak... yakmak benim fikrim değildi.":"Yangın... Yemin ederim ben yakmadım. Kadir'in adamları. Ferhat Bey 'boşaltın' dedi, ben de arabayla onları getirdim. Bilmiyordum böyle olacağını.",{t:"Tuna'nın gözleri doldu.",ch:[{t:"\"Meclis toplantısında bunu anlatırsan, belki temize çıkarsın.\"",go:()=>{if(!F.rusvet||F.itibar>=2){F.tanik=true;return["...Tamam. Anlatacağım. Herkes bilsin. Lisedeki Tuna'yı hatırlıyor musun? O hâlâ burada bir yerde."];}return["Sana mı güveneyim? Sen de parayı aldın. İkimiz de aynı gemideyiz kanka. Hayır."];}},{t:"Bir şey demeden git.",go:()=>["(Arkanı döndün. Tuna arkandan bir şey söyledi ama duymadın.)"]}]}],adv)}
]},
{k:'BÖLÜM 6',t:'MAHALLE MECLİSİ',p:"Kuyulu Belediyesi'nin salonu tıklım tıklım. Ferhat Bey ön sırada, takım elbisesiyle. Arkada Hüsnü Amca, sargılı ellerle. Herkes Barış'a bakıyor.",steps:[
 {d:"Çarşı Meydanı'ndaki Kuyulu Belediyesi'ne git. Toplantı başlıyor.",goto:()=>({x:PL.belediye.x,z:PL.belediye.z}),r:8,act:()=>finale()}
]}];}
function sigTalk(id){const done=()=>{S.sig[id]=true;const n=Object.keys(S.sig).length;toast(`İmza ${n}/5`,NPCS[id].name);addItem('İmza dosyası',BAG['İmza dosyası']?0:1);if(n>=5)adv();};
 if(id==='husnu')return say('Hüsnü Amca',["İmza mı? Kırk yıldır bu kahvenin önünde çınar gölgesinde oturuyorum. Ver kalemi.","(Hüsnü Amca titrek bir elle imzaladı.)"],done);
 if(id==='kemal')return say('Kemal Usta',["Ferhat'a karşı mı? Ver bakayım. Hayri olsa ilk o imzalardı."],done);
 if(id==='sukru'){if(F.itibar>=1)return say('Bakkal Şükrü',["Senin için imzalarım evlat. Borcunu ödeyen adama güvenilir."],done);return say('Bakkal Şükrü',["Valla... bilemedim. Ferhat'ın adamları müşteri getiriyo. Benim de ekmek param...",{t:"Şükrü kararsız.",ch:[{t:"\"Şükrü abi, veresiye defterini ben kapatırım (50 ₺), sen de imzala.\"",if:()=>money>=50,go:()=>{addMoney(-50);F.itibar++;return[{t:"Hmm... Peki! Ver şunu. Ama benden duymadın.",fn:done}];}},{t:"\"Dereboyu giderse sıra Kuyulu'ya gelir.\"",go:()=>[{t:"...Haklısın. Kahrolsun. Ver kalemi.",fn:done}]}]}]);}
 if(id==='yasar')return say('Berber Yaşar',["İmza mı? Önce şu saçına bak bi! Ankara'da kim kesti bunu, inşaat makinesi mi?",{t:"Önce tıraş, sonra imza. Kural bu.",ch:[{t:"Tıraş ol (100 ₺)",if:()=>money>=100,go:()=>{addMoney(-100);if(P.m.userData.hair)P.m.userData.hair.scale.y=.75;return["(Yaşar on beş dakika boyunca hem kesti hem de mahallenin bütün dedikodusunu anlattı.)","İşte şimdi adama benzedin! Ver kalemi.",{t:"",fn:done}];}},{t:"\"Yaşar abi, saçım sonra, mahalle şimdi.\"",go:()=>["Hah! Babası gibi inatçı. Peki, imzalıyorum ama haftaya tıraşa geleceksin!",{t:"",fn:done}]}]}]);
 if(id==='gulsum'){if(!S.done.gulsumBag)return say('Gülsüm Teyze',["Evladım, imza atarım da şu dizlerim... Mahalle Market'ten (Ihlamurlu) bir poşet erzak alacaktım, taşıyamıyorum.","Sen alıp getirirsen, gönül rahatlığıyla imzalarım. Parası bende."],()=>{addMoney(120);S.done.gulsumNeed=true;toast('Gülsüm Teyze için erzak','Mahalle Market');});
  return say('Gülsüm Teyze',["Getirdin mi? Allah razı olsun evladım. Annene selam söyle, Nermin bizim can dostumuzdur.","(Gülsüm Teyze dualar ederek imzaladı.)"],done);}}
function adv(){const ch=CH[S.ch];S.st++;if(S.st>=ch.steps.length){S.ch++;S.st=0;if(S.ch<CH.length){setTimeout(()=>chapterCard(S.ch),600);}save();updateObj();return;}const st=ch.steps[S.st];if(st.onStart)st.onStart();if(st.multi)S.sig=S.sig||{};updateObj();save();}
function chapterCard(i){const c=CH[i];SFX.sting();$('cK').textContent=c.k;$('cH').textContent=c.t;$('cP').textContent=c.p;$('card').style.display='flex';unlock();$('cB2').style.display='none';$('cB').onclick=()=>{$('card').style.display='none';if(c.on)c.on();updateObj();playChapterCut(i);};}
function curStep(){const c=CH[S.ch];return c&&c.steps[S.st];}
function updateObj(){const c=CH[S.ch];if(!c){$('oT').textContent='SERBEST';$('oD').textContent='Hikâye bitti. Kuyulu\'da yaşamaya devam: teslimat işleri, tamir işleri, mahalle.';$('oX').textContent='';return;}const st=c.steps[S.st];$('oT').textContent=c.k+' · '+c.t;let d=st.d;if(st.multi)d+=` (${Object.keys(S.sig).length}/5)`;if(st.who==='gulsum'||(st.multi&&S.done.gulsumNeed&&!S.done.gulsumBag))d+= S.done.gulsumNeed&&!S.done.gulsumBag?' · Gülsüm Teyze için Mahalle Market\'ten erzak al.':'';$('oD').textContent=d;}
function stepTarget(){const st=curStep();if(!st)return JOB?{x:JOB.to.x,z:JOB.to.z}:null;if(st.who&&NPCS[st.who])return {x:NPCS[st.who].x,z:NPCS[st.who].z};if(st.multi){if(S.done.gulsumNeed&&!S.done.gulsumBag){const s=shop('mahmarket');return {x:s.x,z:s.z};}const r=st.multi.find(id=>!S.sig[id]);return r?{x:NPCS[r].x,z:NPCS[r].z}:null;}if(st.enter==='home')return {x:PL.home.x,z:PL.home.z};if(st.enter)return {x:shop(st.enter).x,z:shop(st.enter).z};if(st.desk)return null;if(st.goto||st.tgt)return (st.goto||st.tgt)();return null;}
// story helpers
function spawnCustomerCar(){const ih=LOTS.filter(l=>l.d==='ihlamur');const l=pick(ih);const f=frontOf(l);const x=f.x+f.nx*(SW+2.2),z=f.z+f.nz*(SW+2.2);const c=makeParked(x,z,f.nz?Math.PI/2:0,{col:'#7a8a9a',name:'Müşteri arabası (Fiat Tempra)'});c.keep=true;c.story='cust';PL.custCar=c;}
function spawnVanEvent(){const s=shop('demir');const dep=shop('depo');const start=nearestNode(s.x,s.z),goal=nearestNode(dep.x,dep.z);const path=bfs(start,goal);const m=carMesh({van:true,col:'#2b2b2b'});PL.van={m,path,i:0,x:start.x,z:start.z,goal:dep,v:9};m.position.set(start.x,0,start.z);}
function removeVan(){if(PL.van){scene.remove(PL.van.m);PL.van=null;}}
function nearestNode(x,z){let b=null,bd=1e9;for(const n of NODES.values()){const d=Math.hypot(n.x-x,n.z-z);if(d<bd){bd=d;b=n;}}return b;}
function bfs(a,b){const prev=new Map([[a.k,null]]);const q=[a];while(q.length){const n=q.shift();if(n===b)break;for(const e of n.e){const o=e.A===n?e.B:e.A;if(!prev.has(o.k)){prev.set(o.k,n);q.push(o);}}}const path=[];let c=b;while(c){path.unshift(c);c=prev.get(c.k);}return path;}
let FIRE=null;function fireOn(){const s=shop('cinaralti');const g=new THREE.Group();const fm=new THREE.MeshBasicMaterial({color:0xff7a1a,transparent:true,opacity:.85}),sm=new THREE.MeshBasicMaterial({color:0x333333,transparent:true,opacity:.45,depthWrite:false});const flames=[],smoke=[];
 for(let i=0;i<14;i++){const f=new THREE.Mesh(new THREE.ConeGeometry(rr(.4,.9),rr(1.5,3),6),fm);f.position.set(s.fx-s.nx*rr(1,4)+rr(-3,3)*(s.nz?1:0),rr(.5,4),s.fz-s.nz*rr(1,4)+rr(-3,3)*(s.nx?1:0));g.add(f);flames.push(f);}
 for(let i=0;i<22;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(rr(1,2.2),8,6),sm);p.position.set(s.fx,rr(4,25),s.fz);p.userData.v=rr(1.5,3);g.add(p);smoke.push(p);}
 const light=new THREE.PointLight(0xff7a2a,3,40);light.position.set(s.fx-s.nx*2,4,s.fz-s.nz*2);g.add(light);scene.add(g);FIRE={g,flames,smoke,light,s};}
function fireOff(){if(FIRE){scene.remove(FIRE.g);FIRE=null;}}
function finale(){const sc=(F.rusvet?0:2)+(F.kanit?2:0)+(F.tanik?1:0)+(F.imzaBelediye?1:0)+(F.itibar>=2?1:0)+(F.odedi?0:0);
 const lines=["(Salon kalabalık. Başkan masaya vurdu: \"Dere Rezidans projesi hakkında söz almak isteyen?\")",W_('Ferhat Bey',"Sayın başkan, bu proje mahalleye değer katacak. Çürük binalar, plansız dükkânlar... Biz geleceği getiriyoruz."),W_('Deniz',F.rusvet?"(Deniz salonun arkasında, kollarını kavuşturmuş, sana bakmıyor.)":"Mahallenin söyleyecekleri var. Barış Demir söz istiyor.")];
 const choices=[];
 if(F.rusvet)choices.push({t:"Ayağa kalk ve itiraf et: \"Ferhat'ın adamlarından para aldım. Geri veriyorum. Her şeyi anlatacağım.\"",go:()=>{F.itiraf=true;return["(Salonda bir uğultu. Ferhat Bey'in yüzü bembeyaz.)",...(F.kanit?["Kadir'in defterini masaya koydun. Sahte senetler, 'F.B. talimatı' notları..."]:[]),...(F.tanik?[W_('Tuna',"(Tuna ayağa kalktı) Ben de konuşacağım. Yangın gecesi oradaydım.")]:[]),{t:'',fn:()=>endGame(sc>=3?'kurtulus':'yarim')}];}});
 choices.push({t:F.rusvet?"Sessiz kal. Paranı al ve otur.":"Konuş: mahallenin hikâyesini, babanın dükkânını, yangını anlat.",go:()=>{if(F.rusvet)return["(Sustun. Ferhat Bey sana bakıp hafifçe başını salladı. Hüsnü Amca başını öne eğdi.)",{t:'',fn:()=>endGame('yalniz')}];
  const ex=[];if(F.kanit)ex.push("Kadir'in defterini masaya koydun: sahte senetler, babanın hastanedeyken 'imzaladığı' senet, altında 'F.B. talimatı – dere hattı'.");if(F.tanik)ex.push(W_('Tuna',"(Tuna ayağa kalktı) Yangın gecesi Kadir'in adamlarını ben getirdim. Ferhat Bey 'boşaltın' dedi. Utanıyorum."));if(F.imzaBelediye)ex.push("Beş esnafın imzalı dilekçesi başkanın önünde.");ex.push(W_('Hüsnü Amca',"(Sargılı elini kaldırdı) Kırk yıldır bu mahalledeyim. Bu çocuk benim hayatımı kurtardı."));
  return [...ex,{t:'',fn:()=>endGame(sc>=4?'zafer':'yarim')}];}});
 say('Başkan',[...lines,{t:"Söz sende.",w:'Başkan',ch:choices}]);}
function endGame(type){S.ending=type;const E={
 zafer:['ZAFER',"Meclis projeyi oybirliğiyle reddetti. Kadir'in sahte senetleri savcılığa gitti, Ferhat İnşaat ihaleden men edildi. Demir Oto'nun kepengi yeniden açıldı; tabelayı Kemal Usta astı. Çınaraltı Kahvesi yeniden boyandı ve Hüsnü Amca'nın tabure yine aynı yerde. Deniz bir akşam kafesinin önünde sana bir kahve uzattı: \"Dere yatağını buldu, değil mi?\""],
 yarim:['YARIM ZAFER',"Proje askıya alındı ama tamamen iptal edilmedi. Kadir mahalleden çekildi, borç meselesi kapandı. Mahalle sana minnettar ama yorgun. Demir Oto açık, Çınaraltı Kahvesi ayakta. Ferhat İnşaat'ın tabelası hâlâ derenin karşısında duruyor. Mücadele bitmedi; sadece biraz nefes alındı."],
 kurtulus:['GEÇ GELEN DOĞRU',"İtirafın salonu sarstı. Parayı belediye kasasına bağışladın; delillerle birlikte proje iptal edildi. Cengo bir hafta seninle konuşmadı, sonra kahvede yanına oturup çayını uzattı. Deniz'in güvenini kazanmak daha uzun sürecek. Ama mahalle, hata yapıp geri döneni affetmeyi bilir."],
 yalniz:['YALNIZ',"Proje onaylandı. İş makineleri Dereboyu'na girdi. Hesabında para var, ama Kuyulu'da selam veren kalmadı. Annen akşam yemeğinde gözlerini kaçırıyor. Cengo numaranı silmiş. Bir akşam derenin kenarında tek başına oturdun; su hâlâ akıyordu, ama artık başka bir yatakta."]}[type];
 setTimeout(()=>{$('cK').textContent='SON';$('cH').textContent=E[0];$('cP').textContent=E[1]+" (Oyun serbest modda devam ediyor.)";$('card').style.display='flex';unlock();$('cB2').style.display='inline-block';$('cB2').onclick=()=>showSeri();$('cB').onclick=()=>{$('card').style.display='none';$('cB2').style.display='none';playEndingCut(type);};S.ch=CH.length;S.st=0;updateObj();save();if(type==='zafer'||type==='yarim'||type==='kurtulus'){addMoney(type==='zafer'?3000:1000);}},500);}

// ---------------- jobs (side money) ----------------
let JOB=null;
function offerJob(fromShop){const c=SHOPS.filter(s=>s!==fromShop&&s.type!=='depo'&&s.type!=='ofis').map(s=>[Math.hypot(s.x-fromShop.x,s.z-fromShop.z),s]).filter(a=>a[0]>200&&a[0]<1300);if(!c.length)return null;const [d,s]=pk(c);return {from:fromShop,to:s,d,pay:Math.round(60+d*.25),item:pk(['koli','poşet','paket','sipariş','fatura zarfı','yedek parça','çay tepsisi'])};}
function sideText(){const e=$('side');if(!JOB){e.style.display='none';return;}e.style.display='block';const d=Math.hypot(JOB.to.x-P.x,JOB.to.z-P.z);e.textContent=`Yan iş: ${JOB.item} → ${JOB.to.name} · ${d>1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m'} · ${JOB.pay} ₺`;}

// ---------------- interiors ----------------
const ISC=new THREE.Scene();ISC.background=new THREE.Color(0x15110d);ISC.add(new THREE.HemisphereLight(0xfff3e0,0x5a4a3a,0.9));const iL=new THREE.PointLight(0xfff0d6,1.4,40);iL.position.set(0,3.2,0);ISC.add(iL);let ROOM=null;
const RS={market:[14,10,'#ece9e2','#d8dcdd'],berber:[8,6,'#f2ede4','#bfa98e'],kahve:[11,9,'#d9c7a8','#8a6a4a'],kafe:[12,9,'#e8dccb','#8a6a4a'],eczane:[8,7,'#f6f7f6','#dbe7dd'],firin:[8,6,'#efe2c8','#c49a62'],tamir:[14,10,'#b9b6ae','#6d6a65'],galeri:[16,12,'#f0f0f0','#bdbdbd'],dukkan:[8,6,'#ece6da','#c8bba4'],saglik:[10,8,'#f2f5f4','#d0dad6'],ofis:[12,9,'#e9ecee','#7a6a5a'],depo:[16,12,'#8e8a82','#5c5953'],home:[11,9,'#efe4cf','#9a6a44']};
const KEEP={market:['Kasiyer','Hoş geldin abi, buyur.'],berber:['Kalfa','Buyur abi, otur. Usta dışarıda, ben bakarım.'],kahve:['Ocakçı','Çay mı, kahve mi? Okey masası dolu, tavla boş.'],kafe:['Garson','Hoş geldiniz! Ne alırsınız?'],eczane:['Eczacı','İyi günler, buyurun.'],firin:['Fırıncı','Ekmek yeni çıktı, sıcacık!'],tamir:['Çırak','Usta dışarıda abi. Bir şey mi lazım?'],galeri:['Galerici','Gel abi gel, bugün sana özel fiyat.'],dukkan:['Dükkân sahibi','Buyur kardeşim.'],saglik:['Hemşire','Geçmiş olsun, buyurun.'],ofis:['Sekreter','Ferhat Bey toplantıda. Randevunuz var mı?'],depo:null,home:null};
const BUY={market:[['Su',10],['Ekmek',15],['Çikolata',30],['Sigara böreği',40]],kahve:[['Çay',10],['Türk kahvesi',40]],kafe:[['Latte',80],['Tost',90],['Limonata',60]],firin:[['Ekmek',15],['Poğaça',25],['Simit',20]],eczane:[['Yara bandı',30],['Kolonya',60]],dukkan:[['Hediyelik',120]],tamir:[],berber:[],galeri:[],saglik:[],ofis:[]};
function buildRoom(Sh){if(ROOM)ISC.remove(ROOM.g);const isHome=Sh==='home';const T_=isHome?'home':Sh.int;const [w,d,wc,fc]=RS[T_]||RS.dukkan;const g=new THREE.Group();const h=3.6;const M=c=>new THREE.MeshStandardMaterial({color:C(c),roughness:.85});
 const room=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:C(wc),side:THREE.BackSide,roughness:.9}));room.position.y=h/2;g.add(room);const fl=new THREE.Mesh(new THREE.PlaneGeometry(w,d),M(fc));fl.rotation.x=-Math.PI/2;fl.position.y=.01;g.add(fl);
 const obst=[];const add=(bw,bh,bd,c,x,y,z,solid)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),M(c));m.position.set(x,y,z);m.castShadow=true;g.add(m);if(solid!==false&&y<1.5)obst.push([x-bw/2,x+bw/2,z-bd/2,z+bd/2]);return m;};
 const name=isHome?'Lale Apartmanı · Ev':Sh.name;if(!isHome&&T_!=='depo'){const [t,asp]=signTex(name,Sh.col);const sg=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w-1,asp*1.0),1.0),new THREE.MeshBasicMaterial({map:t}));sg.position.set(0,2.9,-d/2+.02);g.add(sg);}
 add(1.6,2.4,.05,'#3a2f26',0,1.2,d/2-.03,false);
 let keeper=null,kp=[w/2-2,-d/2+1.4];const extra=[];
 if(T_==='market'){for(let r=0;r<3;r++){const x=-w/2+2.5+r*3.2;add(1.1,1.9,d*.5,'#d8d4cc',x,.95,.2);for(let k=0;k<10;k++)for(let lv=0;lv<3;lv++)add(.25,.3,.25,pk(['#c0392b','#2c6fbb','#e0a02a','#2f8a4c','#7a3fa0','#e8e1cf']),x+(k%2?.32:-.32),.55+lv*.55,.2-d*.2+k*(d*.4/9),false);}add(2.2,1,.8,'#6b5a4a',w/2-2,.5,d/2-2.6);kp=[w/2-2,d/2-3.5];add(1.2,2,.7,'#dfe8ec',-w/2+.8,1,-d/2+1.5);}
 else if(T_==='berber'){for(let i=0;i<3;i++){const x=-w/2+1.6+i*2.2;add(.7,1,.7,'#2a211a',x,.5,-d/2+1.6);add(1.2,1.4,.05,'#bfd3dc',x,1.9,-d/2+.05,false);}kp=[w/2-1.4,-d/2+2.2];}
 else if(T_==='kahve'||T_==='kafe'){const n=T_==='kahve'?3:4;for(let i=0;i<n;i++)for(let j=0;j<2;j++){const x=-w/2+2+i*((w-4)/(n-1)),z=-.4+j*2.6;add(.9,.75,.9,T_==='kahve'?'#6e4a2c':'#7a5232',x,.38,z);add(.4,.45,.4,'#3a2f25',x+.75,.22,z,false);add(.4,.45,.4,'#3a2f25',x-.75,.22,z,false);if(T_==='kahve'){add(.5,.04,.35,'#c9a46a',x,.77,z,false);extra.push([x+.75,z]);}}add(w-3,1,.7,'#5a3e2a',0,.5,-d/2+1.5);kp=[0,-d/2+.8];}
 else if(T_==='eczane'){add(w-2,1,.7,'#f8f8f8',0,.5,-d/2+2);for(let i=0;i<5;i++)add(1.2,2.4,.4,'#e3ece6',-w/2+1+i*1.5,1.2,-d/2+.25,false);kp=[0,-d/2+1.2];}
 else if(T_==='firin'){add(w-2,1,.8,'#d8b98a',0,.5,-d/2+2);for(let i=0;i<4;i++)for(let k=0;k<6;k++)add(.5,.18,.25,'#c98a3a',-w/2+1.4+k*.9,1.3+i*.4,-d/2+.4,false);add(1.8,2,1,'#8a3a2a',w/2-1.2,1,-d/2+.7);kp=[0,-d/2+1.3];}
 else if(T_==='tamir'){const c=carMesh({col:pk(CARCOL)});scene.remove(c);g.add(c);c.position.set(-2,1.2,0);add(3,.15,5,'#c0392b',-2,1,0,true);add(.2,1.2,.2,'#555',-3.4,.6,-2.2);add(.2,1.2,.2,'#555',-.6,.6,-2.2);for(let i=0;i<6;i++)add(.7,.7,.25,'#1a1a1a',w/2-1,.35+i*0,-d/2+1+i*.9,false);add(2.5,1,.8,'#7a6a5a',w/2-2.5,.5,d/2-2.5);kp=[w/2-2.5,d/2-3.4];}
 else if(T_==='galeri'){for(let i=0;i<3;i++){const c=carMesh({col:pk(CARCOL)});scene.remove(c);g.add(c);c.position.set(-w/2+3+i*5,0,0);c.rotation.y=.5;obst.push([-w/2+1.5+i*5,-w/2+4.5+i*5,-2.5,2.5]);}add(2,.8,1,'#6b5a4a',w/2-2,.4,-d/2+2);kp=[w/2-2,-d/2+1.2];}
 else if(T_==='saglik'){add(2,.6,.9,'#ffffff',-w/2+1.5,.5,-d/2+2);add(2,.6,.9,'#ffffff',-w/2+1.5,.5,0);add(2.5,1,.7,'#dfe6e4',w/2-2,.5,-d/2+2);kp=[w/2-2,-d/2+1.2];}
 else if(T_==='ofis'){add(3,.8,1.4,'#3a2a1e',0,.4,-d/2+2.5);add(1,1.2,1,'#1b2631',0,.6,-d/2+1.3,false);add(.5,1.6,.5,'#2f6f3a',w/2-1,.8,-d/2+1);kp=[0,-d/2+1.3];}
 else if(T_==='depo'){for(let i=0;i<10;i++)add(1.6,1.6,1.6,'#9a7b52',-w/2+1.5+(i%5)*2.2,.8+(i>4?1.6:0),-d/2+1.5,i<5);for(let i=0;i<6;i++)add(1.2,1.2,1.2,'#8a6b42',w/2-2,.6,-2+i*1.5);add(2,.8,1,'#4a3a2a',0,.4,0);const lamp=new THREE.PointLight(0xffd28a,1.2,12);lamp.position.set(0,2,0);g.add(lamp);add(.4,.05,.3,'#e8e0c8',0,.83,0,false);PL.desk={x:0,z:0};kp=null;}
 else if(T_==='giyim'){for(let r=0;r<3;r++){const x=-w/2+2.5+r*3;add(.06,1.6,3,'#999',x,.8,0);add(2.4,.04,.04,'#999',x,1.6,-1.4,false);add(2.4,.04,.04,'#999',x,1.6,1.4,false);for(let k=0;k<9;k++)add(.5,.75,.1,pk(['#b32b25','#1f3a6b','#f2f0ea','#1f1f1f','#5a6a3a','#c9a43a','#8e44ad','#2f4a72']),x+(k%2?.25:-.25),1.15,-1.3+k*.32,false);}add(1.2,2.2,.06,'#cfd8dc',w/2-.1,1.3,1.5,false);add(2.2,1,.7,'#6a5a4a',w/2-2,.5,-d/2+2);kp=[w/2-2,-d/2+1.2];}
 else if(T_==='mobilya'){add(2.6,.5,.9,'#6a4a7a',-w/2+2,.25,-1);add(2.6,.6,.25,'#6a4a7a',-w/2+2,.7,-1.4);add(1.6,.9,.08,'#111',-w/2+.2,1.2,2,false);add(2.2,.25,2.3,'#4a6a9a',2,.3,2.5);add(.8,1.9,.7,'#e8e8e8',w/2-.6,.95,-1);add(1.4,2,.35,'#6a4a32',0,1,-d/2+.25);add(3,.02,2,'#8a2a22',0,.02,0,false);add(2.2,1,.7,'#6a5a4a',w/2-2,.5,d/2-2.5);kp=[w/2-2,d/2-3.4];}
 else if(T_==='home'){add(3,.8,1,'#7a3b2e',-w/2+2,.4,-d/2+1);add(2.6,.05,1.8,'#a0522d',-w/2+2,.02,-d/2+2.6,false);add(1.4,.9,.5,'#222',w/2-1,1,-d/2+.3);add(2,.7,1,'#d9d0c0',0,.35,0);add(2,.5,2.2,'#e8e0d0',w/2-1.4,.25,d/2-2.2);PL.bed={x:w/2-1.4,z:d/2-2.2};kp=null;homeFurniture(add,w,d);
  if(S.ch<=1){const a=person({shirt:'#7a5a6a',scarf:'#a05a6a',pants:'#3a2f2f'});scene.remove(a);g.add(a);a.position.set(-2,0,-.5);a.rotation.y=.6;const e=person({shirt:'#2c6fbb',pants:'#2a2a2a',hairc:'#3b2a1d'});scene.remove(e);g.add(e);e.position.set(1,0,-1);e.rotation.y=-.3;}}
 else {add(w-2,1,.7,'#cfc6b6',0,.5,-d/2+2);kp=[0,-d/2+1.2];}
 if(kp){keeper=person({shirt:pk(['#f4f1ea','#2a4d7a','#3a3a3a','#7a3b2e']),apron:T_==='firin'||T_==='kafe'||T_==='kahve'?'#f4f1ea':T_==='eczane'||T_==='saglik'?'#ffffff':undefined});scene.remove(keeper);g.add(keeper);keeper.position.set(kp[0],0,kp[1]);keeper.rotation.y=Math.atan2(-kp[0],d/2-kp[1]);}
 for(const [x,z] of extra){const p=person({hairc:'#bbbbbb',mustache:true,shirt:pk(['#5a4a3a','#3a3a3a','#4a4a5a'])});scene.remove(p);g.add(p);p.position.set(x,-.38,z);p.userData.legL.rotation.x=-1.4;p.userData.legR.rotation.x=-1.4;p.rotation.y=-Math.PI/2;}
 ISC.add(g);ROOM={g,w,d,sh:Sh,keeper,obst,door:[0,d/2-.6],T:T_};iL.distance=Math.max(w,d)*2;}
function enterShop(Sh){if(P.car)return;if(!shopGate(Sh))return;const st=curStep();if(st&&st.night&&st.enter===Sh.id){const h=(clockMin/60)%24;if(h>6&&h<21){toast('Kapı kilitli','Gece gel ya da evde uyu');return;}}
 fadeDo(Sh==='home'?'Ev':Sh.name,()=>{buildRoom(Sh);P.inside=Sh;scene.remove(P.m);ISC.add(P.m);P.ix=0;P.iz=ROOM.d/2-1.5;P.h=Math.PI;camYaw=Math.PI;P.m.position.set(0,0,P.iz);camera.position.set(0,3.2,ROOM.d/2-.3);
  if(st&&st.enter&&(st.enter===(Sh==='home'?'home':Sh.id)))setTimeout(()=>st.act(),350);});}
function exitShop(){const Sh=P.inside;if(!Sh)return;fadeDo('',()=>{ISC.remove(P.m);scene.add(P.m);P.inside=null;const o=Sh==='home'?PL.home:Sh;P.x=o.x+o.nx*1.5;P.z=o.z+o.nz*1.5;camYaw=Math.atan2(-o.nx,-o.nz)+Math.PI;camera.position.set(P.x+o.nx*7,4,P.z+o.nz*7);});}
function talkKeeper(){const Sh=ROOM.sh,T_=ROOM.T;const [who,hello]=KEEP[T_]||['Esnaf','Buyur.'];const ch=[];
 for(const [it,pr] of (BUY[T_]||[]))ch.push({t:`${it} al (${pr} ₺)`,if:()=>money>=pr,go:()=>{addMoney(-pr);addItem(it);return[pk(['Afiyet olsun!','Güle güle kullan.','Hayırlı olsun abi.','Buyur, başka?'])];}});
 if(Sh.id==='mahmarket'&&S.done.gulsumNeed&&!S.done.gulsumBag)ch.unshift({t:"Gülsüm Teyze'nin erzakını al (120 ₺)",if:()=>money>=120,go:()=>{addMoney(-120);S.done.gulsumBag=true;addItem('Erzak poşeti');updateObj();return["Gülsüm Teyze için mi? Selam söyle, pirincini de koydum."];}});
 if(T_==='berber')ch.unshift({t:'Saç ve sakal',go:()=>barberMenu()});
 if(T_==='galeri'){ch.push({t:'Araç satın al',go:()=>galeriMenu()});if(OWN.some(c=>c!==P.car))ch.push({t:'Aracımı sat',go:()=>sellMenu()});}
 if(T_==='tamir'&&Sh.id==='kemal')ch.push({t:'Tamir işi var mı? (araba getir)',go:()=>{if(PL.repairJob)return['Önce elindekini bitir.'];spawnRepairJob();return['Var! Bir müşterinin arabası yolda kalmış. Haritada işaretli, getir buraya.'];}});
 if(JOB&&JOB.to===Sh)ch.unshift({t:`${JOB.item} teslim et`,go:()=>{addMoney(JOB.pay);const f=JOB.from.name;JOB=null;sideText();return[`${f} mi yolladı? Sağ ol kardeşim.`];}});
 else if(!JOB&&!['saglik','ofis'].includes(T_))ch.push({t:'Teslimat işi var mı?',go:()=>{const j=offerJob(Sh);if(!j)return['Şu an yok.'];return[{t:`${j.to.name} için bir ${j.item} var, ${Math.round(j.d)} metre. ${j.pay} ₺ veririm.`,ch:[{t:'Tamam, götürürüm.',go:()=>{JOB=j;sideText();return['Eyvallah.'];}},{t:'Şimdi olmaz.',go:()=>['Peki.']}]}];}});
 extraKeeperChoices(T_,Sh,ch);mgKeeperChoices(T_,Sh,ch);ch.push({t:'Sohbet et',go:()=>[keeperChat(T_)]});ch.push({t:'Görüşürüz',go:()=>[]});say(who+' · '+Sh.name,[{t:hello,ch}]);}
function keeperChat(T_){const base=['Bu mahallede esnaflık zor iş, ama komşuluk var.','Kira, fatura... Allah kerim.','Ferhat İnşaat\'ın adamları geçen gün yine geldi, ölçü aldılar.','Hüsnü Amca olmasa bu mahalle çoktan dağılırdı.','Sarı Kadir\'den uzak dur evlat, faizi faiz doğurur.','Gençler hep Yenikent\'e gidiyo, yeni siteler, kafeler...','Akşamları millet meydana iner, dükkân boşalır.'];if(S.ending==='zafer')return pk(['Duydun mu, proje iptal! Sen yaptın bunu evlat.','Demir Oto açılmış, hayırlı olsun!']);if(S.ending==='yalniz')return pk(['...Buyur. Başka bir şey?','Sizin gibilere satış yapmak zorundayız.']);return pk(base);}
function spawnRepairJob(){const l=pk(LOTS.filter(l=>l.d!=='sanayi'));const f=frontOf(l);const c=makeParked(f.x+f.nx*(SW+2.2),f.z+f.nz*(SW+2.2),f.nz?Math.PI/2:0,{col:pk(CARCOL),name:'Arızalı müşteri arabası'});c.keep=true;c.job=true;PL.repairJob=c;toast('Tamir işi','Arabayı Kemal Usta\'ya getir');}
function stepInside(dt,ix,iz){const Rm=ROOM;const l=Math.hypot(ix,iz);if(l>.05){const fx=Math.sin(camYaw),fz=Math.cos(camYaw);let vx=fx*iz-fz*ix,vz=fz*iz+fx*ix;const vl=Math.hypot(vx,vz)||1;vx/=vl;vz/=vl;const sp=3*Math.min(1,l);let nx=P.ix+vx*sp*dt,nz=P.iz+vz*sp*dt;nx=Math.max(-Rm.w/2+.4,Math.min(Rm.w/2-.4,nx));nz=Math.max(-Rm.d/2+.4,Math.min(Rm.d/2-.4,nz));let ok=true;for(const [a,b,c,d] of Rm.obst)if(nx>a-.3&&nx<b+.3&&nz>c-.3&&nz<d+.3)ok=false;if(ok){P.ix=nx;P.iz=nz;}P.h=Math.atan2(vx,vz);P.t+=dt*8;walkAnim(P.m,P.t,.6);}else walkAnim(P.m,0,0);
 P.m.position.set(P.ix,0,P.iz);P.m.rotation.y+=angDiff(P.m.rotation.y,P.h)*Math.min(1,dt*12);const dD=Math.hypot(Rm.door[0]-P.ix,Rm.door[1]-P.iz);const dK=Rm.keeper?Math.hypot(Rm.keeper.position.x-P.ix,Rm.keeper.position.z-P.iz):99;const dDesk=PL.desk&&Rm.T==='depo'?Math.hypot(PL.desk.x-P.ix,PL.desk.z-P.iz):99;const dBed=Rm.T==='home'?Math.hypot(PL.bed.x-P.ix,PL.bed.z-P.iz):99;
 setPrompt(dlg.open?'':dD<1.6?'<kbd>E</kbd>Dışarı çık':dK<3?'<kbd>E</kbd>Konuş':homePrompt()?homePrompt():dDesk<2.2?'<kbd>E</kbd>Masayı incele':dBed<2.2?'<kbd>E</kbd>Uyu (sabaha kadar)':Rm.T==='home'&&Math.hypot(-2-P.ix,-.5-P.iz)<2.5&&S.ch<=1?'<kbd>E</kbd>Annenle konuş':'');if(Rm.keeper)Rm.keeper.rotation.y=Math.atan2(P.ix-Rm.keeper.position.x,P.iz-Rm.keeper.position.z);
 const cpos=new THREE.Vector3(P.ix*.35,3.3,Rm.d/2-.4);if(P.iz>Rm.d/2-3)cpos.set(-Math.sign(P.ix||1)*(Rm.w/2-.6),3.2,-Rm.d/2+.6);camera.position.lerp(cpos,Math.min(1,dt*4));camera.lookAt(P.ix,1.1,P.iz);}
function interactInside(){const Rm=ROOM;const dD=Math.hypot(Rm.door[0]-P.ix,Rm.door[1]-P.iz);if(dD<1.6){exitShop();return;}
 if(Rm.keeper&&Math.hypot(Rm.keeper.position.x-P.ix,Rm.keeper.position.z-P.iz)<3){talkKeeper();return;}
 if(Rm.T==='depo'&&Math.hypot(PL.desk.x-P.ix,PL.desk.z-P.iz)<2.2){const st=curStep();if(st&&st.desk)st.act();else say('Barış',['(Masada boş kâğıtlar var.)']);return;}
 if(Rm.T==='home'){if(homeInteract())return;if(Math.hypot(PL.bed.x-P.ix,PL.bed.z-P.iz)<2.2){fadeDo('Uyudun… Sabah oldu.',()=>{NEED.en=PL.furn.has('yatak')?100:85;NEED.hun=Math.max(0,NEED.hun-15);standUp();clockMin=Math.floor(clockMin/1440)*1440+1440+8*60;save();applyTime();});return;}
  if(S.ch<=1&&Math.hypot(-2-P.ix,-.5-P.iz)<2.5){say('Annen Nermin',[pk(["Yemek ocakta oğlum, karnını doyur.","Kemal Usta'ya git dedim, gittin mi?","Baban da böyle geç gelirdi eve. Dikkat et kendine."])]);}}}

// ---------------- traffic & pedestrians ----------------
function makeParked(x,z,h,o){o=o||{};const m=vehMesh(o.type||'sedan',o);const c={m,x,z,h,v:0,pitch:0,name:o.name||'Araba'};m.position.set(x,0,z);m.rotation.y=h;makeVeh(c,o);PARKED.push(c);return c;}
const nightK=()=>{const h=(clockMin/60)%24;return h<5.5||h>20.5?1:h<7?(7-h)/1.5:h>19?(h-19)/1.5:0;};
function edgePos(e,s,dir,lane){const A=e.A,B=e.B;const dx=(B.x-A.x)/e.len,dz=(B.z-A.z)/e.len;const fx=dx*dir,fz=dz*dir;const x=A.x+dx*s,z=A.z+dz*s;return {x:x-fz*lane,z:z+fx*lane,fx,fz};}
function randomEdgeNear(x,z,rmin,rmax,flt){for(let k=0;k<25;k++){const e=EDGES[Math.floor(rnd()*EDGES.length)];if(flt&&!flt(e))continue;const mx=(e.A.x+e.B.x)/2,mz=(e.A.z+e.B.z)/2;const d=Math.hypot(mx-x,mz-z);if(d>rmin&&d<rmax)return e;}return null;}
const LINES=[["Abi saat kaç? ...Eyvallah."],["Bu mahallede herkes herkesi tanır. Sen Hayri'nin oğlu musun? Allah rahmet eylesin, iyi adamdı."],["Kira yine artmış. Bu gidişle Yenikent'e taşınamayız, burada da kalamayız."],["Ferhat İnşaat'ın afişlerini gördün mü? 'Geleceğe yatırım' diyolar. Kimin geleceği?"],["Kafa yapma bilader, maç var bu akşam."],["Evladım, iyi günler. Annene selam söyle."],["Çınaraltı'nda çay hâlâ beş lira. Başka yerde bulamazsın."],["Sanayide iş var diyolar, ama Kadir'in adamları dolaşıyo."],["Dereboyu'nda balık tutan çocuklar var hâlâ, inanır mısın?"],["Bu gece meydanda konser varmış, sen de gel."],["Otobüs yine gecikti. Bu mahallede her şey gecikir zaten."]];
function updatePop(){const nk=nightK();
 for(let i=AI.length-1;i>=0;i--){const a=AI[i];if(!a.chase&&Math.hypot(a.m.position.x-P.x,a.m.position.z-P.z)>360){scene.remove(a.m);AI.splice(i,1);}}
 if(AI.length<(17-nk*9)*Q.pop){const e=randomEdgeNear(P.x,P.z,80,300);if(e){spawnAI(e);}}
 for(let i=PEDS.length-1;i>=0;i--){const a=PEDS[i];if(Math.hypot(a.m.position.x-P.x,a.m.position.z-P.z)>200){scene.remove(a.m);PEDS.splice(i,1);}}
 spawnPedD();
 for(let i=PARKED.length-1;i>=0;i--){const c=PARKED[i];if(c.keep||c===P.car)continue;if(Math.hypot(c.x-P.x,c.z-P.z)>240){scene.remove(c.m);PARKED.splice(i,1);}}
 spawnParkedNear();}

// ---------------- input ----------------
const keys={};let dragging=false,lx=0,ly=0,started=false;
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=true;if(!started)return;if(MG.on){mgKey(k,e);if(k===' '||k.startsWith('arrow'))e.preventDefault();return;}if(CUT.on){if(['e',' ','enter','escape'].includes(k))endCut();e.preventDefault();return;}if(k==='escape'&&performance.now()-lockLostAt<450){e.preventDefault();return;}if(k==='escape'||k==='p'){e.preventDefault();if(PH.open){phone(false);return;}if(mapOpen){toggleMap();return;}if(paused){setPause(false);return;}if(dlg.open||$('card').style.display==='flex')return;setPause(true);return;}if(paused){keys[k]=false;return;}if(k==='t'&&!dlg.open&&$('card').style.display!=='flex'){phone(!PH.open);return;}if(PH.open){keys[k]=false;return;}if($('card').style.display==='flex'){if(k==='enter'||k===' '||k==='e')$('cB').click();return;}
 if(dlg.open){if((k==='e'||k===' '||k==='enter')&&!dlg.cur.ch)nextLine();if(['1','2','3','4','5','6','7','8'].includes(k))choose(+k-1);e.preventDefault();return;}
 if(k==='r')radioNext();if(k==='h')horn();if(k==='l')toggleLights();if(k==='z')blink('L');if(k==='x')blink('R');if(k==='e')interact();if(k==='f')toggleCar();if(k==='m')toggleMap();if(k===' '){e.preventDefault();jump();}if(k==='c')sitToggle();if(k==='g')wave();if(k==='y')snack();});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});
canvas.addEventListener('mousedown',e=>{if(!isTouch&&canvas.requestPointerLock&&started){if(!MLOCK())tryLock();return;}dragging=true;lx=e.clientX;ly=e.clientY;});addEventListener('mouseup',()=>dragging=false);
addEventListener('mousemove',e=>{if(MLOCK()){if(MG.on||uiOpen())return;camYaw-=e.movementX*.0026*SET.sens;camPitch=Math.max(-.45,Math.min(1.2,camPitch+e.movementY*.0022*SET.sens*(SET.invY?-1:1)));return;}if(!dragging)return;camYaw-=(e.clientX-lx)*.006*SET.sens;camPitch=Math.max(.05,Math.min(1.1,camPitch+(e.clientY-ly)*.004*SET.sens*(SET.invY?-1:1)));lx=e.clientX;ly=e.clientY;});
let joy={x:0,y:0,id:null},camT=null,runT=false;
if(isTouch){document.body.classList.add('touch');$('touch').style.display='block';const J=$('joy'),K=$('knob');
 J.addEventListener('touchstart',e=>{joy.id=e.changedTouches[0].identifier;e.preventDefault();},{passive:false});
 addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(t.identifier===joy.id){const r=J.getBoundingClientRect();let x=(t.clientX-r.left-65)/50,y=(t.clientY-r.top-65)/50;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}joy.x=x;joy.y=y;K.style.left=(40+x*40)+'px';K.style.top=(40+y*40)+'px';}else if(camT&&t.identifier===camT.id){camYaw-=(t.clientX-camT.x)*.008*SET.sens;camPitch=Math.max(.05,Math.min(1.1,camPitch+(t.clientY-camT.y)*.005*SET.sens*(SET.invY?-1:1)));camT.x=t.clientX;camT.y=t.clientY;}}e.preventDefault();},{passive:false});
 addEventListener('touchend',e=>{for(const t of e.changedTouches){if(t.identifier===joy.id){joy={x:0,y:0,id:null};K.style.left='40px';K.style.top='40px';}if(camT&&t.identifier===camT.id)camT=null;}});
 canvas.addEventListener('touchstart',e=>{const t=e.changedTouches[0];if(t.clientX>innerWidth*.4)camT={id:t.identifier,x:t.clientX,y:t.clientY};},{passive:true});
 $('tE').addEventListener('touchstart',e=>{e.preventDefault();if(dlg.open){if(!dlg.cur.ch)nextLine();}else interact();},{passive:false});$('tF').addEventListener('touchstart',e=>{e.preventDefault();toggleCar();},{passive:false});
 $('tR').addEventListener('touchstart',e=>{e.preventDefault();runT=!runT;$('tR').style.background=runT?'rgba(242,177,52,.88)':'rgba(255,255,255,.3)';},{passive:false});$('tM').addEventListener('touchstart',e=>{e.preventDefault();toggleMap();},{passive:false});$('tJ').addEventListener('touchstart',e=>{e.preventDefault();jump();},{passive:false});}
let mapOpen=false;function toggleMap(){if(P.inside)return;mapOpen=!mapOpen;$('big').style.display=mapOpen?'flex':'none';if(mapOpen)unlock();else tryLock();if(mapOpen)drawBig();}$('big').addEventListener('click',e=>{if(e.target.id==='big')toggleMap();});
function nearShop(){let b=null,bd=3.2;for(const s of SHOPS){const d=Math.hypot(s.x-P.x,s.z-P.z);if(d<bd){bd=d;b=s;}}const dh=Math.hypot(PL.home.x-P.x,PL.home.z-P.z);if(dh<bd)return 'home';return b;}
function nearNPC(){let b=null,bd=3;for(const id in NPCS){const n=NPCS[id];if(!n.m.visible)continue;const d=Math.hypot(n.x-P.x,n.z-P.z);if(d<bd){bd=d;b=n;}}return b;}
function nearPed(){let b=null,bd=2.6;for(const a of PEDS){const d=Math.hypot(a.m.position.x-P.x,a.m.position.z-P.z);if(d<bd){bd=d;b=a;}}return b;}
function nearCar(){let b=null,bd=3.8;for(const c of PARKED){if(c.locked||c.ambient)continue;const d=Math.hypot(c.x-P.x,c.z-P.z);if(d<bd){bd=d;b=c;}}return b;}
function interact(){if(P.inside){interactInside();return;}if(jobInteract())return;if(P.car){carInteract();return;}const st=curStep();const n=nearNPC();
 if(n){if(st&&st.who===n.id){st.act();return;}if(st&&st.multi&&st.multi.includes(n.id)&&!S.sig[n.id]){st.act(n.id);return;}npcChat(n);return;}
 const s=nearShop();if(s){enterShop(s);return;}if(eventInteract())return;if(transportInteract())return;if(animalInteract())return;const p=nearPed();if(p){if(!p.stay)p.pause=5;if(!p.sit)p.m.rotation.y=Math.atan2(P.x-p.m.position.x,P.z-p.m.position.z);pedTalk(p);}}
function npcChat(n){n.m.rotation.y=Math.atan2(P.x-n.x,P.z-n.z);const E=S.ending;const L={
 ali:["Abi bana bi su alır mısın? Şaka şaka. Sana bi şey diyim: Kadir'in minibüsü hep gece çıkıyo.","Elif abla bana matematik çalıştırıyo. Ben de ona mahallenin dedikodusunu anlatıyom."],
 husnu:["Otur bir çay iç. Acele eden yolda kalır.","Baban bu masada tavla oynardı. Hiç yenemedi beni, ama hiç kızmadı."],
 cengo:[F.cengo>=2?"Kardeşim benim! Ne lazımsa söyle.":"Ne var ne yok kanka?","Deniz seni soruyodu. Ben bi şey demedim, merak etme."],
 sukru:["Duydun mu, Yaşar'ın kızı nişanlanmış... yok ben laf taşımam.","Veresiye defteri kalın, kalbim ince."],
 yasar:["Gel otur, saçın uzamış! Ha bu arada, Ferhat İnşaat'ın müdürü de buraya tıraşa geliyo. Ağzı çok laf yapar."],
 kemal:["İş bitmez burada. Tamir işi lazımsa içeri gir, çırak verir.","Baban vidayı sıkarken türkü söylerdi."],
 deniz:[F.deniz>=2?"Gelsene, sana bir kahve borcum var.":"Selam Barış. Afişleri asıyorum, yardım edersen sevinirim.","Bu mahallenin hafızası insanlarda, binalarda değil. Ama binalar da gitmesin."],
 tuna:[F.rusvet?"Kanka! Para işine yaradı mı?":"Barış. Hâlâ inat ediyor musun?"],
 kadir:[F.odedi?"Hesap kapandı delikanlı. Yolun açık olsun.":"Saat işliyor, Barış Demir."],
 ferhat:["Genç adam, gelecek beton ve camdan yapılır. Nostalji karın doyurmaz."],
 gulsum:["Evladım, annene selam söyle. Nermin'in dolmaları gibisi yoktur."]}[n.id]||["Merhaba."];
 let t=pk(L);if(E==='zafer'&&['husnu','cengo','deniz','sukru','yasar','kemal','gulsum','ali'].includes(n.id))t=pk(["Mahallenin kahramanı geliyor!","Sen olmasan bu mahalle şimdi beton yığınıydı.","Demir Oto açılmış, hayırlı olsun!"]);if(E==='yalniz'&&['husnu','cengo','deniz','sukru'].includes(n.id))t=pk(["...","Senin gibilerle konuşacak bir şeyim yok.","Git, paranla mutlu ol."]);
 relTalk(n,t);}
function toggleCar(){if(P.inside)return;
 if(P.car){const c=P.car;if(Math.abs(c.v)>3){toast('Önce dur!','');return;}let ex=c.x-Math.cos(c.h)*2.2,ez=c.z+Math.sin(c.h)*2.2;[ex,ez]=pushOut(ex,ez,.45);P.x=ex;P.z=ez;onExitCar(c);P.car=null;P.m.visible=true;c.v=0;$('speed').style.display='none';return;}
 const c=nearCar();if(!c){lockedHint();return;}P.car=c;P.m.visible=false;onEnterCar(c);$('speed').style.display='block';toast(c.name,'F ile in');const st=curStep();if(st&&st.car==='cust'&&c===PL.custCar)st.act();}

// ---------------- minimap ----------------
let miniC=null;const MS=0.25;
function buildMini(){const s=MS;const W=Math.ceil(1700*s);const c=document.createElement('canvas');c.width=W;c.height=W;const x=c.getContext('2d');x.fillStyle='#4d5a3a';x.fillRect(0,0,W,W);x.save();x.scale(s,s);x.translate(850,850);
 x.fillStyle='#3a3a3c';x.fillRect(-820,-820,1640,1640);for(const b of BLOCKS){x.fillStyle=DI[b.d].kind==='park'?'#5f7d3e':'#9b958a';x.fillRect(b.x0,b.z0,b.x1-b.x0,b.z1-b.z0);}
 x.fillStyle='#5f7d3e';for(const b of BLOCKS)if(DI[b.d].kind==='plaza'){x.fillStyle='#b9ad95';x.fillRect(b.x0+6,b.z0+6,b.x1-b.x0-12,b.z1-b.z0-12);}
 x.fillStyle='#d1c9b8';for(const B of BLD)x.fillRect(B.x0,B.z0,B.x1-B.x0,B.z1-B.z0);x.fillStyle='#3f7fa0';x.fillRect(RX-7,MZ[2],14,1000);
 for(const r of ROADS){x.fillStyle=r.main?'#efe3c2':'#cfcabe';if(r.v)x.fillRect(r.c-r.w/2,r.a,r.w,r.b-r.a);else x.fillRect(r.a,r.c-r.w/2,r.b-r.a,r.w);}
 for(const S_ of SHOPS){x.fillStyle=S_.col;x.beginPath();x.arc(S_.fx,S_.fz,5,0,7);x.fill();}x.fillStyle='#63b3ff';x.beginPath();x.arc(PL.home.fx,PL.home.fz,7,0,7);x.fill();
 staticIcons(x);x.restore();miniC=c;}
const mc=$('mini').getContext('2d'),bc=$('bigc').getContext('2d');
function drawMini(){const W=380;const z=1.9;mc.save();mc.fillStyle='#4d5a3a';mc.fillRect(0,0,W,W);mc.translate(W/2,W/2);mc.rotate(-camYaw+Math.PI);mc.scale(z,z);mc.drawImage(miniC,-(P.x+850)*MS,-(P.z+850)*MS);mc.restore();
 mc.save();mc.translate(W/2,W/2);mc.rotate(-(P.car?P.car.h:P.h)+camYaw);mc.fillStyle='#fff';mc.strokeStyle='#000';mc.lineWidth=2;mc.beginPath();mc.moveTo(0,-13);mc.lineTo(9,10);mc.lineTo(0,5);mc.lineTo(-9,10);mc.closePath();mc.fill();mc.stroke();mc.restore();
 const mk=(t,col)=>{if(!t)return;const dx=(t.x-P.x)*MS*z,dz=(t.z-P.z)*MS*z;const a=-camYaw+Math.PI,c=Math.cos(a),s=Math.sin(a);let rx=c*dx-s*dz,rz=s*dx+c*dz;const l=Math.hypot(rx,rz);if(l>W/2-16){rx*=(W/2-16)/l;rz*=(W/2-16)/l;}mc.fillStyle=col;mc.strokeStyle='#000';mc.lineWidth=2;mc.beginPath();mc.arc(W/2+rx,W/2+rz,10,0,7);mc.fill();mc.stroke();};
 drawRouteMini(mc,W,z);drawBusesMini(mc,W,z);drawOwnedMini(mc,W,z);mk(stepTarget(),'#f2b134');if(WP)mk(WP,'#c08cff');if(JOB)mk({x:JOB.to.x,z:JOB.to.z},'#63b3ff');if(PL.repairJob)mk({x:PL.repairJob.x,z:PL.repairJob.z},'#9be37a');
 mc.save();mc.translate(W/2,W/2);mc.rotate(-camYaw+Math.PI);mc.fillStyle='#f2c14e';mc.font='bold 22px sans-serif';mc.textAlign='center';mc.textBaseline='middle';mc.fillText('K',0,-W/2+20);mc.restore();}
function drawBig(){const W=1000,s=W/1700;bc.fillStyle='#4d5a3a';bc.fillRect(0,0,W,W);bc.drawImage(miniC,0,0,W,W);const T_=(x,z)=>[(x+850)*s,(z+850)*s];bc.textAlign='center';bc.textBaseline='middle';
 const seen=new Set();for(let j=0;j<5;j++)for(let i=0;i<5;i++){const d=DI[DMAP[j][i]];const [x,y]=T_((MX[i]+MX[i+1])/2,(MZ[j]+MZ[j+1])/2);const k=d.n+Math.floor(i/2)+Math.floor(j/2);if(seen.has(d.n+i+j))continue;seen.add(d.n+i+j);bc.font='800 18px Barlow,system-ui';bc.fillStyle='rgba(0,0,0,.55)';bc.fillText(d.n.toUpperCase(),x+1,y+1);bc.fillStyle='#ffe2a8';bc.fillText(d.n.toUpperCase(),x,y);}
 bc.font='600 11px Barlow,system-ui';for(const S_ of SHOPS){if(['dukkan'].includes(S_.type))continue;const [x,y]=T_(S_.fx,S_.fz);bc.fillStyle='rgba(0,0,0,.7)';bc.fillText(S_.name,x+1,y-9);bc.fillStyle='#fff';bc.fillText(S_.name,x,y-10);}
 const [hx,hy]=T_(PL.home.fx,PL.home.fz);bc.font='800 13px Barlow';bc.fillStyle='#63b3ff';bc.fillText('EVİN',hx,hy-12);
 drawRouteBig(bc,T_);drawOwnedBig(bc,T_);const t=stepTarget();if(t){const [x,y]=T_(t.x,t.z);bc.fillStyle='#f2b134';bc.strokeStyle='#000';bc.lineWidth=2;bc.beginPath();bc.arc(x,y,9,0,7);bc.fill();bc.stroke();}
 const [px,py]=T_(P.x,P.z);bc.save();bc.translate(px,py);bc.rotate(-(P.car?P.car.h:P.h)+Math.PI);bc.fillStyle='#fff';bc.strokeStyle='#000';bc.lineWidth=2;bc.beginPath();bc.moveTo(0,-11);bc.lineTo(8,8);bc.lineTo(0,4);bc.lineTo(-8,8);bc.closePath();bc.fill();bc.stroke();bc.restore();}

// ---------------- time of day ----------------
const SKYD={top:new THREE.Color(0x4a86c5),hor:new THREE.Color(0xcfdde8)},SKYS={top:new THREE.Color(0x3a4a7a),hor:new THREE.Color(0xf0a070)},SKYN={top:new THREE.Color(0x05070f),hor:new THREE.Color(0x1a2236)};const tc=new THREE.Color(),th=new THREE.Color();
function applyTime(){const h=(clockMin/60)%24;const a=(h-6)/12*Math.PI;const el=Math.sin(a);const nk=nightK();const dusk=Math.max(0,1-Math.abs(el)*3.5);
 tc.copy(SKYD.top).lerp(SKYS.top,dusk*.7).lerp(SKYN.top,nk);th.copy(SKYD.hor).lerp(SKYS.hor,dusk).lerp(SKYN.hor,nk);skyU.top.value.copy(tc);skyU.hor.value.copy(th);scene.fog.color.copy(th);
 const sd=new THREE.Vector3(-Math.cos(a)*.8,Math.max(.08,el),.45).normalize();skyU.sunDir.value.copy(el>-0.1?sd:new THREE.Vector3(0,-1,0));PL.sunDir=sd;
 sun.intensity=Math.max(0,el)*1.7+dusk*.35*(el>-.1?1:0);sun.color.setHSL(.09,.6+dusk*.3,.85-dusk*.2);sun.castShadow=el>.03&&Q.sh;hemi.intensity=.28+.55*(1-nk);hemi.color.copy(new THREE.Color(0xdfe9f5)).lerp(new THREE.Color(0x5a6a9a),nk);
 for(const k in FAC)FAC[k].emissiveIntensity=nk*1.1;MAT.glass.emissiveIntensity=nk*.8;MAT.lamp.color.copy(new THREE.Color(0x8a8070)).lerp(new THREE.Color(0xffe3a0),Math.min(1,nk*1.4+dusk*.3));for(const m of SIGNMATS)m.emissiveIntensity=.05+nk*.9;
 PL.hlm&&(PL.hlm.emissiveIntensity=.3+nk*2);PL.tlm&&(PL.tlm.emissiveIntensity=.3+nk*1.5);renderer.toneMappingExposure=1.05+nk*.35;
 scene.fog.near=(180-nk*60)*Q.fog;scene.fog.far=(900-nk*350)*Q.fog;const hh=Math.floor(h),mm=Math.floor(clockMin%60);$('clock').textContent=DOW3[dowI()]+' '+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+(nk>.5?' · gece':el>.25?' · gündüz':' · akşamüstü');
 wxApplyTime(nk,el,dusk);shopLights();
 // NPC schedules
 for(const id in NPCS){if(NPC_OVR[id])continue;const n=NPCS[id];const p=n.def.pos(hh);if(Math.hypot(p.x-n.x,p.z-n.z)>4&&Math.hypot(n.x-P.x,n.z-P.z)>60)placeNPC(id);}}

// ---------------- save / load ----------------
function snap(){return {ch:S.ch,st:S.st,f:S.f,done:S.done,sig:S.sig,ending:S.ending,money,x:P.inside?(P.inside==='home'?PL.home.x:P.inside.x):P.x,z:P.inside?(P.inside==='home'?PL.home.z:P.inside.z):P.z,clock:clockMin,bag:BAG,own:false,veh:OWN.map(c=>({type:c.type,name:c.name,col:c.col,fuel:c.fuel,dmg:c.dmg,x:c.x,z:c.z,h:c.h,price:c.price})),wx:{cur:WX.cur,acc:WX.acc,wet:WX.wet,next:WX.next,t:WX.tLeft},radio:radioSt,ex:{rel:REL,sq:{done:[...SQ.done],a:SQ.active},fsq:F_SQ,need:NEED,sk:SK,look:PL.look,furn:[...PL.furn],bank:BANK,earn:JB.earn},ph:{msgs:PH.msgs,met:PH.met,sent:PH.sent,stats:PH.stats,fines:PH.fines,wanted:PH.wanted},wp:WP};}
function save(){try{localStorage.setItem('ks_save',JSON.stringify(snap()));}catch(e){}}
function load(d){if(!d)return;S.ch=d.ch;S.st=d.st;Object.assign(S.f,d.f||{});S.done=d.done||{};S.sig=d.sig||{};S.ending=d.ending||null;money=d.money;P.x=d.x;P.z=d.z;clockMin=d.clock||clockMin;for(const k in BAG)delete BAG[k];Object.assign(BAG,d.bag||{});bagText();addMoney(0);
 const st=curStep();// reset transient steps
 if(st&&(st.follow||st.car==='cust'||st.needCar==='cust')){S.st=CH[S.ch].steps.findIndex(s=>s.who==='kemal');}if(st&&st.desk){S.st=CH[S.ch].steps.findIndex(s=>s.enter==='depo');}if(S.ch===4)fireOn();if(st&&st.needCar==='any')S.st=0;
 if(d.veh){d.veh.forEach(v=>addOwned(v));}else if(d.own){const sp=curbSpot(PL.home.x,PL.home.z);if(sp)addOwned({type:'sedan',name:'Tofaş Şahin',col:'#b32b25',fuel:1,dmg:0,x:sp.x,z:sp.z,h:sp.h,price:4000});}if(d.ph){PH.msgs=d.ph.msgs||[];PH.met=d.ph.met||PH.met;PH.sent=d.ph.sent||{};PH.stats=d.ph.stats||PH.stats;PH.fines=d.ph.fines||0;PH.wanted=d.ph.wanted||0;}WP=d.wp||null;if(d.ex){Object.assign(REL,d.ex.rel||{});if(d.ex.sq){SQ.done=new Set(d.ex.sq.done||[]);if(d.ex.sq.a&&SQDEF[d.ex.sq.a.id]){SQ.active=d.ex.sq.a;setTimeout(sqStep,800);}}Object.assign(F_SQ,d.ex.fsq||{});if(F_SQ.cengoOcak)setTimeout(buildOcak,500);Object.assign(NEED,d.ex.need||{});Object.assign(SK,d.ex.sk||{});if(d.ex.look){PL.look=d.ex.look;rebuildPlayer();}PL.furn=new Set(d.ex.furn||[]);Object.assign(BANK,d.ex.bank||{});Object.assign(JB.earn,d.ex.earn||{});}if(d.wx&&WXS[d.wx.cur]){setWeather(d.wx.cur,true);WX.acc=d.wx.acc||0;WX.wet=d.wx.wet||0;WX.next=d.wx.next||WX.next;WX.tLeft=d.wx.t||WX.tLeft;}if(d.radio!=null){radioSt=d.radio;MUS.st=d.radio;}badge();updateObj();}
{const H=window.claude&&window.claude.hot;if(H&&H.snapshot)H.snapshot(snap);}

// ---------------- main loop ----------------
let popT=0,hudT=0,lastLoc='',frameN=0;const clock=new THREE.Clock();
function setPrompt(pr){const e=$('prompt');e.style.display=pr?'block':'none';if(e.innerHTML!==pr)e.innerHTML=pr;}
function step(dt){const Tm=performance.now()/1000;if($('card').style.display!=='flex')clockMin+=dt;
 let ix=0,iz=0;if(keys['w']||keys['arrowup'])iz+=1;if(keys['s']||keys['arrowdown'])iz-=1;if(keys['a']||keys['arrowleft'])ix-=1;if(keys['d']||keys['arrowright'])ix+=1;if(isTouch&&joy.id!==null){ix+=joy.x;iz-=joy.y;}if(dlg.open||mapOpen||PH.open||P.danceT>0||CUT.on||$('card').style.display==='flex'){ix=0;iz=0;}
 if(P.inside){stepInside(dt,ix,iz);return;}
 if(P.car){driveCar(dt,ix,iz);}
 else{const run=(keys['shift']||runT)&&canRun();const l=Math.hypot(ix,iz);if(l>.05){const fx=Math.sin(camYaw),fz=Math.cos(camYaw);let vx=fx*iz-fz*ix,vz=fz*iz+fx*ix;const vl=Math.hypot(vx,vz)||1;vx/=vl;vz/=vl;const k=Math.min(1,l);const sp=(run?7.5*skMul('stam',.04):3.6)*k*(NEED.hun<8?.85:1);
   let nx=P.x+vx*sp*dt,nz=P.z+vz*sp*dt;[nx,nz]=pushOut(nx,nz,.35);for(const c of PARKED){const d=Math.hypot(c.x-nx,c.z-nz);if(d<1.9){nx=c.x+(nx-c.x)/d*1.9;nz=c.z+(nz-c.z)/d*1.9;}}if(inCity(nx,nz)){P.x=nx;P.z=nz;}P.h=Math.atan2(vx,vz);P.t+=dt*(run?11:7.5)*k;walkAnim(P.m,P.t,(run?.85:.6)*k);if(MLOCK())P.h=camYaw;}else{walkAnim(P.m,0,0);if(MLOCK()&&!P.seat)P.h=camYaw;}
  const onWalk=BLOCKS.some(b=>P.x>b.x0&&P.x<b.x1&&P.z>b.z0&&P.z<b.z1);P.m.position.set(P.x,onWalk?.16:0,P.z);P.m.rotation.y+=angDiff(P.m.rotation.y,P.h)*Math.min(1,dt*12);}
 if(PL.buyCar){PL.buyCar=false;const s=P.inside?null:{x:P.x,z:P.z};const e=randomEdgeNear(P.x,P.z,0,40,e=>!e.r.main)||randomEdgeNear(P.x,P.z,0,90);if(e){const p=edgePos(e,e.len/2,1,e.r.w/2-1.1);const c=makeParked(p.x,p.z,Math.atan2(p.fx,p.fz),{col:'#b32b25',name:"Senin Şahin'in",fuel:1});c.keep=true;PL.ownCar=c;}}
 stepAI(dt);
 stepPeds(dt);
 for(const id in NPCS){const n=NPCS[id];const d=Math.hypot(n.x-P.x,n.z-P.z);if(d<9)n.m.rotation.y+=angDiff(n.m.rotation.y,Math.atan2(P.x-n.x,P.z-n.z))*Math.min(1,dt*3);n.m.userData.armR.rotation.x=Math.sin(Tm*2+n.x)*.12;}
 popT-=dt;if(popT<=0){popT=.25;updatePop();}
 // story checks
 const st=curStep();
 if(st&&(st.goto)&&!dlg.open){const t=st.goto();const okCar=!st.needCar||(st.needCar==='any'?!!P.car:P.car&&P.car.story===st.needCar);if(t&&Math.hypot(P.x-t.x,P.z-t.z)<st.r&&okCar){if(st.needCar&&P.car){P.car.v=0;}st.act();}else if(t&&Math.hypot(P.x-t.x,P.z-t.z)<st.r&&!okCar){setPrompt(st.needCar==='cust'?'<kbd>!</kbd>Müşteri arabasıyla gelmelisin':'<kbd>!</kbd>Bir arabayla gelmelisin');}}
 if(st&&st.follow&&PL.van)stepVan(dt);
 if(PL.repairJob&&P.car===PL.repairJob){const k=shop('kemal');if(Math.hypot(P.x-k.x,P.z-k.z)<14&&Math.abs(P.car.v)<2){toggleCar();const c=PL.repairJob;scene.remove(c.m);PARKED.splice(PARKED.indexOf(c),1);PL.repairJob=null;const rp=Math.round(ri(350,650)*skMul('usta',.1));addMoney(rp);JB.earn.tamir+=rp;skXP('usta',50);toast('Tamir işi tamam','Kemal Usta ödedi');}}
 if(FIRE){for(const f of FIRE.flames){f.scale.y=1+Math.sin(Tm*12+f.position.x*3)*.3;}for(const p of FIRE.smoke){p.position.y+=p.userData.v*dt;if(p.position.y>30)p.position.y=4;}FIRE.light.intensity=2.5+Math.sin(Tm*20)*.8;}
 // prompt
 let pr='';if(!dlg.open&&!mapOpen){if(P.car)pr=carPrompt();else{const n=nearNPC(),s=nearShop(),p=nearPed(),c=nearCar();if(jobPrompt())pr=jobPrompt();else if(n)pr='<kbd>E</kbd>Konuş: '+esc(n.name)+(st&&(st.who===n.id||(st.multi&&st.multi.includes(n.id)&&!S.sig[n.id]))?' ★':'');else if(s)pr='<kbd>E</kbd>Gir: '+esc(s==='home'?'Evin (Lale Apt.)':s.name+' · '+hoursText(s));else if(eventPrompt())pr=eventPrompt();else if(p)pr='<kbd>E</kbd>Konuş: '+esc(p.name);else if(c)pr='<kbd>F</kbd>Bin: '+esc(c.name);if(!pr)pr=eventPrompt()||transportPrompt()||animalPrompt();}}
 if(!(st&&st.goto&&$('prompt').innerHTML.includes('!')&&!pr))setPrompt(pr);
 hudT-=dt;if(hudT<=0){hudT=.4;const d=dOf(P.x,P.z);const nm=DI[d].n;if(nm!==lastLoc){lastLoc=nm;$('loc').textContent=nm;toast(nm,'Kağıthane Sokaklar');}const r=streetAt(P.x,P.z);$('street').textContent=r?r.name:'';applyTime();sideText();const t=stepTarget();$('oX').textContent=t?(()=>{const dd=Math.hypot(t.x-P.x,t.z-P.z);return dd>1000?(dd/1000).toFixed(1)+' km':Math.round(dd)+' m';})():'';}
 // marker
 const t=stepTarget();if(t){beam.visible=true;beam.position.set(t.x,30,t.z);}else beam.visible=false;if(JOB){beam2.visible=true;beam2.position.set(JOB.to.x,25,JOB.to.z);}else beam2.visible=false;
 // camera
 const dist=P.car?(P.car.spec?P.car.spec.cam:10.5):5.2,ht=P.car?(P.car.spec?P.car.spec.camH:2.3):1.75;const tx=P.x,tz=P.z,ty=ht;let cxp,czp,cyp,f=1,best=null;for(const pt of [Math.max(camPitch,-.22),Math.max(camPitch,.6),Math.max(camPitch,.95),Math.min(camPitch,.12)]){const ax=tx-Math.sin(camYaw)*dist*Math.cos(pt),az=tz-Math.cos(camYaw)*dist*Math.cos(pt),ay=ty+dist*Math.sin(pt);let ff=1;for(let k=1;k<=10;k++){const tt=k/10;const o=solidAt(tx+(ax-tx)*tt,tz+(az-tz)*tt,.25,ty+(ay-ty)*tt,true);if(o){ff=Math.max(.2,(k-1)/10);break;}}if(!best||ff>best[3]+.05)best=[ax,az,ay,ff];if(ff>=.8)break;}[cxp,czp,cyp,f]=best;for(let k=0;k<6&&f>.3;k++){const qx=tx+(cxp-tx)*f,qz=tz+(czp-tz)*f,qy=ty+(cyp-ty)*f;const L=COLG[cgk(qx,qz)];let inC=false;if(L)for(const o of L){if(o.kind==='crown'&&qx>o.x0-.3&&qx<o.x1+.3&&qz>o.z0-.3&&qz<o.z1+.3&&qy>o.y0-.3&&qy<o.h){inC=true;break;}}if(!inC)break;f-=.12;}
 const want=new THREE.Vector3(tx+(cxp-tx)*f,ty+(cyp-ty)*f,tz+(czp-tz)*f);if(camera.position.distanceTo(want)>30)camera.position.copy(want);else camera.position.lerp(want,Math.min(1,dt*(f<1?14:8)));camera.lookAt(tx+Math.sin(camYaw)*2,ty-.1+Math.max(0,.2-camPitch)*7,tz+Math.cos(camYaw)*2);
 const sd=PL.sunDir||new THREE.Vector3(-.5,.8,.4);sun.position.set(tx+sd.x*250,sd.y*250,tz+sd.z*250);sun.target.position.set(tx,0,tz);sky.position.set(camera.position.x,0,camera.position.z);}
function stepVan(dt){const V=PL.van;const tgt=V.path[V.i+1];const d=Math.hypot(P.x-V.m.position.x,P.z-V.m.position.z);
 if(!tgt){if(d<70){F.depoBiliniyor=true;removeVan();toast('Minibüs depoya girdi','Yıldırım Lojistik Deposu');adv();}else{removeVan();toast('Gözden kaybettin','Ama yönünü gördün: Sanayi');adv();}return;}
 const sp=d>110?2:d>70?6:10;const vx=tgt.x-V.m.position.x,vz=tgt.z-V.m.position.z;const l=Math.hypot(vx,vz);if(l<1.5){V.i++;return;}V.m.position.x+=vx/l*sp*dt;V.m.position.z+=vz/l*sp*dt;V.m.rotation.y=Math.atan2(vx,vz);if(d>260){removeVan();toast('Gözden kaybettin','');adv();}}
const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,60,16,1,true),new THREE.MeshBasicMaterial({color:0xf2b134,transparent:true,opacity:.28,depthWrite:false,side:THREE.DoubleSide,fog:false}));scene.add(beam);const beam2=beam.clone();beam2.material=beam.material.clone();beam2.material.color.set(0x63b3ff);scene.add(beam2);
function frame(){requestAnimationFrame(frame);const dt=Math.min(.05,clock.getDelta());phaseATick(dt);if(MG.on){mgTick(dt);}else if(started&&!paused){step(dt);wxTick(dt);phaseCTick(dt);phaseDTick(dt);phaseETick(dt);phaseFTick(dt);if(CUT.on)cutTick(dt);else dialogCam(dt);}else if(!started){const T_=performance.now()/1000;camera.position.set(Math.sin(T_*.05)*260+80,120,Math.cos(T_*.05)*260+200);camera.lookAt(0,0,100);sky.position.copy(camera.position);}
 renderer.render(P.inside?ISC:scene,camera);frameN++;if(started&&!P.inside&&frameN%2===0)drawMini();if(mapOpen&&frameN%20===0)drawBig();}

// ================= AŞAMA A: ayarlar, duraklatma, telefon, GPS =================
const SET=Object.assign({q:isTouch?'dusuk':'orta',sens:1,invY:false,txt:1,fps:false,mini:true},(()=>{try{return JSON.parse(localStorage.getItem('ks_set')||'{}');}catch(e){return {};}})());
function saveSet(){try{localStorage.setItem('ks_set',JSON.stringify(SET));}catch(e){}}
const QL={dusuk:{pr:1,sh:false,sm:512,fog:.62,pop:.55},orta:{pr:Math.min(devicePixelRatio,1.25),sh:true,sm:1024,fog:.85,pop:.8},yuksek:{pr:Math.min(devicePixelRatio,2),sh:true,sm:2048,fog:1,pop:1}};
let Q=QL[SET.q]||QL.orta;
function applySet(first){Q=QL[SET.q]||QL.orta;renderer.setPixelRatio(Q.pr);resize();const shChanged=renderer.shadowMap.enabled!==Q.sh;renderer.shadowMap.enabled=Q.sh;
 if(sun.shadow.mapSize.x!==Q.sm){sun.shadow.mapSize.set(Q.sm,Q.sm);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
 if(shChanged&&!first){for(const sc of [scene,ISC])sc.traverse(o=>{if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true);}});}
 document.documentElement.style.setProperty('--txt',SET.txt);if(!first&&typeof RAIN!=='undefined'&&RAIN&&rainN!==({dusuk:900,orta:2200,yuksek:3800}[SET.q]))buildPrecip();$('mini').style.display=SET.mini?'':'none';$('fps').style.display=SET.fps?'block':'none';if(started)applyTime();}

// ---------- duraklatma ----------
let paused=false;
function clearKeys(){for(const k in keys)keys[k]=false;dragging=false;}
function setPause(v){if(!started)return;paused=v;clearKeys();if(v)unlock();else setTimeout(tryLock,0);$('pause').style.display=v?'flex':'none';if(v)showPause('main');else{saveSet();}}
const fmtT=m=>{const h=Math.floor(m/60)%24,mm=Math.floor(m%60);return String(h).padStart(2,'0')+':'+String(mm).padStart(2,'0');};
const dayN=()=>Math.floor(clockMin/1440)+1;
function showPause(v){const p=$('ppan');const c=CH[S.ch];
 if(v==='main'){p.innerHTML=`<h3>DURAKLATILDI</h3><div class="pinfo">${c?esc(c.k+' · '+c.t):'Serbest mod'} · Gün ${dayN()}, ${fmtT(clockMin)} · ₺ ${money.toLocaleString('tr-TR')}</div>
  <button class="mb" data-a="resume">Devam et</button><button class="mb" data-a="set">Ayarlar</button><button class="mb" data-a="save">Kaydet</button><button class="mb" data-a="keys">Kontroller</button><button class="mb" data-a="seri">2. oyun için devam kodu</button><button class="mb" data-a="quit">Ana menüye dön</button><div class="pnote" id="pnote"></div>`;}
 else if(v==='set'){const seg=(key,opts)=>`<div class="seg">${opts.map(([val,lab])=>`<button data-s="${key}" data-v="${val}" class="${String(SET[key])===String(val)?'on':''}">${lab}</button>`).join('')}</div>`;
  p.innerHTML=`<h3>AYARLAR</h3>
  <div class="row"><span>Grafik kalitesi<small>Düşük: telefon ve eski bilgisayar</small></span>${seg('q',[['dusuk','Düşük'],['orta','Orta'],['yuksek','Yüksek']])}</div>
  <div class="row"><span>Kamera hassasiyeti</span><input type="range" min="0.3" max="2.2" step="0.1" value="${SET.sens}" data-r="sens" aria-label="Kamera hassasiyeti"></div>
  <div class="row"><span>Kamerayı dikeyde ters çevir</span>${seg('invY',[['false','Kapalı'],['true','Açık']])}</div>
  <div class="row"><span>Diyalog yazı boyutu</span>${seg('txt',[['1','Normal'],['1.18','Büyük'],['1.36','Çok büyük']])}</div>
  <div class="row"><span>Mini harita</span>${seg('mini',[['true','Açık'],['false','Kapalı']])}</div>
  <div class="row"><span>FPS göstergesi</span>${seg('fps',[['false','Kapalı'],['true','Açık']])}</div><div class="psub">SES</div><div class="row"><span>Ana ses</span><input type="range" min="0" max="1" step="0.05" value="${SET.vol}" data-r="vol" aria-label="Ana ses"></div><div class="row"><span>Müzik ve radyo</span><input type="range" min="0" max="1" step="0.05" value="${SET.mus}" data-r="mus" aria-label="Müzik"></div><div class="row"><span>Efektler</span><input type="range" min="0" max="1" step="0.05" value="${SET.sfx}" data-r="sfx" aria-label="Efektler"></div><div class="row"><span>Ortam sesleri</span><input type="range" min="0" max="1" step="0.05" value="${SET.amb}" data-r="amb" aria-label="Ortam sesleri"></div><div class="row"><span>Yürürken müzik<small>Kulaklık: radyo yürürken de çalar</small></span>${seg('walkMus',[['false','Kapalı'],['true','Açık']])}</div><div class="psub">DÜNYA</div><div class="row"><span>Hava durumu<small>Yağmur, sis, kar, fırtına</small></span>${seg('wxOn',[['true','Değişken'],['false','Hep açık']])}</div>
  <button class="mb" data-a="main">← Geri</button>`;}
 else if(v==='keys'){p.innerHTML=`<h3>KONTROLLER</h3><div class="klist">
  <div><kbd>W A S D</kbd><span>Yürü / sür</span></div><div><kbd>Shift</kbd><span>Koş</span></div><div><kbd>Fare</kbd><span>Etrafa bak (imleç kilitli)</span></div><div><kbd>Tıkla</kbd><span>Fareyi yeniden kilitle</span></div>
  <div><kbd>E</kbd><span>Konuş, gir, incele</span></div><div><kbd>F</kbd><span>Araca bin / in</span></div><div><kbd>T</kbd><span>Telefon</span></div>
  <div><kbd>M</kbd><span>Harita (tıkla: işaret koy)</span></div><div><kbd>R</kbd><span>Radyo kanalı (araçta)</span></div><div><kbd>H</kbd><span>Korna</span></div><div><kbd>L</kbd><span>Farlar</span></div><div><kbd>Z / X</kbd><span>Sol / sağ sinyal</span></div><div><kbd>E (araçta)</kbd><span>Benzinlikte yakıt, tamircide tamir</span></div><div><kbd>1–4</kbd><span>Diyalog seçimi</span></div><div><kbd>Boşluk</kbd><span>Zıpla</span></div><div><kbd>C</kbd><span>Otur / kalk</span></div><div><kbd>G</kbd><span>El salla</span></div><div><kbd>Y</kbd><span>Çantadan atıştır</span></div><div><kbd>ESC / P</kbd><span>Duraklat</span></div></div>
  <button class="mb" data-a="main">← Geri</button>`;}
 else if(v==='quit'){p.innerHTML=`<h3>ANA MENÜ</h3><div class="pinfo">Oyun kaydedilip ana menüye dönülecek. Ana menüden "Devam et" ile kaldığın yerden sürdürebilirsin.</div><button class="mb" data-a="quitok">Kaydet ve ana menüye dön</button><button class="mb" data-a="main">← Vazgeç</button>`;}
 const f=p.querySelector('button');if(f&&!isTouch)f.focus({preventScroll:true});}
$('pause').addEventListener('click',e=>{const b=e.target.closest('button');if(!b){if(e.target.id==='pause')setPause(false);return;}
 const a=b.dataset.a;if(a==='resume')setPause(false);else if(a==='set'||a==='main'||a==='keys'||a==='quit')showPause(a);
 else if(a==='save'){save();$('pnote').textContent='Kaydedildi · Gün '+dayN()+', '+fmtT(clockMin);}
 else if(a==='seri'){setPause(false);showSeri();}else if(a==='quitok'){save();saveSet();location.reload();}
 if(b.dataset.s){const k=b.dataset.s;let v=b.dataset.v;SET[k]=v==='true'?true:v==='false'?false:(k==='txt'?+v:v);saveSet();applySet();showPause('set');}});
$('pause').addEventListener('input',e=>{const r=e.target.dataset.r;if(r){SET[r]=+e.target.value;saveSet();sndVol();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&started&&!paused)setPause(true);});

// ---------- telefon ----------
const CONTACTS={anne:{n:'Annem',r:'Lale Apartmanı No:7',c:'#c0567a',home:true},elif:{n:'Elif',r:'Kız kardeşin',c:'#2c6fbb',home:true},
 ali:{n:'Minik Ali',r:'Mahallenin çocuğu',c:'#c0392b'},husnu:{n:'Hüsnü Amca',r:'Çınaraltı Kahvesi, Dereboyu',c:'#7b4a26'},cengo:{n:'Cengo',r:'Çocukluk arkadaşın',c:'#2f3b4f'},
 sukru:{n:'Bakkal Şükrü',r:"Şükrü'nün Bakkalı, Kuyulu",c:'#2c6fbb'},yasar:{n:'Berber Yaşar',r:'Berber, Çarşı',c:'#4a6a9a'},kemal:{n:'Kemal Usta',r:'Kemal Usta Oto, Sanayi',c:'#34495e'},
 deniz:{n:'Deniz',r:'Köşe Kafe, Çarşı',c:'#c86b3c'},tuna:{n:'Tuna',r:'Ferhat İnşaat',c:'#1b2631'},kadir:{n:'Sarı Kadir',r:'Yıldırım Lojistik',c:'#b8962e'},
 ferhat:{n:'Ferhat Bey',r:'Ferhat İnşaat, Yenikent',c:'#555'},gulsum:{n:'Gülsüm Teyze',r:'Komşu, Ihlamurlu',c:'#7a3a5a'}};
const NAME2ID={};for(const id in CONTACTS)NAME2ID[CONTACTS[id].n]=id;NAME2ID['Annen Nermin']='anne';
const PH={open:false,view:'home',msgs:[],met:{anne:true,elif:true},sent:{},stats:{earn:0,spend:0},thread:null};
function markMet(who){who=String(who||'').split(' · ')[0];const id=NAME2ID[who];if(id&&!PH.met[id]){PH.met[id]=true;}}
const unread=()=>PH.msgs.filter(m=>!m.read).length;
function badge(){const u=unread();for(const id of ['hbPhoneBd']){const e=$(id);e.textContent=u;e.style.display=u?'inline-block':'none';}}
function sendMsg(from,t){PH.msgs.push({from,t,time:clockMin,read:false});PH.met[from]=true;badge();notify(from,t);if(PH.open&&PH.view==='msgs')renderPhone();}
let notifQ=[],notifOn=false;
function notify(from,t){notifQ.push([from,t]);if(!notifOn)nextNotif();}
function nextNotif(){const n=notifQ.shift();if(!n){notifOn=false;return;}notifOn=true;const c=CONTACTS[n[0]]||{n:n[0],c:'#555'};const e=$('notif');e.innerHTML='';const av=document.createElement('div');av.className='nav';av.style.background=c.c;av.textContent=c.n[0];const tx=document.createElement('div');const b=document.createElement('b');b.textContent=c.n;const s=document.createElement('span');s.textContent=n[1].length>90?n[1].slice(0,88)+'…':n[1];tx.append(b,s);const h=document.createElement('small');h.textContent='T: oku';e.append(av,tx,h);e.classList.add('on');SFX.ping();setTimeout(()=>{e.classList.remove('on');setTimeout(nextNotif,450);},4200);}
let actx=null;function beep(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const t=actx.currentTime;for(const [f,d] of [[880,0],[1320,.12]]){const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=f;g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.08,t+d+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d+.18);o.connect(g).connect(actx.destination);o.start(t+d);o.stop(t+d+.2);}}catch(e){}}
// hikâyeye bağlı mesajlar
const MSGS={
 '0.0':()=>[['anne',"Oğlum otobüsten indin mi? Yavaş gel, sokaklar değişti biraz. Annen."]],
 '0.1':()=>[['elif',"ABİİ! Ali haber verdi, döndün mü?? Annem pencereden ayrılmıyor. Lale Apartmanı, Kuyulu. Haritaya bak, M tuşu."]],
 '0.3':()=>[['cengo',"KANKAAA! Döndüğünü duydum. Çınaraltı'na gel, Dereboyu'nda derenin yanında. Hüsnü Amca da burada."]],
 '1.0':()=>[['kemal',"Evlat, Kemal Usta ben. Sanayideyim, dükkâna uğra. Konuşacaklarımız var."]],
 '1.4':()=>[['anne',"Oğlum saat geç oldu, neredesin? Yemeğin ocakta. Dikkat et kendine."]],
 '2.0':()=>[['deniz',"Merhaba Barış, ben Deniz. Numaranı Cengo verdi. Köşe Kafe'ye (Çarşı) uğrayabilir misin? Mahalle için önemli."]],
 '2.3':()=>[['tuna',"Kanka, Tuna ben, liseden! Köşe Kafe'nin önündeyim. Bir dakika konuşalım mı?"]],
 '3.0':()=>[['kadir',"Süre doluyor Barış Demir. Ben unutmam, unutturmam da."],['kemal',"Evlat dükkâna gel. Senetle ilgili aklıma bir şey geldi."]],
 '4.0':()=>[['cengo',"BARIŞ ÇINARALTI YANIYOR!!! HÜSNÜ AMCA İÇERİDE, KOŞ!!!"]],
 '4.4':()=>[['elif',"Abi duyduk, iyi misin? Hüsnü Amca nasıl? Annem dua ediyor."]],
 '5.0':()=>F.rusvet?[['elif',"Abi... Deniz abla bir şeyler duymuş. Tuna'dan para aldığını söylüyorlar. Doğru değil, di mi?"],['husnu',"Evlat, bugün meclis var. Ne yaptıysan yaptın, şimdi doğru olanı yapma zamanı."]]:[['deniz',"Afişler asıldı, salon dolacak. Belediye'de görüşürüz. İyi ki geldin Barış."],['husnu',"Evlat, bugün meclis. Herkes seni bekliyor."]],
 'end':()=>({zafer:[['elif',"ABİ! Gurur duyuyorum seninle! Annem mutluluktan ağlıyor!"],['cengo',"Demir Oto'nun açılışına davul zurna getiriyorum, haberin olsun 😄"]],yarim:[['kemal',"İyi iş evlat. Bitmedi ama, bunu unutma. Dükkân seni bekliyor."]],kurtulus:[['cengo',"...Kahveye gel. Çayın benden. Konuşacağız ama."]],yalniz:[['anne',"Oğlum... akşam yemeğine gelecek misin? Elif odasından çıkmıyor."]]}[S.ending]||[])
};
function phoneHook(){if(dlg.open||$('card').style.display==='flex')return;const key=S.ending?'end':S.ch+'.'+S.st;if(PH.sent[key]||!MSGS[key])return;PH.sent[key]=true;MSGS[key]().forEach((m,i)=>setTimeout(()=>sendMsg(m[0],m[1]),900+i*5200));}
// telefonla arama
const CALL={anne:["Alo oğlum? Yemek yedin mi? Bak üşütme.","Kemal Usta'ya selam söyle. Babanın en iyi dostuydu.","Elif yine ders çalışıyor, gece yarısına kadar."],elif:["Abi! Ders çalışıyorum, çabuk söyle. Ama söyle tabii.","Ali'ye matematik öğretiyorum, kafası çalışıyor aslında.","Abi bana çikolata alır mısın? Şaka şaka. Al ama."],
 ali:["Abiii! Telefonum var artık, babamın eskisi!","Abi Kadir'in minibüsü yine sanayide dolanıyo."],husnu:["Evlat, telefonda konuşmayı sevmem. Kahveye gel, yüz yüze konuşalım."],cengo:["Kanka söyle! Halı saha var akşam, gelirsin di mi?","Bugün kahvede Hüsnü Amca beni yine tavlada yendi. Bu adam yenilmiyor."],
 sukru:["Alo, Şükrü. Ekmek bitti, yarın sabah gel. Ha bu arada Yaşar'ın kızı..."],yasar:["Berber Yaşar! Saçın uzadıysa gel, bekletmem."],kemal:["Evlat, elim yağlı, kısa kes. İş var mı diye mi sordun? Dükkâna gel, hep var."],
 deniz:["Barış? Afiş asıyorum, kısa konuşalım. Kafeye uğra."],tuna:["Kanka meşgulüm, toplantıdayım. Sonra ararım."],kadir:["Bu numarayı nereden buldun? ...Paramı ne zaman getiriyorsun?"],ferhat:["Ferhat Bey şu an müsait değil. (Sekreter kapattı.)"],gulsum:["Evladım, sen misin? Allah razı olsun, annene selam söyle."]};
function npcPos(id){if(CONTACTS[id]&&CONTACTS[id].home)return {x:PL.home.x,z:PL.home.z};const n=NPCS[id];return n?{x:n.x,z:n.z}:null;}
function callC(id){const c=CONTACTS[id];const st=curStep();let line;if(st&&st.who===id){line="Neredesin? Yanıma gel, konuşmamız lazım. Yerimi işaretliyorum.";setWP(npcPos(id));}else if(S.ending==='yalniz'&&['cengo','deniz','husnu'].includes(id))line="(Telefon çalıyor, çalıyor... açan yok.)";else line=pk(CALL[id]||['Alo?']);phone(false);setTimeout(()=>say(c.n+' · telefon',[line]),250);}
function phone(v){if(v&&(P.inside==null)&&false){}PH.open=v;$('phone').classList.toggle('open',v);if(v)unlock();else tryLock();if(v){PH.view='home';renderPhone();clearKeys();}}
const APPS=[['tasks','Görevler','#e0a02a','✓'],['msgs','Mesajlar','#2f9e5a','✉'],['cont','Rehber','#3b7bd0','☎'],['map','Harita','#7a5ad0','⌖'],['wallet','Cüzdan','#b0503a','₺'],['set','Ayarlar','#5d6670','⚙']];
function phEl(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function phHead(title){const h=phEl('div','ph');const b=phEl('button','pback','‹');b.setAttribute('aria-label','Geri');b.onclick=()=>{if(PH.view==='thread'){PH.view='msgs';}else PH.view='home';renderPhone();};h.append(b,phEl('b','',title));return h;}
function renderPhone(){const B=$('pBody');B.innerHTML='';$('pTime').textContent=fmtT(clockMin);const v=PH.view;
 if(v==='home'){B.append(phEl('div','pclock',fmtT(clockMin)),phEl('div','pdate','Gün '+dayN()+' · Kuyulu'));const g=phEl('div','pgrid');for(const [id,n,c,ic] of APPS){const b=phEl('button','papp');const i=phEl('i','',ic);i.style.background=c;b.append(i,phEl('span','',n));if(id==='msgs'&&unread()){b.append(phEl('em','bd',unread()));}b.onclick=()=>openApp(id);g.append(b);}B.append(g);
  const st=curStep();if(st){const cd=phEl('div','pcard');cd.append(phEl('b','',CH[S.ch].k+' · '+CH[S.ch].t),phEl('div','',st.d));cd.onclick=()=>openApp('tasks');cd.style.cursor='pointer';B.append(cd);}}
 else if(v==='tasks'){B.append(phHead('Görevler'));const c=CH[S.ch];const st=curStep();const t=stepTarget();
  const cd=phEl('div','pcard hi');cd.append(phEl('small','',c?c.k+' · '+c.t:'SERBEST MOD'),phEl('div','',st?$('oD').textContent:'Hikâye bitti. Kuyulu\'da hayat devam ediyor.'));if(t){cd.append(phEl('small','',Math.round(Math.hypot(t.x-P.x,t.z-P.z))+' m uzakta'));const b=phEl('button','pbtn',WP?'Hikâye rotasına dön':'Rota açık');b.disabled=!WP;b.onclick=()=>{setWP(null);renderPhone();};cd.append(b);}B.append(cd);
  if(JOB){const j=phEl('div','pcard');j.append(phEl('small','','YAN İŞ'),phEl('div','',`${JOB.item}: ${JOB.from.name} → ${JOB.to.name} · ${JOB.pay} ₺`));const b=phEl('button','pbtn','Rotayı göster');b.onclick=()=>{setWP({x:JOB.to.x,z:JOB.to.z});renderPhone();};j.append(b);B.append(j);}
  if(PL.repairJob){const j=phEl('div','pcard');j.append(phEl('small','','TAMİR İŞİ'),phEl('div','','Arızalı arabayı Kemal Usta\'ya götür.'));const b=phEl('button','pbtn','Arabayı işaretle');b.onclick=()=>{setWP({x:PL.repairJob.x,z:PL.repairJob.z});renderPhone();};j.append(b);B.append(j);}
  B.append(phEl('div','psec','BÖLÜMLER'));CH.forEach((ch,i)=>{const r=phEl('div','prow'+(i<S.ch?' done':i===S.ch?' cur':' lock'));r.append(phEl('span','',i<S.ch?'✓':i===S.ch?'▶':'·'),phEl('span','',i<=S.ch?ch.k+' · '+ch.t:ch.k+' · ???'));B.append(r);});
  B.append(phEl('div','psec','KARARLARIN'));const dec=[];if(F.itibar!==0||S.ch>0)dec.push('Mahallede itibarın: '+(F.itibar>=2?'yüksek':F.itibar>=1?'iyi':F.itibar<0?'düşük':'orta'));if(F.kadirOfke)dec.push("Sarı Kadir'e kafa tuttun");if(F.takip===true)dec.push('Minibüsün peşine düştün');if(F.takip===false)dec.push('Minibüsü kovalamak yerine mahalleye haber verdin');if(F.depoBiliniyor)dec.push("Kadir'in deposunu buldun");if(F.rusvet)dec.push("Tuna'nın 10.000 ₺'sini aldın");else if(S.ch>2||(S.ch===2&&S.st>3))dec.push('Rüşveti reddettin');if(F.imzaBelediye)dec.push('Dilekçeyi belediyeye teslim ettin');if(F.odedi)dec.push('Babanın borcunu ödedin');if(F.kanit)dec.push('Sahte senedin kanıtını buldun');if(F.hastane)dec.push("Hüsnü Amca'yı zamanında yetiştirdin");if(F.tanik)dec.push('Tuna mecliste konuşmayı kabul etti');if(F.itiraf)dec.push('Mecliste itiraf ettin');
  if(!dec.length)dec.push('Henüz önemli bir karar vermedin.');for(const d of dec)B.append(phEl('div','prow','• '+d));}
 else if(v==='msgs'){B.append(phHead('Mesajlar'));const th={};for(const m of PH.msgs)(th[m.from]||(th[m.from]=[])).push(m);const ids=Object.keys(th).sort((a,b)=>th[b][th[b].length-1].time-th[a][th[a].length-1].time);
  if(!ids.length)B.append(phEl('div','pempty','Henüz mesaj yok.'));for(const id of ids){const L=th[id];const last=L[L.length-1];const c=CONTACTS[id];const r=phEl('button','pthr');const av=phEl('i','pav',c.n[0]);av.style.background=c.c;const tx=phEl('div','');tx.append(phEl('b','',c.n),phEl('span','',last.t));r.append(av,tx);const u=L.filter(m=>!m.read).length;if(u)r.append(phEl('em','bd',u));r.onclick=()=>{PH.thread=id;PH.view='thread';renderPhone();};B.append(r);}}
 else if(v==='thread'){const id=PH.thread,c=CONTACTS[id];B.append(phHead(c.n));for(const m of PH.msgs.filter(m=>m.from===id)){m.read=true;const w=phEl('div','bub');w.append(phEl('div','',m.t),phEl('small','','Gün '+(Math.floor(m.time/1440)+1)+' · '+fmtT(m.time)));B.append(w);}badge();const r=phEl('div','prow');const b1=phEl('button','pbtn','Ara');b1.onclick=()=>callC(id);r.append(b1);if(npcPos(id)){const b2=phEl('button','pbtn alt','Konumu işaretle');b2.onclick=()=>{setWP(npcPos(id));phone(false);toast('İşaret kondu',c.n);};r.append(b2);}B.append(r);setTimeout(()=>B.scrollTop=1e5,0);}
 else if(v==='cont'){B.append(phHead('Rehber'));for(const id in CONTACTS){if(!PH.met[id])continue;const c=CONTACTS[id];const r=phEl('div','pcon');const av=phEl('i','pav',c.n[0]);av.style.background=c.c;const tx=phEl('div','');tx.append(phEl('b','',c.n),phEl('span','',c.r));const b1=phEl('button','pbtn','Ara');b1.onclick=()=>callC(id);const b2=phEl('button','pbtn alt','⌖');b2.title='Konumu işaretle';b2.setAttribute('aria-label',c.n+' konumunu işaretle');b2.onclick=()=>{const p=npcPos(id);if(p){setWP(p);phone(false);toast('İşaret kondu',c.n);}};r.append(av,tx,b1,b2);B.append(r);}
  const n=Object.keys(CONTACTS).filter(i=>!PH.met[i]).length;if(n)B.append(phEl('div','pempty',n+' kişiyle henüz tanışmadın.'));}
 else if(v==='wallet'){B.append(phHead('Cüzdan'));const cd=phEl('div','pcard hi');cd.append(phEl('small','','BAKİYE'),phEl('div','pbig','₺ '+money.toLocaleString('tr-TR')));B.append(cd);const s=phEl('div','pcard');s.append(phEl('div','','Toplam kazanç: ₺ '+PH.stats.earn.toLocaleString('tr-TR')),phEl('div','','Toplam harcama: ₺ '+PH.stats.spend.toLocaleString('tr-TR')));B.append(s);
  B.append(phEl('div','psec','ÇANTA'));const it=Object.entries(BAG).filter(a=>a[1]>0);if(!it.length)B.append(phEl('div','pempty','Çanta boş.'));for(const [k,c] of it)B.append(phEl('div','prow','• '+k+(c>1?' ×'+c:'')));
  if(!F.odedi&&S.ch>=1&&S.ch<=3){const d=phEl('div','pcard warn');d.append(phEl('small','','BORÇ'),phEl('div','',"Sarı Kadir'e senet: ₺ 5.000"));B.append(d);}}}
function openApp(id){if(id==='map'){phone(false);if(!P.inside&&!mapOpen)toggleMap();return;}if(id==='set'){phone(false);setPause(true);showPause('set');return;}PH.view=id;renderPhone();}
$('pHome').addEventListener('click',()=>{PH.view='home';renderPhone();});

// ---------- GPS / işaret ----------
let WP=null,ROUTE=null,routeT=0,routeTgt=null;
function setWP(p){WP=p?{x:p.x,z:p.z}:null;routeT=0;}
function nearestNodeTo(x,z){let b=null,bd=1e9;for(const n of NODES.values()){const d=(n.x-x)*(n.x-x)+(n.z-z)*(n.z-z);if(d<bd){bd=d;b=n;}}return b;}
function dijkstra(a,b){const dist=new Map([[a.k,0]]),prev=new Map(),done=new Set();const open=[[0,a]];while(open.length){let mi=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[mi][0])mi=i;const [d,n]=open[mi];open[mi]=open[open.length-1];open.pop();if(done.has(n.k))continue;done.add(n.k);if(n===b)break;
 for(const e of n.e){const o=e.A===n?e.B:e.A;const nd=d+e.len;if(nd<(dist.has(o.k)?dist.get(o.k):1e9)){dist.set(o.k,nd);prev.set(o.k,n);open.push([nd,o]);}}}
 if(!done.has(b.k))return null;const path=[];let c=b;while(c&&path.length<5000){path.unshift(c);c=prev.get(c.k);}return path;}
function routeTarget(){if(WP)return WP;const t=stepTarget();if(t)return t;if(JOB)return {x:JOB.to.x,z:JOB.to.z};return null;}
function updateRoute(){const t=routeTarget();routeTgt=t;if(!t||P.inside){ROUTE=null;return;}const d=Math.hypot(t.x-P.x,t.z-P.z);if(d<35){ROUTE=[{x:P.x,z:P.z},{x:t.x,z:t.z}];return;}
 const a=nearestNodeTo(P.x,P.z),b=nearestNodeTo(t.x,t.z);const path=a&&b?dijkstra(a,b):null;if(!path){ROUTE=null;return;}const pts=[{x:P.x,z:P.z}];
 // ilk düğüm arkadaysa atla
 if(path.length>1){const p0=path[0],p1=path[1];const dot=(p0.x-P.x)*(p1.x-p0.x)+(p0.z-P.z)*(p1.z-p0.z);if(dot<0)path.shift();}
 for(const n of path)pts.push({x:n.x,z:n.z});pts.push({x:t.x,z:t.z});ROUTE=pts;}
function routeLen(){if(!ROUTE)return 0;let L=0;for(let i=1;i<ROUTE.length;i++)L+=Math.hypot(ROUTE[i].x-ROUTE[i-1].x,ROUTE[i].z-ROUTE[i-1].z);return L;}
function drawRouteMini(ctx,W,z){if(!ROUTE)return;ctx.save();ctx.translate(W/2,W/2);ctx.rotate(-camYaw+Math.PI);ctx.scale(z,z);ctx.lineJoin=ctx.lineCap='round';const col=WP?'#c08cff':'#f2b134';
 for(const [lw,c] of [[11/z,'rgba(0,0,0,.55)'],[7/z,col]]){ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.beginPath();ROUTE.forEach((p,i)=>{const x=(p.x-P.x)*MS,y=(p.z-P.z)*MS;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}ctx.restore();}
function drawRouteBig(ctx,T_){if(!ROUTE)return;ctx.save();ctx.lineJoin=ctx.lineCap='round';for(const [lw,c] of [[7,'rgba(0,0,0,.6)'],[4,WP?'#c08cff':'#f2b134']]){ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.beginPath();ROUTE.forEach((p,i)=>{const [x,y]=T_(p.x,p.z);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}
 if(WP){const [x,y]=T_(WP.x,WP.z);ctx.fillStyle='#c08cff';ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y-16,9,Math.PI*.8,Math.PI*2.2);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y-16,3.5,0,7);ctx.fill();}ctx.restore();}
const beamWP=beam.clone();beamWP.material=beam.material.clone();beamWP.material.color.set(0xb97cff);scene.add(beamWP);beamWP.visible=false;
$('bigc').addEventListener('click',e=>{e.stopPropagation();const r=$('bigc').getBoundingClientRect();const x=(e.clientX-r.left)/r.width*1700-850,z=(e.clientY-r.top)/r.height*1700-850;
 if(WP&&Math.hypot(WP.x-x,WP.z-z)<40){setWP(null);toast('İşaret kaldırıldı','');}else if(inCity(x,z)){setWP({x,z});toast('İşaret kondu','Mor rota seni oraya götürür');}updateRoute();drawBig();});
// ---------- periyodik güncelleme ----------
let aT=0,fpsN=0,fpsT=0;
function phaseATick(dt){fpsN++;fpsT+=dt;if(fpsT>=.5){if(SET.fps)$('fps').textContent=Math.round(fpsN/fpsT)+' FPS';fpsN=0;fpsT=0;}
 if(!started||paused)return;aT-=dt;routeT-=dt;
 if(routeT<=0){routeT=.8;updateRoute();}
 if(aT<=0){aT=.5;phoneHook();if(WP&&!P.inside&&Math.hypot(WP.x-P.x,WP.z-P.z)<12){setWP(null);toast('Vardın','İşaret kaldırıldı');}
  const L=routeLen();const ox=$('oX');if(WP){ox.textContent='İşaretli yer · '+(L>1000?(L/1000).toFixed(1)+' km':Math.round(L)+' m')+' (mor rota)';}else if(L>0&&curStep())ox.textContent=(L>1000?(L/1000).toFixed(1)+' km':Math.round(L)+' m')+' yol';
  if(PH.open&&(PH.view==='home'))$('pTime').textContent=fmtT(clockMin);}
 if(WP&&!P.inside){beamWP.visible=true;beamWP.position.set(WP.x,30,WP.z);}else beamWP.visible=false;}
$('hbMenu').addEventListener('click',()=>{if(!paused)setPause(true);});$('hbPhone').addEventListener('click',()=>{if(!paused&&!dlg.open)phone(!PH.open);});

const rrB=(a,b)=>a+rnd()*(b-a);
// ================= AŞAMA B: ses, müzik/radyo, ortam sesleri, hava durumu =================
Object.keys({vol:.8,mus:.55,sfx:.8,amb:.7,walkMus:false,wxOn:true}).forEach(k=>{if(SET[k]===undefined)SET[k]={vol:.8,mus:.55,sfx:.8,amb:.7,walkMus:false,wxOn:true}[k];});
let AC=null,MASTER,MUSB,SFXB,AMBB,AMBF,NB,BNB;const SN={};
const mtof=m=>440*Math.pow(2,(m-69)/12);
function sndVol(){if(!AC)return;const t=AC.currentTime;MASTER.gain.setTargetAtTime(SET.vol,t,.05);SFXB.gain.setTargetAtTime(SET.sfx,t,.05);AMBB.gain.setTargetAtTime(SET.amb,t,.05);}
function sndInit(){if(AC)return;try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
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
function envG(t,a,peak,d){const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);return g;}
function tone(type,f,t,a,peak,d,dest,f2){if(!AC)return;const o=AC.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+a+d);const g=envG(t,a,peak,d);o.connect(g).connect(dest);o.start(t);o.stop(t+a+d+.05);}
function nhit(t,d,peak,type,f,q,dest,buf){if(!AC)return;const s=AC.createBufferSource();s.buffer=buf||NB;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q||1;const g=envG(t,.003,peak,d);s.connect(fl).connect(g).connect(dest);s.start(t,Math.random()*1.4,d+.1);}
const now=()=>AC?AC.currentTime:0;
// ---- efektler ----
const SFX={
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
function pluck(t,f,d,peak,dest){if(!AC)return;const fl=AC.createBiquadFilter();fl.type='lowpass';fl.Q.value=2;fl.frequency.setValueAtTime(5200,t);fl.frequency.exponentialRampToValueAtTime(500,t+.35);const g=envG(t,.004,peak,d);fl.connect(g).connect(dest);for(const dt of [0,4]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dt;o.connect(fl);o.start(t);o.stop(t+d+.05);}}
function epiano(t,f,d,peak,dest){if(!AC)return;const g=envG(t,.008,peak,d);const g2=envG(t,.004,peak*.25,d*.4);const o=AC.createOscillator();o.type='sine';o.frequency.value=f;const o2=AC.createOscillator();o2.type='triangle';o2.frequency.value=f*2;o.connect(g).connect(dest);o2.connect(g2).connect(dest);o.start(t);o2.start(t);o.stop(t+d+.05);o2.stop(t+d+.05);}
function bassN(t,f,d,peak,dest){if(!AC)return;const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=380;const g=envG(t,.01,peak,d);const o=AC.createOscillator();o.type='triangle';o.frequency.value=f;const o2=AC.createOscillator();o2.type='sine';o2.frequency.value=f/2;o.connect(fl);o2.connect(fl);fl.connect(g).connect(dest);o.start(t);o2.start(t);o.stop(t+d+.05);o2.stop(t+d+.05);}
function padC(t,fs,d,peak,dest){if(!AC)return;const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=900;const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+d*.35);g.gain.linearRampToValueAtTime(.0001,t+d);fl.connect(g).connect(dest);for(const f of fs)for(const dt of [-7,7]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dt;o.connect(fl);o.start(t);o.stop(t+d+.05);}}
const DR={kick(t,v,dest){tone('sine',150,t,.002,.7*v,.18,dest,42);},snare(t,v,dest){nhit(t,.16,.35*v,'highpass',1400,.7,dest);tone('triangle',190,t,.002,.2*v,.08,dest);},hat(t,v,dest,open){nhit(t,open?.14:.035,.13*v,'highpass',7500,.7,dest);},
 dum(t,v,dest){tone('sine',105,t,.003,.6*v,.24,dest,68);nhit(t,.05,.12*v,'lowpass',600,1,dest);},tek(t,v,dest){nhit(t,.05,.3*v,'bandpass',3600,3,dest);},ka(t,v,dest){nhit(t,.03,.13*v,'bandpass',4400,4,dest);},crackle(t,dest){nhit(t,.006,.08,'highpass',3000,1,dest);}};
// ---- radyo istasyonları (üretken müzik) ----
const HICAZ=[62,63,66,67,69,70,72,74,75,78,79,81];
const STATIONS=[
 {id:'dere',n:'Dere FM',s:'Türk halk · arabesk',bpm:96},
 {id:'lofi',n:'Lo-fi Sokak',s:'Sakin ritimler',bpm:76},
 {id:'sanayi',n:'Sanayi Beat',s:'Sokak ritmi',bpm:88},
 {id:'off',n:'Radyo kapalı',s:'',bpm:90}];
const MUS={st:0,next:0,step:0,mel:4,mel2:0,on:false,want:0,cur:0};
function musicStep(stp,t){const st=STATIONS[MUS.st];const s16=stp%16,bar=Math.floor(stp/16);const D=MUSB;const sd=60/st.bpm/4;
 if(st.id==='dere'){const ch=[[50,54,57],[48,51,55],[43,46,50],[50,54,57]][Math.floor(bar/2)%4];
  if(s16===0||s16===8)DR.dum(t,1,D);if(s16===3||s16===6||s16===12)DR.tek(t,.9,D);if((s16===10||s16===14||s16===15)&&Math.random()<.6)DR.ka(t,.8,D);
  if(s16===0&&bar%2===0){padC(t,ch.map(mtof),sd*32,.022,D);bassN(t,mtof(ch[0]-12),sd*14,.25,D);}
  if(s16%2===0&&Math.random()<(s16%4===0?.85:.6)){let m=MUS.mel+(Math.random()<.5?-1:1)*(Math.random()<.8?1:2);if(bar%4===3&&s16>=12)m=Math.max(0,m-1);m=Math.max(0,Math.min(HICAZ.length-1,m));MUS.mel=m;if(bar%4===3&&s16===14)MUS.mel=0;
   if(Math.random()<.18)pluck(t-sd*.5,mtof(HICAZ[Math.min(HICAZ.length-1,m+1)]),.15,.06,D);pluck(t,mtof(HICAZ[MUS.mel]),sd*3.5,.13,D);}}
 else if(st.id==='lofi'){const sw=(s16%2===1)?sd*.33:0;t+=sw;const chords=[[53,57,60,64],[52,55,59,62],[50,53,57,60],[48,52,55,59]];const ch=chords[bar%4];
  if(s16===0||s16===10)DR.kick(t,.8,D);if(s16===4||s16===12)DR.snare(t,.55,D);if(s16%2===0)DR.hat(t,s16%4===0?.7:.45,D);if(Math.random()<.35)DR.crackle(t+Math.random()*sd,D);
  if(s16===0){ch.forEach((m,i)=>epiano(t+i*.012,mtof(m),sd*14,.05,D));bassN(t,mtof(ch[0]-24),sd*8,.22,D);}if(s16===10)bassN(t,mtof(ch[0]-24+7),sd*5,.18,D);
  if(s16%2===0&&Math.random()<.22){const pen=[72,74,76,79,81,84];epiano(t,mtof(pen[Math.floor(Math.random()*pen.length)]),sd*4,.04,D);}}
 else if(st.id==='sanayi'){const roots=[45,41,48,43];const r=roots[bar%4];
  if(s16===0||s16===7||s16===10)DR.kick(t,1,D);if(s16===4||s16===12)DR.snare(t,.8,D);DR.hat(t,[.8,.35,.55,.35][s16%4],D,s16===14);
  if([0,3,6,10].includes(s16))bassN(t,mtof(r-12),sd*2.5,.3,D);if(s16===0||s16===6){const mn=[r+12,r+15,r+19];mn.forEach(m=>epiano(t,mtof(m),sd*3,.045,D));}
  if(bar%4===2&&s16%2===0&&Math.random()<.6){const pen=[69,72,74,76,79];tone('square',mtof(pen[Math.floor(Math.random()*5)]),t,.005,.025,sd*1.6,D);}}}
function musicWant(){if(!AC)return 0;if(paused)return 0;if(P.inside&&P.inside!=='home'){const it=P.inside.int;if(it==='kafe'){return {st:1,v:.45};}if(it==='kahve')return {st:0,v:.4};return 0;}
 if(P.car&&STATIONS[MUS.st].id!=='off')return {st:MUS.st,v:1};if(SET.walkMus&&STATIONS[MUS.st].id!=='off')return {st:MUS.st,v:.6};return 0;}
let radioSt=0;
function musicTick(){if(!AC)return;const w=musicWant();const t=AC.currentTime;const target=w?w.v*SET.mus:0;MUSB.gain.setTargetAtTime(target,t,.25);
 if(w){if(MUS.st!==w.st){MUS.st=w.st;}if(!MUS.on){MUS.on=true;MUS.next=t+.05;MUS.step=0;}const sd=60/STATIONS[MUS.st].bpm/4;let n=0;while(MUS.next<t+.18&&n<12){musicStep(MUS.step,MUS.next);MUS.next+=sd;MUS.step++;n++;}}
 else if(MUS.on&&MUSB.gain.value<.002)MUS.on=false;
 SN.musF.frequency.setTargetAtTime(P.car?5200:(P.inside?3500:9000),t,.2);}
function radioNext(){if(!P.car&&!SET.walkMus){toast('Radyo','Araçtayken R ile kanal değiştir');return;}radioSt=(radioSt+1)%STATIONS.length;MUS.st=radioSt;const s=STATIONS[radioSt];showRadio();SFX.click();}
function showRadio(){const e=$('radio');const s=STATIONS[radioSt];e.textContent='';const b=document.createElement('b');b.textContent='♫ '+s.n;e.append(b);if(s.s){const sp=document.createElement('span');sp.textContent=' · '+s.s;e.append(sp);}const k=document.createElement('small');k.textContent=isTouch?'Telefon › Radyo':'R: kanal değiştir';e.append(k);e.classList.add('on');clearTimeout(showRadio.h);showRadio.h=setTimeout(()=>e.classList.remove('on'),3500);}
setInterval(()=>{try{musicTick();}catch(e){}},40);

// ================= HAVA DURUMU =================
const WXS={acik:{n:'Açık',i:'☀',cloud:.08,rain:0,snow:0,fog:0,storm:0,tmp:20},bulutlu:{n:'Bulutlu',i:'☁',cloud:.72,rain:0,snow:0,fog:0,storm:0,tmp:15},yagmur:{n:'Yağmurlu',i:'☂',cloud:.95,rain:1,snow:0,fog:.15,storm:0,tmp:11},
 firtina:{n:'Fırtına',i:'⚡',cloud:1,rain:1.5,snow:0,fog:.2,storm:1,tmp:9},sis:{n:'Sisli',i:'≋',cloud:.5,rain:0,snow:0,fog:1,storm:0,tmp:10},kar:{n:'Karlı',i:'❄',cloud:.85,rain:0,snow:1,fog:.25,storm:0,tmp:-1}};
const WXT={acik:[['acik',4],['bulutlu',4],['sis',1]],bulutlu:[['acik',3],['bulutlu',2],['yagmur',3],['firtina',1],['kar',.7]],yagmur:[['bulutlu',3],['yagmur',2],['firtina',1.2],['acik',1]],firtina:[['yagmur',3],['bulutlu',2]],sis:[['acik',3],['bulutlu',2]],kar:[['kar',2],['bulutlu',3],['acik',.6]]};
const WX={cur:'acik',next:'bulutlu',tLeft:150,cloud:.08,rain:0,snow:0,fog:0,storm:0,wet:0,acc:0,flash:0,baseHemi:.8,popK:1};
const WXU={uSnow:{value:0},uWet:{value:0}};
function wpick(a){let s=a.reduce((p,c)=>p+c[1],0),r=rnd()*s;for(const [k,w] of a){r-=w;if(r<=0)return k;}return a[0][0];}
function setWeather(k,instant){WX.cur=k;WX.next=wpick(WXT[k]);WX.tLeft=rrB(140,300);if(instant){const T=WXS[k];for(const p of ['cloud','rain','snow','fog','storm'])WX[p]=T[p];WX.wet=T.rain>0?1:0;WX.acc=T.snow>0?1:0;}if(started){toast(WXS[k].i+' '+WXS[k].n,'Hava değişiyor');}}
// yüzeylere ıslaklık ve kar
function snowify(m,wetK,snK){snK=snK||1;m.onBeforeCompile=sh=>{sh.uniforms.uSnow=WXU.uSnow;sh.uniforms.uWet=WXU.uWet;
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vUp;').replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 wn_=objectNormal;\n#ifdef USE_INSTANCING\nwn_=mat3(instanceMatrix)*wn_;\n#endif\nvUp=normalize(mat3(modelMatrix)*wn_).y;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vUp;\nuniform float uSnow;\nuniform float uWet;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=1.0-uWet*'+wetK.toFixed(2)+';\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.91,.96),uSnow*'+snK.toFixed(2)+'*smoothstep(.5,.93,vUp));');};m.customProgramCacheKey=()=>'wx'+wetK+'_'+snK;}
[[MAT.asphalt,.38,.62],[MAT.pave,.3,.95],[MAT.grass,.15,1],[MAT.roof,.2,1],[MAT.leaf,.1,.8],[MAT.curb,.25,1],[MAT.stone,.25,1]].forEach(([m,k,n])=>snowify(m,k,n));
const nightLamp=new THREE.PointLight(0xffd29a,0,44,1.4);scene.add(nightLamp);
// yağmur ve kar parçacıkları
const RB={x:34,y0:-14,y1:26};let RAIN=null,SNOW=null,rainN=0,snowN=0;
function buildPrecip(){if(RAIN){scene.remove(RAIN.m);scene.remove(SNOW.m);}const qn={dusuk:900,orta:2200,yuksek:3800}[SET.q]||2200;rainN=qn;snowN=Math.round(qn*.6);
 const rp=new Float32Array(rainN*6),rd=new Float32Array(rainN*3);for(let i=0;i<rainN;i++){rd[i*3]=rrB(-RB.x,RB.x);rd[i*3+1]=rrB(RB.y0,RB.y1);rd[i*3+2]=rrB(-RB.x,RB.x);}
 const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(rp,3));const rm=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0xb4c4d4,transparent:true,opacity:0,depthWrite:false}));rm.frustumCulled=false;rm.visible=false;scene.add(rm);RAIN={m:rm,p:rp,d:rd};
 const sp=new Float32Array(snowN*3),ph=new Float32Array(snowN);for(let i=0;i<snowN;i++){sp[i*3]=rrB(-RB.x,RB.x);sp[i*3+1]=rrB(RB.y0,RB.y1);sp[i*3+2]=rrB(-RB.x,RB.x);ph[i]=rnd()*6.28;}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));const st=new THREE.CanvasTexture(cvs(32,32,(c)=>{const g=c.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,32,32);}));
 const sm=new THREE.Points(sg,new THREE.PointsMaterial({map:st,size:.22,transparent:true,opacity:0,depthWrite:false,color:0xffffff}));sm.frustumCulled=false;sm.visible=false;scene.add(sm);SNOW={m:sm,p:sp,ph};}
// bulut katmanı
const cloudTex=new THREE.CanvasTexture(cvs(512,512,(c,w,h)=>{c.fillStyle='#000';c.fillRect(0,0,w,h);for(let i=0;i<170;i++){const x=rnd()*w,y=rnd()*h,r=rrB(18,70);for(const ox of [-w,0,w])for(const oy of [-h,0,h]){const g=c.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);g.addColorStop(0,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x+ox-r,y+oy-r,r*2,r*2);}}}));cloudTex.wrapS=cloudTex.wrapT=THREE.RepeatWrapping;
const cloudU={map:{value:cloudTex},off:{value:new THREE.Vector2()},op:{value:.2},col:{value:new THREE.Color(1,1,1)}};
const clouds=new THREE.Mesh(new THREE.PlaneGeometry(4200,4200),new THREE.ShaderMaterial({uniforms:cloudU,transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide,
 vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform sampler2D map;uniform vec2 off;uniform float op;uniform vec3 col;varying vec2 vU;void main(){float a=texture2D(map,vU*3.+off).r;float b=texture2D(map,vU*5.3-off*1.7).r;float c=smoothstep(.12,.75,a*.7+b*.5);float f=1.-smoothstep(.22,.5,length(vU-.5));gl_FragColor=vec4(col,c*op*f);}'}));
clouds.rotation.x=-Math.PI/2;clouds.position.y=430;clouds.renderOrder=-1;scene.add(clouds);
// gündüz/gece hesabından sonra hava etkisini uygula
const _gC=new THREE.Color(),_skyBaseT=new THREE.Color(),_skyBaseH=new THREE.Color();
function wxApplyTime(nk,el,dusk){const c=WX.cloud,f=WX.fog;_gC.set(nk>.5?0x0b0d12:0x7d8791);skyU.top.value.lerp(_gC,Math.min(.9,c*.88*(1-nk*.5)));_gC.set(nk>.5?0x151820:0xaab1b8);skyU.hor.value.lerp(_gC,Math.min(.85,c*.8*(1-nk*.5)));
 sun.intensity*=1-.8*c;skyU.sunCol.value.setRGB(1,.9,.7).multiplyScalar(1-c*.95);hemi.intensity*=1-.12*c;
 let near=scene.fog.near,far=scene.fog.far;near+=(10-near)*f;far+=(110-far)*f;far*=1-.42*Math.min(1,WX.rain)-.35*WX.snow;near*=1-.5*Math.min(1,WX.rain+WX.snow);scene.fog.near=Math.max(5,near);scene.fog.far=Math.max(60,far);
 _gC.set(nk>.5?0x1d2128:0xb6bdc3);scene.fog.color.lerp(_gC,Math.min(1,Math.max(f,c*.55)));
 cloudU.op.value=.12+.78*c;cloudU.col.value.set(nk>.6?0x2a2f3a:dusk>.3?0xe8b89a:0xffffff).lerp(new THREE.Color(0x8d949b),c*.55*(1-nk));
 PL.hlm&&(PL.hlm.emissiveIntensity+=f*1.2+WX.rain*.6);
 for(const m of [MAT.asphalt,MAT.pave]){m.roughness=(m===MAT.asphalt?.95:.9)-WX.wet*(m===MAT.asphalt?.62:.45);}
 WXU.uWet.value=WX.wet;WXU.uSnow.value=WX.acc;nightLamp.intensity=nk*1.25*(1-.25*f);hemi.intensity=Math.max(hemi.intensity,.34*nk+hemi.intensity*(1-nk));
 WX.baseHemi=hemi.intensity;_skyBaseT.copy(skyU.top.value);_skyBaseH.copy(skyU.hor.value);
 const T=WXS[WX.cur];const tmp=Math.round(T.tmp+(nk>.5?-4:Math.max(0,el)*4));$('wx').textContent=T.i+' '+T.n+' · '+tmp+'°';}
let lightT=5,ambT=0,lastStepPh=0,lastCar=null,lastInside=null,prevV=0;
function wxTick(dt){if(!started)return;
 // durum makinesi
 if(SET.wxOn){WX.tLeft-=dt;if(WX.tLeft<=0)setWeather(WX.next);}else if(WX.cur!=='acik')setWeather('acik');
 const T=WXS[WX.cur];const k=Math.min(1,dt/35);for(const p of ['cloud','rain','snow','fog','storm'])WX[p]+=(T[p]-WX[p])*k;
 WX.wet=Math.max(0,Math.min(1,WX.wet+(WX.rain>.2?dt/18:-dt/200)));WX.acc=Math.max(0,Math.min(1,WX.acc+(WX.snow>.3?dt/70:-dt/320)));WX.popK=1-.5*Math.min(1,WX.rain)-.35*WX.snow;
 const nk=nightK();
 // şimşek
 if(WX.storm>.5){lightT-=dt;if(lightT<=0){lightT=rrB(5,16);WX.flash=1;SFX.thunder(Math.min(1,WX.storm));}}
 if(WX.flash>0){WX.flash=Math.max(0,WX.flash-dt*5);const fl=WX.flash>.5||WX.flash<.2&&WX.flash>.1?WX.flash:WX.flash*.3;hemi.intensity=WX.baseHemi+fl*2.6;skyU.top.value.copy(_skyBaseT).lerp(new THREE.Color(.8,.82,.9),fl*.7);skyU.hor.value.copy(_skyBaseH).lerp(new THREE.Color(.9,.9,1),fl*.7);}
 // parçacıklar
 const vis=!P.inside;const cp=camera.position;
 if(RAIN){const ri=Math.min(1.5,WX.rain);RAIN.m.visible=vis&&ri>.03;if(RAIN.m.visible){RAIN.m.material.opacity=Math.min(.55,ri*.45)*(nk>.5?.6:1);const n=Math.floor(rainN*Math.min(1,ri));const p=RAIN.p,d=RAIN.d;const sp=22+ri*6,wx=1.5+WX.storm*4;
   for(let i=0;i<rainN;i++){let y=d[i*3+1]-sp*dt;if(y<RB.y0){y+=RB.y1-RB.y0;d[i*3]=rrB(-RB.x,RB.x);d[i*3+2]=rrB(-RB.x,RB.x);}d[i*3+1]=y;const j=i*6;if(i<n){const x=d[i*3]+cp.x,z=d[i*3+2]+cp.z,yy=y+cp.y;p[j]=x;p[j+1]=yy;p[j+2]=z;p[j+3]=x-wx*.045;p[j+4]=yy+.7;p[j+5]=z;}else{p[j+1]=p[j+4]=-999;}}RAIN.m.geometry.attributes.position.needsUpdate=true;}}
 if(SNOW){const si=WX.snow;SNOW.m.visible=vis&&si>.03;if(SNOW.m.visible){SNOW.m.material.opacity=Math.min(.95,si);const p=SNOW.p,ph=SNOW.ph;const tt=performance.now()/1000;SNOW.m.position.set(Math.floor(cp.x),Math.floor(cp.y),Math.floor(cp.z));
   for(let i=0;i<snowN;i++){let y=p[i*3+1]-1.4*dt;if(y<RB.y0){y+=RB.y1-RB.y0;}p[i*3+1]=y;p[i*3]+=Math.sin(tt*.8+ph[i])*dt*.5+WX.storm*dt;p[i*3+2]+=Math.cos(tt*.6+ph[i])*dt*.4;if(p[i*3]>RB.x)p[i*3]-=RB.x*2;if(p[i*3]<-RB.x)p[i*3]+=RB.x*2;if(p[i*3+2]>RB.x)p[i*3+2]-=RB.x*2;if(p[i*3+2]<-RB.x)p[i*3+2]+=RB.x*2;}SNOW.m.geometry.attributes.position.needsUpdate=true;}}
 nightLamp.position.set(P.x,7.5,P.z);cloudU.off.value.x+=dt*(.0015+WX.storm*.004);cloudU.off.value.y+=dt*.0006;clouds.position.x=cp.x;clouds.position.z=cp.z;
 // şemsiyeler
 for(const a of PEDS){if(WX.rain>.35&&!a.umb&&a.noUmb===undefined){a.noUmb=rnd()<.3;if(!a.noUmb){const g=new THREE.Group();const top=new THREE.Mesh(PL.umbG||(PL.umbG=new THREE.ConeGeometry(.78,.38,8,1,true)),new THREE.MeshStandardMaterial({color:C(pk(['#1f1f22','#7a1f2b','#1f3a6b','#2f5f3f','#5a3a6a','#c9a43a'])),side:THREE.DoubleSide,roughness:.6}));top.position.y=2.45;const st=new THREE.Mesh(PL.umbS||(PL.umbS=new THREE.CylinderGeometry(.015,.015,1.1,4)),MAT.dark);st.position.set(.18,1.9,.1);g.add(top,st);top.castShadow=true;a.m.add(g);a.umb=g;}}
  else if(WX.rain<.15&&(a.umb||a.noUmb!==undefined)){if(a.umb){a.m.remove(a.umb);a.umb=null;}a.noUmb=undefined;}}
 sfxTick(dt,nk);}
// ---- ortam sesleri ve efekt tetikleyicileri ----
function sfxTick(dt,nk){if(!AC)return;const t=AC.currentTime;const ins=!!P.inside;
 AMBF.frequency.setTargetAtTime(ins?700:16000,t,.15);
 const d=dOf(P.x,P.z);const base={carsi:.55,plaza:.5,sanayi:.6,site:.45,kuyulu:.4,ihlamur:.42,dere:.35,bahce:.22,park:.15}[d]||.4;let nearCars=0;for(const a of AI)if(Math.hypot(a.m.position.x-P.x,a.m.position.z-P.z)<45)nearCars++;
 SN.traffic.g.gain.setTargetAtTime(Math.min(.5,(base*.35+nearCars*.03)*(1-nk*.55))*(ins?.5:1),t,.4);
 const dw=(P.z>MZ[2])?Math.abs(P.x-RX):999;const dp=PL.park?Math.hypot(P.x-PL.park.x,P.z-PL.park.z):999;const dfn=PL.plaza?Math.hypot(P.x-PL.plaza.x,P.z-PL.plaza.z):999;
 SN.water.g.gain.setTargetAtTime(Math.max(0,1-dw/45)*.09+Math.max(0,1-dp/60)*.04+Math.max(0,1-dfn/25)*.08,t,.3);
 const ri=Math.min(1.5,WX.rain);SN.rain.g.gain.setTargetAtTime(ri*.13*(ins?.6:1),t,.5);SN.rain2.g.gain.setTargetAtTime(ri*.1,t,.5);SN.wind.g.gain.setTargetAtTime((WX.storm*.14+WX.snow*.05+WX.cloud*.012)*(ins?.4:1),t,.6);SN.wind.f.frequency.setTargetAtTime(300+Math.sin(t*.3)*120,t,.5);
 const kahve=ins&&P.inside!=='home'&&['kahve','kafe'].includes(P.inside.int);SN.murmur.g.gain.setTargetAtTime(kahve?.05:0,t,.4);
 // rastgele ortam olayları
 ambT-=dt;if(ambT<=0){ambT=rrB(.6,1.6);const h=(clockMin/60)%24;if(!ins){const green=['bahce','park'].includes(d)?2.5:d==='dere'?1.4:.8;
   if(nk<.5&&WX.rain<.3&&rnd()<.22*green)SFX.bird();if(nk<.5&&WX.rain<.5&&rnd()<.035*(d==='dere'?2.5:1))SFX.gull();if(nk>.5&&WX.rain<.2&&rnd()<.5*(green>1?1.4:.6))SFX.cricket();if(nk>.6&&rnd()<.03)SFX.dog();if(d==='sanayi'&&h>8&&h<19&&rnd()<.25)SFX.clank();if(['carsi','plaza','kuyulu'].includes(d)&&nk<.6&&rnd()<.06)SFX.farHorn();}
  else if(P.inside!=='home'&&P.inside.int==='kahve'&&rnd()<.5)SFX.tavla();}
 // ayak sesleri
 if(!P.car){const ph=Math.floor(P.t/Math.PI);if(ph!==lastStepPh){lastStepPh=ph;const kind=ins?'wood':WX.acc>.4?'snow':WX.wet>.4?'wet':'hard';SFX.step(kind,keys['shift']||runT);}}
 // araç: kapı, motor, kayma, çarpma
 if(P.car!==lastCar){SFX.carDoor();if(P.car){showRadio();}lastCar=P.car;}
 const E=SN.eng;if(P.car){const v=Math.abs(P.car.v);const gear=Math.min(4,Math.floor(v/6.5));const rpm=(v-gear*6.5)/6.5;const thr=(keys['w']||keys['arrowup']||keys['s']||keys['arrowdown']||(isTouch&&Math.abs(joy.y)>.2))?1:0;
  const f=38+rpm*48+gear*9+thr*6;E.e1.frequency.setTargetAtTime(f,t,.06);E.e2.frequency.setTargetAtTime(f*.5,t,.06);E.ef.frequency.setTargetAtTime(300+rpm*600+thr*500,t,.08);E.eg.gain.setTargetAtTime((.045+thr*.04)*(paused?0:1),t,.08);
  const turn=(keys['a']||keys['d']||keys['arrowleft']||keys['arrowright']||(isTouch&&Math.abs(joy.x)>.6));SN.skid.gain.setTargetAtTime(turn&&v>13?Math.min(.08,(v-13)*.01):0,t,.05);
  if(prevV>5&&v<prevV*.45)SFX.crash(Math.min(1,prevV/18));prevV=v;}else{E.eg.gain.setTargetAtTime(0,t,.1);SN.skid.gain.setTargetAtTime(0,t,.05);prevV=0;}
 if(P.inside!==lastInside){SFX.door(!!(P.inside&&P.inside!=='home')||!!(lastInside&&lastInside!=='home'));lastInside=P.inside;}}
function horn(){if(P.car){SFX.horn();for(const a of PEDS){if(Math.hypot(a.m.position.x-P.x,a.m.position.z-P.z)<14)a.pause=.8;}}}
// telefon: hava ve radyo uygulamaları
APPS.splice(4,0,['wx','Hava','#3a8fd0','☁'],['radio','Radyo','#c0392b','♫']);
const _renderPhoneA=renderPhone;
renderPhone=function(){if(PH.view==='wx'){const B=$('pBody');B.innerHTML='';$('pTime').textContent=fmtT(clockMin);B.append(phHead('Hava Durumu'));const T=WXS[WX.cur],N=WXS[WX.next];const cd=phEl('div','pcard hi');cd.append(phEl('small','','ŞU AN · KUYULU'),phEl('div','pbig',T.i+' '+$('wx').textContent.split('·')[1]),phEl('div','',T.n));B.append(cd);
  const n=phEl('div','pcard');n.append(phEl('small','','SIRADAKİ'),phEl('div','',N.i+' '+N.n+' · yaklaşık '+Math.max(1,Math.round(WX.tLeft/60))+' saat sonra'));B.append(n);
  const tip={acik:'Bisiklet havası. Gülbahçe parkı kalabalık olur.',bulutlu:'Şemsiyeni yanına al, belli olmaz.',yagmur:'Yollar kaygan, yavaş sür. Esnaf erken kapatabilir.',firtina:'Dışarı çıkma diyeceğim ama sen yine çıkarsın.',sis:'Görüş düşük, farlarını yak, yavaş git.',kar:'Kar yağıyor! Çocuklar sokakta, yollar buz.'}[WX.cur];B.append(phEl('div','pcard',tip));
  if(!SET.wxOn)B.append(phEl('div','pempty','Hava değişimi ayarlardan kapalı.'));return;}
 if(PH.view==='radio'){const B=$('pBody');B.innerHTML='';$('pTime').textContent=fmtT(clockMin);B.append(phHead('Radyo'));STATIONS.forEach((s,i)=>{const r=phEl('button','pthr');const av=phEl('i','pav',s.id==='off'?'×':'♫');av.style.background=i===radioSt?'#f2b134':'#3a3a42';const tx=phEl('div','');tx.append(phEl('b','',s.n),phEl('span','',s.s||'Sessizlik'));r.append(av,tx);r.onclick=()=>{radioSt=i;MUS.st=i;showRadio();renderPhone();};B.append(r);});
  const k=phEl('div','pcard');const b=phEl('button','pbtn'+(SET.walkMus?'':' alt'),SET.walkMus?'Kulaklık: açık':'Kulaklık: kapalı');b.onclick=()=>{SET.walkMus=!SET.walkMus;saveSet();renderPhone();};k.append(phEl('div','','Yürürken de dinlemek için kulaklığı tak. Arabada radyo kendiliğinden çalar.'),b);B.append(k);return;}
 _renderPhoneA();};

buildPrecip();

// ================= AŞAMA C: araç çeşitleri, trafik ışıkları, yakıt/hasar/tamir, toplu taşıma, polis =================
const VS={
 sedan:{n:'Araba',max:26,acc:9.5,rev:7,turn:2,L:4.3,rad:.95,fuel:1,cam:10.5,camH:2.3},
 taxi:{n:'Taksi',max:26,acc:9.5,rev:7,turn:2,L:4.3,rad:.95,fuel:1,cam:10.5,camH:2.3},
 panelvan:{n:'Panelvan',max:22,acc:7,rev:6,turn:1.7,L:5.2,rad:1.05,fuel:1.3,cam:11.5,camH:2.8},
 kamyonet:{n:'Kamyonet',max:23,acc:7.5,rev:6,turn:1.75,L:5,rad:1.05,fuel:1.25,cam:11,camH:2.6},
 moto:{n:'Motosiklet',max:30,acc:13,rev:3,turn:2.7,L:2.1,rad:.5,fuel:.45,cam:6.5,camH:1.9,moto:true},
 dolmus:{n:'Dolmuş',max:20,acc:6,rev:5,turn:1.5,L:5.8,rad:1.1,fuel:1.4,cam:12,camH:3},
 bus:{n:'Otobüs',L:11,rad:1.3},police:{n:'Polis',max:27,L:4.4,rad:.95}};
const KMH=3.6;
// ---------- araç modelleri ----------
function boxM(g,w,h,d,mat,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;g.add(m);return m;}
const WHL=()=>{PL.wg=PL.wg||new THREE.CylinderGeometry(.34,.34,.24,14);PL.wm=PL.wm||new THREE.MeshStandardMaterial({color:0x151515,roughness:.8});return [PL.wg,PL.wm];};
function wheelsM(g,xs,zs,r){const [wg,wm]=WHL();for(const x of xs)for(const z of zs){const w=new THREE.Mesh(wg,wm);w.rotation.z=Math.PI/2;w.position.set(x,r||.34,z);if(r)w.scale.set(r/.34,1,r/.34);g.add(w);}}
function lightsM(g,L,y,wd){for(const x of [-wd,wd]){const h=new THREE.Mesh(new THREE.BoxGeometry(.32,.14,.04),PL.hlm);h.position.set(x,y,L/2+.01);g.add(h);const r=new THREE.Mesh(new THREE.BoxGeometry(.3,.12,.04),PL.tlm);r.position.set(x,y,-L/2-.01);g.add(r);}}
function pickupMesh(o){const g=new THREE.Group();const col=C(o.col||pk(['#e8e4da','#3a5a8a','#8a2a22','#4a4a4a','#6b7f4a']));const body=new THREE.MeshStandardMaterial({color:col,roughness:.4,metalness:.45});const glass=new THREE.MeshStandardMaterial({color:0x1d2630,roughness:.08,metalness:.6});
 boxM(g,1.85,.55,5,body,0,.75,0);boxM(g,1.8,.75,1.7,body,0,1.38,1.05);boxM(g,1.82,.5,1.2,glass,0,1.42,1.12);boxM(g,1.85,.42,.08,body,0,1.24,-2.46);boxM(g,.08,.42,2.6,body,-.89,1.24,-1.2);boxM(g,.08,.42,2.6,body,.89,1.24,-1.2);
 if(rnd()<.6){const cargo=new THREE.MeshStandardMaterial({color:C(pk(['#9a7b52','#5a8a3a','#c9a43a','#7a6a5a'])),roughness:.9});boxM(g,.7,.5,.7,cargo,-.4,1.28,-1.4);boxM(g,.6,.6,.6,cargo,.35,1.33,-.9);if(rnd()<.5)boxM(g,.6,.45,.6,cargo,.3,1.25,-1.9);}
 wheelsM(g,[-.88,.88],[1.65,-1.6]);PL.hlm=PL.hlm||new THREE.MeshStandardMaterial({color:0xfff6dd,emissive:0xfff1c8,emissiveIntensity:.3});PL.tlm=PL.tlm||new THREE.MeshStandardMaterial({color:0x8a1010,emissive:0xff2020,emissiveIntensity:.3});lightsM(g,5,.85,.6);scene.add(g);g.userData.L=5;return g;}
function motoMesh(o){const g=new THREE.Group();const col=C(o.col||pk(['#b32b25','#1f1f1f','#2a4d8a','#d9d9d9','#3a6a3a','#e0a02a']));const body=new THREE.MeshStandardMaterial({color:col,roughness:.35,metalness:.5});const dark=MAT.dark;
 const wg=PL.mwg||(PL.mwg=new THREE.CylinderGeometry(.33,.33,.12,16));for(const z of [.72,-.7]){const w=new THREE.Mesh(wg,PL.wm||(PL.wm=new THREE.MeshStandardMaterial({color:0x151515,roughness:.8})));w.rotation.z=Math.PI/2;w.position.set(0,.33,z);w.castShadow=true;g.add(w);}
 boxM(g,.16,.26,1.05,dark,0,.56,0);boxM(g,.34,.24,.5,body,0,.82,.18);boxM(g,.3,.1,.62,new THREE.MeshStandardMaterial({color:0x1a1a1a,roughness:.9}),0,.86,-.3);boxM(g,.26,.18,.42,body,0,.74,-.62);
 const fk=boxM(g,.06,.75,.06,MAT.metal,0,.72,.6);fk.rotation.x=-.35;boxM(g,.72,.05,.05,MAT.metal,0,1.08,.5);boxM(g,.18,.12,.4,MAT.metal,.09,.42,-.35);
 PL.hlm=PL.hlm||new THREE.MeshStandardMaterial({color:0xfff6dd,emissive:0xfff1c8,emissiveIntensity:.3});PL.tlm=PL.tlm||new THREE.MeshStandardMaterial({color:0x8a1010,emissive:0xff2020,emissiveIntensity:.3});
 const h=new THREE.Mesh(new THREE.BoxGeometry(.2,.16,.06),PL.hlm);h.position.set(0,.98,.66);g.add(h);const t=new THREE.Mesh(new THREE.BoxGeometry(.16,.08,.04),PL.tlm);t.position.set(0,.82,-.84);g.add(t);
 if(o.rider){const r=person({jacket:pk(['#1f1f1f','#3a2e24','#2a3a5a']),pants:'#222'});scene.remove(r);const hel=new THREE.Mesh(new THREE.SphereGeometry(.21,12,10),new THREE.MeshStandardMaterial({color:C(pk(['#111','#b32b25','#eee','#2a4d8a'])),roughness:.3,metalness:.3}));hel.position.y=1.88;r.add(hel);seatPose(r);r.position.set(0,.3,-.25);g.add(r);}
 scene.add(g);g.userData.L=2.1;return g;}
function seatPose(p){const u=p.userData;u.legL.rotation.x=u.legR.rotation.x=-1.35;if(u.kneeL)u.kneeL.rotation.x=u.kneeR.rotation.x=1.2;u.legL.rotation.z=.12;u.legR.rotation.z=-.12;u.armL.rotation.x=u.armR.rotation.x=-1.15;}
function busMesh(line){const g=new THREE.Group();const L=11,W=2.5;const col=C(line.col);const body=new THREE.MeshStandardMaterial({color:C('#efefe9'),roughness:.45,metalness:.2});const band=new THREE.MeshStandardMaterial({color:col,roughness:.5});
 boxM(g,W,2.6,L,body,0,1.65,0);boxM(g,W+.02,.35,L+.02,band,0,.75,0);boxM(g,W+.03,.9,L-1.6,MAT.glass,0,2.15,-.5);boxM(g,W-.2,1.1,.06,MAT.glass,0,2.05,L/2+.01);boxM(g,1.6,.3,2.4,body,0,3.1,-1.2);
 const [t]=signTex(line.id+' · '+line.short,'#111');const sg=new THREE.Mesh(new THREE.PlaneGeometry(2,.36),new THREE.MeshBasicMaterial({map:t,color:0xffc84a}));sg.position.set(0,2.78,L/2+.03);g.add(sg);
 const sd=new THREE.Mesh(new THREE.PlaneGeometry(3.2,.5),new THREE.MeshBasicMaterial({map:signTex('HAT '+line.id,line.col)[0]}));sd.position.set(W/2+.02,1.2,1.5);sd.rotation.y=Math.PI/2;g.add(sd);const sd2=sd.clone();sd2.position.x=-W/2-.02;sd2.rotation.y=-Math.PI/2;g.add(sd2);
 wheelsM(g,[-1.12,1.12],[3.6,-3.3,-4.3],.48);PL.hlm=PL.hlm||new THREE.MeshStandardMaterial({color:0xfff6dd,emissive:0xfff1c8,emissiveIntensity:.3});PL.tlm=PL.tlm||new THREE.MeshStandardMaterial({color:0x8a1010,emissive:0xff2020,emissiveIntensity:.3});lightsM(g,L,.8,.9);scene.add(g);return g;}
function dolmusMesh(){const g=new THREE.Group();const L=5.8,W=2;const body=new THREE.MeshStandardMaterial({color:C('#f0c419'),roughness:.4,metalness:.35});boxM(g,W,1.7,L,body,0,1.25,0);boxM(g,W+.02,.6,L-1.2,MAT.glass,0,1.75,-.3);boxM(g,W-.15,.6,.06,MAT.glass,0,1.75,L/2+.01);
 const [t,a]=signTex('DOLMUŞ','#1b1b1b');const sg=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.38),new THREE.MeshBasicMaterial({map:t,color:0xffe680}));sg.position.set(0,2.32,L/2-.6);g.add(sg);const sg2=sg.clone();sg2.rotation.y=Math.PI;sg2.position.z=L/2-.62;g.add(sg2);
 wheelsM(g,[-.92,.92],[1.9,-1.9]);lightsM(g,L,.85,.7);scene.add(g);return g;}
function policeMesh(){const g=carMesh({col:'#f4f4f2'});const blue=new THREE.MeshStandardMaterial({color:C('#1f4e9a'),roughness:.5});boxM(g,1.83,.16,3.6,blue,0,.78,0);
 PL.polR=PL.polR||new THREE.MeshStandardMaterial({color:0x550000,emissive:0xff1a1a,emissiveIntensity:0});PL.polB=PL.polB||new THREE.MeshStandardMaterial({color:0x000055,emissive:0x2a6aff,emissiveIntensity:0});
 boxM(g,1.2,.14,.32,MAT.dark,0,1.66,-.12);boxM(g,.5,.12,.28,PL.polR,-.3,1.76,-.12);boxM(g,.5,.12,.28,PL.polB,.3,1.76,-.12);
 const [t]=signTex('POLİS','#1f4e9a');for(const s of [-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.32),new THREE.MeshBasicMaterial({map:t}));p.position.set(s*.92,.98,-.2);p.rotation.y=s*Math.PI/2;g.add(p);}return g;}
function vehMesh(type,o){o=o||{};if(type==='taxi')return carMesh({taxi:true,col:'#f2c200'});if(type==='panelvan')return carMesh({van:true,col:o.col});if(type==='kamyonet')return pickupMesh(o);if(type==='moto')return motoMesh(o);if(type==='dolmus')return dolmusMesh();if(type==='police')return policeMesh();return carMesh(o);}
const PNAMES={sedan:['Tofaş Şahin','Tofaş Doğan','Renault Toros','Fiat Tempra','Opel Astra','Eski Sedan'],taxi:['Taksi'],panelvan:['Ford Transit','Fiat Doblo','Panelvan'],kamyonet:['Kamyonet','Açık Kasa Kamyonet'],moto:['Motosiklet 125cc','Kurye Motoru','Scooter']};
function spawnParked(p,e){const r=rnd();const type=r<.62?'sedan':r<.7?'taxi':r<.8?'panelvan':r<.87?'kamyonet':'moto';let x=p.x,z=p.z,h=Math.atan2(p.fx,p.fz)+(rnd()<.5?Math.PI:0);
 if(type==='moto'){const k=(e.r.w/2-1.1);x+=Math.sign(x-(e.r.v?e.r.c:x))*0;h+=Math.PI/2*(rnd()<.5?1:-1)*.9;}return makeParked(x,z,h,{type,name:pk(PNAMES[type])});}
// ---------- trafik ışıkları ----------
const SIG={};let sigT=0;
const LM=[0,1].map(()=>[0,1].map(()=>[0,1,2].map(i=>new THREE.MeshBasicMaterial({color:[0x3a0d0a,0x3a2a0a,0x0a3a1a][i]}))));
const LON=[new THREE.Color(0xff2a1a),new THREE.Color(0xffb01a),new THREE.Color(0x2aff6a)],LOFF=[new THREE.Color(0x2a0a08),new THREE.Color(0x2a1e08),new THREE.Color(0x082a12)];
function sigState(sg,vAxis){const t=(sigT+sg.off)%26;if(vAxis)return t<10?'g':t<12?'y':'r';return t>=13&&t<23?'g':t>=23&&t<25?'y':'r';}
function buildSignals(){const pole=new GB();const lamps=LM.map(a=>a.map(b=>b.map(()=>new GB())));const dk=C('#2b2d30');
 for(const n of NODES.values()){const ve=n.e.filter(e=>e.r.v),he=n.e.filter(e=>!e.r.v);if(!ve.length||!he.length||n.e.length<3)continue;const vr=ve[0].r,hr=he[0].r;if(!vr.main&&!hr.main)continue;
  const grp=(Math.round(n.x/7)+Math.round(n.z/7))&1;const sg={n,vw:vr.w,hw:hr.w,off:grp*13,grp,last:{}};SIG[n.k]=sg;
  const has=(axisV,sgn)=>n.e.some(e=>e.r.v===axisV&&((axisV?(e.A===n?e.B.z:e.A.z):(e.A===n?e.B.x:e.A.x))-(axisV?n.z:n.x))*sgn>0);
  const ox=vr.w/2+.8,oz=hr.w/2+.8;const corners=[[-ox,-oz,0,-1,0,has(true,-1)],[ox,oz,0,1,0,has(true,1)],[-ox,oz,-1,0,1,has(false,-1)],[ox,-oz,1,0,1,has(false,1)]];
  for(const [cx,cz,dx,dz,ax,ok] of corners){if(!ok)continue;const x=n.x+cx,z=n.z+cz;pole.box(x-.08,0,z-.08,x+.08,4.1,z+.08,dk);const hw=dz?[.22,.16]:[.16,.22];pole.box(x-hw[0],3.05,z-hw[1],x+hw[0],4.15,z+hw[1],dk);
   for(let c=0;c<3;c++){const y=3.95-c*.34;const fx=x+dx*.18,fz=z+dz*.18;const s=.11;if(dz)lamps[grp][ax][2-c<0?0:[0,1,2][c]].box(fx-s,y-s,fz-.03,fx+s,y+s,fz+.03,W1);else lamps[grp][ax][[0,1,2][c]].box(fx-.03,y-s,fz-s,fx+.03,y+s,fz+s,W1);}
   addCol({x0:x-.12,x1:x+.12,z0:z-.12,z1:z+.12,h:4,kind:'pole'});}}
 const pm=pole.mesh(MAT.metal);if(pm)scene.add(pm);for(let g=0;g<2;g++)for(let a=0;a<2;a++)for(let c=0;c<3;c++){const m=lamps[g][a][c].mesh(LM[g][a][c],false);if(m)scene.add(m);}}
function updateLamps(){for(let g=0;g<2;g++)for(let a=0;a<2;a++){const st=sigState({off:g*13},a===0);for(let c=0;c<3;c++){const on=(c===0&&st==='r')||(c===1&&st==='y')||(c===2&&st==='g');LM[g][a][c].color.copy(on?LON[c]:LOFF[c]);}}}
// ---------- toplu taşıma: otobüs hatları, duraklar, metro ----------
const LINES2=[{id:'15',short:'ÇARŞI HALKASI',col:'#c0392b',pts:[[MX[1],MZ[1]],[MX[4],MZ[1]],[MX[4],MZ[4]],[MX[1],MZ[4]]]},{id:'34',short:'DERE – YENİKENT',col:'#1f6fb2',pts:[[MX[2],MZ[0]],[MX[2],MZ[5]],[MX[0],MZ[5]],[MX[0],MZ[0]]]}];
const STOPS=[],BUSES=[];
function lineGeom(L){L.seg=[];let s=0;for(let i=0;i<L.pts.length;i++){const a=L.pts[i],b=L.pts[(i+1)%L.pts.length];const len=Math.hypot(b[0]-a[0],b[1]-a[1]);const fx=(b[0]-a[0])/len,fz=(b[1]-a[1])/len;L.seg.push({a,b,len,fx,fz,s0:s});s+=len;}L.len=s;}
function linePos(L,s,lane){s=((s%L.len)+L.len)%L.len;let sg=L.seg[0];for(const q of L.seg)if(s>=q.s0)sg=q;const t=s-sg.s0;const rx=-sg.fz,rz=sg.fx;return {x:sg.a[0]+sg.fx*t+rx*lane,z:sg.a[1]+sg.fz*t+rz*lane,fx:sg.fx,fz:sg.fz,t,sg};}
function stopName(x,z){const d=DI[dOf(x,z)].n;let best=null,bd=1e9;for(const r of ROADS){if(r.main)continue;const dd=r.v?Math.abs(r.c-x):Math.abs(r.c-z);const inr=r.v?(z>=r.a-20&&z<=r.b+20):(x>=r.a-20&&x<=r.b+20);if(inr&&dd<bd){bd=dd;best=r;}}return d+' · '+(best&&bd<70?best.name.replace(' Sokak',' Sk.'):'Merkez');}
function buildTransit(){const sh=new GB(),gl=new GB(),seat=new GB();
 for(const L of LINES2){lineGeom(L);L.stops=[];for(const q of L.seg){for(let t=120;t<q.len-80;t+=330){const s=q.s0+t;const p=linePos(L,s,MAINW/2+1.3);let ex=STOPS.find(o=>Math.hypot(o.x-p.x,o.z-p.z)<35);if(!ex){ex={x:p.x,z:p.z,fx:q.fx,fz:q.fz,name:stopName(p.x,p.z),lines:[]};STOPS.push(ex);
   const rx=-q.fz,rz=q.fx;const bx=p.x+rx*.6,bz=p.z+rz*.6;const along=q.fx!==0;const hl=1.7,hd=.6;const x0=bx-(along?hl:hd),x1=bx+(along?hl:hd),z0=bz-(along?hd:hl),z1=bz+(along?hd:hl);
   sh.box(x0,2.45,z0,x1,2.6,z1,C('#3a4350'));const bk=along?[x0,z1-.06+(rz>0?0:-(z1-z0)+.12)]:[x1-.06+(rx>0?0:-(x1-x0)+.12),z0];
   if(along){const zz=rz>0?z1-.05:z0+.05;gl.box(x0,.2,zz-.03,x1,2.45,zz+.03,W1);sh.box(x0,.2,zz-.06,x0+.08,2.45,zz+.06,C('#3a4350'));sh.box(x1-.08,.2,zz-.06,x1,2.45,zz+.06,C('#3a4350'));seat.box(x0+.3,.5,zz-(rz>0?.45:-.05),x1-.3,.6,zz-(rz>0?.05:-.45),C('#8a5a36'));}
   else{const xx=rx>0?x1-.05:x0+.05;gl.box(xx-.03,.2,z0,xx+.03,2.45,z1,W1);sh.box(xx-.06,.2,z0,xx+.06,2.45,z0+.08,C('#3a4350'));sh.box(xx-.06,.2,z1-.08,xx+.06,2.45,z1,C('#3a4350'));seat.box(xx-(rx>0?.45:-.05),.5,z0+.3,xx-(rx>0?.05:-.45),.6,z1-.3,C('#8a5a36'));}
   const [tx]=signTex('DURAK · '+ex.name,'#1f4e79');const sp=new THREE.Mesh(new THREE.PlaneGeometry(3.2,.42),new THREE.MeshBasicMaterial({map:tx}));sp.position.set(bx,2.85,bz);sp.rotation.y=Math.atan2(q.fx,q.fz)+Math.PI/2;scene.add(sp);const sp2=sp.clone();sp2.rotation.y+=Math.PI;scene.add(sp2);}
   if(!ex.lines.includes(L))ex.lines.push(L);L.stops.push({stop:ex,s});}}
  L.stops.sort((a,b)=>a.s-b.s);for(let k=0;k<2;k++){const m=busMesh(L);BUSES.push({L,m,s:L.len*k/2+20,v:0,dwell:0,lastStop:null,h:0});}}
 const glm=new THREE.MeshStandardMaterial({color:0x9fc4d8,transparent:true,opacity:.35,roughness:.1,metalness:.3,depthWrite:false});const a=sh.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}));if(a)scene.add(a);const b=gl.mesh(glm,false);if(b)scene.add(b);const c=seat.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}));if(c)scene.add(c);
 // metro girişleri
 const MP=[['Dereboyu',1,3],['Çarşı Meydanı',2,2],['Kuyulu',3,3],['Sanayi',4,2],['Yenikent',1,1],['Gülbahçe',3,1]];const mg=new GB(),mr=new GB();
 for(const [n,i,j] of MP){const x=MX[i]+MAINW/2+1.7,z=MZ[j]-MAINW/2-6;const st={name:n,x:x,z:z+2};METRO.push(st);
  mg.box(x-.9,.17,z,x+.9,.19,z+4,C('#1a1a1a'));for(let k=0;k<6;k++)mg.box(x-.85,.19,z+.3+k*.6,x+.85,.2,z+.36+k*.6,C('#6a6a6a'));for(const s of [-1,1]){mr.box(x+s*1.0-.04,.17,z,x+s*1.0+.04,1.1,z+4,W1);}mr.box(x-1.04,1.05,z+4-.04,x+1.04,1.13,z+4+.04,W1);
  mg.box(x+1.4,.17,z-.1,x+1.55,3.6,z+.05,C('#2b2d30'));const [mt]=signTex('M','#c0392b',true);const mm=new THREE.Mesh(new THREE.BoxGeometry(.9,.9,.12),[MAT.dark,MAT.dark,MAT.dark,MAT.dark,new THREE.MeshBasicMaterial({map:mt}),new THREE.MeshBasicMaterial({map:mt})]);mm.position.set(x+1.47,3.9,z);scene.add(mm);
  const [nt]=signTex('METRO · '+n,'#c0392b');const np=new THREE.Mesh(new THREE.PlaneGeometry(2.4,.36),new THREE.MeshBasicMaterial({map:nt}));np.position.set(x,1.4,z+4.06);scene.add(np);addCol({x0:x+1.35,x1:x+1.6,z0:z-.15,z1:z+.1,h:4,kind:'pole'});}
 const m1=mg.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}),false);if(m1)scene.add(m1);const m2=mr.mesh(MAT.metal);if(m2)scene.add(m2);
 // radarlar
 const RP=[[true,1,(MZ[1]+MZ[2])/2],[true,4,(MZ[3]+MZ[4])/2],[false,2,(MX[0]+MX[1])/2],[false,4,(MX[3]+MX[4])/2],[true,3,(MZ[0]+MZ[1])/2],[false,1,(MX[2]+MX[3])/2]];const rg=new GB();
 for(const [v,i,c] of RP){const r=ROADS.find(o=>o.main&&o.v===v&&o.c===(v?MX[i]:MZ[i]));if(!r)continue;const x=v?r.c+MAINW/2+.7:c,z=v?c:r.c+MAINW/2+.7;rg.box(x-.08,0,z-.08,x+.08,4.4,z+.08,C('#d8d8d8'));rg.box(x-.3,4.2,z-.3,x+.3,4.8,z+.3,C('#e0e0e0'));rg.box(x-.12,4.3,z-.33,x+.12,4.55,z-.29,C('#111111'));RADARS.push({r,x,z,v,last:-999});addCol({x0:x-.12,x1:x+.12,z0:z-.12,z1:z+.12,h:4,kind:'pole'});}
 const rm=rg.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5}));if(rm)scene.add(rm);}
const METRO=[],RADARS=[];
function stepBuses(dt){for(const b of BUSES){const L=b.L;let tv=11;const p0=linePos(L,b.s,2.4);
  // duraktaysa bekle
  const next=L.stops.find(o=>{let d=o.s-b.s;if(d<-L.len/2)d+=L.len;return d>=-.5&&d<14;});if(next&&b.lastStop!==next){let d=next.s-b.s;if(d<-L.len/2)d+=L.len;tv=Math.min(tv,Math.max(1.6,d*1.1));if(d<.6){b.dwell=b.dwell||7;b.lastStop=next;b.atStop=next.stop;}}
  if(b.dwell>0){b.dwell-=dt;tv=0;if(b.dwell<=0){b.dwell=0;b.atStop=null;}}
  // köşe yaklaşımı ve önündeki oyuncu
  const tl=L.seg.find(q=>q===p0.sg);if(tl&&tl.len-p0.t<18)tv=Math.min(tv,6);const ax=p0.x+p0.fx*7,az=p0.z+p0.fz*7;if(Math.hypot(P.x-ax,P.z-az)<5.5)tv=0;for(const a of AI)if(Math.hypot(a.m.position.x-ax,a.m.position.z-az)<4.5)tv=0;
  b.v+=(tv-b.v)*Math.min(1,dt*(tv<b.v?3:.8));b.s=(b.s+b.v*dt)%L.len;const p=linePos(L,b.s,2.4);const h=Math.atan2(p.fx,p.fz);b.h+=angDiff(b.h,h)*Math.min(1,dt*2.5);
  const back=linePos(L,b.s-4,2.4);b.m.position.set((p.x+back.x)/2+p.fx*1.5,0,(p.z+back.z)/2+p.fz*1.5);b.m.rotation.y=b.h;b.x=b.m.position.x;b.z=b.m.position.z;}}
function busETA(stop,L){let best=1e9;for(const b of BUSES){if(b.L!==L)continue;const so=L.stops.find(o=>o.stop===stop);if(!so)continue;let d=so.s-b.s;if(d<0)d+=L.len;if(b.atStop===stop)return 0;const nst=L.stops.filter(o=>{let dd=o.s-b.s;if(dd<0)dd+=L.len;return dd<d;}).length;best=Math.min(best,d/10+nst*7);}return best;}
let WAIT=null;
function nearStop(){let b=null,bd=5;for(const s of STOPS){const d=Math.hypot(s.x-P.x,s.z-P.z);if(d<bd){bd=d;b=s;}}return b;}
function nearMetro(){let b=null,bd=4;for(const s of METRO){const d=Math.hypot(s.x-P.x,s.z-P.z);if(d<bd){bd=d;b=s;}}return b;}
function rideBus(b,stop){const L=b.L;const so=L.stops.find(o=>o.stop===stop);const list=[];for(let k=1;k<L.stops.length;k++){const i=(L.stops.indexOf(so)+k)%L.stops.length;list.push(L.stops[i]);}
 const ch=list.slice(0,7).map(o=>{let d=o.s-so.s;if(d<0)d+=L.len;const mins=Math.max(2,Math.round(d/220));return {t:`${o.stop.name} · ${mins} dk`,go:()=>{if(money<15)return['(Kartında yeterli bakiye yok. Bilet 15 ₺.)'];addMoney(-15);WAIT=null;fadeDo('Hat '+L.id+' · '+o.stop.name,()=>{P.x=o.stop.x;P.z=o.stop.z;[P.x,P.z]=pushOut(P.x,P.z,.4);clockMin+=mins;b.s=o.s+.7;b.dwell=4;b.lastStop=o;b.atStop=o.stop;camYaw=Math.atan2(-o.stop.fz,o.stop.fx);applyTime();});return[];}};});
 ch.push({t:'Vazgeç',go:()=>{WAIT=null;return[];}});say('Otobüs şoförü · Hat '+L.id,[{t:pk(['Buyur abla, buyur abi, arkaya doğru ilerleyelim!','Kartını bas, geç. Nereye?','Hadi hadi, kapı kapanıyor!'])+' (Bilet 15 ₺)',ch}]);}
function rideMetro(st){const ch=METRO.filter(m=>m!==st).map(m=>{const d=Math.hypot(m.x-st.x,m.z-st.z);const mins=Math.max(3,Math.round(d/300)+2);return {t:`${m.name} · ${mins} dk`,go:()=>{if(money<20)return['(Bakiye yetersiz. Metro 20 ₺.)'];addMoney(-20);fadeDo('Metro · '+st.name+' → '+m.name,()=>{P.x=m.x+(rnd()-.5);P.z=m.z+5;[P.x,P.z]=pushOut(P.x,P.z,.4);clockMin+=mins;camYaw=0;applyTime();});return[];}};});ch.push({t:'Vazgeç',go:()=>[]});
 say('Metro · '+st.name,[{t:'Turnikeden geçtin. Hangi istasyona? (Tek biniş 20 ₺)',ch}]);}
// ---------- polis ve trafik kuralları ----------
CONTACTS.trafik={n:'Trafik Denetim',r:'Otomatik bildirim',c:'#1f4e79'};NAME2ID['Trafik Denetim']='trafik';
PH.fines=PH.fines||0;PH.wanted=PH.wanted||0;
let CHASE=null,overT=0,lastViol={},knockToast=0;
const limitAt=(x,z)=>{const r=streetAt(x,z);return r&&r.main?70:50;};
function violation(kind,info){const now_=performance.now()/1000;if(lastViol[kind]&&now_-lastViol[kind]<12)return;lastViol[kind]=now_;
 const fine={hiz:400,kirmizi:600,yaya:1500}[kind]||0;const label={hiz:'Hız sınırı aşıldı',kirmizi:'Kırmızı ışıkta geçtin',yaya:'Yayaya çarptın'}[kind];
 const cop=AI.filter(a=>a.police).sort((a,b)=>Math.hypot(a.m.position.x-P.x,a.m.position.z-P.z)-Math.hypot(b.m.position.x-P.x,b.m.position.z-P.z))[0];const cd=cop?Math.hypot(cop.m.position.x-P.x,cop.m.position.z-P.z):1e9;
 if(cop&&!CHASE&&(cd<95||(kind==='yaya'&&cd<220)))startChase(cop,kind,fine);else if(!CHASE)toast(label,kind==='kirmizi'?'Polis görseydi ceza yerdin':'Dikkatli ol');}
function startChase(cop,kind,fine){CHASE={cop,kind,fine,t:0,far:0,stopT:0};cop.chase=true;$('chase').classList.add('on');toast('Polis!','Kenara çek ve dur');}
function endChase(){if(!CHASE)return;const c=CHASE.cop;c.chase=false;PL.polR.emissiveIntensity=PL.polB.emissiveIntensity=0;scene.remove(c.m);const ci=AI.indexOf(c);if(ci>=0)AI.splice(ci,1);CHASE=null;$('chase').classList.remove('on');if(SN.siren){SN.siren.g.gain.setTargetAtTime(0,AC.currentTime,.1);}}
function copDialog(){const C_=CHASE;const kindT={hiz:'Hız sınırını epey aşıyordun.',kirmizi:'Kırmızı ışıkta geçtin, gördüm.',yaya:'Bir yayaya çarptın! Çok şükür ciddi değil ama bu iş böyle olmaz.',aranma:'Plakan sistemde çıktı. Ödenmemiş cezaların var.'}[C_.kind]||'';
 const total=C_.fine+PH.fines;const ch=[];ch.push({t:`Cezayı öde (₺ ${total.toLocaleString('tr-TR')})`,if:()=>money>=total,go:()=>{addMoney(-total);PH.fines=0;PH.wanted=0;return['Makbuzun. İyi yolculuklar, dikkatli sür.'];}});
 ch.push({t:'Özür dilerim memur bey, bir daha olmayacak.',go:()=>{if(C_.kind!=='yaya'&&C_.kind!=='aranma'&&(F.itibar>=2||skLvl('ikna')>=3)&&rnd()<.45+.07*skLvl('ikna')){skXP('ikna',30);return['Seni tanıyorum, Hayri Usta\'nın oğlusun. Bu seferlik uyarı. Bir daha görmeyeyim.'];}PH.fines+=C_.fine;return['Özür kabul ama kural kural. Ceza sistemine işlendi, belediyeden ya da bana ödersin.'];}});
 ch.push({t:'Param yok, borç yazın.',go:()=>{PH.fines+=C_.fine;return['Yazıyorum. Ödenmemiş cezan birikiyor, haberin olsun.'];}});
 say('Trafik Polisi',[kindT,{t:'Ehliyet, ruhsat lütfen.',ch}],()=>{endChase();});}
function stepChase(dt){if(!CHASE)return;const c=CHASE.cop,m=c.m;CHASE.t+=dt;const dx=P.x-m.position.x,dz=P.z-m.position.z;const d=Math.hypot(dx,dz);
 const tt=performance.now()/1000;const ph=Math.floor(tt*6)%2;PL.polR.emissiveIntensity=ph?3:0;PL.polB.emissiveIntensity=ph?0:3;
 if(AC){if(!SN.siren){const o=AC.createOscillator();o.type='square';const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=1600;const g=AC.createGain();g.gain.value=0;o.connect(fl).connect(g).connect(SFXB);o.start();SN.siren={o,g};}const k=Math.max(0,1-d/260);SN.siren.o.frequency.setTargetAtTime(Math.floor(tt*1.6)%2?660:880,AC.currentTime,.02);SN.siren.g.gain.setTargetAtTime(.05*k*(paused?0:1),AC.currentTime,.1);}
 const want=Math.atan2(dx,dz);c.h=c.h||m.rotation.y;c.h+=Math.max(-2.4*dt,Math.min(2.4*dt,angDiff(c.h,want)));const tv=d>30?25:d>12?11:0;c.cv=c.cv||0;c.cv+=(tv-c.cv)*Math.min(1,dt*1.8);
 let nx=m.position.x+Math.sin(c.h)*c.cv*dt,nz=m.position.z+Math.cos(c.h)*c.cv*dt;[nx,nz]=pushOut(nx,nz,1);if(inCity(nx,nz)){m.position.x=nx;m.position.z=nz;}m.rotation.y=c.h;
 const pv=P.car?Math.abs(P.car.v):0;if(d<14&&pv<.7){CHASE.stopT+=dt;if(CHASE.stopT>1.1&&!dlg.open){if(P.car)P.car.v=0;copDialog();}}else CHASE.stopT=0;
 if(d>230){CHASE.far+=dt;if(CHASE.far>12){PH.fines+=CHASE.fine*2;PH.wanted=clockMin+180;sendMsg('trafik',`Polisten kaçma tespit edildi. Cezan iki katına çıkarıldı: ₺ ${(CHASE.fine*2).toLocaleString('tr-TR')}. 3 saat boyunca devriyeler seni arayacak.`);toast('Polisi atlattın','Ama plakan kaydedildi');endChase();}}else CHASE.far=0;
 $('chase').textContent=d<14?'Dur ve bekle…':'POLİS · Kenara çek ve dur ('+Math.round(d)+' m)';}
// ---------- AI trafik ----------
function spawnAI(e){const r=rnd();const copN=AI.filter(a=>a.police).length;let type=r<.58?'sedan':r<.72?'taxi':r<.8?'panelvan':r<.86?'kamyonet':r<.93?(e.r.main?'dolmus':'sedan'):'moto';if(copN<2&&rnd()<.06)type='police';
 const m=type==='moto'?motoMesh({rider:true}):vehMesh(type,{});const sp=VS[type];AI.push({m,e,s:rnd()*e.len,dir:rnd()<.5?1:-1,v:(e.r.main?rrB(10,14):rrB(6,9))*(type==='moto'?1.15:type==='dolmus'?.9:1),cur:0,h:0,type,L:sp.L,police:type==='police'});}
function stepAI(dt){for(const a of AI){if(a.chase)continue;const lane=Math.min(2.4,a.e.r.w/4)*(a.type==='moto'?1.25:1);const p=edgePos(a.e,a.s,a.dir,lane);const fx=p.fx,fz=p.fz;
  const look=a.L/2+6;const chk=(x,z,rad)=>{const vx=x-p.x,vz=z-p.z;const ah=vx*fx+vz*fz;const lat=Math.abs(-vx*fz+vz*fx);return ah>0&&ah<rad&&lat<2.3;};let desired=a.v;
  if(chk(P.x,P.z,look+4))desired=0;else{for(const b of AI)if(b!==a&&chk(b.m.position.x,b.m.position.z,look+b.L/2)){desired=0;break;}if(desired)for(const b of BUSES)if(chk(b.x,b.z,look+6)){desired=0;break;}}
  // ışıklar
  const nn=a.dir>0?a.e.B:a.e.A;const sg=SIG[nn.k];if(sg&&desired>0){const rem=a.dir>0?a.e.len-a.s:a.s;const crossHalf=(a.e.r.v?sg.hw:sg.vw)/2;const stopAt=crossHalf+4.2;const st=sigState(sg,a.e.r.v);
   if(st!=='g'&&rem>stopAt-.8&&rem<stopAt+22&&!(st==='y'&&rem<stopAt+5))desired=Math.min(desired,Math.max(0,(rem-stopAt)*1.1));}
  a.cur+=(desired-a.cur)*Math.min(1,dt*(desired<a.cur?4.5:1.3));const ds=a.cur*dt;a.s+=a.dir>0?ds:-ds;
  if(a.s>a.e.len||a.s<0){const n=a.s>a.e.len?a.e.B:a.e.A;const opts=n.e.filter(e=>e!==a.e&&(a.type!=='dolmus'||e.r.main)&&!(MK.open&&e===MK.e)&&!(WED.open&&e===WED.e));const ne=opts.length?pk(opts):a.e;a.dir=ne.A===n?1:-1;a.s=a.dir>0?0:ne.len;if(ne===a.e){a.dir*=-1;a.s=a.dir>0?0:a.e.len;}a.e=ne;}
  const q=edgePos(a.e,a.s,a.dir,lane);a.m.position.set(q.x,0,q.z);const hh=Math.atan2(q.fx,q.fz);const dh=angDiff(a.h,hh);a.h+=dh*Math.min(1,dt*7);a.m.rotation.y=a.h;if(a.type==='moto')a.m.rotation.z=-dh*.5;
  // aranan oyuncu: devriye görürse kovalar
  if(a.police&&!CHASE&&PH.wanted>clockMin&&P.car&&Math.hypot(P.x-q.x,P.z-q.z)<60){startChase(a,'aranma',0);}}}
// ---------- yayalar: ışıkta bekleme, çarpma ----------
function stepPeds(dt){for(const a of PEDS){if(a.custom)continue;if(a.knock>0){a.knock-=dt;a.m.rotation.x=a.knock>1.2?-1.45:-1.45*Math.max(0,(a.knock)/1.2);walkAnim(a.m,0,0);if(a.knock<=0){a.m.rotation.x=0;a.v=2.6;a.pause=0;}continue;}
  if(a.pause>0||(dlg.open&&Math.hypot(a.m.position.x-P.x,a.m.position.z-P.z)<5)){a.pause-=dt;if(!a.sit)walkAnim(a.m,0,0);continue;}
  const nn=a.dir>0?a.e.B:a.e.A;const sg=SIG[nn.k];const rem=a.dir>0?a.e.len-a.s:a.s;if(sg){const crossHalf=(a.e.r.v?sg.hw:sg.vw)/2;if(rem<crossHalf+2.2&&rem>crossHalf-.2&&sigState(sg,a.e.r.v)!=='g'){walkAnim(a.m,0,0);continue;}}
  const ds=a.v*dt;a.s+=a.dir>0?ds:-ds;
  if(a.s>a.e.len||a.s<0){const n=a.s>a.e.len?a.e.B:a.e.A;const opts=n.e.filter(e=>e!==a.e);const ne=opts.length?pk(opts):a.e;a.dir=ne.A===n?1:-1;a.s=a.dir>0?0:ne.len;if(ne===a.e){a.dir*=-1;a.s=a.dir>0?0:a.e.len;}a.e=ne;}
  const off=(a.e.r.w/2+SW*.55)*a.side;const q=edgePos(a.e,a.s,a.dir,off);a.m.position.set(q.x,.16,q.z);a.m.rotation.y=Math.atan2(q.fx,q.fz);a.t+=dt*6.5*(a.v/1.4);walkAnim(a.m,a.t,.5);}}
// ---------- oyuncu aracı ----------
function makeVeh(c,o){c.type=(o&&o.type)||'sedan';c.spec=VS[c.type]||VS.sedan;c.fuel=c.fuel!=null?c.fuel:(o&&o.fuel!=null?o.fuel:.25+rnd()*.65);c.dmg=c.dmg||0;c.body=[];c.m.traverse(x=>{if(x.isMesh&&x.material&&!Array.isArray(x.material)&&x.material.metalness>.4&&x.material.color&&x.material!==PL.rim&&x.material!==MAT.metal&&!c.body.includes(x.material))c.body.push(x.material);});c.baseCol=c.body.map(m=>m.color.clone());return c;}
let lastDmgSmoke=0;const SMK=[];
function smoke(x,y,z,dark){const m=new THREE.Mesh(PL.smg||(PL.smg=new THREE.SphereGeometry(.35,7,5)),new THREE.MeshBasicMaterial({color:dark?0x333333:0x9a9a9a,transparent:true,opacity:.55,depthWrite:false}));m.position.set(x,y,z);scene.add(m);SMK.push({m,t:0});}
function driveCar(dt,ix,iz){const c=P.car,sp=c.spec||VS.sedan;const dead=c.dmg>=1,dry=c.fuel<=0;const grip=1-.22*WX.wet-.38*WX.acc;
 const maxV=sp.max*skMul('drive',.035)*(1-.42*Math.min(1,c.dmg))*(dry?.07:1);const v0=c.v;
 if(iz>0&&!dead)c.v+=(c.v<0?20:sp.acc*(dry?.3:1))*dt;else if(iz<0&&!dead)c.v-=(c.v>0?20*(.55+.45*grip):6)*dt;else c.v*=Math.pow(.55+.2*(1-grip),dt);
 if((dead||dry)&&iz&&!c.warned){c.warned=true;toast(dead?'Motor çalışmıyor':'Benzin bitti',dead?'Arabayı tamirciye götürmen lazım':'Yedek depoyla en yakın benzinliğe yavaşça git');}
 c.v=Math.max(-sp.rev,Math.min(maxV,c.v));if(Math.abs(c.v)<.05&&!iz)c.v=0;
 c.h+=-ix*dt*sp.turn*skMul('drive',.03)*Math.max(-1,Math.min(1,c.v/5))*(.75+.25*grip);let nx=c.x+Math.sin(c.h)*c.v*dt,nz=c.z+Math.cos(c.h)*c.v*dt;
 const pr=sp.L*.37;let hit=0,ax=0,az=0;for(const f of [pr,-pr]){const px=nx+Math.sin(c.h)*f,pz=nz+Math.cos(c.h)*f;const [qx,qz]=pushOut(px,pz,sp.rad);hit+=Math.hypot(qx-px,qz-pz);ax+=qx-px;az+=qz-pz;}
 let impact=0;if(hit>.01){nx+=ax/2;nz+=az/2;if(hit>.12){impact=Math.abs(v0);c.v*=-.25;}}
 const col=(ox,oz,rad,o)=>{if(Math.hypot(ox-nx,oz-nz)<rad){impact=Math.max(impact,Math.abs(v0));c.v*=-.3;nx=c.x;nz=c.z;if(o)o.cur=0;return true;}return false;};
 for(const a of AI)col(a.m.position.x,a.m.position.z,(a.L+sp.L)/4+.7,a);for(const o of PARKED)if(o!==c)col(o.x,o.z,(o.spec?o.spec.L:4.3)/4+sp.L/4+.6);for(const b of BUSES){for(const k of [-3.5,0,3.5])col(b.x+Math.sin(b.h)*k,b.z+Math.cos(b.h)*k,2.2+sp.rad*.6);}
 if(impact>4.5){c.dmg=Math.min(1,c.dmg+(impact-3.5)/38);if(c.dmg>=1)toast('Araç hurdaya döndü','Motor çalışmıyor, tamir lazım');}
 // yaya çarpması
 if(Math.abs(c.v)>3)for(const a of PEDS){if(a.knock>0)continue;if(Math.hypot(a.m.position.x-nx,a.m.position.z-nz)<sp.rad+.9){a.knock=3.2;c.v*=.6;SFX.crash(.4);violation('yaya');}}
 if(inCity(nx,nz)){c.x=nx;c.z=nz;}else c.v*=-.3;
 c.fuel=Math.max(0,c.fuel-Math.abs(c.v)*dt/7000*sp.fuel);if(c.fuel<=0&&!c.dryT){c.dryT=1;}
 c.m.position.set(c.x,0,c.z);const lean=sp.moto?-ix*Math.min(1,Math.abs(c.v)/10)*.4:Math.max(-.05,Math.min(.05,-ix*c.v*.004));c.m.rotation.set(0,c.h,lean,'YXZ');P.x=c.x;P.z=c.z;
 if(sp.moto){P.m.position.set(c.x-Math.sin(c.h)*.25,.3,c.z-Math.cos(c.h)*.25);P.m.rotation.set(0,c.h,lean,'YXZ');seatPose(P.m);}
 camYaw+=angDiff(camYaw,c.h)*Math.min(1,dt*2.4);
 // hasar dumanı, gövde kirlenmesi
 if(c.dmg>.55){lastDmgSmoke-=dt;if(lastDmgSmoke<=0){lastDmgSmoke=c.dmg>.85?.08:.2;smoke(c.x+Math.sin(c.h)*sp.L*.42,1.1,c.z+Math.cos(c.h)*sp.L*.42,c.dmg>.85);}}
 c.body.forEach((m,i)=>m.color.copy(c.baseCol[i]).multiplyScalar(1-.45*c.dmg));
 // kurallar: hız, kırmızı ışık, radar
 const kmh=Math.abs(c.v)*KMH,lim=limitAt(c.x,c.z);if(kmh>lim+8){overT+=dt;if(overT>1.5){overT=0;violation('hiz');}}else overT=Math.max(0,overT-dt);
 for(const k in SIG){const sg=SIG[k];const n=sg.n;if(Math.abs(c.x-n.x)<sg.vw/2&&Math.abs(c.z-n.z)<sg.hw/2&&Math.abs(c.v)>4){const alongX=Math.abs(Math.sin(c.h))>Math.abs(Math.cos(c.h));if(sigState(sg,!alongX)==='r'&&!(sg.last.t>performance.now()/1000-8)){sg.last.t=performance.now()/1000;violation('kirmizi');}}}
 for(const r of RADARS){if(Math.hypot(c.x-r.x,c.z-r.z)<16&&kmh>lim+5&&performance.now()/1000-r.last>25){r.last=performance.now()/1000;const fine=250+Math.round((kmh-lim)*12/10)*10;PH.fines+=fine;flash();sendMsg('trafik',`Radar: ${r.r.name}, ${Math.round(kmh)} km/sa (sınır ${lim}). Ceza ₺ ${fine.toLocaleString('tr-TR')} ödenmemiş cezalarına eklendi.`);}}
 if(c.blink){c.blinkT=(c.blinkT||0)+dt;const on=(c.blinkT*2.6)%1<.5;if(on!==c.blinkOn){c.blinkOn=on;if(on)SFX.click();}for(const b of c.blinkM||[])b.material.emissiveIntensity=b.userData.side===c.blink&&on?3:0;if(c.blinkT>14||(Math.abs(angDiff(c.blinkH,c.h))>1.1&&Math.abs(ix)<.1)){c.blink=null;for(const b of c.blinkM||[])b.material.emissiveIntensity=0;}}}
function flash(){const f=$('flashFx');f.style.transition='none';f.style.opacity=.85;requestAnimationFrame(()=>{f.style.transition='opacity .6s';f.style.opacity=0;});}
// farlar ve sinyal
const spot=new THREE.SpotLight(0xfff1d6,0,55,.5,.5,1.3);const spotT=new THREE.Object3D();spot.target=spotT;
function toggleLights(force){if(!P.car)return;const c=P.car;c.lights=force!=null?force:!c.lights;if(c.lights){c.m.add(spot);c.m.add(spotT);spot.position.set(0,1.1,(c.spec.L||4.3)/2);spotT.position.set(0,0,18);spot.intensity=2.6;}else{spot.intensity=0;c.m.remove(spot);c.m.remove(spotT);}if(force==null)toast(c.lights?'Farlar açık':'Farlar kapalı','');}
function blink(side){const c=P.car;if(!c||c.spec.moto&&false)return;if(!c.blinkM){c.blinkM=[];const L=c.spec.L||4.3,w=(c.spec.moto?.25:.95);for(const s of ['L','R'])for(const z of [L/2-.1,-L/2+.1]){const m=new THREE.Mesh(new THREE.BoxGeometry(.14,.1,.14),new THREE.MeshStandardMaterial({color:0x7a4a00,emissive:0xffa000,emissiveIntensity:0}));m.position.set((s==='L'?1:-1)*w,.85,z);m.userData.side=s;c.m.add(m);c.blinkM.push(m);}}
 c.blink=c.blink===side?null:side;c.blinkT=0;c.blinkH=c.h;if(!c.blink)for(const b of c.blinkM)b.material.emissiveIntensity=0;}
function onEnterCar(c){if(c.spec&&c.spec.moto){P.m.visible=true;}if(nightK()>.5||WX.fog>.5)toggleLights(true);$('carhud').classList.add('on');}
function onExitCar(c){if(c.lights)toggleLights(false);if(c.blinkM){c.blink=null;for(const b of c.blinkM)b.material.emissiveIntensity=0;}P.m.rotation.set(0,P.m.rotation.y,0);walkAnim(P.m,0,0);c.warned=false;$('carhud').classList.remove('on');}
// benzinlik ve tamirci
function nearGas(){if(!P.car)return null;for(const s of SHOPS){if(s.type!=='benzin')continue;const l=s.lot;const cx=(l.x0+l.x1)/2,cz=(l.z0+l.z1)/2;if(Math.hypot(P.x-cx,P.z-cz)<14)return s;}return null;}
function nearRepair(){if(!P.car)return null;for(const s of SHOPS){if(s.type!=='tamir')continue;if(Math.hypot(P.x-s.x,P.z-s.z)<13)return s;}return null;}
function carPrompt(){const c=P.car;if(jobPrompt())return jobPrompt();if(Math.abs(c.v)<1){const g=nearGas();if(g&&c.fuel<.97)return `<kbd>E</kbd>Depoyu doldur (₺ ${Math.ceil((1-c.fuel)*300)})`;const r=nearRepair();if(r&&c.dmg>.02)return `<kbd>E</kbd>${esc(r.name)}: tamir (₺ ${Math.ceil(c.dmg*650)})`;}return '<kbd>F</kbd>Araçtan in';}
function carInteract(){const c=P.car;if(Math.abs(c.v)>1)return;const g=nearGas();if(g&&c.fuel<.97){const cost=Math.ceil((1-c.fuel)*300);const pay=Math.min(cost,money);if(pay<=0){toast('Paran yok','Pompacı: "Abi bedavaya olmaz!"');return;}const add=pay/300;c.fuel=Math.min(1,c.fuel+add);c.warned=false;addMoney(-pay);say('Pompacı · '+g.name,[pay<cost?`${pay} liralık koydum abi, paran o kadar.`:pk(['Fulledim abi, camları da sildim. Kolay gelsin!','Depo full. Yağına suyuna baktım, sorun yok.','Buyur abi, full. Çay içer misin?'])]);return;}
 const r=nearRepair();if(r&&c.dmg>.02){const cost=Math.ceil(c.dmg*650);if(money<cost){say('Tamirci',[`Bu iş ${cost} lira tutar evlat. Paran yetmiyor, biraz biriktir gel.`]);return;}say('Tamirci · '+r.name,[{t:`Kaporta, far, motor... ${cost} lira tutar. Yapalım mı?`,ch:[{t:`Tamir et (₺ ${cost})`,go:()=>{fadeDo('Tamir ediliyor…',()=>{addMoney(-cost);c.dmg=0;c.warned=false;clockMin+=40;applyTime();});return['Gıcır gıcır oldu. Yavaş sür, bir daha gelme!'];}},{t:'Sonra',go:()=>[]}]}]);}}
function transportPrompt(){if(PL.belediye&&PH.fines>0&&Math.hypot(P.x-PL.belediye.x,P.z-PL.belediye.z)<5)return `<kbd>E</kbd>Trafik cezalarını öde (₺ ${PH.fines.toLocaleString('tr-TR')})`;const m=nearMetro();if(m)return `<kbd>E</kbd>Metro · ${esc(m.name)}`;const s=nearStop();if(s){if(WAIT&&WAIT.stop===s){const b=BUSES.find(b=>b.atStop===s);return b?`<kbd>E</kbd>Hat ${b.L.id} otobüsüne bin`:'Otobüs bekleniyor…';}const eta=Math.min(...s.lines.map(L=>busETA(s,L)));return `<kbd>E</kbd>Otobüs bekle · Hat ${s.lines.map(L=>L.id).join(', ')} · ~${Math.max(1,Math.round(eta))} dk`;}return '';}
function transportInteract(){if(PL.belediye&&PH.fines>0&&Math.hypot(P.x-PL.belediye.x,P.z-PL.belediye.z)<5){const f=PH.fines;say('Belediye Veznesi',[{t:`Ödenmemiş trafik cezanız ₺ ${f.toLocaleString('tr-TR')}.`,ch:[{t:'Öde',if:()=>money>=f,go:()=>{addMoney(-f);PH.fines=0;PH.wanted=0;return['Ödemeniz alındı. Kayıtlarınız temiz.'];}},{t:'Sonra',go:()=>[]}]}]);return true;}
 const m=nearMetro();if(m){rideMetro(m);return true;}const s=nearStop();if(s){const b=BUSES.find(b=>b.atStop===s);if(b){rideBus(b,s);return true;}WAIT={stop:s};toast('Otobüs bekleniyor','Hat '+s.lines.map(L=>L.id).join(' / '));return true;}return false;}
function transitTick(dt){if(WAIT){if(P.car||P.inside||Math.hypot(P.x-WAIT.stop.x,P.z-WAIT.stop.z)>12){WAIT=null;}else{const b=BUSES.find(b=>b.atStop===WAIT.stop);if(b&&!dlg.open&&!WAIT.offered){WAIT.offered=true;b.dwell=Math.max(b.dwell,6);rideBus(b,WAIT.stop);}if(!b)WAIT.offered=false;}}}
// harita simgeleri
function staticIcons(x){const ic=(px,pz,col,t,r)=>{x.fillStyle=col;x.beginPath();x.arc(px,pz,r||9,0,7);x.fill();x.strokeStyle='#000';x.lineWidth=2;x.stroke();x.fillStyle='#fff';x.font='bold 12px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,px,pz+1);};
 for(const s of STOPS)ic(s.x,s.z,'#1f6fb2','B',8);for(const m of METRO)ic(m.x,m.z,'#c0392b','M',10);for(const s of SHOPS){if(s.type==='benzin')ic(s.fx,s.fz,'#e67e22','⛽',9);if(s.type==='tamir')ic(s.fx,s.fz,'#34495e','T',8);}}
function drawBusesMini(ctx,W,z){for(const b of BUSES){const dx=(b.x-P.x)*MS*z,dz=(b.z-P.z)*MS*z;const a=-camYaw+Math.PI,c=Math.cos(a),s=Math.sin(a);const rx=c*dx-s*dz,rz=s*dx+c*dz;if(Math.hypot(rx,rz)>W/2-10)continue;ctx.fillStyle=b.L.col;ctx.fillRect(W/2+rx-6,W/2+rz-6,12,12);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.strokeRect(W/2+rx-6,W/2+rz-6,12,12);}
 if(CHASE){const m=CHASE.cop.m;const dx=(m.position.x-P.x)*MS*z,dz=(m.position.z-P.z)*MS*z;const a=-camYaw+Math.PI,c=Math.cos(a),s=Math.sin(a);let rx=c*dx-s*dz,rz=s*dx+c*dz;const l=Math.hypot(rx,rz);if(l>W/2-14){rx*=(W/2-14)/l;rz*=(W/2-14)/l;}ctx.fillStyle=Math.floor(performance.now()/200)%2?'#ff2a2a':'#2a6aff';ctx.beginPath();ctx.arc(W/2+rx,W/2+rz,9,0,7);ctx.fill();}}
// araç paneli
function carHud(){const c=P.car;if(!c)return;const kmh=Math.round(Math.abs(c.v)*KMH),lim=limitAt(c.x,c.z);$('chS').textContent=kmh;$('chS').style.color=kmh>lim+5?'#ff6b5a':'';$('chL').textContent=lim;
 $('chF').style.width=Math.round(c.fuel*100)+'%';$('chF').style.background=c.fuel<.15?'#e74c3c':'#8fdc7a';$('chD').style.width=Math.round(c.dmg*100)+'%';$('chN').textContent=c.name;
 $('chI').textContent=(c.lights?'◉ Far ':'')+(c.blink==='L'?'◀ ':c.blink==='R'?'▶ ':'')+(PH.fines>0?'Ceza: ₺'+PH.fines.toLocaleString('tr-TR'):'');}
let cT=0;
function phaseCTick(dt){if(!started||paused)return;sigT+=dt;updateLamps();stepBuses(dt);stepChase(dt);transitTick(dt);
 for(let i=SMK.length-1;i>=0;i--){const s=SMK[i];s.t+=dt;s.m.position.y+=dt*1.6;s.m.scale.setScalar(1+s.t*1.8);s.m.material.opacity=.55*(1-s.t/1.6);if(s.t>1.6){scene.remove(s.m);s.m.material.dispose();SMK.splice(i,1);}}
 cT-=dt;if(cT<=0){cT=.15;carHud();}
 // AI motorlar/polisler: oyuncu yakınındaki trafik kornası
 }
const _rpC=renderPhone;renderPhone=function(){_rpC();if(PH.view==='wallet'){const B=$('pBody');if(PH.fines>0){const d=phEl('div','pcard warn');d.append(phEl('small','','TRAFİK CEZASI'),phEl('div','','Ödenmemiş: ₺ '+PH.fines.toLocaleString('tr-TR')),phEl('small','','Belediye veznesinde ya da trafik polisine ödenir'+(PH.wanted>clockMin?' · Devriyeler seni arıyor!':'')));B.insertBefore(d,B.children[2]||null);}if(P.car){const c=P.car;const d=phEl('div','pcard');d.append(phEl('small','','ARAÇ · '+c.name),phEl('div','','Yakıt: %'+Math.round(c.fuel*100)+' · Hasar: %'+Math.round(c.dmg*100)));B.insertBefore(d,B.children[2]||null);}}};
buildSignals();buildTransit();

// ================= AŞAMA C+: araç sahipliği, galeri, düzenli park =================
const OWN=[];
const CATALOG=[{type:'moto',name:'Scooter',price:1200},{type:'moto',name:'Motosiklet 125cc',price:2200},{type:'sedan',name:'Tofaş Şahin',price:4000},{type:'sedan',name:'Fiat Tempra',price:5500},{type:'kamyonet',name:'Kamyonet',price:6500},{type:'panelvan',name:'Panelvan',price:7200},{type:'taxi',name:'Taksi',price:9000}];
const COLORS=[['Kırmızı','#b32b25'],['Beyaz','#f1efe8'],['Siyah','#2a2a2a'],['Lacivert','#1f3a6b'],['Gümüş','#a9adb1'],['Yeşil','#3a6a3a']];
function curbSpot(x,z,moto){let best=null,bd=1e9;for(const e of EDGES){const r=e.r;const a=Math.min(r.v?e.A.z:e.A.x,r.v?e.B.z:e.B.x),b=Math.max(r.v?e.A.z:e.A.x,r.v?e.B.z:e.B.x);const along=r.v?z:x;if(along<a+12||along>b-12)continue;const d=Math.abs((r.v?x:z)-r.c);if(d<bd){bd=d;best={e,along};}}
 if(!best||bd>60)return null;const r=best.e.r;const side=Math.sign((r.v?x:z)-r.c)||1;const off=moto?r.w/2+1.3:r.main?r.w/2-1.1:r.w/2+.15;let along=best.along;
 for(let k=0;k<8;k++){const px=r.v?r.c+side*off:along,pz=r.v?along:r.c+side*off;let free=!PARKED.some(c=>Math.hypot(c.x-px,c.z-pz)<5.5)&&!STOPS.some(s=>Math.hypot(s.x-px,s.z-pz)<9);if(free)return {x:px,z:pz,h:r.v?0:Math.PI/2,half:!r.main&&!moto,side,v:r.v,road:r};along+=(k%2?-1:1)*6*(k+1);}return null;}
function placeHalf(c,sp){if(sp&&sp.half){c.m.position.y=.09;c.m.rotation.set(0,c.h,(sp.v?-1:1)*sp.side*.05,'YXZ');}}
function addOwned(v){const c=makeParked(v.x,v.z,v.h||0,{type:v.type,name:v.name,col:v.col,fuel:v.fuel!=null?v.fuel:1});c.owned=true;c.keep=true;c.dmg=v.dmg||0;c.col=v.col;c.price=v.price||(CATALOG.find(o=>o.name===v.name)||{price:3000}).price;OWN.push(c);return c;}
function buyVeh(item,col){const g=shop('galeri');addMoney(-item.price);const sp=curbSpot(g.x+g.nx*5,g.z+g.nz*5,item.type==='moto')||{x:g.x+g.nx*6,z:g.z+g.nz*6,h:0};const c=addOwned({type:item.type,name:item.name,col,fuel:1,x:sp.x,z:sp.z,h:sp.h,price:item.price});placeHalf(c,sp);setWP({x:sp.x,z:sp.z});save();
 sendMsg('cengo',pk(["Kanka hayırlı olsun! İlk tur benimle, söz mü?","Araba mı aldın? Vay vay vay, Hayri Usta görse gururlanırdı.","Hayırlı olsun! Bak yavaş sür, radarlar her yerde."]));}
function galeriMenu(){return [{t:'Hangisini istersin? Hepsi elden geçti, garantili. (Fiyatlar: peşin)',ch:CATALOG.map(it=>({t:`${it.name} · ₺ ${it.price.toLocaleString('tr-TR')}`,if:()=>money>=it.price,go:()=>{if(it.type==='taxi'){buyVeh(it,'#f2c200');return['Taksi senin! Tepe lambası, taksimetre dahil. Kapının önünde, rotan haritada.'];}
  return [{t:'Rengi ne olsun?',ch:COLORS.slice(0,6).map(([n,h])=>({t:n,go:()=>{buyVeh(it,h);return[pk(['Hayırlı olsun! Kapının önünde, anahtar üstünde. Rotası haritada.','Güle güle kullan kardeşim. Kapının önünde bekliyor.','Hayırlı uğurlu olsun! Bir de çay iç git.'])];}}))}];}})).concat([{t:'Vazgeç',go:()=>['Ne zaman istersen, buradayız.']}])}];}
function sellMenu(){const L=OWN.filter(c=>c!==P.car).slice(0,7);return [{t:'Hangisini satıyorsun? Yarı fiyatına alırım, hasarı varsa düşerim.',ch:L.map(c=>{const pr=Math.round(c.price*.5*(1-.6*c.dmg)/50)*50;return {t:`${c.name} · ₺ ${pr.toLocaleString('tr-TR')}`,go:()=>{addMoney(pr);scene.remove(c.m);PARKED.splice(PARKED.indexOf(c),1);OWN.splice(OWN.indexOf(c),1);save();return['Anlaştık. Paran burada. Hayırlı olsun bana!'];}};}).concat([{t:'Vazgeç',go:()=>[]}])}];}
let lockHintT=0;function lockedHint(){if(P.car||P.inside)return;const c=PARKED.find(c=>c.ambient&&Math.hypot(c.x-P.x,c.z-P.z)<3.8);if(c&&performance.now()-lockHintT>2500){lockHintT=performance.now();toast('Bu araç senin değil','Kent Oto Galeri\'den (Sanayi) araç satın alabilirsin');}}
function spawnParkedNear(){if(PARKED.filter(c=>c.ambient).length>=12)return;const e=randomEdgeNear(P.x,P.z,25,200);if(!e||e.len<36||e===MK.e||e===WED.e)return;const s=rrB(14,e.len-14);const side=rnd()<.5?1:-1;const r=rnd();const type=r<.6?'sedan':r<.68?'taxi':r<.78?'panelvan':r<.85?'kamyonet':'moto';const moto=type==='moto';
 const off=moto?e.r.w/2+1.3:e.r.main?e.r.w/2-1.1:e.r.w/2+.15;const p=edgePos(e,s,1,side*off);if(solidAt(p.x,p.z,1.1))return;if(PARKED.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<6))return;if(STOPS.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<14))return;
 const h=Math.atan2(p.fx,p.fz)+(rnd()<.5?Math.PI:0)+(moto?Math.PI/2*(side>0?1:-1)*.85:0);const c=makeParked(p.x,p.z,h,{type,name:pk(PNAMES[type])});c.ambient=true;if(!moto&&!e.r.main){c.m.position.y=.09;c.m.rotation.set(0,h,-side*.05*(e.r.v?1:-1),'YXZ');}if(moto)c.m.position.y=.16;}
function spawnStoryCar(shopId,name){const s=shop(shopId);const sp=curbSpot(s.x+s.nx*5,s.z+s.nz*5)||{x:s.x+s.nx*6,z:s.z+s.nz*6,h:0};const c=makeParked(sp.x,sp.z,sp.h,{type:'sedan',name,col:'#7d8d6a',fuel:.8});c.story='cengo';c.keep=true;placeHalf(c,sp);return c;}
function drawOwnedBig(ctx,T_){for(const c of OWN){if(c===P.car)continue;const [x,y]=T_(c.x,c.z);ctx.fillStyle='#4caf50';ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect?ctx.roundRect(x-8,y-6,16,12,3):ctx.rect(x-8,y-6,16,12);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('A',x,y+1);}}
function drawOwnedMini(ctx,W,z){for(const c of OWN){if(c===P.car)continue;const dx=(c.x-P.x)*MS*z,dz=(c.z-P.z)*MS*z;const a=-camYaw+Math.PI,cc=Math.cos(a),s=Math.sin(a);let rx=cc*dx-s*dz,rz=s*dx+cc*dz;const l=Math.hypot(rx,rz);if(l>W/2-12){rx*=(W/2-12)/l;rz*=(W/2-12)/l;}ctx.fillStyle='#4caf50';ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.fillRect(W/2+rx-8,W/2+rz-6,16,12);ctx.strokeRect(W/2+rx-8,W/2+rz-6,16,12);}}
APPS.splice(6,0,['cars','Araçlarım','#4a8a3a','⛍']);
const _rpD=renderPhone;renderPhone=function(){if(PH.view!=='cars'){_rpD();return;}const B=$('pBody');B.innerHTML='';$('pTime').textContent=fmtT(clockMin);B.append(phHead('Araçlarım'));
 if(!OWN.length){const d=phEl('div','pcard hi');d.append(phEl('small','','HENÜZ ARACIN YOK'),phEl('div','','Sanayi\'deki Kent Oto Galeri\'den scooter, motosiklet, araba, kamyonet ya da taksi alabilirsin. En ucuzu ₺ 1.200.'));const b=phEl('button','pbtn','Galeriyi işaretle');b.onclick=()=>{const g=shop('galeri');setWP({x:g.x,z:g.z});phone(false);toast('Galeri işaretlendi','Mor rotayı takip et');};d.append(b);B.append(d);return;}
 for(const c of OWN){const d=phEl('div','pcard');const dist=Math.round(Math.hypot(c.x-P.x,c.z-P.z));d.append(phEl('b','',c.name),phEl('div','',(c===P.car?'Şu an içindesin':dist+' m uzakta')+' · Yakıt %'+Math.round(c.fuel*100)+' · Hasar %'+Math.round(c.dmg*100)));const row=phEl('div','prow');
  if(c!==P.car){const b1=phEl('button','pbtn','İşaretle');b1.onclick=()=>{setWP({x:c.x,z:c.z});phone(false);toast('İşaret kondu',c.name);};const b2=phEl('button','pbtn alt','Yanıma getir · ₺ 80');b2.disabled=!!(P.inside||P.car||money<80||dist<25);b2.onclick=()=>{const sp=curbSpot(P.x,P.z,c.type==='moto');if(!sp){toast('Yakında uygun park yeri yok','');return;}addMoney(-80);c.x=sp.x;c.z=sp.z;c.h=sp.h;c.m.position.set(sp.x,0,sp.z);c.m.rotation.set(0,sp.h,0);placeHalf(c,sp);save();phone(false);toast('Vale aracını getirdi',c.name);};row.append(b1,b2);}d.append(row);B.append(d);}};
MSGS['1.6']=()=>[['cengo',"Kanka her yere yürüyor musun hâlâ? Sanayi'deki Kent Oto Galeri'de scooter 1.200 lira. Biraz biriktir, al bi tane. Otobüs, metro da var tabii."]];

// ================= AŞAMA D: canlı şehir — rutinler, dükkân saatleri, hayvanlar, etkinlikler =================
const DOWS=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'],DOW3=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
const dayI=()=>Math.floor(clockMin/1440),dowI=d=>(((d==null?dayI():d)%7)+7)%7,hourF=()=>(clockMin%1440)/60;
const hh2=h=>String(Math.floor(h)%24).padStart(2,'0')+':'+String(Math.round((h%1)*60)).padStart(2,'0');
// ---------- dükkân saatleri ----------
const HRS={bakkal:[7,23],market:[8,22],berber:[9,20,[6]],kahve:[7,24],kafe:[9,24],restoran:[11,23],tamir:[8,19,[6]],benzin:[0,24],firin:[6,21],eczane:[9,19,[6]],galeri:[9,19,[6]],parca:[8,19,[6]],dukkan:[9,20,[6]],saglik:[8,17,[5,6]],ofis:[9,18,[5,6]],depo:[0,24]};
const nobetci=()=>dayI()%2?'sifa':'dereecz';
function isOpen(s){if(!s||s==='home'||!s.type)return true;if(s.type==='eczane'&&s.id===nobetci())return true;const H=HRS[s.type]||[9,20];const h=hourF();if(H[2]&&H[2].includes(dowI()))return false;return h>=H[0]&&h<H[1];}
function hoursText(s){if(!s||s==='home')return '';if(s.type==='eczane'&&s.id===nobetci())return 'Nöbetçi · 24 saat';const H=HRS[s.type]||[9,20];if(H[1]-H[0]>=24)return '24 saat açık';if(isOpen(s))return 'Açık · kapanış '+hh2(H[1]);if(H[2]&&H[2].includes(dowI()))return 'Bugün kapalı';return 'Kapalı · açılış '+hh2(H[0]);}
function shopGate(Sh){if(Sh==='home'||isOpen(Sh))return true;const st=curStep();if(st&&st.enter===Sh.id)return true;
 if(JOB&&JOB.to===Sh){const pay=Math.round(JOB.pay*.85);addMoney(pay);toast('Teslimat kapıya bırakıldı','Dükkân kapalıydı · ₺ '+pay);JOB=null;sideText();return false;}
 toast(Sh.name+' kapalı',hoursText(Sh));return false;}
let SHUT=null;
function buildShutters(){SHUT=[];const tx=tex(cvs(64,128,(c,w,h)=>{for(let y=0;y<h;y+=8){const g=c.createLinearGradient(0,y,0,y+8);g.addColorStop(0,'#b9bcbf');g.addColorStop(.5,'#8d9196');g.addColorStop(1,'#6e7276');c.fillStyle=g;c.fillRect(0,y,w,8);}}));
 const mat=new THREE.MeshStandardMaterial({map:tx,roughness:.55,metalness:.55});
 for(const s of SHOPS){if(!s.lot||s.lot.ware||s.type==='benzin'||s.type==='depo')continue;const f=frontOf(s.lot);const w=Math.min(f.w-1,9);let m;
  if(f.nz){const z=f.nz<0?s.lot.z0:s.lot.z1;m=new THREE.Mesh(new THREE.BoxGeometry(w+.1,2.7,.05),mat);m.position.set(f.x,1.5,z+f.nz*.14);}else{const x=f.nx<0?s.lot.x0:s.lot.x1;m=new THREE.Mesh(new THREE.BoxGeometry(.05,2.7,w+.1),mat);m.position.set(x+f.nx*.14,1.5,f.z);}
  m.material.map.repeat.set(w/3,1);m.visible=false;scene.add(m);SHUT.push({s,m});}}
function shopLights(){if(!SHUT)return;for(let i=0;i<SIGNS.length;i++){const S_=SIGNS[i];if(S_&&S_.type&&!isOpen(S_))SIGNMATS[i].emissiveIntensity=.02;}}
// ---------- yaya rutinleri ----------
const DISTF=(d,h)=>{const night=h<6||h>=22;return {carsi:1.3,plaza:1.35,kuyulu:1,ihlamur:1,dere:1,sanayi:night?.12:h>=8&&h<19?.9:.35,site:night?.4:.85,bahce:.6,park:night?.15:1.1}[d]||1;};
function pedTarget(){const h=hourF();const base=h<5?4:h<7?10:h<9.5?30:h<12?24:h<14?30:h<17?26:h<21?36:h<23?18:9;return base*DISTF(dOf(P.x,P.z),h)*(isBayram()?1.25:1)*(WX.popK||1);}
function pedEdge(){const h=hourF();for(let k=0;k<6;k++){const e=randomEdgeNear(P.x,P.z,20,170);if(!e)continue;const f=DISTF(dOf((e.A.x+e.B.x)/2,(e.A.z+e.B.z)/2),h);if(rnd()<f/1.35)return e;}return null;}
const LN={kid:[["Abi top oynayalım mı? Sen kalede dur!"],["Okul bitti, yaşasın!"],["Abi kedimi gördün mü? Sarı, kuyruğu kalın."]],worker:[["Usta beni bekliyor, kaçtım."],["Sanayide iş çok, para az."],["Akşama kadar yağa bulandık, eve gidince yıkanacağım."]],shop:[["Pazardan geliyorum, domates yine pahalı."],["Market indirim yapmış, koştum."],["Kızıma ayakkabı alacağım, Çarşı'da bir yer varmış."]],office:[["Toplantıya geç kalıyorum!"],["Yenikent'te kira iki katına çıktı, inanılır gibi değil."]],young:[["Akşam halı saha var, gelirsin di mi?"],["Kanka bu şehirde her şey pahalı."],["Konsere gidiyoruz, meydanda."]],
 bayram:[["Bayramın mübarek olsun evladım!"],["İyi bayramlar! Şekerimiz bitti, eve dönüyoruz."],["Bayram bayram olsun, küslük olmasın."]],kidB:[["İyi bayramlar abi! Şeker var mı?"],["Bayramınız kutlu olsun! Harçlık topluyoruz."]]};
function spawnPedD(){if(PEDS.length>=pedTarget()*Q.pop)return;const e=pedEdge();if(!e)return;const h=hourF(),d=dOf((e.A.x+e.B.x)/2,(e.A.z+e.B.z)/2),wk=dowI()<5,bay=isBayram();const r=rnd();let kind='norm';
 if(((h>=7&&h<8.7)||(h>=14.7&&h<16.6))&&wk&&r<.35)kind='kid';else if(bay&&r<.3)kind='kidB';else if(d==='sanayi'&&h>=7&&h<19&&r<.6)kind='worker';else if((d==='carsi'||d==='plaza')&&h>=9&&h<20&&r<.4)kind='shop';else if(d==='site'&&h>=8&&h<19&&r<.45)kind='office';else if(h>=18&&r<.3)kind='young';
 const o=rnd();let look={},name=pk(['Komşu','Abi','Abla','Delikanlı']),lines=pk(LINES);
 if(kind==='kid'||kind==='kidB'){look={scale:.72,shirt:kind==='kid'?'#2b3a6a':pk(['#c0392b','#2c6fbb','#e0a02a','#7a3fa0']),pants:'#2a2a3a'};name='Çocuk';lines=pk(kind==='kid'?LN.kid:LN.kidB);}
 else if(kind==='worker'){look={shirt:'#2f4f7a',pants:'#2f4f7a',cap:pk(['#2f4f7a','#555',null])||undefined};name='İşçi';lines=pk(LN.worker);}
 else if(kind==='office'){look={shirt:'#f2f2f0',jacket:pk(['#2a2a2a','#2b3a52','#4a4a4a']),pants:'#2a2a2a'};name=pk(['Plazacı','Memur','Abla']);lines=pk(LN.office);}
 else if(kind==='young'){look={shirt:pk(['#c0392b','#1f1f1f','#3d7a5a','#7a3fa0','#e0a02a'])};name=pk(['Delikanlı','Genç','Kız']);lines=pk(LN.young);}
 else if(o<.25){look={scarf:pk(['#8a3a4a','#4a5a8a','#6a6a3a','#2f2f2f','#7a5a3a'])};name='Teyze';}else if(o<.36){look={hairc:'#cccccc',cap:'#333',mustache:true,jacket:pk(['#4a3f33','#3a3a3a'])};name='Amca';}
 if(kind==='shop'){name=pk(['Abla','Teyze','Abi']);lines=pk(LN.shop);}if(bay&&kind!=='kidB'&&rnd()<.5)lines=pk(LN.bayram);
 const m=person(look);const u=m.userData;
 if(kind==='kid'||kind==='kidB'){const bp=new THREE.Mesh(new THREE.BoxGeometry(.42,.48,.18),new THREE.MeshStandardMaterial({color:C(pk(['#c0392b','#2c6fbb','#e0a02a','#2f8a4c'])),roughness:.8}));bp.position.set(0,1.3,-.27);m.add(bp);}
 if(kind==='shop'||(kind==='norm'&&rnd()<.15)){const bag=new THREE.Mesh(new THREE.BoxGeometry(.28,.32,.14),new THREE.MeshStandardMaterial({color:C(pk(['#f4f1ea','#e8d8b0','#c0392b','#2c6fbb'])),roughness:.9}));bag.position.set(0,-.8,0);u.armR.add(bag);}
 PEDS.push({m,e,s:rnd()*e.len,dir:rnd()<.5?1:-1,side:rnd()<.5?1:-1,v:rr(1.1,1.6)*(kind==='kid'?1.2:1),t:rnd()*9,lines,name,pause:0,kind});}
// bankta oturanlar ve sohbet grupları
function seatPerson(m){const u=m.userData;u.legL.rotation.x=u.legR.rotation.x=-1.5;if(u.kneeL)u.kneeL.rotation.x=u.kneeR.rotation.x=1.5;u.armL.rotation.x=u.armR.rotation.x=-.4;}
function extrasTick(){const h=hourF();if(h<8||h>21.5||WX.rain>.4)return;let sit=PEDS.filter(a=>a.sit).length;if(sit<5){const cand=BENCHES.filter(b=>{const d=Math.hypot(b[0]-P.x,b[1]-P.z);return d>18&&d<90&&!PEDS.some(a=>a.sit&&Math.hypot(a.m.position.x-b[0],a.m.position.z-b[1])<1.5);});if(cand.length){const b=pk(cand);const old=rnd()<.5;const m=person(old?{hairc:'#cccccc',cap:'#333',mustache:true}:{scarf:pk(['#8a3a4a','#4a5a8a','#6a6a3a'])});seatPerson(m);m.position.set(b[0]-Math.sin(b[2])*.15,.05,b[1]-Math.cos(b[2])*.15);m.rotation.y=b[2]+Math.PI;PEDS.push({m,e:EDGES[0],s:0,dir:1,side:1,v:0,t:0,lines:pk([["Otur evladım, şu güzel havaya bak."],["Gençliğimde bu park tarlaydı, inanır mısın?"],["Torunumu bekliyorum, okuldan çıkacak."]]),name:old?'Amca':'Teyze',pause:1e9,stay:true,sit:true});}}
 const grp=PEDS.filter(a=>a.grp).length;if(grp<6&&h>=16&&['kuyulu','ihlamur','dere','carsi'].includes(dOf(P.x,P.z))&&rnd()<.4){const e=randomEdgeNear(P.x,P.z,30,100,e=>!e.r.main);if(e){const s=rrB(10,e.len-10),side=rnd()<.5?1:-1;const c=edgePos(e,s,1,side*(e.r.w/2+SW*.5));const n=2+Math.floor(rnd()*2);const gid=rnd();for(let i=0;i<n;i++){const a=i/n*Math.PI*2;const m=person(rnd()<.4?{scarf:pk(['#8a3a4a','#4a5a8a'])}:{});m.position.set(c.x+Math.sin(a)*.75,.16,c.z+Math.cos(a)*.75);m.rotation.y=a+Math.PI;PEDS.push({m,e,s,dir:1,side,v:0,t:rnd()*6,lines:pk([["Biz de konuşuyorduk, Ferhat İnşaat yine ölçü almaya gelmiş."],["Akşam yemeğine gelin bize, dolma yaptım."],["Bu mahallede herkes birbirini tanır evladım."]]),name:pk(['Komşu','Teyze','Abi']),pause:1e9,stay:true,grp:gid});}}}}
// ---------- hayvanlar ----------
const ANIM=[];
function catMesh(){const g=new THREE.Group();const pal=pk([['#d9822b','#f0c08a'],['#2a2a2a','#2a2a2a'],['#e8e4dc','#e8e4dc'],['#8a8a8a','#5a5a5a'],['#d9822b','#f4f1ea'],['#6b5240','#3a2a20']]);const m1=new THREE.MeshStandardMaterial({color:C(pal[0]),roughness:.9}),m2=new THREE.MeshStandardMaterial({color:C(pal[1]),roughness:.9});
 const body=boxM(g,.2,.18,.46,m1,0,.25,0);const head=boxM(g,.17,.16,.16,m2,0,.36,.29);for(const s of [-1,1]){const ear=new THREE.Mesh(new THREE.ConeGeometry(.035,.07,4),m1);ear.position.set(s*.055,.47,.29);g.add(ear);}
 const legs=[];for(const [x,z] of [[-.07,.16],[.07,.16],[-.07,-.16],[.07,-.16]]){const l=boxM(g,.05,.17,.05,m1,x,.085,z);legs.push(l);}const tail=boxM(g,.04,.04,.3,m1,0,.36,-.33);tail.rotation.x=-.8;scene.add(g);g.userData={legs,tail,head,body};return g;}
function dogMesh(){const g=new THREE.Group();const c=pk(['#c9a46a','#2a2420','#e8e0d0','#8a6a4a','#5a4a3a']);const m1=new THREE.MeshStandardMaterial({color:C(c),roughness:.95});const dk=new THREE.MeshStandardMaterial({color:C('#2a2420'),roughness:.9});
 const body=boxM(g,.32,.3,.78,m1,0,.5,0);const head=boxM(g,.24,.24,.28,m1,0,.68,.48);boxM(g,.14,.11,.16,m1,0,.62,.66);boxM(g,.06,.05,.04,dk,0,.66,.75);for(const s of [-1,1]){boxM(g,.06,.12,.04,m1,s*.1,.84,.42);}
 const tag=boxM(g,.05,.03,.08,new THREE.MeshStandardMaterial({color:C('#e0a02a')}),.13,.84,.44);const legs=[];for(const [x,z] of [[-.11,.28],[.11,.28],[-.11,-.28],[.11,-.28]])legs.push(boxM(g,.08,.36,.08,m1,x,.18,z));const tail=boxM(g,.05,.05,.32,m1,0,.62,-.5);tail.rotation.x=-.6;scene.add(g);g.userData={legs,tail,head,body};return g;}
function edgeAround(x,z,r0,r1){const a=rnd()*Math.PI*2,r=rrB(r0,r1);const px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;let best=null,bd=1e9;for(const e of EDGES){const r_=e.r;let d;if(r_.v){const z0=Math.min(e.A.z,e.B.z),z1=Math.max(e.A.z,e.B.z);d=Math.abs(px-r_.c)+Math.max(0,z0-pz,pz-z1);}else{const x0=Math.min(e.A.x,e.B.x),x1=Math.max(e.A.x,e.B.x);d=Math.abs(pz-r_.c)+Math.max(0,x0-px,px-x1);}if(d<bd){bd=d;best=e;}}return bd<40?best:null;}
function animTarget(){const h=hourF();const night=h<6||h>=21;return {cat:Math.round((night?7:5)*(Q.pop>.7?1:.6)),dog:WX.rain>.5?1:3};}
function spawnAnimals(){const T_=animTarget();for(const kind of ['cat','dog']){const n=ANIM.filter(a=>a.kind===kind).length;if(n>=T_[kind])continue;const e=edgeAround(P.x,P.z,28,100);if(!e||e.len<10||e===MK.e&&MK.open)continue;const d=dOf((e.A.x+e.B.x)/2,(e.A.z+e.B.z)/2);if(kind==='dog'&&!['dere','sanayi','park','bahce','kuyulu'].includes(d)&&rnd()<.6)continue;
  const side=rnd()<.5?1:-1;const off=e.r.w/2+SW*(kind==='cat'?.82:.7);const m=kind==='cat'?catMesh():dogMesh();const s0=rrB(3,e.len-3);const q0=edgePos(e,s0,1,side*off);m.position.set(q0.x,.16,q0.z);ANIM.push({kind,m,e,s:s0,dir:1,side,off,st:'sit',t:rrB(1,6),ph:rnd()*6,free:false,follow:0,v:kind==='cat'?.55:.75,name:kind==='cat'?pk(['Sarman','Tekir','Pamuk','Duman','Karabaş','Minnoş']):pk(['Karabaş','Çomar','Paşa','Boncuk'])});}}
function animTick(dt){for(let i=ANIM.length-1;i>=0;i--){const a=ANIM[i],m=a.m,u=m.userData;if(Math.hypot(m.position.x-P.x,m.position.z-P.z)>140&&!a.follow&&!a.keep){scene.remove(m);ANIM.splice(i,1);continue;}
  a.t-=dt;a.ph+=dt;const pd=Math.hypot(m.position.x-P.x,m.position.z-P.z);const run=(keys['shift']||runT)&&!P.car;
  if(a.follow>0){a.follow-=dt;const dx=P.x-m.position.x,dz=P.z-m.position.z,d=Math.hypot(dx,dz);if(d>1.7){const sp=Math.min(d>8?4:2.2,d);let nx=m.position.x+dx/d*sp*dt,nz=m.position.z+dz/d*sp*dt;[nx,nz]=pushOut(nx,nz,.25);m.position.x=nx;m.position.z=nz;m.rotation.y=Math.atan2(dx,dz);a.moving=true;}else a.moving=false;if(a.follow<=0){a.free=true;a.st='sit';a.t=8;}if(d>60){a.follow=0;a.free=true;}}
  else if(!a.free){if(a.kind==='cat'&&pd<2.8&&(run||P.car&&Math.abs(P.car.v)>2)&&a.st!=='flee'){a.st='flee';a.t=2.5;const pp=edgePos(a.e,a.s,1,0);const dot=(P.x-pp.x)*pp.fx+(P.z-pp.z)*pp.fz;a.dir=dot>0?-1:1;}
   if(a.t<=0){a.st=a.st==='walk'||a.st==='flee'?pk(a.kind==='cat'?['sit','groom','sit']:['lie','sit']):'walk';a.t=a.st==='walk'?rrB(3,9):rrB(3,10);if(a.st==='walk'&&rnd()<.5)a.dir*=-1;}
   if(a.st==='walk'||a.st==='flee'){const sp=a.st==='flee'?3.2:a.v;a.s+=a.dir*sp*dt;if(a.s<2||a.s>a.e.len-2){a.dir*=-1;a.s=Math.max(2,Math.min(a.e.len-2,a.s));}a.moving=true;}else a.moving=false;
   const q=edgePos(a.e,a.s,1,a.side*a.off);m.position.set(q.x,.16,q.z);if(a.moving)m.rotation.y=Math.atan2(q.fx*a.dir,q.fz*a.dir);}
  else a.moving=false;
  // animasyon
  const k=a.moving?Math.sin(a.ph*(a.st==='flee'||a.follow>0?16:9))*.6:0;u.legs.forEach((l,j)=>l.rotation.x=(j%2?k:-k)*(j<2?1:-1));
  if(a.kind==='cat'){u.tail.rotation.x=-.8+Math.sin(a.ph*2)*.25;const sit=a.st==='sit'&&!a.moving;u.body.rotation.x=sit?-.45:0;u.body.position.y=sit?.27:.25;u.head.position.y=sit?.45:.36;u.head.rotation.x=a.st==='groom'?Math.sin(a.ph*6)*.3+.3:0;}
  else{const lie=a.st==='lie'&&!a.moving;m.position.y=lie?.0:.16;u.body.position.y=lie?.22:.5;u.head.position.y=lie?.36:.68;u.legs.forEach(l=>l.visible=!lie);u.tail.rotation.y=Math.sin(a.ph*(a.follow>0?14:3))*.5;}}}
function nearAnimal(){let b=null,bd=2.2;for(const a of ANIM){const d=Math.hypot(a.m.position.x-P.x,a.m.position.z-P.z);if(d<bd){bd=d;b=a;}}return b;}
function animalPrompt(){const a=nearAnimal();if(!a)return '';if(a.kind==='cat')return BAG['Kedi maması']?'<kbd>E</kbd>'+a.name+'\'a mama ver':'<kbd>E</kbd>Kediyi sev ('+a.name+')';return '<kbd>E</kbd>Köpeği sev ('+a.name+')';}
function meow(){if(!AC)return;const t=AC.currentTime;const o=AC.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(620,t);o.frequency.linearRampToValueAtTime(980,t+.15);o.frequency.exponentialRampToValueAtTime(520,t+.5);const fl=AC.createBiquadFilter();fl.type='bandpass';fl.frequency.value=1400;fl.Q.value=3;const g=envG(t,.05,.06,.45);o.connect(fl).connect(g).connect(SFXB);o.start(t);o.stop(t+.6);}
function purr(){if(!AC)return;const t=AC.currentTime;const s=AC.createBufferSource();s.buffer=BNB;const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=140;const g=AC.createGain();g.gain.setValueAtTime(0,t);const lfo=AC.createOscillator();lfo.frequency.value=24;const lg=AC.createGain();lg.gain.value=.12;lfo.connect(lg).connect(g.gain);g.gain.linearRampToValueAtTime(.14,t+.2);g.gain.linearRampToValueAtTime(0,t+1.8);s.connect(fl).connect(g).connect(SFXB);s.start(t,0,2);lfo.start(t);lfo.stop(t+2);}
function animalInteract(){const a=nearAnimal();if(!a)return false;if(a.special){if(!(a.follow>0)){a.follow=1e9;a.free=false;meow();toast('Sarman peşinden geliyor',"Ali'ye götür");}return true;}PH.stats.pets=(PH.stats.pets||0)+1;
 if(a.kind==='cat'){if(BAG['Kedi maması']){addItem('Kedi maması',-1);a.follow=70;meow();toast(a.name+' mamayı bayıldı!','Bir süre peşinden gelecek');PH.stats.fed=(PH.stats.fed||0)+1;if(PH.stats.fed===3){F.itibar++;toast('Mahallenin kedi dostu','İtibarın arttı');}}else{a.st='sit';a.t=5;purr();toast('Mırrr…',a.name+' başını eline sürttü');}}
 else{a.follow=40;a.st='sit';SFX.dog&&rnd()<.4&&SFX.dog();toast(a.name+' kuyruk sallıyor','Kulağındaki küpe: belediye aşılı');}return true;}
// ---------- güvercinler ----------
const FLOCKS=[];
function flockSpots(){const L=[];if(PL.plaza)L.push([PL.plaza.x+14,PL.plaza.z+10]);if(PL.park)L.push([PL.park.x+44,PL.park.z+4]);const sk=shop('cinaralti');if(sk)L.push([sk.x+sk.nx*4,sk.z+sk.nz*4]);return L;}
function flockTick(dt){if(!FLOCKS.spots)FLOCKS.spots=flockSpots();for(const sp of FLOCKS.spots){let F_=FLOCKS.find(f=>f.sp===sp);const d=Math.hypot(sp[0]-P.x,sp[1]-P.z);
  if(!F_&&d<140&&WX.rain<.5){const birds=[];const bm=new THREE.MeshStandardMaterial({color:C('#8a8f96'),roughness:.8}),hm=new THREE.MeshStandardMaterial({color:C('#5a6068'),roughness:.8});for(let i=0;i<12;i++){const g=new THREE.Group();const b=new THREE.Mesh(PL.pgB||(PL.pgB=new THREE.SphereGeometry(.1,8,6)),bm);b.scale.set(1,.9,1.6);b.position.y=.1;g.add(b);const h=new THREE.Mesh(PL.pgH||(PL.pgH=new THREE.SphereGeometry(.055,8,6)),hm);h.position.set(0,.2,.12);g.add(h);const wl=new THREE.Mesh(PL.pgW||(PL.pgW=new THREE.BoxGeometry(.22,.015,.12)),bm);wl.position.set(-.12,.13,0);const wr=wl.clone();wr.position.x=.12;g.add(wl,wr);
    const x=sp[0]+rrB(-3,3),z=sp[1]+rrB(-3,3);g.position.set(x,.2,z);g.rotation.y=rnd()*6;scene.add(g);birds.push({g,h,wl,wr,hx:x,hz:z,vy:0,vx:0,vz:0,t:rnd()*2,fly:0});}F_={sp,birds,cool:0};FLOCKS.push(F_);}
  if(!F_)continue;if(d>190){F_.birds.forEach(b=>scene.remove(b.g));FLOCKS.splice(FLOCKS.indexOf(F_),1);continue;}
  F_.cool-=dt;const run=(keys['shift']||runT)&&!P.car;const scare=(d<(run?9:5))||(P.car&&d<12&&Math.abs(P.car.v)>3);
  if(scare&&F_.cool<=0){F_.cool=14;for(const b of F_.birds){const a=Math.atan2(b.g.position.x-P.x,b.g.position.z-P.z)+rrB(-.6,.6);b.vx=Math.sin(a)*rrB(3,5);b.vz=Math.cos(a)*rrB(3,5);b.vy=rrB(3,5);b.fly=rrB(4,7);}if(AC){const t=AC.currentTime;for(let i=0;i<10;i++)nhit(t+i*.03+rnd()*.1,.05,.08,'bandpass',900,1.5,SFXB);}}
  for(const b of F_.birds){const g=b.g;if(b.fly>0){b.fly-=dt;b.vy-=dt*.6;g.position.x+=b.vx*dt;g.position.z+=b.vz*dt;g.position.y=Math.max(.2,g.position.y+b.vy*dt);const fl=Math.sin(performance.now()/40+b.hx)*.9;b.wl.rotation.z=fl;b.wr.rotation.z=-fl;g.rotation.y=Math.atan2(b.vx,b.vz);if(b.fly<=0){b.ret=true;}}
   else if(b.ret){const dx=b.hx-g.position.x,dz=b.hz-g.position.z,dd=Math.hypot(dx,dz);if(dd>.3||g.position.y>.25){g.position.x+=dx*dt*.8;g.position.z+=dz*dt*.8;g.position.y+=(.2-g.position.y)*dt*1.2;const fl=Math.sin(performance.now()/50+b.hx)*.8;b.wl.rotation.z=fl;b.wr.rotation.z=-fl;}else{b.ret=false;b.wl.rotation.z=b.wr.rotation.z=0;}}
   else{b.t-=dt;b.h.position.z=.12+Math.max(0,Math.sin(performance.now()/120+b.hx*3))*.05;b.h.position.y=.2-Math.max(0,Math.sin(performance.now()/120+b.hx*3))*.08;if(b.t<=0){b.t=rrB(.6,2.4);const nx=b.g.position.x+rrB(-.4,.4),nz=b.g.position.z+rrB(-.4,.4);if(Math.hypot(nx-sp[0],nz-sp[1])<4.5){g.rotation.y=Math.atan2(nx-g.position.x,nz-g.position.z);g.position.x=nx;g.position.z=nz;}}}}}}
// ---------- etkinlik takvimi ----------
const isBayram=(d)=>((d==null?dayI():d)%10)===2;
const EVDEF=[{id:'pazar',n:'Semt Pazarı',days:[2,5],h:[8,17],where:()=>MK.e&&{x:(MK.e.A.x+MK.e.B.x)/2,z:MK.e.r.c},place:()=>'Kuyulu · '+(MK.e?MK.e.r.name:'')},
 {id:'dugun',n:'Düğün (davul zurna)',days:[5,6],h:[19,23.5],where:()=>WED.e&&{x:WED.cx,z:WED.cz},place:()=>'Ihlamurlu · '+(WED.e?WED.e.r.name:'')},
 {id:'mac',n:'Halı saha maçı',days:[0,1,2,3,4,5,6],h:[18,23],wk:[10,23],where:()=>HS.cx!=null&&{x:HS.cx,z:HS.cz},place:()=>'Gülbahçe Parkı'},
 {id:'bayram',n:'Bayram şenliği',bay:true,h:[8,22],where:()=>PL.plaza&&{x:PL.plaza.x,z:PL.plaza.z},place:()=>'Çarşı Meydanı'}];
function evActive(ev,d,h){d=d==null?dayI():d;h=h==null?hourF():h;if(ev.bay)return isBayram(d)&&h>=ev.h[0]&&h<ev.h[1];if(!ev.days.includes(dowI(d)))return false;const H=(ev.wk&&dowI(d)>=5)?ev.wk:ev.h;return h>=H[0]&&h<H[1];}
function evToday(ev,d){d=d==null?dayI():d;return ev.bay?isBayram(d):ev.days.includes(dowI(d));}
function evHours(ev,d){const H=(ev.wk&&dowI(d==null?dayI():d)>=5)?ev.wk:ev.h;return hh2(H[0])+'–'+hh2(H[1]);}
CONTACTS.muhtar={n:'Kuyulu Muhtarlığı',r:'Mahalle duyuruları',c:'#6a4a2a'};NAME2ID['Kuyulu Muhtarlığı']='muhtar';
function announce(){const d=dayI();if(hourF()<7.5||PH.sent['ev'+d])return;PH.sent['ev'+d]=true;const L=EVDEF.filter(e=>evToday(e,d)&&e.id!=='mac');let t='Günaydın komşular! Bugün '+DOWS[dowI(d)]+'.';if(L.length)t+=' '+L.map(e=>e.n+': '+e.place()+' ('+evHours(e,d)+')').join(' · ')+'.';else t+=' Akşam Gülbahçe halı sahasında maç var, gelin tezahürat edin.';const ne=nobetci()==='sifa'?'Şifa Eczanesi':'Dere Eczanesi';t+=' Nöbetçi eczane: '+ne+'.';sendMsg('muhtar',t);}
// ---------- semt pazarı ----------
const MK={e:null,g:null,stalls:[],vend:[],shop:[],cols:[],built:false,open:false};
function pickEdge(cx,cz,minLen,ex){let best=null,bd=1e9;for(const e of EDGES){if(e.r.main||e.r.v||e.len<minLen||ex&&ex.includes(e))continue;const d=Math.hypot((e.A.x+e.B.x)/2-cx,(e.A.z+e.B.z)/2-cz);if(d<bd){bd=d;best=e;}}return best;}
const PRODUCE=[['Domates','#c8352a',25],['Biber','#3a8a3a',30],['Patlıcan','#4a2a5a',28],['Limon','#e5c83a',35],['Portakal','#e67e22',30],['Elma','#b8312a',32],['Salatalık','#2f6f2f',20],['Patates','#b08a5a',18],['Soğan','#c9a46a',15],['Kiraz','#8a1a2a',80],['Beyaz peynir','#f0e8d0',140],['Zeytin','#3a3a2a',120]];
function buildMarket(){if(MK.built)return;MK.built=true;const e=MK.e;const z=e.r.c,mc=(e.A.x+e.B.x)/2,xa=Math.max(Math.min(e.A.x,e.B.x)+10,mc-33),xb=Math.min(Math.max(e.A.x,e.B.x)-10,mc+33);const g=new THREE.Group();const gb=new GB(),wood=new GB();const AW=['#c0392b','#2c6fbb','#2f8a4c','#e0a02a','#7a3fa0','#d35400'];let k=0;
 for(const sd of [-1,1])for(let x=xa;x<xb-2;x+=6.5){const zc=z+sd*2.85;const fx=x+1.2;wood.box(x,.82,zc-.55,x+2.4,.9,zc+.55,C('#8a6a4a'));for(const [lx,lz] of [[x+.1,zc-.5],[x+2.3,zc-.5],[x+.1,zc+.5],[x+2.3,zc+.5]])wood.box(lx-.04,0,lz-.04,lx+.04,.82,lz+.04,C('#6a4a32'));
  for(const [lx,lz] of [[x,zc-.65],[x+2.4,zc-.65],[x,zc+.75],[x+2.4,zc+.75]])wood.box(lx-.03,0,lz-.03,lx+.03,2.3,lz+.03,C('#9a9a9a'));gb.box(x-.1,2.3,zc-.8,x+2.5,2.38,zc+.9,C(AW[k%AW.length]));
  const items=[PRODUCE[(k*2)%PRODUCE.length],PRODUCE[(k*2+1)%PRODUCE.length]];for(let c=0;c<4;c++){const it=items[c%2];const cx=x+.35+c*.58;gb.box(cx-.25,.9,zc-.2,cx+.25,1.08,zc+.22,C('#a07a4a'));gb.box(cx-.22,1.08,zc-.17,cx+.22,1.17,zc+.19,C(it[1]));}
  const v=person({apron:pk(['#2c6fbb','#e8e0d0','#7a3b2e']),hairc:pk(['#1d1611','#555']),mustache:rnd()<.5});scene.remove(v);v.position.set(fx,0,zc+sd*1.0);v.rotation.y=sd>0?Math.PI:0;g.add(v);
  MK.stalls.push({x:fx,z:z+sd*1.4,items,v,sd});MK.cols.push(addCol0({x0:x-.1,x1:x+2.5,z0:Math.min(zc-.6,zc+sd*1.3),z1:Math.max(zc+.6,zc+sd*1.3),h:1.2,kind:'stall',off:true}));k++;}
 for(const xx of [xa-4,xb+4]){gb.box(xx-.1,0,z-3.8,xx+.1,1,z+3.8,C('#d62b20'));for(let q=-3;q<=3;q+=2)gb.box(xx-.12,.45,z+q-.4,xx+.12,.85,z+q+.4,C('#f4f4f4'));MK.cols.push(addCol0({x0:xx-.15,x1:xx+.15,z0:z-3.8,z1:z+3.8,h:1,kind:'barrier',off:true}));}
 const m1=gb.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}));const m2=wood.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9}));g.add(m1,m2);g.visible=false;scene.add(g);MK.g=g;MK.xa=xa;MK.xb=xb;}
function addCol0(o){addCol(o);return o;}
const SHOUTS=['Domatesin kilosu 25, gel abla gel!','Taze taze, bahçeden yeni geldi!','Bu fiyata yok, bitti bitiyor!','Kiraz bal gibi, tadına bak!','Ucuz ucuz, seç beğen al!','Limon sulu sulu!','Abla gel, sana özel fiyat!'];
function bubble(obj,text,y){const c=document.createElement('canvas');const x=c.getContext('2d');x.font='700 30px Barlow,system-ui';const w=Math.min(620,x.measureText(text).width+34);c.width=w;c.height=60;x.fillStyle='#fff';x.beginPath();x.roundRect?x.roundRect(2,2,w-4,48,14):x.rect(2,2,w-4,48);x.fill();x.beginPath();x.moveTo(w/2-8,50);x.lineTo(w/2+8,50);x.lineTo(w/2,59);x.fill();x.font='700 30px Barlow,system-ui';x.fillStyle='#222';x.textAlign='center';x.textBaseline='middle';x.fillText(text,w/2,27);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false}));s.scale.set(w/60*.55,.55,1);s.position.y=y||2.5;s.renderOrder=5;obj.add(s);setTimeout(()=>{obj.remove(s);t.dispose();},3200);}
let mkShoutT=2;
function marketTick(dt){if(!MK.e)return;const open=EVDEF[0]&&evActive(EVDEF[0]);const d=Math.hypot((MK.xa||MK.e.A.x)-P.x,MK.e.r.c-P.z);if(open&&!MK.built&&d<260)buildMarket();if(!MK.built)return;
 if(open!==MK.open){MK.open=open;MK.g.visible=open;MK.cols.forEach(c=>c.off=!open);if(!open){MK.shop.forEach(a=>{scene.remove(a.m);const i=PEDS.indexOf(a);if(i>=0)PEDS.splice(i,1);});MK.shop=[];}}
 if(!open)return;const near=Math.hypot((MK.xa+MK.xb)/2-P.x,MK.e.r.c-P.z)<140;
 for(let i=AI.length-1;i>=0;i--){if(AI[i].e===MK.e&&!AI[i].chase){scene.remove(AI[i].m);AI.splice(i,1);}}
 MK.shop=MK.shop.filter(a=>PEDS.includes(a));if(near&&MK.shop.length<12){const m=person(rnd()<.5?{scarf:pk(['#8a3a4a','#4a5a8a','#6a6a3a','#7a5a3a'])}:{});const bag=new THREE.Mesh(new THREE.BoxGeometry(.28,.32,.14),new THREE.MeshStandardMaterial({color:C(pk(['#f4f1ea','#e8d8b0','#c0392b'])),roughness:.9}));bag.position.set(0,-.8,0);m.userData.armR.add(bag);const a={m,e:MK.e,s:0,dir:1,side:1,v:0,t:rnd()*6,lines:pk(LN.shop),name:pk(['Teyze','Abla','Amca']),pause:0,custom:true,stay:true,tx:rrB(MK.xa,MK.xb),tz:MK.e.r.c+rrB(-1.2,1.2),wait:0};m.position.set(rrB(MK.xa,MK.xb),.02,MK.e.r.c+rrB(-1.3,1.3));MK.shop.push(a);PEDS.push(a);}
 for(const a of MK.shop){if(a.knock>0)continue;if(a.wait>0){a.wait-=dt;walkAnim(a.m,0,0);continue;}const dx=a.tx-a.m.position.x,dz=a.tz-a.m.position.z,dd=Math.hypot(dx,dz);if(dd<.3){a.wait=rrB(1.5,6);a.tx=rrB(MK.xa,MK.xb);a.tz=MK.e.r.c+rrB(-1.25,1.25);const st=MK.stalls.reduce((b,s)=>Math.abs(s.x-a.m.position.x)<Math.abs(b.x-a.m.position.x)?s:b,MK.stalls[0]);a.m.rotation.y=st.sd>0?0:Math.PI;continue;}a.m.position.x+=dx/dd*1.1*dt;a.m.position.z+=dz/dd*1.1*dt;a.m.rotation.y=Math.atan2(dx,dz);a.t+=dt*6;walkAnim(a.m,a.t,.45);}
 if(near){mkShoutT-=dt;if(mkShoutT<=0){mkShoutT=rrB(2.5,5);const s=pk(MK.stalls);const it=s.items[0];bubble(s.v,rnd()<.5?`${it[0]}in kilosu ${it[2]}, gel gel!`:pk(SHOUTS),2.5);}}}
function nearStall(){if(!MK.open)return null;let b=null,bd=2.4;for(const s of MK.stalls){const d=Math.hypot(s.x-P.x,s.z-P.z);if(d<bd){bd=d;b=s;}}return b;}
function stallTalk(s){const ch=s.items.map(it=>({t:`1 kg ${it[0]} · ₺ ${it[2]}`,if:()=>money>=it[2],go:()=>{addMoney(-it[2]);addItem(it[0]);return[pk(['Afiyet olsun abla!','Al bakalım, bir tane de üstüne!','Bereketli olsun!'])];}}));
 ch.push({t:'Pazarlık yap',go:()=>{if(s.bargained)return['Abi bir indirim yaptım zaten, beni batıracak mısın?'];s.bargained=true;if(rnd()<.45+.07*skLvl('ikna')){skXP('ikna',40);s.items=s.items.map(it=>[it[0],it[1],Math.round(it[2]*.8)]);return['Peki peki, senin için yüzde yirmi indirim. Ama kimseye söyleme!'];}return['Olmaz abi, sabahtan beri siftah yapmadım. Fiyat bu.'];}});ch.push({t:'Sonra',go:()=>[]});
 say('Pazarcı',[{t:pk(['Buyur abla, buyur abi! Ne lazım?','Gel gel, tadına bak, beğenmezsen alma!','Bugün en tazesi bende!']),ch}]);}
// ---------- düğün ----------
const WED={e:null,built:false,open:false,g:null,dancers:[],music:{next:0,step:0},cols:[]};
function buildWedding(){if(WED.built)return;WED.built=true;const e=WED.e;const z=e.r.c,mc=(e.A.x+e.B.x)/2,xa=Math.max(Math.min(e.A.x,e.B.x)+8,mc-24),xb=Math.min(Math.max(e.A.x,e.B.x)-8,mc+24);const cx=(xa+xb)/2;WED.cx=cx;WED.cz=z;WED.xa=xa;WED.xb=xb;const g=new THREE.Group();const gb=new GB();
 // sahne
 const sx=xb-3;gb.box(sx-2.5,0,z-2.6,sx+1.5,.5,z+2.6,C('#6a3a2a'));gb.box(sx+1.2,.5,z-2.6,sx+1.5,3,z+2.6,C('#c0392b'));WED.cols.push(addCol0({x0:sx-2.5,x1:sx+1.5,z0:z-2.6,z1:z+2.6,h:.6,kind:'stage',off:true}));
 const dav=person({shirt:'#f4f4f4',pants:'#2a2a2a',mustache:true,hairc:'#2a1c12'});scene.remove(dav);dav.position.set(sx-.8,.5,z-1.2);dav.rotation.y=-Math.PI/2;g.add(dav);const drum=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,.4,16),new THREE.MeshStandardMaterial({color:C('#c9a46a'),roughness:.6}));drum.rotation.x=Math.PI/2;drum.position.set(0,1.1,.35);dav.add(drum);WED.dav=dav;
 const zur=person({shirt:'#f4f4f4',jacket:'#3a2a20',pants:'#2a2a2a',mustache:true});scene.remove(zur);zur.position.set(sx-.8,.5,z+1.2);zur.rotation.y=-Math.PI/2;g.add(zur);const zz=new THREE.Mesh(new THREE.ConeGeometry(.08,.5,10),new THREE.MeshStandardMaterial({color:C('#6a4a2a')}));zz.rotation.x=Math.PI/2;zz.position.set(0,1.75,.38);zur.add(zz);zur.userData.armL.rotation.x=zur.userData.armR.rotation.x=-1.3;WED.zur=zur;
 const br=person({shirt:'#fbfbf8',pants:'#fbfbf8',hairc:'#3b2a1d'});scene.remove(br);const sk=new THREE.Mesh(new THREE.ConeGeometry(.55,1,16),new THREE.MeshStandardMaterial({color:C('#fbfbf8'),roughness:.6}));sk.position.y=.55;br.add(sk);const vl=new THREE.Mesh(new THREE.ConeGeometry(.22,.5,12),new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.6}));vl.position.y=1.95;br.add(vl);br.position.set(sx-3.6,0,z+.5);br.rotation.y=-Math.PI/2;g.add(br);
 const gr=person({shirt:'#fbfbf8',jacket:'#141414',pants:'#141414',hairc:'#111'});scene.remove(gr);gr.position.set(sx-3.6,0,z-.5);gr.rotation.y=-Math.PI/2;g.add(gr);WED.couple={x:sx-3.6,z};
 // masalar ve misafirler
 for(const sd of [-1,1])for(let x=xa+2;x<sx-7;x+=4.5){if(Math.abs(x-(cx-3))<5.5)continue;const zc=z+sd*2.9;const t=new THREE.Mesh(new THREE.CylinderGeometry(.75,.75,.78,14),new THREE.MeshStandardMaterial({color:C('#f4f1ea'),roughness:.8}));t.position.set(x,.39,zc);g.add(t);WED.cols.push(addCol0({x0:x-.8,x1:x+.8,z0:zc-.8,z1:zc+.8,h:.8,kind:'table',off:true}));
  for(const a of [0,Math.PI]){const gu=person(rnd()<.5?{scarf:pk(['#8a3a4a','#4a5a8a','#c9a43a'])}:{jacket:pk(['#2a2a2a','#4a3f33'])});scene.remove(gu);seatPerson(gu);gu.position.set(x+Math.sin(a+.6)*1.45,.05,zc+Math.cos(a+.6)*1.45);gu.rotation.y=a+.6+Math.PI;g.add(gu);}}
 // ışık zinciri
 const lp=[],bulbs=[];for(let i=0;i<7;i++){const x0=xa+i*(xb-xa)/7,x1=x0+(xb-xa)/7;const z0=z+(i%2?-1:1)*(e.r.w/2+2.6),z1=z-(i%2?-1:1)*(e.r.w/2+2.6);for(let k=0;k<=12;k++){const t=k/12;const x=x0+(x1-x0)*t,zz2=z0+(z1-z0)*t,y=5.6-Math.sin(t*Math.PI)*.8;lp.push(new THREE.Vector3(x,y,zz2));if(k>0)lp.push(new THREE.Vector3(x,y,zz2));if(k%1===0)bulbs.push([x,y-.08,zz2]);}lp.pop();}
 const lg=new THREE.BufferGeometry().setFromPoints(lp);g.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x222222})));
 const bi=new THREE.InstancedMesh(new THREE.SphereGeometry(.07,6,4),new THREE.MeshBasicMaterial({color:0xffffff}),bulbs.length);const o=new THREE.Object3D();bulbs.forEach((b,i)=>{o.position.set(b[0],b[1],b[2]);o.updateMatrix();bi.setMatrixAt(i,o.matrix);bi.setColorAt(i,new THREE.Color(pk([0xffd27a,0xff6a6a,0x7ad2ff,0x9aff8a,0xffffff])));});g.add(bi);WED.bulbs=bi;
 // halaycılar
 for(let i=0;i<11;i++){const d=person(i===0?{shirt:'#c0392b',mustache:true}:rnd()<.5?{scarf:pk(['#8a3a4a','#4a5a8a','#c9a43a','#2f5f4f'])}:{shirt:pk(['#f4f4f4','#2b3a52','#7a3b2e'])});scene.remove(d);g.add(d);WED.dancers.push(d);if(i===0){const hk=new THREE.Mesh(new THREE.PlaneGeometry(.3,.3),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));hk.position.y=-.75;d.userData.armR.add(hk);}}
 g.visible=false;scene.add(g);WED.g=g;WED.lamp=new THREE.PointLight(0xffc98a,0,30,1.5);WED.lamp.position.set(cx,5,z);scene.add(WED.lamp);}
let wedRot=0;
function weddingTick(dt){if(!WED.e)return;const open=evActive(EVDEF[1]);const d=Math.hypot(((WED.cx!=null)?WED.cx:WED.e.A.x)-P.x,WED.e.r.c-P.z);if(open&&!WED.built&&d<260)buildWedding();if(!WED.built)return;
 if(open!==WED.open){WED.open=open;WED.g.visible=open;WED.cols.forEach(c=>c.off=!open);WED.lamp.intensity=0;}if(!open)return;
 for(let i=AI.length-1;i>=0;i--){if(AI[i].e===WED.e&&!AI[i].chase){scene.remove(AI[i].m);AI.splice(i,1);}}
 const nk=nightK();WED.lamp.intensity=nk*1.6;WED.bulbs.material.color.setScalar(.5+nk*.8);
 wedRot+=dt*.35;const cx=WED.cx-3,cz=WED.cz,R_=3.1,N=WED.dancers.length;const tt=performance.now()/1000;
 WED.dancers.forEach((m,i)=>{const a=wedRot+i*(Math.PI*1.55/N);m.position.set(cx+Math.sin(a)*R_,.05+Math.abs(Math.sin(tt*4.6+i))*.06,cz+Math.cos(a)*R_);m.rotation.y=Math.atan2(cx-m.position.x,cz-m.position.z)+Math.PI/2*.5;const u=m.userData;const st=Math.sin(tt*4.6+i*.3);u.legL.rotation.x=st*.35;u.legR.rotation.x=-st*.35;
  if(i===0){u.armR.rotation.x=-2.7+Math.sin(tt*6)*.3;u.armL.rotation.x=-1.1;u.armL.rotation.z=.8;}else{u.armL.rotation.x=u.armR.rotation.x=-1.05;u.armL.rotation.z=.85;u.armR.rotation.z=-.85;}});
 WED.dav.userData.armR.rotation.x=-1.2+Math.max(0,Math.sin(tt*14))*.6;WED.dav.userData.armL.rotation.x=-1.2+Math.max(0,Math.sin(tt*14+1.5))*.4;
 if(P.danceT>0){P.danceT-=dt;const a=wedRot-.45;P.x=cx+Math.sin(a)*R_;P.z=cz+Math.cos(a)*R_;P.m.position.set(P.x,.05,P.z);P.m.rotation.y=Math.atan2(cx-P.x,cz-P.z)+Math.PI/4;const st=Math.sin(tt*4.6);const u=P.m.userData;u.legL.rotation.x=st*.35;u.legR.rotation.x=-st*.35;u.armL.rotation.x=u.armR.rotation.x=-1.05;u.armL.rotation.z=.85;u.armR.rotation.z=-.85;camYaw+=dt*.25;
  if(P.danceT<=0){u.armL.rotation.z=u.armR.rotation.z=0;walkAnim(P.m,0,0);toast('Halay bitti','Ayakların yoruldu ama gönlün şen');}}
 // davul zurna
 if(AC){if(!WED.bus){WED.bus=AC.createGain();WED.bus.gain.value=0;WED.bus.connect(MASTER);}const k=Math.max(0,1-d/170);WED.bus.gain.setTargetAtTime(Math.pow(k,1.5)*SET.mus*1.1*(P.inside?.25:1)*(paused?0:1),AC.currentTime,.3);
  if(k>0){const t=AC.currentTime,sd=60/138/4;if(WED.music.next<t)WED.music.next=t+.05;let n=0;while(WED.music.next<t+.2&&n<10){zurnaStep(WED.music.step,WED.music.next);WED.music.next+=sd;WED.music.step++;n++;}}}}
const ZMEL=[62,63,66,67,69,70,72,74];let zm=4;
function zurnaStep(stp,t){const B=WED.bus;const s=stp%16;if(s===0||s===6||s===8||(s===14&&rnd()<.5))DR.dum(t,1.1,B);if(s===4||s===12)DR.tek(t,1,B);if(s%2===1&&rnd()<.35)DR.ka(t,.6,B);
 if(s%2===0){zm=Math.max(0,Math.min(ZMEL.length-1,zm+(rnd()<.5?-1:1)*(rnd()<.75?1:2)));if(stp%64>=56)zm=Math.max(0,zm-1);const f=mtof(ZMEL[zm]+12);const o=AC.createOscillator(),o2=AC.createOscillator();o.type='sawtooth';o2.type='square';o.frequency.value=f;o2.frequency.value=f*1.003;const lfo=AC.createOscillator();lfo.frequency.value=6.5;const lg=AC.createGain();lg.gain.value=f*.012;lfo.connect(lg);lg.connect(o.frequency);lg.connect(o2.frequency);
  const fl=AC.createBiquadFilter();fl.type='bandpass';fl.frequency.value=1800;fl.Q.value=1.2;const g=envG(t,.01,.05,60/138/4*1.9);o.connect(fl);o2.connect(fl);fl.connect(g).connect(B);o.start(t);o2.start(t);lfo.start(t);const e=t+.3;o.stop(e);o2.stop(e);lfo.stop(e);}}
function nearHalay(){return WED.open&&Math.hypot(WED.cx-3-P.x,WED.cz-P.z)<6.5;}
function nearCouple(){return WED.open&&WED.couple&&Math.hypot(WED.couple.x-P.x,WED.couple.z-P.z)<3;}
// ---------- halı saha ----------
const HS={built:false,players:[],score:[0,0],ball:null};
function hideTreesIn(x0,x1,z0,z1){const tr=scene.children.find(o=>o.isInstancedMesh&&o.count===TREES.length&&o.material===MAT.trunk),cr=scene.children.find(o=>o.isInstancedMesh&&o.count===TREES.length*2);const Z=new THREE.Matrix4().makeScale(0,0,0);
 TREES.forEach(([x,z],i)=>{if(x>x0&&x<x1&&z>z0&&z<z1){tr&&tr.setMatrixAt(i,Z);if(cr){cr.setMatrixAt(i*2,Z);cr.setMatrixAt(i*2+1,Z);}}});if(tr)tr.instanceMatrix.needsUpdate=true;if(cr)cr.instanceMatrix.needsUpdate=true;
 for(const k in COLG){COLG[k]=COLG[k].filter(o=>!((o.kind==='tree'||o.kind==='crown')&&(o.x0+o.x1)/2>x0&&(o.x0+o.x1)/2<x1&&(o.z0+o.z1)/2>z0&&(o.z0+o.z1)/2<z1));}}
function buildPitch(){if(HS.built||!PL.park)return;HS.built=true;const cx=PL.park.x-78,cz=PL.park.z+72,W=44,D=26;HS.cx=cx;HS.cz=cz;HS.W=W;HS.D=D;hideTreesIn(cx-W/2-4,cx+W/2+4,cz-D/2-4,cz+D/2+4);
 const tx=new THREE.CanvasTexture(cvs(704,416,(c,w,h)=>{for(let i=0;i<11;i++){c.fillStyle=i%2?'#3f8a3a':'#4a9a42';c.fillRect(i*w/11,0,w/11+1,h);}c.strokeStyle='#f4f4f4';c.lineWidth=5;const m=16;c.strokeRect(m,m,w-2*m,h-2*m);c.beginPath();c.moveTo(w/2,m);c.lineTo(w/2,h-m);c.stroke();c.beginPath();c.arc(w/2,h/2,52,0,7);c.stroke();c.strokeRect(m,h/2-80,72,160);c.strokeRect(w-m-72,h/2-80,72,160);c.fillStyle='#f4f4f4';c.beginPath();c.arc(w/2,h/2,5,0,7);c.fill();}));tx.encoding=THREE.sRGBEncoding;
 const turf=new THREE.Mesh(new THREE.PlaneGeometry(W,D),new THREE.MeshStandardMaterial({map:tx,roughness:.95}));turf.rotation.x=-Math.PI/2;turf.position.set(cx,.24,cz);turf.receiveShadow=true;scene.add(turf);
 const gb=new GB();const wh=C('#f4f4f4');for(const s of [-1,1]){const gx=cx+s*(W/2-.6);gb.box(gx-.06,.24,cz-2.5,gx+.06,2.2,cz-2.38,wh);gb.box(gx-.06,.24,cz+2.38,gx+.06,2.2,cz+2.5,wh);gb.box(gx-.06,2.1,cz-2.5,gx+.06,2.22,cz+2.5,wh);}
 const pc=C('#2f5f3a');for(let x=-W/2;x<=W/2;x+=4)for(const z of [cz-D/2-.3,cz+D/2+.3]){gb.box(cx+x-.06,0,z-.06,cx+x+.06,4,z+.06,pc);}for(let z=-D/2;z<=D/2;z+=4)for(const x of [cx-W/2-.3,cx+W/2+.3]){gb.box(x-.06,0,cz+z-.06,x+.06,4,cz+z+.06,pc);}
 for(const [x,z] of [[cx-W/2-1,cz-D/2-1],[cx+W/2+1,cz-D/2-1],[cx-W/2-1,cz+D/2+1],[cx+W/2+1,cz+D/2+1]]){gb.box(x-.12,0,z-.12,x+.12,8,z+.12,C('#888'));gb.box(x-.5,7.8,z-.3,x+.5,8.4,z+.3,C('#eee'));}
 scene.add(gb.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6})));
 const net=new THREE.MeshBasicMaterial({color:0x1f3a24,transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false});for(const z of [cz-D/2-.3,cz+D/2+.3]){const p=new THREE.Mesh(new THREE.PlaneGeometry(W+.6,4),net);p.position.set(cx,2,z);scene.add(p);}for(const x of [cx-W/2-.3,cx+W/2+.3]){const p=new THREE.Mesh(new THREE.PlaneGeometry(D+.6,4),net);p.position.set(x,2,cz);p.rotation.y=Math.PI/2;scene.add(p);}
 for(const s of [-1,1]){const gn=new THREE.Mesh(new THREE.PlaneGeometry(5,2.1),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.25,side:THREE.DoubleSide,depthWrite:false}));gn.position.set(cx+s*(W/2-.1),1.25,cz);gn.rotation.y=Math.PI/2;scene.add(gn);}
 // çit çarpışması (girişler köşelerde)
 for(const z of [cz-D/2-.3,cz+D/2+.3])addCol({x0:cx-W/2+3,x1:cx+W/2-3,z0:z-.1,z1:z+.1,h:4,kind:'fence'});for(const x of [cx-W/2-.3,cx+W/2+.3])addCol({x0:x-.1,x1:x+.1,z0:cz-D/2,z1:cz+D/2,h:4,kind:'fence'});
 HS.ball=new THREE.Mesh(new THREE.SphereGeometry(.22,14,10),new THREE.MeshStandardMaterial({color:0xf8f8f8,roughness:.5}));HS.ball.castShadow=true;scene.add(HS.ball);HS.b={x:cx,z:cz,vx:0,vz:0,y:0,vy:0};
 const POS=[[-.45,0,'gk'],[-.3,-.3],[-.3,.3],[-.12,-.15],[-.08,.2]];for(let t=0;t<2;t++)for(let i=0;i<5;i++){const gk=i===0;const m=person({shirt:gk?(t?'#2f8a4c':'#e0a02a'):(t?'#1f4e9a':'#c0392b'),pants:t?'#f4f4f4':'#1f1f1f'});m.visible=false;const hx=cx+(t?-1:1)*POS[i][0]*W,hz=cz+POS[i][1]*D;m.position.set(hx,.24,hz);HS.players.push({m,t,gk,hx,hz,cd:0,ph:rnd()*6});}
 HS.light=new THREE.PointLight(0xfff4e0,0,70,1.2);HS.light.position.set(cx,12,cz);scene.add(HS.light);HS.board=null;updBoard();}
function updBoard(){if(HS.board)scene.remove(HS.board);const [t]=signTex(`KIRMIZI ${HS.score[0]} – ${HS.score[1]} MAVİ`,'#1b1b1b');const s=new THREE.Mesh(new THREE.PlaneGeometry(6,.8),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));s.position.set(HS.cx,4.6,HS.cz-HS.D/2-.35);HS.board=s;scene.add(s);}
function cheer(){if(!AC)return;const t=AC.currentTime;const s=AC.createBufferSource();s.buffer=NB;const fl=AC.createBiquadFilter();fl.type='bandpass';fl.frequency.value=900;fl.Q.value=.6;const g=AC.createGain();const k=Math.max(0,1-Math.hypot(HS.cx-P.x,HS.cz-P.z)/150);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.25*k,t+.3);g.gain.linearRampToValueAtTime(0,t+2.4);s.connect(fl).connect(g).connect(AMBB);s.start(t,0,2.5);}
function pitchTick(dt){if(!PL.park)return;const d=Math.hypot(PL.park.x-78-P.x,PL.park.z+72-P.z);if(!HS.built&&d<300)buildPitch();if(!HS.built)return;const on=evActive(EVDEF[2])&&WX.rain<.6;HS.players.forEach(p=>p.m.visible=on&&!p.out);HS.light.intensity=on?nightK()*1.8:0;if(d>240)return;
 const b=HS.b,W=HS.W,D=HS.D,cx=HS.cx,cz=HS.cz;
 if(HS.reset>0){HS.reset-=dt;if(HS.reset<=0){b.x=cx;b.z=cz;b.vx=b.vz=0;}}
 // oyuncu topa dokunursa
 if(!P.car&&Math.hypot(P.x-b.x,P.z-b.z)<.8){const sp=(keys['shift']||runT)?14:9;b.vx=Math.sin(P.h)*sp;b.vz=Math.cos(P.h)*sp;b.vy=2;if(AC)tone('sine',120,AC.currentTime,.002,.25,.08,SFXB,60);}
 if(on){const tt=performance.now()/1000;const closest=[0,1].map(t=>HS.players.filter(p=>p.t===t&&!p.gk).reduce((a,p)=>Math.hypot(p.m.position.x-b.x,p.m.position.z-b.z)<Math.hypot(a.m.position.x-b.x,a.m.position.z-b.z)?p:a));
  for(const p of HS.players){if(p.out)continue;const m=p.m;p.cd-=dt;const dir=p.t?1:-1;let tx,tz;if(p.gk){tx=p.hx;tz=Math.max(cz-2.3,Math.min(cz+2.3,b.z));if(Math.abs(b.x-p.hx)<6){tx=p.hx+Math.sign(b.x-p.hx)*Math.min(3,Math.abs(b.x-p.hx));}}else if(p===closest[p.t]){tx=b.x-dir*.4;tz=b.z;}else{tx=p.hx+(b.x-cx)*.55;tz=p.hz+(b.z-cz)*.3;}
   const dx=tx-m.position.x,dz=tz-m.position.z,dd=Math.hypot(dx,dz);const sp=p.gk?3.2:4.6;if(dd>.2){m.position.x+=dx/dd*Math.min(sp*dt,dd);m.position.z+=dz/dd*Math.min(sp*dt,dd);m.rotation.y=Math.atan2(dx,dz);p.ph+=dt*11;walkAnim(m,p.ph,.75);}else{walkAnim(m,0,0);m.rotation.y=Math.atan2(b.x-m.position.x,b.z-m.position.z);}
   if(p.cd<=0&&Math.hypot(m.position.x-b.x,m.position.z-b.z)<.75&&!(HS.reset>0)){p.cd=.6;const gx=cx+dir*W/2,gz=cz+rrB(-2,2);const mate=HS.players.filter(q=>q.t===p.t&&q!==p&&!q.gk&&(q.m.position.x-m.position.x)*dir>2);let ax,az,spd;
    if(Math.abs(gx-m.position.x)<15||!mate.length||rnd()<.35){ax=gx-m.position.x;az=gz-m.position.z;spd=rrB(11,16);}else{const q=pk(mate);ax=q.m.position.x-m.position.x;az=q.m.position.z-m.position.z;spd=rrB(7,10);}const al=Math.hypot(ax,az)||1;b.vx=ax/al*spd+rrB(-1,1);b.vz=az/al*spd+rrB(-1,1);b.vy=rnd()<.3?3:0;if(AC&&d<80)tone('sine',120,AC.currentTime,.002,.2*(1-d/80),.08,SFXB,60);}}}
 b.x+=b.vx*dt;b.z+=b.vz*dt;b.vy-=9.8*dt;b.y=Math.max(0,b.y+b.vy*dt);if(b.y===0&&b.vy<0)b.vy=-b.vy*.4<.5?0:-b.vy*.4;const fr=Math.pow(.45,dt);b.vx*=fr;b.vz*=fr;
 if(Math.abs(b.z-cz)>D/2-.25){b.z=cz+Math.sign(b.z-cz)*(D/2-.25);b.vz*=-.6;}if(Math.abs(b.x-cx)>W/2-.3){if(Math.abs(b.z-cz)<2.3&&b.y<2){const t=b.x>cx?0:1;HS.score[t]++;updBoard();cheer();HS.reset=2.5;b.vx*=.2;b.vz*=.2;toast('GOOOL!',`Kırmızı ${HS.score[0]} – ${HS.score[1]} Mavi`);}else{b.vx*=-.6;}b.x=cx+Math.sign(b.x-cx)*(W/2-.3);}
 HS.ball.position.set(b.x,.46+b.y,b.z);HS.ball.rotation.x+=b.vz*dt*4;HS.ball.rotation.z-=b.vx*dt*4;}
// ---------- bayram ----------
const BAY={built:false,g:null,car:null};
function buildBayram(){if(BAY.built||!PL.plaza)return;BAY.built=true;const g=new THREE.Group();const pl=PL.plaza,b=pl.b;const gb=new GB();const cols=['#d62b20','#f4f4f4','#d62b20','#e0a02a','#2c6fbb','#2f8a4c'];
 const lines=[];const per=[[b.x0+6,b.z0+6,b.x1-6,b.z0+6],[b.x1-6,b.z0+6,b.x1-6,b.z1-6],[b.x1-6,b.z1-6,b.x0+6,b.z1-6],[b.x0+6,b.z1-6,b.x0+6,b.z0+6],[b.x0+6,b.z0+6,b.x1-6,b.z1-6],[b.x1-6,b.z0+6,b.x0+6,b.z1-6]];
 for(const [x0,z0,x1,z1] of per){const L=Math.hypot(x1-x0,z1-z0);const n=Math.floor(L/1.2);for(let i=0;i<n;i++){const t=i/n,t2=(i+.5)/n;const sag=k=>6-Math.sin(k*Math.PI)*1.6;const ax=x0+(x1-x0)*t,az=z0+(z1-z0)*t,bx=x0+(x1-x0)*(t+.8/n),bz=z0+(z1-z0)*(t+.8/n),mx=x0+(x1-x0)*t2,mz=z0+(z1-z0)*t2;const col=C(cols[i%cols.length]);
  const P1=[ax,sag(t),az],P2=[bx,sag(t+.8/n),bz],P3=[mx,sag(t2)-.55,mz];gb.quad(P1,P2,P3,P3,[0,0,1],[0,0,1,1],col);gb.quad(P2,P1,P3,P3,[0,0,-1],[0,0,1,1],col);}
  for(const [x,z] of [[x0,z0]])gb.box(x-.08,0,z-.08,x+.08,6.2,z+.08,C('#ddd'));}
 const pm=gb.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,side:THREE.DoubleSide}),false);g.add(pm);
 // atlıkarınca
 const car=new THREE.Group();const base=new THREE.Mesh(new THREE.CylinderGeometry(4,4.2,.4,24),new THREE.MeshStandardMaterial({color:C('#c9a43a'),roughness:.5}));base.position.y=.2;car.add(base);const roof=new THREE.Mesh(new THREE.ConeGeometry(4.6,1.8,24),new THREE.MeshStandardMaterial({color:C('#d62b20'),roughness:.6}));roof.position.y=4.2;car.add(roof);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,3.6,10),new THREE.MeshStandardMaterial({color:C('#f4f4f4')}));pole.position.y=2.2;car.add(pole);
 BAY.horses=[];for(let i=0;i<8;i++){const a=i/8*Math.PI*2;const h=new THREE.Group();const st=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,3.4,6),MAT.metal);st.position.y=1.9;h.add(st);const body=new THREE.Mesh(new THREE.BoxGeometry(.4,.45,1.1),new THREE.MeshStandardMaterial({color:C(pk(['#f4f4f4','#8a5a3a','#2a2a2a','#e0a02a'])),roughness:.5}));body.position.y=1.2;h.add(body);const hd=new THREE.Mesh(new THREE.BoxGeometry(.25,.5,.3),body.material);hd.position.set(0,1.55,.55);h.add(hd);h.position.set(Math.sin(a)*3.1,0,Math.cos(a)*3.1);h.rotation.y=a+Math.PI/2;car.add(h);BAY.horses.push(body);}
 car.position.set(pl.x+30,0,pl.z+28);g.add(car);BAY.car=car;addCol({x0:pl.x+26,x1:pl.x+34,z0:pl.z+24,z1:pl.z+32,h:4,kind:'fair',off:true});BAY.col=COLG[cgk(pl.x+30,pl.z+28)].slice(-1)[0];
 // pamuk şeker ve balon
 const cart=new THREE.Mesh(new THREE.BoxGeometry(1.4,1,.8),new THREE.MeshStandardMaterial({color:C('#e86aa0'),roughness:.6}));cart.position.set(pl.x-24,.6,pl.z+26);g.add(cart);const cc=new THREE.Mesh(new THREE.SphereGeometry(.4,12,10),new THREE.MeshStandardMaterial({color:C('#ffb6d9'),roughness:1}));cc.position.set(pl.x-24,1.5,pl.z+26);g.add(cc);
 const bs=person({shirt:'#2c6fbb',cap:'#c0392b'});scene.remove(bs);bs.position.set(pl.x+8,0,pl.z-26);g.add(bs);BAY.balloons=[];for(let i=0;i<9;i++){const bl=new THREE.Mesh(new THREE.SphereGeometry(.28,10,8),new THREE.MeshStandardMaterial({color:C(pk(['#d62b20','#2c6fbb','#e0a02a','#2f8a4c','#e86aa0','#7a3fa0'])),roughness:.3}));bl.scale.y=1.2;bl.position.set(.3+Math.sin(i)*.5,3+i%3*.4,Math.cos(i)*.5);bs.add(bl);BAY.balloons.push(bl);}
 g.visible=false;scene.add(g);BAY.g=g;}
function bayramTick(dt){const on=evActive(EVDEF[3]);if(on&&!BAY.built&&PL.plaza&&Math.hypot(PL.plaza.x-P.x,PL.plaza.z-P.z)<300)buildBayram();if(!BAY.built)return;BAY.g.visible=on;if(BAY.col)BAY.col.off=!on;if(!on)return;const tt=performance.now()/1000;BAY.car.rotation.y+=dt*.5;BAY.horses.forEach((h,i)=>h.position.y=1.2+Math.sin(tt*2+i)*.25);BAY.balloons.forEach((b,i)=>{b.position.y=3+i%3*.4+Math.sin(tt*1.5+i)*.08;});}
// ---------- etkinlik ve yaya etkileşimleri ----------
function eventPrompt(){const s=nearStall();if(s)return '<kbd>E</kbd>Tezgâh: '+s.items.map(i=>i[0]).join(' · ');if(nearCouple())return '<kbd>E</kbd>Geline takı tak (₺ 200)';if(nearHalay())return P.danceT>0?'Halay çekiyorsun…':'<kbd>E</kbd>Halaya katıl';return '';}
function eventInteract(){const s=nearStall();if(s){stallTalk(s);return true;}if(nearCouple()){if(money<200){toast('Paran yetmiyor','Takı için ₺ 200 lazım');return true;}const k='taki'+dayI();if(PH.sent[k]){say('Damadın babası',['Sağ ol evladım, zaten taktın. Otur, yemeğini ye!']);return true;}addMoney(-200);PH.sent[k]=true;F.itibar++;say('Damadın babası',['Allah razı olsun evladım! Hayri Usta\'nın oğlu, değil mi? Baban da düğünlere hep ilk gelirdi.']);setTimeout(()=>sendMsg('anne','Oğlum düğünde takı takmışsın, Gülsüm Teyze anlattı. Aferin sana, gözlerim doldu.'),4000);return true;}
 if(nearHalay()&&!(P.danceT>0)){P.danceT=11;const k='halay'+dayI();if(!PH.sent[k]){PH.sent[k]=true;F.itibar++;toast('Halay başı mendili sallıyor!','Mahalle seni sevdi · itibar arttı');}else toast('Halaya katıldın','Davul zurna coştu');return true;}return false;}
function pedTalk(p){if(simitTalk(p))return;const bay=isBayram();if(bay&&p.name==='Çocuk'){const ch=[{t:'Bayram şekeri ver',if:()=>BAG['Bayram şekeri']>0,go:()=>{addItem('Bayram şekeri',-1);PH.stats.candy=(PH.stats.candy||0)+1;if(PH.stats.candy===5){F.itibar++;toast('Çocukların gözdesi','İtibarın arttı');}return['Teşekkürler abiii! Allah razı olsun!'];}},{t:'İyi bayramlar!',go:()=>['Size de abi! Şekeriniz yok mu?']}];say('Çocuk',[{t:pk(['İyi bayramlar abi! Şeker var mı?','Bayramınız mübarek olsun, el öpebilir miyiz?']),ch}]);return;}
 if(bay&&(p.name==='Amca'||p.name==='Teyze')&&!(PH.sent['harc'+dayI()]>=3)){PH.sent['harc'+dayI()]=(PH.sent['harc'+dayI()]||0)+1;say(p.name,['Bayramın mübarek olsun evladım! El öptün, al bakalım harçlığın. Çocuk sayılırsın daha!',{t:'',fn:()=>addMoney(20)}]);return;}
 say(p.name,p.lines);}
// ---------- telefon: mahalle uygulaması ----------
APPS.push(['events','Mahalle','#b0603a','✿']);
const _rpE=renderPhone;renderPhone=function(){if(PH.view!=='events'){_rpE();return;}const B=$('pBody');B.innerHTML='';$('pTime').textContent=fmtT(clockMin);B.append(phHead('Mahalle'));const d=dayI();
 const hd=phEl('div','pcard hi');hd.append(phEl('small','','BUGÜN · '+DOWS[dowI(d)].toUpperCase()+(isBayram(d)?' · BAYRAM':'')),phEl('div','','Nöbetçi eczane: '+(nobetci()==='sifa'?'Şifa Eczanesi (Çarşı)':'Dere Eczanesi (Dereboyu)')));B.append(hd);
 for(let k=0;k<7;k++){const dd=d+k;const L=EVDEF.filter(e=>evToday(e,dd)&&(k===0||e.id!=='mac'));if(!L.length)continue;B.append(phEl('div','psec',k===0?'BUGÜN':k===1?'YARIN':DOWS[dowI(dd)].toUpperCase()));
  for(const e of L){const c=phEl('div','pcard');const act=k===0&&evActive(e,dd);c.append(phEl('b','',e.n+(act?' · ŞU AN':'')),phEl('div','',e.place()+' · '+evHours(e,dd)));if(k===0){const b=phEl('button','pbtn alt','İşaretle');b.onclick=()=>{const w=e.where();if(w){setWP(w);phone(false);toast('İşaret kondu',e.n);}};c.append(b);}B.append(c);}}};
// ---------- ana tik ----------
let dT=0,dT2=0;
function phaseDTick(dt){if(!started||paused)return;dT-=dt;dT2-=dt;if(!SHUT&&SHOPS.length)buildShutters();
 if(dT<=0){dT=.5;for(const o of SHUT||[]){const op=isOpen(o.s);o.m.visible=!op&&Math.hypot(o.s.x-P.x,o.s.z-P.z)<200;}announce();spawnAnimals();extrasTick();}
 animTick(dt);flockTick(dt);marketTick(dt);weddingTick(dt);pitchTick(dt);bayramTick(dt);}
function initPhaseD(){MK.e=pickEdge(325,310,70);WED.e=pickEdge(325,635,50,[MK.e]);BUY.market.push(['Kedi maması',20],['Bayram şekeri',30]);BUY.bakkal=BUY.market;}
initPhaseD();

// ================= AŞAMA E: karakter ve ekonomi =================
PL.look={shirt:'#2b3a4a',jacket:'#3a2e24',pants:'#24303e',hairc:'#1a1410',hs:'short',skin:'#d8a57e'};
PL.furn=new Set();
const NEED={hun:85,en:90};const SK={drive:0,stam:0,ikna:0,usta:0};
const BANK={acct:0,loan:0,bills:[],props:[],auto:false,week:-1,log:[]};
const JB={taxi:false,kurye:false,fare:null,kjob:null,earn:{taxi:0,kurye:0,garson:0,tamir:0,simit:0}};
// ---------- oyuncu modelini yenile ----------
function rebuildPlayer(){const old=P.m;const par=old.parent||scene;const nm=person(PL.look);nm.position.copy(old.position);nm.rotation.copy(old.rotation);nm.visible=old.visible;par.remove(old);scene.remove(nm);par.add(nm);P.m=nm;}
// ---------- yetenekler ----------
const SKN={drive:'Sürüş',stam:'Dayanıklılık',ikna:'İkna',usta:'Ustalık'};const SKT=[0,120,350,800,1600];
const skLvl=k=>{let l=1;for(let i=1;i<SKT.length;i++)if(SK[k]>=SKT[i])l=i+1;return l;};
const skMul=(k,p)=>1+(skLvl(k)-1)*p;
function skXP(k,v){const before=skLvl(k);SK[k]+=v;const after=skLvl(k);if(after>before)toast(SKN[k]+' seviye '+after+'!',{drive:'Araç daha hızlı ve çevik',stam:'Daha uzun ve hızlı koşarsın',ikna:'Pazarlık ve ikna şansın arttı',usta:'Tamir işleri daha çok kazandırır'}[k]);}
// ---------- açlık ve enerji ----------
const EDIBLE={'Ekmek':[15,0],'Simit':[20,0],'Poğaça':[18,0],'Sigara böreği':[25,0],'Çikolata':[10,8],'Su':[0,3],'Tost':[30,0],'Latte':[0,20],'Limonata':[2,8],'Çay':[0,12],'Türk kahvesi':[0,18],'Domates':[6,0],'Biber':[5,0],'Patlıcan':[5,0],'Limon':[2,0],'Portakal':[9,3],'Elma':[9,2],'Salatalık':[6,0],'Kiraz':[10,2],'Beyaz peynir':[20,0],'Zeytin':[12,0],'Bayram şekeri':[3,3],'Dürüm':[45,0],'Pide':[50,0],'Balık ekmek':[45,0],'Satılık simit':[20,0]};
let needWarn={};
function needTick(dt){const run=(keys['shift']||runT)&&!P.car&&!P.inside&&(Math.abs(P.lastMove||0)>0);const sit=!!P.seat;
 NEED.hun=Math.max(0,NEED.hun-dt*100/(16*60)*(run?1.4:1));NEED.en=Math.max(0,Math.min(100,NEED.en-dt*100/(18*60)*(run?2.2*(1-.08*(skLvl('stam')-1)):P.car?.6:1)+(sit?dt*.25:0)));
 for(const [k,lv,msg] of [['hun',25,'Karnın acıktı · Y ile çantadan atıştır'],['hun',8,'Çok açsın! Yavaşlıyorsun'],['en',20,'Yoruldun · evde uyu ya da otur dinlen'],['en',8,'Bitkinsin, koşamıyorsun']]){const key=k+lv;if(NEED[k]<lv&&!needWarn[key]){needWarn[key]=true;toast(k==='hun'?'Açlık':'Yorgunluk',msg);}if(NEED[k]>lv+8)needWarn[key]=false;}
 $('nHun').style.width=NEED.hun+'%';$('nEn').style.width=NEED.en+'%';$('nHun').style.background=NEED.hun<20?'#e74c3c':'#e0a02a';$('nEn').style.background=NEED.en<20?'#e74c3c':'#63b3ff';}
const canRun=()=>NEED.en>8;
function eat(name){const v=EDIBLE[name];if(!v||!BAG[name])return false;addItem(name,-1);NEED.hun=Math.min(100,NEED.hun+v[0]);NEED.en=Math.min(100,NEED.en+v[1]);toast(name,(v[0]?'Tokluk +'+v[0]:'')+(v[0]&&v[1]?' · ':'')+(v[1]?'Enerji +'+v[1]:''));return true;}
function snack(){const it=Object.keys(BAG).filter(k=>EDIBLE[k]&&BAG[k]>0);if(!it.length){toast('Çantada yiyecek yok','Fırından, marketten ya da pazardan al');return;}const want=NEED.hun<NEED.en?'h':'e';it.sort((a,b)=>(EDIBLE[b][want==='h'?0:1])-(EDIBLE[a][want==='h'?0:1]));eat(it[0]);}
// ---------- zıplama, oturma, el sallama ----------
P.jy=0;P.vy=0;P.seat=null;P.wave=0;
function jump(){if(P.car||P.inside||P.seat||P.danceT>0||dlg.open)return;if(P.jy<=0.001){P.vy=4.8;}}
function sitToggle(){if(P.car||dlg.open)return;if(P.seat){standUp();return;}if(P.inside){if(['kahve','kafe'].includes(ROOM&&ROOM.T)){P.seat={inside:true,y:.0};seatPose(P.m);P.m.position.y=-.35;toast('Oturdun','Hareket edince kalkarsın');}return;}
 const b=BENCHES.find(b=>Math.hypot(b[0]-P.x,b[1]-P.z)<2);if(b){P.seat={x:b[0]-Math.sin(b[2])*.15,z:b[1]-Math.cos(b[2])*.15,h:b[2]+Math.PI,y:.05};}else P.seat={x:P.x,z:P.z,h:P.m.rotation.y,y:-.42,ground:true};P.x=P.seat.x;P.z=P.seat.z;P.h=P.seat.h;toast('Oturdun','Dinlenirken enerjin yavaşça dolar');}
function standUp(){if(!P.seat)return;P.seat=null;walkAnim(P.m,0,0);P.m.userData.armL.rotation.x=P.m.userData.armR.rotation.x=0;}
function wave(){if(P.car||P.inside||dlg.open)return;P.wave=1.8;let n=0;for(const a of PEDS){if(n>=2)break;const d=Math.hypot(a.m.position.x-P.x,a.m.position.z-P.z);if(d<10&&!a.custom){n++;if(!a.sit)a.m.rotation.y=Math.atan2(P.x-a.m.position.x,P.z-a.m.position.z);a.pause=Math.max(a.pause,1.5);bubble(a.m,pk(['Selam!','Merhaba komşu!','Hayırlı günler!','Ooo Barış!','Selamün aleyküm!']),2.5);}}}
function poseTick(dt){if(!P.m)return;const u=P.m.userData;
 if(P.jy>0||P.vy>0){P.vy-=13*dt;P.jy=Math.max(0,P.jy+P.vy*dt);if(P.jy===0)P.vy=0;P.m.position.y+=P.jy;if(u.kneeL){const k=P.jy>0?.7:0;u.kneeL.rotation.x=u.kneeR.rotation.x=k;u.legL.rotation.x=u.legR.rotation.x=-k*.5;}}
 if(P.seat&&!P.seat.inside){if(P.lastMove>0||P.car){standUp();}else{P.x=P.seat.x;P.z=P.seat.z;P.m.position.set(P.x,P.seat.y,P.z);P.m.rotation.y=P.seat.h;seatPose(P.m);u.armL.rotation.x=u.armR.rotation.x=-.4;}}
 if(P.seat&&P.seat.inside){if(P.lastMove>0)standUp();else{P.m.position.y=-.35;seatPose(P.m);}}
 if(P.wave>0){P.wave-=dt;u.armR.rotation.x=-2.7;u.armR.rotation.z=-.3+Math.sin(P.wave*14)*.35;if(u.elbR)u.elbR.rotation.x=-.4;if(P.wave<=0){u.armR.rotation.z=0;}}
 // nefes alma
 if(!P.car&&!(P.lastMove>0)&&u.torso){const b=Math.sin(performance.now()/700)*.012;u.torso.scale.y=1+b;u.head.position.y=1.85+b*.6;}}
// ---------- kıyafet mağazası ve berber ----------
BIZ_TYPES.giyim={lab:'Giyim',col:'#8e44ad',int:'giyim'};BIZ_TYPES.mobilya={lab:'Mobilya',col:'#7a5a3a',int:'mobilya'};
{const a=BIZ.find(b=>b[0]==='ayakkabi');if(a)a[1]='Moda Giyim';const n=BIZ.find(b=>b[0]==='nalbur');if(n)n[1]='Ev Dünyası Mobilya';}
RS.giyim=[12,9,'#f4f1ec','#cfc6b8'];RS.mobilya=[14,10,'#efe9df','#b89a7a'];KEEP.giyim=['Tezgâhtar','Hoş geldiniz! Yeni sezon geldi, bakınabilirsiniz.'];KEEP.mobilya=['Mağaza sorumlusu','Hoş geldiniz! Evinizi güzelleştirelim mi?'];BUY.giyim=[];BUY.mobilya=[];
const CLOTH={ust:[['Tişört',150,'shirt',['Beyaz','#f2f0ea'],['Siyah','#1f1f1f'],['Kırmızı','#b32b25'],['Lacivert','#1f3a6b'],['Haki','#5a6a3a'],['Hardal','#c9a43a']],['Gömlek',300,'shirt',['Beyaz','#f4f4f4'],['Açık mavi','#9fbad8'],['Ekose kırmızı','#8a2a22'],['Bordo','#6a1f2a']],['Ceket',650,'jacket',['Deri kahve','#3a2e24'],['Siyah','#1a1a1a'],['Lacivert','#1f2a44'],['Haki','#4a5038']],['Kapüşonlu',350,'jacket',['Gri','#6a6e72'],['Siyah','#202020'],['Yeşil','#2f5f3f'],['Mor','#5a3a6a']]],
 alt:[['Kot pantolon',350,'pants',['Mavi','#2f4a72'],['Siyah','#1e1e22'],['Açık mavi','#5a7aa0']],['Kumaş pantolon',400,'pants',['Gri','#5a5a5a'],['Bej','#a89a7a'],['Siyah','#202020']],['Eşofman',200,'pants',['Siyah','#1a1a1a'],['Lacivert','#1f2a44'],['Gri','#7a7a7a']]],
 sapka:[['Kasket',180,'cap',['Gri','#5a5a5a'],['Kahve','#5a4030'],['Siyah','#1f1f1f']],['Bere',120,'bere',['Siyah','#1a1a1a'],['Bordo','#6a1f2a'],['Lacivert','#1f2a44'],['Hardal','#c9a43a']]]};
function clothMenu(){const cat=(key,lab)=>({t:lab,go:()=>[{t:'Ne bakmıştınız?',ch:CLOTH[key].map(it=>({t:`${it[0]} · ₺ ${it[1]}`,if:()=>money>=it[1],go:()=>[{t:'Hangi renk?',ch:it.slice(3).map(([n,c])=>({t:n,go:()=>{addMoney(-it[1]);if(it[2]==='bere'){PL.look.cap=c;PL.look.capType='bere';}else if(it[2]==='cap'){PL.look.cap=c;PL.look.capType='kasket';}else if(it[2]==='jacket'){PL.look.jacket=c;}else PL.look[it[2]]=c;rebuildPlayer();save();return[pk(['Çok yakıştı, güle güle giyin!','Tam size göre, maşallah!','Bu renk sizi açtı!'])];}}))}]})).concat([{t:'Vazgeç',go:()=>[]}])}]});
 return [{t:'Hangi reyona bakalım?',ch:[cat('ust','Üst giyim'),cat('alt','Pantolon'),cat('sapka','Şapka'),{t:'Ceketi / şapkayı çıkar',go:()=>{delete PL.look.jacket;delete PL.look.cap;rebuildPlayer();save();return['Daha hafif oldunuz!'];}},{t:'Vazgeç',go:()=>[]}]}];}
function barberMenu(){const st=(n,p,f)=>({t:`${n} · ₺ ${p}`,if:()=>money>=p,go:()=>{addMoney(-p);f();rebuildPlayer();save();return[pk(['Oldu mu abi? Damat gibi oldun maşallah.','Aynaya bak, yeni bir adam!','Sıhhatler olsun!'])];}});
 return [{t:'Nasıl keselim?',ch:[st('Kısa kesim',100,()=>PL.look.hs='short'),st('Uzun saç',150,()=>PL.look.hs='long'),st('Kıvırcık',150,()=>PL.look.hs='curly'),st('Kazıtma',80,()=>PL.look.hs='bald'),st(PL.look.beard?'Sakal tıraşı':'Sakal bırak',60,()=>{PL.look.beard=!PL.look.beard;}),st('Bıyık',40,()=>{PL.look.mustache=!PL.look.mustache;}),{t:'Saç boyası',go:()=>[{t:'Hangi renk?',ch:[['Siyah','#121010'],['Kahve','#4a3520'],['Kızıl','#8a3a1a'],['Sarı','#c9a43a']].map(([n,c])=>st(n,200,()=>PL.look.hairc=c))}]},{t:'Vazgeç',go:()=>[]}]}];}
// ---------- mobilya ----------
const FURN=[['tv','Televizyon',1500,'Haberleri izle, dinlen (enerji +10)'],['koltuk','Koltuk takımı',2500,'Otur, dinlen'],['buzdolabi','Buzdolabı',2000,'Günde bir kez bedava atıştırmalık'],['yatak','Ortopedik yatak',1200,'Uyuyunca enerji tam dolar'],['hali','Kilim',600,'Eve sıcaklık katar'],['kitaplik','Kitaplık',900,'Kitap oku (İkna +)'],['konsol','Oyun konsolu',1800,'Oyna, eğlen'],['saksi','Saksı çiçekleri',150,'Ev şenlensin'],['tablo','Tablo',300,'Duvara renk']];
function furnMenu(){const L=FURN.filter(f=>!PL.furn.has(f[0]));return [{t:L.length?'Neye bakmıştınız? Teslimat ve kurulum bizden.':'Eviniz tamam görünüyor! Yeni ürün gelince haber veririz.',ch:L.slice(0,7).map(f=>({t:`${f[1]} · ₺ ${f[2].toLocaleString('tr-TR')}`,if:()=>money>=f[2],go:()=>{addMoney(-f[2]);PL.furn.add(f[0]);save();return[`Hayırlı olsun! ${f[1]} bir saate kadar evinizde. (${f[3]})`];}})).concat([{t:'Vazgeç',go:()=>[]}])}];}
function homeFurniture(add,w,d){const F_=PL.furn;if(F_.has('hali'))add(3.4,.02,2.4,'#8a2a22',0,.02,0,false);if(F_.has('tv')){add(1.6,.9,.08,'#111',-w/2+.15,1.4,0,false);add(.6,.5,1.6,'#5a3a2a',-w/2+.4,.25,0);}
 if(F_.has('koltuk')){add(2.6,.5,.9,'#6a4a7a',-w/2+3.2,.25,-1.6);add(2.6,.6,.25,'#6a4a7a',-w/2+3.2,.7,-2.0);}if(F_.has('buzdolabi'))add(.8,1.9,.7,'#e8e8e8',w/2-.6,.95,-d/2+1.2);if(F_.has('kitaplik'))add(1.4,2,.35,'#6a4a32',w/2-2.4,1,-d/2+.25);
 if(F_.has('konsol'))add(.5,.12,.35,'#222',-w/2+.4,.56,.5,false);if(F_.has('saksi')){add(.35,.35,.35,'#a0522d',w/2-.5,.18,d/2-.5);add(.5,.6,.5,'#3a7a3a',w/2-.5,.65,d/2-.5,false);}if(F_.has('tablo'))add(1.2,.8,.05,'#c9a43a',0,1.8,-d/2+.05,false);if(F_.has('yatak'))add(2.1,.25,2.3,'#4a6a9a',w/2-1.4,.62,d/2-2.2,false);}
const HSPOT={tv:[-3.6,0],koltuk:[-2.3,-1.2],buzdolabi:[4.6,-3.3],kitaplik:[3.1,-3.9],konsol:[-4.9,.5]};
function homePrompt(){if(!ROOM||ROOM.T!=='home')return '';for(const k in HSPOT){if(!PL.furn.has(k))continue;const [x,z]=HSPOT[k];if(Math.hypot(x-P.ix,z-P.iz)<1.6)return '<kbd>E</kbd>'+{tv:'Televizyon izle',koltuk:'Koltuğa otur',buzdolabi:'Buzdolabından atıştır',kitaplik:'Kitap oku',konsol:'Oyun oyna'}[k];}return '';}
function homeInteract(){if(!ROOM||ROOM.T!=='home')return false;for(const k in HSPOT){if(!PL.furn.has(k))continue;const [x,z]=HSPOT[k];if(Math.hypot(x-P.ix,z-P.iz)>=1.6)continue;const day=dayI();
  if(k==='tv'){fadeDo('Haberler…',()=>{clockMin+=30;NEED.en=Math.min(100,NEED.en+10);applyTime();});setTimeout(()=>toast('Haber bülteni',pk(['Kentsel dönüşüm tartışmaları sürüyor.','Yarın hava '+WXS[WX.next].n.toLowerCase()+' olacak.','Kuyulu halı saha turnuvası başlıyor!'])),900);}
  else if(k==='koltuk'){NEED.en=Math.min(100,NEED.en+8);toast('Koltuğa gömüldün','Enerji +8');}
  else if(k==='buzdolabi'){if(PH.sent['fr'+day]){toast('Buzdolabı boş','Yarın annen yine doldurur');}else{PH.sent['fr'+day]=1;NEED.hun=Math.min(100,NEED.hun+40);toast('Annenin dolmaları!','Tokluk +40');}}
  else if(k==='kitaplik'){if(PH.sent['bk'+day]){toast('Bugün yeterince okudun','');}else{PH.sent['bk'+day]=1;fadeDo('Kitap okuyorsun…',()=>{clockMin+=45;applyTime();});skXP('ikna',40);}}
  else if(k==='konsol'){fadeDo('Bir maç daha…',()=>{clockMin+=60;NEED.en=Math.max(0,NEED.en-5);applyTime();});setTimeout(()=>toast(pk(['Kazandın!','Kıl payı kaybettin.','Elif\'e yenildin!']),'Moral yerinde'),900);}
  return true;}return false;}
// ---------- dükkân sahiplerine ek seçenekler ----------
function extraKeeperChoices(T_,Sh,ch){
 if(T_==='giyim')ch.unshift({t:'Kıyafetlere bak',go:()=>clothMenu()});if(T_==='mobilya')ch.unshift({t:'Mobilyalara bak',go:()=>furnMenu()});
 if(Sh.type==='restoran')ch.unshift({t:'Masaya otur, yemek ye (₺ 120)',if:()=>money>=120,go:()=>{addMoney(-120);fadeDo('Afiyet olsun…',()=>{NEED.hun=100;NEED.en=Math.min(100,NEED.en+10);clockMin+=30;applyTime();});return[pk(['Afiyet olsun! Tatlıyı da ikram ettik.','Mercimek çorbası, kuru fasulye, pilav… Doydun mu?','Kebabı közde yaptık, bayılacaksın!'])];}},{t:'Paket al (₺ 70)',if:()=>money>=70,go:()=>{addMoney(-70);addItem(Sh.id==='durumcu'?'Dürüm':Sh.id==='pide'?'Pide':Sh.id==='balikci'?'Balık ekmek':'Dürüm');return['Paketin hazır, sıcak sıcak ye!'];}});
 const shift=(lab,pay,xpK,xp,earnK)=>({t:`${lab} (2 saat · ~₺ ${pay})`,if:()=>NEED.en>=25,go:()=>{const tip=Math.round(rrB(0,.35)*pay/10)*10;const tot=Math.round(pay*(xpK==='usta'?skMul('usta',.1):1))+tip;fadeDo('Vardiya…',()=>{clockMin+=120;NEED.en=Math.max(0,NEED.en-22);NEED.hun=Math.max(0,NEED.hun-12);addMoney(tot);JB.earn[earnK]+=tot;skXP(xpK,xp);applyTime();});return[`Eline sağlık! Bugünkü yevmiyen ₺ ${tot}${tip?' (bahşiş dahil)':''}.`];}});
 if(['kose','lezzet','dem','durumcu','pide','balikci'].includes(Sh.id))ch.unshift(shift('Garson olarak çalış',240,'ikna',25,'garson'));
 if(Sh.type==='tamir')ch.unshift(shift('Atölyede çalış',280,'usta',60,'tamir'));
 if(Sh.type==='firin')ch.unshift({t:'Simit tablası al (₺ 100 · 20 simit)',if:()=>money>=100,go:()=>{addMoney(-100);addItem('Satılık simit',20);return['Tablan hazır! Sokakta tanesini 15 liradan satabilirsin. Simiiiit!'];}});}
// ---------- meslekler: taksi ----------
const PASL=[["Kardeşim Çarşı'ya, ama acelem var!"],["Abi bu trafik hiç bitmiyor ya."],["Klimayı açar mısın? Yok mu? Peki camı açalım."],["Şuradan sağa dön, kestirmeden gidelim."],["Oğlum askerde, ona hediye götürüyorum."],["Bu mahallede doğdum büyüdüm, her taşını bilirim."],["Yavaş git kardeşim, midem bulanıyor."]];
function sidewalkSpot(e,side){const s=rrB(10,e.len-10);return edgePos(e,s,1,side*(e.r.w/2+1.1));}
function taxiTick(dt){if(!JB.taxi)return;const c=P.car;const inTaxi=c&&c.type==='taxi'&&c.owned;const F_=JB.fare;
 if(!F_){if(!inTaxi)return;JB.cool=(JB.cool||0)-dt;if(JB.cool>0)return;const e=edgeAround(P.x,P.z,160,420);if(!e||e.len<24)return;const side=rnd()<.5?1:-1;const p=sidewalkSpot(e,side);const m=person({});m.position.set(p.x,.16,p.z);const rushed=rnd()<.3;JB.fare={st:'pickup',m,x:p.x,z:p.z,rushed,name:pk(['Yolcu','Teyze','Amca','Abla','Genç']),comfort:100,dmg0:c.dmg};setWP({x:p.x,z:p.z});sendMsg('trafik','Taksi çağrısı: '+Math.round(Math.hypot(p.x-P.x,p.z-P.z))+' m uzakta bir yolcu bekliyor. Haritada mor işaret.');return;}
 const tt=performance.now()/1000;
 if(F_.st==='pickup'){const u=F_.m.userData;u.armR.rotation.x=-2.6+Math.sin(tt*6)*.3;F_.m.rotation.y=Math.atan2(P.x-F_.x,P.z-F_.z);const d=Math.hypot(P.x-F_.x,P.z-F_.z);if(inTaxi&&d<9&&Math.abs(c.v)<1){scene.remove(F_.m);F_.st='ride';const e=edgeAround(P.x,P.z,350,900);const p=e?sidewalkSpot(e,rnd()<.5?1:-1):{x:PL.home.x,z:PL.home.z};F_.dx=p.x;F_.dz=p.z;F_.t0=tt;F_.dist=Math.hypot(p.x-P.x,p.z-P.z);setWP({x:p.x,z:p.z});F_.dname=DI[dOf(p.x,p.z)].n;toast(F_.name+' bindi',F_.dname+"'na gidiyor"+(F_.rushed?' · acelesi var!':''));F_.talkT=6;}
  else if(d>700){scene.remove(F_.m);JB.fare=null;}return;}
 if(F_.st==='ride'){if(!inTaxi){toast('Yolcu indi','Taksiden çıktın, yolcu başka taksiye bindi');JB.fare=null;return;}
  const kmh=Math.abs(c.v)*KMH,lim=limitAt(c.x,c.z);if(kmh>lim+15&&!F_.rushed)F_.comfort-=dt*6;if(c.dmg>F_.dmg0+.02){F_.comfort-=25;F_.dmg0=c.dmg;toast('Yolcu: "Kardeşim dikkat et!"','');}
  F_.talkT-=dt;if(F_.talkT<=0){F_.talkT=rrB(14,25);toast(F_.name,pk(F_.rushed?[["Abi biraz bas, geç kalıyorum!"],["Hadi hadi, yeşil yandı!"]]:PASL)[0]);}
  const d=Math.hypot(P.x-F_.dx,P.z-F_.dz);if(d<10&&Math.abs(c.v)<1){const time=tt-F_.t0;const base=Math.round(35+F_.dist*.2);let tip=F_.comfort>85?Math.round(base*.15):0;if(F_.rushed&&time<F_.dist/12)tip+=Math.round(base*.25);const tot=base+tip;addMoney(tot);JB.earn.taxi+=tot;skXP('drive',35);skXP('ikna',8);
   const m=person({});m.position.set(F_.dx,.16,F_.dz);setTimeout(()=>scene.remove(m),5000);toast('Yolculuk tamam · ₺ '+tot,tip?'Bahşiş: ₺ '+tip+(F_.comfort>85?' (rahat yolculuk)':''):'Bahşiş yok · yolcu memnun değildi');setWP(null);JB.fare=null;JB.cool=4;}}}
// ---------- kuryelik ----------
function kuryeTick(){if(!JB.kurye||JB.kjob)return;const L=SHOPS.filter(s=>s.type!=='depo'&&s.type!=='ofis').map(s=>[Math.hypot(s.x-P.x,s.z-P.z),s]).filter(a=>a[0]>220&&a[0]<1000);if(!L.length)return;const [d,s]=pk(L);JB.kjob={to:s,pay:Math.round(50+d*.18),item:pk(['paket','yemek siparişi','evrak zarfı','çiçek buketi','ilaç','koli'])};setWP({x:s.x,z:s.z});sendMsg('trafik',`Kurye: ${JB.kjob.item} → ${s.name}. Kapıya teslim · ₺ ${JB.kjob.pay}${P.car&&P.car.type==='moto'?' (+%30 motor bonusu)':''}.`);}
function nearKurye(){const j=JB.kjob;if(!j)return false;return Math.hypot(j.to.x-P.x,j.to.z-P.z)<6&&(!P.car||Math.abs(P.car.v)<1);}
function kuryeDeliver(){const j=JB.kjob;const bonus=P.car&&P.car.type==='moto'?1.3:1;const tot=Math.round(j.pay*bonus);addMoney(tot);JB.earn.kurye+=tot;skXP('drive',15);JB.kjob=null;setWP(null);toast('Teslim edildi · ₺ '+tot,bonus>1?'Motor bonusu dahil':'Sıradaki iş geliyor…');setTimeout(kuryeTick,2500);}
// ---------- simit satma ----------
function simitTalk(p){if(!(BAG['Satılık simit']>0)||p.sit===undefined&&false)return false;say(p.name,[{t:'Simitçi! Ne var ne yok?',ch:[{t:'Taze simit, tanesi 15 lira!',go:()=>{const ok=rnd()<.45+.06*skLvl('ikna');if(!ok)return[pk(['Yok sağ ol, şimdi yedim.','Diyetteyim evladım.','Sonra belki.'])];addItem('Satılık simit',-1);addMoney(15);JB.earn.simit+=15;skXP('ikna',6);return[pk(['Ver bir tane, sıcacık mı?','İki tane olsaydı… neyse bir tane ver.','Çaya iyi gider, ver bakalım!'])];}},{t:'Sohbet et',go:()=>p.lines.map(l=>l)}]}]);return true;}
// ---------- banka, faturalar, emlak ----------
CONTACTS.banka={n:'Kent Bankası',r:'Mobil şube',c:'#1f6f5a'};NAME2ID['Kent Bankası']='banka';
const PROPS=[{id:'d1',n:'Kuyulu 1+1 daire',p:30000,inc:600},{id:'s1',n:'Dereboyu dükkân',p:22000,inc:450},{id:'d2',n:'Yenikent 2+1 daire',p:60000,inc:1300},{id:'w1',n:'Sanayi depo',p:40000,inc:900}];
function weeklyTick(){const wk=Math.floor(dayI()/7);if(dowI()!==0||hourF()<8||BANK.week>=wk)return;BANK.week=wk;let msg=[];
 const bl=[['Elektrik',rr(170,260)],['Su',rr(80,140)],['Doğalgaz',WX.cur==='kar'?rr(320,450):rr(110,260)],['İnternet',150]].map(([n,v])=>({n,v:Math.round(v/5)*5,due:dayI()+3,paid:false}));BANK.bills.push(...bl);msg.push('Yeni faturalar: ₺ '+bl.reduce((a,b)=>a+b.v,0).toLocaleString('tr-TR')+' (son ödeme 3 gün)');
 const inc=BANK.props.reduce((a,id)=>a+(PROPS.find(p=>p.id===id)||{inc:0}).inc,0)+(['zafer','yarim','kurtulus'].includes(S.ending)?700:0);if(inc){BANK.acct+=inc;msg.push('Kira ve işletme geliri: +₺ '+inc.toLocaleString('tr-TR'));}
 const int=Math.round(BANK.acct*.01);if(int>0){BANK.acct+=int;msg.push('Faiz: +₺ '+int);}if(BANK.loan>0){const li=Math.round(BANK.loan*.05);BANK.loan+=li;msg.push('Kredi faizi: ₺ '+li+' (borç ₺ '+BANK.loan.toLocaleString('tr-TR')+')');}
 if(BANK.auto)autoPay();sendMsg('banka',msg.join(' · '));}
function billTick(){for(const b of BANK.bills){if(!b.paid&&!b.late&&dayI()>b.due){b.late=true;b.v=Math.round(b.v*1.1);sendMsg('anne',`Oğlum ${b.n.toLowerCase()} faturası gecikmiş, kapıya ihtar geldi. Bankadan öder misin?`);}}}
function autoPay(){for(const b of BANK.bills){if(!b.paid&&BANK.acct>=b.v){BANK.acct-=b.v;b.paid=true;}}BANK.bills=BANK.bills.filter(b=>!b.paid||dayI()-b.due<7);}
// ---------- telefon uygulamaları ----------
APPS.push(['profile','Profil','#2c6fbb','☺'],['jobs','İşler','#d35400','⚒'],['bank','Banka','#1f6f5a','₺'],['emlak','Emlak','#7a5a3a','⌂']);
function bar(p,col){const i=phEl('i','pbarI');const e=phEl('em','');e.style.width=Math.round(p*100)+'%';e.style.background=col;i.append(e);return i;}
const _rpF=renderPhone;renderPhone=function(){const v=PH.view;if(!['profile','jobs','bank','emlak'].includes(v)){_rpF();return;}const B=$('pBody');B.innerHTML='';$('pTime').textContent=fmtT(clockMin);
 if(v==='profile'){B.append(phHead('Profil'));const c=phEl('div','pcard hi');c.append(phEl('small','','BARIŞ DEMİR'),phEl('div','','İtibar: '+(F.itibar>=3?'Mahallenin sevgilisi':F.itibar>=2?'Sevilen biri':F.itibar>=1?'İyi biri':F.itibar<0?'Hakkında konuşuluyor':'Yeni dönmüş')));B.append(c);
  const n=phEl('div','pcard');n.append(phEl('small','','TOKLUK · '+Math.round(NEED.hun)),bar(NEED.hun/100,'#e0a02a'),phEl('small','','ENERJİ · '+Math.round(NEED.en)),bar(NEED.en/100,'#63b3ff'));const sb=phEl('button','pbtn alt','Atıştır (Y)');sb.onclick=()=>{snack();renderPhone();};n.append(sb);B.append(n);
  B.append(phEl('div','psec','YETENEKLER'));for(const k in SK){const l=skLvl(k);const lo=SKT[l-1],hi=SKT[l]||SKT[SKT.length-1]*1.5;const r=phEl('div','pcard');r.append(phEl('b','',SKN[k]+' · Seviye '+l),bar(l>=5?1:(SK[k]-lo)/(hi-lo),'#8fdc7a'),phEl('small','',{drive:'Araç sürdükçe ve taksi, kurye işleriyle gelişir',stam:'Koştukça gelişir',ikna:'Pazarlık, satış ve okumayla gelişir',usta:'Tamir işleri ve atölye vardiyasıyla gelişir'}[k]));B.append(r);}
  B.append(phEl('div','psec','İSTATİSTİK'));const st=PH.stats;for(const [a,b] of [['Toplam kazanç','₺ '+(st.earn||0).toLocaleString('tr-TR')],['Toplam harcama','₺ '+(st.spend||0).toLocaleString('tr-TR')],['Sevilen hayvan',st.pets||0],['Beslenen kedi',st.fed||0],['Taksi kazancı','₺ '+JB.earn.taxi],['Kurye kazancı','₺ '+JB.earn.kurye]])B.append(phEl('div','prow',a+': '+b));}
 else if(v==='jobs'){B.append(phHead('İşler'));
  const card=(title,desc,btn,act,extra)=>{const c=phEl('div','pcard');c.append(phEl('b','',title),phEl('div','',desc));if(extra)c.append(phEl('small','',extra));if(btn){const b=phEl('button','pbtn'+(btn.alt?' alt':''),btn.t);b.disabled=!!btn.dis;b.onclick=()=>{act();renderPhone();};c.append(b);}B.append(c);};
  const hasTaxi=OWN.some(c=>c.type==='taxi');card('Taksicilik','Kendi taksinle yolcu taşı. Rahat ve hızlı yolculuk bahşiş getirir.',{t:JB.taxi?'Vardiyayı bitir':'Vardiyaya başla',dis:!hasTaxi&&!JB.taxi,alt:JB.taxi},()=>{JB.taxi=!JB.taxi;if(!JB.taxi&&JB.fare){if(JB.fare.m)scene.remove(JB.fare.m);JB.fare=null;setWP(null);}toast(JB.taxi?'Taksi vardiyası başladı':'Vardiya bitti',JB.taxi?'Taksine bin, çağrılar gelecek':'');},hasTaxi?(JB.fare?(JB.fare.st==='pickup'?'Yolcu seni bekliyor':'Yolcu '+JB.fare.dname+"'na gidiyor"):'Kazanç: ₺ '+JB.earn.taxi):'Taksi gerekli · Kent Oto Galeri ₺ 9.000');
  card('Kuryelik','Paketleri kapıya teslim et. Motorla %30 fazla kazanırsın.',{t:JB.kurye?'Kuryeliği bırak':'Kurye ol',alt:JB.kurye},()=>{JB.kurye=!JB.kurye;if(JB.kurye)kuryeTick();else{JB.kjob=null;setWP(null);}},JB.kjob?`Şu an: ${JB.kjob.item} → ${JB.kjob.to.name} · ₺ ${JB.kjob.pay}`:'Kazanç: ₺ '+JB.earn.kurye);
  card('Garsonluk','Köşe Kafe, Lezzet Lokantası, Dem Kafe ve lokantalarda vardiya: içeri gir, sahibiyle konuş.',{t:'Köşe Kafe\'yi işaretle'},()=>{const s=shop('kose');setWP({x:s.x,z:s.z});},'Kazanç: ₺ '+JB.earn.garson);
  card('Tamircilik','Kemal Usta\'da atölye vardiyası ve çekici işleri. Ustalık arttıkça yevmiye artar.',{t:'Kemal Usta\'yı işaretle'},()=>{const s=shop('kemal');setWP({x:s.x,z:s.z});},'Kazanç: ₺ '+JB.earn.tamir);
  card('Simitçilik','Fırından simit tablası al, sokakta insanlara sat (tanesi ₺ 15).',{t:'Taş Fırın\'ı işaretle'},()=>{const s=shop('tasfirin');setWP({x:s.x,z:s.z});},'Elinde: '+(BAG['Satılık simit']||0)+' simit · Kazanç: ₺ '+JB.earn.simit);}
 else if(v==='bank'){B.append(phHead('Kent Bankası'));const c=phEl('div','pcard hi');c.append(phEl('small','','HESAP BAKİYESİ'),phEl('div','pbig','₺ '+BANK.acct.toLocaleString('tr-TR')),phEl('small','','Cebinde: ₺ '+money.toLocaleString('tr-TR')+' · Haftalık faiz %1'));B.append(c);
  const row=phEl('div','prow');for(const [t,f] of [['Yatır 500',()=>{const v=Math.min(500,money);if(v>0){addMoney(-v);BANK.acct+=v;}}],['Tümünü yatır',()=>{const v=money;if(v>0){addMoney(-v);BANK.acct+=v;}}],['Çek 500',()=>{const v=Math.min(500,BANK.acct);if(v>0){BANK.acct-=v;addMoney(v);}}]]){const b=phEl('button','pbtn alt',t);b.onclick=()=>{f();save();renderPhone();};row.append(b);}B.append(row);
  const l=phEl('div','pcard');l.append(phEl('b','','Kredi'),phEl('div','',BANK.loan>0?'Kalan borç: ₺ '+BANK.loan.toLocaleString('tr-TR')+' · haftalık faiz %5':'İhtiyaç kredisi: ₺ 5.000, haftalık %5 faiz. Toplam ₺ 2.000 kazanç geçmişi gerekir.'));
  if(BANK.loan>0){const b=phEl('button','pbtn','Borç öde (hesaptan)');b.onclick=()=>{const v=Math.min(BANK.loan,BANK.acct);BANK.acct-=v;BANK.loan-=v;save();renderPhone();};l.append(b);}else{const b=phEl('button','pbtn','Kredi çek');b.disabled=(PH.stats.earn||0)<2000;b.onclick=()=>{BANK.loan=5000;BANK.acct+=5000;sendMsg('banka','₺ 5.000 kredi hesabına yatırıldı. Haftalık %5 faiz işler.');save();renderPhone();};l.append(b);}B.append(l);
  B.append(phEl('div','psec','FATURALAR'));const ub=BANK.bills.filter(b=>!b.paid);if(!ub.length)B.append(phEl('div','pempty','Ödenmemiş fatura yok. Faturalar her pazartesi gelir.'));
  for(const b of ub){const r=phEl('div','pcard'+(b.late?' warn':''));r.append(phEl('b','',b.n+' · ₺ '+b.v),phEl('small','',b.late?'Gecikmiş! (+%10)':'Son ödeme: '+DOWS[dowI(b.due)]));const bt=phEl('button','pbtn','Öde');bt.disabled=BANK.acct<b.v;bt.onclick=()=>{BANK.acct-=b.v;b.paid=true;save();renderPhone();};r.append(bt);B.append(r);}
  const ap=phEl('button','pbtn'+(BANK.auto?'':' alt'),'Otomatik ödeme: '+(BANK.auto?'açık':'kapalı'));ap.onclick=()=>{BANK.auto=!BANK.auto;if(BANK.auto)autoPay();save();renderPhone();};B.append(ap);}
 else if(v==='emlak'){B.append(phHead('Emlak'));B.append(phEl('div','pcard','Mülk al, haftalık kira geliri her pazartesi banka hesabına yatsın. Ödeme banka hesabından yapılır.'));
  for(const p of PROPS){const own=BANK.props.includes(p.id);const c=phEl('div','pcard'+(own?' hi':''));c.append(phEl('b','',p.n),phEl('div','',own?'Senin · haftalık kira +₺ '+p.inc.toLocaleString('tr-TR'):'₺ '+p.p.toLocaleString('tr-TR')+' · haftalık kira geliri ₺ '+p.inc.toLocaleString('tr-TR')));if(!own){const b=phEl('button','pbtn','Satın al');b.disabled=BANK.acct<p.p;b.onclick=()=>{BANK.acct-=p.p;BANK.props.push(p.id);sendMsg('banka',p.n+' tapusu adına geçti. Hayırlı olsun!');save();renderPhone();};c.append(b);}B.append(c);}
  if(['zafer','yarim','kurtulus'].includes(S.ending))B.append(phEl('div','pcard hi','Demir Oto artık açık: haftalık ₺ 700 işletme geliri.'));}};
// ---------- istemler ----------
function jobPrompt(){if(nearKurye())return '<kbd>E</kbd>Teslim et: '+esc(JB.kjob.item)+' → '+esc(JB.kjob.to.name);return '';}
function jobInteract(){if(nearKurye()){kuryeDeliver();return true;}return false;}
// ---------- ana tik ----------
let eT=0,lastPX=0,lastPZ=0;
function phaseETick(dt){if(!started||paused)return;const mv=Math.hypot(P.x-lastPX,P.z-lastPZ);P.lastMove=(!P.car&&mv>.001)?mv:0;
 if(P.car)SK.drive+=mv/100*2*(mv<5?1:0);else if((keys['shift']||runT)&&mv>.001&&mv<5)SK.stam+=mv/100*3;if(SK.drive>0)skLvlCheck();lastPX=P.x;lastPZ=P.z;
 needTick(dt);poseTick(dt);taxiTick(dt);eT-=dt;if(eT<=0){eT=1;weeklyTick();billTick();if(JB.kurye&&!JB.kjob)kuryeTick();}}
let _lvC={};function skLvlCheck(){for(const k of ['drive','stam']){const l=skLvl(k);if(_lvC[k]&&l>_lvC[k])toast(SKN[k]+' seviye '+l+'!',k==='drive'?'Araç daha hızlı ve çevik':'Daha uzun ve hızlı koşarsın');_lvC[k]=l;}}
function postCityE(){const a=shop('ayakkabi');if(a&&a.lot)a.int='giyim';const n=shop('nalbur');if(n&&n.lot)n.int='mobilya';}

// ================= AŞAMA F: mini oyunlar =================
const MG={on:false,g:null,o:null,W:900,H:560};const mgc=$('mgc'),mx=mgc.getContext('2d');
function openMG(game,o,W,H){unlock();MG.on=true;MG.g=game;MG.o=o||{};MG.W=W;MG.H=H;mgc.width=W;mgc.height=H;$('mg').style.display='flex';$('mgT').textContent=game.title;$('mgMsg').textContent='';$('mgS').textContent='';setButtons([]);clearKeys();game.init(MG.o);}
function closeMG(res){if(!MG.on)return;MG.on=false;$('mg').style.display='none';tryLock();const o=MG.o;MG.g=null;if(o&&o.onEnd)setTimeout(()=>o.onEnd(res),50);}
function setButtons(L){const b=$('mgBar');b.innerHTML='';for(const x of L){const e=document.createElement('button');e.textContent=x.t;if(x.dis)e.disabled=true;e.onclick=ev=>{ev.stopPropagation();x.f();};b.appendChild(e);}}
const mgMsg=t=>$('mgMsg').textContent=t;
function mgPos(e){const r=mgc.getBoundingClientRect();return [(e.clientX-r.left)/r.width*MG.W,(e.clientY-r.top)/r.height*MG.H];}
mgc.addEventListener('pointerdown',e=>{if(!MG.on)return;e.preventDefault();mgc.setPointerCapture(e.pointerId);const [x,y]=mgPos(e);MG.g.down&&MG.g.down(x,y);});
mgc.addEventListener('pointermove',e=>{if(!MG.on)return;const [x,y]=mgPos(e);MG.g.move&&MG.g.move(x,y);});
mgc.addEventListener('pointerup',e=>{if(!MG.on)return;const [x,y]=mgPos(e);MG.g.up&&MG.g.up(x,y);});
$('mgX').addEventListener('click',()=>{if(MG.g&&MG.g.done)closeMG(MG.g.result);else closeMG({quit:true});});
function mgKey(k,e){if(k==='escape'){$('mgX').click();return;}if(MG.g&&MG.g.key)MG.g.key(k,e);}
function mgTick(dt){if(!MG.on)return;MG.g.update&&MG.g.update(dt);MG.g.draw(mx);}
function rrect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
// ---------- TAVLA ----------
const DN=['','yek','dü','se','cihar','beş','şeş'],DD=['','Hep yek','Dubara','Düse','Dört cihar','Dübeş','Düşeş'];
const TV={title:'Tavla'};
TV.init=function(o){this.opp=o.opp||'Hüsnü Amca';this.st={p:new Array(24).fill(0),bar:[0,0],off:[0,0]};const p=this.st.p;p[23]=2;p[12]=5;p[7]=3;p[5]=5;p[0]=-2;p[11]=-5;p[16]=-3;p[18]=-5;this.dice=[];this.sel=null;this.phase='roll';this.done=false;this.anim=[];this.aiT=0;$('mgS').textContent='Sen (beyaz) – '+this.opp+' (siyah)';mgMsg('Zar at! Beyaz taşlarla oynuyorsun, taşlarını sağ alttaki evine topla.');setButtons([{t:'Zar at',f:()=>this.roll()}]);};
const tvOwn=(st,s,i)=>s?st.p[i]<0:st.p[i]>0,tvCnt=(st,s,i)=>s?-st.p[i]:st.p[i];
function tvCanOff(st,s){if(st.bar[s])return false;for(let i=0;i<24;i++){if(tvOwn(st,s,i)&&(s?i<18:i>5))return false;}return true;}
function tvTarget(st,s,from,d){if(from==='B')return s?d-1:24-d;return s?from+d:from-d;}
function tvLegal(st,s,from,d){if(st.bar[s]&&from!=='B')return false;if(from==='B'){if(!st.bar[s])return false;}else if(!tvOwn(st,s,from))return false;const t=tvTarget(st,s,from,d);
 if(t<0||t>23){if(from==='B'||!tvCanOff(st,s))return false;if(s?t===24:t===-1)return true;if(s){for(let j=18;j<from;j++)if(tvOwn(st,1,j))return false;}else{for(let j=from+1;j<6;j++)if(tvOwn(st,0,j))return false;}return true;}
 return s?st.p[t]<2:st.p[t]>-2;}
function tvApply(st,s,from,d){const n={p:st.p.slice(),bar:st.bar.slice(),off:st.off.slice()};const sg=s?-1:1;const t=tvTarget(n,s,from,d);let hit=false;if(from==='B')n.bar[s]--;else n.p[from]-=sg;
 if(t<0||t>23)n.off[s]++;else{if(n.p[t]===-sg){n.p[t]=0;n.bar[1-s]++;hit=true;}n.p[t]+=sg;}return [n,t,hit];}
function tvSeqs(st,s,dice){const out=[];const seen=new Set();const rec=(st,dice,path)=>{let any=false;const tried=new Set();for(let k=0;k<dice.length;k++){const d=dice[k];if(tried.has(d))continue;tried.add(d);const froms=st.bar[s]?['B']:[...Array(24).keys()].filter(i=>tvOwn(st,s,i));for(const f of froms){if(!tvLegal(st,s,f,d))continue;any=true;const [n]=tvApply(st,s,f,d);const rest=dice.slice(0,k).concat(dice.slice(k+1));rec(n,rest,path.concat([{f,d}]));}}if(!any){const key=JSON.stringify(st)+path.length;if(!seen.has(key)){seen.add(key);out.push({path,st});}}};rec(st,dice,[]);
 let max=Math.max(0,...out.map(o=>o.path.length));let L=out.filter(o=>o.path.length===max);if(max===1&&dice.length===2&&dice[0]!==dice[1]){const hi=Math.max(...dice);const H=L.filter(o=>o.path[0].d===hi);if(H.length)L=H;}return L;}
function tvEval(st){let pipP=st.bar[0]*25,pipA=st.bar[1]*25,sc=0;for(let i=0;i<24;i++){const v=st.p[i];if(v>0)pipP+=v*(i+1);if(v<0){pipA+=-v*(24-i);if(v===-1){let threat=0;for(let j=i+1;j<Math.min(24,i+13);j++)if(st.p[j]>0)threat++;if(st.bar[0])threat+=2;sc-=threat?6+threat:1;}if(v<=-2){sc+=2.5;if(i>=18)sc+=3;}}}return pipP-pipA+sc+st.bar[0]*9+st.off[1]*6;}
TV.roll=function(){if(this.phase!=='roll'||this.done)return;const a=1+Math.floor(rnd()*6),b=1+Math.floor(rnd()*6);this.dice=a===b?[a,a,a,a]:[a,b];this.call=a===b?DD[a]:DN[Math.max(a,b)]+' '+DN[Math.min(a,b)];this.phase='move';this.refresh();mgMsg('"'+this.call[0].toUpperCase()+this.call.slice(1)+'!" '+(this.allowed.length&&this.allowed[0].path.length?'Taşını seç, sonra gideceği yere tıkla.':'Oynayacak taş yok.'));setButtons([]);if(!this.allowed[0].path.length)setTimeout(()=>this.aiTurn(),1300);};
TV.refresh=function(){this.allowed=tvSeqs(this.st,0,this.dice);};
TV.firsts=function(from){const R=[];for(const o of this.allowed){const m=o.path[0];if(m&&m.f===from&&!R.some(r=>r.d===m.d))R.push(m);}return R;};
TV.down=function(x,y){if(this.done){return;}if(this.phase!=='move')return;const hit=this.hitTest(x,y);if(hit==null)return;
 if(this.sel!=null){const opts=this.firsts(this.sel);for(const m of opts){const t=tvTarget(this.st,0,m.f,m.d);const tt=(t<0)?'OFF':t;if(tt===hit){this.doMove(m);return;}}}
 if(hit==='B'&&this.st.bar[0]){this.sel='B';return;}if(typeof hit==='number'&&this.st.p[hit]>0&&this.firsts(hit).length){this.sel=hit;return;}this.sel=null;};
TV.doMove=function(m){const [n,t,hit]=tvApply(this.st,0,m.f,m.d);this.st=n;this.dice.splice(this.dice.indexOf(m.d),1);this.sel=null;if(hit)mgMsg(pk(['Kırdın! '+this.opp+': "Vay vay, genç adam!"','Taş kırıldı! "Hele hele…"']));if(this.st.off[0]===15)return this.finish(0);this.refresh();if(!this.dice.length||!this.allowed[0].path.length){setTimeout(()=>this.aiTurn(),700);this.phase='wait';}};
TV.aiTurn=function(){if(this.done)return;const a=1+Math.floor(rnd()*6),b=1+Math.floor(rnd()*6);const dice=a===b?[a,a,a,a]:[a,b];this.dice=dice.slice();const call=a===b?DD[a]:DN[Math.max(a,b)]+' '+DN[Math.min(a,b)];const L=tvSeqs(this.st,1,dice);let best=L[0],bs=-1e9;for(const o of L){const v=tvEval(o.st)+rnd()*1.5;if(v>bs){bs=v;best=o;}}
 mgMsg(this.opp+': "'+call[0].toUpperCase()+call.slice(1)+'!"');this.phase='ai';const steps=best.path.slice();const go=()=>{if(this.done)return;if(!steps.length){this.dice=[];this.phase='roll';setButtons([{t:'Zar at',f:()=>this.roll()}]);mgMsg(this.opp+' oynadı. Sıra sende, zar at.');return;}const m=steps.shift();const [n,t,hit]=tvApply(this.st,1,m.f,m.d);this.st=n;this.dice.splice(this.dice.indexOf(m.d),1);if(hit)mgMsg(this.opp+': '+pk(['"Kırdım seni evlat!"','"Bu taş benim!"','"Tavla sabır ister."']));if(this.st.off[1]===15)return this.finish(1);setTimeout(go,480);};setTimeout(go,650);};
function mgMsgLast(){return $('mgMsg').textContent;}
TV.finish=function(w){this.done=true;const mars=this.st.off[1-w]===0;this.result={win:w===0,mars};setButtons([{t:'Kapat',f:()=>closeMG(this.result)}]);mgMsg(w===0?(mars?'MARS! '+this.opp+' hiç taş toplayamadı! ':'Kazandın! ')+this.opp+': "Helal olsun, babana çekmişsin."':this.opp+' kazandı'+(mars?', üstelik mars!':'.')+' "Bir dahakine evlat, çay benden."');};
TV.geo=function(){const W=MG.W,H=MG.H,m=18,offW=54,barW=40;const pw=(W-2*m-barW-offW)/12;return {W,H,m,offW,barW,pw,ph:H*.4};};
TV.ptX=function(i){const g=this.geo();let col,top;if(i>=12){col=i-12;top=true;}else{col=11-i;top=false;}let x=g.m+col*g.pw;if(col>=6)x+=g.barW;return [x,top];};
TV.hitTest=function(x,y){const g=this.geo();const bx=g.m+6*g.pw;if(x>bx&&x<bx+g.barW)return 'B';if(x>g.W-g.m-g.offW)return 'OFF';for(let i=0;i<24;i++){const [px,top]=this.ptX(i);if(x>=px&&x<px+g.pw&&(top?y<g.H/2:y>g.H/2))return i;}return null;};
TV.draw=function(c){const g=this.geo(),W=g.W,H=g.H;c.fillStyle='#5a3a22';c.fillRect(0,0,W,H);c.fillStyle='#c9a26b';c.fillRect(g.m,g.m,W-2*g.m-g.offW,H-2*g.m);const bx=g.m+6*g.pw;c.fillStyle='#5a3a22';c.fillRect(bx,g.m,g.barW,H-2*g.m);c.fillStyle='#3e2716';c.fillRect(W-g.m-g.offW+6,g.m,g.offW-6,H-2*g.m);
 const tgts=new Set();if(this.sel!=null)for(const m of this.firsts(this.sel)){const t=tvTarget(this.st,0,m.f,m.d);tgts.add(t<0?'OFF':t);}
 for(let i=0;i<24;i++){const [x,top]=this.ptX(i);const y0=top?g.m:H-g.m,y1=top?g.m+g.ph:H-g.m-g.ph;c.fillStyle=i%2?'#7a2a1e':'#efe3c4';if(tgts.has(i))c.fillStyle='#6fbf5a';c.beginPath();c.moveTo(x,y0);c.lineTo(x+g.pw,y0);c.lineTo(x+g.pw/2,y1);c.closePath();c.fill();
  c.fillStyle='rgba(0,0,0,.35)';c.font='11px sans-serif';c.textAlign='center';c.fillText(String(i+1),x+g.pw/2,top?g.m-4+12+g.ph+12:H-g.m-g.ph-6);
  const v=this.st.p[i];const n=Math.abs(v);const r=Math.min(g.pw*.46,20);const step=n>5?(g.ph-r*2)/(n-1):r*2;for(let k=0;k<n;k++){const cy=top?g.m+r+k*step:H-g.m-r-k*step;this.chk(c,x+g.pw/2,cy,r,v>0,this.sel===i&&k===n-1);}}
 const r=18;for(let k=0;k<this.st.bar[0];k++)this.chk(c,bx+g.barW/2,H/2+30+k*16,r,true,this.sel==='B');for(let k=0;k<this.st.bar[1];k++)this.chk(c,bx+g.barW/2,H/2-30-k*16,r,false);
 if(tgts.has('OFF')){c.fillStyle='rgba(111,191,90,.6)';c.fillRect(W-g.m-g.offW+6,H/2,g.offW-6,H/2-g.m);}
 for(let k=0;k<this.st.off[0];k++){c.fillStyle='#f4efe4';c.fillRect(W-g.m-g.offW+10,H-g.m-8-k*12,g.offW-14,9);}for(let k=0;k<this.st.off[1];k++){c.fillStyle='#1c1c1c';c.fillRect(W-g.m-g.offW+10,g.m+k*12,g.offW-14,9);}
 const dx=g.m+9*g.pw+g.barW-20;this.dice.forEach((d,i)=>this.die(c,dx+i*46-(this.dice.length*23),H/2-20,d,this.phase==='ai'));};
TV.chk=function(c,x,y,r,white,sel){c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=white?'#f6f1e6':'#1d1d1d';c.fill();c.lineWidth=sel?4:2;c.strokeStyle=sel?'#f2b134':white?'#b9ab90':'#555';c.stroke();c.beginPath();c.arc(x,y,r*.6,0,7);c.strokeStyle=white?'#d8ccb4':'#333';c.lineWidth=1.5;c.stroke();};
TV.die=function(c,x,y,d,dark){rrect(c,x,y,40,40,7);c.fillStyle=dark?'#2a2a2a':'#fbfaf6';c.fill();c.strokeStyle='#888';c.lineWidth=1;c.stroke();c.fillStyle=dark?'#f4f4f4':'#1a1a1a';const P={1:[[20,20]],2:[[11,11],[29,29]],3:[[10,10],[20,20],[30,30]],4:[[11,11],[29,11],[11,29],[29,29]],5:[[11,11],[29,11],[20,20],[11,29],[29,29]],6:[[11,10],[29,10],[11,20],[29,20],[11,30],[29,30]]}[d];for(const [px,py] of P){c.beginPath();c.arc(x+px,y+py,3.6,0,7);c.fill();}};

// ---------- OKEY ----------
const OKC=['#c0392b','#1f1f1f','#2c6fbb','#d4a017'],OKN=['Kırmızı','Siyah','Mavi','Sarı'];
const OK={title:'Okey'};
OK.init=function(o){this.opps=o.opps||['Hüsnü Amca','Cengo','Emekli Rıfat'];let id=0;const T=[];for(let c=0;c<4;c++)for(let n=1;n<=13;n++)for(let k=0;k<2;k++)T.push({c,n,id:id++});T.push({fake:true,id:id++},{fake:true,id:id++});for(let i=T.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[T[i],T[j]]=[T[j],T[i]];}
 let ind;do{ind=T.pop();if(ind.fake)T.unshift(ind);}while(ind.fake);this.ind=ind;this.okey={c:ind.c,n:ind.n%13+1};
 this.hands=[T.splice(0,15),T.splice(0,14),T.splice(0,14),T.splice(0,14)];this.pile=T;this.disc=[[],[],[],[]];this.turn=0;this.drawn=true;this.sel=null;this.done=false;this.sortRun();$('mgS').textContent='Okey: '+OKN[this.okey.c]+' '+this.okey.n;mgMsg('İlk sen başlıyorsun: 15 taşın var, bir taş seç ve at. Elini seri (aynı renk sıralı) ve per (aynı sayı farklı renk) gruplarına ayır.');this.btns();};
OK.btns=function(){setButtons([{t:'Seriye diz',f:()=>this.sortRun()},{t:'Sayıya diz',f:()=>this.sortSet()},{t:'Taşı at',f:()=>this.discard(),dis:this.turn!==0||!this.drawn},{t:'Okey bitir',f:()=>this.finishTry(),dis:this.turn!==0||!this.drawn}]);};
const okJ=(t,ok)=>!t.fake&&t.c===ok.c&&t.n===ok.n,okN=(t,ok)=>t.fake?{c:ok.c,n:ok.n}:{c:t.c,n:t.n};
OK.sortRun=function(){const ok=this.okey;this.hands[0].sort((a,b)=>(okJ(a,ok)-okJ(b,ok))||(okN(a,ok).c-okN(b,ok).c)||(okN(a,ok).n-okN(b,ok).n));};
OK.sortSet=function(){const ok=this.okey;this.hands[0].sort((a,b)=>(okJ(a,ok)-okJ(b,ok))||(okN(a,ok).n-okN(b,ok).n)||(okN(a,ok).c-okN(b,ok).c));};
function okWin(hand,ok){let J=0;const L=[];for(const t of hand){if(okJ(t,ok))J++;else L.push(okN(t,ok));}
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
function okScore(t,hand,ok){if(okJ(t,ok))return 99;const a=okN(t,ok);let s=0;for(const u of hand){if(u===t)continue;if(okJ(u,ok))continue;const b=okN(u,ok);if(b.n===a.n&&b.c!==a.c)s+=2;if(b.c===a.c){const d=Math.abs(b.n-a.n);if(d===1)s+=2.2;else if(d===2)s+=1;else if(d===0)s+=.6;}}return s;}
OK.discard=function(){if(this.turn!==0||!this.drawn||this.sel==null||this.done){if(this.sel==null)mgMsg('Önce atacağın taşa tıkla.');return;}const t=this.hands[0].splice(this.sel,1)[0];this.disc[0].push(t);this.sel=null;this.drawn=false;this.next();};
OK.finishTry=function(){if(this.sel==null){mgMsg('Bitirmek için atacağın son taşı seç, sonra "Okey bitir".');return;}const h=this.hands[0].filter((_,i)=>i!==this.sel);const w=okWin(h,this.okey);if(w){this.end(0,w);}else mgMsg('Eliniz henüz bitmiyor. Tüm taşlar seri ya da per olmalı.');};
OK.next=function(){this.turn=(this.turn+1)%4;this.btns();if(this.turn===0){mgMsg('Sıra sende: ortadaki desteden çek ya da soldaki rakibin attığı taşı al.');return;}setTimeout(()=>this.aiPlay(),650);};
OK.aiPlay=function(){if(this.done)return;const i=this.turn,h=this.hands[i],ok=this.okey;const left=(i+3)%4;const ld=this.disc[left];const top=ld[ld.length-1];
 let took=false;if(top&&(okJ(top,ok)||okScore(top,h,ok)>=3.5)){h.push(ld.pop());took=true;}else{if(!this.pile.length)return this.end(-1);h.push(this.pile.pop());}
 for(let k=0;k<h.length;k++){const h2=h.filter((_,x)=>x!==k);if(okWin(h2,ok)){this.disc[i].push(h[k]);this.hands[i]=h2;return this.end(i,'seri');}}
 let mi=0,ms=1e9;h.forEach((t,k)=>{const s=okScore(t,h,ok)+rnd()*.4;if(s<ms){ms=s;mi=k;}});this.disc[i].push(h.splice(mi,1)[0]);mgMsg(this.opps[i-1]+(took?' yerden aldı.':' desteden çekti.'));this.next();};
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
// ---------- BİLARDO ----------
const BL={title:'Bilardo'};const BCOL=['#f4f4f4','#e8c51a','#1f4fb0','#c0392b','#6a2a8a','#e67e22','#1f8a4c','#7a1f1f','#111111'];
BL.init=function(o){this.opp=o.opp||'Cengo';const W=900,H=480;this.r=11;this.X0=34;this.Y0=34;this.X1=W-34;this.Y1=H-34;this.pk=[[this.X0,this.Y0],[W/2,this.Y0-4],[this.X1,this.Y0],[this.X0,this.Y1],[W/2,this.Y1+4],[this.X1,this.Y1]];
 this.b=[{n:0,x:240,y:H/2,vx:0,vy:0,in:false}];const order=[1,9,2,10,8,3,11,4,12,5,13,6,14,7,15];let k=0;for(let row=0;row<5;row++)for(let i=0;i<=row;i++){this.b.push({n:order[k++],x:620+row*this.r*1.75,y:H/2+(i-row/2)*this.r*2.02,vx:0,vy:0,in:false});}
 this.turn=0;this.grp=[null,null];this.state='aim';this.aim=0;this.power=0;this.charge=false;this.done=false;$('mgS').textContent='Sen – '+this.opp;mgMsg('Fareyle nişan al, basılı tut ve gücü ayarlayıp bırak. Önce kendi grubundaki topları (düz ya da çizgili) sok, en son 8 numarayı.');};
BL.move=function(x,y){if(this.turn!==0||this.state!=='aim')return;const c=this.b[0];this.aim=Math.atan2(y-c.y,x-c.x);};
BL.down=function(x,y){if(this.done||this.turn!==0||this.state!=='aim')return;this.move(x,y);this.charge=true;this.ct=0;};
BL.up=function(){if(!this.charge)return;this.charge=false;this.shoot(this.aim,Math.max(.08,this.power));};
BL.key=function(k){if(k===' '&&this.turn===0&&this.state==='aim'){if(!this.charge){this.charge=true;this.ct=0;}else{this.charge=false;this.shoot(this.aim,Math.max(.08,this.power));}}if(k==='a'||k==='arrowleft')this.aim-=.03;if(k==='d'||k==='arrowright')this.aim+=.03;};
BL.shoot=function(a,p){const c=this.b[0];const sp=p*1500;c.vx=Math.cos(a)*sp;c.vy=Math.sin(a)*sp;this.state='move';this.first=null;this.potted=[];if(AC)tone('sine',300,AC.currentTime,.002,.15,.05,SFXB,150);};
BL.update=function(dt){if(this.charge){this.ct+=dt;this.power=(1-Math.cos(this.ct*2.6))/2;}if(this.state!=='move')return;const r=this.r,S=8;const h=Math.min(dt,.03)/S;let moving=false;
 for(let s=0;s<S;s++){for(const b of this.b){if(b.in)continue;b.x+=b.vx*h;b.y+=b.vy*h;const f=Math.exp(-1.6*h);b.vx*=f;b.vy*=f;if(Math.hypot(b.vx,b.vy)<9){b.vx=b.vy=0;}
   for(const [px,py] of this.pk){if(Math.hypot(b.x-px,b.y-py)<(px===450?18:21)){b.in=true;b.vx=b.vy=0;this.potted.push(b.n);if(AC)tone('sine',180,AC.currentTime,.003,.12,.15,SFXB,90);break;}}if(b.in)continue;
   if(b.x<this.X0+r){b.x=this.X0+r;b.vx=-b.vx*.82;}if(b.x>this.X1-r){b.x=this.X1-r;b.vx=-b.vx*.82;}if(b.y<this.Y0+r){b.y=this.Y0+r;b.vy=-b.vy*.82;}if(b.y>this.Y1-r){b.y=this.Y1-r;b.vy=-b.vy*.82;}}
  for(let i=0;i<this.b.length;i++){const a=this.b[i];if(a.in)continue;for(let j=i+1;j<this.b.length;j++){const c=this.b[j];if(c.in)continue;const dx=c.x-a.x,dy=c.y-a.y,d=Math.hypot(dx,dy);if(d<2*r&&d>0){const nx=dx/d,ny=dy/d;const ov=2*r-d;a.x-=nx*ov/2;a.y-=ny*ov/2;c.x+=nx*ov/2;c.y+=ny*ov/2;const rv=(a.vx-c.vx)*nx+(a.vy-c.vy)*ny;if(rv>0){a.vx-=rv*nx*.98;a.vy-=rv*ny*.98;c.vx+=rv*nx*.98;c.vy+=rv*ny*.98;if(this.first==null&&(a.n===0||c.n===0))this.first=a.n===0?c.n:a.n;if(AC&&rv>60)tone('sine',1400,AC.currentTime,.001,Math.min(.1,rv/4000),.03,SFXB);}}}}}
 for(const b of this.b)if(!b.in&&(b.vx||b.vy))moving=true;if(!moving)this.resolve();};
const blGrp=n=>n===0||n===8?null:n<8?'düz':'çizgili';
BL.resolve=function(){const t=this.turn,me=this.grp[t];let foul=false,keep=false,why='';const cueIn=this.potted.includes(0);if(cueIn){foul=true;why='Beyaz top deliğe gitti, faul!';}else if(this.first==null){foul=true;why='Hiçbir topa değmedi, faul!';}else if(me&&blGrp(this.first)!==me&&!(this.first===8&&this.cleared(t))){foul=true;why='Önce kendi grubuna vurmalıydı, faul!';}
 const objs=this.potted.filter(n=>n!==0&&n!==8);if(!me&&objs.length&&!foul){this.grp[t]=blGrp(objs[0]);this.grp[1-t]=this.grp[t]==='düz'?'çizgili':'düz';}
 if(this.potted.includes(8)){const win=!foul&&this.cleared(t,true);return this.end(win?t:1-t,win?'8 numarayı soktu!':'8 numara erken gitti!');}
 if(!foul&&objs.some(n=>blGrp(n)===this.grp[t]))keep=true;if(cueIn){const c=this.b[0];c.in=false;c.x=240;c.y=240;c.vx=c.vy=0;}
 if(!keep)this.turn=1-t;this.state='aim';const nm=this.turn===0?'Sen':this.opp;mgMsg((why?why+' ':'')+(keep?'Bir top daha soktu, sıra yine '+(t===0?'sende':this.opp+'\'da')+'.':'Sıra: '+nm+'.')+(this.grp[0]?' (Senin grubun: '+this.grp[0]+')':''));if(this.turn===1)setTimeout(()=>this.ai(),900);};
BL.cleared=function(t,after){const g=this.grp[t];if(!g)return false;return this.b.every(b=>b.n===0||b.n===8||blGrp(b.n)!==g||b.in);};
BL.ai=function(){if(this.done)return;const c=this.b[0],r=this.r,g=this.grp[1];const tg=this.b.filter(b=>!b.in&&b.n!==0&&(g?(blGrp(b.n)===g||(b.n===8&&this.cleared(1))):b.n!==8));let best=null,bs=-1e9;
 const clear=(ax,ay,bx,by,ign)=>{for(const o of this.b){if(o.in||ign.includes(o))continue;const dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy);const t=Math.max(0,Math.min(1,((o.x-ax)*dx+(o.y-ay)*dy)/(L*L)));if(Math.hypot(ax+dx*t-o.x,ay+dy*t-o.y)<2*r)return false;}return true;};
 for(const b of tg)for(const [px,py] of this.pk){const dx=px-b.x,dy=py-b.y,L=Math.hypot(dx,dy);const gx=b.x-dx/L*2*r,gy=b.y-dy/L*2*r;const ax=gx-c.x,ay=gy-c.y,AL=Math.hypot(ax,ay);const cut=(ax*dx+ay*dy)/(AL*L);if(cut<.25)continue;const ok=clear(c.x,c.y,gx,gy,[c,b])&&clear(b.x,b.y,px,py,[b]);const sc=cut*3-(AL+L)/700+(ok?2:-3);if(sc>bs){bs=sc;best={a:Math.atan2(ay,ax),p:Math.min(.95,.25+(AL+L)/1400)};}}
 if(!best){const b=tg[0]||this.b.find(b=>!b.in&&b.n!==0);best={a:Math.atan2(b.y-c.y,b.x-c.x),p:.45};}this.aim=best.a;mgMsg(this.opp+' nişan alıyor…');setTimeout(()=>this.shoot(best.a+rrB(-.025,.025),best.p),700);};
BL.end=function(w,why){this.done=true;this.result={win:w===0};setButtons([{t:'Kapat',f:()=>closeMG(this.result)}]);mgMsg(why+' '+(w===0?'Kazandın! '+this.opp+': "Kanka bilardoda da mı yenildim?"':this.opp+' kazandı: "Hadi kanka, bir el daha!"'));};
BL.draw=function(c){const W=MG.W,H=MG.H;c.fillStyle='#5a3418';rrect(c,0,0,W,H,22);c.fill();c.fillStyle='#1f7a45';c.fillRect(this.X0-6,this.Y0-6,this.X1-this.X0+12,this.Y1-this.Y0+12);c.fillStyle='#238a4e';c.fillRect(this.X0,this.Y0,this.X1-this.X0,this.Y1-this.Y0);
 for(const [px,py] of this.pk){c.beginPath();c.arc(px,py,px===450?17:20,0,7);c.fillStyle='#0c0c0c';c.fill();}c.strokeStyle='rgba(255,255,255,.15)';c.beginPath();c.moveTo(240,this.Y0);c.lineTo(240,this.Y1);c.stroke();
 const cb=this.b[0];if(this.state==='aim'&&!cb.in&&!this.done){const ca=Math.cos(this.aim),sa=Math.sin(this.aim);if(this.turn===0){c.setLineDash([6,6]);c.strokeStyle='rgba(255,255,255,.55)';c.beginPath();c.moveTo(cb.x,cb.y);c.lineTo(cb.x+ca*420,cb.y+sa*420);c.stroke();c.setLineDash([]);}
  const back=14+this.power*60;c.strokeStyle='#d9b77a';c.lineWidth=7;c.beginPath();c.moveTo(cb.x-ca*back,cb.y-sa*back);c.lineTo(cb.x-ca*(back+300),cb.y-sa*(back+300));c.stroke();c.lineWidth=1;}
 for(const b of this.b){if(b.in)continue;c.beginPath();c.arc(b.x,b.y,this.r,0,7);const col=b.n===0?'#f8f8f2':BCOL[b.n>8?b.n-8:b.n];c.fillStyle=b.n>8?'#f8f8f2':col;c.fill();if(b.n>8){c.save();c.beginPath();c.arc(b.x,b.y,this.r,0,7);c.clip();c.fillStyle=col;c.fillRect(b.x-this.r,b.y-this.r*.55,this.r*2,this.r*1.1);c.restore();}
  if(b.n){c.beginPath();c.arc(b.x,b.y,this.r*.48,0,7);c.fillStyle='#fff';c.fill();c.fillStyle='#111';c.font='bold 9px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(b.n,b.x,b.y+.5);}c.beginPath();c.arc(b.x-3,b.y-4,3,0,7);c.fillStyle='rgba(255,255,255,.5)';c.fill();}
 if(this.charge){c.fillStyle='rgba(0,0,0,.5)';c.fillRect(W/2-100,H-26,200,14);c.fillStyle=this.power>.8?'#e74c3c':'#f2b134';c.fillRect(W/2-100,H-26,200*this.power,14);}
 const pr=(t,x)=>{const g=this.grp[t];c.fillStyle='#fff';c.font='bold 13px sans-serif';c.textAlign=x<W/2?'left':'right';c.fillText((t?this.opp:'Sen')+(g?' · '+g:'')+(this.turn===t?' ◀':''),x,22);};pr(0,40);pr(1,W-40);};
// ---------- LANGIRT ----------
const LG={title:'Langırt'};
LG.init=function(o){this.opp=o.opp||'Genç';const W=800,H=460;this.X0=40;this.X1=760;this.Y0=40;this.Y1=420;this.cy=230;this.gy=[180,280];
 this.rods=[[80,1,0],[180,2,0],[220,3,1],[380,5,0],[420,5,1],[580,3,0],[620,2,1],[720,1,1]].map(([x,n,t])=>({x,n,t,o:0,sp:n===1?0:n===2?120:n===3?110:70,kick:0}));this.ball={x:400,y:230,vx:rrB(-120,120),vy:rrB(-80,80)};this.sc=[0,0];this.target=0;this.done=false;this.ky=0;$('mgS').textContent='Sen (kırmızı) 0 – 0 '+this.opp+' (mavi)';mgMsg('Fareyle çubukları yukarı aşağı oynat, tıklayarak (ya da boşlukla) vuruş yap. 5 golü atan kazanır.');};
LG.lim=r=>(230-40-(r.n-1)/2*r.sp-16);
LG.move=function(x,y){this.target=y-this.cy;};LG.down=function(x,y){this.move(x,y);this.kickAll(0);};LG.key=function(k){if(k===' ')this.kickAll(0);if(k==='w'||k==='arrowup')this.target-=30;if(k==='s'||k==='arrowdown')this.target+=30;};
LG.kickAll=function(t){for(const r of this.rods)if(r.t===t&&r.kick<=0)r.kick=.24;};
LG.men=function(r){const L=[];for(let i=0;i<r.n;i++)L.push(this.cy+r.o+(i-(r.n-1)/2)*r.sp);return L;};
LG.update=function(dt){if(this.done)return;dt=Math.min(dt,.033);const b=this.ball;
 for(const r of this.rods){const lim=LG.lim(r);let want;if(r.t===0)want=this.target;else{const ms=this.men(r);let best=0,bd=1e9;ms.forEach((m,i)=>{const d=Math.abs(m-b.y);if(d<bd){bd=d;best=i;}});want=r.o+(b.y-ms[best])*.9;}want=Math.max(-lim,Math.min(lim,want));const max=(r.t===0?900:330)*dt;r.o+=Math.max(-max,Math.min(max,want-r.o));r.kick-=dt;
  if(r.t===1&&r.kick<=0){const ms=this.men(r);if(Math.abs(b.x-r.x)<36&&b.x>r.x-6&&ms.some(m=>Math.abs(m-b.y)<22))r.kick=.24;}}
 const S=4,h=dt/S;for(let s=0;s<S;s++){b.x+=b.vx*h;b.y+=b.vy*h;const f=Math.exp(-.35*h);b.vx*=f;b.vy*=f;
  if(b.y<this.Y0+9){b.y=this.Y0+9;b.vy=Math.abs(b.vy)*.9;}if(b.y>this.Y1-9){b.y=this.Y1-9;b.vy=-Math.abs(b.vy)*.9;}
  if(b.x<this.X0+9){if(b.y>this.gy[0]&&b.y<this.gy[1])return this.goal(1);b.x=this.X0+9;b.vx=Math.abs(b.vx)*.9;}if(b.x>this.X1-9){if(b.y>this.gy[0]&&b.y<this.gy[1])return this.goal(0);b.x=this.X1-9;b.vx=-Math.abs(b.vx)*.9;}
  for(const r of this.rods){for(const my of this.men(r)){if(Math.abs(b.x-r.x)<7+9&&Math.abs(b.y-my)<12+9){const dir=r.t===0?1:-1;if(r.kick>0){b.vx=dir*rrB(650,820);b.vy=(b.y-my)*16+rrB(-60,60);if(AC)tone('sine',220,AC.currentTime,.002,.15,.05,SFXB,110);}else{b.vx=-b.vx*.7||dir*60;b.vy+=(b.y-my)*3;}b.x=r.x+Math.sign(b.x-r.x||dir)*(16+.5);}}}}
 if(Math.hypot(b.vx,b.vy)<25){b.vx+=rrB(-30,30);b.vy+=rrB(-30,30);}};
LG.goal=function(t){this.sc[t]++;$('mgS').textContent='Sen (kırmızı) '+this.sc[0]+' – '+this.sc[1]+' '+this.opp+' (mavi)';if(AC)cheer&&cheer();mgMsg(t===0?pk(['GOOOL! Köşeye!','Gol! Rakip bakakaldı!']):this.opp+': "Gol! Hadi bakalım!"');const b=this.ball;b.x=400;b.y=230;b.vx=(t===0?-1:1)*rrB(80,140);b.vy=rrB(-80,80);if(this.sc[t]>=5){this.done=true;this.result={win:t===0};setButtons([{t:'Kapat',f:()=>closeMG(this.result)}]);mgMsg(t===0?'Kazandın '+this.sc[0]+'–'+this.sc[1]+'! '+this.opp+': "Rövanş istiyorum!"':this.opp+' kazandı '+this.sc[1]+'–'+this.sc[0]+'. "Antrenman yap, gel!"');}};
LG.draw=function(c){const W=MG.W,H=MG.H;c.fillStyle='#3a2a1c';rrect(c,0,0,W,H,18);c.fill();c.fillStyle='#2f8a4a';c.fillRect(this.X0,this.Y0,this.X1-this.X0,this.Y1-this.Y0);c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=2;c.strokeRect(this.X0,this.Y0,this.X1-this.X0,this.Y1-this.Y0);c.beginPath();c.moveTo(W/2,this.Y0);c.lineTo(W/2,this.Y1);c.stroke();c.beginPath();c.arc(W/2,this.cy,48,0,7);c.stroke();
 c.fillStyle='#111';c.fillRect(this.X0-10,this.gy[0],10,this.gy[1]-this.gy[0]);c.fillRect(this.X1,this.gy[0],10,this.gy[1]-this.gy[0]);
 for(const r of this.rods){c.fillStyle='#c9ccd0';c.fillRect(r.x-2,8,4,H-16);for(const my of this.men(r)){const k=r.kick>0?(r.t===0?6:-6):0;c.fillStyle=r.t===0?'#c0392b':'#1f4e9a';rrect(c,r.x-7+k,my-12,14,24,4);c.fill();c.fillStyle='#e8c9a0';c.beginPath();c.arc(r.x+k*.3,my,5,0,7);c.fill();}}
 const b=this.ball;c.beginPath();c.arc(b.x,b.y,9,0,7);c.fillStyle='#f8f8f2';c.fill();c.strokeStyle='#999';c.lineWidth=1;c.stroke();};

// ---------- İLİŞKİLER ----------
const REL={anne:40,elif:40,ali:15,husnu:15,cengo:20,sukru:10,yasar:10,kemal:15,deniz:10,gulsum:10};const F_SQ={};
const relFlag=id=>({cengo:(F.cengo||0)*8,deniz:(F.deniz||0)*8,elif:(F.elif||0)*8,husnu:F.hastane?15:0,sukru:S.sig&&S.sig.sukru?5:0,yasar:S.sig&&S.sig.yasar?5:0,gulsum:S.sig&&S.sig.gulsum?8:0,kemal:S.sig&&S.sig.kemal?5:0}[id]||0)+(F.itibar||0)*2;
const relOf=id=>Math.max(0,Math.min(100,(REL[id]||0)+relFlag(id)));
const relLv=v=>v>=75?'Can dostu':v>=50?'Yakın dost':v>=25?'Dost':'Tanıdık';
function relAdd(id,v){if(REL[id]==null)return;const b=relOf(id);REL[id]+=v;const a=relOf(id);if(Math.floor(a/25)>Math.floor(b/25)){toast((CONTACTS[id]||{n:id}).n+': '+relLv(a),a>=50&&SQDEF[id]&&!SQ.done.has(id)?'Sana özel bir derdi var, konuş':'Aranız daha iyi');}}
const LIKES={cengo:['Çikolata','Dürüm','Pide'],deniz:['Çiçek buketi','Latte','Limonata'],husnu:['Türk kahvesi','Simit','Çay'],kemal:['Çay','Simit','Poğaça'],sukru:['Çikolata','Kolonya'],yasar:['Kolonya','Türk kahvesi'],gulsum:['Çiçek buketi','Kolonya','Beyaz peynir'],ali:['Çikolata','Bayram şekeri','Simit'],elif:['Çikolata','Çiçek buketi'],anne:['Çiçek buketi','Kolonya']};
const GIFTABLE=n=>!!(EDIBLE[n]||['Çiçek buketi','Kolonya','Hediyelik'].includes(n));
function relTalk(n,line){const id=n.id,day=dayI();if(REL[id]==null){say(n.name,[line]);return;}if(!PH.sent['rt'+id+day]){PH.sent['rt'+id+day]=1;relAdd(id,2);}
 // yan görev adımı?
 if(SQ.active&&sqTalk(id))return;
 const ch=[];const gifts=Object.keys(BAG).filter(k=>BAG[k]>0&&GIFTABLE(k));
 if(gifts.length)ch.push({t:'Hediye ver',go:()=>[{t:'Ne vereceksin?',ch:gifts.slice(0,7).map(g=>({t:g,go:()=>{addItem(g,-1);const lk=(LIKES[id]||[]).includes(g);relAdd(id,lk?9:4);return[lk?pk(['Ooo! En sevdiğim, nereden bildin?','Bayıldım, sağ ol evladım!','Vay be, tam da canım çekiyordu!']):pk(['Sağ ol, ne gerek vardı.','Teşekkür ederim, düşünmen yeter.'])];}})).concat([{t:'Vazgeç',go:()=>[]}])}]});
 if(id==='husnu')ch.push({t:'Tavla atalım mı Amca?',go:()=>{startGame('tavla','Hüsnü Amca',id);return[];}},{t:'Okey masası kuralım',go:()=>{startGame('okey',null,id);return[];}});
 if(id==='cengo')ch.push({t:'Bilardo oynayalım mı kanka?',go:()=>{startGame('bilardo','Cengo',id);return[];}},{t:'Langırt?',go:()=>{startGame('langirt','Cengo',id);return[];}});
 if(id==='cengo'&&F_SQ.cengoOcak&&!PH.sent['cay'+day])ch.push({t:'Bir çay ver kanka',go:()=>{PH.sent['cay'+day]=1;NEED.en=Math.min(100,NEED.en+15);return['Al kardeşim, ocağın ilk çayı hep senin. Bedava, söz söz!'];}});
 const q=SQDEF[id];if(q&&!SQ.done.has(id)&&!SQ.active&&relOf(id)>=50)ch.unshift({t:'★ '+q.t,go:()=>[{t:q.intro,ch:[{t:'Tamam, hallederim.',go:()=>{sqStart(id);return['Sağ ol! Biliyordum, sana güvenilir.'];}},{t:'Şimdi olmaz.',go:()=>['Peki, aklında olsun.']}]}]});
 ch.push({t:'Görüşürüz',go:()=>[]});const v=relOf(id);say(n.name,[{t:line,ch,w:n.name+' · '+relLv(v)}]);}
// ---------- MİNİ OYUN BAŞLATICI ----------
const GAMES={tavla:[TV,900,560],okey:[OK,900,600],bilardo:[BL,900,480],langirt:[LG,800,460]};
function startGame(k,opp,relId){setTimeout(()=>{const [g,W,H]=GAMES[k];const o={opp,onEnd:res=>{if(!res||res.quit){toast('Oyun yarıda kaldı','');return;}if(relId)relAdd(relId,res.win?3:5);if(res.win){toast('Kazandın!',k==='tavla'||k==='okey'?'Çaylar rakipten!':'Tebrikler');skXP('ikna',15);}else if(!res.draw){if(money>=10){addMoney(-10);toast('Kaybettin','Çay parası senden (₺ 10)');}}PH.stats['mg_'+k]=(PH.stats['mg_'+k]||0)+(res.win?1:0);save();}};if(k==='okey')o.opps=['Hüsnü Amca','Cengo','Emekli Rıfat'];openMG(g,o,W,H);},150);}
function mgKeeperChoices(T_,Sh,ch){if(T_==='kahve')ch.unshift({t:'Tavla oyna',go:()=>{startGame('tavla',pk(['Emekli Rıfat','Ocakçı Hamdi','Muhtar Necati']));return[];}},{t:'Okey masasına otur',go:()=>{startGame('okey');return[];}});
 if(Sh.id==='kose'||Sh.id==='dem')ch.unshift({t:'Langırt oyna',go:()=>{startGame('langirt',pk(['Garson Emre','Üniversiteli Can','Kurye Mert']));return[];}});if(Sh.id==='dem')ch.unshift({t:'Bilardo oyna',go:()=>{startGame('bilardo',pk(['Plazacı Tolga','Kuzen Berk']));return[];}});
 if(Sh.id==='cicek')ch.unshift({t:'Çiçek buketi al (₺ 120)',if:()=>money>=120,go:()=>{addMoney(-120);addItem('Çiçek buketi');return['Mis gibi kokuyor, alan çok sevinecek!'];}});}
// ---------- HALI SAHA MAÇINA KATILMA ----------
function inPitch(m){return HS.built&&Math.abs(P.x-HS.cx)<HS.W/2+m&&Math.abs(P.z-HS.cz)<HS.D/2+m;}
function hsPrompt(){if(!HS.built||!evActive(EVDEF[2])||P.car)return '';if(HS.join){if(Math.hypot(P.x-HS.b.x,P.z-HS.b.z)<1.8)return '<kbd>E</kbd>Şut çek!';return '';}if(inPitch(5))return '<kbd>E</kbd>Maça katıl (5\'e 5, kırmızı takım)';return '';}
function hsInteract(){if(!HS.built||!evActive(EVDEF[2])||P.car)return false;if(HS.join){if(Math.hypot(P.x-HS.b.x,P.z-HS.b.z)<1.8){const b=HS.b;const gx=HS.cx+HS.W/2,gz=HS.cz+rrB(-1.8,1.8);const ax=Math.sin(P.h)*.5+(gx-b.x)/Math.hypot(gx-b.x,gz-b.z)*.5,az=Math.cos(P.h)*.5+(gz-b.z)/Math.hypot(gx-b.x,gz-b.z)*.5;const l=Math.hypot(ax,az)||1;b.vx=ax/l*18;b.vz=az/l*18;b.vy=1.5;if(AC)tone('sine',110,AC.currentTime,.002,.3,.1,SFXB,55);return true;}return false;}
 if(!inPitch(5))return false;const sub=HS.players.find(p=>p.t===0&&!p.gk);sub.out=true;sub.m.visible=false;HS.join={t:150};HS.score=[0,0];updBoard();HS.b.x=HS.cx;HS.b.z=HS.cz;HS.b.vx=HS.b.vz=0;P.x=HS.cx-6;P.z=HS.cz;toast('Maça katıldın!','Kırmızı takım · topa koşarak dokun, E ile şut çek');return true;}
function hsTick(dt){const e=$('hsHud');if(!HS.join){e.classList.remove('on');return;}HS.join.t-=dt;const t=Math.max(0,HS.join.t);e.classList.add('on');e.textContent=`MAÇ · Kırmızı ${HS.score[0]} – ${HS.score[1]} Mavi · ${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
 if(!inPitch(12)||P.car){hsEnd(true);return;}if(HS.join.t<=0)hsEnd(false);}
function hsEnd(forfeit){const [a,b]=HS.score;HS.players.forEach(p=>{p.out=false;});HS.join=null;$('hsHud').classList.remove('on');
 if(forfeit){toast('Maçı bıraktın','Saha parasını sen ödedin (₺ 50)');addMoney(-Math.min(50,money));return;}
 if(a>b){addMoney(150);relAdd('cengo',4);skXP('stam',60);toast(`Kazandınız ${a}–${b}!`,'Maç parası karşı takımdan: +₺ 150');}else if(a<b){addMoney(-Math.min(50,money));skXP('stam',40);toast(`Kaybettiniz ${a}–${b}`,'Saha parası senden: ₺ 50');}else{skXP('stam',45);toast(`Berabere ${a}–${b}`,'Rövanş haftaya!');}}
// ---------- YAN GÖREVLER ----------
const SQ={active:null,done:new Set()};
const SQDEF={
 cengo:{t:"Cengo'nun çay ocağı",intro:"Kanka bir hayalim var: Çınaraltı'nın yanına küçük bir çay ocağı açacağım. Semaver lazım, Usta Yedek Parça'da ikinci el bir tane varmış. Alıp getirir misin? Parasını sonra veririm, söz!",steps:[{d:"Usta Yedek Parça'dan semaveri al (₺ 300)",shop:'parca',buy:300,item:'Semaver'},{d:"Semaveri Cengo'ya götür",talk:'cengo'}],done:"Kanka bu semaver efsane! Çay ocağı yarından itibaren açık. Senin çayın bedava, ömür boyu! Al paranı da.",reward:()=>{F_SQ.cengoOcak=true;addMoney(300);relAdd('cengo',15);buildOcak();}},
 deniz:{t:'Dere temizliği',intro:"Barış, dere kenarı çöp doldu. Belediye gelmiyor, biz temizleyelim mi? Dereboyu'nda dere kenarındaki 6 çöp torbasını topla, ben de gönüllüleri çağırayım.",steps:[{d:'Dere kenarındaki çöp torbalarını topla',collect:6},{d:"Deniz'e dön",talk:'deniz'}],done:"Harikasın! Dereye bak, nefes aldı sanki. Mahalle bunu konuşacak, söz veriyorum.",reward:()=>{relAdd('deniz',15);F.itibar++;}},
 husnu:{t:'Eski fotoğraflar',intro:"Evlat, gençliğimizden bir fotoğraf albümü vardı, Terzi Nuri'ye emanet etmiştim. İçinde baban da var. Gidip alır mısın? Dizlerim tutmuyor.",steps:[{d:"Terzi Nuri'den albümü al (Dereboyu)",shop:'terzi',item:'Fotoğraf albümü'},{d:"Albümü Hüsnü Amca'ya götür",talk:'husnu'}],done:"İşte bu… Bak bu Hayri, bıyıklı olan. Arkadaki de benim, gençken. Bu fotoğrafı sen al evlat, babanın yüzü hep evinde olsun.",reward:()=>{relAdd('husnu',15);PL.furn.add('tablo');addItem('Babanın fotoğrafı');}},
 elif:{t:'Kayıt günü',intro:"Abi üniversite kaydım için Belediye'den ikametgâh almam lazım. Benimle gelir misin? Memurlar beni hep geri çeviriyor.",steps:[{d:"Elif'le birlikte Kuyulu Belediyesi'ne git (Elif peşinden gelecek)",escort:true}],done:"Abi sağ ol! Belge tamam. Sen yanımdayken memur bir şey diyemedi. Kayıt da tamam artık!",reward:()=>{relAdd('elif',20);}},
 ali:{t:'Kayıp kedi',intro:"Abiii, Sarman kayboldu! Sarı, kuyruğu kalın. En son Sanayi tarafında görmüşler. Bulursan sana resmimi veririm!",steps:[{d:"Sarman'ı Sanayi'de bul, Ali'ye getir",cat:true}],done:"SARMAAAN! Abi sen bir kahramansın! Al bu resmi ben yaptım. Bu sensin, süper kahraman Barış!",reward:()=>{relAdd('ali',20);addItem("Ali'nin resmi");}},
 kemal:{t:'Usta işi',intro:"Evlat, Ihlamurlu'da bir müşterinin şanzımanı dağıldı. Usta Yedek Parça'dan dişliyi al, arabayı da getir. Hayri'nin işi gibi temiz olsun.",steps:[{d:"Usta Yedek Parça'dan şanzıman dişlisini al (₺ 400)",shop:'parca',buy:400,item:'Şanzıman dişlisi'},{d:"Müşteri arabasını Kemal Usta'ya getir",tow:true}],done:"Eline sağlık evlat. Al bu da senin payın. Babana çekmişsin, elin yatkın.",reward:()=>{relAdd('kemal',15);skXP('usta',100);addMoney(1200);}}};
let SQX={};
function sqStart(id){SQ.active={id,st:0};sqStep();save();}
function sqCur(){return SQ.active&&SQDEF[SQ.active.id].steps[SQ.active.st];}
function sqStep(){const s=sqCur();if(!s)return;toast('Yan görev: '+SQDEF[SQ.active.id].t,s.d);
 if(s.shop){const sh=shop(s.shop);setWP({x:sh.x,z:sh.z});}
 if(s.talk){const n=NPCS[s.talk];if(n)setWP({x:n.x,z:n.z});}
 if(s.collect){SQX.trash=[];const segs=PL.riverSeg||[[MZ[2]+20,780]];for(let i=0;i<s.collect;i++){const sg=pk(segs);const z=rrB(sg[0]+5,sg[1]-5);const x=RX+(rnd()<.5?-1:1)*rrB(10.6,12.4);const m=new THREE.Mesh(new THREE.SphereGeometry(.38,8,6),pmat('#1f2a1f'));m.scale.set(1,1.15,1);m.position.set(x,.5,z);m.castShadow=true;scene.add(m);SQX.trash.push(m);}setWP({x:RX+11,z:SQX.trash[0].position.z});}
 if(s.escort){const h=PL.home;SQX.elif=person({shirt:'#2c6fbb',pants:'#2a2a2a',hairc:'#3b2a1d',hs:'long'});SQX.elif.position.set(h.x+1,.16,h.z);setWP({x:h.x,z:h.z});SQX.met=false;}
 if(s.cat){const e=edgeAround(MX[4]+150,MZ[2]-140,10,160)||EDGES[5];const off=e.r.w/2+SW*.8;const q=edgePos(e,rrB(5,e.len-5),1,off);const m=catMesh();m.traverse(o=>{if(o.isMesh)o.material=pmat('#d9822b');});m.position.set(q.x,.16,q.z);const a={kind:'cat',m,e,s:0,dir:1,side:1,off,st:'sit',t:1e9,ph:0,free:true,follow:0,v:.5,name:'Sarman',keep:true,special:true};ANIM.push(a);SQX.cat=a;sendMsg('ali',"Abi Sarman'ı Sanayi'de, Fabrika Caddesi taraflarında görmüşler! Sarı kuyruklu, unutma!");}
 if(s.tow){const l=pk(LOTS.filter(l=>l.d==='ihlamur'));const sp=curbSpot(frontOf(l).x,frontOf(l).z)||{x:frontOf(l).x,z:frontOf(l).z,h:0};const c=makeParked(sp.x,sp.z,sp.h,{type:'sedan',name:'Şanzımanı dağılan Doğan',col:'#8a6a4a',fuel:.5});c.keep=true;c.job=true;SQX.car=c;setWP({x:sp.x,z:sp.z});}}
function sqNext(){SQ.active.st++;if(SQ.active.st>=SQDEF[SQ.active.id].steps.length){return;}sqStep();save();}
function sqFinish(){const id=SQ.active.id,q=SQDEF[id];SQ.done.add(id);SQ.active=null;setWP(null);const n=NPCS[id];say(n?n.name:'',[q.done],()=>{q.reward();toast('Yan görev tamam: '+q.t,'İlişkin güçlendi');save();});}
function sqTalk(id){const s=sqCur();if(s&&s.talk===id){if(s.item&&!BAG[s.item]){}const need=SQDEF[SQ.active.id].steps[SQ.active.st-1];if(need&&need.item&&!BAG[need.item]){say(NPCS[id].name,['Hani getirecektin? '+need.item+' sende değil gibi.']);return true;}if(need&&need.item)addItem(need.item,-1);SQ.active.st++;sqFinish();return true;}return false;}
function sqPrompt(){const s=sqCur();if(!s||!s.shop)return '';const sh=shop(s.shop);if(Math.hypot(sh.x-P.x,sh.z-P.z)<4.5&&!P.car)return '<kbd>E</kbd>'+(s.buy?s.item+' satın al (₺ '+s.buy+')':s.item+'\'nü al');return '';}
function sqInteract(){const s=sqCur();if(!s||!s.shop||P.car)return false;const sh=shop(s.shop);if(Math.hypot(sh.x-P.x,sh.z-P.z)>=4.5)return false;if(s.buy){if(money<s.buy){toast('Paran yetmiyor','₺ '+s.buy+' lazım');return true;}addMoney(-s.buy);}addItem(s.item);say(s.shop==='terzi'?'Terzi Nuri':'Yedek Parçacı',[s.shop==='terzi'?'Hüsnü\'nün albümü mü? Al evladım, sararmış ama sağlam. Hayri\'yi çok severdim.':'Al bakalım, sağlam mal, garantisi bende.'],()=>sqNext());return true;}
function sqTick(dt){const s=sqCur();if(!s)return;
 if(s.collect&&SQX.trash){for(let i=SQX.trash.length-1;i>=0;i--){const m=SQX.trash[i];if(Math.hypot(m.position.x-P.x,m.position.z-P.z)<1.8&&!P.car){scene.remove(m);SQX.trash.splice(i,1);toast('Çöp torbası toplandı',(s.collect-SQX.trash.length)+'/'+s.collect);if(SQX.trash.length)setWP({x:SQX.trash[0].position.x,z:SQX.trash[0].position.z});}}if(!SQX.trash.length){SQX.trash=null;sqNext();}}
 if(s.escort&&SQX.elif){const m=SQX.elif;const d=Math.hypot(m.position.x-P.x,m.position.z-P.z);if(!SQX.met){if(d<4){SQX.met=true;bubble(m,'Hadi abi, gidelim!',2.4);setWP({x:PL.belediye.x,z:PL.belediye.z});}}
  else{if(P.car){m.visible=false;}else{if(!m.visible){m.visible=true;m.position.set(P.x-Math.sin(P.h)*1.6,.16,P.z-Math.cos(P.h)*1.6);}if(d>2){const sp=Math.min(d>6?7:3.8,d)*dt;const dx=(P.x-m.position.x)/d,dz=(P.z-m.position.z)/d;let nx=m.position.x+dx*sp,nz=m.position.z+dz*sp;[nx,nz]=pushOut(nx,nz,.35);m.position.x=nx;m.position.z=nz;m.rotation.y=Math.atan2(dx,dz);m.userData._t=(m.userData._t||0)+dt*8;walkAnim(m,m.userData._t,.6);}else walkAnim(m,0,0);}
   if(Math.hypot(P.x-PL.belediye.x,P.z-PL.belediye.z)<9&&(d<5||P.car)){scene.remove(m);SQX.elif=null;SQ.active.st++;say('Elif',[SQDEF.elif.done],()=>{SQDEF.elif.reward();SQ.done.add('elif');SQ.active=null;setWP(null);toast('Yan görev tamam: Kayıt günü','Elif seninle gurur duyuyor');save();});}}}
 if(s.cat&&SQX.cat){const a=SQX.cat;if(a.follow>0)a.follow=1e9;const n=NPCS.ali;if(a.follow>0&&n&&Math.hypot(a.m.position.x-n.x,a.m.position.z-n.z)<4.5){scene.remove(a.m);ANIM.splice(ANIM.indexOf(a),1);SQX.cat=null;SQ.active.st++;say('Minik Ali',[SQDEF.ali.done],()=>{SQDEF.ali.reward();SQ.done.add('ali');SQ.active=null;setWP(null);toast('Yan görev tamam: Kayıp kedi','Ali seni süper kahraman ilan etti');save();});}}
 if(s.tow&&SQX.car){const k=shop('kemal');if(P.car===SQX.car&&Math.hypot(P.x-k.x,P.z-k.z)<14&&Math.abs(P.car.v)<2){if(!BAG['Şanzıman dişlisi']){toast('Dişli eksik','Önce Usta Yedek Parça\'dan dişliyi al');return;}addItem('Şanzıman dişlisi',-1);toggleCar();scene.remove(SQX.car.m);PARKED.splice(PARKED.indexOf(SQX.car),1);SQX.car=null;SQ.active.st++;sqFinish();}}}
function buildOcak(){if(BUILT_OCAK)return;BUILT_OCAK=true;const s=shop('cinaralti');const x=s.x+s.nz*6+s.nx*1.2,z=s.z-s.nx*6+s.nz*1.2;const g=new THREE.Group();const st=new THREE.Mesh(new THREE.BoxGeometry(1.6,1,.8),pmat('#7a4a26'));st.position.y=.66;g.add(st);const sm=new THREE.Mesh(new THREE.CylinderGeometry(.18,.22,.55,12),new THREE.MeshStandardMaterial({color:0xc9a43a,metalness:.7,roughness:.3}));sm.position.set(-.3,1.45,0);g.add(sm);const [t]=signTex("Cengo'nun Çay Ocağı",'#7a3b2e');const sg=new THREE.Mesh(new THREE.PlaneGeometry(2,.4),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));sg.position.set(0,2.2,0);g.add(sg);g.position.set(x,.16,z);scene.add(g);addCol({x0:x-.8,x1:x+.8,z0:z-.4,z1:z+.4,h:1.2,kind:'ocak'});}
let BUILT_OCAK=false;
// ---------- ARA SAHNELER ----------
const CUT={on:false};
function playCut(shots,onEnd){if(!shots||!shots.length){onEnd&&onEnd();return;}CUT.on=true;CUT.shots=shots;CUT.i=0;CUT.t=0;CUT.onEnd=onEnd;document.body.classList.add('cine');}
function cutTick(dt){const s=CUT.shots[CUT.i];CUT.t+=dt;const k=Math.min(1,CUT.t/s.dur);const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;const f=s.from(),to=s.to?s.to():f,l=s.look(),l2=s.look2?s.look2():l;camera.position.set(f[0]+(to[0]-f[0])*e,f[1]+(to[1]-f[1])*e,f[2]+(to[2]-f[2])*e);camera.lookAt(l[0]+(l2[0]-l[0])*e,l[1]+(l2[1]-l[1])*e,l[2]+(l2[2]-l[2])*e);sky.position.set(camera.position.x,0,camera.position.z);
 scene.fog.near=Math.max(scene.fog.near,300);scene.fog.far=Math.max(scene.fog.far,1700);$('cineTxt').textContent=s.text||'';if(k>=1){CUT.i++;CUT.t=0;if(CUT.i>=CUT.shots.length)endCut();}}
function endCut(){if(!CUT.on)return;CUT.on=false;document.body.classList.remove('cine');$('cineTxt').textContent='';const f=CUT.onEnd;CUT.onEnd=null;if(f)f();}
const shopShot=(id,dist,h,side,text,dur)=>{return {from:()=>{const s=shop(id);return [s.fx+s.nx*dist*1.6-s.nz*side*dist,h*1.8,s.fz+s.nz*dist*1.6+s.nx*side*dist];},to:()=>{const s=shop(id);return [s.fx+s.nx*dist-s.nz*side*dist*.3,h,s.fz+s.nz*dist+s.nx*side*dist*.3];},look:()=>{const s=shop(id);return [s.fx,2.4,s.fz];},dur:dur||5,text};};
const CUTS={
 0:()=>[{from:()=>[-120,210,720],to:()=>[160,140,420],look:()=>[0,0,0],look2:()=>[0,0,100],dur:6,text:'Kağıthane. Bir İstanbul mahallesi: dere, çarşı, sanayi… ve bitmeyen dertler.'},{from:()=>[RX+140,70,760],to:()=>[RX+70,26,780],look:()=>[RX,0,640],dur:4.5,text:'Dereboyu. Barış iki yıl sonra eve dönüyor.'},{from:()=>[P.x+26,12,P.z+26],to:()=>[P.x+6,3.2,P.z+6],look:()=>[P.x,1.6,P.z],dur:4,text:'"Mahalle aynı mahalle mi?"'}],
 1:()=>[shopShot('demir',22,9,1,'Sanayi. Babasının tamirhanesi Demir Oto. Kepenk paslanmış, kapıda Kadir\'in kâğıdı.',6)],
 2:()=>[{from:()=>[PL.plaza.x-90,40,PL.plaza.z+120],to:()=>[PL.plaza.x-20,14,PL.plaza.z+60],look:()=>[PL.plaza.x,6,PL.plaza.z],dur:5,text:'Çarşı Meydanı. Ferhat İnşaat\'ın afişleri her köşede: "Dere Rezidans · Geleceğe yatırım."'},shopShot('kose',12,4,-1,'Köşe Kafe. Deniz bir dilekçe başlatmak üzere.',4)],
 3:()=>[shopShot('depo',30,12,1,'Yıldırım Lojistik. Sarı Kadir\'in deposu. Saat işliyor.',5.5)],
 4:()=>[shopShot('cinaralti',40,18,1,'Gece yarısı. Dereboyu\'ndan duman yükseliyor.',4.5),shopShot('cinaralti',10,3,-1,'Çınaraltı Kahvesi yanıyor!',3.5)],
 5:()=>[{from:()=>[PL.belediye.x+60,30,PL.belediye.z+90],to:()=>[PL.belediye.x+8,5,PL.belediye.z+22],look:()=>[PL.belediye.x,7,PL.belediye.z-6],dur:6,text:'Kuyulu Belediyesi. Bugün mahallenin kaderi oylanacak.'}]};
const ECUTS={zafer:()=>[shopShot('demir',14,4,1,"Demir Oto'nun kepengi yeniden açıldı. Tabelayı Kemal Usta astı.",6),shopShot('cinaralti',12,4,-1,'Çınaraltı\'nda çaylar yine demleniyor.',5)],yarim:()=>[{from:()=>[RX+40,18,300],to:()=>[RX+14,6,420],look:()=>[RX,0,520],dur:6,text:'Dere akmaya devam ediyor. Mücadele de.'}],kurtulus:()=>[shopShot('cinaralti',14,4,1,'Geç gelen doğru da doğrudur. Mahalle affetmeyi bilir.',6)],yalniz:()=>[{from:()=>[RX+30,10,600],to:()=>[RX+12,3,520],look:()=>[RX,0,460],dur:7,text:'Su akar, yatağını bulur. Barış ise yalnız.'}]};
function playChapterCut(i){const f=CUTS[i];if(f)playCut(f());}
function playEndingCut(t){const f=ECUTS[t];if(f)playCut(f());}
// konuşma kamerası
let DC={n:null};
function dialogCam(dt){for(const id in NPCS){const sp=NPCS[id].m.children.find(c=>c.isSprite);if(sp)sp.visible=!dlg.open;}if(!dlg.open||P.inside||P.car||!dlg.cur)return;const nm=dlg.cur.w&&dlg.cur.w.includes(' · ')?dlg.cur.w.split(' · ')[0]:(dlg.cur.w||dlg.cur.who);let n=null;for(const id in NPCS){const q=NPCS[id];if(q.name===nm&&q.m.visible){n=q;break;}}
 if(n)DC.n=n;else if(nm==='Barış'&&DC.n){n=DC.n;}else return;const d=Math.hypot(n.x-P.x,n.z-P.z);if(d>7)return;let vx=n.x-P.x,vz=n.z-P.z;const l=Math.hypot(vx,vz)||1;vx/=l;vz/=l;const px=-vz,pz=vx;const spk=nm==='Barış';
 const A=spk?[n.x+vx*2.4+px*1.3,n.z+vz*2.4+pz*1.3]:[P.x-vx*2.4+px*1.3,P.z-vz*2.4+pz*1.3],B=spk?[n.x+vx*2.4-px*1.3,n.z+vz*2.4-pz*1.3]:[P.x-vx*2.4-px*1.3,P.z-vz*2.4-pz*1.3],Cc=[(P.x+n.x)/2+px*3.4,(P.z+n.z)/2+pz*3.4],D=[(P.x+n.x)/2-px*3.4,(P.z+n.z)/2-pz*3.4];
 const tgx=spk?P.x:n.x,tgz=spk?P.z:n.z;let pos=null;for(const c of [A,B,Cc,D]){if(!solidAt(c[0],c[1],.3,1.9,true)&&!solidAt((c[0]+tgx)/2,(c[1]+tgz)/2,.1,1.8,true)){pos=c;break;}}if(!pos)return;const hs=spk?1.6:1.55*n.m.scale.y+.05;const tgt=spk?[P.x,hs,P.z]:[n.x,hs,n.z];const w=new THREE.Vector3(pos[0],Math.max(1.55,hs+.3),pos[1]);camera.position.lerp(w,Math.min(1,dt*4));camera.lookAt(tgt[0],tgt[1],tgt[2]);}
// ---------- 2. OYUNA DEVAM KODU ----------
function seriData(){return {v:1,g:'KS1',ending:S.ending,ch:S.ch,f:{rusvet:!!F.rusvet,kanit:!!F.kanit,tanik:!!F.tanik,odedi:!!F.odedi,itiraf:!!F.itiraf,hastane:!!F.hastane,itibar:F.itibar|0},rel:Object.fromEntries(Object.keys(REL).map(k=>[k,Math.round(relOf(k))])),money,bank:BANK.acct,loan:BANK.loan,props:BANK.props,veh:OWN.map(c=>c.type+':'+c.name),sk:Object.fromEntries(Object.keys(SK).map(k=>[k,skLvl(k)])),look:PL.look,furn:[...PL.furn],sq:[...SQ.done],day:dayI()};}
function seriCode(){const j=JSON.stringify(seriData());const b=btoa(unescape(encodeURIComponent(j)));let h=7;for(let i=0;i<b.length;i++)h=(h*31+b.charCodeAt(i))>>>0;return 'KS1-'+b+'-'+(h%65536).toString(16).padStart(4,'0');}
function showSeri(){const code=seriCode();try{localStorage.setItem('ks1_seri',code);}catch(e){}const d=seriData();$('seriTxt').value=code;
 const sum=$('seriSum');sum.textContent='';const L=[['Son',d.ending?{zafer:'Zafer',yarim:'Yarım zafer',kurtulus:'Geç gelen doğru',yalniz:'Yalnız'}[d.ending]:'Hikâye henüz bitmedi (bölüm '+(Math.min(d.ch,5)+1)+')'],['Rüşvet',d.f.rusvet?'Aldın':(S.ch>2||(S.ch===2&&S.st>3))?'Reddettin':'Henüz karar verilmedi'],['Kanıt',d.f.kanit?'Buldun':S.ch>3?'Bulunmadı':'Henüz yok'],['En yakın dost',Object.entries(d.rel).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([k,v])=>(CONTACTS[k]||{n:k}).n+' ('+relLv(v)+')').join(', ')],['Varlık','₺ '+(d.money+d.bank).toLocaleString('tr-TR')+' · '+d.veh.length+' araç · '+d.props.length+' mülk']];for(const [a,b] of L){const r=document.createElement('div');const x=document.createElement('b');x.textContent=a+': ';r.append(x,b);sum.append(r);}
 $('seri').style.display='flex';if(started&&!paused)setPause(false);}
$('seriCopy').addEventListener('click',()=>{const t=$('seriTxt');t.select();let ok=false;try{navigator.clipboard.writeText(t.value);ok=true;}catch(e){}try{document.execCommand('copy');ok=true;}catch(e){}$('seriCopy').textContent=ok?'Kopyalandı ✓':'Seçip kopyala';});
$('seriDl').addEventListener('click',async()=>{const txt=$('seriTxt').value+'\n\nKağıthane Sokaklar 1 · devam kodu\nBu kodu Kağıthane Sokaklar 2\'de "Devam kodu gir" ekranına yapıştır.\n';const btn=$('seriDl');let dl=null;try{dl=window.claude&&window.claude.use?await window.claude.use('downloads'):null;}catch(e){}if(dl){try{await dl.save({filename:'kagithane_sokaklar_1_devam_kodu.txt',data:txt});btn.textContent='İndirildi ✓';}catch(e){btn.textContent='İndirme iptal edildi';}return;}btn.textContent='İndirme burada kullanılamıyor, kopyala';});
$('seriX').addEventListener('click',()=>{$('seri').style.display='none';$('seriCopy').textContent='Kopyala';});
// ---------- telefon eklentileri ----------
const _rpG=renderPhone;renderPhone=function(){_rpG();const B=$('pBody');
 if(PH.view==='tasks'&&SQ.active){const q=SQDEF[SQ.active.id],s=sqCur();const c=phEl('div','pcard hi');c.append(phEl('small','','YAN GÖREV · '+(CONTACTS[SQ.active.id]||{n:''}).n.toUpperCase()),phEl('b','',q.t),phEl('div','',s?s.d:''));B.insertBefore(c,B.children[2]||null);}
 if(PH.view==='tasks'){const av=Object.keys(SQDEF).filter(id=>!SQ.done.has(id)&&!(SQ.active&&SQ.active.id===id)&&relOf(id)>=50);if(av.length){const c=phEl('div','pcard');c.append(phEl('small','','AÇILAN ÖZEL GÖREVLER'),phEl('div','',av.map(id=>(CONTACTS[id]||{n:id}).n+': '+SQDEF[id].t).join(' · ')),phEl('small','','Bu kişilerle konuşunca görevi alırsın.'));B.append(c);}}
 if(PH.view==='cont'){B.querySelectorAll('.pcon').forEach(el=>{const nm=el.querySelector('b');if(!nm)return;const id=NAME2ID[nm.textContent];if(!id||REL[id]==null)return;const v=relOf(id);const sp=document.createElement('span');sp.className='prel';sp.textContent='♥ '+relLv(v)+' · '+Math.round(v)+(SQDEF[id]&&!SQ.done.has(id)?(v>=50?' · ★ görev hazır':' · 50\'de özel görev'):SQ.done.has(id)?' · ✓ görev tamam':'');nm.after(sp);});}};
// ---------- tik ----------
function phaseFTick(dt){if(!started||paused)return;hsTick(dt);sqTick(dt);}
const _jpF=jobPrompt;jobPrompt=function(){return sqPrompt()||_jpF();};const _jiF=jobInteract;jobInteract=function(){return sqInteract()||_jiF();};
const _epF=eventPrompt;eventPrompt=function(){return hsPrompt()||_epF();};
const _eiF=eventInteract;eventInteract=function(){return hsInteract()||_eiF();};


// ================= Fare kilidi (Minecraft tarzı kamera) =================
const MLOCK=()=>document.pointerLockElement===canvas;let lockIntent=false,lockLostAt=0;
function uiOpen(){return !started||dlg.open||PH.open||paused||mapOpen||MG.on||$('card').style.display==='flex'||$('seri').style.display==='flex';}
function tryLock(){if(isTouch||!canvas.requestPointerLock||uiOpen()||MLOCK())return;try{const r=canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(e){}}
function unlock(){if(MLOCK()){lockIntent=true;try{document.exitPointerLock();}catch(e){}}}
document.addEventListener('pointerlockchange',()=>{document.body.classList.toggle('locked',MLOCK());if(!MLOCK()){if(lockIntent)lockIntent=false;else{lockLostAt=performance.now();if(started&&!uiOpen()&&!CUT.on)setPause(true);}}lockHint();});
function lockHint(){const h=$('lockHint');if(!h)return;h.style.display=(!isTouch&&started&&!MLOCK()&&!uiOpen()&&!CUT.on)?'block':'none';}
setInterval(lockHint,400);
$('cB').addEventListener('click',()=>setTimeout(tryLock,0));$('seriX').addEventListener('click',()=>setTimeout(tryLock,0));

// ---------------- boot ----------------
let saved=null;try{saved=JSON.parse(localStorage.getItem('ks_save')||'null');}catch(e){}
const H=window.claude&&window.claude.hot;if(H&&H.data&&H.data.ch!==undefined)saved=H.data;
setTimeout(()=>{buildCity();postCityE();defineStory();spawnNPCs();buildMini();P.m=person(PL.look);P.x=PL.busStopDere.x-4;P.z=PL.busStopDere.z;[P.x,P.z]=pushOut(P.x,P.z,.4);P.h=Math.PI/2;camYaw=Math.PI/2;applyTime();
 applySet(true);$('ld').textContent='Hazır · '+BLD.length+' bina · '+SHOPS.length+' işletme · '+ROADS.length+' sokak';if(saved&&saved.ch!==undefined){$('bCont').style.display='';}frame();},30);
function begin(cont){$('start').style.display='none';document.body.classList.add('on');started=true;setTimeout(tryLock,0);if(cont&&saved){load(saved);}else{try{localStorage.removeItem('ks_save');}catch(e){}chapterCard(0);}[P.x,P.z]=pushOut(P.x,P.z,.45);updateObj();addMoney(0);applyTime();camera.position.set(P.x-Math.sin(camYaw)*6,4,P.z-Math.cos(camYaw)*6);}
$('bNew').addEventListener('click',()=>begin(false));$('bCont').addEventListener('click',()=>begin(true));
window.__g={setPitch:v=>{camPitch=v},setYaw:v=>{camYaw=v},MLOCK:()=>MLOCK(),uiOpen:()=>uiOpen(),MG,startGame,openMG,closeMG,TV,OK,BL,LG,REL,relOf,relAdd,relTalk,SQ,SQDEF,sqStart,CUT,playCut,playChapterCut,endCut,showSeri,seriCode,seriData,hsInteract,okWin,tvSeqs,NEED,SK,BANK,JB,PROPS,FURN,skLvl,skXP,jump,sitToggle,wave,snack,eat,rebuildPlayer,taxiTick,kuryeTick,weeklyTick,clothMenu,barberMenu,furnMenu,spawnAnimals,animTarget,MK,WED,HS,BAY,ANIM,FLOCKS,EVDEF,isOpen,evActive,dayI,dowI,hourF,nearStall,eventInteract,animalInteract,pedTalk,OWN,CATALOG,buyVeh,addOwned,curbSpot,galeriMenu,spawnAI,EDGES,get WAIT(){return WAIT},SIG,STOPS,BUSES,METRO,RADARS,get CHASE(){return CHASE},violation,startChase,driveCar,toggleLights,carInteract,transportInteract,AI,PEDS,makeParked,WX,setWeather,SFX,MUS,radioNext,get AC(){return AC},PH,SET,setPause,phone,openApp,setWP,get WP(){return WP},get ROUTE(){return ROUTE},sendMsg,callC,toggleMap,P,S,CH:()=>CH,NPCS,SHOPS,PL,adv,curStep,interact,toggleCar,enterShop,exitShop,talkKeeper,dlg,nextLine,choose,setClock:v=>{clockMin=v;applyTime();},get money(){return money},addMoney,BLD,ROADS,PARKED,stepTarget,interactInside,ROOM:()=>ROOM};
}
