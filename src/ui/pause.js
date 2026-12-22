// Duraklatma menüsü.
import { byId, escapeHtml } from '../core/utils.js';
import { isTouch } from '../core/renderer.js';
import { storyState, clockMinutes, money } from '../core/state.js';
import { chapters } from '../story/story.js';
import { keysDown, setIsDragging, gameStarted } from '../core/input.js';
import { saveGame } from '../systems/save.js';
import { settings, applySettings, saveSettings } from '../systems/settings.js';
import { applyVolume, downloadSave, openCredits, tryLockPointer, unlockPointer } from '../game.js';

// ---------- duraklatma ----------
export let isPaused = false;

export function clearKeys() {
  for (const k in keysDown) keysDown[k] = false;
  setIsDragging(false);
}

export function setPause(v) {
  if (!gameStarted) return;
  isPaused = v;
  clearKeys();
  if (v) {
    unlockPointer();
  } else {
    setTimeout(tryLockPointer, 0);
  }
  byId('pause').style.display = v ? 'flex' : 'none';
  if (v) {
    showPause('main');
  } else {
    saveSettings();
  }
}

export const formatTime = m => {
  const h = Math.floor(m / 60) % 24, mm = Math.floor(m % 60);
  return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
};
export const dayNumber = () => Math.floor(clockMinutes / 1440) + 1;

export function showPause(v) {
  const p = byId('ppan');
  const c = chapters[storyState.ch];
  if (v === 'main') {
    p.innerHTML = `<h3>DURAKLATILDI</h3><div class="pinfo">${c?escapeHtml(storyState.free?'Serbest geziyorsun':c.k+' · '+c.t):'Hikâyenin devamı yakında'} · Gün ${dayNumber()}, ${formatTime(clockMinutes)} · ₺ ${money.toLocaleString('tr-TR')}</div>
  <button class="mb" data-a="resume">Devam et</button><button class="mb" data-a="set">Ayarlar</button><button class="mb" data-a="save">Kaydet</button><button class="mb" data-a="saveFile">Kaydı dosyaya indir</button><button class="mb" data-a="keys">Kontroller</button><button class="mb" data-a="credits">Emeği geçenler</button><button class="mb" data-a="quit">Ana menüye dön</button><div class="pnote" id="pnote"></div>`;
  } else if (v === 'set') {
    const seg = (
      key,
      opts,
    ) => `<div class="seg">${opts.map(([val,lab])=>`<button data-s="${key}" data-v="${val}" class="${String(settings[key])===String(val)?'on':''}">${lab}</button>`).join('')}</div>`;
    p.innerHTML = `<h3>AYARLAR</h3>
  <div class="row"><span>Grafik kalitesi<small>Düşük: telefon ve eski bilgisayar</small></span>${seg('q',[['dusuk','Düşük'],['orta','Orta'],['yuksek','Yüksek']])}</div>
  <div class="row"><span>Kamera hassasiyeti</span><input type="range" min="0.3" max="2.2" step="0.1" value="${settings.sens}" data-r="sens" aria-label="Kamera hassasiyeti"></div>
  <div class="row"><span>Kamerayı dikeyde ters çevir</span>${seg('invY',[['false','Kapalı'],['true','Açık']])}</div>
  <div class="row"><span>Diyalog yazı boyutu</span>${seg('txt',[['1','Normal'],['1.18','Büyük'],['1.36','Çok büyük']])}</div>
  <div class="row"><span>Mini harita</span>${seg('mini',[['true','Açık'],['false','Kapalı']])}</div>
  <div class="row"><span>FPS göstergesi</span>${seg('fps',[['false','Kapalı'],['true','Açık']])}</div><div class="psub">SES</div><div class="row"><span>Ana ses</span><input type="range" min="0" max="1" step="0.05" value="${settings.vol}" data-r="vol" aria-label="Ana ses"></div><div class="row"><span>Müzik ve radyo</span><input type="range" min="0" max="1" step="0.05" value="${settings.mus}" data-r="mus" aria-label="Müzik"></div><div class="row"><span>Efektler</span><input type="range" min="0" max="1" step="0.05" value="${settings.sfx}" data-r="sfx" aria-label="Efektler"></div><div class="row"><span>Ortam sesleri</span><input type="range" min="0" max="1" step="0.05" value="${settings.amb}" data-r="amb" aria-label="Ortam sesleri"></div><div class="row"><span>Yürürken müzik<small>Kulaklık: radyo yürürken de çalar</small></span>${seg('walkMus',[['false','Kapalı'],['true','Açık']])}</div><div class="psub">DÜNYA</div><div class="row"><span>Hava durumu<small>Yağmur, sis, kar, fırtına</small></span>${seg('wxOn',[['true','Değişken'],['false','Hep açık']])}</div>
  <button class="mb" data-a="main">← Geri</button>`;
  } else if (v === 'keys' && isTouch) {
    const rows = [
      ['Sol yarı', 'Yürü / sür: parmağını bas ve kaydır'],
      ['Sağ yarı', 'Etrafa bak: parmağını kaydır'],
      ['E', 'Konuş, gir, incele'],
      ['ARAÇ', 'Araca bin / in'],
      ['KOŞ', 'Bir dokun koş, bir daha dokun yürü'],
      ['KORNA, RADYO', 'Araçtayken çıkar'],
      ['Küçük harita', 'Büyük haritayı aç, dokunup işaret koy'],
    ];
    p.innerHTML = '<h3>KONTROLLER</h3><div class="klist">' +
      rows.map(([k, t]) => `<div><kbd>${k}</kbd><span>${t}</span></div>`).join('') +
      '</div><button class="mb" data-a="main">← Geri</button>';
  } else if (v === 'keys') {
    p.innerHTML = `<h3>KONTROLLER</h3><div class="klist">
  <div><kbd>W A S D</kbd><span>Yürü / sür</span></div><div><kbd>Shift</kbd><span>Koş</span></div><div><kbd>Fare</kbd><span>Etrafa bak (imleç kilitli)</span></div><div><kbd>Tıkla</kbd><span>Fareyi yeniden kilitle</span></div>
  <div><kbd>E</kbd><span>Konuş, gir, incele</span></div><div><kbd>F</kbd><span>Araca bin / in</span></div><div><kbd>T</kbd><span>Telefon</span></div><div><kbd>J</kbd><span>Hikâyeyi bırak / sürdür</span></div>
  <div><kbd>M</kbd><span>Harita (tıkla: işaret koy)</span></div><div><kbd>R</kbd><span>Radyo kanalı (araçta)</span></div><div><kbd>Boşluk</kbd><span>Motorla ön kaldır (gazdayken)</span></div><div><kbd>H</kbd><span>Korna</span></div><div><kbd>L</kbd><span>Farlar</span></div><div><kbd>Z / X</kbd><span>Sol / sağ sinyal</span></div><div><kbd>E (araçta)</kbd><span>Benzinlikte yakıt, tamircide tamir</span></div><div><kbd>1–4</kbd><span>Diyalog seçimi</span></div><div><kbd>Boşluk</kbd><span>Zıpla</span></div><div><kbd>C</kbd><span>Otur / kalk</span></div><div><kbd>G</kbd><span>El salla</span></div><div><kbd>Y</kbd><span>Çantadan atıştır</span></div><div><kbd>ESC / P</kbd><span>Duraklat</span></div></div>
  <button class="mb" data-a="main">← Geri</button>`;
  } else if (v === 'quit') {
    p.innerHTML = `<h3>ANA MENÜ</h3><div class="pinfo">Oyun kaydedilip ana menüye dönülecek. Ana menüden "Devam et" ile kaldığın yerden sürdürebilirsin.</div><button class="mb" data-a="quitok">Kaydet ve ana menüye dön</button><button class="mb" data-a="main">← Vazgeç</button>`;
  }
  const f = p.querySelector('button');
  if (f && !isTouch) f.focus({ preventScroll: true });
}

