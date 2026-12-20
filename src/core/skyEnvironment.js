// Gökyüzünden çevre ışığı (environment map).
// Gerçek hayatta bir yüzeyi sadece güneş aydınlatmaz; gökyüzünün her yanından gelen ışık da aydınlatır,
// parlak yüzeylerde (araba boyası, cam) gökyüzü yansır. Burada oyunun kendi gökyüzünü küçük bir sahnede
// çizip Three.js'in PMREMGenerator aracıyla "çevre haritası"na çeviriyoruz ve scene.environment'a veriyoruz.
// Saat ilerledikçe gökyüzü rengi değiştiği için harita ara ara (en sık 3 saniyede bir) yenilenir.
import * as THREE from 'three';
import { renderer, scene, skyDome, skyUniforms } from './renderer.js';

const REFRESH_SECONDS = 3;
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyDome.material));  // aynı gökyüzü boyası
// Alt yarı: yerden yansıyan koyu, toprak renkli ışık
const groundMaterial = new THREE.MeshBasicMaterial({ color: 0x4a4540, side: THREE.DoubleSide });
const ground = new THREE.Mesh(new THREE.CircleGeometry(49, 24), groundMaterial);
ground.rotation.x = -Math.PI / 2; ground.position.y = -2;
envScene.add(ground);

let envTarget = null, lastKey = '', lastTime = -1e9;

// night: 0 (gündüz) … 1 (gece)
export function updateSkyEnvironment(night) {
  const now = performance.now() / 1000;
  const t = skyUniforms.top.value, h = skyUniforms.hor.value, s = skyUniforms.sunDir.value;
  const key = [t.r, t.g, t.b, h.r, h.g, h.b, s.x, s.y].map(v => v.toFixed(2)).join(',');
  if (key === lastKey || (envTarget && now - lastTime < REFRESH_SECONDS)) return;
  lastKey = key; lastTime = now;
  groundMaterial.color.setHex(0x4a4540).multiplyScalar(1 - night * 0.85);
  const next = pmrem.fromScene(envScene, 0, 0.1, 100);
  if (envTarget) envTarget.dispose();
  envTarget = next;
  scene.environment = envTarget.texture;
}
