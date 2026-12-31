// Hava durumu: yağmur, kar, bulutlar ve bunların ışığa etkisi.
import * as THREE from 'three';
import { byId, linearColor, randomPick, random } from '../core/utils.js';
import { camera, hemiLight, scene, skyUniforms, sunLight } from '../core/renderer.js';
import { materials, makeCanvas } from './textures.js';
import { places } from './cityBuild.js';
import { player, pedestrians } from '../core/state.js';
import { toast } from '../ui/dialogue.js';
import { nightFactor } from '../npc/population.js';
import { gameStarted } from '../core/input.js';
import { settings } from '../systems/settings.js';
import { randomRange } from '../core/periodic.js';
import { soundEffects } from '../systems/audio.js';
import { ambientSoundTick } from '../game.js';

// ================= HAVA DURUMU =================
export const weatherTypes = {
  acik: { n: 'Açık', i: '☀', cloud: .08, rain: 0, snow: 0, fog: 0, storm: 0, tmp: 20 },
  bulutlu: { n: 'Bulutlu', i: '☁', cloud: .72, rain: 0, snow: 0, fog: 0, storm: 0, tmp: 15 },
  yagmur: { n: 'Yağmurlu', i: '☂', cloud: .95, rain: 1, snow: 0, fog: .15, storm: 0, tmp: 11 },
  firtina: { n: 'Fırtına', i: '⚡', cloud: 1, rain: 1.5, snow: 0, fog: .2, storm: 1, tmp: 9 },
  sis: { n: 'Sisli', i: '≋', cloud: .5, rain: 0, snow: 0, fog: 1, storm: 0, tmp: 10 },
  kar: { n: 'Karlı', i: '❄', cloud: .85, rain: 0, snow: 1, fog: .25, storm: 0, tmp: -1 },
};
export const weatherTransitions = {
  acik: [['acik', 4], ['bulutlu', 4], ['sis', 1]],
  bulutlu: [['acik', 3], ['bulutlu', 2], ['yagmur', 3], ['firtina', 1], ['kar', .7]],
  yagmur: [['bulutlu', 3], ['yagmur', 2], ['firtina', 1.2], ['acik', 1]],
  firtina: [['yagmur', 3], ['bulutlu', 2]],
  sis: [['acik', 3], ['bulutlu', 2]],
  kar: [['kar', 2], ['bulutlu', 3], ['acik', .6]],
};
export const weather = {
  cur: 'acik',
  next: 'bulutlu',
  tLeft: 150,
  cloud: .08,
  rain: 0,
  snow: 0,
  fog: 0,
  storm: 0,
  wet: 0,
  acc: 0,
  flash: 0,
  baseHemi: .8,
  popK: 1,
};
export const weatherUniforms = { uSnow: { value: 0 }, uWet: { value: 0 } };

export function pickWeighted(a) {
  let s = a.reduce((p, c) => p + c[1], 0), r = random() * s;
  for (const [k, w] of a) {
    r -= w;
    if (r <= 0) return k;
  }
  return a[0][0];
}

export function setWeather(k, instant) {
  weather.cur = k;
  weather.next = pickWeighted(weatherTransitions[k]);
  weather.tLeft = randomRange(140, 300);
  if (instant) {
    const T = weatherTypes[k];
    for (const p of ['cloud', 'rain', 'snow', 'fog', 'storm']) weather[p] = T[p];
    weather.wet = T.rain > 0 ? 1 : 0;
    weather.acc = T.snow > 0 ? 1 : 0;
  }
  if (gameStarted) {
    toast(weatherTypes[k].i + ' ' + weatherTypes[k].n, 'Hava değişiyor');
  }
}

// yüzeylere ıslaklık ve kar
export function addSnowEffect(m, wetK, snK) {
  snK = snK || 1;
  // malzemenin kendi eklemesi varsa (çim lekeleri gibi) önce o çalışır
  const before = m.onBeforeCompile, beforeKey = m.customProgramCacheKey();
  m.onBeforeCompile = sh => {
    before.call(m, sh);
    sh.uniforms.uSnow = weatherUniforms.uSnow;
    sh.uniforms.uWet = weatherUniforms.uWet;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace(
      '#include <beginnormal_vertex>',
      '#include <beginnormal_vertex>\nvec3 wn_=objectNormal;\n#ifdef USE_INSTANCING\nwn_=mat3(instanceMatrix)*wn_;\n#endif\nvUp=normalize(mat3(modelMatrix)*wn_).y;'
    );
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <common>',
      '#include <common>\nvarying float vUp;\nuniform float uSnow;\nuniform float uWet;'
    ).replace(
      '#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb*=1.0-uWet*' +
        wetK.toFixed(2) +
        ';\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.91,.96),uSnow*' +
        snK.toFixed(2) +
        '*smoothstep(.5,.93,vUp));'
    );
  };
  m.customProgramCacheKey = () => 'wx' + wetK + '_' + snK + beforeKey;
}

