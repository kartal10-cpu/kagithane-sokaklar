// Mahalle karakterlerini üretir:  node tools/characters/build.mjs <çıktı klasörü> [isim isim ...]
// Hikâye kişilerinin tarifleri cast.mjs'te, sokaktaki insanlarınki crowd.mjs'te. İskelet brian.glb'den alınır (hareketler ona göre), oranları değiştirilir.
import fs from 'fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { ellipsoid, ball, rod, chain, smin, smax, smooth, mix, clamp, segmentDistance, gradient, toMesh } from './sculpt.mjs';
import { CAST } from './cast.mjs';
import { CROWD } from './crowd.mjs';
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend(); }); } };

function loadSkeleton(o) {
  const b = fs.readFileSync('public/models/people/brian.glb');
  const { nodes } = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)));
  const make = i => {
    const n = nodes[i], bone = new THREE.Bone();
    bone.name = n.name;
    if (n.translation) bone.position.fromArray(n.translation);
    if (n.rotation) bone.quaternion.fromArray(n.rotation);
    for (const c of n.children || []) if (nodes[c].translation) bone.add(make(c));
    return bone;
  };
  const hips = make(1);
  hips.traverse(q => {
    const n = q.name.slice(9);
    if (/^(Left|Right)(Leg|Foot)$/.test(n)) q.position.multiplyScalar(o.leg);
    if (/^(Left|Right)(ForeArm|Hand)$/.test(n)) q.position.multiplyScalar(o.arm);
    if (/^(Left|Right)Arm$/.test(n)) q.position.multiplyScalar(o.shoulder);
    if (/^Spine|^Neck$/.test(n)) q.position.y *= o.spine;
    if (/Hand(Thumb|Index|Middle|Ring|Pinky)/.test(n)) q.position.multiplyScalar(o.hand);
  });
  hips.position.y -= 82.3 * (1 - o.leg);
  return hips;
}
const hex = h => { const c = new THREE.Color(); c.setStyle(h, THREE.SRGBColorSpace); return [c.r, c.g, c.b]; };
const lerp3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const mul = (c, k) => c.map(v => v * k);

const MALE = { leg: .84, arm: .92, shoulder: 1, spine: 1, hand: 1.22, head: 1.13, belly: [14.5, 18, 11.5], chest: [17, 16, 11.8], hips: [15.5, 11, 11.5], bust: 0, round: 6.3, armR: 1, legR: 1,
  jaw: 11.6, chin: 3.6, cheek: 4.6, nose: 2.3, eye: 4.1, lid: 2.5, brow: [8, 8.6, 6.6, 1.15], smile: .8, neck: 6.7 };
const FEMALE = { ...MALE, arm: .88, shoulder: .8, spine: .95, hand: 1.08, head: 1.16, belly: [11.6, 17, 9], chest: [13.6, 14, 9.6], hips: [15, 11, 11.4], bust: 5.6, round: 4.6, armR: .76, legR: .86,
  jaw: 9.4, chin: 2.4, cheek: 4.6, nose: 1.3, eye: 4.8, lid: 3, lidTilt: .02, brow: [8.6, 9.6, 7.6, .62], smile: 1.3, mouthW: 3.5, blush: .7, neck: 4.8, lashes: true };
const KID = { ...MALE, leg: .74, arm: .84, shoulder: .74, spine: .84, hand: 1.1, head: 1.42, belly: [11.8, 15, 10], chest: [12.2, 13, 9.4], hips: [12.5, 10, 10.5], round: 4.4, armR: .74, legR: .8,
  jaw: 11, chin: 2.4, cheek: 5.2, nose: 1.5, eye: 4.6, lid: 3.2, lidTilt: .04, brow: [9, 9.8, 8, .85], smile: 1.8, mouthW: 4, neck: 4.8 };
const COLORS = { skin: '#d9a07a', flush: '#cf7a5c', stubble: '#8f7568', lip: '#b0604f', white: '#f7f3ea', irisRim: '#2e1c12', iris: '#6b4226', black: '#0c0a09', sole: '#1c1a19', shoe: '#33241c', hair: '#2a1c12', shirt: '#f0f0ec', pants: '#3a3f4a', button: '#d8b36a', mouth: '#4a1d18', gold: '#e8b53a' };

// Sokaktaki insanlarda oyunun boyadığı bölgeler (aynı numaralar src/world/toonPeople.js'te).
const REGIONS = { shirt: 1, collar: 1, pants: 2, skirt: 2, brows: 3, mustache: 3, beard: 3, jacket: 4, vest: 4, bib: 4, scarf: 5, cap: 6 };

