// Hikaye karakterleri (NPC): kim nerede durur, isim etiketleri.
import * as THREE from 'three';
import { places, shops } from '../world/cityBuild.js';
import { pushOutOfObstacles } from '../world/collision.js';
import { createPerson } from '../world/models.js';
import { npcs, clockMinutes } from '../core/state.js';

// ---------------- NPC definitions ----------------
export const findShop = id =>
  shops.find(s => s.id === id) || { x: 0, z: 0, fx: 0, fz: 0, nx: 0, nz: 1, name: id, col: '#555', int: 'dukkan', id };
export const offsetPos = (s, dx, dz) => ({ x: s.x + (dx || 0), z: s.z + (dz || 0) });
export const npcDefs = {
  ali: {
    name: 'Minik Ali',
    o: { shirt: '#c0392b', pants: '#3a3f55', scale: .75, hairc: '#2a1c12', template: 'remy', toon: 'ali' },
    pos: h =>
      h < 21
        ? { x: places.busStopDere.x + 3, z: places.busStopDere.z - 2 }
        : { x: places.home.x + 6, z: places.home.z },
  },
  husnu: {
    name: 'Hüsnü Amca',
    o: {
      shirt: '#6b5a46',
      jacket: '#4a3f33',
      pants: '#3a3a3a',
      hairc: '#cfcfcf',
      mustache: true,
      cap: '#3a3530',
      template: 'brian',
      toon: 'husnu',
    },
    pos: h => offsetPos(findShop('cinaralti'), 2, 0),
  },
  cengo: {
    name: 'Cengo',
    o: { shirt: '#1f1f1f', jacket: '#2f3b4f', pants: '#2b3a52', hairc: '#1d1611', template: 'remy', toon: 'cengo' },
    pos: h =>
      h < 17
        ? offsetPos(findShop('cinaralti'), -2.5, 0)
        : h < 22
          ? { x: places.park.x + 24, z: places.park.z + 6 }
        : offsetPos(findShop('emekli'), 2, 0),
  },
  sukru: {
    name: 'Bakkal Şükrü',
    o: {
      shirt: '#efe9df',
      apron: '#2c6fbb',
      pants: '#3a3a3a',
      hairc: '#5a4a3a',
      mustache: true,
      template: 'brian',
      toon: 'sukru',
    },
    pos: h => offsetPos(findShop('sukru'), 1.5, 0),
  },
  yasar: {
    name: 'Berber Yaşar',
    o: { shirt: '#f4f4f4', pants: '#222', hairc: '#111', mustache: true, template: 'josh', toon: 'yasar' },
    pos: h => offsetPos(findShop('yasar'), 1.5, 0),
  },
  kemal: {
    name: 'Kemal Usta',
    o: { shirt: '#34495e', pants: '#34495e', hairc: '#9a9a9a', mustache: true, template: 'joe', toon: 'kemal' },
    pos: h => offsetPos(findShop('kemal'), 2, 0),
  },
  deniz: {
    name: 'Deniz',
    o: { shirt: '#c86b3c', pants: '#2b3a52', hairc: '#3b2a1d', template: 'elizabeth', toon: 'deniz' },
    pos: h => offsetPos(findShop('kose'), 2, 0),
  },
  tuna: {
    name: 'Tuna',
    o: { shirt: '#ffffff', jacket: '#1b2631', pants: '#1b2631', hairc: '#2a1c12', template: 'josh', toon: 'tuna' },
    pos: h => offsetPos(findShop('dem'), 2, 0),
  },
  kadir: {
    name: 'Sarı Kadir',
    o: { shirt: '#e5c35a', jacket: '#3b2f1f', pants: '#222', hairc: '#c9a33a', template: 'remy', toon: 'kadir' },
    pos: h => offsetPos(findShop('depo'), 3, 0),
  },
  ferhat: {
    name: 'Ferhat Bey',
    o: { shirt: '#f4f4f4', jacket: '#2c2c2c', pants: '#2c2c2c', hairc: '#7a7a7a', template: 'joe', toon: 'ferhat' },
    pos: h => offsetPos(findShop('ferhat'), 2, 0),
  },
  gulsum: {
    name: 'Gülsüm Teyze',
    o: { scarf: '#7a3a5a', shirt: '#5a4a4a', pants: '#3a2f2f', template: 'martha', toon: 'gulsum' },
    pos: h => offsetPos(findShop('cicek'), -3, 0),
  },
  // hidden: sadece hikâye bir yere koyunca (placeNpc) görünürler
  elif: {
    name: 'Elif',
    hidden: true,
    o: { shirt: '#2c6fbb', pants: '#2a2a2a', hairc: '#3b2a1d', template: 'megan', toon: 'elif' },
    pos: h => ({ x: places.home.x + 3, z: places.home.z }),
  },
  riza: {
    name: 'Rıza',
    hidden: true,
    o: { shirt: '#e0a02a', pants: '#1f1f1f', hairc: '#1d1611', template: 'remy', toon: 'riza' },
    pos: h => offsetPos(findShop('depo'), -3, 0),
  },
};

// Hikâye kişileri hazır modelle çıkar (yüklenemezse kutu insan). İsim etiketi modelin büyütmesinden etkilenmesin:
// dünyadaki yüksekliği ve boyu kutu insandakiyle aynı kalır.
export function spawnNpcs() {
  for (const id in npcDefs) {
    const d = npcDefs[id];
    const m = createPerson({ ...d.o, model: true });
    const tag = createNameTag(d.name);
    tag.position.set(0, 2.35, 0);
    if (m.userData.rig) {
      const k = (d.o.scale || 1) / m.scale.y;
      tag.position.y = 2.35 * k;
      tag.scale.multiplyScalar(k);
    }
    m.add(tag);
    npcs[id] = { id, name: d.name, m, def: d, visible: true };
    placeNpc(id);
  }
}

export function placeNpc(id) {
  const n = npcs[id];
  const p = n.def.pos(Math.floor(clockMinutes / 60) % 24);
  const [x, z] = pushOutOfObstacles(p.x, p.z, .4);
  n.m.position.set(x, .16, z);
  n.x = x;
  n.z = z;
  if (n.def.hidden) n.m.visible = false;
}

export function createNameTag(t) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = '700 40px Barlow,system-ui';
  const w = ctx.measureText(t).width + 30;
  c.width = w;
  c.height = 56;
  ctx.fillStyle = 'rgba(0,0,0,.55)';
  ctx.fillRect(0, 0, w, 56);
  ctx.font = '700 40px Barlow,system-ui';
  ctx.fillStyle = '#f2c14e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(t, w / 2, 30);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthWrite: false }));
  s.scale.set(.45 * w / 56, .45, 1);
  return s;
}

// story-temporary positions override
export const npcOverrides = {};

export function setNpcPosition(id, x, z) {
  npcOverrides[id] = { x, z };
  const n = npcs[id];
  const [px, pz] = pushOutOfObstacles(x, z, .4);
  n.m.position.set(px, .16, pz);
  n.x = px;
  n.z = pz;
  if (n.def.hidden) n.m.visible = true;
}

export function clearNpcOverride(id) {
  delete npcOverrides[id];
  placeNpc(id);
}