[
  [materials.asphalt, .38, .62],
  [materials.pave, .3, .95],
  [materials.grass, .15, 1],
  [materials.roof, .2, 1],
  [materials.leaf, .1, .8],
  [materials.curb, .25, 1],
  [materials.roadDetail, .38, .62],
  [materials.line, .2, .62],
  [materials.stone, .25, 1],
].forEach(([m, k, n]) => addSnowEffect(m, k, n));
export const nightLamp = new THREE.PointLight(0xffd29a, 0, 30, 1.4);
scene.add(nightLamp);
// yağmur ve kar parçacıkları
export const precipBox = { x: 34, y0: -14, y1: 26 };
export let rainParticles = null, snowParticles = null, rainCount = 0, snowCount = 0;

export function buildPrecipitation() {
  if (rainParticles) {
    scene.remove(rainParticles.m);
    scene.remove(snowParticles.m);
  }
  const qn = { dusuk: 900, orta: 2200, yuksek: 3800 }[settings.q] || 2200;
  rainCount = qn;
  snowCount = Math.round(qn * .6);
  const rp = new Float32Array(rainCount * 6), rd = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rd[i * 3] = randomRange(-precipBox.x, precipBox.x);
    rd[i * 3 + 1] = randomRange(precipBox.y0, precipBox.y1);
    rd[i * 3 + 2] = randomRange(-precipBox.x, precipBox.x);
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rm = new THREE.LineSegments(
    rg,
    new THREE.LineBasicMaterial({ color: 0xb4c4d4, transparent: true, opacity: 0, depthWrite: false })
  );
  rm.frustumCulled = false;
  rm.visible = false;
  scene.add(rm);
  rainParticles = { m: rm, p: rp, d: rd };
  const sp = new Float32Array(snowCount * 3), ph = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    sp[i * 3] = randomRange(-precipBox.x, precipBox.x);
    sp[i * 3 + 1] = randomRange(precipBox.y0, precipBox.y1);
    sp[i * 3 + 2] = randomRange(-precipBox.x, precipBox.x);
    ph[i] = random() * 6.28;
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const st = new THREE.CanvasTexture(makeCanvas(32, 32, c => {
      const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(.5, 'rgba(255,255,255,.6)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 32, 32);
    }));
  const sm = new THREE.Points(
    sg,
    new THREE.PointsMaterial({ map: st, size: .22, transparent: true, opacity: 0, depthWrite: false, color: 0xffffff })
  );
  sm.frustumCulled = false;
  sm.visible = false;
  scene.add(sm);
  snowParticles = { m: sm, p: sp, ph };
}

// bulut katmanı
export const cloudTexture = new THREE.CanvasTexture(makeCanvas(512, 512, (c, w, h) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 170; i++) {
      const x = random() * w, y = random() * h, r = randomRange(18, 70);
      for (const ox of [-w, 0, w]) {
        for (const oy of [-h, 0, h]) {
          const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
          g.addColorStop(0, 'rgba(255,255,255,.35)');
          g.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = g;
          c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
        }
      }
    }
  }));
cloudTexture.wrapS = cloudTexture.wrapT = THREE.RepeatWrapping;
export const cloudUniforms = {
  map: { value: cloudTexture },
  off: { value: new THREE.Vector2() },
  op: { value: .2 },
  col: { value: new THREE.Color(1, 1, 1) },
};
export const clouds = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200), new THREE.ShaderMaterial({
    uniforms: cloudUniforms,
    transparent: true,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D map;uniform vec2 off;uniform float op;uniform vec3 col;varying vec2 vU;void main(){float a=texture2D(map,vU*3.+off).r;float b=texture2D(map,vU*5.3-off*1.7).r;float c=smoothstep(.12,.75,a*.7+b*.5);float f=1.-smoothstep(.22,.5,length(vU-.5));gl_FragColor=vec4(col,c*op*f);}',
  }));
clouds.rotation.x = -Math.PI / 2;
clouds.position.y = 430;
clouds.renderOrder = -1;
scene.add(clouds);
// gündüz/gece hesabından sonra hava etkisini uygula
export const tmpGroundColor = new THREE.Color(), skyBaseTop = new THREE.Color(), skyBaseHorizon = new THREE.Color();

