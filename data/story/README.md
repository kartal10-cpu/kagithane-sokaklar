# Hikâye dosyaları

Oyunun hikâyesi bu klasördeki JSON dosyalarında duruyor. Kod (`src/story/scriptRunner.js`) bu dosyaları okuyup
oyunda konuşmaya çeviriyor. Yazıları değiştirmek için kod bilmene gerek yok: dosyayı aç, tırnak içindeki
yazıyı değiştir, kaydet. `npm run dev` açıksa oyun kendiliğinden yenilenir.

| Dosya | İçinde ne var |
|---|---|
| `chapters.json` | 6 bölümün kartı: `k` (BÖLÜM 1), `t` (başlık), `p` (açılış yazısı) |
| `chapter1.json` | Bölüm 1'in bütün adımları ve konuşmaları |

Bölüm 2–6 şimdilik `src/story/story.js` içinde; sırayla buraya taşınacak.

## JSON'da dikkat edilecekler
- Yazılar **çift tırnak** `"…"` içinde olur. Yazının içinde çift tırnak lazımsa önüne ters eğik çizgi koy: `\"`.
- Liste öğeleri arasında virgül olur, **son öğeden sonra virgül olmaz**.
- Bir hata yaparsan oyun açılmaz ve konsolda (Ctrl+Shift+J) hangi satırda olduğu yazar.

## Bir adım
```json
{
  "d": "Şükrü'nün Bakkalı'na git, Bakkal Şükrü ile konuş.",
  "who": "sukru",
  "speaker": "Bakkal Şükrü",
  "lines": [ ... ],
  "after": ["advance"]
}
```
- `d`: ekranda görünen görev yazısı.
- Adımın nasıl başlayacağı: `"who": "sukru"` (bu karakterle konuş) ya da `"enter": "home"` (bu yere gir).
- `speaker`: konuşmayı başlatan kişinin ekranda görünen adı.
- `lines`: konuşma satırları (aşağıda).
- `after`: konuşma bitince yapılacaklar (aşağıda).

## Konuşma satırları (`lines`)
| Yazış | Anlamı |
|---|---|
| `"Merhaba!"` | `speaker` söyler |
| `{ "who": "Elif", "t": "Abi!" }` | başka biri söyler |
| `{ "who": "", "t": "(Annen 60 lira verdi.)", "effects": { "money": 60 } }` | satır görünürken bir etki olur |
| `{ "t": "Ne diyorsun?", "choices": [ ... ] }` | oyuncuya seçenek sunulur |

## Seçenekler (`choices`)
```json
{
  "t": "Borcu öde (50 ₺)",
  "if": { "money": 50 },
  "effects": { "money": -50, "flags": { "itibar": 1 }, "item": "Ekmek" },
  "then": ["Aferin evlat."]
}
```
- `t`: düğmenin yazısı.
- `if` (isteğe bağlı): seçilebilme koşulu. `{ "money": 50 }` → en az 50 lira varsa.
- `effects` (isteğe bağlı): seçince olanlar, yazıldığı sırayla:
  - `"money": -50` → para ekle/düş
  - `"flags": { "itibar": 1 }` → hikâye işareti; sayıysa eklenir, `true`/`false` ise olduğu gibi atanır
  - `"item": "Ekmek"` → çantaya eklenir
- `then` (isteğe bağlı): seçtikten sonra söylenecek satırlar (yukarıdaki satır kurallarıyla).

## Konuşma bitince (`after`)
| Yazış | Anlamı |
|---|---|
| `"advance"` | hikâyede sonraki adıma geç |
| `{ "clearNpc": "kadir" }` | karakteri normal yerine geri gönder |
| `{ "placeNpc": "kadir", "nearShop": "cinaralti", "dx": 6, "dz": 4 }` | karakteri bir dükkânın yanına koy |
| `{ "toast": ["Başlık", "Açıklama"] }` | ekranın üstünde bildirim göster |
| `{ "wait": 400, "then": [ ... ] }` | 400 milisaniye bekle, sonra içindekileri yap |
| `{ "action": "isim" }` | kodda tanımlı özel bir olayı çalıştır |
