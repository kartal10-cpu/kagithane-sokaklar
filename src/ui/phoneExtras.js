// Telefon eklentileri: yan görev ve ilişki bilgileri.
import { byId } from '../core/utils.js';
import { contacts, nameToId, phoneState, phoneElement, renderPhone, setRenderPhone } from './phone.js';
import { relationships, relationshipLabel, relationshipOf } from '../npc/relationships.js';
import { sideQuest, sideQuestDefs, currentSideQuestStep } from '../story/sideQuests.js';

// ---------- telefon eklentileri ----------
export const renderPhoneBeforeExtras = renderPhone;
setRenderPhone(function () {
  renderPhoneBeforeExtras();
  const B = byId('pBody');
  if (phoneState.view === 'tasks' && sideQuest.active) {
    const q = sideQuestDefs[sideQuest.active.id], s = currentSideQuestStep();
    const c = phoneElement('div', 'pcard hi');
    c.append(
      phoneElement('small', '', 'YAN GÖREV · ' + (contacts[sideQuest.active.id] || { n: '' }).n.toLocaleUpperCase('tr-TR')),
      phoneElement('b', '', q.t),
      phoneElement('div', '', s ? s.d : '')
    );
    B.insertBefore(c, B.children[2] || null);
  }
  if (phoneState.view === 'tasks') {
    const av = Object.keys(sideQuestDefs).filter(id =>
      !sideQuest.done.has(id) && !(sideQuest.active && sideQuest.active.id === id) && relationshipOf(id) >= 50);
    if (av.length) {
      const c = phoneElement('div', 'pcard');
      c.append(
        phoneElement('small', '', 'AÇILAN ÖZEL GÖREVLER'),
        phoneElement('div', '', av.map(id => (contacts[id] || { n: id }).n + ': ' + sideQuestDefs[id].t).join(' · ')),
        phoneElement('small', '', 'Bu kişilerle konuşunca görevi alırsın.')
      );
      B.append(c);
    }
  }
  if (phoneState.view === 'cont') {
    B.querySelectorAll('.pcon').forEach(el => {
      const nm = el.querySelector('b');
      if (!nm) return;
      const id = nameToId[nm.textContent];
      if (!id || relationships[id] == null) return;
      const v = relationshipOf(id);
      const sp = document.createElement('span');
      sp.className = 'prel';
      sp.textContent = '♥ ' +
        relationshipLabel(v) +
        ' · ' +
        Math.round(v) +
        (
          sideQuestDefs[id] && !sideQuest.done.has(id)
            ? (v >= 50 ? ' · ★ görev hazır' : ' · 50\'de özel görev')
            : sideQuest.done.has(id)
              ? ' · ✓ görev tamam'
            : ''
        );
      nm.after(sp);
    });
  }
});
