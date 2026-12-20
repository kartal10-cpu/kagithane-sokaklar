// Bölgelere ayrılmış toplu çizim (InstancedMesh).
// Binlerce ağacı tek bir InstancedMesh ile çizmek hızlıdır ama Three.js onu tek parça sayar:
// bir tanesi bile ekrandaysa hepsini (şehrin öbür ucundakiler dahil) çizer, gölgede de bir kez daha.
// Bu sınıf aynı işi şehri kareler halinde bölerek yapar: ekranda (ya da gölge alanında) olmayan kareler hiç çizilmez.
// Kullanımı InstancedMesh gibidir: setMatrixAt / setColorAt, sonra addTo(scene).
import * as THREE from 'three';

const CHUNK = 160;  // karenin kenarı (metre)

export class ChunkedInstances {
  constructor(geometry, material, count) {
    this.geometry = geometry; this.material = material; this.count = count;
    this.matrices = new Array(count); this.colors = null;
    this.castShadow = false; this.receiveShadow = false;
    this.meshes = []; this.where = null;  // where[i] = [mesh, o mesh içindeki sıra]
  }
  setMatrixAt(i, matrix) {
    if (this.where) { const [mesh, k] = this.where[i]; mesh.setMatrixAt(k, matrix); return; }
    this.matrices[i] = matrix.clone();
  }
  setColorAt(i, color) {
    if (this.where) { const [mesh, k] = this.where[i]; mesh.setColorAt(k, color); return; }
    (this.colors || (this.colors = new Array(this.count)))[i] = color.clone();
  }
  // Sahneye ekledikten sonra setMatrixAt ile değişiklik yapıldıysa çağır
  update() {
    for (const m of this.meshes) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); }
  }
  addTo(scene) {
    const groups = new Map(), pos = new THREE.Vector3();
    for (let i = 0; i < this.count; i++) {
      if (!this.matrices[i]) continue;
      pos.setFromMatrixPosition(this.matrices[i]);
      const key = Math.floor(pos.x / CHUNK) + ',' + Math.floor(pos.z / CHUNK);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(i);
    }
    this.where = new Array(this.count);
    for (const list of groups.values()) {
      const mesh = new THREE.InstancedMesh(this.geometry, this.material, list.length);
      list.forEach((i, k) => {
        mesh.setMatrixAt(k, this.matrices[i]);
        if (this.colors && this.colors[i]) mesh.setColorAt(k, this.colors[i]);
        this.where[i] = [mesh, k];
      });
      mesh.castShadow = this.castShadow; mesh.receiveShadow = this.receiveShadow;
      mesh.computeBoundingSphere();  // ekranda mı diye bakılırken bu kürenin sınırı kullanılır
      scene.add(mesh);
      this.meshes.push(mesh);
    }
    this.matrices = null; this.colors = null;
  }
}

// Birleştirilmiş dev bir parçayı (ör. şehirdeki bütün apartman duvarları) karelere böler.
// Her üçgen, ortasının düştüğü kareye gider. Görüntü aynı kalır; ama artık ekranda olmayan kareler çizilmez.
// Sadece GeometryBuilder'ın yaptığı türden (indeksiz) parçalar için.
export function addSplitByArea(scene, mesh, chunk = CHUNK) {
  const geo = mesh.geometry;
  if (geo.index) { scene.add(mesh); return [mesh]; }
  const attrs = Object.keys(geo.attributes);
  const pos = geo.attributes.position, triCount = pos.count / 3;
  const groups = new Map();
  for (let t = 0; t < triCount; t++) {
    const i = t * 3;
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    const key = Math.floor(cx / chunk) + ',' + Math.floor(cz / chunk);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  }
  const parts = [];
  for (const tris of groups.values()) {
    const g = new THREE.BufferGeometry();
    for (const name of attrs) {
      const src = geo.attributes[name], size = src.itemSize, out = new Float32Array(tris.length * 3 * size);
      tris.forEach((t, k) => out.set(src.array.subarray(t * 3 * size, (t + 1) * 3 * size), k * 3 * size));
      g.setAttribute(name, new THREE.BufferAttribute(out, size));
    }
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mesh.material);
    m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow;
    scene.add(m); parts.push(m);
  }
  geo.dispose();
  return parts;
}
