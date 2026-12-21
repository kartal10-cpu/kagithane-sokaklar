// Hikâyedeki kişilerin çizgi film tarzı modelleri (public/models/toon/). Modelleri tools/characters/ üretir.
// İskeletleri diğer insan modelleriyle aynıdır; yürüme, oturma gibi hareketleri peopleAssets.js oynatır.
import * as THREE from 'three';
import { linearColor } from '../core/utils.js';

export const TOON_NAMES = ['baris', 'husnu', 'cengo', 'sukru', 'yasar', 'kemal', 'deniz', 'tuna', 'kadir', 'ferhat', 'gulsum', 'nermin', 'elif', 'riza', 'ali'];

// Çizgi film modelleri kafa büyük olduğu için biraz daha uzun; öbür insanlarla aynı boya gelsinler.
export const TOON_SCALE = 0.96;

// Barış'ın değişebilen parçaları: hangisi görünür ve hangi renkte (giyim mağazası ve berber ayarları).
const materials = {};
function tint(mesh, color) {
  const key = mesh.name + '|' + color;
  if (!materials[key]) { materials[key] = mesh.material.clone(); materials[key].color = linearColor(color); }
  mesh.material = materials[key];
}
export function dressToon(model, look) {
  const hair = look.hairc || '#2a1c12';
  const style = look.cap ? 'sides' : { long: 'long', curly: 'curly', bald: null }[look.hs || 'short'];
  const wanted = {
    Tops: look.shirt || '#b32b25',
    Bottoms: look.pants || '#2f4a72',
    Jacket: look.jacket,
    Brows: hair,
    Beard: look.beard && hair,
    Mustache: look.mustache && hair,
    Hair_quiff: style === undefined && hair,
    Hair_bob: style === 'long' && hair,
    Hair_curly: style === 'curly' && hair,
    Hair_sides: style === 'sides' && look.hs !== 'bald' && hair,
    Cap_kasket: look.capType !== 'bere' && look.cap,
    Cap_bere: look.capType === 'bere' && look.cap,
  };
  model.traverse(o => {
    if (!o.isMesh || !(o.name in wanted)) return;
    o.visible = !!wanted[o.name];
    if (o.visible) tint(o, wanted[o.name]);
  });
}

// Bacakları kısa olduğu için oturunca kalçası alçakta kalır; oturak yükseklikleri bozulmasın diye ne kadar
// kaldırılacağını (metre, modelin kendi ölçüsünde) söyler.
export function seatLift(hipsHeight, referenceHeight, sitClip) {
  const track = sitClip && sitClip.tracks.find(t => t.name === 'mixamorigHips.position');
  return track ? track.values[1] / hipsHeight * (referenceHeight - hipsHeight) * 0.01 : 0;
}
