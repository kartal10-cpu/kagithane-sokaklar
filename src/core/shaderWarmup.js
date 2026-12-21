// Isınma: oyun açılırken ekran kartının "boyama programlarını" (shader) önceden hazırlar.
// Ekran kartı bir malzemeyi ilk kez çizerken onun programını derler; bu yarım saniye ile birkaç saniye sürebilir
// ve oyun o an donar. Burada her araç ve insan türünden birer tane geçici olarak kurup hepsini bir kerede
// derletiyoruz (yükleme ekranındayken), sonra kaldırıyoruz. Güneş gölgesi açık/kapalı (gündüz/gece) iki hâl için de yapılır.
import * as THREE from 'three';
import { renderer, scene, camera, sunLight } from './renderer.js';
import { reportError } from './errors.js';
import { updateSkyEnvironment } from './skyEnvironment.js';
import { realVehicleNames, buildRealVehicle } from '../world/realVehicles.js';
import { createPersonModel, peopleModelTemplates, toonModelNames } from '../world/peopleAssets.js';
import { createVehicleMesh, interiorScene } from '../game.js';

const VEHICLE_TYPES = ['sedan', 'taxi', 'panelvan', 'moto', 'bisiklet', 'dolmus', 'police'];
const COLORS = { top: '#7a3a3a', pants: '#2a3550', hairc: '#2a1a10' };

export function warmUpShaders() {
  const t0 = performance.now();
  const temp = new THREE.Group();
  // Aynalı (ters ölçekli) çizilen parçalar için ekran kartı ayrı program ister: her şeyin bir de aynalı kopyası kurulur.
  for (const mirror of [1, -1]) {
    const part = new THREE.Group();
    part.scale.x = mirror;
    temp.add(part);
    const keep = (o) => { if (o) part.add(o); };  // add() nesneyi eski yerinden (sahneden) alıp buraya taşır
    try {
      for (const name of realVehicleNames()) keep(buildRealVehicle(name, { color: '#888888' }));
      for (const type of VEHICLE_TYPES) keep(createVehicleMesh(type, { col: '#888888' }));
      for (const template of peopleModelTemplates()) {
        keep(createPersonModel({ template, ...COLORS }));
        keep(createPersonModel({ template, ...COLORS, scarf: '#5a2a4a' }));
      }
      // Çizgi film karakterlerinin hepsi aynı programı kullanır; ekran kartına şimdi gitsinler diye yine hepsi kurulur.
      for (const toon of toonModelNames()) keep(createPersonModel({ toon, ...COLORS }));
    } catch (e) { reportError('shaderWarmup: örnek kurulamadı', e); }
  }
  temp.updateMatrixWorld(true);
  scene.add(temp);
  if (!scene.environment) updateSkyEnvironment(0);
  const sunShadow = sunLight.castShadow;
  try {
    for (const shadow of [true, false]) {
      sunLight.castShadow = shadow;
      renderer.compile(scene, camera);
    }
    renderer.compile(interiorScene, camera);
  } catch (e) { reportError('shaderWarmup: derleme', e); }
  // Dokular (resimler) da ekran kartına ilk görüldükleri anda gönderilir; yeni bir semte girince takılmasın diye şimdi gönderilir.
  try {
    const textures = new Set();
    scene.traverse(o => {
      if (!o.material) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        for (const v of Object.values(m)) if (v && v.isTexture) textures.add(v);
      }
    });
    for (const t of textures) renderer.initTexture(t);
  } catch (e) { reportError('shaderWarmup: dokular', e); }
  sunLight.castShadow = sunShadow;
  scene.remove(temp);  // insanlar sahneden çıkınca tickPeopleRigs onları listeden kendisi siler
  console.info('Isınma bitti:', Math.round(performance.now() - t0), 'ms,', renderer.info.programs.length, 'program');
}
