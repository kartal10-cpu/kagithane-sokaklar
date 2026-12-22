// Sokaktaki insanların çizgi film modelleri (public/models/toon/y_*.glb): kim nerede çıkar ve hangi renklerde.
// Kıyafet, saç, başörtüsü beyaz üretilmiştir; her köşenin "_region" numarası hangi parçaya ait olduğunu söyler.
// Boyama köşe renklerinde yapılır: kişi kaç renk giyerse giysin ekran kartı için tek çizimdir.
import * as THREE from 'three';
import { linearColor, randomPick } from '../core/utils.js';

const SHIRTS = ['#c0392b', '#2c6fbb', '#e0a02a', '#3d8a5a', '#7a3fa0', '#e8e4da', '#26282e', '#d96f3c', '#4aa0b0', '#c85a86'];
const LIGHT = ['#f4f1ea', '#dfe6ee', '#efe3cc', '#cfdce6'];
const COATS = ['#6b4a36', '#3f4a5c', '#4d5a46', '#7a4a3a', '#5a5560'];
const LADY_COATS = ['#8a4a5c', '#3f6a78', '#b0764a', '#5a4a72', '#7a7f4a', '#a8506a'];
const SUITS = ['#2b3a52', '#33343c', '#4a4a50', '#54463c'];
const JEANS = ['#2f4a72', '#3f5f8a', '#26303f', '#33343a', '#6a5a44'];
const DARK = ['#33343a', '#3a3f4a', '#4a4038', '#2e3440'];
const SKIRTS = ['#4a3f52', '#4c4438', '#3a4650', '#5a3a3f'];
const HAIR = ['#1d1611', '#2a1c12', '#3b2414', '#5a3a22', '#7a5230'];
const LADY_HAIR = [...HAIR, '#b07a3a', '#8a3a22'];
const GRAY = ['#c9c7c2', '#a9a6a0', '#8a8885', '#e0ded8'];
const SCARVES = ['#8a3a62', '#3f6a8a', '#c07a86', '#7a5a9a', '#4a7a5a', '#c9a24a'];
const CAPS = ['#4b4a4d', '#5a4636', '#3a4250'];

// shirt: iç giysi (ya da tek üst), jacket: dıştaki ceket/yelek/önlük, pants: pantolon ya da etek.
export const CROWD = {
  y_genc:         { gender: 'm', tags: ['casual', 'young'], shirt: SHIRTS, pants: JEANS, hairc: HAIR },
  y_kivircik:     { gender: 'm', tags: ['casual', 'young'], shirt: LIGHT, jacket: SHIRTS, pants: JEANS, hairc: HAIR },
  y_sakalli:      { gender: 'm', tags: ['casual', 'young'], shirt: SHIRTS, pants: JEANS, hairc: HAIR },
  y_abi:          { gender: 'm', tags: ['casual', 'mustache'], shirt: [...LIGHT, '#7a8f9a', '#8a5a4a', '#5a7a6a'], pants: DARK, hairc: HAIR },
  y_isci:         { gender: 'm', tags: ['worker'], shirt: ['#8a3b2e', '#7a7f86', '#c98a2a', '#5a6a4a'], jacket: ['#2f4f7a', '#3a5a4a', '#5a4a3a'], pants: 'jacket', hairc: HAIR, cap: ['#2f4f7a', '#555555', '#c98a2a'] },
  y_memur:        { gender: 'm', tags: ['office'], shirt: LIGHT, jacket: SUITS, pants: 'jacket', hairc: HAIR },
  y_amca:         { gender: 'm', tags: ['old', 'mustache'], shirt: LIGHT, jacket: COATS, pants: DARK, hairc: GRAY, cap: CAPS },
  y_dede:         { gender: 'm', tags: ['old', 'mustache'], shirt: LIGHT, jacket: COATS, pants: DARK, hairc: GRAY },
  y_esnaf:        { gender: 'm', tags: ['apron'], shirt: ['#efe9df', '#c9d6e0', '#a8584a', '#6a8a7a'], jacket: ['#2c6fbb', '#7a3b2e', '#3d7a5a'], pants: DARK, hairc: HAIR },
  y_futbolcu:     { gender: 'm', tags: ['player'], shirt: SHIRTS, pants: ['#26282e', '#f0f0ec'], hairc: HAIR },
  y_esofman:      { gender: 'm', tags: ['crew'], shirt: LIGHT, jacket: SUITS, pants: 'jacket', hairc: HAIR, cap: CAPS },
  y_esofman2:     { gender: 'm', tags: ['crew'], shirt: LIGHT, jacket: SUITS, pants: 'jacket', hairc: HAIR },
  y_kiz:          { gender: 'f', tags: ['casual', 'young'], shirt: SHIRTS, pants: JEANS, hairc: LADY_HAIR },
  y_uzunsac:      { gender: 'f', tags: ['casual', 'young'], shirt: LIGHT, jacket: SHIRTS, pants: JEANS, hairc: LADY_HAIR },
  y_abla:         { gender: 'f', tags: ['casual', 'apron'], shirt: LIGHT, jacket: LADY_COATS, pants: JEANS, hairc: LADY_HAIR },
  y_memure:       { gender: 'f', tags: ['office'], shirt: LIGHT, jacket: [...SUITS, '#7a3a48'], pants: 'jacket', hairc: LADY_HAIR },
  y_basortulu:    { gender: 'f', tags: ['scarf', 'casual', 'young'], shirt: LIGHT, jacket: LADY_COATS, pants: DARK, scarf: SCARVES, hairc: HAIR },
  y_teyze:        { gender: 'f', tags: ['scarf', 'old'], shirt: LIGHT, jacket: LADY_COATS, pants: SKIRTS, scarf: SCARVES, hairc: GRAY },
  y_teyze2:       { gender: 'f', tags: ['old'], shirt: LIGHT, jacket: LADY_COATS, pants: SKIRTS, hairc: [...GRAY, '#8a5a3a'] },
  y_oglan:        { gender: 'm', tags: ['kid'], shirt: SHIRTS, pants: JEANS, hairc: HAIR },
  y_kizcocuk:     { gender: 'f', tags: ['kid'], shirt: SHIRTS, pants: JEANS, hairc: LADY_HAIR },
};

