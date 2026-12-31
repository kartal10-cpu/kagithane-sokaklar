// Uzaktaki nesneleri çizmeme (mesafe ayıklama).
// Sis yüzünden uzaktaki şeyler zaten görünmüyor ama ekran kartı yine de onları çiziyordu.
// Saniyede birkaç kez sahnedeki nesnelerin kameraya uzaklığına bakar:
//   • sisin tamamen kapattığı yerdeki her şey çizilmez (görüntüde hiçbir fark olmaz),
//   • küçük şeyler (araba, insan, tabela, kutu...) sisin biraz içine girince çizilmez.
// Oyunun kendi "visible" (görünür) ayarına dokunmaz; bunun yerine Three.js "katmanlarını" (layers) kullanır:
// kamera sadece 0. katmanı çizer, uzaktaki nesneyi 31. katmana alınca kamera onu atlar.
import * as THREE from 'three';

const CHECK_EVERY = 0.25;   // saniye
const SMALL_RADIUS = 6;     // bundan küçük nesneler "küçük" sayılır (metre)
const SMALL_FOG_SHARE = 0.3; // küçükler: sis başlangıcından sonra sisin %30'u kadar mesafede gizlenir
const HIDDEN_LAYER = 31;

const known = new WeakMap();  // nesne → { radius, offset, hidden }
const tmpBox = new THREE.Box3(), tmpSphere = new THREE.Sphere(), camPos = new THREE.Vector3(), center = new THREE.Vector3();
let timer = 0;

function measure(obj) {
  // Nesneyi saran kürenin yarıçapı ve merkezinin nesnenin konumuna göre farkı (bir kez hesaplanır)
  obj.updateMatrixWorld(true);
  if (obj.isInstancedMesh) {
    if (!obj.boundingSphere) obj.computeBoundingSphere();
    tmpSphere.copy(obj.boundingSphere).applyMatrix4(obj.matrixWorld);
  } else if (obj.isMesh && !obj.children.length) {
    if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
    tmpSphere.copy(obj.geometry.boundingSphere).applyMatrix4(obj.matrixWorld);
  } else {
    tmpBox.setFromObject(obj);
    if (tmpBox.isEmpty()) return null;
    tmpBox.getBoundingSphere(tmpSphere);
  }
  return { radius: tmpSphere.radius, offset: tmpSphere.center.clone().sub(obj.position), hidden: false };
}

function setHidden(obj, hidden) {
  obj.traverse(o => { if (o.isMesh || o.isLine || o.isPoints || o.isSprite) o.layers.set(hidden ? HIDDEN_LAYER : 0); });
}

export function updateDistanceCulling(scene, camera, dt) {
  timer -= dt;
  if (timer > 0) return;
  timer = CHECK_EVERY;
  const fog = scene.fog;
  if (!fog) return;
  const smallLimit = fog.near + (fog.far - fog.near) * SMALL_FOG_SHARE;
  camera.getWorldPosition(camPos);
  for (const obj of scene.children) {
    if (obj.isLight || obj.isCamera || obj.userData.noCull) continue;
    let info = known.get(obj);
    if (info === undefined) { info = measure(obj); known.set(obj, info); }
    if (!info) continue;
    center.copy(obj.position).add(info.offset);
    const edge = camPos.distanceTo(center) - info.radius;  // kameraya en yakın kenarının uzaklığı
    const hide = edge > fog.far + 5 || (info.radius < SMALL_RADIUS && edge > smallLimit);
    if (hide !== info.hidden) { info.hidden = hide; setHidden(obj, hide); }
  }
}
