// Birçok küçük kutuyu tek parça halinde birleştiren geometri yardımcısı.
import * as THREE from 'three';

// ---------------- geometry builder ----------------
export class GeometryBuilder {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
  }

  quad(a, b, c, d, nrm, uv, col) {
    // a,b,c,d CCW seen from front
    const P = this.p, N = this.n, U = this.u, Cc = this.c;
    for (const v of [a, b, c, a, c, d]) P.push(v[0], v[1], v[2]);
    for (let i = 0; i < 6; i++) {
      N.push(nrm[0], nrm[1], nrm[2]);
      Cc.push(col.r, col.g, col.b);
    }
    const [u0, v0, u1, v1] = uv;
    U.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }

  box(x0, y0, z0, x1, y1, z1, col, uvm, top) {
    // walls + optional top; uvm: units per u/v (window units)
    const uw = uvm || 0, c = col;
    const W = x1 - x0, D = z1 - z0, H = y1 - y0;
    const fu = l => uw ? l / uw[0] : 1, fv = uw ? H / uw[1] : 1, vb = uw ? (y0 - uw[2]) / uw[1] : 0;
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], [0, vb, fu(W), vb + fv], c);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], [0, vb, fu(W), vb + fv], c);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], [0, vb, fu(D), vb + fv], c);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], [0, vb, fu(D), vb + fv], c);
    if (top !== false) {
      this.quad(
        [x0, y1, z1],
        [x1, y1, z1],
        [x1, y1, z0],
        [x0, y1, z0],
        [0, 1, 0],
        top === 'uv' ? [0, 0, W / 4, D / 4] : [.01, .99, .02, .99],
        c
      );
    }
  }

  mesh(mat, shadow) {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = shadow !== false;
    m.receiveShadow = true;
    return m;
  }
}

export const whiteColor = new THREE.Color(1, 1, 1);
