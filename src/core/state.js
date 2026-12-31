// Oyunun ortak durumu: oyuncu, para, saat, kamera açısı, hikaye durumu, kalabalık listeleri.

// ---------------- player & world state ----------------
export const player = { x: 0, z: 0, h: 0, t: 0, car: null, m: null, inside: null, ix: 0, iz: 0 };
export let money = 200, cameraYaw = 0, cameraPitch = .28, clockMinutes = 8 * 60;
export const bag = {};
export const storyState = {
  quest: null, // elindeki hikâye işi (data/story/isler/ dosya adı); null: serbest
  st: 0, // o işin kaçıncı adımı
  progress: {}, // yarım bırakılan işler: { iş: adım }
  finished: {}, // biten işler: { iş: true }
  daily: null, // günlük işlerin defteri (systems/jobs.js)
  f: {
    itibar: 0,
    cengo: 0,
    deniz: 0,
  },
};
export let aiCars = [], pedestrians = [], parkedCars = [];
export const npcs = {};

// Oyuncu kamerayı en son ne zaman eliyle çevirdi (ms). Araçta kamera hemen arkaya dönmesin diye.
export const cameraLook = { at: -1e9 };
export const LOOK_UP = -1.1; // kamera en çok bu kadar yukarı bakar (gökyüzü, çatılar)

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setMoney(value) { return (money = value); }
export function setClockMinutes(value) { return (clockMinutes = value); }
export function setCameraYaw(value) { return (cameraYaw = value); }
export function setCameraPitch(value) { return (cameraPitch = value); }
