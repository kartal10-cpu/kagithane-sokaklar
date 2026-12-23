// Bölümlü eski kayıtları (sürüm 16) işlere çevirir.

// Eski bölümlerin adımları sırasıyla hangi işin kaçıncı adımı oldu
const steps = (quest, from, count) => Array.from({ length: count }, (_, i) => [quest, from + i]);
const OLD_STEPS = [
  [...steps('acilis', 0, 3), ...steps('ev', 0, 2), ...steps('top', 0, 4), ...steps('cekirdek', 1, 3)],
  [...steps('sabri', 0, 1), ...steps('cay', 0, 4), ...steps('erzak', 0, 2), ['motor', 0]],
  steps('motor', 0, 6),
  steps('tabela', 0, 7),
  [...steps('mac', 0, 5), ['koli', 0]],
  steps('koli', 1, 8),
];
const ORDER = ['acilis', 'ev', 'top', 'cekirdek', 'sabri', 'cay', 'erzak', 'motor', 'tabela', 'mac', 'koli'];
const OLD_INSTALLMENTS = [600, 800, 1000, 1200, 1400];

export function oldChapterToQuests(data) {
  const at = OLD_STEPS[data.ch] && OLD_STEPS[data.ch][data.st];
  const doneCount = at ? ORDER.indexOf(at[0]) : ORDER.length;
  data.finished = Object.fromEntries(ORDER.slice(0, doneCount).map(id => [id, true]));
  data.progress = {};
  data.quest = null;
  data.st = 0;
  // açılış ve yarım kalan iş kaldığı yerden sürer; hiç başlanmamış iş sahibinde bekler
  if (at && (at[1] > 0 || at[0] === 'acilis')) {
    if (data.free && at[0] !== 'acilis') data.progress[at[0]] = at[1];
    else [data.quest, data.st] = at;
  }
  const f = data.f = data.f || {};
  f.itibar = Math.max(0, f.itibar || 0) + doneCount * 4;
  const old = f.taksit;
  if (old) {
    f.odenen = { kadir: OLD_INSTALLMENTS.slice(0, old.paid).reduce((a, b) => a + b, 0) };
    if (old.seized) (data.veh = data.veh || []).push({ ...old.seized, x: null, z: null }); // el konan araç geri gelir
    delete f.taksit;
  }
  if (f.odedi) f.odenen = { ...f.odenen, kadir: 5000 };
  const sent = data.ph && data.ph.sent;
  if (sent) for (const id of ORDER.slice(0, doneCount)) sent['davet.' + id] = true;
  for (const k of ['ch', 'free', 'done', 'sig', 'ending']) delete data[k];
  return data;
}
