// Oyun içi telefon: rehber, mesajlar, bildirimler, aramalar ve uygulama ekranları.
import { byId, randomPick } from '../core/utils.js';
import { places } from '../world/cityBuild.js';
import { bag, npcs, player, storyState, clockMinutes, money } from '../core/state.js';
import { storyFlags, dialogue, say, toast } from './dialogue.js';
import { chapterKey, chapters, currentStep, stepTarget } from '../story/story.js';
import { currentJob } from '../systems/jobs.js';
import { isMapOpen, toggleMap } from '../core/input.js';
import { clearKeys, dayNumber, formatTime, setPause, showPause } from './pause.js';
import { soundEffects, waypoint, setWaypoint, tryLockPointer, unlockPointer } from '../game.js';

// ---------- telefon ----------
export const contacts = {
  anne: { n: 'Annem', r: 'Lale Apartmanı No:7', c: '#c0567a', home: true },
  elif: { n: 'Elif', r: 'Kız kardeşin', c: '#2c6fbb', home: true },
  ali: { n: 'Minik Ali', r: 'Mahallenin çocuğu', c: '#c0392b' },
  husnu: { n: 'Hüsnü Amca', r: 'Çınaraltı Kahvesi, Ortabayır', c: '#7b4a26' },
  cengo: { n: 'Cengo', r: 'Çocukluk arkadaşın', c: '#2f3b4f' },
  sukru: { n: 'Bakkal Şükrü', r: "Şükrü'nün Bakkalı, Şişli", c: '#2c6fbb' },
  yasar: { n: 'Berber Yaşar', r: 'Berber, Çeliktepe', c: '#4a6a9a' },
  kemal: { n: 'Kemal Usta', r: 'Kemal Usta Oto, Gürsel', c: '#34495e' },
  deniz: { n: 'Deniz', r: 'Köşe Kafe, Çeliktepe', c: '#c86b3c' },
  tuna: { n: 'Tuna', r: 'Ferhat İnşaat', c: '#1b2631' },
  kadir: { n: 'Sarı Kadir', r: 'Yıldırım Lojistik', c: '#b8962e' },
  ferhat: { n: 'Ferhat Bey', r: 'Ferhat İnşaat, Yeşilce', c: '#555' },
  gulsum: { n: 'Gülsüm Teyze', r: 'Komşu, Sarıyer', c: '#7a3a5a' },
  riza: { n: 'Rıza', r: 'Yıldırım Lojistik, şoför', c: '#8a6a2a' },
};
export const nameToId = {};
for (const id in contacts) nameToId[contacts[id].n] = id;
nameToId['Annen Nermin'] = 'anne';
export const phoneState = {
  open: false,
  view: 'home',
  msgs: [],
  met: { anne: true, elif: true },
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
  h.textContent = 'T: oku';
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
  '0.0': () => [['anne', "Oğlum otobüsten indin mi? Yavaş gel, sokaklar değişti biraz. Annen."]],
  '0.1': () => [
    [
      'elif',
      "ABİİ! Ali haber verdi, döndün mü?? Annem pencereden ayrılmıyor. Lale Apartmanı, Çağlayan. Haritaya bak, M tuşu.",
    ],
  ],
  '0.3': () => [
    ['cengo', "KANKAAA! Döndüğünü duydum. Çınaraltı'na gel, Ortabayır'da derenin yanında. Hüsnü Amca da burada."],
  ],
  '1.0': () => [['kemal', "Evlat, Kemal Usta ben. Gürsel'deyim, dükkâna uğra. Konuşacaklarımız var."]],
  '1.4': () => [['anne', "Oğlum saat geç oldu, neredesin? Yemeğin ocakta. Dikkat et kendine."]],
  '2.0': () => [
    [
      'deniz',
      "Merhaba Barış, ben Deniz. Numaranı Cengo verdi. Köşe Kafe'ye (Çeliktepe) uğrayabilir misin? Mahalle için önemli.",
    ],
  ],
  '2.3': () => [['tuna', "Kanka, Tuna ben, liseden! Köşe Kafe'nin önündeyim. Bir dakika konuşalım mı?"]],
  '3.0': () => [
    ['kadir', "Süre doluyor Barış Demir. Ben unutmam, unutturmam da."],
    ['kemal', "Evlat dükkâna gel. Senetle ilgili aklıma bir şey geldi."],
  ],
  '4.0': () => [['cengo', "BARIŞ ÇINARALTI YANIYOR!!! HÜSNÜ AMCA İÇERİDE, KOŞ!!!"]],
  '4.4': () => [['elif', "Abi duyduk, iyi misin? Hüsnü Amca nasıl? Annem dua ediyor."]],
  'kul.0': () => [['elif', "Abi, Hüsnü Amca hastaneden kaçmış! Hemşire bizi aradı. Kesin kahvededir."]],
  'kul.3': () => [['cengo', "Kanka mahallenin yarısı burada, süpürge yetmiyor. Çayı getir çabuk!"]],
  'sir.0': () => [['anne', "Oğlum kahvaltı hazır. Gelirken acele etme ama... gel. Sana bir şey göstereceğim."]],
  'sir.4': () => [
    ['kemal', "Küçük anahtar mı? Hayri'nin çelik dolabı vardı evlat, lastik rafının arkasında. Kimseye açtırmazdı."],
  ],
  'mac.0': () => [['cengo', "Kanka kahveye gel. Acil değil ama sinirden çatlayacağım."]],
  'mac.4': () => [['yasar', "Üç kurtarış yaptım, gördün değil mi? Belim tutuldu ama değdi."]],
  'kepenk.0': () => [
    ['anne', "Oğlum bugün dükkânı açıyormuşsun. Baban ilk gün hep şeker dağıtırdı. Cebine koydum, bak."],
  ],
  'kepenk.5': () => [
    ['elif', "Abi zabıta gelmiş diyorlar?! Ruhsat dilekçesi sende, belediyede kayıt numarasını söyle!"],
  ],
  'elif.0': () => [['anne', "Barış eve gel oğlum. Elif'e ulaşamıyorum."]],
  'elif.3': () => [['anne', "Buldun mu? Buldun de ne olur."]],
  'dost.0': () => [['ferhat', "Balıkçıdayım. Hesap benden. Yalnız gel lütfen."]],
  'dost.1': () => [['tuna', "Konuşmamız lazım. Telefonda olmaz. Dem Kafe."]],
  'santiye.0': () => [['husnu', "Evlat ben Hüsnü. Cengo yazıyor bunu. Dereye bir bak, sonra bana uğra."]],
  'santiye.2': () => [
    ['cengo', "Bekçiler fenerle geziyormuş. Işığa girme, toprak yığınlarının arkasına saklan. Dikkat et lan."],
  ],
  'hesap.0': () => [['kadir', "Depodayım. Silah yok, adam yok. Konuşacağız."]],
  'gece.0': () => [['deniz', "Son hazırlık. Bütün belgeleri tek çantaya koydum. Bir karar vermemiz lazım, gel."]],
  'gece.3': () => [['cengo', "KALK! KOŞ!"]],
  'meclis.0': () => storyFlags.rusvet
    ? [
      ['elif', "Abi... Deniz abla bir şeyler duymuş. Tuna'dan para aldığını söylüyorlar. Doğru değil, di mi?"],
      ['husnu', "Evlat, bugün meclis var. Ne yaptıysan yaptın, şimdi doğru olanı yapma zamanı."],
    ]
    : [
      ['deniz', "Afişler asıldı, salon dolacak. Belediye'de görüşürüz. İyi ki geldin Barış."],
      ['husnu', "Evlat, bugün meclis. Herkes seni bekliyor."],
    ],
  'end': () => (
    {
      zafer: [
        ['elif', "ABİ! Gurur duyuyorum seninle! Annem mutluluktan ağlıyor!"],
        ['cengo', "Demir Oto'nun açılışına davul zurna getiriyorum, haberin olsun 😄"],
      ],
      yarim: [['kemal', "İyi iş evlat. Bitmedi ama, bunu unutma. Dükkân seni bekliyor."]],
      kurtulus: [['cengo', "...Kahveye gel. Çayın benden. Konuşacağız ama."]],
      yalniz: [['anne', "Oğlum... akşam yemeğine gelecek misin? Elif odasından çıkmıyor."]],
    }[storyState.ending] ||
      []
  ),
};

