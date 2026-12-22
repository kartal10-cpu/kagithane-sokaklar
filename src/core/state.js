// Oyunun ortak durumu: oyuncu, para, saat, kamera açısı, hikaye durumu, kalabalık listeleri.

// ---------------- player & world state ----------------
export const player = { x: 0, z: 0, h: 0, t: 0, car: null, m: null, inside: null, ix: 0, iz: 0 };
export let money = 200, cameraYaw = 0, cameraPitch = .28, clockMinutes = 8 * 60;
export const bag = {};
export const storyState = {
  ch: 0,
  st: 0,
  f: {
    itibar: 0,
    cengo: 0,
    deniz: 0,
    elif: 0,
    rusvet: false,
    odedi: false,
    kanit: false,
    tanik: false,
    imzaBelediye: false,
    kadirOfke: false,
    depoBiliniyor: false,
    sona: false,
  },
  done: {},
  sig: {},
  ending: null,
};
export let aiCars = [], pedestrians = [], parkedCars = [];
export const npcs = {};

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setMoney(value) { return (money = value); }
export function setClockMinutes(value) { return (clockMinutes = value); }
export function setCameraYaw(value) { return (cameraYaw = value); }
export function setCameraPitch(value) { return (cameraPitch = value); }
