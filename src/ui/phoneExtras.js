// Telefon eklentileri: yan görev ve ilişki bilgileri.
import { byId } from '../core/utils.js';
import { CONTACTS, NAME2ID, PH, phEl, renderPhone, setRenderPhone } from './phone.js';
import { relationships, relationshipLabel, relationshipOf } from '../npc/relationships.js';
import { SQ, SQDEF, sqCur } from '../story/sideQuests.js';

// ---------- telefon eklentileri ----------
export const _rpG=renderPhone;setRenderPhone(function(){_rpG();const B=byId('pBody');
 if(PH.view==='tasks'&&SQ.active){const q=SQDEF[SQ.active.id],s=sqCur();const c=phEl('div','pcard hi');c.append(phEl('small','','YAN GÖREV · '+(CONTACTS[SQ.active.id]||{n:''}).n.toUpperCase()),phEl('b','',q.t),phEl('div','',s?s.d:''));B.insertBefore(c,B.children[2]||null);}
 if(PH.view==='tasks'){const av=Object.keys(SQDEF).filter(id=>!SQ.done.has(id)&&!(SQ.active&&SQ.active.id===id)&&relationshipOf(id)>=50);if(av.length){const c=phEl('div','pcard');c.append(phEl('small','','AÇILAN ÖZEL GÖREVLER'),phEl('div','',av.map(id=>(CONTACTS[id]||{n:id}).n+': '+SQDEF[id].t).join(' · ')),phEl('small','','Bu kişilerle konuşunca görevi alırsın.'));B.append(c);}}
 if(PH.view==='cont'){B.querySelectorAll('.pcon').forEach(el=>{const nm=el.querySelector('b');if(!nm)return;const id=NAME2ID[nm.textContent];if(!id||relationships[id]==null)return;const v=relationshipOf(id);const sp=document.createElement('span');sp.className='prel';sp.textContent='♥ '+relationshipLabel(v)+' · '+Math.round(v)+(SQDEF[id]&&!SQ.done.has(id)?(v>=50?' · ★ görev hazır':' · 50\'de özel görev'):SQ.done.has(id)?' · ✓ görev tamam':'');nm.after(sp);});}});
