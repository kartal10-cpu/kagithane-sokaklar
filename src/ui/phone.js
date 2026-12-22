// Oyun içi telefon: rehber, mesajlar, bildirimler, aramalar ve uygulama ekranları.
import { byId, randomPick } from '../core/utils.js';
import { isTouch } from '../core/renderer.js';
import { places } from '../world/cityBuild.js';
import { bag, npcs, player, storyState, clockMinutes, money } from '../core/state.js';
import { storyFlags, dialogue, say, toast } from './dialogue.js';
import { chapterKey, chapters, currentStep, stepTarget } from '../story/story.js';
import { currentJob } from '../systems/jobs.js';
import { isMapOpen, toggleMap } from '../core/input.js';
import { clearKeys, dayNumber, formatTime, setPause, showPause } from './pause.js';
import {
  creditorName,
  debtActive,
  debtLeft,
  dueText,
  nextInstallment,
  soundEffects,
  waypoint,
  setWaypoint,
  tryLockPointer,
  unlockPointer,
} from '../game.js';

// ---------- telefon ----------
export const contacts = {
  ali: { n: 'Minik Ali', r: 'Mahallenin çocuğu', c: '#c0392b' },
  husnu: { n: 'Hakan Abi', r: 'Çınaraltı Kahvesi', c: '#7b4a26' },
  cengo: { n: 'Cengo', r: 'Çocukluk arkadaşın', c: '#2f3b4f' },
  sedat: { n: 'Sedat Abi', r: 'İdare\'nin abisi', c: '#5a2f3a' },
  bilo: { n: 'Bilo', r: 'Çınaraltı Kahvesi', c: '#4a7a5a' },
  sukru: { n: 'Bakkal Şükrü', r: "Şükrü'nün Bakkalı", c: '#2c6fbb' },
  yasar: { n: 'Berber Yaşar', r: 'Berber, çarşı', c: '#4a6a9a' },
  kemal: { n: 'Şanzıman Rıfat', r: 'Rıfat Usta Oto, sanayi', c: '#34495e' },
  deniz: { n: 'Derya', r: "Derya'nın Çay Ocağı, çarşı", c: '#c86b3c' },
  tuna: { n: 'Gökhan', r: 'Nurtepe, Jilet Modifiye', c: '#1b2631' },
  kadir: { n: 'Makbuz Sabri', r: 'Emekliler Kahvesi', c: '#b8962e' },
  ferhat: { n: 'Tamer Bey', r: 'Altın Kuyumcu, çarşı', c: '#555' },
  gulsum: { n: 'Gülsüm Teyze', r: 'Komşu, Lale Apartmanı', c: '#7a3a5a' },
  riza: { n: 'Kayıp Yusuf', r: 'Aranıyor', c: '#8a6a2a' },
  bilinmeyen: { n: 'Bilinmeyen Numara', r: 'Kayıtlı değil', c: '#444' },
};
export const nameToId = {};
for (const id in contacts) nameToId[contacts[id].n] = id;
export const phoneState = {
  open: false,
  view: 'home',
  msgs: [],
  met: { cengo: true, gulsum: true },
  sent: {},
  stats: { earn: 0, spend: 0 },
  thread: null,
};

export function markMet(who) {
  who = String(who || '').split(' · ')[0];
  const id = nameToId[who];
  if (id && !phoneState.met[id]) {
    phoneState.met[id] = true;
  }
}

export const unreadCount = () => phoneState.msgs.filter(m => !m.read).length;

export function updateBadge() {
  const u = unreadCount();
  for (const id of ['hbPhoneBd']) {
    const e = byId(id);
    e.textContent = u;
    e.style.display = u ? 'inline-block' : 'none';
  }
}

export function sendMsg(from, t) {
  phoneState.msgs.push({ from, t, time: clockMinutes, read: false });
  phoneState.met[from] = true;
  updateBadge();
  showNotification(from, t);
  if (phoneState.open && phoneState.view === 'msgs') renderPhone();
}

