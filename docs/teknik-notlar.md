# Teknik notlar

Oyunun parçalarının nasıl çalıştığını ve nelere dikkat edileceğini anlatır. Claude bir parçaya dokunmadan önce buradaki ilgili başlığı okur. Bir parça değişince notu da güncellenir; eskiyen cümle silinir.

İçindekiler: [Kod düzeni](#kod-düzeni) · [Hikâye](#hikâye) · [Taksitli borç](#taksitli-borç) · [Kayıt](#kayıt) · [Şehir ve harita](#şehir-ve-harita) · [Binalar, ağaçlar, eşyalar](#binalar-ağaçlar-eşyalar) · [İnsanlar](#insanlar) · [Araçlar ve trafik](#araçlar-ve-trafik) · [Performans](#performans) · [Işık ve görüntü](#işık-ve-görüntü) · [Oynanış](#oynanış) · [Telefon ve tablet](#telefon-ve-tablet) · [Test](#test)

## Kod düzeni
- Kod `src/` altında: core, world, world/events, player, vehicles, npc, story, systems, ui, minigames. CSS: `src/style.css`. Giriş: `src/main.js` (Three.js ve WebGL var mı bakar, sorun yoksa `src/boot.js`'i yükler).
- **Yüklenme sırası:** `src/game.js` bütün parçaları belli bir sırayla yükler (`export * from ...`). Bir dosya kendinden ÖNCE yüklenenlerden doğrudan, SONRA yüklenenlerden `game.js` üzerinden import eder; yoksa "Cannot access 'X' before initialization" hatası çıkar. Yeni dosyayı `game.js`'te doğru yere yaz.
- Başka dosyadan değiştirilen değişkenler için "setter" fonksiyonları var (ör. `setMoney`, `setClockMinutes`, `setRenderPhone`); import edilen değişkene doğrudan atama yapılamaz. Kodun "AŞAMA A–F" katmanlarındaki "üzerine yazma" düzeni (ör. `renderPhone`, `jobPrompt`) bu setter'larla çalışır.
- Kısa isimler İngilizce, anlaşılır isimlerle değiştirildi (ekrandaki Türkçe yazılar aynen kaldı). İsim değiştirme elle "bul-değiştir" ile yapılmaz; kapsamı (scope) bilen bir araçla yapılır.
- **Yazım düzeni:** her satırda tek iş, 2 boşluk girinti, satır en çok 120 karakter (uzun HTML yazıları hariç). Aralık 2026 temizliğinde sıkışık 73 dosya böyle açıldı ve kullanılmayan kod silindi. Yeni kodu da böyle yaz; tek satıra sıkıştırma.
- `window.__g` test/hata ayıklama kapısıdır; anahtar adları (ör. `P`, `S`) bilerek eski haliyle bırakıldı.
- Hatalar: yakalanan hata `reportError('nerede', e)` ile konsola yazılır; açılışı durduran hata `showFatalError` ile ekranda gösterilir (`src/core/errors.js`).

## Hikâye
- **Hikâye baştan yazıldı (Kartal'ın isteği, 22 Aralık 2026).** Eski hikâye git geçmişinde (6fec9d7). Metinler `data/story/*.json` (biçim: `data/story/README.md`; plan ve işaretler: `data/story/TASLAK.md`). `src/story/scriptRunner.js` bunları `say()` çağrılarına çevirir. Kod gerektiren olaylar JSON'da `{"action": "isim"}` ile çağrılır; `story.js` içindeki `storyActions` nesnesindedir.
- Yazılan: 1–6. Yeni bölüm hep SONA eklenir (`chapters.json`, `story.js` içinde import ve `defineStory`). Yazılanlar bitince `storyState.ch` = bölüm sayısı olur, ekranda "DEVAMI YAKINDA" yazar; bölüm eklenince o kayıt kendiliğinden devam eder. Bölümün kalıcı adı `chapterKey(i)` (telefon mesajı ve sinematik).
- **Kişilerin iç adları (id) eski hikâyeden kaldı, ekrandaki adları yeni:** husnu = Hakan Abi, cengo = Cengo, kemal = Şanzıman Rıfat, deniz = Derya, tuna = Gökhan, kadir = Makbuz Sabri, ferhat = Tamer Bey, riza = Kayıp Yusuf. Oyuncu: Burak.
- **1. bölümün açılışı `src/story/prison.js`:** cezaevi kapısı (`places.prison`, Telsizler'in yerindeki `cezaevi` türü ada) ve büfe (`places.bufe`, güney kenar, Nurtepe'nin karşısı). Adımda `"motos": "gate"` Cengo'yu iki CG ile kapıya koyar; `giveCg` öndekini oyuncuya verir (`addOwned`); `"motos": "ride"` Cengo'yu kendi motoruyla oyuncunun geçtiği yoldan peşine takar (`followPlayer`; o sırada yürüyen Cengo gizlidir); `stopConvoy` yolun sonunda ikisini de indirir (büfeden kahveye giderken ve 6. bölümde de kullanılır); oyuncu hedefin yakınında inince Cengo da kendiliğinden motorunun yanına iner, `arriveAtKiosk` bunun büfedeki hâlidir. Cengo'nun motoru kayda yazılmaz, adım yeniden başlayınca kurulur. Borç göstergesi 2. bölümde Sabri anlatınca açılır.
- Anlatıcı satırı için `"who": ""` (isim boş görünür). Bölüm bitince `chapterDoneCard`, sonra sıradaki bölüm. Bildirimler bölüm kartı/sinematik açıkken bekler (`ui/phone.js`).
- Hikâyenin geçici yere koyduğu kişiler (`placeNpc`; `side`/`out` kapıya göre) kayıtta `npcPos` olarak saklanır, yükleyince yerine döner. `npcDefs` içinde `hidden:true` olanlar (riza) sadece `placeNpc` ile görünür.
- `advance` asla `wait` içinde bekletilmez (çift ilerleme hatası).
- Ek sistemler: `story/stepExtras.js` (süreli görev `limit`), `spawnChaseCar` / `finishChase` (araç takibi), `storyMatchEnd` (hikâye maçı, `isPitchOpen`), `needCar` (araç adı yazılınca o araç şart ve satılamaz). Yusuf'un motoru oyuncuya verilmez (Kartal'ın isteği). Gece şantiyesi (`nightSite.js`) silindi; gizlenme görevi gerekirse git geçmişinden alınabilir.
- Müşteri arabaları Sarıyer'de çıkar (`sariyerLots`). Görev arabası koymadan önce `clearParkingSpot` (`npc/population.js`) çağrılır. Araba teslim edilince oyuncu iner (`lockCustomerCar`); araba kayıtta tutulmaz, yüklemede yeniden konur.
- **Gelen arama:** konuşma satırına `{ "call": "cengo" }` yazılır (`src/ui/callScreen.js`). Çalarken konuşma kutusu gizlenir, E ya da Aç düğmesi `nextLine` çağırır; ekran konuşma bitince kapanır.

- **Serbest gezme:** `storyState.free` (kayıtta `free`). Bölüm bitince kendiliğinden açılır, yeni bölüm kendi başına başlamaz. J tuşu ya da telefonda Görevler → `toggleStory` (`story.js`). Serbestken `currentStep()` boş döner: işaret, ok, hikâye mesajı çıkmaz, taksit günü işlemez (`debtTick`, `freeDay`). `motos`, `follow`, `match`, `limit` adımları yarıda bırakılamaz (`busyStep`).

## Taksitli borç
- `src/systems/debt.js`: Yusuf'un 5.000 ₺ borcu 5 taksit (`INSTALLMENTS`), günde bir. 2. bölümde başlar (`debtActive`), `odedi` işaretiyle biter. **Son taksit 15. bölüme kadar alınmaz** (`waitingForFinale`), o sırada gün işlemez. Hikâye gün atlatınca (`setTime.addDays`) son ödeme günü de kayar (`shiftDueDay`). Durum `storyFlags.taksit` içinde kaydedilir.
- Taksit kaçınca 100 ₺ ceza gelir ve en pahalı araca el konur (`seizeVehicle`; içinde oturulan araca dokunmaz), ödeyince Emekliler Kahvesi'nin önüne geri gelir. Alacaklının kimliği `CREDITOR`; adı `npcs.js` ve `phone.js` içinden gelir.
- Hikâye JSON'unda: koşullar `{ "installment": true }`, `{ "installmentsPaid": 1 }`, etki `"payInstallment": true`, `"installmentOff": true` (taksit parasız silinir; son taksit için kullanma), yazı içinde `{debt}`.
- Tarz Hırt Simulator'dan esinlenir ama onun isimleri, karakterleri ve cümleleri kullanılmaz.

## Kayıt
- `src/systems/save.js` → `SAVE_VERSION` (şu an 15). Kaydın biçimi değişirse sayıyı artır ve `saveMigrations` listesine eski kaydı çeviren adımı ekle. Sürümsüz kayıt 0 sayılır; oyundan yeni sürümlü kayıt uyarıyla yüklenir. Geçmiş: 2 = küçülen şehir (oyuncu evinin önünde, araçları yakınında başlar), 3 = enerji yerine su, kamyonet yerine sedan, 4 = bisiklet yok, 5 = taksi yok, 6 = yeni şehir ölçüsü ve yeni hikâye (para, araç, eşya, dostluk kalır; hikâye 1. bölümden başlar, el konmuş araç geri verilir), 7 = anne ve kız kardeş çıktı, 8 = 1. bölüm baştan yazıldı ve isimler değişti, 9 = şehir küçüldü, 10 = yollar daraldı; 11 = ev İdare'ye taşındı, 4. bölüme adım eklendi; üçünde de konumlar sıfırlandı; 12 = 1. bölüm uzadı (14 adım), tamirci bire indi; 13 = Okan'ın adı Yusuf oldu (işaret adları `okan...` kaldı), CG hediyesi geldi, bekleme adımı kalktı (13 adım); 14 = Yusuf'un motoru oyuncudan geri alındı (600 ₺ karşılığı).
- Bölümün ilk adımında kalmış kayıt yüklenince bölüm kartı yeniden açılır (`loadGame`).
- Kayıt dosyası (`src/systems/saveFile.js`): `downloadSave` JSON dosyası indirir; `readSaveText` dosyayı doğrular ve yazılardaki `<` `>` işaretlerini temizler (dosya başkasından gelebilir). Yükleme sadece ana menüde; eski kayıt `ks_save_yedek` olarak saklanır.

## Şehir ve harita
- Kartal "yerler çok uzak" dediği için şehir küçültüldü: 360 m × 326 m (Aralık 2026'da üçüncü kez küçüldü: Harmantepe, Şişli, Kuştepe, Beşiktaş kalktı). `world/layout.js`: `CITY_SCALE` (0,5) ve `cityScale(v)` sadece UZUNLUKLARI küçültür; semt genişlikleri `DISTRICT_WIDTHS_X/Z` (X: 40, 66, 100, 44, 110; Z: 55, 76, 100, 95 m; Yeşilce → Yahya Kemal toplam 250 m, Kartal'ın isteği); `CITY_HALF` = 180; `BLOCK_SCALE` (0,65) ara sokak sıklığı. Bütün yollar tek şerit gidiş, tek şerit geliş (cadde 9 m, sokak 8 m; `mainRoadWidth`, `localRoadWidth`). Arabalar yarısı kaldırımda park eder. Oyuncunun duran aracının dibinde 3 sn bekleyen trafik arabası geri çekilir; kuyruktakiler de çekilir, gerekirse arkadaki kavşağı geri geri geçer (`shouldBackUp`, `canBackUp`, `aiTraffic.js`). Cezaevinin arkasından yol geçmez (Gökkuşağı Bulvarı iki parça).
- **Elle yazılmış bütün KONUMLAR ilk şehrin (1,6 km) ölçüsündedir** ve `cityX(x)` / `cityZ(z)` ile çevrilir (parça parça, aynı semtte kalır). Yeni konumu da böyle yaz. Örnekler: hikâye dükkânlarının `pref` yerleri (`cityBuild.js`), benzinlikler, pazar/düğün yeri, sinematikler, menü kamerası, `minimap.js`/`gps.js`, `isInsideCity`.
- Kenarlar için `cityBounds` kullan (merkeze göre simetrik değil, `±CITY_HALF` kullanma). Asfalt zemin dış caddenin kenarında biter.
- Merkez 100 m'den dar olmasın (belediye ve cami sığmaz). Meydan (`buildPlaza`, ~85 m ada): kuzeyde belediye (48×16 m), ortada çiçeklik ve 11 m çapında bank halkası, doğuda cami (22×22 m), güneyde iki çimen; bayram eşyaları buna göre yerleşik (`events/bayram.js`).
- Şehirde su yok. Derenin yeri yeşil şerit oldu: `stripX`, `STRIP_HALF` (6,5 m), `buildParkStrip`, parçaları `places.parkStrips`; üstünde yürünür. Benzinlik dükkân/ev üstüne konmaz.
- **Dükkân türleri (Kartal'ın seçtiği on tür):** bakkal, market, berber, kahvehane, çaycı, oto tamir, modifiyeci, marketli benzinlik, kıyafetçi, kuyumcu (`world/businesses.js`). Tamirci tek: Rıfat Usta Oto. Kartal istemeden yeni tür ekleme. Kalkanların işleri taşındı: araç satışı → Jilet Modifiye, ev eşyası → Ucuzcu Market, bilardo/langırt → Emekliler Kahvesi, garsonluk → kahve ve çaycı, simit tablası → bakkal. Hikâye dükkânlarının yeri `cityBuild.js` içindeki `pref` ile sabit.
- **Kalkan yerler:** Gülbahçe, Harmantepe, Şişli, Kuştepe, Beşiktaş, Telsizler (yerinde cezaevi var), park ve gölet, kuleler, otobüs / dolmuş / metro. Halı saha Emniyetevler'de (`places.pitch`, `PITCH_CELL`).
- **Semt isimleri:** `data/map/neighborhoods.json` (4 satır × 5 sütun, üstten alta, soldan sağa; Kartal seçti). Ekrandaki ad `neighborhoodAt(x,z)`; `districtAt` / `districtInfo` sadece karenin türü (çarşı, sanayi…) içindir. Hikâyedeki yerler: ev ve Çınaraltı İdare, Derya ve Yaşar Çeliktepe, kuyumcu Seyrantepe, Rıfat Usta Gürsel, Jilet Modifiye Nurtepe (Gökhan'ın çetesi), Emekliler Kahvesi ve Şükrü Çağlayan, saha Emniyetevler, başlangıç cezaevi.
- Haritanın değişmeyen resmi `ui/mapDrawing.js`'te: büyük harita şehre göre kırpılır (`mapView`), yazılar boş yere kayar (`placeLabel`), dükkân simgeleri `businessTypes.icon`. Büyük harfe çevirirken `toLocaleUpperCase('tr-TR')` kullan.
- Küçük harita sabit, kuzey yukarıda (Kartal'ın isteği): sadece oyuncunun oku döner (`Math.PI - h`); simgeler, yazılar ve GPS çizgisi dönmez.
- Duraklar dereye ve kavşak ağzına konmaz (`badStopSpot`), önlerindeki ağaçlar açılışta kaldırılır (`clearTreesAtBusStops`).

## Binalar, ağaçlar, eşyalar
- **Şehrin zarı:** Şehir `seededRandom` ile kurulur; çağrı sırası değişirse bütün düzen kayar. Yeni rastgele seçimler bunu KULLANMAZ: bina konumundan `buildingRng` ya da kendi `makeRng`. Kaldırılan eski kodun zar çağrıları bu yüzden duruyor (`buildTrees`). Değişiklikten sonra bina/dükkân konumlarının aynı kaldığını ölç.
- **Apartmanlar kodla çizilir:** `world/apartmentFacades.js` 4 cephe çeşidi (panjurlu, salon, tuğla, mozaik; her biri renk, gece ve pürüzlülük resmi). `world/apartmentDetails.js` kat silmesi, zemin taş kaplaması, balkon türleri (açık / camlı / beton), klima, giriş kapısı, çamaşır ipi ve bayrak (`balconySpots`); `frontBox` cepheye göre kutu kurar.
- **Müstakil ev ve depo yok** (Kartal'ın isteği, Aralık 2026): bütün semtler apartman (`apt`) ya da eski bina (`old`). Tamirci ve modifiyeci apartmanların altında.
- **Ağaç ve sokak eşyası:** `world/streetProps.js`. 4 ağaç türü (`trees` girdilerinin 4. değeri yer: street/park/yard; park artık sadece meydanda), lamba, bank, çöp kutusu, kaldırım babası, tabela, yangın musluğu, elektrik kutusu (`streetEdges`). Ağaç gizleme `hideTreesInArea`. Sokak eşyalarında çarpma yok (kaldırıma park eden arabalar sıkışmasın).
- Dükkân önü kasa/masa/tabela: `world/shopFronts.js`.
- **Çizgi film binalar (istek üzerine, sırası gelmedi):** Kartal binalarda da bu tarzı istedi; deneme yapıldı, yerleri değişmeyecek. Sonra ağaç/yol/ışık.

## İnsanlar
- **Tarz:** "Hırt Simulator" gibi çizgi film, iri burun yok; kadınlarda sakal/bıyık olmaz. Modeller kodla üretilir: `tools/characters/` → `cast.mjs` (hikâye kişileri), `crowd.mjs` (yayalar), `build.mjs` (şekil → üçgen, köşe renkleri, gölge, kemik ağırlıkları), `shrink.mjs` (üçgen azaltma; paketleri proje dışında kurulu).
- **Hikâye kişileri (13):** `public/models/toon/`, `world/toonPeople.js`, `look.toon` adıyla. 7–10 bin üçgen, 190–280 KB, kişi başına tek çizim. Burak parçalı (`split`): kıyafet, saç, şapka, sakal `dressToon` ile `places.look` değerlerine göre görünür ve boyanır. İlk hâli `startLook` (`player/stats.js`): Kartal'ın isteğiyle hırt; Cengo tarzı siyah şeritli eşofman takımı (`track`, `legStripe`), beyaz tişört, zincir, `hs: 'keko'` (üst jöleli, yanlar sıfır, iki jilet çiziği, kaş çizikli). Bacaklar kısa olduğu için oturunca `seatLift` kadar kaldırılır.
- **Yayalar (21):** `public/models/toon/y_*.glb`, `world/toonCrowd.js`: `CROWD` (cinsiyet, tür, renk listeleri), `pickCrowd(look)` kişiyi seçer, `paintCrowd` köşe renklerini boyar (`tint:true` modellerde kıyafet/saç/başörtüsü beyazdır, köşede `_region` numarası; istek başına en çok 8 renk takımı). İpuçları: `gender, kid, worker, young, old, player, apron, scarf`; belli biri için `toon:'y_...'`.
- **Yedek:** Çizgi film modeli yüklenemezse Mixamo (`public/models/people/`, `look.template`) indirilir; o da olmazsa kutu insan çizilir. Mixamo dosyalarını oyunda kullanmak serbest, tek başına dağıtmak yasak (`License.txt`). Hareketler `animations.glb` içinde (walk, idle, run, sit, talk, wave, sittalk).
- **İskelet (`world/peopleAssets.js`):** `loadPeopleModels`, `createPersonModel(look)`, `setRigMode(g,'sit'|'talk'|...)`, yürüyüş `animateWalk` → `driveRigWalk` (adım evresi t'den; a≥.8 koşu), `tickPeopleRigs` (30 m içi gölge, 95 m dışı gizli). `createPerson({...,model:true})` modeli dener. Oyuncunun duruşu `applySeatPose` / `resetRigPose`.
- **Ölçüler:** `MODEL_SCALE` 1,17 (±%3), boy ~2,05 m. Oturan modelin kalçası ~0,70 m: bankta y=.07, yerde -.5, kahvede -.25.
- **Eşya takma:** kutu insana göre ölçülmüş eşya `propHolder(g)` içine, kask `attachToBone(..., 'mixamorigHead')`, poşet `attachToRightHand`, sırt çantası `attachToBack`. Modelde `userData.legL/armR...` boş yer tutucudur; modellerin kemik birimleri farklı.
- **Sokak hayatı:** `npc/streetLife.js` → `streetLifeTick` (yarım saniyede bir): oturan esnaf, simitçi, balkondaki komşu. `pedestrians` listesinde `custom:true, stay:true, streetLife:'...'`; konuşulabilir, yürümez; saat/yağmur/uzaklığa göre kaldırılır. Yüksektekiler araba çarpmasından muaf. Simitçi kaldırımın bina tarafında durur, `onSidewalk` tutmazsa çıkmaz. Bank yönü `atan2(merkez - bank)`.
- **Mahalleyi tutan gençler:** `npc/streetCrew.js`; Nurtepe'nin ve İdare'nin ikişer köşesinde üçer kişi (`y_esofman`, `y_esofman2`; Nurtepe bordo-siyah, İdare lacivert-yeşil). `CORNERS` yerleri, `CREWS` renk ve laflar. 10.00–01.00 arası, sağanakta yoklar. Yaklaşınca laf atarlar; Nurtepelilerin lafı `storyFlags.kaan` artınca yumuşar. Sadece konuşurlar, kavga çıkmaz.

## Araçlar ve trafik
- **Modeller:** `public/models/vehicles/` Sketchfab (yapanlar ve lisanslar `KAYNAKLAR.txt`). **Golf CC BY-NC-SA: oyun satılırsa çıkarılmalı.** `world/realVehicles.js`: `loadRealVehicles`, `buildRealVehicle(ad,{color,lights})`; yön, gerçek boy (×1,15) ve parça görevleri (paint, glass, head, tail…) `MODELS` içinde. Şahin'de eksik arka tekerlek kopyalanır.
- Kullanım: sedan → Tofaş/Golf, panelvan → Doblo (`world/models.js` → `createRealCar`); motor → PCX/CG (adına göre) (`vehicles/vehicleModels.js`). Kamyonet oyundan kalktı.
- Kenney arabaları (`public/models/cars/`, `world/vehicleAssets.js`): polis bunlardan, diğerleri yedek. O da yüklenemezse kutu araba çizilir.
- Motorda sürücü yüksekliği `userData.seat`; eller gidonda: `grip` → `userData.grips`, `setRideVehicle` ve `solveRideArms` (iki kemikli IK, gövde `rideLean` kadar eğilir).
- Araç satışı ve boya (Jilet Modifiye, `dealerMenu` / `paintMenu`): `vehicleCatalog` (fiyatlar; eski kayıt adları `oldCatalogNames`). Tepe hızları `vehicleSpecs` (m/sn), aynı türde farklı gidenler `vehicleSpecsByName` (km/sa: Şahin 100, Doblo 85, PCX 90, CG 80, Golf 120; şehir ~360 m olduğu için düşük, Kartal'ın isteği).
- **Pedal, vites, ön kaldırma:** `vehicles/drivetrain.js` (`updatePedals`, `pedalSpeed`, `updateGears`, `updateBrakeLamps`, `updateWheelie`, `placeOnRoad`). Bilgisayarda pedallar ekranın sol altında (`#pedals`, Kartal'ın isteği), telefonda GAZ / FREN düğmelerinin kendisi dolar; doluluk `--p`. Stop lambası malzeme değiştirir, ışık eklemez. Boşluk + gaz motorun önünü kaldırır; düşme yok.
- **Araç sesi:** `vehicles/vehicleSound.js` (devir, gaz ve frene göre). Motor sesi gerçek kayıttır: `vehicles/engineRecordings.js`, parçalar `public/sounds/engines/` (22 kHz mono WAV, sabit devirde kesintisiz döner; adın sonundaki sayı ateşleme frekansı). Kayıtlar Kartal'ın seçimi: CG → Honda XR 125, PCX → Honda 125, Şahin → Renault 19. Golf ve Doblo'nun kendi kaydı yok, Renault 19'u farklı devirle çalar. XR kaydında rölanti yok, tek parça yavaşlatılır. Kayıt inemezse kodla yapılan ses çalar. Fren ve lastik sesi kodla yapılır.
- **Sürüş (`driveCar`):** direksiyon `c.steer` yavaş kırılır/toplanır, dönüş hızı = hız ÷ dingil mesafesi (`L`×0,58) × tan(direksiyon); dururken dönmez.
- **Çarpışma:** aracın gerçek ölçüsünde dönen kutu, `vehicles/vehicleBox.js` (`vehicleHalfSize`, `pushOutOfVehicleBox`); yürürken `core/loop.js`, sürerken `driveCar`. İç içe giren araçlar birbirinden uzaklaşabilir (`hitBox`), araçtan boş tarafa inilir (`exitSpot`).
- **Trafik kuralları ve hasar kapalı (Kartal'ın isteği):** `trafficRules=false` (`vehicles/police.js`: ceza, radar, kovalama yok), `vehicleDamage=false` (`vehicles/playerVehicle.js`: çarpınca seker). Geri açmak için `true`.
- **Bisiklet kaldırıldı (Kartal'ın isteği, Aralık 2026):** oyun yaya başlar. Eski kayıttaki bisiklet `saveMigrations` 3 → 4 adımında silinir.
- **Taksi kaldırıldı (Kartal'ın isteği, Aralık 2026):** meslek, galeri ve trafikteki taksiler yok; trafikte yerlerini sedan aldı. Eski kayıttaki taksinin 9.000 ₺'si geri verilir (`saveMigrations` 4 → 5).
- **Yol verme (`aiTraffic.js` → `trafficRelation`):** aynı yöndeki araç beklenir, karşıdan gelen engel sayılmaz, yandan gelende numarası (`no`) büyük olan yol verir; 3 sn bekleyen 2,5 sn kimseye yol vermeden geçer. `a.waitFor` kimi beklediğini gösterir. Kavşakta kavis çizilir (görünen konum `a.vx/a.vz`), çıkmaz sokakta geri dönülür.

## Performans
- **Sahnedeki ışık SAYISI hiç değişmemeli** (far, düğün/halı saha lambası, yangın ışığı hep sahnede, kullanılmazken gücü 0); değişirse her şey yeniden derlenir ve oyun saniyelerce donar.
- `core/shaderWarmup.js` → `warmUpShaders`: yükleme ekranında her araç ve insan türünden birer tane kurup ekran kartı programlarını önceden derletir. Modellerdeki `transmission` cam kaldırılır (`removeTransmission`), yoksa sahne her karede iki kez çizilir.
- `world/chunkedInstances.js` → `ChunkedInstances` (ağaç, lamba, bank, çatı eşyası) ve `addSplitByArea` (binalar) şehri 160 m'lik karelere böler; ekranda olmayan kare çizilmez.
- `core/distanceCulling.js` sisin kapattığı nesneleri katman (layer 31) ile çizimden çıkarır; `visible` ayarına dokunmaz.
- `tickVehicleShadows` sadece 35 m içindeki araçlara gölge verir. Aynı malzemeli araç parçaları birleştirilir (`plainAttribute`).
- Hareket `dt` ile kare hızından bağımsız (en fazla 0,05 sn). Asıl yük ekran kartında piksel ve gölge; Ayarlar'daki kalite seçeneği bunları değiştirir.
- Model küçültme gltf-transform ve `lod.mjs` ile proje dışında yapıldı. Golf ve remy sadeleşince bozuluyor, orijinal kaldılar.

## Işık ve görüntü
- Three.js npm'den (r187): `import * as THREE from 'three'`. Oyun renkleri kendisi dönüştürdüğü için `main.js`'te `THREE.ColorManagement.enabled = false`.
- Işık değerleri eski (r128) birimlerle yazılı; `core/renderer.js` → `renderWithLegacyLights` çizimden hemen önce çevirir. Yeni ışığı eski birimle düşün; nokta ışığına `decay` vermeyi unutma (eskiden varsayılan 1'di). Gölge türü `PCFShadowMap`.
- `core/skyEnvironment.js` gökyüzünü çevre haritasına çevirir (`scene.environment`, en sık 3 sn'de bir); `systems/time.js` → `applyTime` içinde `environmentIntensity`. Bina camları `roughnessMap` ile parlak (`facadeRoughnessCanvas`).
- Asfalt/kaldırım dokuları `public/textures/` (Poly Haven CC0, 512 px), `world/surfaceTextures.js`; yüklenemezse eski kod dokuları kalır. Asfalt 3 m, kaldırım 1,8 m kaplar.

## Oynanış
- **İhtiyaçlar:** Tokluk (`needs.hun`) ve Su (`needs.su`); enerji kalktı. `edibleItems` değerleri [tokluk, su]. Tokluk ~30 dk'da, su ~25 dk'da biter; su 8'in altındaysa koşulamaz. Uyumak sadece zamanı ilerletir.
- **E tuşu (`findNearbyNpc`, `core/input.js`):** önce yan görevdeki kayıp kedi (`findLostCat`), sonra görevdeki kişi, sonra kapı ile kişiden hangisi yakınsa. Konuşmada 9 ve 0 tuşları 9. ve 10. seçenek; menüler 10 seçeneği geçmesin.
- İlk oyun haftası fatura gelmez (`systems/bank.js`). Yağmur ve gök gürültüsü sesleri yarıya indirildi.
- **Emeği geçenler:** liste `data/credits.json`, ekran `src/ui/credits.js`.

## Telefon ve tablet
- Dokunmatik kod `src/ui/touchControls.js`, yerleşim `src/mobile.css` (hepsi `body.touch` altında, bilgisayarı etkilemez). `isTouch` sadece ana girdisi parmak olan cihazda açıktır; dokunmatik ekranlı dizüstü fareyle oynar.
- Ekranın sol %42'si yürüme kolu (parmağın bastığı yere gelir), sağı kamera. Parmaklar `pointerId` ile ayrılır; `pointercancel` kolu bırakır.
- Sağ alttaki düğmeler: E, ARAÇ / İN, KOŞ (araçta KORNA), ZIPLA (araçta RADYO). Araçta E yerine GAZ ve FREN, motorda bir de KALDIR çıkar (`onHold`, `pedals`); E işi yazıya dokununca yapılır. Küçük harita sağ üstte, dokununca büyük harita açılır ve kaydırılır. Konuşma, telefon, menü açıkken düğmeler gizlenir (`body.uiopen`).
- Tuş adı geçen yazılar `keyText` ile çevrilir (`src/core/touchText.js`). Yeni yazıya "F ile", "tıkla" yazılırsa orada karşılığı olsun.
- Yeni düğme `onPress` ile bağlanır: parmak kalkınca oluşan sahte tıklama açılan konuşmanın satırını atlatmasın.
- Oyun başlarken tam ekran ve yan çevirme istenir (`enterMobileFullscreen`); iPhone desteklemez. Telefon sesi parmak kalkınca açar, `initAudio` her dokunuşta yeniden dener.
- Yerleşim değişince 740×360, 667×331, 375×660 ve 360×560 ölçülerinde çakışma var mı bakılır.

## Test
- Kartal oyunu normal Chrome'da `localhost:5173` adresinde dener. Claude uygulamasının içindeki tarayıcı paneli fare kilidine (pointer lock) izin vermez; bu oyunun hatası değil.
- Trafik: oyunu duraklatıp `updateAiCars(.05)` döngüde çalıştır, 40 sn'den uzun duran olmamalı.
- Hikâye: her bölümü iki yoldan (hep ilk / hep son seçenek) baştan sona oynat.
