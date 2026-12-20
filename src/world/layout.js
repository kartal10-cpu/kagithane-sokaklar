// Şehrin planı: sokaklar, kavşaklar, yol ağı ve bina adaları.
import { seededRandom, seededRange } from '../core/utils.js';

// ---------------- city layout ----------------
export const MX=[-800,-470,-150,170,480,800],MZ=[-800,-490,-170,150,470,800];
export const DMAP=[['site','site','bahce','bahce','sanayi'],['site','carsi','carsi','bahce','sanayi'],['dere','dere','plaza','kuyulu','sanayi'],['dere','dere','carsi','kuyulu','ihlamur'],['park','dere','kuyulu','ihlamur','ihlamur']];
export const DI={carsi:{n:'Çarşı',sp:85,kind:'apt',fl:[3,5]},plaza:{n:'Çarşı',kind:'plaza'},dere:{n:'Dereboyu',sp:92,kind:'old',fl:[2,4]},kuyulu:{n:'Kuyulu',sp:72,kind:'apt',fl:[4,6]},ihlamur:{n:'Ihlamurlu',sp:82,kind:'apt',fl:[5,8]},sanayi:{n:'Sanayi',sp:135,kind:'ware',fl:[1,2]},site:{n:'Yenikent',sp:160,kind:'tower',fl:[12,22]},bahce:{n:'Gülbahçe',sp:105,kind:'house',fl:[2,3]},park:{n:'Gülbahçe',kind:'park'}};
export const RX=-330; // dere (creek) x
export const MAINW=15,LOCW=8,SW=3.2;
export const STREETS=['Gül','Menekşe','Lale','Kiraz','Ayva','Dut','Kuyu','Fırın','Kalaycı','Tulumba','Yasemin','Papatya','Çeşme','Bakır','Hamam','Arı','Kumru','Serçe','Bülbül','Leylek','Çam','Söğüt','Kavak','Zeytin','İncir','Nar','Badem','Fındık','Ceviz','Defne','Mimoza','Nergis','Sümbül','Karanfil','Akasya','Erik','Elma','Armut','Kestane','Hurma','Turna','Martı','Kırlangıç','Güvercin','Saka','İskele','Değirmen','Bostan','Pınar','Yıldız','Ay','Güneş','Bulut','Rüzgâr','Şimşek','Gelincik','Lavanta','Mercan','İnci','Sedef','Kehribar','Çınar','Meşe','Ardıç','Ladin','Sarmaşık','Hanımeli','Begonya','Zambak','Orkide','Kamelya','Ebru','Tezhip','Hat','Ney','Saz','Bağlama','Kemençe','Ud','Kanun','Dümbelek'];
export const MAINX_N=['Gökkuşağı Bulvarı','Değirmen Caddesi','Çınar Caddesi','Pazar Caddesi','Fabrika Caddesi','Bostan Caddesi'],MAINZ_N=['Kuzey Yolu','Yenikent Bulvarı','Kervan Caddesi','Dere Caddesi','Ihlamur Caddesi','Güney Yolu'];
export const ROADS=[];// {v:true/false, c (const coord), a,b (range), w, name, main}
export const dOf=(x,z)=>{let i=0,j=0;for(let k=0;k<5;k++){if(x>=MX[k])i=k;if(z>=MZ[k])j=k;}return DMAP[j][i];};
export function genRoads(){let si=0;const sn=()=>STREETS[(si++)%STREETS.length]+' Sokak';
 MX.forEach((x,k)=>ROADS.push({v:true,c:x,a:-800,b:800,w:MAINW,name:MAINX_N[k],main:true}));
 MZ.forEach((z,k)=>ROADS.push({v:false,c:z,a:-800,b:800,w:MAINW,name:MAINZ_N[k],main:true}));
 for(let j=0;j<5;j++)for(let i=0;i<5;i++){const d=DI[DMAP[j][i]];if(!d.sp)continue;const x0=MX[i],x1=MX[i+1],z0=MZ[j],z1=MZ[j+1];
  const spx=d.sp*seededRange(.9,1.15),spz=d.sp*seededRange(.9,1.15);
  for(let x=x0+spx*seededRange(.8,1.1);x<x1-spx*.55;x+=spx*seededRange(.85,1.2)){if(Math.abs(x-RX)<34&&z1>MZ[2]+1)continue;const cut=seededRandom()<.18&&d.kind!=='tower';const zm=(z0+z1)/2+seededRange(-15,15);
   if(cut){ROADS.push({v:true,c:x,a:z0,b:zm,w:LOCW,name:sn()});}else ROADS.push({v:true,c:x,a:z0,b:z1,w:LOCW,name:sn()});}
  for(let z=z0+spz*seededRange(.8,1.1);z<z1-spz*.55;z+=spz*seededRange(.85,1.2)){ROADS.push({v:false,c:z,a:x0,b:x1,w:LOCW,name:sn()});}}}