export let notificationQueue = [], isNotifying = false;

export function showNotification(from, t) {
  notificationQueue.push([from, t]);
  if (!isNotifying) nextNotification();
}

// Bölüm kartı ya da sinematik sahne açıkken bildirim gösterme; kapanınca sıradakini göster
function screenBusy() {
  const card = byId('card');
  return (card && card.style.display === 'flex') || document.body.classList.contains('cine');
}

export function nextNotification() {
  if (notificationQueue.length && screenBusy()) {
    isNotifying = true;
    setTimeout(nextNotification, 500);
    return;
  }
  const n = notificationQueue.shift();
  if (!n) {
    isNotifying = false;
    return;
  }
  isNotifying = true;
  const c = contacts[n[0]] || { n: n[0], c: '#555' };
  const e = byId('notif');
  e.innerHTML = '';
  const av = document.createElement('div');
  av.className = 'nav';
  av.style.background = c.c;
  av.textContent = c.n[0];
  const tx = document.createElement('div');
  const b = document.createElement('b');
  b.textContent = c.n;
  const s = document.createElement('span');
  s.textContent = n[1].length > 90 ? n[1].slice(0, 88) + '…' : n[1];
  tx.append(b, s);
  const h = document.createElement('small');
  h.textContent = isTouch ? '' : 'T: oku';
  e.append(av, tx, h);
  e.classList.add('on');
  soundEffects.ping();
  setTimeout(
    () => {
      e.classList.remove('on');
      setTimeout(nextNotification, 450);
    },
    4200
  );
}

// hikâyeye bağlı mesajlar
export const storyMessages = {
  'donus.5': () => [['gulsum', "Evladım çıkmışsın, gözümüz aydın! Evini havalandırdım, masaya dolma koydum."]],
  'donus.11': () => [['cengo', "Parktayım, yeşil yolda. Çekirdek aldım. Gel, konuşacağımız laf birikti."]],
  'taksit.0': () => [['bilinmeyen', "Emekliler Kahvesi. Çayı ben ısmarlıyorum. Gelmemek de bir cevaptır, onu da yazarım."]],
  'taksit.1': () => [
    ['kadir', "Taksit gününü unutma. Ben unutmam, defter hiç unutmaz."],
    ['cengo', "Kardeşim, Derya'nın Çay Ocağı'nda iş varmış. Çarşıda. Benim adımı ver, seninkini unutturma."],
  ],
  'taksit.7': () => [['gulsum', "Koli için sağ ol evladım. Nohutu ıslattım, yarın sana da bir tabak var."]],
  'motor.0': () => [['cengo', "Uyan kardeşim. Yusuf'un motorunu buldum. Çınaraltı'na gel, telefonda konuşulmaz."]],
  'motor.5': () => [['kemal', "Motorun üstünü örttüm, köşede bekliyor. Sen sahibini bul, gerisi bende."]],
  'yaka.0': () => [['cengo', "TABELAM ÇALINDI!!! YÜZÜM ÇALINDI!!!"]],
  'yaka.5': () => [['tuna', "Cengo'nun hurdası hâlâ kapımın önünde lan. Akşama kadar çekilmezse Nurtepe'nin malı olur."]],
  'mac.0': () => [['yasar', "Maç varmış, bana son söylenmiş. Alınmadım. Ama yazdım bir kenara."]],
  'mac.5': () => [['kadir', "Emekliler Kahvesi. Hemen. Ben iki kere çağırmam."]],
  'koli.7': () => [['bilinmeyen', "Kolunun altındakini gördük. Eve yavaş git."]],
  'koli.0': () => [['deniz', "Sabri sana koli mi teklif etti? Hemen evet deme. Kapalı koli, kapalı mezar gibidir. Önce bana uğra."]],
};

export function phoneStoryHook() {
  if (dialogue.open || byId('card').style.display === 'flex') return;
  const key = chapterKey(storyState.ch) + '.' + storyState.st;
  if (phoneState.sent[key] || !storyMessages[key]) return;
  phoneState.sent[key] = true;
  storyMessages[key]().forEach((m, i) => setTimeout(() => sendMsg(m[0], m[1]), 900 + i * 5200));
}

