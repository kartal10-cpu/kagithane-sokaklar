// Çim ve şehrin dışı: kuru ve koyu bölgeleri olan çim, ufukta puslu tepeler ve bina siluetleri.
import * as THREE from 'three';
import { camera, scene } from '../core/renderer.js';
import { makeRng } from './apartmentFacades.js';
import { canvasTexture, makeCanvas, materials, textures } from './textures.js';

// Yakından tek tek görünen otlar. (textures.js'teki eski resim, şehrin zarı kaymasın diye hâlâ orada çizilir.)
textures.grass = canvasTexture(makeCanvas(512, 512, (c, w, h) => {
  const rng = makeRng(88);
  c.fillStyle = '#4d5a34';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 15000; i++) {
    const x = rng() * w, y = rng() * h, l = rng.range(4, 11);
    c.strokeStyle = `hsla(${rng.range(62, 92)},${rng.range(20, 40)}%,${rng.range(20, 44)}%,.8)`;
    c.lineWidth = rng.range(.7, 1.6);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + rng.range(-4, 4), y - l);
    c.stroke();
  }
}));
materials.grass.map = textures.grass;

// Geniş lekeler: şehirdeki yere göre değişen kuru ot ve toprak
materials.grass.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
vGround = (modelMatrix * vec4(position, 1.)).xz;
vMapUv = vGround / 3.; // resim her yerde 3 m'yi kaplar`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
varying vec2 vGround;
float gHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); }
float gNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(gHash(i), gHash(i + vec2(1., 0.)), f.x), mix(gHash(i + vec2(0., 1.)), gHash(i + 1.), f.x), f.y);
}`)
    .replace('#include <map_fragment>', `#include <map_fragment>
float gBig = gNoise(vGround * .035) * .6 + gNoise(vGround * .17) * .4;
diffuseColor.rgb *= mix(vec3(.72, .8, .68), vec3(1.35, 1.12, .82), smoothstep(.25, .8, gBig));`);
};
materials.grass.customProgramCacheKey = () => 'cim';

// Ufuk çizgisi: iki sıra tepe, üstlerinde apartman siluetleri. Kamerayla birlikte gider, hep uzakta kalır.
const RADIUS = 1500;
const horizonTexture = canvasTexture(makeCanvas(2048, 128, (c, w, h) => {
  const rng = makeRng(1453);
  for (const [alpha, base, tall] of [[.45, 50, 13], [1, 26, 17]]) {
    const ridge = x => base + Math.sin(x / w * 6.283 * 3 + alpha * 5) * 11 + Math.sin(x / w * 6.283 * 8) * 5;
    c.fillStyle = `rgba(255,255,255,${alpha})`;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w; x += 2) c.lineTo(x, h - ridge(x));
    c.lineTo(w, h);
    c.fill();
    for (let x = 0; x < w; x += rng.range(3, 11)) {
      const height = rng() < .05 ? tall * 1.8 : rng.range(3, tall * .7);
      c.fillRect(x, h - ridge(x) - height, rng.range(3, 8), height + 1);
    }
  }
}));
horizonTexture.wrapT = THREE.ClampToEdgeWrapping;
// Gökyüzü gibi doğrudan renk yazar; ışık ve sis hesabına girmez
const horizonMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: THREE.BackSide,
  uniforms: { map: { value: horizonTexture }, color: { value: new THREE.Color() } },
  vertexShader: `varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform sampler2D map;
    uniform vec3 color;
    varying vec2 vUv;
    void main() { gl_FragColor = vec4(color, texture2D(map, vec2(vUv.x * 2., vUv.y)).a); }`,
});
const horizon = new THREE.Mesh(new THREE.CylinderGeometry(RADIUS, RADIUS, 150, 64, 1, true), horizonMaterial);
horizon.renderOrder = -1;
horizon.frustumCulled = false;
horizon.userData.noCull = true; // sis onu gizlemesin (distanceCulling.js)
horizon.onBeforeRender = () => {
  horizon.position.set(camera.position.x, 70, camera.position.z);
  horizon.updateMatrixWorld();
};
scene.add(horizon);

// horizonColor: ufuktaki gökyüzü rengi · night: 0 (gündüz) … 1 (gece)
const hazeColor = new THREE.Color(0x3c4a5c);
export function setHorizonLight(horizonColor, night) {
  horizonMaterial.uniforms.color.value.copy(horizonColor).lerp(hazeColor, .3 * (1 - night) + .1 * night);
}
