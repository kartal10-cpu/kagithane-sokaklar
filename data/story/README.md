# Hikâye dosyaları

Oyunun hikâyesi bu klasördeki JSON dosyalarında duruyor. Kod (`src/story/scriptRunner.js`) bu dosyaları okuyup
oyunda konuşmaya çeviriyor. Yazıları değiştirmek için kod bilmene gerek yok: dosyayı aç, tırnak içindeki
yazıyı değiştir, kaydet. `npm run dev` açıksa oyun kendiliğinden yenilenir.

| Dosya | İçinde ne var |
|---|---|
| `isler/*.json` | Hikâye işleri; her dosya bir iş, adımları ve konuşmalarıyla |
| `TASLAK.md` | Hikâyenin gidişi ve sıradaki işler |
| `../jobs.json` | Dükkânların her gün verdiği küçük işler |

**Yeni iş eklemek:** `isler/` içine yeni bir dosya koy, oyun kendiliğinden bulur. Dosya adı işin kalıcı adıdır, sonradan değiştirme (kayıtta o yazar). En üstüne şunlar yazılır:

| Alan | Anlamı |
|---|---|
| `no` | listedeki sırası |
| `t` | işin adı |
| `giver` | işi veren kişi (iç adı) |
| `after` | önce bitmesi gereken işler, ör. `["ev"]` |
| `rep` | gereken itibar (yazılmazsa herkese açık) |
| `gain` | bitince kazanılan itibar |
| `pay` | listede bilgi olarak duran para; parayı adımın içindeki `money` verir |
| `invite` | iş açılınca gelen mesaj: `["cengo", "yazı"]` |
| `steps` | adımlar (aşağıda) |

**Günlük iş (`jobs.json`):** `by` (dükkân türü ya da `sedat` / `cengo`), `t` (adı), `ask` (isteyenin lafı), `item` (taşınan eşya), `stops` (uğranacak dükkân türleri, `"home"` ya da `{ "npc": "ali" }`), `base` (taban para, yol uzadıkça artar), `gain` (itibar), `rep` (gereken itibar), `limit` (saniye; geç kalan yarı para alır), `done` (teslimde söylenen).

**Kişilerin iç adları eskiden kaldı** (`who` ve `placeNpc` bunları kullanır): husnu = Hakan Abi, cengo = Cengo, kemal = Şanzıman Rıfat, deniz = Derya, tuna = Gökhan, kadir = Makbuz Sabri, ferhat = Tamer Bey, riza = Kayıp Yusuf. Şükrü, Yaşar, Ali, Gülsüm, Bilo ve Sedat aynı. `speaker` ise ekrandaki addır.

## Konuşma dili (Kartal, Aralık 2026)
- **Kısa yaz.** Bir satır tek laf: en çok 90 harf, çoğu 50'nin altında. Süs lafı, öğüt, ikinci cümle gerekmiyorsa sil.
- Sokak ağzı, herkesin hitabı ayrı: Cengo "iki gözüm", Sedat Abi, Hakan Abi ve Şükrü "yeğenim", Gökhan "koçum / lan", Rıfat Usta "aslanım", Yaşar "ciğerim", Bilo "moruk", Gülsüm "kuzum", Nurtepeli gençler "birader", Sabri "Burak Bey".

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
- Adımın nasıl başlayacağı: `"who": "sukru"` (bu karakterle konuş), `"enter": "home"` (bu yere gir) ya da `"goto"` (bir noktaya git; `"r"` o noktaya ne kadar yaklaşınca başlayacağı).
- `goto` hedefleri: `{ "shop": "jilet" }` (dükkân), `{ "place": "start" }` (özel yer), `{ "nearestShopType": "benzin" }` (en yakın o türden dükkân). Hareket eden hedefler (takip edilen araba, halı saha) kodda isimle tanımlı: `"tgt": "van"`.
- Oyunun kendi tanıdığı diğer alanlar olduğu gibi kalır: `follow` (araba takibi), `needCar` (araçla gelmek şart: `"any"` herhangi bir araç, aracın adı, ör. `"CG 125"`, sadece o araç).
- `"fromCar": true`: `goto` adımı oyuncu aracın üstündeyken de başlar (yol kesme). Yazılmazsa önce araçtan inilir.
- `motos`: `"ride"` Cengo kendi motoruyla oyuncunun peşinden gelir (`before` içine `{ "action": "stopConvoy" }` yaz; Cengo motorunun yanında durur, sonra bir yerde `clearNpc` ile yerine gönder); `"gate"` sadece açılışta, Cengo iki CG ile kapıda bekler.
- `"limit": 110, "late": "gecKaldin"`: süreli görev. 110 saniyede bitmezse `gecKaldin` işareti açılır, görev yine devam eder.
- `"resume": -1`: kayıt bu adımdayken yüklenirse 1 adım geriden başlar (araba takibi gibi yarım kalamayan adımlar için).
- `"match": true`: halı saha maçı oynanır, sonuç `mac` işaretine yazılır (`kazandi` / `berabere` / `kaybetti`). `"pitchOn": true`: saha o adımda her saat açık.
- `before`: konuşmadan hemen önce yapılacaklar (`after` ile aynı komutlar).
- `onStart`: adım başlar başlamaz yapılacaklar. **Yarım bırakılan işe dönünce yeniden çalışır**: buraya para ya da eşya yazma.
- `msg`: adım başlarken telefona gelen mesajlar: `[["cengo", "Neredesin?"]]`. Bir kere gelir.
- `guard`: koşul tutmazsa başka bir konuşma yapılır, adım ilerlemez. Ör. `{ "if": { "money": 5000 }, "lines": ["Para tamamlanınca gel."] }`
- `act`: adım tamamen kodda yazılıysa onun adı.
- `speaker`: konuşmayı başlatan kişinin ekranda görünen adı.
- `lines`: konuşma satırları (aşağıda).
- `after`: konuşma bitince yapılacaklar (aşağıda).