export function applyWeatherToTime(nk, el, dusk) {
  const c = weather.cloud, f = weather.fog;
  tmpGroundColor.set(nk > .5 ? 0x0b0d12 : 0x7d8791);
  skyUniforms.top.value.lerp(tmpGroundColor, Math.min(.9, c * .88 * (1 - nk * .5)));
  tmpGroundColor.set(nk > .5 ? 0x151820 : 0xaab1b8);
  skyUniforms.hor.value.lerp(tmpGroundColor, Math.min(.85, c * .8 * (1 - nk * .5)));
  sunLight.intensity *= 1 - .8 * c;
  skyUniforms.sunCol.value.setRGB(1, .9, .7).multiplyScalar(1 - c * .95);
  hemiLight.intensity *= 1 - .12 * c;
  let near = scene.fog.near, far = scene.fog.far;
  near += (10 - near) * f;
  far += (110 - far) * f;
  far *= 1 - .42 * Math.min(1, weather.rain) - .35 * weather.snow;
  near *= 1 - .5 * Math.min(1, weather.rain + weather.snow);
  scene.fog.near = Math.max(5, near);
  scene.fog.far = Math.max(60, far);
  tmpGroundColor.set(nk > .5 ? 0x1d2128 : 0xb6bdc3);
  scene.fog.color.lerp(tmpGroundColor, Math.min(1, Math.max(f, c * .55)));
  cloudUniforms.op.value = .12 + .78 * c;
  cloudUniforms.col.value.set(nk > .6 ? 0x2a2f3a : dusk > .3 ? 0xe8b89a : 0xffffff).lerp(
    new THREE.Color(0x8d949b),
    c * .55 * (1 - nk)
  );
  places.hlm && (places.hlm.emissiveIntensity += f * 1.2 + weather.rain * .6);
  for (const m of [materials.asphalt, materials.pave]) {
    m.roughness = (m === materials.asphalt ? .95 : .9) - weather.wet * (m === materials.asphalt ? .62 : .45);
  }
  weatherUniforms.uWet.value = weather.wet;
  weatherUniforms.uSnow.value = weather.acc;
  nightLamp.intensity = nk * .5 * (1 - .25 * f);
  hemiLight.intensity = Math.max(hemiLight.intensity, .34 * nk + hemiLight.intensity * (1 - nk));
  weather.baseHemi = hemiLight.intensity;
  skyBaseTop.copy(skyUniforms.top.value);
  skyBaseHorizon.copy(skyUniforms.hor.value);
  const T = weatherTypes[weather.cur];
  const tmp = Math.round(T.tmp + (nk > .5 ? -4 : Math.max(0, el) * 4));
  byId('wx').textContent = T.i + ' ' + T.n + ' · ' + tmp + '°';
}

export let lightningTimer = 5,
  ambientTimer = 0,
  lastStepPhase = 0,
  lastPlayerCar = null,
  lastInsideState = null,
  prevSpeed = 0;