byId('pause').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) {
    if (e.target.id === 'pause') setPause(false);
    return;
  }
  const a = b.dataset.a;
  if (a === 'resume') {
    setPause(false);
  } else if (a === 'set' || a === 'main' || a === 'keys' || a === 'quit') {
    showPause(a);
  } else if (a === 'save') {
    saveGame();
    byId('pnote').textContent = 'Kaydedildi · Gün ' + dayNumber() + ', ' + formatTime(clockMinutes);
  } else if (a === 'saveFile') {
    saveGame();
    byId('pnote').textContent = downloadSave()
      ? 'İndirildi · Ana menüde "Dosyadan kayıt yükle" ile geri açabilirsin'
      : 'Kayıt indirilemedi';
  } else if (a === 'credits') {
    openCredits();
  } else if (a === 'quitok') {
    saveGame();
    saveSettings();
    location.reload();
  }
  if (b.dataset.s) {
    const k = b.dataset.s;
    let v = b.dataset.v;
    settings[k] = v === 'true' ? true : v === 'false' ? false : (k === 'txt' ? +v : v);
    saveSettings();
    applySettings();
    showPause('set');
  }
});
byId('pause').addEventListener('input', e => {
  const r = e.target.dataset.r;
  if (r) {
    settings[r] = +e.target.value;
    saveSettings();
    applyVolume();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && gameStarted && !isPaused) setPause(true);
});
