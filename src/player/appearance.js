// Oyuncunun görünüşü: modeli yenileme, kıyafet mağazası ve berber.
import { randomPick } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { BIZ, BIZ_TYPES } from '../world/businesses.js';
import { PL } from '../world/cityBuild.js';
import { person } from '../world/models.js';
import { player, money } from '../core/state.js';
import { addMoney } from '../ui/dialogue.js';
import { BUY, KEEP, RS } from '../world/interiors.js';
import { saveGame } from '../systems/save.js';

// ---------- oyuncu modelini yenile ----------
export function rebuildPlayer(){const old=player.m;const par=old.parent||scene;const nm=person(PL.look);nm.position.copy(old.position);nm.rotation.copy(old.rotation);nm.visible=old.visible;par.remove(old);scene.remove(nm);par.add(nm);player.m=nm;}
// ---------- kıyafet mağazası ve berber ----------
BIZ_TYPES.giyim={lab:'Giyim',col:'#8e44ad',int:'giyim'};BIZ_TYPES.mobilya={lab:'Mobilya',col:'#7a5a3a',int:'mobilya'};
{const a=BIZ.find(b=>b[0]==='ayakkabi');if(a)a[1]='Moda Giyim';const n=BIZ.find(b=>b[0]==='nalbur');if(n)n[1]='Ev Dünyası Mobilya';}
RS.giyim=[12,9,'#f4f1ec','#cfc6b8'];RS.mobilya=[14,10,'#efe9df','#b89a7a'];KEEP.giyim=['Tezgâhtar','Hoş geldiniz! Yeni sezon geldi, bakınabilirsiniz.'];KEEP.mobilya=['Mağaza sorumlusu','Hoş geldiniz! Evinizi güzelleştirelim mi?'];BUY.giyim=[];BUY.mobilya=[];
export const CLOTH={ust:[['Tişört',150,'shirt',['Beyaz','#f2f0ea'],['Siyah','#1f1f1f'],['Kırmızı','#b32b25'],['Lacivert','#1f3a6b'],['Haki','#5a6a3a'],['Hardal','#c9a43a']],['Gömlek',300,'shirt',['Beyaz','#f4f4f4'],['Açık mavi','#9fbad8'],['Ekose kırmızı','#8a2a22'],['Bordo','#6a1f2a']],['Ceket',650,'jacket',['Deri kahve','#3a2e24'],['Siyah','#1a1a1a'],['Lacivert','#1f2a44'],['Haki','#4a5038']],['Kapüşonlu',350,'jacket',['Gri','#6a6e72'],['Siyah','#202020'],['Yeşil','#2f5f3f'],['Mor','#5a3a6a']]],
 alt:[['Kot pantolon',350,'pants',['Mavi','#2f4a72'],['Siyah','#1e1e22'],['Açık mavi','#5a7aa0']],['Kumaş pantolon',400,'pants',['Gri','#5a5a5a'],['Bej','#a89a7a'],['Siyah','#202020']],['Eşofman',200,'pants',['Siyah','#1a1a1a'],['Lacivert','#1f2a44'],['Gri','#7a7a7a']]],
 sapka:[['Kasket',180,'cap',['Gri','#5a5a5a'],['Kahve','#5a4030'],['Siyah','#1f1f1f']],['Bere',120,'bere',['Siyah','#1a1a1a'],['Bordo','#6a1f2a'],['Lacivert','#1f2a44'],['Hardal','#c9a43a']]]};
export function clothMenu(){const cat=(key,lab)=>({t:lab,go:()=>[{t:'Ne bakmıştınız?',ch:CLOTH[key].map(it=>({t:`${it[0]} · ₺ ${it[1]}`,if:()=>money>=it[1],go:()=>[{t:'Hangi renk?',ch:it.slice(3).map(([n,c])=>({t:n,go:()=>{addMoney(-it[1]);if(it[2]==='bere'){PL.look.cap=c;PL.look.capType='bere';}else if(it[2]==='cap'){PL.look.cap=c;PL.look.capType='kasket';}else if(it[2]==='jacket'){PL.look.jacket=c;}else PL.look[it[2]]=c;rebuildPlayer();saveGame();return[randomPick(['Çok yakıştı, güle güle giyin!','Tam size göre, maşallah!','Bu renk sizi açtı!'])];}}))}]})).concat([{t:'Vazgeç',go:()=>[]}])}]});
 return [{t:'Hangi reyona bakalım?',ch:[cat('ust','Üst giyim'),cat('alt','Pantolon'),cat('sapka','Şapka'),{t:'Ceketi / şapkayı çıkar',go:()=>{delete PL.look.jacket;delete PL.look.cap;rebuildPlayer();saveGame();return['Daha hafif oldunuz!'];}},{t:'Vazgeç',go:()=>[]}]}];}
export function barberMenu(){const st=(n,p,f)=>({t:`${n} · ₺ ${p}`,if:()=>money>=p,go:()=>{addMoney(-p);f();rebuildPlayer();saveGame();return[randomPick(['Oldu mu abi? Damat gibi oldun maşallah.','Aynaya bak, yeni bir adam!','Sıhhatler olsun!'])];}});
 return [{t:'Nasıl keselim?',ch:[st('Kısa kesim',100,()=>PL.look.hs='short'),st('Uzun saç',150,()=>PL.look.hs='long'),st('Kıvırcık',150,()=>PL.look.hs='curly'),st('Kazıtma',80,()=>PL.look.hs='bald'),st(PL.look.beard?'Sakal tıraşı':'Sakal bırak',60,()=>{PL.look.beard=!PL.look.beard;}),st('Bıyık',40,()=>{PL.look.mustache=!PL.look.mustache;}),{t:'Saç boyası',go:()=>[{t:'Hangi renk?',ch:[['Siyah','#121010'],['Kahve','#4a3520'],['Kızıl','#8a3a1a'],['Sarı','#c9a43a']].map(([n,c])=>st(n,200,()=>PL.look.hairc=c))}]},{t:'Vazgeç',go:()=>[]}]}];}
