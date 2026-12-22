// Oyuncunun görünüşü: modeli yenileme, kıyafet mağazası ve berber.
import { randomPick } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { places } from '../world/cityBuild.js';
import { createPerson } from '../world/models.js';
import { player, money } from '../core/state.js';
import { addMoney } from '../ui/dialogue.js';
import { saveGame } from '../systems/save.js';

// ---------- oyuncu modelini yenile ----------
// Burak hazır modelle çizilir (yüklenemezse kutu insan). Kıyafet ve saç rengi places.look'tan boyanır.
export const playerLook = () => ({ ...places.look, model: true, template: 'remy', toon: 'baris', gender: 'm' });

export function rebuildPlayer() {
  const old = player.m;
  const par = old.parent || scene;
  const nm = createPerson(playerLook());
  nm.position.copy(old.position);
  nm.rotation.copy(old.rotation);
  nm.visible = old.visible;
  par.remove(old);
  scene.remove(nm);
  par.add(nm);
  player.m = nm;
}

// ---------- kıyafet mağazası ve berber ----------
export const clothingCatalog = {
  ust: [
    [
      'Tişört',
      150,
      'shirt',
      ['Beyaz', '#f2f0ea'],
      ['Siyah', '#1f1f1f'],
      ['Kırmızı', '#b32b25'],
      ['Lacivert', '#1f3a6b'],
      ['Haki', '#5a6a3a'],
      ['Hardal', '#c9a43a'],
    ],
    [
      'Gömlek',
      300,
      'shirt',
      ['Beyaz', '#f4f4f4'],
      ['Açık mavi', '#9fbad8'],
      ['Ekose kırmızı', '#8a2a22'],
      ['Bordo', '#6a1f2a'],
    ],
    [
      'Ceket',
      650,
      'jacket',
      ['Deri kahve', '#3a2e24'],
      ['Siyah', '#1a1a1a'],
      ['Lacivert', '#1f2a44'],
      ['Haki', '#4a5038'],
    ],
    [
      'Şeritli eşofman üstü',
      300,
      'track',
      ['Siyah', '#1d1e24'],
      ['Lacivert', '#23407a'],
      ['Kırmızı', '#a02a24'],
      ['Yeşil', '#1f5a3a'],
    ],
    ['Kapüşonlu', 350, 'jacket', ['Gri', '#6a6e72'], ['Siyah', '#202020'], ['Yeşil', '#2f5f3f'], ['Mor', '#5a3a6a']],
  ],
  alt: [
    ['Kot pantolon', 350, 'pants', ['Mavi', '#2f4a72'], ['Siyah', '#1e1e22'], ['Açık mavi', '#5a7aa0']],
    ['Kumaş pantolon', 400, 'pants', ['Gri', '#5a5a5a'], ['Bej', '#a89a7a'], ['Siyah', '#202020']],
    ['Şeritli eşofman', 200, 'legs', ['Siyah', '#1d1e24'], ['Lacivert', '#23407a'], ['Gri', '#7a7a7a']],
  ],
  sapka: [
    ['Kasket', 180, 'cap', ['Gri', '#5a5a5a'], ['Kahve', '#5a4030'], ['Siyah', '#1f1f1f']],
    ['Bere', 120, 'bere', ['Siyah', '#1a1a1a'], ['Bordo', '#6a1f2a'], ['Lacivert', '#1f2a44'], ['Hardal', '#c9a43a']],
  ],
};

export function clothMenu() {
  const cat = (key, lab) => ({
    t: lab,
    go: () => [
      {
        t: 'Ne bakmıştınız?',
        ch: clothingCatalog[key].map(it => ({
          t: `${it[0]} · ₺ ${it[1]}`,
          if: () => money >= it[1],
          go: () => [{ t: 'Hangi renk?', ch: it.slice(3).map(([n, c]) => ({
                t: n,
                go: () => {
                  addMoney(-it[1]);
                  if (it[2] === 'bere') {
                    places.look.cap = c;
                    places.look.capType = 'bere';
                  } else if (it[2] === 'cap') {
                    places.look.cap = c;
                    places.look.capType = 'kasket';
                  } else if (it[2] === 'jacket' || it[2] === 'track') {
                    places.look.jacket = c;
                    places.look.track = it[2] === 'track';
                  } else if (it[2] === 'pants' || it[2] === 'legs') {
                    places.look.pants = c;
                    places.look.legStripe = it[2] === 'legs';
                  } else {
                    places.look[it[2]] = c;
                  }
                  rebuildPlayer();
                  saveGame();
                  return [
                    randomPick(['Çok yakıştı, güle güle giyin!', 'Tam size göre, maşallah!', 'Bu renk sizi açtı!']),
                  ];
                },
              })) }],
        })).concat([{ t: 'Vazgeç', go: () => [] }]),
      },
    ],
  });
  return [
    {
      t: 'Hangi reyona bakalım?',
      ch: [
        cat('ust', 'Üst giyim'),
        cat('alt', 'Pantolon'),
        cat('sapka', 'Şapka'),
        {
          t: 'Ceketi / şapkayı çıkar',
          go: () => {
            delete places.look.jacket;
            delete places.look.cap;
            rebuildPlayer();
            saveGame();
            return ['Daha hafif oldunuz!'];
          },
        },
        { t: 'Vazgeç', go: () => [] },
      ],
    },
  ];
}

export function barberMenu() {
  const st = (n, p, f) => ({
    t: `${n} · ₺ ${p}`,
    if: () => money >= p,
    go: () => {
      addMoney(-p);
      f();
      rebuildPlayer();
      saveGame();
      return [
        randomPick(['Oldu mu abi? Damat gibi oldun maşallah.', 'Aynaya bak, yeni bir adam!', 'Sıhhatler olsun!']),
      ];
    },
  });
  return [
    {
      t: 'Nasıl keselim?',
      ch: [
        st('Keko tıraşı', 120, () => places.look.hs = 'keko'),
        st('Kısa kesim', 100, () => places.look.hs = 'short'),
        st('Uzun saç', 150, () => places.look.hs = 'long'),
        st('Kıvırcık', 150, () => places.look.hs = 'curly'),
        st('Kazıtma', 80, () => places.look.hs = 'bald'),
        st(places.look.beard ? 'Sakal tıraşı' : 'Sakal bırak', 60, () => { places.look.beard = !places.look.beard; }),
        st('Bıyık', 40, () => { places.look.mustache = !places.look.mustache; }),
        {
          t: 'Saç boyası',
          go: () => [
            {
              t: 'Hangi renk?',
              ch: [['Siyah', '#121010'], ['Kahve', '#4a3520'], ['Kızıl', '#8a3a1a'], ['Sarı', '#c9a43a']].map((
                [n, c],
              ) => st(n, 200, () => places.look.hairc = c)),
            },
          ],
        },
        { t: 'Vazgeç', go: () => [] },
      ],
    },
  ];
}