export function phoneStoryHook() {
  if (dialogue.open || byId('card').style.display === 'flex') return;
  const key = storyState.ending ? 'end' : chapterKey(storyState.ch) + '.' + storyState.st;
  if (phoneState.sent[key] || !storyMessages[key]) return;
  phoneState.sent[key] = true;
  storyMessages[key]().forEach((m, i) => setTimeout(() => sendMsg(m[0], m[1]), 900 + i * 5200));
}

// telefonla arama
export const callLines = {
  anne: [
    "Alo oğlum? Yemek yedin mi? Bak üşütme.",
    "Kemal Usta'ya selam söyle. Babanın en iyi dostuydu.",
    "Elif yine ders çalışıyor, gece yarısına kadar.",
  ],
  elif: [
    "Abi! Ders çalışıyorum, çabuk söyle. Ama söyle tabii.",
    "Ali'ye matematik öğretiyorum, kafası çalışıyor aslında.",
    "Abi bana çikolata alır mısın? Şaka şaka. Al ama.",
  ],
  ali: ["Abiii! Telefonum var artık, babamın eskisi!", "Abi Kadir'in minibüsü yine sanayide dolanıyo."],
  husnu: ["Evlat, telefonda konuşmayı sevmem. Kahveye gel, yüz yüze konuşalım."],
  cengo: [
    "Kanka söyle! Halı saha var akşam, gelirsin di mi?",
    "Bugün kahvede Hüsnü Amca beni yine tavlada yendi. Bu adam yenilmiyor.",
  ],
  sukru: ["Alo, Şükrü. Ekmek bitti, yarın sabah gel. Ha bu arada Yaşar'ın kızı..."],
  yasar: ["Berber Yaşar! Saçın uzadıysa gel, bekletmem."],
  kemal: ["Evlat, elim yağlı, kısa kes. İş var mı diye mi sordun? Dükkâna gel, hep var."],
  deniz: ["Barış? Afiş asıyorum, kısa konuşalım. Kafeye uğra."],
  tuna: ["Kanka meşgulüm, toplantıdayım. Sonra ararım."],
  kadir: ["Bu numarayı nereden buldun? ...Paramı ne zaman getiriyorsun?"],
  ferhat: ["Ferhat Bey şu an müsait değil. (Sekreter kapattı.)"],
  gulsum: ["Evladım, sen misin? Allah razı olsun, annene selam söyle."],
};