// Görünüşe (look) uyan kişilerden birini seçer. available: yüklenebilmiş modellerin adları.
export function pickCrowd(look, available) {
  let gender = look.gender || (look.scarf ? 'f' : look.mustache ? 'm' : null);
  const tag = look.player ? 'player' : look.kid ? 'kid' : look.scarf ? 'scarf' : look.apron ? 'apron'
    : look.hairc === '#cccccc' || look.hairc === '#bbbbbb' ? 'old'
    : look.jacket && look.shirt === '#f2f2f0' ? 'office' : look.worker ? 'worker' : look.young ? 'young' : look.mustache ? 'mustache' : null;
  if (tag === 'kid') gender = null;     // çocukların adı hep "Çocuk"
  const special = ['kid', 'player', 'apron', 'worker', 'crew'];   // bunlar istenmedikçe çıkmaz
  const all = available.filter(n => !gender || CROWD[n].gender === gender);
  let list = all.filter(n => tag ? CROWD[n].tags.includes(tag) : !special.includes(CROWD[n].tags[0]));
  if (look.old && list.some(n => CROWD[n].tags.includes('old'))) list = list.filter(n => CROWD[n].tags.includes('old'));
  if (!list.length) list = all.filter(n => !special.includes(CROWD[n].tags[0]));
  return randomPick(list.length ? list : available);
}

const PARTS = [null, 'shirt', 'pants', 'hairc', 'jacket', 'scarf', 'cap'];   // _region numarası → renk adı
const OLD_HAIR = { '#cccccc': 1, '#bbbbbb': 1 };
const variants = {};       // isim → [{ colors, geometry }]
const MAX_VARIANTS = 8;    // aynı istek için en çok bu kadar farklı renk takımı; sonra eskiler yeniden kullanılır

// İstenen renkler (mağaza önlüğü, takım forması...) aynen, istenmeyenler kişinin kendi renklerinden rastgele.
function chosenColors(name, look) {
  const cfg = CROWD[name], wanted = {};
  for (const part of PARTS) if (part && cfg[part] && look[part]) wanted[part] = look[part];
  if (OLD_HAIR[wanted.hairc]) delete wanted.hairc;            // "yaşlı" demek; kır saçın tonu değişsin
  if (look.apron) { if (cfg.tags.includes('apron')) wanted.jacket = look.apron; }
  else if (!cfg.jacket && look.jacket) wanted.shirt = look.jacket;     // ceketi olmayan modelde ceket rengi üste gider
  if (look.worker) { delete wanted.shirt; if (look.shirt) wanted.jacket = look.shirt; }
  return wanted;
}

export function paintCrowd(mesh, name, look) {
  const region = mesh.geometry.getAttribute('_region');
  if (!region) return;
  const cfg = CROWD[name], wanted = chosenColors(name, look), list = variants[name] ||= [];
  const fitting = list.filter(v => Object.keys(wanted).every(k => v.colors[k] === wanted[k]));
  let v = fitting.length >= MAX_VARIANTS ? randomPick(fitting) : null;
  if (!v) {
    const colors = {};
    for (const part of PARTS) if (part && cfg[part]) colors[part] = wanted[part] || (cfg[part] === 'jacket' ? colors.jacket : randomPick(cfg[part]));
    // 'jacket' yazan pantolon ceketle aynı renktir (takım elbise, tulum)
    if (cfg.pants === 'jacket' && !wanted.pants) colors.pants = colors.jacket;
    const rgb = PARTS.map(part => part && colors[part] ? linearColor(colors[part]) : null);
    const base = mesh.geometry.getAttribute('color'), out = new Uint16Array(base.count * 3);
    for (let i = 0; i < base.count; i++) {
      const c = rgb[region.getX(i)];
      out[i * 3] = Math.min(1, base.getX(i) * (c ? c.r : 1)) * 65535;
      out[i * 3 + 1] = Math.min(1, base.getY(i) * (c ? c.g : 1)) * 65535;
      out[i * 3 + 2] = Math.min(1, base.getZ(i) * (c ? c.b : 1)) * 65535;
    }
    // Şekil bilgisi ortak, sadece renkler yeni.
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(mesh.geometry.index);
    for (const [k, a] of Object.entries(mesh.geometry.attributes)) if (k !== 'color' && k !== '_region') geometry.setAttribute(k, a);
    geometry.setAttribute('color', new THREE.BufferAttribute(out, 3, true));
    v = { colors, geometry };
    list.push(v);
  }
  mesh.geometry = v.geometry;
}
