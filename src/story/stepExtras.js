// Hikâye adımlarının ek özellikleri: süreli görevler ("limit") ve gece şantiyesinin E tuşu.
//   "limit": 110, "late": "gecKaldin" → 110 saniyede bitmezse "gecKaldin" işareti açılır; görev yine devam eder.
import { byId } from '../core/utils.js';
import { storyState } from '../core/state.js';
import { storyFlags, dialogue, toast } from '../ui/dialogue.js';
import { eventInteract, eventPrompt, setEventInteract, setEventPrompt } from '../world/events/interactions.js';
import { currentStep } from './story.js';
import { cutscene } from './cutscenes.js';
import { nightSiteTick, siteInteract, sitePrompt } from './nightSite.js';

export const stepTimer = { key: '', left: 0 };
export function stepExtrasTick(dt) {
  nightSiteTick(dt);
  const st = currentStep();
  if (!st || !st.limit) { stepTimer.key = ''; return; }
  const key = storyState.ch + '.' + storyState.st;
  if (stepTimer.key !== key) { stepTimer.key = key; stepTimer.left = st.limit; storyFlags[st.late] = false; }
  if (dialogue.open || cutscene.on || byId('card').style.display === 'flex') return;
  if (stepTimer.left > 0) {
    stepTimer.left -= dt;
    if (stepTimer.left <= 0) { storyFlags[st.late] = true; toast('Süre doldu', 'Yine de git, belki geç değildir'); }
  }
  const t = Math.max(0, Math.ceil(stepTimer.left)), hud = byId('hsHud');
  hud.classList.add('on');
  hud.textContent = t ? `ACELE ET · ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : 'GEÇ KALDIN · yine de git';
}
const previousPrompt = eventPrompt; setEventPrompt(() => sitePrompt() || previousPrompt());
const previousInteract = eventInteract; setEventInteract(() => siteInteract() || previousInteract());
