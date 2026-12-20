// Giriş noktası: önce tarayıcı oyunu çalıştırabilir mi diye bakar (3D desteği, Three.js yüklendi mi),
// sorun yoksa oyunu (boot.js) yükler; sorun varsa ekranda anlaşılır bir mesaj gösterir.
import './style.css';
import { hasWebGL, showFatalError } from './core/errors.js';

if (typeof THREE === 'undefined') {
  showFatalError(
    'Oyun dosyaları indirilemedi.',
    'İnternet bağlantını kontrol edip sayfayı yenile (F5).'
  );
} else if (!hasWebGL()) {
  showFatalError(
    'Tarayıcın 3D grafiği (WebGL) desteklemiyor.',
    "Chrome ya da Edge'in güncel sürümünü dene. Tarayıcı ayarlarında \"donanım hızlandırma\"nın açık olduğundan emin ol."
  );
} else {
  import('./boot.js').catch((error) => {
    showFatalError(
      'Oyun açılırken bir hata oldu.',
      'Sayfayı yenilemeyi dene (F5). Sorun sürerse farklı bir tarayıcıda aç.',
      error
    );
  });
}
