// Belli aralıklarla çalışan güncellemeler (rota yenileme, FPS sayacı).
import { byId, random } from './utils.js';
import { player, clockMinutes } from './state.js';
import { dialogue, toast } from '../ui/dialogue.js';
import { currentStep } from '../story/story.js';
import { gameStarted } from './input.js';
import { settings } from '../systems/settings.js';
import { formatTime, isPaused, setPause } from '../ui/pause.js';
import { phoneState, togglePhone, phoneStoryHook } from '../ui/phone.js';
import { waypoint, waypointBeam, routeLength, routeTimer, setRouteTimer, setWaypoint, updateRoute } from '../ui/gps.js';

// ---------- periyodik güncelleme ----------
export let periodicTimer = 0, fpsFrames = 0, fpsTime = 0;

export function periodicTick(dt) {
  fpsFrames++;
  fpsTime += dt;
  if (fpsTime >= .5) {
    if (settings.fps) byId('fps').textContent = Math.round(fpsFrames / fpsTime) + ' FPS';
    fpsFrames = 0;
    fpsTime = 0;
  }
  if (!gameStarted || isPaused) return;
  periodicTimer -= dt;
  setRouteTimer(routeTimer - (dt));
  if (routeTimer <= 0) {
    setRouteTimer(.8);
    updateRoute();
  }
  if (periodicTimer <= 0) {
    periodicTimer = .5;
    phoneStoryHook();
    if (waypoint && !player.inside && Math.hypot(waypoint.x - player.x, waypoint.z - player.z) < 12) {
      setWaypoint(null);
      toast('Vardın', 'İşaret kaldırıldı');
    }
    const L = routeLength();
    const ox = byId('oX');
    if (waypoint) {
      ox.textContent = 'İşaretli yer · ' +
        (L > 1000 ? (L / 1000).toFixed(1) + ' km' : Math.round(L) + ' m') +
        ' (mor rota)';
    } else if (L > 0 && currentStep()) {
      ox.textContent = (L > 1000 ? (L / 1000).toFixed(1) + ' km' : Math.round(L) + ' m') + ' yol';
    }
    if (phoneState.open && (phoneState.view === 'home')) byId('pTime').textContent = formatTime(clockMinutes);
  }
  if (waypoint && !player.inside) {
    waypointBeam.visible = true;
    waypointBeam.position.set(waypoint.x, 30, waypoint.z);
  } else {
    waypointBeam.visible = false;
  }
}

byId('hbMenu').addEventListener('click', () => {
  if (!isPaused) setPause(true);
});
byId('hbPhone').addEventListener('click', () => {
  if (!isPaused && !dialogue.open) togglePhone(!phoneState.open);
});

export const randomRange = (a, b) => a + random() * (b - a);