export function npcPosition(id) {
  if (contacts[id] && contacts[id].home) return { x: places.home.x, z: places.home.z };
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
  } else if (storyState.ending === 'yalniz' && ['cengo', 'deniz', 'husnu'].includes(id)) {
    line = "(Telefon çalıyor, çalıyor... açan yok.)";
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
      phoneElement('small', '', c ? c.k + ' · ' + c.t : 'SERBEST MOD'),
      phoneElement('div', '', st ? byId('oD').textContent : 'Hikâye bitti. Kağıthane\'de hayat devam ediyor.')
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
        phoneElement('div', '', 'Arızalı arabayı Kemal Usta\'ya götür.')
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
    if (storyFlags.kadirOfke) dec.push("Sarı Kadir'e kafa tuttun");
    if (storyFlags.takip === true) dec.push('Minibüsün peşine düştün');
    if (storyFlags.takip === false) dec.push('Minibüsü kovalamak yerine mahalleye haber verdin');
    if (storyFlags.depoBiliniyor) dec.push("Kadir'in deposunu buldun");
    if (storyFlags.rusvet) {
      dec.push("Tuna'nın 10.000 ₺'sini aldın");
    } else if (storyState.ch > 2 || (storyState.ch === 2 && storyState.st > 3)) {
      dec.push('Rüşveti reddettin');
    }
    if (storyFlags.imzaBelediye) dec.push('Dilekçeyi belediyeye teslim ettin');
    if (storyFlags.odedi) dec.push('Babanın borcunu ödedin');
    if (storyFlags.kanit) dec.push('Sahte senedin kanıtını buldun');
    if (storyFlags.hastane) dec.push("Hüsnü Amca'yı zamanında yetiştirdin");
    if (storyFlags.tanik) dec.push('Tuna mecliste konuşmayı kabul etti');
    if (storyFlags.bidon) dec.push('Benzin fişini aldın');
    if (storyFlags.sahteImza) dec.push('Kırtasiyeciden yazılı ifade aldın');
    if (storyFlags.riza) dec.push('Rıza yangın gecesini anlatmayı kabul etti');
    if (storyFlags.haritaSatildi) dec.push('Babanın haritasını Ferhat\'a sattın');
    if (storyFlags.santiyeFoto) dec.push('Şantiye fotoğraflarını meclise sakladın');
    if (storyFlags.santiyePaylas) dec.push('Şantiye fotoğraflarını hemen paylaştın');
    if (storyFlags.kadirAnlasma) dec.push('Kadir\'le anlaştın: yangın konuşulmayacak');
    if (storyFlags.delilKayip) dec.push('Belge çantasını çaldırdın');
    if (storyFlags.itiraf) dec.push('Mecliste itiraf ettin');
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
    if (!storyFlags.odedi && storyState.ch >= 1 && storyState.ch <= 3) {
      const d = phoneElement('div', 'pcard warn');
      d.append(phoneElement('small', '', 'BORÇ'), phoneElement('div', '', "Sarı Kadir'e senet: ₺ 5.000"));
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