export function weatherTick(dt) {
  if (!gameStarted) return;
  // durum makinesi
  if (settings.wxOn) {
    weather.tLeft -= dt;
    if (weather.tLeft <= 0) setWeather(weather.next);
  } else if (weather.cur !== 'acik') {
    setWeather('acik');
  }
  const T = weatherTypes[weather.cur];
  const k = Math.min(1, dt / 35);
  for (const p of ['cloud', 'rain', 'snow', 'fog', 'storm']) weather[p] += (T[p] - weather[p]) * k;
  weather.wet = Math.max(0, Math.min(1, weather.wet + (weather.rain > .2 ? dt / 18 : -dt / 200)));
  weather.acc = Math.max(0, Math.min(1, weather.acc + (weather.snow > .3 ? dt / 70 : -dt / 320)));
  weather.popK = 1 - .5 * Math.min(1, weather.rain) - .35 * weather.snow;
  const nk = nightFactor();
  // şimşek
  if (weather.storm > .5) {
    lightningTimer -= dt;
    if (lightningTimer <= 0) {
      lightningTimer = randomRange(5, 16);
      weather.flash = 1;
      soundEffects.thunder(Math.min(1, weather.storm));
    }
  }
  if (weather.flash > 0) {
    weather.flash = Math.max(0, weather.flash - dt * 5);
    const fl = weather.flash > .5 || weather.flash < .2 && weather.flash > .1 ? weather.flash : weather.flash * .3;
    hemiLight.intensity = weather.baseHemi + fl * 2.6;
    skyUniforms.top.value.copy(skyBaseTop).lerp(new THREE.Color(.8, .82, .9), fl * .7);
    skyUniforms.hor.value.copy(skyBaseHorizon).lerp(new THREE.Color(.9, .9, 1), fl * .7);
  }
  // parçacıklar
  const vis = !player.inside;
  const cp = camera.position;
  if (rainParticles) {
    const ri = Math.min(1.5, weather.rain);
    rainParticles.m.visible = vis && ri > .03;
    if (rainParticles.m.visible) {
      rainParticles.m.material.opacity = Math.min(.55, ri * .45) * (nk > .5 ? .6 : 1);
      const n = Math.floor(rainCount * Math.min(1, ri));
      const p = rainParticles.p, d = rainParticles.d;
      const sp = 22 + ri * 6, wx = 1.5 + weather.storm * 4;
      for (let i = 0; i < rainCount; i++) {
        let y = d[i * 3 + 1] - sp * dt;
        if (y < precipBox.y0) {
          y += precipBox.y1 - precipBox.y0;
          d[i * 3] = randomRange(-precipBox.x, precipBox.x);
          d[i * 3 + 2] = randomRange(-precipBox.x, precipBox.x);
        }
        d[i * 3 + 1] = y;
        const j = i * 6;
        if (i < n) {
          const x = d[i * 3] + cp.x, z = d[i * 3 + 2] + cp.z, yy = y + cp.y;
          p[j] = x;
          p[j + 1] = yy;
          p[j + 2] = z;
          p[j + 3] = x - wx * .045;
          p[j + 4] = yy + .7;
          p[j + 5] = z;
        } else {
          p[j + 1] = p[j + 4] = -999;
        }
      }
      rainParticles.m.geometry.attributes.position.needsUpdate = true;
    }
  }
  if (snowParticles) {
    const si = weather.snow;
    snowParticles.m.visible = vis && si > .03;
    if (snowParticles.m.visible) {
      snowParticles.m.material.opacity = Math.min(.95, si);
      const p = snowParticles.p, ph = snowParticles.ph;
      const tt = performance.now() / 1000;
      snowParticles.m.position.set(Math.floor(cp.x), Math.floor(cp.y), Math.floor(cp.z));
      for (let i = 0; i < snowCount; i++) {
        let y = p[i * 3 + 1] - 1.4 * dt;
        if (y < precipBox.y0) {
          y += precipBox.y1 - precipBox.y0;
        }
        p[i * 3 + 1] = y;
        p[i * 3] += Math.sin(tt * .8 + ph[i]) * dt * .5 + weather.storm * dt;
        p[i * 3 + 2] += Math.cos(tt * .6 + ph[i]) * dt * .4;
        if (p[i * 3] > precipBox.x) p[i * 3] -= precipBox.x * 2;
        if (p[i * 3] < -precipBox.x) p[i * 3] += precipBox.x * 2;
        if (p[i * 3 + 2] > precipBox.x) p[i * 3 + 2] -= precipBox.x * 2;
        if (p[i * 3 + 2] < -precipBox.x) p[i * 3 + 2] += precipBox.x * 2;
      }
      snowParticles.m.geometry.attributes.position.needsUpdate = true;
    }
  }
  nightLamp.position.set(player.x, 7.5, player.z);
  cloudUniforms.off.value.x += dt * (.0015 + weather.storm * .004);
  cloudUniforms.off.value.y += dt * .0006;
  clouds.position.x = cp.x;
  clouds.position.z = cp.z;
  // şemsiyeler
  for (const a of pedestrians) {
    if (weather.rain > .35 && !a.umb && a.noUmb === undefined) {
      a.noUmb = random() < .3;
      if (!a.noUmb) {
        const g = new THREE.Group();
        const top = new THREE.Mesh(
          places.umbG || (places.umbG = new THREE.ConeGeometry(.78, .38, 8, 1, true)),
          new THREE.MeshStandardMaterial({
            color: linearColor(randomPick(['#1f1f22', '#7a1f2b', '#1f3a6b', '#2f5f3f', '#5a3a6a', '#c9a43a'])),
            side: THREE.DoubleSide,
            roughness: .6,
          })
        );
        top.position.y = 2.45;
        const st = new THREE.Mesh(
          places.umbS || (places.umbS = new THREE.CylinderGeometry(.015, .015, 1.1, 4)),
          materials.dark
        );
        st.position.set(.18, 1.9, .1);
        g.add(top, st);
        top.castShadow = true;
        a.m.add(g);
        a.umb = g;
      }
    } else if (weather.rain < .15 && (a.umb || a.noUmb !== undefined)) {
      if (a.umb) {
        a.m.remove(a.umb);
        a.umb = null;
      }
      a.noUmb = undefined;
    }
  }
  ambientSoundTick(dt, nk);
}

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setAmbientTimer(value) { return (ambientTimer = value); }
export function setLastStepPhase(value) { return (lastStepPhase = value); }
export function setLastPlayerCar(value) { return (lastPlayerCar = value); }
export function setPrevSpeed(value) { return (prevSpeed = value); }
export function setLastInsideState(value) { return (lastInsideState = value); }
