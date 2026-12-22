// Hız radarları: ana yollardaki direkli kameralar.
import * as THREE from 'three';
import { linearColor } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { GeometryBuilder } from '../world/geometry.js';
import { mainRoadWidth, districtEdgesX, districtEdgesZ, roads } from '../world/layout.js';
import { addCollider } from '../world/cityBuild.js';

export const speedCameras = [];

export function buildSpeedCameras() {
  const RP = [
    [true, 1, (districtEdgesZ[1] + districtEdgesZ[2]) / 2],
    [true, 4, (districtEdgesZ[3] + districtEdgesZ[4]) / 2],
    [false, 2, (districtEdgesX[0] + districtEdgesX[1]) / 2],
    [false, 4, (districtEdgesX[3] + districtEdgesX[4]) / 2],
    [true, 3, (districtEdgesZ[0] + districtEdgesZ[1]) / 2],
    [false, 1, (districtEdgesX[2] + districtEdgesX[3]) / 2],
  ];
  const rg = new GeometryBuilder();
  for (const [v, i, c] of RP) {
    const r = roads.find(o => o.main && o.v === v && o.c === (v ? districtEdgesX[i] : districtEdgesZ[i]));
    if (!r) continue;
    const x = v ? r.c + mainRoadWidth / 2 + .7 : c, z = v ? c : r.c + mainRoadWidth / 2 + .7;
    rg.box(x - .08, 0, z - .08, x + .08, 4.4, z + .08, linearColor('#d8d8d8'));
    rg.box(x - .3, 4.2, z - .3, x + .3, 4.8, z + .3, linearColor('#e0e0e0'));
    rg.box(x - .12, 4.3, z - .33, x + .12, 4.55, z - .29, linearColor('#111111'));
    speedCameras.push({ r, x, z, v, last: -999 });
    addCollider({ x0: x - .12, x1: x + .12, z0: z - .12, z1: z + .12, h: 4, kind: 'pole' });
  }
  const rm = rg.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }));
  if (rm) scene.add(rm);
}
