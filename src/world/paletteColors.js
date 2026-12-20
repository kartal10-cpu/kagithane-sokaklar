// Kenney modelleri renklerini küçük bir "palet" resminden alır (her renk resimde bir hücre).
// Bu dosya o resmin bazı hücrelerini başka renge boyayıp yeni bir malzeme yapar.
// Böylece aynı model farklı renklerde kullanılabilir (kırmızı araba, kiremit çatılı ev...).
import * as THREE from 'three';

// baseMaterial: modelin kendi malzemesi (map = palet resmi)
// changes: [[sütun, satır, '#renk'], ...]  · grid: paletin kaç sütun/satır hücreden oluştuğu
export function recolorPalette(baseMaterial, changes, grid = [16, 4]) {
  const img = baseMaterial.map && baseMaterial.map.image;
  if (!img || !changes.length) return baseMaterial;
  const W = img.width, H = img.height;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0);
  const cw = W / grid[0], chh = H / grid[1];
  for (const [col, row, color] of changes) {
    const x0 = Math.round(col * cw), y0 = Math.round(row * chh);
    const data = ctx.getImageData(x0, y0, Math.round(cw), Math.round(chh));
    const px = data.data, lum = i => .299 * px[i] + .587 * px[i + 1] + .114 * px[i + 2];
    let avg = 0; for (let i = 0; i < px.length; i += 4) avg += lum(i); avg /= px.length / 4;
    const target = new THREE.Color(color);  // sRGB değerleri (0–1)
    // Hücredeki açık-koyu geçişi koru, sadece rengi değiştir
    for (let i = 0; i < px.length; i += 4) {
      const k = lum(i) / avg;
      px[i] = Math.min(255, target.r * 255 * k); px[i + 1] = Math.min(255, target.g * 255 * k); px[i + 2] = Math.min(255, target.b * 255 * k);
    }
    ctx.putImageData(data, x0, y0);
  }
  const tex = new THREE.CanvasTexture(canvas), orig = baseMaterial.map;
  tex.colorSpace = orig.colorSpace; tex.flipY = orig.flipY; tex.magFilter = orig.magFilter; tex.minFilter = orig.minFilter;
  tex.wrapS = orig.wrapS; tex.wrapT = orig.wrapT;
  const mat = baseMaterial.clone(); mat.map = tex;
  return mat;
}