genRoads();
// intersection nodes & edges (for traffic / pedestrians)
export const NODES=new Map(),EDGES=[];export const nk=(x,z)=>Math.round(x)+','+Math.round(z);
export function node(x,z){const k=nk(x,z);if(!NODES.has(k))NODES.set(k,{k,x,z,e:[]});return NODES.get(k);}
export function genGraph(){for(const r of ROADS){const pts=[r.a,r.b];for(const o of ROADS){if(o.v===r.v)continue;if(o.c>=r.a-0.5&&o.c<=r.b+0.5&&r.c>=o.a-0.5&&r.c<=o.b+0.5)pts.push(o.c);}
 const u=[...new Set(pts.map(p=>Math.round(p*10)/10))].sort((a,b)=>a-b);for(let i=0;i<u.length-1;i++){if(u[i+1]-u[i]<4)continue;const A=r.v?node(r.c,u[i]):node(u[i],r.c),B=r.v?node(r.c,u[i+1]):node(u[i+1],r.c);const e={A,B,r,len:u[i+1]-u[i],i:EDGES.length};EDGES.push(e);A.e.push(e);B.e.push(e);}}}
genGraph();
// blocks
export const BLOCKS=[];
export function genBlocks(){for(let j=0;j<5;j++)for(let i=0;i<5;i++){const dk=DMAP[j][i];const x0=MX[i],x1=MX[i+1],z0=MZ[j],z1=MZ[j+1];
 const vs=ROADS.filter(r=>r.v&&r.c>x0&&r.c<x1&&!(r.b<=z0||r.a>=z1));const hs=ROADS.filter(r=>!r.v&&r.c>z0&&r.c<z1&&r.a<=x0+1&&r.b>=x1-1);
 const zs=[{c:z0,w:MAINW},...hs.map(h=>({c:h.c,w:h.w})),{c:z1,w:MAINW}].sort((a,b)=>a.c-b.c);
 for(let b=0;b<zs.length-1;b++){const za=zs[b],zb=zs[b+1];const vv=vs.filter(v=>v.a<(za.c+zb.c)/2&&v.b>(za.c+zb.c)/2);const xs=[{c:x0,w:MAINW},...vv.map(v=>({c:v.c,w:v.w})),{c:x1,w:MAINW}].sort((a,b)=>a.c-b.c);
  for(let a=0;a<xs.length-1;a++){const r={x0:xs[a].c+xs[a].w/2,x1:xs[a+1].c-xs[a+1].w/2,z0:za.c+za.w/2,z1:zb.c-zb.w/2,d:dk,ci:i,cj:j};
   if(RX>r.x0&&RX<r.x1&&r.z0>MZ[2]){BLOCKS.push({...r,x1:RX-10,river:'e'});BLOCKS.push({...r,x0:RX+10,river:'w'});}else BLOCKS.push(r);}}}}
genBlocks();
