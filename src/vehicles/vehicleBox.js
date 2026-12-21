// Araçların çarpışma kutusu: aracın gerçek boyu ve eni kadar, aracın yönüne göre döndürülmüş bir dikdörtgen.
// Eskiden araçlar daire sayılıyordu; motorun ve arabanın yanında büyük boşluk kalıyordu.
// Bu dosya başka hiçbir oyun dosyasına bağlı değil, her yerden import edilebilir.

// Varsayılan ölçüler (model yüklenemediyse ya da ölçüsü yazılmadıysa): [en, boy] metre
const DEFAULT_SIZE = { moto: [0.8, 2.2], bisiklet: [0.6, 2], bus: [2.6, 13.8], dolmus: [2.3, 6.8], police: [1.9, 4.4] };

// Aracın yarı eni ve yarı boyu. mesh: aracın 3B nesnesi, type: araç türü.
// Modelin eni aynaları da içerdiği için %90'ı alınır.
export function vehicleHalfSize(mesh, type) {
  let W = mesh && mesh.userData.W, L = mesh && mesh.userData.L;
  if (mesh && !W) for (const ch of mesh.children) if (ch.userData.W) { W = ch.userData.W; L = L || ch.userData.L; break; }
  const d = DEFAULT_SIZE[type] || [1.9, 4.6];
  return [(W ? W * 0.9 : d[0]) / 2, (L || d[1]) / 2];
}

// Nokta (px, pz) aracın kutusunun (pad kadar büyütülmüş) içindeyse, en yakın kenardan dışarı iter.
// Dönen: [yeni x, yeni z, içindeydi mi]. h: aracın yönü (ön tarafı sin h, cos h yönünde).
export function pushOutOfVehicleBox(px, pz, cx, cz, h, hw, hl, pad) {
  const s = Math.sin(h), c = Math.cos(h);
  const dx = px - cx, dz = pz - cz;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;  // aracın kendi eksenlerinde: lx yana, lz ileri
  const ex = hw + pad - Math.abs(lx), ez = hl + pad - Math.abs(lz);
  if (ex <= 0 || ez <= 0) return [px, pz, false];
  let nx = lx, nz = lz;
  if (ex < ez) nx = Math.sign(lx || 1) * (hw + pad); else nz = Math.sign(lz || 1) * (hl + pad);
  return [cx + nx * c + nz * s, cz - nx * s + nz * c, true];
}
