// 3B çizim motorunun kurulumu: ekran, sahne, kamera, ışıklar ve gökyüzü.
import * as THREE from 'three';
import { byId } from './utils.js';

// ---------------- renderer ----------------
export const canvas = byId('c');
// Telefon ve tablet: dokunmatik ve faresi yok. Dokunmatik ekranlı dizüstü bilgisayar fareyle oynar.
export const isTouch = 'ontouchstart' in window && matchMedia('(pointer: coarse)').matches;
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouch, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.3 : 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // PCFSoft artık yok: Three.js ilk çizimde PCF'ye çeviriyor ve bu bütün programları yeniden derletiyordu
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
export const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xcfd8e0, 180, 900);
export const camera = new THREE.PerspectiveCamera(58, 1, 0.25, 2500);

export function resizeRenderer() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}

addEventListener('resize', resizeRenderer);
resizeRenderer();
export const hemiLight = new THREE.HemisphereLight(0xdfe9f5, 0x5a5045, 0.75);
scene.add(hemiLight);
export const SHADOW_REACH = 62; // gölge çizilen karenin yarısı (m); küçük olunca gölge netleşir
export const sunLight = new THREE.DirectionalLight(0xfff1dc, 1.6);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
Object.assign(sunLight.shadow.camera, {
  left: -SHADOW_REACH, right: SHADOW_REACH, top: SHADOW_REACH, bottom: -SHADOW_REACH, near: 5, far: 600,
});
sunLight.shadow.radius = 1.8; // gölgenin kenarı ne kadar yumuşak
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.07;
scene.add(sunLight, sunLight.target);
// sky dome
export const skyUniforms = {
  top: { value: new THREE.Color() },
  hor: { value: new THREE.Color() },
  sunDir: { value: new THREE.Vector3(0, 1, 0) },
  sunCol: { value: new THREE.Color(1, .9, .7) },
  night: { value: 0 }, // 0 gündüz, 1 gece: yıldızlar ve ay
};
export const skyDome = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
      uniform vec3 top, hor, sunDir, sunCol;
      uniform float night;
      varying vec3 vP;
      float hash(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main() {
        vec3 d = normalize(vP);
        float h = clamp(d.y, 0., 1.);
        // ufka yakın hava tozlu ve açık, tepeye doğru koyu mavi
        vec3 c = mix(hor, top, pow(h, .5));
        c = mix(c, top * .8, smoothstep(.35, 1., h) * .6);
        float s = max(dot(d, normalize(sunDir)), 0.);
        c += sunCol * (smoothstep(.99955, .9998, s) * 4. + pow(s, 900.) * .9 + pow(s, 48.) * .22 + pow(s, 6.) * .14);
        if (night > .01) {
          vec3 q = d * 210., cell = floor(q);
          float star = step(.9972, hash(cell)) * smoothstep(.5, .1, length(fract(q) - .5));
          c += vec3(.85, .9, 1.) * star * night * smoothstep(.04, .3, d.y) * .8;
          float m = dot(d, normalize(vec3(.45, .55, -.7)));
          c += vec3(.95, .93, .82) * (smoothstep(.99965, .9998, m) * .9 + pow(max(m, 0.), 300.) * .1) * night;
        }
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
scene.add(skyDome);

// ---------------- ışık birimi çevirici ----------------
// Oyundaki bütün ışık değerleri Three.js r128'in eski ("legacy") ışık birimlerine göre ayarlandı.
// Yeni Three.js gerçek fizik birimleri kullanıyor; aynı sayı artık çok daha karanlık bir görüntü veriyor.
// Oyun kodu ışıkları eski birimlerle hesaplamaya devam ediyor; burada, çizmeden hemen önce yeni birime
// çevirip çizimden sonra geri koyuyoruz. Böylece çeviri tek bir yerde duruyor.
const LIGHT_SCALE = {
  HemisphereLight: Math.PI, // gökyüzü ışığı
  DirectionalLight: Math.PI, // güneş / ay
  AmbientLight: Math.PI,
};
// Nokta ışıkları (lamba, far) mesafeyle farklı sönüyor. Eski görüntüyü yakalamak için ışığın
// erişim mesafesinin bir kısmına (POINT_MATCH) göre eşleştiriyoruz; POINT_BOOST ince ayar.
const POINT_MATCH = 0.25, POINT_BOOST = 1;

function pointScale(light) {
  if (!light.distance) return Math.PI * POINT_BOOST;
  const d = light.distance * POINT_MATCH, k = light.decay;
  const oldFalloff = Math.pow(1 - POINT_MATCH, k);
  const newFalloff = Math.pow(d, -k) * Math.pow(1 - Math.pow(POINT_MATCH, 4), 2);
  return Math.PI * POINT_BOOST * oldFalloff / newFalloff;
}

// Sahnedeki ışıkları her karede aramak yavaş olur; listeyi yarım saniyede bir (30 karede bir) yeniliyoruz.
const lightCache = new WeakMap();

function lightsOf(sceneToDraw) {
  let entry = lightCache.get(sceneToDraw);
  if (!entry || ++entry.age > 30) {
    const list = [];
    sceneToDraw.traverse(o => {
      if (o.isLight) list.push(o);
    });
    entry = { list, age: 0 };
    lightCache.set(sceneToDraw, entry);
  }
  return entry.list;
}

export function renderWithLegacyLights(sceneToDraw, cam) {
  const lights = lightsOf(sceneToDraw), saved = [];
  for (const l of lights) {
    saved.push(l.intensity);
    l.intensity *= (l.isPointLight || l.isSpotLight) ? pointScale(l) : (LIGHT_SCALE[l.type] || 1);
  }
  renderer.render(sceneToDraw, cam);
  for (let i = 0; i < lights.length; i++) lights[i].intensity = saved[i];
}