async function build(name, spec, out) {
  const o = { ...(spec.body === 'f' ? FEMALE : spec.body === 'kid' ? KID : MALE), ...spec };
  const C = Object.fromEntries(Object.entries({ ...COLORS, ...spec.colors }).map(([k, v]) => [k, hex(v)]));
  if (o.tint) {
    const w = [1, 1, 1], soft = [.88, .88, .88];
    Object.assign(C, { shirt: w, jacket: w, vest: w, bib: w, skirt: w, cap: w, hair: soft, scarf: [.7, .7, .7], scarf2: w });
    if (!o.skirt) C.pants = w;
  }
  const regionOf = x => !o.tint || (o.skirt && x.f === pants) ? 0 : x.region ?? (/^Hair/.test(x.slot || '') ? 3 : REGIONS[x.f.name] || 0);
  C.brow ||= C.hair; C.mustache ||= C.hair; C.cap ||= C.pants;
  const hips = loadSkeleton(o);
  hips.updateMatrixWorld(true);
  const B = {}, bones = [];
  hips.traverse(b => { B[b.name.slice(9)] = b.getWorldPosition(new THREE.Vector3()).toArray(); bones.push(b); });
  const index = {}; bones.forEach((b, i) => index[b.name.slice(9)] = i);
  const hy = B.Hips[1], top = B.Spine2[1] - hy;           // top: kalçadan göğse yükseklik
  const add = (a, x, y, z) => [a[0] + x, a[1] + y, a[2] + z];
  const H = add(B.Head, 0, 14.5, 0);
  const h = (x, y, z, r) => [H[0] + x, H[1] + y, H[2] + z, r];
  const sideX = p => [Math.abs(p[0]), p[1], p[2]];
  const S = p => p[0] > 0 ? 'Left' : 'Right';

  // ---------- kafa ----------
  const skull = p => smin(ellipsoid(p, h(0, 2, -1), [14.2, 15.5, 15]), ellipsoid(p, h(0, -8, 1.5), [o.jaw, 10.5, 11.8]), 6);
  const eye = h(5.4, 1.4, 14.7 - o.eye), eyeR = o.eye;
  const face0 = p => {
    const q = sideX(p);
    let d = skull(p);
    d = smin(d, ellipsoid(q, h(7.2, -4.6, 8), [o.cheek + .2, 4.2, o.cheek]), 4);
    d = smin(d, ball(p, h(0, -15.2, 8.6), o.chin), 5);
    if (o.body !== 'f' && o.body !== 'kid') d = smin(d, rod(q, h(1.5, 5.6, 13.2), h(8, 5.6, 10.4), 1.6), 3);
    d = smax(d, -ball(q, h(5.4, 1.3, 14.6), eyeR - .7), 2.5);
    d = smin(d, chain(p, [h(0, 3.6, 13.4, o.nose * .55), h(0, -1, 15.6, o.nose * .72), h(0, -3.4, 16.4 + o.nose * .5, o.nose)], 2), 2);
    d = smin(d, ball(q, h(o.nose * .8, -4.2, 15.2 + o.nose * .2), o.nose * .58), 1.4);
    const e = ball(q, eye, eyeR + .55), y = q[1] - eye[1], z = q[2] - eye[2], tilt = (q[0] - eye[0]) * (o.lidTilt ?? .1);
    d = smin(d, smax(e, -(y - o.lid - z * .1 + tilt), .5), 2);
    if (o.bags) d = smin(d, smax(e, y + eyeR * .62 - z * .06, .5), 1.3);
    if (o.scarf) return d;
    let ear = ellipsoid(q, h(14.6, -.5, -1.5), [2.1, 5, 3.6]);
    ear = smax(ear, -ellipsoid(q, h(16.4, -.2, -.6), [1.4, 3.2, 2]), .8);
    return smin(d, ear, 1.4);
  };
  const surfZ = (f, x, y) => { let z = 26; while (z > 0 && f([H[0] + x, H[1] + y, H[2] + z]) > 0) z -= .08; return z; };
  const line = (pts, dz = 0) => pts.map(([x, y, r]) => h(x, y, surfZ(face0, x, y) + dz, r));
  const mw = o.mouthW ?? 4.6, my = -10.6;
  const lipLine = line([[-mw, my + o.smile, .5], [-mw * .5, my + o.smile * .25, .85], [0, my, .9], [mw * .5, my + o.smile * .25, .85], [mw, my + o.smile, .5]], -.35);
  const face = p => {
    const lower = add(p, 0, 1, 0);
    const d = smin(face0(p), smin(chain(p, lipLine, .8), chain(lower, lipLine, .8), .4), .7);
    return smin(d, rod(p, add(B.Neck, 0, -3, 0), add(B.Head, 0, 4, -1), o.neck + .1, o.neck), 3);
  };
  const mouthPts = line([[-mw, my + o.smile + .1, .2], [-mw * .5, my + o.smile * .25 - .5, .33], [0, my - .55, .36], [mw * .5, my + o.smile * .25 - .5, .33], [mw, my + o.smile + .1, .2]], .8);
  const mouth = p => chain(p, mouthPts, .3);
  const [b0, b1, b2, bt] = o.brow;
  const browPts = line([[2.1, b0, bt * .85], [5.8, b1, bt], [10, b2, bt * .5]], bt * .2);
  const brows = p => Math.max(chain(sideX(p), browPts, 1), o.browCut ? .55 - Math.abs(p[0] - 7.6 - (p[1] - H[1] - b1) * .3) : -99); // browCut: kaşta jilet çiziği
  const lashPts = [-1, -.5, 0, .5, 1, 1.35].map((a, i) => { const r = eyeR + .55, x = Math.sin(a * .82) * r, y = o.lid + .1 - x * (o.lidTilt ?? .1); return [eye[0] + x, eye[1] + y, eye[2] + Math.sqrt(Math.max(0, r * r - x * x - y * y)) + .15, i === 5 ? .2 : .42]; });
  lashPts[5][0] += 1.1; lashPts[5][1] += .7;
  const lashes = p => chain(sideX(p), lashPts, .2);
  const glasses = p => {
    const q = sideX(p), x = q[0] - eye[0], y = q[1] - eye[1] + .2, z = q[2] - eye[2] - eyeR - 1.3 + x * .12;
    const ring = Math.hypot(Math.hypot(x, y * 1.12) - 4.9, z) - .42;
    const bridge = rod(q, h(0, 2, 17.6), h(1, 2, 17.2), .4);
    // glasses: 'dark' → güneş gözlüğü, camlar dolu
    const lens = o.glasses === 'dark' ? Math.max(Math.hypot(x, y * 1.12) - 4.9, Math.abs(z) - .45) : 99;
    return Math.min(ring, lens, bridge, rod(q, [eye[0] + 4.7, eye[1] + .6, eye[2] + eyeR + .7], h(15.4, 1.8, -1), .42));
  };
  const z = surfZ(face0, 0, -7.6), z2 = surfZ(face0, 4, -8.6);
  const mustache = p => {
    const q = sideX(p), t = o.mustache === 'thin' ? .5 : o.mustache === 'mid' ? .78 : 1;
    const w = o.mustache === 'thin' ? .72 : 1;
    let d = chain(q, [h(0, -7.6, z + .5, 1.8 * t), h(3.6 * w, -8.4, z2 + .8, 2.4 * t), h(7.4 * w, -10.2, 12.8 + (1 - w) * 5, 1.8 * t), h(9.6 * w, -12, 10.4 + (1 - w) * 7, .7 * t)], 1.4);
    return d + Math.sin(q[0] * 2.4 - p[1] * .9) * .15;
  };
  const beard = p => {
    const q = sideX(p), x = q[0] - H[0], y = p[1] - H[1], z = p[2] - H[2];
    let d = face0(p) - (o.beardThick ?? 1.1) - Math.sin(x * 2 + y) * .1;
    d = smax(d, y + 6.4 - smooth(8, 13, x) * 6, 1);
    d = smax(d, 1.5 - z, 1);
    d = smax(d, -19.5 - y, 1);
    return smax(d, -(Math.hypot(x / 5.6, (y - my + .3) / 2.4) - 1) * 2.4 - (z < 4 ? 9 : 0), .6);
  };

  // ---------- saç ve başlık ----------
  const strands = (p, k) => k === 'curly' ? (Math.sin(p[0] * .95) * Math.sin(p[1] * .95 + 1) * Math.sin(p[2] * .95) * 1.7) : k === 'slick' ? Math.sin(p[0] * 1.7) * .22 : Math.sin(p[0] * 1.1 + p[2] * .5 + Math.sin(p[1] * .5)) * .28;
  const makeHair = (kind, vol = 1) => p => {
    const q = sideX(p), x = q[0] - H[0], y = p[1] - H[1], z = p[2] - H[2];
    const shell = skull(p) - .9;
    const earCut = -ellipsoid(q, h(15.5, -.8, -1), [4, 5, 3.6]);
    if (kind === 'sides') {
      let d = smax(shell - strands(p) * .4, z - 3.2 + smooth(-4, 3, y) * -1.5, .8);
      d = smax(d, -7.5 + smooth(0, 5, z) - y, .8);
      return smax(smax(d, earCut, .6), y - 12, .5);
    }
    if (kind === 'fade') {                                // sıfıra vurulmuş yanlar ve ense, bir yanda iki jilet çiziği
      let d = smax(skull(p) - .45, z - 4.4 + smooth(-4, 3, y) * -1.2, .5);
      d = smax(d, -8 + smooth(-7, 0, z) * 5 - y, .6);
      d = smax(smax(d, -ellipsoid(q, h(15.5, -.8, -1), [3.4, 4.6, 3.2]), .4), y - 12, .4);
      if (p[0] > 0) for (const c of [4.6, 2.4]) d = Math.max(d, Math.min(.55 - Math.abs(y - c - z * .22), 9 + z));
      return d;
    }
    if (kind === 'keko') {                                // üstü dolgun, kenarı keskin, önü düz perçem
      const edge = mix(7.2, 10.8, smooth(3, 10, z)) + smooth(-6, -13, z) * -1.5;
      let d = shell + .5 - 1.3 * smooth(6, 13, y) - strands(p) * 1.2;
      for (const a of [-9.6, -5.8, -1.9, 2, 5.9, 9.7]) {   // jöleli tutamlar: önde kısa perçem, üstte dik
        const w = Math.sin(a * 2.3), low = 11.6 + w * .9, front = a * a * .055;
        d = smin(d, chain(p, [h(a * .85, 16.4, 4, 2), h(a, 16.6 + w * .5, 10.6 - front * .6, 1.9), h(a + .9, low, 14.6 - front, .5)], .6), .5);
        for (const [z0, up] of [[4, 21.2], [-2, 20.6], [-8, 18.4]]) {
          const y0 = 15.6 - a * a * .035 - (z0 < -5 ? 1.6 : 0), b = a + (z0 ? 1 : 0) * Math.sin(z0) * .9;
          d = smin(d, rod(p, h(b, y0, z0), h(b * 1.06 + .6, up - a * a * .05 + w * .5, z0 + 2.6), 2.5, .4), .6);
        }
      }
      return smax(d, edge - y, .5);
    }
    const long = kind === 'long' || kind === 'bob', male = !long && kind !== 'pony';
    const line = !male ? 13.4 - Math.pow(Math.abs(p[0] - 4), 1.3) * (long ? .33 : .26) : (o.hairline ?? 12.4) - x * x * .02;
    const win = smax(y - line, (long ? 5 : male ? .5 : 2) - z + smooth(1, -7, y) * (long ? 0 : 2), 2.5);   // yüz penceresinin dışına uzaklık
    const grow = smooth(-.5, 5.5, win);
    let d = shell + .5 - grow * (vol * 2.2 * smooth(0, 13, y) + .5) - strands(p, kind) * smooth(-6, 4, y) * (.35 + grow * .65);
    if (kind === 'curly') d = Math.min(d, shell - grow * (vol * 2.8 * smooth(-2, 8, y) + strands(p, kind)));
    d = smax(d, -win, .8);
    if (kind === 'quiff') d = smin(d, chain(p, [h(7.5, 14, 7.5, 2.4), h(1, 16.4, 10.4, 3.4), h(-6, 15.6, 9.4, 3), h(-10.5, 11.5, 5.5, 2)], 3) - strands(p) * 1.1, 3);
    if (kind === 'slick') d = smin(d, ellipsoid(p, h(0, 15, 7), [9.5, 3.2, 6]) - strands(p, kind) * .9, 3);
    if (kind === 'messy') for (const [a, b, c, r] of [[-7, 14.5, 9, 3], [-2, 15.5, 11.4, 3.2], [4, 16, 10.6, 3.2], [9, 14.5, 7, 2.8], [-10, 15, 2, 3.4], [9, 17, 1, 3.4], [0, 18.5, 3, 3.6]]) d = smin(d, chain(p, [h(a, b, c, r), h(a * 1.15 + 2, b - 1.6, c + 3, r * .45)], 1), 1.6);
    if (!long) { d = smax(d, -8.5 + smooth(-7, -1, z) * 6.5 - y, .8); d = smax(d, earCut, .6); }
    if (long) {
      const L = kind === 'bob' ? .42 : 1;
      d = smin(d, chain(q, [h(5, 2, -11, 7), h(7, -14 * L, -10, 7), h(7.5, -27 * L, -9.5, 4.6)], 4) - strands(p) * .7, 4);
      d = smin(d, chain(q, [h(13, 5, 1, 3), h(14.4, -7 * L, 0, 3.8), h(12.6, -22 * L, .5, 2.4)], 3) - strands(p) * .5, 3);
    }
    if (kind === 'pony') { d = smin(d, chain(p, [h(0, 12, -13, 3), h(0, 13, -19, 4.4), h(0, 1, -24, 5), h(0, -14, -22, 3.4), h(0, -22, -18, .8)], 3) - strands(p) * .8, 1.5);
      d = smin(d, chain(q, [h(12, 9.5, 7, 1.6), h(14.2, 2, 6.2, 1.9), h(12.9, -9.5, 7.4, .6)], 2) - strands(p) * .3, 1.5); }
    return d;
  };
  const cap = p => {
    const y0 = p[1] - H[1] - 13.6, z0 = p[2] - H[2], c = Math.cos(.05), s = Math.sin(.05), q = [p[0], y0 * c + z0 * s, z0 * c - y0 * s];
    let d = ellipsoid(q, [0, -.4, .6], [16.6, 6.8, 17.6]);
    d = smin(d, ellipsoid(q, [0, -2, -.5], [15.9, 5.4, 16.4]), 2);
    d = smax(d, -4 - q[1], 1);
    d = smin(d, smax(ellipsoid(q, [0, -3.4, 13.5], [11.2, 2, 8.5]), -ellipsoid(q, [0, -6.2, 11], [10.6, 2.6, 8]), .5), 1);
    return smin(d, ball(q, [0, 7, 0], 1.1), .4);
  };
  const beanie = p => { const y = p[1] - H[1], z = p[2] - H[2]; let d = smin(skull(p) - 2, ellipsoid(p, h(0, 14, -2), [12, 8, 12.5]), 3) - Math.sin(p[0] * 1.6) * .15; d = smax(d, 7.5 + z * .12 - y, .8); return smin(d, smax(skull(p) - 3, Math.abs(y - 8.8 - z * .12) - 2, .8), .5); };
  const scarf = p => {
    const x = p[0], y = p[1] - H[1], z = p[2] - H[2];
    let d = skull(p) - 2.1 - Math.sin(Math.abs(x) * .8 + y * .5) * .2;
    d = smin(d, ellipsoid(p, h(0, -14, 1), [11.4, 9, 11]), 5);
    d = smin(d, ellipsoid(p, [0, B.Neck[1] - 1, .5], [14, 8.5, 12]), 6);
    d = smin(d, chain(p, [h(0, -10, -13, 4), h(0, -26, -15, 5), h(0, -37, -13.5, 1.5)], 4), 4);
    d = smax(d, -smax((Math.hypot(x / 11.3, (y + 2.2) / 12.4) - 1) * 11, 3 - z, 1.5), 1);
    return smax(d, B.Neck[1] - 13 - p[1], 1);
  };

  // ---------- gövde ----------
  const torso = p => {
    let d = ellipsoid(p, [0, hy + top * .34, 1 + (o.belly[2] - 11) * .4], o.belly);
    d = smin(d, ellipsoid(p, [0, hy + top * .88, .3], o.chest), 8);
    if (o.bust) d = smin(d, ellipsoid(sideX(p), [5.4, hy + top * .84, 6.4], [o.bust, o.bust, o.bust * .8]), 5);
    return smin(d, rod(p, add(B.LeftArm, -4, -1, 0), add(B.RightArm, 4, -1, 0), o.round), 6);
  };
  const hipBall = p => ellipsoid(p, [0, hy - 1, .8], o.hips);
  const A = o.armR;
  const sleeves = (p, end, extra = 0) => {               // end: 0..1 üst kol, 1..2 ön kol
    const s = S(p), a = B[s + 'Arm'], f = B[s + 'ForeArm'], w = B[s + 'Hand'];
    const e = end <= 1 ? lerp3(a, f, end) : lerp3(f, w, end - 1), lim = Math.abs(e[0]);
    let d = rod(p, a, f, 6.4 * A + extra, 5.7 * A + extra + (end <= 1 ? .7 : 0));
    if (end > 1) d = smin(d, rod(p, f, e, 5.7 * A + extra, 5.1 * A + extra), 2);
    return [smax(d, Math.abs(p[0]) - lim, .7), lim, e];
  };
  const sleeveEnd = { short: .62, roll: 1.42, long: 1.94 }[o.sleeve || 'long'];
  const tucked = !o.untucked;
  const waist = p => p[1] > hy - 20 ? smin(legSdf(p, o.shorts ? 1.12 : 1), hipBall(p) - (o.belly[0] > 16 ? 1 : 0), 5) : 30;
  const shirt = p => {
    const [sl, lim, e] = sleeves(p, sleeveEnd);
    let d = torso(p);
    if (!tucked) d = smin(d, waist(p) - 1, 5);
    d = smin(d, sl, 4);
    if (o.sleeve === 'roll') d = smin(d, Math.max(rod(p, lerp3(B[S(p) + 'ForeArm'], e, .7), e, 6.3 * A), Math.abs(p[0]) - lim - .6), .5);
    return smax(d, (tucked ? hy - 3 : hy - 7.5) - p[1], .6);
  };
  const collar = p => {
    const n = add(B.Neck, 0, 2.2, .4), x = p[0], y = p[1] - n[1] + (p[2] - n[2]) * .3, z = p[2] - n[2], r = Math.hypot(x, z), R = o.neck + 1.3;
    if (!o.collar) return Math.hypot(r - o.neck - 1.3, y + 2.2) - 1.15;
    const ring = Math.hypot(Math.max(Math.abs(r - R + y * .22) - .35, 0), Math.max(Math.abs(y) - (o.collar === 'high' ? 2.4 : 1.7), 0)) - .8;
    return smax(ring, -smax(Math.abs(x) - (o.collar === 'open' ? 3 : 1.2) - Math.max(0, 1.5 - y) * .55, -z, .8), .9);
  };
  const vest = p => {
    let d = torso(p) - 1.1;
    const armhole = Math.hypot(p[1] - B.LeftArm[1] + 1, p[2] * .85) - 9;
    d = smax(d, -smax(12.8 - Math.abs(p[0]), armhole, 1.5), 1.2);
    d = smax(d, -smax(Math.abs(p[0]) - (6.6 + Math.min(0, (p[1] - B.Neck[1]) * .235)), -2 - p[2], 1), 1.2);
    d = smax(d, p[1] - B.Neck[1] + 1.6 - Math.abs(p[0]) * .1, .6);
    return smax(d, hy - 5.5 + Math.abs(p[0]) * .12 * (p[2] > 0 ? 1 : 0) - p[1], .8);
  };
  // ceket: 'suit' (klapalı), 'zip' (fermuarlı), 'open' (önü açık)
  // track: parçalı modelde (Burak) ceketin yanında bir de fermuarlı eşofman üstü olur (Jacket_track).
  const J = o.jacket, T = o.track || J, sleeveExtra = o.split ? 1.7 : 1.2;
  const bottomOf = j => hy - (j?.long ?? 9), buttonOf = j => hy + top * (j?.type === 'zip' ? j.zipTo ?? .95 : .34);
  const jButton = buttonOf(J);
  const jacketOpen = (p, J = o.jacket) => {
    const y = p[1], jButton = buttonOf(J);
    if (J.type === 'open') return 4.6 + smooth(hy + 10, hy - 10, y) * 1.5 + smooth(jButton, B.Neck[1], y) * 1.5;
    if (J.type === 'zip') return Math.max(-3, (y - jButton) * .5);
    return y > jButton ? (y - jButton) * .3 : (jButton - y) * .12 - .4;
  };
  const jacketOf = J => p => {
    const [sl] = sleeves(p, 1.9, sleeveExtra);
    let d = smin(smin(torso(p), waist(p) - .7, 5) - (o.split ? 1.8 : 1.4), sl, 4);
    if (J.hood) d = smin(d, ellipsoid(p, add(B.Neck, 0, 0, -8), [11, 6, 6.5]), 4);
    if (J.type === 'zip' || J.collar) { const n = add(B.Neck, 0, 1.6, 0); d = smin(d, Math.hypot(Math.max(Math.abs(Math.hypot(p[0], p[2] - n[2]) - o.neck - 2.4) - .4, 0), Math.max(Math.abs(p[1] - n[1] + (p[2] - n[2]) * .3) - 2, 0)) - .9, 1.5); }
    d = smax(d, -smax(Math.abs(p[0]) - jacketOpen(p, J), -2 - p[2], 1), 1.2);
    return smax(d, bottomOf(J) - p[1], .8);
  };
  const jacket = jacketOf(J), trackTop = o.track ? jacketOf(o.track) : jacket;
  const bib = p => {                                     // önlük ve tulum
    const ov = o.bib === 'overall', y = p[1], x = Math.abs(p[0]);
    let d = smin(torso(p), waist(p) - .2, 5) - (ov ? 1 : 1.5);
    const upper = hy + top * .92, mid = hy + top * .42, w = mix(o.chest[0] * .78, o.chest[0] * .58, smooth(mid, upper, y));
    if (ov) d = smax(d, smin(y - mid, smax(x - w, 2 - p[2], 1), 2), 1);
    else d = smax(d, smax(x - (y < mid ? o.belly[0] * .92 : w), 1 - p[2], 1), 1);
    d = smax(d, y - upper, .8);
    return smax(d, (ov ? hy - 6 : hy - 15) - y, .8);
  };
  const front = (f, x, y) => { let z = 32; while (z > 0 && f([x, y, z]) > 0) z -= .1; return z; };
  const outer = o.vest ? vest : o.bib ? bib : shirt;
  // ---------- bacaklar ----------
  const R = o.legR;
  const legSdf = (p, r = 1) => {
    const s = S(p), u = B[s + 'UpLeg'], l = B[s + 'Leg'], f = B[s + 'Foot'], t = s === 'Left' ? 'Right' : 'Left';
    const d = smin(rod(p, u, l, 9 * R * r, 7.4 * R * r), rod(p, l, add(f, 0, -4, 0), 7.4 * R * r, 6.9 * R * r), 2);
    return smin(d, rod(p, B[t + 'UpLeg'], B[t + 'Leg'], 9 * R * r, 7.4 * R * r), 1);
  };
  const knee = B.LeftLeg[1];
  const pants = p => {
    let d = smin(legSdf(p, o.shorts ? 1.12 : 1), hipBall(p) - (o.belly[0] > 16 ? 1 : 0), 5);
    if (o.shorts) return smax(d, knee + 5 - p[1], .8);
    d += Math.sin(p[1] * 1.1 + p[2] * .3) * .22 * smooth(26, 14, p[1]);
    return smax(d, 5.6 - p[1], .8);
  };
  const shins = p => smax(smax(legSdf(p, .78), p[1] - knee - 8, .5), 5 - p[1], .5);
  const skirtTop = hy + 6, skirtEnd = o.skirt ?? 20;
  const skirt = p => {
    const t = clamp((skirtTop - p[1]) / (skirtTop - skirtEnd), 0, 1), a = Math.atan2(p[2], p[0]);
    const rx = mix(Math.max(o.hips[0] - 1.5, o.belly[0] + 1), o.hips[0] + 4.5, Math.sqrt(t)) + Math.sin(a * 9) * .7 * t, rz = mix(Math.max(o.hips[2] - 1, o.belly[2] + 1.6), o.hips[2] + 5.5, Math.sqrt(t)) + Math.sin(a * 9) * .7 * t;
    return smax((Math.hypot(p[0] / rx, (p[2] - .8) / rz) - 1) * Math.min(rx, rz), smax(p[1] - skirtTop, skirtEnd - p[1], .5), 1.5);
  };
  const F = o.foot ?? (o.body === 'f' ? .86 : o.body === 'kid' ? .84 : 1);
  const shoe = p => {
    const s = S(p), f = B[s + 'Foot'], t = B[s + 'Toe_End'];
    const dx = t[0] - f[0], dz = t[2] - f[2], l = Math.hypot(dx, dz) || 1, at = (k, y) => [f[0] + dx / l * k * F, y, f[2] + dz / l * k * F];
    let d = smin(rod(p, at(-3, 5), at(9, 4.2), 5.1 * F, 4.9 * F), ellipsoid(p, at(15, 3), [5.8 * F, 4.6, 7.5 * F]), 4);
    d = smin(d, rod(p, at(-1, 6), at(-1, 10), 5 * F, 5 * F), 2);
    const sole = smax(smin(rod(p, at(-3, 2), at(14, 2), 6 * F, 6.3 * F), ellipsoid(p, at(15, 2), [6.5 * F, 5, 8 * F]), 2), Math.abs(p[1] - 1.1) - 1.1, .4);
    return Math.min(smax(d, .5 - p[1], .3), sole);
  };
  const armSkin = p => {
    const s = S(p), a = B[s + 'Arm'], w = B[s + 'Hand'], f = B[s + 'ForeArm'], m = B[s + 'HandMiddle1'], k = o.hand / 1.22, g = o.gloves ? .7 : 0;
    let d = smin(rod(p, a, f, 5 * A, 4.6 * A), rod(p, f, w, 4.6 * A, 3.5 * Math.max(A, .8)), 1.5);
    d = smin(d, ellipsoid(p, lerp3(w, m, .62), [6.6 * k + g, 2.7 * k + g, 5.4 * k + g]), 2.5);
    for (const N of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) {
      const r = (N === 'Thumb' ? 2.1 : N === 'Pinky' ? 1.55 : 1.8) * k + g;
      d = smin(d, chain(p, [1, 2, 3, 4].map(i => [...B[s + 'Hand' + N + i], r * (i === 4 ? .85 : 1)])), N === 'Thumb' ? 1.6 : .7);
    }
    return d;
  };

  const buttonAt = (o.vest ? [2, 9, 16] : o.buttons || []).map(y => [o.vest ? 1.6 : 0, hy + y, front(J && J.type !== 'suit' ? shirt : J ? jacket : outer, o.vest ? 1.6 : .8, hy + y)]);
  const buttons = p => { let d = 1e9; for (const b of buttonAt) d = Math.min(d, ellipsoid(p, b, [1, 1, .7])); return d; };
  const tiePts = () => [[B.Neck[1] - 1, 1.5], [B.Neck[1] - 4, 1.1], [hy + top * 1.02, 1.5], [hy + top * .85, 1.8], [hy + top * .68, 2.1], [hy + top * .5, 2.3], [hy + top * .36, 1.4]].map(([y, r]) => [0, y, front(shirt, 0, y) - r * .3, r]);
  const tieP = o.tie ? tiePts() : [];
  const tie = p => { const z = tieP.reduce((a, t) => Math.abs(t[1] - p[1]) < Math.abs(a[1] - p[1]) ? t : a)[2]; return Math.max(chain(p, tieP, 1), Math.abs(p[2] - z - .3) - 1.5); };
  const trims = [];                                      // [renk, noktalar]
  const chainP = o.necklace ? Array.from({ length: 15 }, (_, i) => { const a = (i / 14 - .5) * 2, x = a * (o.neck + .5), y = B.Neck[1] - 1.5 - (1 - a * a) * 7; return [x, y, Math.max(front(shirt, x, y), 2) + .2, .55]; }) : [];
  const necklace = p => chain(p, chainP, .1);

  if (o.bib) {
    const yt = hy + top * .9, x0 = o.chest[0] * .5, x1 = o.neck + 2.2;
    for (const back of o.bib === 'overall' ? [1, -1] : [1]) {
      const at = (x, y) => { let z = 30; while (z > -4 && shirt([x, y, z * back]) > 0) z -= .1; return z * back; };
      trims.push(['bib', [0, .25, .5, .75, 1].map(t => { const x = mix(x0, x1, t), y = mix(yt - 3, B.Neck[1] - 1.5, t); return [x, y, at(x, y) - .5 * back, 1.35]; })]);
    }
  }
  if (T?.stripes) for (const dz of [-1.7, 1.7]) {
    const a = B.LeftArm, f = B.LeftForeArm, w = B.LeftHand, u = (q, r) => [q[0], q[1] + Math.sqrt((r + sleeveExtra) ** 2 - dz * dz) - .25, q[2] + dz, .75];
    trims.push(['white', [u(add(a, 1, 0, 0), 6.4 * A), u(f, 5.7 * A), u(lerp3(f, w, .86), 5.1 * A)]]);
    if (o.legStripe) { const g = (q, r) => [q[0] + Math.sqrt(r * r - dz * dz) - .25, q[1], q[2] + dz, .75]; trims.push([o.split ? 'legs' : 'white', [g(add(B.LeftUpLeg, 0, -14, 0), 8.6 * R), g(B.LeftLeg, 7.4 * R), g(add(B.LeftFoot, 0, 1, 0), 7 * R)]]); }
  }
  if (T?.type === 'zip') {
    const pts = [], y0 = bottomOf(T) + 1, y1 = buttonOf(T) - 1;
    for (let i = 0; i <= 8; i++) { const y = mix(y0, y1, i / 8); pts.push([0, y, front(trackTop, 0, y) - .25, .65]); }
    trims.push(['zip', pts]);
  }
  C.zip ||= C.white; C.legs = C.white;
  const trimSlot = { white: 'Jacket_stripes', zip: 'Jacket_stripes', legs: 'Bottoms_stripes' };
  const trimPart = c => { const L = trims.filter(t => t[0] === c); return L.length && { slot: trimSlot[c], opt: !!o.split, region: c === 'bib' ? 4 : 0, f: p => { const q = sideX(p); let d = 1e9; for (const t of L) d = Math.min(d, chain(q, t[1], .3)); return d; }, box: [[-Math.abs(B.LeftHand[0]), 5, -26], [Math.abs(B.LeftHand[0]), B.Neck[1] + 6, 30]], step: .7, bones: p => p[1] < hy - 10 ? ['Hips', S(p) + 'UpLeg', S(p) + 'Leg'] : c === 'white' ? upperBones(p) : spine, color: () => C[c] }; };

  // ---------- parçaları birleştir ----------
  const headOnly = ['Head'], spine = ['Hips', 'Spine', 'Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder'];
  const arms = s => [s + 'Arm', s + 'ForeArm', s + 'Hand'];
  const fingers = s => ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].flatMap(f => [1, 2, 3].map(i => s + 'Hand' + f + i));
  const HB = [[-24, H[1] - 25, -24], [24, H[1] + 25, 30]], reach = Math.abs(B.LeftHandMiddle4[0]) + 6, ay = B.LeftHand[1];
  const upperBox = [[-Math.abs(B.LeftHand[0]) - 4, hy - 16, -26], [Math.abs(B.LeftHand[0]) + 4, B.Neck[1] + 10, 30]];
  const upperBones = p => [...spine, ...arms(S(p)), ...(p[1] > B.Neck[1] - 1 ? ['Neck'] : [])];
  const skinFrom = Math.abs(sleeves([1, 0, 0], sleeveEnd)[1]) - 3;
  const skinColor = p => {
    const q = sideX(p), x = q[0], y = p[1] - H[1], z = p[2] - H[2];
    let c = C.skin;
    const g = (d, s) => Math.exp(-(d ** 2) / s);
    c = lerp3(c, C.flush, (o.blush ?? .5) * g(ball(q, h(7.8, -4, 12), 0), 26));
    c = lerp3(c, C.flush, .55 * g(ball(p, h(0, -4, 18), 0), 14));
    c = lerp3(c, C.flush, .4 * smooth(13, 16, x));
    if (o.stubble) c = lerp3(c, C.stubble, o.stubble * smooth(-5, -8, y) * smooth(-19, -15, y) * smooth(-4, 3, z));
    if (o.smudge) c = lerp3(c, C.black, .45 * smooth(2.6, 1.2, ball(p, h(9, -3.5, 11), 0)) + .35 * smooth(2.4, 1, ball(p, h(-6, 10, 12), 0)));
    const lip = Math.min(chain(p, lipLine), chain(add(p, 0, 1, 0), lipLine));
    return lerp3(c, C.lip, smooth(.7, 0, lip) * (o.body === 'f' ? .8 : .45) * smooth(6, 9, z));
  };
  const knit = p => .95 + .05 * Math.sin(p[0] * 2.6);
  const parts = [
    // Kadın ve çocukların yüzünde gölge hafif: ağız çevresi koyu kalınca sakal gibi duruyordu.
    { f: face, light: o.body === 'f' || o.body === 'kid' ? .7 : 0, box: HB, step: .8, bones: p => p[1] > B.Head[1] + 2 ? headOnly : ['Head', 'Neck', 'Spine2'], color: skinColor },
    { f: mouth, box: [h(-8, -16, 4), h(8, -4, 24)], step: .4, bones: () => headOnly, color: () => C.mouth },
    { f: armSkin, box: [[-reach, ay - 14, -20], [reach, ay + 12, 22]], step: 1, skip: p => Math.abs(p[0]) < skinFrom, bones: p => [...arms(S(p)), ...fingers(S(p))], color: p => o.gloves && Math.abs(p[0]) > Math.abs(B.LeftHand[0]) - 3 ? (Math.abs(p[0]) < Math.abs(B.LeftHand[0]) + 1 ? C.white : C.glove) : lerp3(C.skin, C.flush, .3 * smooth(Math.abs(B.LeftHandMiddle2[0]), Math.abs(B.LeftHandMiddle4[0]), Math.abs(p[0]))) },
    { f: shirt, slot: 'Tops', box: upperBox, step: 1.5, bones: upperBones, color: () => C.shirt },
    !o.scarf && { f: collar, slot: o.collar ? null : 'Tops', box: [[-14, B.Neck[1] - 8, -14], [14, B.Neck[1] + 11, 16]], step: .75, bones: () => ['Neck', 'Spine2'], color: () => C.collar || C.shirt },
    o.vest && { f: vest, box: upperBox, step: 1.1, bones: () => spine, color: p => mul(C.vest, (p[2] > 5 && Math.abs(p[0]) < .55 ? .6 : 1) * knit(p)) },
    J && { f: jacket, slot: 'Jacket', opt: true, box: upperBox, step: 1.3, bones: upperBones, color: p => {
      const w = jacketOpen(p), x = Math.abs(p[0]);
      if (J.type === 'suit' && p[2] > 2 && p[1] > jButton && x < w + 3.4 && p[1] < B.Neck[1]) return mul(C.jacket, .68);
      return C.jacket;
    } },
    o.track && { f: trackTop, slot: 'Jacket_track', opt: true, box: upperBox, step: 1.3, bones: upperBones, color: () => C.jacket },
    o.bib && { f: bib, box: [[-26, hy - 18, -24], [26, B.Neck[1], 30]], step: 1.2, bones: p => o.bib === 'overall' || p[1] > hy - 4 ? spine : ['Hips'], color: p => {
      const y = p[1] - hy - top * .62, pocket = p[2] > 4 && Math.abs(p[0]) < 5 && Math.abs(y) < 4 && (Math.abs(p[0]) > 4.1 || Math.abs(y) > 3.1);
      return mul(C.bib, pocket ? .7 : 1);
    } },
    buttonAt.length && { f: buttons, box: [[-2, hy - 1, 0], [4, B.Neck[1], 32]], step: .45, bones: () => spine, color: () => C.button },
    trimPart('bib'), trimPart('white'), trimPart('zip'), trimPart('legs'),
    o.tie && { f: tie, box: [[-4, hy, 0], [4, B.Neck[1] + 3, 30]], step: .6, bones: () => spine, color: p => mul(C.tie, Math.sin((p[0] + p[1]) * 1.4) > .6 ? 1.6 : 1) },
    o.necklace && { f: necklace, box: [[-12, hy + 10, 0], [12, B.Neck[1] + 3, 28]], step: .5, bones: () => ['Spine2'], color: () => C.gold },
    { f: pants, slot: 'Bottoms', box: [[-28, 3, -22], [28, hy + 14, 26]], step: 1.6, bones: p => ['Hips', S(p) + 'UpLeg', S(p) + 'Leg'], color: () => C.pants },
    o.shorts && { f: shins, box: [[-26, 3, -18], [26, knee + 10, 22]], step: 1.2, bones: p => [S(p) + 'UpLeg', S(p) + 'Leg'], color: p => p[1] < knee - 6 ? (p[1] > knee - 9 ? C.white : C.sock) : C.skin },
    o.skirt && { f: skirt, box: [[-26, skirtEnd - 3, -26], [26, skirtTop + 3, 28]], step: 1.4, pow: 2.2, bones: p => p[1] > hy - 6 ? ['Hips'] : ['Hips', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'], color: p => mul(C.skirt, .94 + .06 * Math.sin(Math.atan2(p[2], p[0]) * 9)) },
    { f: shoe, box: [[-30, -1, -14], [30, 17, 36]], step: 1.1, bones: p => p[2] > B[S(p) + 'ToeBase'][2] + 1 ? [S(p) + 'Foot', S(p) + 'ToeBase'] : [S(p) + 'Foot'], color: p => p[1] < 2.2 ? C.sole : o.sneaker && p[2] > B.LeftToeBase[2] + 5 ? C.white : C.shoe },
    { f: brows, slot: 'Brows', box: HB, step: .55, bones: () => headOnly, color: () => C.brow },
    o.lashes && { f: lashes, box: h(-13, -3, 4).slice(0, 3) && [h(-13, -3, 4).slice(0, 3), h(13, 9, 24).slice(0, 3)], step: .4, bones: () => headOnly, color: () => C.black },
    o.glasses && { f: glasses, box: [h(-18, -7, -4).slice(0, 3), h(18, 9, 24).slice(0, 3)], step: .5, bones: () => headOnly, color: () => C.glasses || C.black },
    o.mustache && { f: mustache, slot: 'Mustache', opt: true, box: HB, step: .6, bones: () => headOnly, color: () => C.mustache },
    o.beard && { f: beard, slot: 'Beard', opt: true, box: HB, step: .8, bones: () => headOnly, color: () => C.beard || C.hair },
    o.scarf && { f: scarf, box: [[-26, H[1] - 48, -26], [26, H[1] + 25, 28]], step: 1, bones: p => p[1] > B.Head[1] + 3 ? headOnly : ['Head', 'Neck', 'Spine2'], color: p => { const a = Math.sin(p[0] * .75 + 1) * Math.sin(p[1] * .75) * Math.sin(p[2] * .75 + 2); return lerp3(C.scarf, C.scarf2, smooth(.3, .62, a) * .8); } },
    ...[].concat(o.hair || []).map(k => ({ f: makeHair(k, o.vol), slot: 'Hair_' + k, opt: true, box: [h(-26, -40, -30).slice(0, 3), h(26, 26, 26).slice(0, 3)], step: k === 'fade' ? .6 : .95, bones: () => headOnly, color: p => mul(C.hair, .9 + .22 * smooth(0, 1, Math.sin(p[0] * 1.1 + p[2] * .5))) })),
    o.cap && { f: cap, slot: 'Cap_kasket', opt: true, box: HB, step: .9, bones: () => headOnly, color: () => C.cap },
    o.beanie && { f: beanie, slot: 'Cap_bere', opt: true, box: HB, step: .9, bones: () => headOnly, color: () => C.cap },
  ].filter(Boolean);
  // Seçmeli parçalar (Barış'ın kıyafetleri) başka parçaların üstüne gölge düşürmesin.
  // Gölge 10 cm'den uzağa bakmaz: noktaya 10 cm'den uzak kutulardaki parçaları hiç hesaplama.
  const solids = parts.filter(x => !(o.split && x.opt) && ![mouth, lashes, buttons, necklace].includes(x.f));
  const scene = p => {
    let d = 11;
    for (const { f, box: [a, b] } of solids) {
      let q = 0; for (let i = 0; i < 3; i++) q = Math.max(q, a[i] - p[i], p[i] - b[i]);
      if (q < d) d = Math.min(d, f(p));
    }
    return d;
  };

  const cover = o.split ? {} : { shirt: [J && jacket, o.vest && vest, o.bib && bib], pants: [!tucked && shirt, J && jacket, o.bib && bib, o.skirt && skirt], face: [o.scarf && scarf, ...parts.filter(x => /^Hair|^Cap/.test(x.slot || '')).map(x => x.f)], armSkin: [shirt] };
  for (const x of parts) { const list = (cover[x.f.name] || []).filter(Boolean), old = x.skip; if (list.length) x.skip = p => old?.(p) || list.some(f => f(p) < -.45); }
  const boneSeg = {};
  for (const n in B) { const c = bones[index[n]].children.find(c => /^(Spine\d?|Neck|Head|HeadTop_End|(Left|Right)(Arm|ForeArm|Hand|Leg|Foot|ToeBase|Toe_End|HandMiddle1|Hand\w+[234]))$/.test(c.name.slice(9))); boneSeg[n] = [B[n], c ? B[c.name.slice(9)] : B[n]]; }
  boneSeg.Hips = [add(B.Hips, -7, -2, 0), add(B.Hips, 7, -2, 0)];
  const groups = {};
  const group = n => groups[n] ||= { P: [], N: [], K: [], SI: [], SW: [], T: [], Z: [], keep: 0 };
  let region = 0;
  function vertex(G, p, n, c, list, occlude, pow = 5, light = 0) {
    let ao = 1;
    if (occlude) { let s = 0; for (const [t, w] of [[1.2, .34], [2.8, .2], [5.5, .1], [10, .045]]) s += Math.max(0, t - scene([p[0] + n[0] * t, p[1] + n[1] * t, p[2] + n[2] * t])) * w; ao = clamp(1 - s * .5, .42, 1); }
    ao = mix(ao, 1, light);
    let w = list.map(b => [index[b], 1 / Math.pow(segmentDistance(p, ...boneSeg[b]) + 1.2, pow)]).sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (list === headOnly || list.includes('Neck') && list.length < 4) { const t = smooth(B.Head[1] - 4, B.Head[1] + 5, p[1]) * (o.head - 1) + 1; p = [p[0] * t, B.Head[1] + (p[1] - B.Head[1]) * t, B.Head[2] + (p[2] - B.Head[2]) * t]; }
    G.Z.push(region); G.P.push(...p); G.N.push(...n); G.K.push(c[0] * ao, c[1] * ao, c[2] * ao);
    const sum = w.reduce((a, b) => a + b[1], 0); while (w.length < 4) w.push([0, 0]);
    G.SI.push(...w.map(x => x[0])); G.SW.push(...w.map(x => x[1] / sum));
  }
  for (const x of parts) {
    const slot = o.split && x.slot, G = group(slot || 'Body');
    const m = toMesh(x.f, x.box[0], x.box[1], x.step), base = G.P.length / 3, keep = []; region = regionOf(x);
    for (let i = 0; i < m.pos.length; i += 3) { const p = m.pos.slice(i, i + 3); keep.push(!x.skip || !x.skip(p)); vertex(G, p, gradient(x.f, p, x.step * .4).slice(0, 3), slot ? [1, 1, 1] : x.color(p), x.bones(p), true, x.pow, x.light); }
    if (!m.tri.length) console.log(name, 'BOŞ PARÇA', x.slot || x.f.name);
    for (let i = 0; i < m.tri.length; i += 3) { const [a, b, c] = [m.tri[i], m.tri[i + 1], m.tri[i + 2]]; if (keep[a] || keep[b] || keep[c]) G.T.push(a + base, b + base, c + base); }
  }
  // Gözler en sonda durur; küçültürken dokunulmaz (keep), yoksa yuvarlaklığı bozuluyor.
  const G = group('Body'); region = 0;
  for (const s of [1, -1]) for (const [r, a, col, dx, dy, seg] of [[eyeR, 1.75, C.white, 0, 0, 16], [eyeR + .06, .54, C.irisRim, 0, 0, 18], [eyeR + .1, .46, C.iris, 0, 0, 18], [eyeR + .14, .25, C.black, 0, 0, 14], [eyeR + .2, .09, C.white, .16, .2, 8]]) {
    const g = new THREE.SphereGeometry(r, seg, a > 1 ? 6 : 2, 0, Math.PI * 2, 0, a); g.rotateX(Math.PI / 2 - .04 - dy); g.rotateY(dx - s * .05);
    const base = G.P.length / 3, gp = g.attributes.position, gn = g.attributes.normal;
    for (let i = 0; i < gp.count; i++) vertex(G, [gp.getX(i) + eye[0] * s, gp.getY(i) + eye[1], gp.getZ(i) + eye[2]], [gn.getX(i), gn.getY(i), gn.getZ(i)], col, headOnly, false);
    for (const i of g.index.array) G.T.push(i + base);
    G.keep += g.index.count;
  }
  const root = new THREE.Group(); root.name = name; root.add(hips);
  const skeleton = new THREE.Skeleton(bones);
  let tris = 0;
  for (const [n, G] of Object.entries(groups)) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(G.P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(G.N, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(G.K, 3));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(G.SI, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(G.SW, 4));
    if (o.tint) geo.setAttribute('_region', new THREE.Float32BufferAttribute(G.Z, 1));
    geo.setIndex(G.T); tris += G.T.length / 3;
    const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, metalness: 0 }));
    mesh.name = n; mesh.userData.keep = G.keep;
    root.add(mesh); root.updateMatrixWorld(true);
    mesh.bind(skeleton, new THREE.Matrix4());
  }
  root.scale.setScalar(.01);
  const buf = await new Promise((ok, no) => new GLTFExporter().parse(root, ok, no, { binary: true }));
  fs.writeFileSync(`${out}/${name}.glb`, Buffer.from(buf));
  console.log(name, tris, 'üçgen');
}
const [, , out, ...names] = process.argv;
for (const n of names.length ? names : [...Object.keys(CAST), ...Object.keys(CROWD)]) await build(n, CAST[n] || { ...CROWD[n], tint: true }, out);
