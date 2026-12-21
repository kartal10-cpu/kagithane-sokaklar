// Emeği geçenler ekranı. Liste data/credits.json dosyasında; ana menüden ve duraklatma menüsünden açılır.
import { byId } from '../core/utils.js';
import credits from '../../data/credits.json';

function link(text, url) {
  const a = document.createElement('a');
  a.textContent = text; a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
  return a;
}
function textLine(tag, text, className = '') {
  const e = document.createElement(tag);
  e.textContent = text; e.className = className;
  return e;
}
function creditRow(item) {
  const row = textLine('div', '', 'crRow');
  const name = document.createElement('span');
  name.append(item.url ? link(item.name, item.url) : item.name);
  const by = document.createElement('small');
  by.append(item.by);
  if (item.license) by.append(' · ', link(item.license, credits.licenses[item.license]));
  row.append(name, by);
  return row;
}

let openedFrom = null; // kapanınca klavye odağı bu düğmeye döner
function buildCredits() {
  const panel = byId('crPan');
  panel.append(textLine('h3', 'EMEĞİ GEÇENLER'));
  for (const section of credits.sections) {
    panel.append(textLine('div', section.title, 'psub'));
    if (section.note) panel.append(textLine('div', section.note, 'crNote'));
    panel.append(...section.items.map(creditRow));
  }
  panel.append(textLine('div', credits.footer, 'crNote'));
  const close = textLine('button', '← Geri', 'mb');
  close.addEventListener('click', closeCredits);
  panel.append(close);
}
export function openCredits() {
  if (!byId('crPan').childElementCount) buildCredits();
  openedFrom = document.activeElement;
  byId('credits').style.display = 'flex';
  byId('crPan').scrollTop = 0;
  byId('crPan').focus({ preventScroll: true });
}
export function closeCredits() {
  byId('credits').style.display = 'none';
  if (openedFrom) openedFrom.focus({ preventScroll: true });
}
byId('credits').addEventListener('click', e => { if (e.target.id === 'credits') closeCredits(); });
// Ekran açıkken tuşlar oyuna gitmez; ESC sadece bu ekranı kapatır
addEventListener('keydown', e => {
  if (byId('credits').style.display !== 'flex') return;
  e.stopImmediatePropagation();
  if (e.key === 'Escape') { e.preventDefault(); closeCredits(); }
}, true);
byId('bCredits').addEventListener('click', openCredits);
