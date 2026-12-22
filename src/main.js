// Giriş noktası: önce tarayıcı oyunu çalıştırabilir mi diye bakar (3D desteği),
// sorun yoksa oyunu (boot.js) yükler; sorun varsa ekranda anlaşılır bir mesaj gösterir.
import './style.css';
import './mobile.css';
import * as THREE from 'three';
import { hasWebGL, showFatalError } from './core/errors.js';

// Oyun renkleri kendisi dönüştürüyor (core/utils.js → linearColor). Three.js'in otomatik
// dönüşümü de açık kalırsa renkler iki kez dönüşür ve her şey koyulaşır; bu yüzden kapalı.
// Bu satır, oyunun hiçbir parçası yüklenmeden ÖNCE çalışmalı.
THREE.ColorManagement.enabled = false;

if (!hasWebGL()) {
  showFatalError(
    'Tarayıcın 3D grafiği (WebGL 2) desteklemiyor.',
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