// telefonla arama
export const callLines = {
  ali: ["Abi sokak temiz! Şüpheli iki kedi var, takipteyim.", "Abi Yusuf abi beni aradı! Yok, yanlış numaraymış."],
  husnu: ["Laf telefonda küçülür evlat. Kahveye gel, yüz yüze konuşalım."],
  cengo: [
    "Söyle kardeşim! Dert mi var? Yoksa niye aradın, dert olunca mı arıyorsun?",
    "Hakan Abi beni yine tavlada yendi. Zar da adamına göre geliyor.",
  ],
  bilo: ["Alo? Burak! Bekle, dışarı çıkıyorum, burada çekmiyor. ...Burada da çekmiyor."],
  sedat: ["Telefonda isim söyleme. Kendi adını da söyleme. ...Kimsin sen? Söyleme.", "Derdin varsa gel, dert beklemez. Derdin yoksa kıymetini bil."],
  bilinmeyen: ["(Uzun uzun çaldı. Açan olmadı.)"],
  sukru: ["Alo, Şükrü. Ekmek bitti. Sana bir tane ayırdım, adamına göre ekmek de saklanır."],
  yasar: ["Berber Yaşar! Saçın uzadıysa gel. Duruşu bozuk adamın lafı dinlenmez."],
  kemal: ["Elim yağlı, kısa konuş. İş lazımsa gel, çalışana kapım açık."],
  deniz: ["Burak? Çay taşıyor, lafı uzatma. Söyleyeceğin varsa gel, yüzüme söyle."],
  tuna: ["Lan numaramı kim verdi sana? Bulurum onu. Derdin varsa gel yüzüme söyle, telefona sığınma."],
  kadir: ["Laf telefonda, para masada konuşulur. Masadayım."],
  ferhat: ["Tamer Bey şu an müsait değil. (Sesi Tamer Bey'e çok benziyordu.)"],
  riza: ["(Aradığınız kişiye ulaşılamıyor. Arkadan biri 'ulaşamıyorlar, iyi' diyor.)"],
  gulsum: ["Evladım, sen misin? Allah razı olsun. Yemeğin var mı evde?"],
};

export function npcPosition(id) {
  const n = npcs[id];
  return n ? { x: n.x, z: n.z } : null;
}

export function callContact(id) {
  const c = contacts[id];
  const st = currentStep();
  let line;
  if (st && st.who === id) {
    line = "Neredesin? Yanıma gel, konuşmamız lazım. Yerimi işaretliyorum.";
    setWaypoint(npcPosition(id));
  } else {
    line = randomPick(callLines[id] || ['Alo?']);
  }
  togglePhone(false);
  setTimeout(() => say(c.n + ' · telefon', [line]), 250);
}

export function togglePhone(v) {
  if (v && (player.inside == null) && false) {}
  phoneState.open = v;
  byId('phone').classList.toggle('open', v);
  if (v) {
    unlockPointer();
  } else {
    tryLockPointer();
  }
  if (v) {
    phoneState.view = 'home';
    renderPhone();
    clearKeys();
  }
}

export const phoneApps = [
  ['tasks', 'Görevler', '#e0a02a', '✓'],
  ['msgs', 'Mesajlar', '#2f9e5a', '✉'],
  ['cont', 'Rehber', '#3b7bd0', '☎'],
  ['map', 'Harita', '#7a5ad0', '⌖'],
  ['wallet', 'Cüzdan', '#b0503a', '₺'],
  ['set', 'Ayarlar', '#5d6670', '⚙'],
];

export function phoneElement(tag, cls, txt) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  return e;
}

