// Zıplama, oturma ve el sallama.
import { randomPick } from '../core/utils.js';
import { benches } from '../world/cityBuild.js';
import { animateWalk } from '../world/models.js';
import { player, pedestrians } from '../core/state.js';
import { dialogue, toast } from '../ui/dialogue.js';
import { currentRoom } from '../world/interiors.js';
import { applySeatPose } from '../vehicles/vehicleModels.js';
import { speechBubble } from '../world/events/market.js';
import { setRigMode, resetRigPose } from '../world/peopleAssets.js';

// ---------- zıplama, oturma, el sallama ----------
player.jy = 0;
player.vy = 0;
player.seat = null;
player.wave = 0;

export function jump() {
  if (player.car || player.inside || player.seat || player.danceT > 0 || dialogue.open) return;
  if (player.jy <= 0.001) {
    player.vy = 4.8;
  }
}

export function sitToggle() {
  if (player.car || dialogue.open) return;
  if (player.seat) {
    standUp();
    return;
  }
  if (player.inside) {
    if (['kahve', 'kafe'].includes(currentRoom && currentRoom.T)) {
      player.seat = { inside: true, y: .0 };
      applySeatPose(player.m);
      player.m.position.y = player.m.userData.rig ? -.25 : -.35;
      toast('Oturdun', 'Hareket edince kalkarsın');
    }
    return;
  }
  const b = benches.find(b =>
    Math.hypot(b[0] - player.x, b[1] - player.z) <
      2); // Hazır modelde (rig) bank yönü ve yükseklikler sokaktaki oturanlarla aynı.
  const rig = ! !player.m.userData.rig;
  if (b) {
    const bf = b[3] !== undefined ? Math.atan2(b[3] - b[0], b[4] - b[1]) : b[2];
    player.seat = rig
      ? { x: b[0] - Math.sin(bf) * .02, z: b[1] - Math.cos(bf) * .02, h: bf, y: .07 }
      : { x: b[0] - Math.sin(b[2]) * .15, z: b[1] - Math.cos(b[2]) * .15, h: b[2] + Math.PI, y: .05 };
  } else {
    player.seat = { x: player.x, z: player.z, h: player.m.rotation.y, y: rig ? -.5 : -.42, ground: true };
  }
  player.x = player.seat.x;
  player.z = player.seat.z;
  player.h = player.seat.h;
  toast('Oturdun', 'Biraz soluklan');
}

export function standUp() {
  if (!player.seat) return;
  player.seat = null;
  resetRigPose(player.m);
  animateWalk(player.m, 0, 0);
  player.m.userData.armL.rotation.x = player.m.userData.armR.rotation.x = 0;
}

export function wave() {
  if (player.car || player.inside || dialogue.open) return;
  player.wave = 1.8;
  let n = 0;
  for (const a of pedestrians) {
    if (n >= 2) break;
    const d = Math.hypot(a.m.position.x - player.x, a.m.position.z - player.z);
    if (d < 10 && !a.custom) {
      n++;
      if (!a.sit) a.m.rotation.y = Math.atan2(player.x - a.m.position.x, player.z - a.m.position.z);
      a.pause = Math.max(a.pause, 1.5);
      speechBubble(
        a.m,
        randomPick(['Selam!', 'Merhaba komşu!', 'Hayırlı günler!', 'Ooo Barış!', 'Selamün aleyküm!']),
        2.5
      );
    }
  }
}

export function poseTick(dt) {
  if (!player.m) return;
  const u = player.m.userData;
  if (player.jy > 0 || player.vy > 0) {
    player.vy -= 13 * dt;
    player.jy = Math.max(0, player.jy + player.vy * dt);
    if (player.jy === 0) player.vy = 0;
    player.m.position.y += player.jy;
    if (u.kneeL) {
      const k = player.jy > 0 ? .7 : 0;
      u.kneeL.rotation.x = u.kneeR.rotation.x = k;
      u.legL.rotation.x = u.legR.rotation.x = -k * .5;
    }
  }
  if (player.seat && !player.seat.inside) {
    if (player.lastMove > 0 || player.car) {
      standUp();
    } else {
      player.x = player.seat.x;
      player.z = player.seat.z;
      player.m.position.set(player.x, player.seat.y, player.z);
      player.m.rotation.y = player.seat.h;
      applySeatPose(player.m);
      u.armL.rotation.x = u.armR.rotation.x = -.4;
    }
  }
  if (player.seat && player.seat.inside) {
    if (player.lastMove > 0) {
      standUp();
    } else {
      player.m.position.y = u.rig ? -.25 : -.35;
      applySeatPose(player.m);
    }
  }
  // hazır modelde el sallama hareketi (yürürken yürüme kazanır)
  if (u.rig) {
    if (player.wave > 0 && !player.car && !player.seat && !(player.lastMove > 0)) {
      setRigMode(player.m, 'wave');
    } else if (u.rig.mode === 'wave') {
      resetRigPose(player.m);
    }
  }
  if (player.wave > 0) {
    player.wave -= dt;
    u.armR.rotation.x = -2.7;
    u.armR.rotation.z = -.3 + Math.sin(player.wave * 14) * .35;
    if (u.elbR) u.elbR.rotation.x = -.4;
    if (player.wave <= 0) {
      u.armR.rotation.z = 0;
    }
  }
  // nefes alma
  if (!player.car && !(player.lastMove > 0) && u.torso) {
    const b = Math.sin(performance.now() / 700) * .012;
    u.torso.scale.y = 1 + b;
    u.head.position.y = 1.85 + b * .6;
  }
}
