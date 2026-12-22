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
  benzin: { lab: 'Benzinlik ve market', icon: '⛽', col: '#e67e22', int: 'market' },
  giyim: { lab: 'Kıyafetçi', icon: '👕', col: '#8e44ad', int: 'giyim' },
  kuyumcu: { lab: 'Kuyumcu', icon: '💍', col: '#a8842a', int: 'kuyumcu' },
};
export const businessList = [
  // id, ad, tür, semt türü
  ['sukru', "Şükrü'nün Bakkalı", 'bakkal', 'kuyulu'],
  ['yildiz', 'Yıldız Bakkal', 'bakkal', 'ihlamur'],
  ['kosebasi', 'Köşebaşı Bakkal', 'bakkal', 'bahce'],
  ['derebakkal', 'Dere Bakkal', 'bakkal', 'dere'],
  ['ucuzcu', 'Ucuzcu Market', 'market', 'carsi'],
  ['mahmarket', 'Mahalle Market', 'market', 'ihlamur'],
  ['kentmarket', 'Kent Market', 'market', 'site'],
  ['yasar', 'Berber Yaşar', 'berber', 'carsi'],
  ['makas', 'Makas Kuaför', 'berber', 'ihlamur'],
  ['ustaberber', 'Usta Berber', 'berber', 'dere'],
  ['cinaralti', 'Çınaraltı Kahvesi', 'kahve', 'dere'],
  ['emekli', 'Emekliler Kahvesi', 'kahve', 'kuyulu'],
  ['derya', "Derya'nın Çay Ocağı", 'cay', 'carsi'],
  ['sanayicay', 'Sanayi Çay Ocağı', 'cay', 'sanayi'],
  ['rifat', 'Rıfat Usta Oto', 'tamir', 'sanayi'],
  ['jilet', 'Jilet Modifiye', 'modifiye', 'dere'],
  ['modagiyim', 'Moda Giyim', 'giyim', 'carsi'],
  ['kuyumcu', 'Altın Kuyumcu', 'kuyumcu', 'carsi'],
];
