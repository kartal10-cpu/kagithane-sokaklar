// Şehirdeki işletme türleri ve listesi. Kartal'ın seçtiği on tür var; benzinlikler cityBuild.js'te yerleştirilir.

// ---------------- businesses ----------------
// int: içeri girince kurulan oda (world/interiors.js)
export const businessTypes = {
  bakkal: { lab: 'Bakkal', icon: '🍞', col: '#c0392b', int: 'market' },
  market: { lab: 'Market', icon: '🛒', col: '#d35400', int: 'market' },
  berber: { lab: 'Berber', icon: '✂️', col: '#2c6fbb', int: 'berber' },
  kahve: { lab: 'Kahvehane', icon: '☕', col: '#7b4a26', int: 'kahve' },
  cay: { lab: 'Çaycı', icon: '🍵', col: '#3d7a5a', int: 'cay' },
  tamir: { lab: 'Oto Tamir', icon: '🔧', col: '#34495e', int: 'tamir' },
  modifiye: { lab: 'Modifiyeci', icon: '🏁', col: '#8e1f4f', int: 'modifiye' },
  benzin: { lab: 'Benzinlik', icon: '⛽', col: '#e67e22', int: 'market' },
  giyim: { lab: 'Kıyafetçi', icon: '👕', col: '#8e44ad', int: 'giyim' },
  kuyumcu: { lab: 'Kuyumcu', icon: '💍', col: '#a8842a', int: 'kuyumcu' },
};
export const businessList = [
  // id, ad, tür, eski semt türü (sadece şehrin zarı için), haritadaki kare [sütun, satır]: her karede tek dükkân
  ['sukru', "Şükrü'nün Bakkalı", 'bakkal', 'kuyulu', [3, 2]],
  ['yildiz', 'Yıldız Bakkal', 'bakkal', 'ihlamur', [1, 1]],
  ['kosebasi', 'Köşebaşı Bakkal', 'bakkal', 'bahce', [0, 0]],
  ['derebakkal', 'Dere Bakkal', 'bakkal', 'dere', [0, 2]],
  ['ucuzcu', 'Ucuzcu Market', 'market', 'carsi', [2, 0]],
  ['mahmarket', 'Mahalle Market', 'market', 'ihlamur', [4, 1]],
  ['kentmarket', 'Kent Market', 'market', 'site', [3, 0]],
  ['yasar', 'Berber Yaşar', 'berber', 'carsi', [3, 1]],
  ['makas', 'Makas Kuaför', 'berber', 'ihlamur', [1, 0]],
  ['ustaberber', 'Usta Berber', 'berber', 'dere', [1, 3]],
  ['cinaralti', 'Çınaraltı Kahvesi', 'kahve', 'dere', [1, 2]],
  ['emekli', 'Emekliler Kahvesi', 'kahve', 'kuyulu', [3, 3]],
  ['derya', "Derya'nın Çay Ocağı", 'cay', 'carsi', [2, 1]],
  ['sanayicay', 'Sanayi Çay Ocağı', 'cay', 'sanayi', [4, 0]],
  ['rifat', 'Rıfat Usta Oto', 'tamir', 'sanayi', [4, 2]],
  ['jilet', 'Jilet Modifiye', 'modifiye', 'dere', [0, 3]],
  ['modagiyim', 'Moda Giyim', 'giyim', 'carsi', [4, 3]],
  ['kuyumcu', 'Altın Kuyumcu', 'kuyumcu', 'carsi', [2, 3]],
];