## Konuşma satırları (`lines`)
| Yazış | Anlamı |
|---|---|
| `"Merhaba!"` | `speaker` söyler |
| `{ "who": "Derya", "t": "Çay hazır!" }` | başka biri söyler |
| `{ "who": "", "t": "(Kavanozda 60 lira buldun.)", "effects": { "money": 60 } }` | satır görünürken bir etki olur |
| `{ "t": "Ne diyorsun?", "choices": [ ... ] }` | oyuncuya seçenek sunulur |
| `{ "call": "cengo" }` | bu kişi arar: telefon çalar, oyuncu E ile açar. Sonraki satırlarda `who` değeri `"Cengo · telefon"` yazılır |
| `{ "effects": { ... } }` | yazı göstermeden, sıra gelince etki uygulanır |
| `{ "when": {koşul}, "then": [ ... ], "else": [ ... ] }` | koşula göre farklı satırlar |

Yazının içine `{money}` koyarsan oyuncunun o anki parası, `{debt}` koyarsan kalan borcu yazılır (ör. `"(Cebinde {money} lira var.)"`).

## Koşullar
| Yazış | Anlamı |
|---|---|
| `{ "money": 50 }` | en az 50 lira varsa |
| `{ "debt": 1000 }` | Sabri'ye en az bu kadar borç kaldıysa |
| `{ "debtTo": "haydar" }` | bu kişiye hâlâ borç varsa |
| `{ "flag": "okanNot" }` | işaret açıksa |
| `{ "flag": "yol", "is": "okanNot" }` | işaret tam olarak bu değerse |
| `{ "flag": "itibar", "atLeast": 2 }` | işaret en az bu sayıysa |
| `{ "hourBefore": 21 }` | saat 21:00'den önceyse |
| `{ "not": {…} }`, `{ "any": [ … ] }`, `{ "all": [ … ] }` | değil / herhangi biri / hepsi |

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
- `if` (isteğe bağlı): seçilebilme koşulu (yukarıdaki koşullardan biri).
- `effects` (isteğe bağlı): seçince olanlar, yazıldığı sırayla:
  - `"money": -50` → para ekle/düş; `"debtOff": 600` → Sabri'ye olan borçtan bu kadar düşer
  - `"flags": { "itibar": 1 }` → hikâye işareti; sayıysa eklenir, `true`/`false` ise olduğu gibi atanır
  - `"item": "Ekmek"` → çantaya eklenir; `"item": ["Çay tepsisi", -2]` → bu kadar eklenir/çıkarılır
  - `"flags": { "yol": "okanNot" }` → yazı da atanabilir
- `then` (isteğe bağlı): seçtikten sonra söylenecek satırlar (yukarıdaki satır kurallarıyla).

## Komutlar (`after`, `before`, `onStart`)
| Yazış | Anlamı |
|---|---|
| `"advance"` | hikâyede sonraki adıma geç |
| `{ "skipSteps": 1 }` | sonraki adımı atla (ardından genelde `"advance"`) |
| `{ "effects": { ... } }` | para, eşya, işaret değiştir |
| `{ "setTime": { "hour": 21.5 } }` | saati ileri al (21.5 = 21:30); saat hiç geri gitmez, geçmişse ertesi güne kalır |
| `{ "when": {koşul}, "then": [ ... ], "else": [ ... ] }` | koşula göre farklı komutlar |
| `{ "clearNpc": "kadir" }` | karakteri normal yerine geri gönder |
| `{ "placeNpc": "kadir", "nearShop": "cinaralti", "dx": 6, "dz": 4 }` | karakteri bir dükkânın yanına koy (`dx`/`dz` haritaya göre metre) |
| `{ "placeNpc": "tuna", "nearShop": "derya", "side": 2.5, "out": 0.5 }` | dükkânın kapısına göre koy: `side` kapının yanına, `out` kaldırıma doğru metre. Yer kayıtta saklanır |
| `{ "placeNpc": "tuna", "at": "pitchSide" }` | karakteri kodda adıyla tanımlı bir noktaya koy. `riza` sadece bir yere konunca görünür, `clearNpc` ile kaybolur |
| `{ "toast": ["Başlık", "Açıklama"] }` | ekranın üstünde bildirim göster |
| `{ "wait": 400, "then": [ ... ] }` | 400 milisaniye bekle, sonra içindekileri yap |
| `{ "action": "isim" }` | kodda tanımlı özel bir olayı çalıştır |

**Dikkat:** `"advance"` hiçbir zaman `wait` içinde bekletilmez. Beklerken oyuncu aynı adımı bir daha başlatırsa hikâye iki adım birden ilerler. Önce `"advance"`, sonra `exitShop`.
