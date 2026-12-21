// Üretilen modeli küçültür (üçgen azaltma + sıkı sayı biçimi): node shrink.mjs <giriş klasörü> <çıkış klasörü>
// Gereken paketler oyuna dahil değildir; ayrı bir klasöre kurulup oradan çalıştırılır:
//   npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
import fs from 'fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { quantize } from '@gltf-transform/functions';
import { MeshoptSimplifier as M } from 'meshoptimizer';
await M.ready;
const [, , from, to, ratio = .13] = process.argv, io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const file of fs.readdirSync(from).filter(f => f.endsWith('.glb'))) {
  const d = await io.read(`${from}/${file}`); let total = 0;
  for (const node of d.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const keep = node.getExtras().keep || mesh.getExtras().keep || 0;
    for (const p of mesh.listPrimitives()) {
      const all = new Uint32Array(p.getIndices().getArray()), ix = all.slice(0, all.length - keep), eyes = all.slice(all.length - keep);
      const P = new Float32Array(p.getAttribute('POSITION').getArray()), N = p.getAttribute('NORMAL').getArray(), CA = p.getAttribute('COLOR_0'), C = CA.getArray(), cs = CA.getElementSize(), n = P.length / 3, A = new Float32Array(n * 6);
      for (let k = 0; k < n; k++) for (let q = 0; q < 3; q++) { A[k * 6 + q] = N[k * 3 + q]; A[k * 6 + 3 + q] = C[k * cs + q]; }
      const [s] = M.simplifyWithAttributes(ix, P, 3, A, 6, [.25, .25, .25, .9, .9, .9], null, Math.floor(ix.length * ratio / 3) * 3, .05, []);
      const r = new Uint32Array(s.length + eyes.length); r.set(s); r.set(eyes, s.length);
      const map = new Int32Array(n).fill(-1); let c = 0; for (const v of r) if (map[v] < 0) map[v] = c++;
      for (const sem of p.listSemantics()) { const a = p.getAttribute(sem), z = a.getElementSize(), src = a.getArray(), dst = new src.constructor(c * z); for (let v = 0; v < n; v++) if (map[v] >= 0) for (let q = 0; q < z; q++) dst[map[v] * z + q] = src[v * z + q]; a.setArray(dst); }
      p.getIndices().setArray(new (c < 65536 ? Uint16Array : Uint32Array)(r.map(v => map[v]))); total += r.length / 3;
    }
  }
  await d.transform(quantize({ pattern: /^(NORMAL|COLOR_0|JOINTS_0|WEIGHTS_0)$/, quantizeNormal: 10, quantizeColor: 12, quantizeWeight: 8 }));
  await io.write(`${to}/${file}`, d);
  console.log(file, total, 'üçgen', Math.round(fs.statSync(`${to}/${file}`).size / 1024), 'KB');
}
