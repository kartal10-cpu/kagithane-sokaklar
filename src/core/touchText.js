// Dokunmatik ekranda klavye ve fare anlatan yazıları düğme adlarına çevirir ("F ile in" → "ARAÇ ile in").
import { isTouch } from './renderer.js';

const REPLACEMENTS = [
  ['<kbd>F</kbd>', '<kbd>ARAÇ</kbd>'],
  [/\bF ile\b/g, 'ARAÇ ile'],
  ['tıklayarak (ya da boşlukla)', 'dokunarak'],
  [/tıkla(?=[.,:;)]|$)/g, 'dokun'],
  ['Fareyle', 'Parmağınla'],
];

export function keyText(text) {
  if (!isTouch || typeof text !== 'string') return text;
  return REPLACEMENTS.reduce((t, [from, to]) => t.replace(from, to), text);
}
