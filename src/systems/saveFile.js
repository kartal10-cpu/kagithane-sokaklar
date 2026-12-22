// Kaydı bilgisayara dosya olarak indirme ve dosyadan geri yükleme.
// Dosya: { oyun, tarih, kayit } biçiminde JSON; "kayit" localStorage'daki kaydın aynısı.
import { reportError } from '../core/errors.js';
import { byId } from '../core/utils.js';
import { chapters } from '../story/story.js';
import { SAVE_VERSION } from './save.js';
import { vehicleSpecs } from '../vehicles/vehicleModels.js';

const GAME_ID = 'kagithane-sokaklar', SAVE_KEY = 'ks_save', BACKUP_KEY = 'ks_save_yedek';
const MAX_FILE_SIZE = 2_000_000; // gerçek kayıt birkaç on KB; daha büyüğü bizim dosyamız değildir

// Tarayıcıdaki kaydı indirir. Kayıt yoksa false döner.
export function downloadSave() {
  try {
    const text = localStorage.getItem(SAVE_KEY);
    if (!text) return false;
    const now = new Date(), two = n => String(n).padStart(2, '0');
    const day = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
    const file = { oyun: GAME_ID, tarih: now.toISOString(), kayit: JSON.parse(text) };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: 'application/json' }));
    a.download = `kagithane-kayit-${day}.json`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    return true;
  } catch (e) { reportError('Kayıt indirilemedi', e); return false; }
}

// Dosya başkasından gelmiş olabilir: yazıların içindeki HTML işaretleri temizlenir.
function cleanValue(v) {
  if (typeof v === 'string') return v.replace(/[<>]/g, '');
  if (Array.isArray(v)) return v.map(cleanValue);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([k]) => k !== '__proto__').map(([k, x]) => [cleanValue(k), cleanValue(x)]));
  return v;
}
const isPlace = n => n == null || Number.isFinite(n);
// Dosyadaki yazıyı okur ve bu oyunun kaydı olduğunu doğrular; değilse hata atar.
export function readSaveText(text) {
  const file = JSON.parse(text);
  const save = file && file.oyun === GAME_ID ? cleanValue(file.kayit) : null;
  const ok = save && Number.isInteger(save.ch) && Number.isInteger(save.st) && Number.isFinite(save.money) && isPlace(save.x) && isPlace(save.z)
    && (save.v !== SAVE_VERSION || save.ch === chapters.length || (chapters[save.ch] && chapters[save.ch].steps[save.st]))
    && (save.veh == null || (Array.isArray(save.veh) && save.veh.every(v => v && (vehicleSpecs[v.type] || ['kamyonet', 'bisiklet', 'taxi'].includes(v.type)) && isPlace(v.x) && isPlace(v.z))));
  if (!ok) throw new Error('Dosya bu oyunun kaydı değil ya da bozuk');
  return save;
}

// ---------- ana menüdeki düğmeler ----------
const note = text => { byId('saveNote').textContent = text; };
let waiting = null; // eski kaydın üzerine yazmak için ikinci tıklamayı bekleyen kayıt

function useSave(save) {
  try {
    const old = localStorage.getItem(SAVE_KEY);
    if (old) localStorage.setItem(BACKUP_KEY, old); // yanlış dosya seçilirse eskisi kaybolmasın
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    location.reload();
  } catch (e) { reportError('Kayıt yüklenemedi', e); note('Kayıt yüklenemedi: tarayıcının depolama alanı dolu ya da kapalı.'); }
}
async function onFileChosen(file) {
  waiting = null; byId('bLoadFile').textContent = 'Dosyadan kayıt yükle';
  try {
    if (file.size > MAX_FILE_SIZE) throw new Error('Dosya çok büyük');
    const save = readSaveText(await file.text());
    if (!localStorage.getItem(SAVE_KEY)) { useSave(save); return; }
    waiting = save;
    const c = save.ending ? 'hikâyesi bitmiş' : chapters[save.ch].k;
    note(`Dosyadaki kayıt: ${c}, ₺ ${Math.round(save.money).toLocaleString('tr-TR')}. Şu anki kaydının yerine geçecek.`);
    byId('bLoadFile').textContent = 'Evet, yerine koy';
  } catch (e) { reportError('Kayıt dosyası okunamadı', e); note('Bu dosya yüklenemedi: Kağıthane Sokaklar kaydı değil ya da bozuk.'); }
}
byId('bLoadFile').addEventListener('click', () => { if (waiting) useSave(waiting); else byId('saveFileInput').click(); });
byId('saveFileInput').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) onFileChosen(f); });
byId('bSaveFile').addEventListener('click', () => note(downloadSave() ? 'Kaydın indirildi (İndirilenler klasörü).' : 'Kayıt indirilemedi.'));
// Şehir kurulunca (hikâye hazırken) boot.js çağırır
export function showSaveFileButtons(hasSave) {
  byId('bLoadFile').disabled = false;
  byId('bSaveFile').style.display = hasSave ? '' : 'none';
}