export function phoneHeader(title) {
  const h = phoneElement('div', 'ph');
  const b = phoneElement('button', 'pback', '‹');
  b.setAttribute('aria-label', 'Geri');
  b.onclick = () => {
    if (phoneState.view === 'thread') {
      phoneState.view = 'msgs';
    } else {
      phoneState.view = 'home';
    }
    renderPhone();
  };
  h.append(b, phoneElement('b', '', title));
  return h;
}

export function renderPhone() {
  const B = byId('pBody');
  B.innerHTML = '';
  byId('pTime').textContent = formatTime(clockMinutes);
  const v = phoneState.view;
  if (v === 'home') {
    B.append(
      phoneElement('div', 'pclock', formatTime(clockMinutes)),
      phoneElement('div', 'pdate', 'Gün ' + dayNumber() + ' · Kağıthane')
    );
    const g = phoneElement('div', 'pgrid');
    for (const [id, n, c, ic] of phoneApps) {
      const b = phoneElement('button', 'papp');
      const i = phoneElement('i', '', ic);
      i.style.background = c;
      b.append(i, phoneElement('span', '', n));
      if (id === 'msgs' && unreadCount()) {
        b.append(phoneElement('em', 'bd', unreadCount()));
      }
      b.onclick = () => openApp(id);
      g.append(b);
    }
    B.append(g);
    const st = currentStep();
    if (st) {
      const cd = phoneElement('div', 'pcard');
      cd.append(
        phoneElement('b', '', chapters[storyState.ch].k + ' · ' + chapters[storyState.ch].t),
        phoneElement('div', '', st.d)
      );
      cd.onclick = () => openApp('tasks');
      cd.style.cursor = 'pointer';
      B.append(cd);
    }
  } else if (v === 'tasks') {
    B.append(phoneHeader('Görevler'));
    const c = chapters[storyState.ch];
    const st = currentStep();
    const t = stepTarget();
    const cd = phoneElement('div', 'pcard hi');
    cd.append(
      phoneElement('small', '', c ? c.k + ' · ' + c.t : 'DEVAMI YAKINDA'),
      phoneElement('div', '', st ? byId('oD').textContent : 'Yeni bölümler yazılıyor. Bu arada mahallede hayat devam ediyor.')
    );
    if (t) {
      cd.append(phoneElement('small', '', Math.round(Math.hypot(t.x - player.x, t.z - player.z)) + ' m uzakta'));
      const b = phoneElement('button', 'pbtn', waypoint ? 'Hikâye rotasına dön' : 'Rota açık');
      b.disabled = !waypoint;
      b.onclick = () => {
        setWaypoint(null);
        renderPhone();
      };
      cd.append(b);
    }
    B.append(cd);
    if (currentJob) {
      const j = phoneElement('div', 'pcard');
      j.append(
        phoneElement('small', '', 'YAN İŞ'),
        phoneElement(
          'div',
          '',
          `${currentJob.item}: ${currentJob.from.name} → ${currentJob.to.name} · ${currentJob.pay} ₺`
        )
      );
      const b = phoneElement('button', 'pbtn', 'Rotayı göster');
      b.onclick = () => {
        setWaypoint({ x: currentJob.to.x, z: currentJob.to.z });
        renderPhone();
      };
      j.append(b);
      B.append(j);
    }
    if (places.repairJob) {
      const j = phoneElement('div', 'pcard');
      j.append(
        phoneElement('small', '', 'TAMİR İŞİ'),
        phoneElement('div', '', 'Arızalı arabayı Rıfat Usta\'ya götür.')
      );
      const b = phoneElement('button', 'pbtn', 'Arabayı işaretle');
      b.onclick = () => {
        setWaypoint({ x: places.repairJob.x, z: places.repairJob.z });
        renderPhone();
      };
      j.append(b);
      B.append(j);
    }
    B.append(phoneElement('div', 'psec', 'BÖLÜMLER'));
    chapters.forEach((ch, i) => {
      const r = phoneElement('div', 'prow' + (i < storyState.ch ? ' done' : i === storyState.ch ? ' cur' : ' lock'));
      r.append(
        phoneElement('span', '', i < storyState.ch ? '✓' : i === storyState.ch ? '▶' : '·'),
        phoneElement('span', '', i <= storyState.ch ? ch.k + ' · ' + ch.t : ch.k + ' · ???')
      );
      B.append(r);
    });
    B.append(phoneElement('div', 'psec', 'KARARLARIN'));
    const dec = [];
    if (storyFlags.itibar !== 0 || storyState.ch > 0) {
      dec.push(
        'Mahallede itibarın: ' +
          (
            storyFlags.itibar >= 2
              ? 'yüksek'
              : storyFlags.itibar >= 1
                ? 'iyi'
              : storyFlags.itibar < 0
                ? 'düşük'
              : 'orta'
          )
      );
    }
    if (storyFlags.haydarBorc) dec.push("Cengo'nun tefeci Haydar'a 2.000 ₺ borcu var: sana hediye ettiği CG'nin parası, süre bir hafta");
    if (storyFlags.sabriInat) dec.push("Makbuz Sabri'ye kafa tuttun");
    if (storyFlags.tamerSoz) dec.push("Tamer Bey'e haber vereceğine söz verdin");
    if (storyFlags.yarimBiyik) dec.push("Yusuf'un yarım bıyığının yerini biliyorsun");
    if (storyFlags.okanNot) dec.push("Yusuf'un notunu buldun: borç aslında 3.000 olabilir");
    if (storyFlags.takip === true) dec.push('Siyah arabanın peşine düştün');
    if (storyFlags.takip === false) dec.push('Siyah arabanın plakasını aldın');
    if (storyFlags.zarf === true) dec.push("Tamer Bey'in zarfını aldın");
    if (storyFlags.zarf === false) dec.push("Tamer Bey'in zarfını geri çevirdin");
    if (storyFlags.dogruSoyledi === true) dec.push("Cengo'ya tabelanın hırsızını söyledin");
    if (storyFlags.dogruSoyledi === false) dec.push("Cengo'dan bir şey sakladın");
    if (storyFlags.koliIz) dec.push("Yusuf'un kaybolduğu gece taşıdığı koliyi öğrendin");
    if (storyFlags.yolKesme) dec.push('Nurtepe yolu kesti, koliyi açtırmadın');
    if (storyFlags.gokhanBiliyor === true) dec.push("Gökhan'a koliyi kuyumcunun almadığını söyledin");
    if (!dec.length) dec.push('Henüz önemli bir karar vermedin.');
    for (const d of dec) B.append(phoneElement('div', 'prow', '• ' + d));
  } else if (v === 'msgs') {
    B.append(phoneHeader('Mesajlar'));
    const th = {};
    for (const m of phoneState.msgs) (th[m.from] || (th[m.from] = [])).push(m);
    const ids = Object.keys(th).sort((a, b) => th[b][th[b].length - 1].time - th[a][th[a].length - 1].time);
    if (!ids.length) B.append(phoneElement('div', 'pempty', 'Henüz mesaj yok.'));
    for (const id of ids) {
      const L = th[id];
      const last = L[L.length - 1];
      const c = contacts[id];
      const r = phoneElement('button', 'pthr');
      const av = phoneElement('i', 'pav', c.n[0]);
      av.style.background = c.c;
      const tx = phoneElement('div', '');
      tx.append(phoneElement('b', '', c.n), phoneElement('span', '', last.t));
      r.append(av, tx);
      const u = L.filter(m => !m.read).length;
      if (u) r.append(phoneElement('em', 'bd', u));
      r.onclick = () => {
        phoneState.thread = id;
        phoneState.view = 'thread';
        renderPhone();
      };
      B.append(r);
    }
  } else if (v === 'thread') {
    const id = phoneState.thread, c = contacts[id];
    B.append(phoneHeader(c.n));
    for (const m of phoneState.msgs.filter(m => m.from === id)) {
      m.read = true;
      const w = phoneElement('div', 'bub');
      w.append(
        phoneElement('div', '', m.t),
        phoneElement('small', '', 'Gün ' + (Math.floor(m.time / 1440) + 1) + ' · ' + formatTime(m.time))
      );
      B.append(w);
    }
    updateBadge();
    const r = phoneElement('div', 'prow');
    const b1 = phoneElement('button', 'pbtn', 'Ara');
    b1.onclick = () => callContact(id);
    r.append(b1);
    if (npcPosition(id)) {
      const b2 = phoneElement('button', 'pbtn alt', 'Konumu işaretle');
      b2.onclick = () => {
        setWaypoint(npcPosition(id));
        togglePhone(false);
        toast('İşaret kondu', c.n);
      };
      r.append(b2);
    }
    B.append(r);
    setTimeout(() => B.scrollTop = 1e5, 0);
  } else if (v === 'cont') {
    B.append(phoneHeader('Rehber'));
    for (const id in contacts) {
      if (!phoneState.met[id]) continue;
      const c = contacts[id];
      const r = phoneElement('div', 'pcon');
      const av = phoneElement('i', 'pav', c.n[0]);
      av.style.background = c.c;
      const tx = phoneElement('div', '');
      tx.append(phoneElement('b', '', c.n), phoneElement('span', '', c.r));
      const b1 = phoneElement('button', 'pbtn', 'Ara');
      b1.onclick = () => callContact(id);
      const b2 = phoneElement('button', 'pbtn alt', '⌖');
      b2.title = 'Konumu işaretle';
      b2.setAttribute('aria-label', c.n + ' konumunu işaretle');
      b2.onclick = () => {
        const p = npcPosition(id);
        if (p) {
          setWaypoint(p);
          togglePhone(false);
          toast('İşaret kondu', c.n);
        }
      };
      r.append(av, tx, b1, b2);
      B.append(r);
    }
    const n = Object.keys(contacts).filter(i => !phoneState.met[i]).length;
    if (n) B.append(phoneElement('div', 'pempty', n + ' kişiyle henüz tanışmadın.'));
  } else if (v === 'wallet') {
    B.append(phoneHeader('Cüzdan'));
    const cd = phoneElement('div', 'pcard hi');
    cd.append(phoneElement('small', '', 'BAKİYE'), phoneElement('div', 'pbig', '₺ ' + money.toLocaleString('tr-TR')));
    B.append(cd);
    const s = phoneElement('div', 'pcard');
    s.append(
      phoneElement('div', '', 'Toplam kazanç: ₺ ' + phoneState.stats.earn.toLocaleString('tr-TR')),
      phoneElement('div', '', 'Toplam harcama: ₺ ' + phoneState.stats.spend.toLocaleString('tr-TR'))
    );
    B.append(s);
    B.append(phoneElement('div', 'psec', 'ÇANTA'));
    const it = Object.entries(bag).filter(a => a[1] > 0);
    if (!it.length) B.append(phoneElement('div', 'pempty', 'Çanta boş.'));
    for (const [k, c] of it) B.append(phoneElement('div', 'prow', '• ' + k + (c > 1 ? ' ×' + c : '')));
    if (debtActive()) {
      const d = phoneElement('div', 'pcard warn');
      d.append(
        phoneElement('small', '', 'TAKSİTLİ BORÇ'),
        phoneElement('b', '', 'Sıradaki: ₺ ' + nextInstallment().toLocaleString('tr-TR') + ' · ' + dueText()),
        phoneElement('div', '', creditorName() + ' · kalan ₺ ' + debtLeft().toLocaleString('tr-TR'))
      );
      B.append(d);
    }
  }
}

export function openApp(id) {
  if (id === 'map') {
    togglePhone(false);
    if (!player.inside && !isMapOpen) toggleMap();
    return;
  }
  if (id === 'set') {
    togglePhone(false);
    setPause(true);
    showPause('set');
    return;
  }
  phoneState.view = id;
  renderPhone();
}

byId('pHome').addEventListener('click', () => {
  phoneState.view = 'home';
  renderPhone();
});

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setRenderPhone(value) { return (renderPhone = value); }
