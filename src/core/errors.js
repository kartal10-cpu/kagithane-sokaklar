// Hata bildirme: yakalanan hataları sessizce yutmak yerine konsola (F12) yazar; açılışta
// oyunu durduran bir hata olursa oyuncuya ekranda anlaşılır bir mesaj gösterir.

// Aynı hata saniyede onlarca kez tekrarlanabilir (ör. müzik döngüsü); her birini sadece bir kez yazarız.
const reported = new Set();

// where: hatanın olduğu yer (ör. 'Kayıt'), error: yakalanan hata
export function reportError(where, error) {
  const message = error && error.message ? error.message : String(error);
  const key = where + '|' + message;
  if (reported.has(key)) return;
  reported.add(key);
  console.warn('[Kağıthane] ' + where + ':', error);
}

// Tarayıcı 3D grafik (WebGL 2) destekliyor mu? Küçük bir deneme tuvali açıp bakar.
// (Three.js'in yeni sürümleri eski WebGL 1'i desteklemiyor.)
export function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && canvas.getContext('webgl2'));
  } catch (error) {
    reportError('WebGL kontrolü', error);
    return false;
  }
}

// Oyun hiç açılamıyorsa "Şehir kuruluyor…" yazısının yerine oyuncuya ne yapacağını söyleyen bir mesaj koyar.
export function showFatalError(title, advice, error) {
  if (error) console.error('[Kağıthane] ' + title, error);
  const box = document.getElementById('ld');
  if (!box) { alert(title + '\n' + advice); return; }
  box.style.opacity = '1';
  box.style.color = '#ffb4a8';
  box.innerHTML = '';
  const strong = document.createElement('b');
  strong.textContent = '⚠ ' + title;
  const text = document.createElement('div');
  text.textContent = advice;
  box.append(strong, text);
  for (const id of ['bNew', 'bCont']) {
    const button = document.getElementById(id);
    if (button) button.style.display = 'none';
  }
}
