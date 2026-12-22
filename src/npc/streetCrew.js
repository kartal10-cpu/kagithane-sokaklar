// Mahalleyi tutan gençler: Nurtepe'nin ve İdare'nin köşe başlarında eşofmanlı üçer kişi bekler.
// Yanlarına yaklaşınca laf atarlar, E ile konuşulur. "Yaya" listesindedirler ama yürümezler (custom: true).
import * as THREE from 'three';
import { linearColor, randomPick } from '../core/utils.js';
import { cityBlocks, neighborhoodAt, roadEdges, sidewalkWidth } from '../world/layout.js';
import { pushOutOfObstacles } from '../world/collision.js';
import { createPerson } from '../world/models.js';
import { setRigMode } from '../world/peopleAssets.js';
import { speechBubble } from '../world/events/market.js';
import { scene } from '../core/renderer.js';
import { player, pedestrians } from '../core/state.js';
import { storyFlags } from '../ui/dialogue.js';
import { dialogue } from '../ui/dialogue.js';
import { weather } from '../world/weather.js';
import { applySittingPose } from './routines.js';

const SPAWN_MIN = 18, SPAWN_MAX = 95; // oyuncuya bu uzaklıklar arasındayken belirirler (m)
const SHOUT_DISTANCE = 8, SHOUT_PAUSE = 40; // laf atma uzaklığı (m) ve iki laf arası (sn)
const GAP = 1.15; // yan yana iki kişinin arası (m)

const CREWS = {
  Nurtepe: {
    name: 'Nurtepeli Genç',
    suits: ['#7a1f2b', '#26262b'],
    caps: ['#1c1c20', '#7a1f2b'],
    shouts: () => storyFlags.kaan > 0
      ? ['Gökhan Abi tanıyor bunu. Geçsin.', 'Selamın alındı İdareli. Yürü.', 'Gözümüz üstünde, haberin olsun.']
      : ['Dur bakalım İdareli.', 'Burası Nurtepe, adımına dikkat.', 'Yolunu mu şaşırdın bilader?'],
    lines: [
      ['Bu köşe Gökhan Abi\'nin. Biz sadece bekleriz. Beklemek de iştir.'],
      ['İdareli misin? Yüzünden belli. Bizde yüz okunur, kitap okunmaz.'],
      ['Biz kimsenin sokağına gitmeyiz. Gelen olursa da geri adım atmayız.'],
      ['Kavga aramıyoruz. Kavga bizi adresimizde buluyor.'],
      ['Sokağa giren selam verir. Vermeyene yolu biz gösteririz.'],
    ],
  },
  'İdare': {
    name: 'İdareli Genç',
    suits: ['#1f3f6b', '#2f5a45'],
    caps: ['#1b2433', '#e8e4da'],
    shouts: () => ['Selamünaleyküm Burak Abi!', 'Köşe bizde abi, rahat ol.', 'Abi bir emrin var mı?'],
    lines: [
      ['Abi köşeyi tutuyoruz. Köşe de bizi tutuyor, akşama kadar kalkamıyoruz.'],
      ['Sedat Abi "göz kulak olun" dedi. Göz benim, kulak bu arkadaş.'],
      ['Nurtepeli buradan geçecekse önce selamı geçer, sonra kendi.'],
      ['Beş sene yattın, kimseyi satmadın abi. Bu köşede adın saygıyla anılır.'],
      ['Eşofman rahat oluyor abi. Racon ağır, bari kıyafet hafif olsun.'],
    ],
  },
};

// Köşe başları: mahallenin en büyük adasının hangi köşesi, hangi kenarı (side: 1 doğu, -1 batı).
const CORNERS = [
  { hood: 'Nurtepe', side: 1, south: false },
  { hood: 'Nurtepe', side: 1, south: true },
  { hood: 'İdare', side: -1, south: true },
  { hood: 'İdare', side: 1, south: false },
];

const area = b => (b.x1 - b.x0) * (b.z1 - b.z0);
let spots = null;
function crewSpots() {
  spots ||= CORNERS.map(({ hood, side, south }) => {
    const b = cityBlocks
      .filter(k => neighborhoodAt((k.x0 + k.x1) / 2, (k.z0 + k.z1) / 2) === hood)
      .reduce((best, k) => (area(k) > area(best) ? k : best));
    // kaldırımın bina tarafı: yayalar ortadan yürür, içlerinden geçmesin
    const inset = sidewalkWidth * .86;
    return { hood, side, x: side > 0 ? b.x1 - inset : b.x0 + inset, z: south ? b.z1 - 6 : b.z0 + 6, shoutAt: 0 };
  });
  return spots;
}

export const crewOnDuty = h => (h >= 10 || h < 1) && weather.rain <= .4;

// İçecek kasası: ortadaki bunun üstünde oturur.
function createCrate() {
  const material = new THREE.MeshStandardMaterial({ color: linearColor('#b8322a'), roughness: .8 });
  const crate = new THREE.Mesh(new THREE.BoxGeometry(.42, .47, .36), material);
  crate.position.set(0, .345, -.08);
  crate.castShadow = true;
  return crate;
}

function spawnCrew(spot) {
  const crew = CREWS[spot.hood];
  for (const k of [-1, 0, 1]) {
    const suit = randomPick(crew.suits), sits = k === 0;
    const m = createPerson({
      model: true, gender: 'm', toon: k < 0 ? 'y_esofman' : 'y_esofman2',
      shirt: '#e8e4da', jacket: suit, pants: suit, cap: k < 0 ? randomPick(crew.caps) : undefined,
    });
    if (sits) {
      applySittingPose(m);
      m.add(createCrate());
    } else {
      setRigMode(m, k < 0 ? 'talk' : 'idle');
    }
    const [x, z] = pushOutOfObstacles(spot.x + (sits ? 0 : spot.side * .35), spot.z + k * GAP, .35);
    m.position.set(x, sits ? .05 : .16, z);
    // yola bakarlar, kenardakiler biraz ortaya döner
    m.rotation.y = spot.side * (Math.PI / 2 + k * .5);
    pedestrians.push({
      m, e: roadEdges[0], s: 0, dir: 1, side: 1, v: 0, t: 0, lines: randomPick(crew.lines), name: crew.name,
      pause: 1e9, stay: true, sit: sits, custom: true, streetLife: 'kose', crewSpot: spot,
    });
  }
}

// Oyuncu yaklaşınca içlerinden biri döner ve laf atar.
function shout(spot, members) {
  const now = performance.now() / 1000;
  if (dialogue.open || now < spot.shoutAt || !members.length) return;
  if (Math.hypot(spot.x - player.x, spot.z - player.z) > SHOUT_DISTANCE) return;
  spot.shoutAt = now + SHOUT_PAUSE;
  const a = members.find(p => !p.sit) || members[0], p = a.m.position;
  a.m.rotation.y = Math.atan2(player.x - p.x, player.z - p.z);
  speechBubble(a.m, randomPick(CREWS[spot.hood].shouts()), 2.5);
}

// streetLife.js yarım saniyede bir çağırır; uzaklaşanları da o kaldırır.
export function streetCrewTick(h) {
  for (const spot of crewSpots()) {
    const members = pedestrians.filter(a => a.crewSpot === spot);
    const d = Math.hypot(spot.x - player.x, spot.z - player.z);
    if (!members.length && crewOnDuty(h) && d > SPAWN_MIN && d < SPAWN_MAX) spawnCrew(spot);
    shout(spot, members);
  }
}
