// Sokaktaki insanların tarifleri (yayalar, esnaf, düğün, halı saha...). tint: true → kıyafet, saç, başörtüsü ve şapka
// beyaz üretilir ve hangi köşenin hangi parçaya ait olduğu "_region" olarak yazılır; oyun her kişiyi ayrı renge boyar
// (src/world/toonPeople.js). Burada sadece ten, ayakkabı gibi değişmeyen renkler verilir.
const fat = { belly: [17.5, 18, 15.5], hips: [17, 11, 13.5] };
const bigMom = { belly: [15.4, 17, 13.4], hips: [17, 11, 13.4], chest: [15.6, 14, 11.6], armR: .92 };
const sneaker = { sneaker: true }, white = { shoe: '#d8d6d0', sole: '#f0f0ec' };
export const CROWD = {
  // --- erkekler ---
  y_genc: { sleeve: 'short', untucked: true, hair: 'messy', ...sneaker, smile: 1.6, chest: [16, 16, 11], belly: [13.4, 18, 10.4], colors: { ...white, iris: '#4a6a3a' } },
  y_kivircik: { sleeve: 'long', untucked: true, jacket: { type: 'zip', hood: true, long: 8 }, hair: 'curly', ...sneaker, smile: 1.2, jaw: 10.8, colors: { ...white, skin: '#c98f68' } },
  y_sakalli: { sleeve: 'roll', collar: 'open', untucked: true, hair: 'short', beard: true, beardThick: 1.2, ...sneaker, smile: .8, chest: [18, 16, 12.4], colors: { shoe: '#5a3a22', sole: '#e8e4da', skin: '#d39a72' } },
  y_abi: { bags: true, ...fat, sleeve: 'short', collar: true, untucked: true, buttons: [6, 14, 21], hair: 'short', mustache: 'mid', stubble: .5, smile: 1.1, jaw: 12.2, cheek: 5.1, colors: { skin: '#d59d76' } },
  y_isci: { sleeve: 'roll', collar: true, bib: 'overall', hair: 'sides', cap: true, gloves: true, stubble: .7, smile: .7, chest: [18, 16, 12.2], colors: { glove: '#c9a35a', shoe: '#4a3320', skin: '#c48a62' } },
  y_memur: { sleeve: 'long', collar: true, tie: true, jacket: { type: 'suit', long: 10 }, hair: 'slick', stubble: .25, smile: .8, belly: [14.6, 18, 11.8], colors: { shoe: '#1c1512', tie: '#2f4a7a' } },
  y_amca: { bags: true, ...fat, sleeve: 'long', collar: true, jacket: { type: 'open', long: 9 }, cap: true, hair: 'sides', mustache: 'big', stubble: .3, smile: .8, colors: { shoe: '#33241c', skin: '#d8a27c' } },
  y_dede: { bags: true, sleeve: 'long', collar: true, vest: true, glasses: true, hair: 'sides', beard: true, beardThick: .9, smile: 1, belly: [15.6, 18, 13], colors: { glasses: '#5a4a3a', shoe: '#2e2622', skin: '#dba988' } },
  y_esnaf: { bags: true, belly: [16.4, 18, 14], hips: [16.4, 11, 12.8], sleeve: 'roll', collar: true, bib: 'apron', hair: 'short', mustache: 'big', stubble: .4, smile: 1.4, colors: { skin: '#d39a72' } },
  y_futbolcu: { sleeve: 'short', untucked: true, hair: 'short', shorts: true, ...sneaker, smile: .9, stubble: .3, chest: [16.6, 16, 11.4], colors: { sock: '#e8e6e0', shoe: '#1c1c1c', sole: '#e0e0da' } },
  // mahalleyi tutan gençler: çizgili eşofman takımı, zincir (src/npc/streetCrew.js)
  y_esofman: { sleeve: 'long', untucked: true, jacket: { type: 'zip', stripes: true, long: 7 }, necklace: true, cap: true, hair: 'sides', ...sneaker, stubble: .8, smile: -.3, lid: 1.8, brow: [6.6, 8.6, 7, 1.4], chest: [18, 16, 12], armR: 1.06, colors: { ...white, skin: '#cf9870' } },
  y_esofman2: { sleeve: 'long', untucked: true, jacket: { type: 'zip', stripes: true, long: 7 }, necklace: true, hair: 'slick', beard: true, beardThick: .6, ...sneaker, stubble: .6, smile: -.4, jaw: 12.4, lid: 1.7, brow: [6.4, 8.6, 7.2, 1.5], chest: [19, 16, 12.8], belly: [15.4, 18, 12.6], armR: 1.12, colors: { ...white, skin: '#d9a07a' } },
  // --- kadınlar ---
  y_kiz: { body: 'f', sleeve: 'short', untucked: true, hair: 'pony', ...sneaker, smile: 1.7, eye: 5, colors: { ...white, iris: '#4a7a8a' } },
  y_uzunsac: { body: 'f', sleeve: 'long', jacket: { type: 'open', long: 5 }, hair: 'long', vol: 1.6, ...sneaker, smile: 1.5, colors: { ...white, skin: '#c99068', lip: '#a8443e' } },
  y_abla: { body: 'f', sleeve: 'long', collar: 'open', jacket: { type: 'open', collar: true, long: 12 }, hair: 'bob', vol: 1.1, smile: 1.2, colors: { shoe: '#4a2f22', lip: '#b8443e' } },
  y_memure: { body: 'f', sleeve: 'long', collar: true, jacket: { type: 'suit', long: 9 }, hair: 'long', glasses: true, smile: 1, colors: { shoe: '#1c1512', glasses: '#3a2420', lip: '#b03a40' } },
  y_basortulu: { body: 'f', sleeve: 'long', scarf: true, jacket: { type: 'open', long: 15 }, smile: 1.5, eye: 5, colors: { shoe: '#5a4636', iris: '#5a3a20' } },
  y_teyze: { bags: true, body: 'f', ...bigMom, sleeve: 'long', scarf: true, jacket: { type: 'open', long: 11 }, skirt: 14, lashes: false, cheek: 5.4, jaw: 11, nose: 1.8, mouthW: 4.1, brow: [8.4, 9, 7, .8], smile: 1.4, blush: .8, colors: { pants: '#5a4a44', shoe: '#2e2622' } },
  y_teyze2: { bags: true, body: 'f', ...bigMom, sleeve: 'long', jacket: { type: 'open', long: 9 }, hair: 'bob', vol: 1.3, glasses: true, skirt: 18, lashes: false, cheek: 5.2, jaw: 10.8, nose: 1.7, smile: 1.5, colors: { pants: '#6a564c', glasses: '#7a3a3a', shoe: '#3a2a22' } },
  // --- çocuklar ---
  y_oglan: { body: 'kid', sleeve: 'short', untucked: true, hair: 'short', ...sneaker, blush: .7, smile: 1.6, colors: { ...white, skin: '#dba47e' } },
  y_kizcocuk: { body: 'kid', sleeve: 'short', untucked: true, hair: 'long', vol: .9, lashes: true, ...sneaker, blush: .8, colors: { shoe: '#c8506a', sole: '#f0f0ec', skin: '#e0aa84' } },
};
