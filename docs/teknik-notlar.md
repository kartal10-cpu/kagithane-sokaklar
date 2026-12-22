# Teknik notlar

Oyunun parçalarının nasıl çalıştığını ve nelere dikkat edileceğini anlatır. Claude bir parçaya dokunmadan önce buradaki ilgili başlığı okur. Bir parça değişince notu da güncellenir; eskiyen cümle silinir.

İçindekiler: [Kod düzeni](#kod-düzeni) · [Hikâye](#hikâye) · [Kayıt](#kayıt) · [Şehir ve harita](#şehir-ve-harita) · [Binalar, ağaçlar, eşyalar](#binalar-ağaçlar-eşyalar) · [İnsanlar](#insanlar) · [Araçlar ve trafik](#araçlar-ve-trafik) · [Performans](#performans) · [Işık ve görüntü](#işık-ve-görüntü) · [Oynanış](#oynanış) · [Test](#test)

## Kod düzeni
- Kod `src/` altında: core, world, world/events, player, vehicles, npc, story, systems, ui, minigames. CSS: `src/style.css`. Giriş: `src/main.js` (Three.js ve WebGL var mı bakar, sorun yoksa `src/boot.js`'i yükler).
- **Yüklenme sırası:** `src/game.js` bütün parçaları belli bir sırayla yükler (`export * from ...`). Bir dosya kendinden ÖNCE yüklenenlerden doğrudan, SONRA yüklenenlerden `game.js` üzerinden import eder; yoksa "Cannot access 'X' before initialization" hatası çıkar. Yeni dosyayı `game.js`'te doğru yere yaz.
- Başka dosyadan değiştirilen değişkenler için "setter" fonksiyonları var (ör. `setMoney`, `setClockMinutes`, `setRenderPhone`); import edilen değişkene doğrudan atama yapılamaz. Kodun "AŞAMA A–F" katmanlarındaki "üzerine yazma" düzeni (ör. `renderPhone`, `jobPrompt`) bu setter'larla çalışır.
- Kısa isimler İngilizce, anlaşılır isimlerle değiştirildi (ekrandaki Türkçe yazılar aynen kaldı). İsim değiştirme elle "bul-değiştir" ile yapılmaz; kapsamı (scope) bilen bir araçla yapılır.
- **Yazım düzeni:** her satırda tek iş, 2 boşluk girinti, satır en çok 120 karakter (uzun HTML yazıları hariç). Aralık 2026 temizliğinde sıkışık 73 dosya böyle açıldı ve kullanılmayan kod silindi. Yeni kodu da böyle yaz; tek satıra sıkıştırma.
- `window.__g` test/hata ayıklama kapısıdır; anahtar adları (ör. `P`, `S`) bilerek eski haliyle bırakıldı.
- Hatalar: yakalanan hata `reportError('nerede', e)` ile konsola yazılır; açılışı durduran hata `showFatalError` ile ekranda gösterilir (`src/core/errors.js`).

## Hikâye
- Metinler `data/story/*.json` (biçim: `data/story/README.md`; özet, işaretler ve final puanı: `data/story/TASLAK.md`). `src/story/scriptRunner.js` bunları `say()` çağrılarına çevirir. Kod gerektiren olaylar JSON'da `{"action": "isim"}` ile çağrılır; `story.js` içindeki `storyActions` nesnesindedir. İmza toplama (`petitionTalk`) ve final (`finale`, `endGame`) kodda.
- 15 bölümün hepsi yazıldı. Yeni bölüm gerekirse hep finalden (`final.json`) hemen önce eklenir ki eski kayıtlar doğru yerden devam etsin. Bölüm numarası sıradan üretilir; telefon mesajı ve sinematik için kalıcı ad `chapterKey(i)`.
- Anlatıcı satırı için `"who": ""` (isim boş görünür). Bölüm bitince `chapterDoneCard`, sonra sıradaki bölüm. Bildirimler bölüm kartı/sinematik açıkken bekler (`ui/phone.js`).
- Hikâyenin geçici yere koyduğu kişiler (`placeNpc`, ör. Köşe Kafe önündeki Tuna; `side`/`out` kapıya göre) kayıtta `npcPos` olarak saklanır, yükleyince yerine döner. `npcDefs` içinde `hidden:true` olanlar (Elif, Rıza) sadece `placeNpc` ile görünür.
- `advance` asla `wait` içinde bekletilmez (çift ilerleme hatası).
- Bölüm 8–14'ün ek sistemleri: `story/nightSite.js` (Yahya Kemal'deki boş arsada gizli şantiye: çit, 2 bekçi, görüş konisi, 3 fotoğraf; sadece ilgili adımlarda sahnede, çarpma kutuları `off` ile kapanır), `story/stepExtras.js` (süreli görev `limit`, E tuşu bağlantısı), `spawnChaseCar` / `finishChase` (araç takibi), `storyMatchEnd` (hikâye maçı, `isPitchOpen`).
- Müşteri arabaları Sarıyer'de çıkar (`sariyerLots`). Görev arabası koymadan önce `clearParkingSpot` (`npc/population.js`) çağrılır. Araba teslim edilince oyuncu iner (`lockCustomerCar`); araba kayıtta tutulmaz, yüklemede yeniden konur.

## Kayıt
- `src/systems/save.js` → `SAVE_VERSION` (şu an 3). Kaydın biçimi değişirse sayıyı artır ve `saveMigrations` listesine eski kaydı çeviren adımı ekle. Sürümsüz kayıt 0 sayılır; oyundan yeni sürümlü kayıt uyarıyla yüklenir. Geçmiş: 2 = küçülen şehir (oyuncu evinin önünde, araçları yakınında başlar), 3 = enerji yerine su, kamyonet yerine sedan.
- Bölümün ilk adımında kalmış kayıt yüklenince bölüm kartı yeniden açılır (`loadGame`).
- Kayıt dosyası (`src/systems/saveFile.js`): `downloadSave` JSON dosyası indirir; `readSaveText` dosyayı doğrular ve yazılardaki `<` `>` işaretlerini temizler (dosya başkasından gelebilir). Yükleme sadece ana menüde; eski kayıt `ks_save_yedek` olarak saklanır.

## Şehir ve harita
- Kartal "yerler çok uzak" dediği için şehir küçültüldü: 500 m × 500 m (-250…250). `world/layout.js`: `CITY_SCALE` (0,5) ve `cityScale(v)` sadece UZUNLUKLARI küçültür; semt genişlikleri `DISTRICT_WIDTHS_X/Z` (80, 115, 100, 95, 110 m); `CITY_HALF` = 250; `BLOCK_SCALE` (0,65) ara sokak sıklığı. Sokak genişliği ve bina boyları değişmedi.
- **Elle yazılmış bütün KONUMLAR ilk şehrin (1,6 km) ölçüsündedir** ve `cityX(x)` / `cityZ(z)` ile çevrilir (parça parça, aynı semtte kalır). Yeni konumu da böyle yaz. Örnekler: hikâye dükkânlarının `pref` yerleri (`cityBuild.js`), benzinlikler, park, pazar/düğün yeri, sinematikler, menü kamerası, durak aralığı, `minimap.js`/`gps.js`, `isInsideCity`.
- Kenarlar için `cityBounds` kullan (merkeze göre simetrik değil, `±CITY_HALF` kullanma). Asfalt zemin dış caddenin kenarında biter.
- Merkez 100 m'den dar olmasın (belediye ve cami sığmaz). Meydan (`buildPlaza`, ~85 m ada): kuzeyde belediye (48×16 m), ortada havuz ve 11 m çapında bank halkası, doğuda cami (22×22 m), güneyde iki çimen; bayram eşyaları buna göre yerleşik (`events/bayram.js`).
- Parkta gölet merkezin 10 m kuzeyinde, halı saha 32 m güneyinde; oturaklar göletin kuzeyinde (4) ve gölet ile saha arasında (4 gölete, 4 sahaya bakar).
- Dere: `RIVER_WATER_HALF` (4 m), taş kenarla `RIVER_HALF` (6,5 m). Benzinlik dükkân/ev üstüne konmaz. Depolar adanın derinliğinin %80'ini doldurur.
- `pref` ile sabitlenen dükkânlar: Şifa Eczanesi (Şirintepe), Dere Eczanesi (İdare), Dem Kafe (Telsizler), çiçekçi/Gülsüm Teyze ve Mahalle Market (Sarıyer). Ölçü değişirse hikâyedeki her yerin semtini yeniden ölç.
- **Semt isimleri:** 25 karenin adı `data/map/neighborhoods.json` (5×5, üstten alta, soldan sağa; Kartal seçti). Ekrandaki ad `neighborhoodAt(x,z)`; `districtAt` / `districtInfo` sadece karenin türü (çarşı, sanayi…) içindir. Hikâyedeki yerler: ev Çağlayan, Çınaraltı Ortabayır, Kemal Usta Gürsel, galeri/yedek parça Hürriyet, depo Sanayi, Köşe Kafe Çeliktepe, meydan Merkez Meydanı, belediye Kağıthane Belediyesi. Bir yerin adı değişirse hikâyede geçtiği yerleri de güncelle.
- Küçük harita sabit, kuzey yukarıda (Kartal'ın isteği): sadece oyuncunun oku döner (`Math.PI - h`); simgeler, yazılar ve GPS çizgisi dönmez.
- Duraklar dereye ve kavşak ağzına konmaz (`badStopSpot`), önlerindeki ağaçlar açılışta kaldırılır (`clearTreesAtBusStops`).

## Binalar, ağaçlar, eşyalar
- **Şehrin zarı:** Şehir `seededRandom` ile kurulur; çağrı sırası değişirse bütün düzen kayar. Yeni rastgele seçimler bunu KULLANMAZ: bina konumundan `buildingRng` ya da kendi `makeRng`. Kaldırılan eski kodun zar çağrıları bu yüzden duruyor (`throwaway`, `buildTrees`). Değişiklikten sonra bina/dükkân konumlarının aynı kaldığını ölç.
- **Apartmanlar kodla çizilir:** `world/apartmentFacades.js` 4 cephe çeşidi (panjurlu, salon, tuğla, mozaik; her biri renk, gece ve pürüzlülük resmi). `world/apartmentDetails.js` kat silmesi, zemin taş kaplaması, balkon türleri (açık / camlı / beton), klima, giriş kapısı, çamaşır ipi ve bayrak (`balconySpots`); `frontBox` cepheye göre kutu kurar.
- **Müstakil evler:** `public/models/houses/` (Kenney City Kit Suburban, 8 model), `world/houseAssets.js`. Çatı kiremit, duvar krem boyanır (`world/paletteColors.js`), 120 m'lik bölgelerde renk başına tek parçaya birleştirilir.
- **Ağaç ve sokak eşyası:** `world/streetProps.js`. 4 ağaç türü (`trees` girdilerinin 4. değeri yer: street/park/yard), lamba, bank, çöp kutusu, kaldırım babası, tabela, yangın musluğu, elektrik kutusu (`streetEdges`). Ağaç gizleme `hideTreesInArea`. Sokak eşyalarında çarpma yok (kaldırıma park eden arabalar sıkışmasın).
- Dükkân önü kasa/masa/tabela: `world/shopFronts.js`.
- **Çizgi film binalar (istek üzerine, sırası gelmedi):** Kartal binalarda da bu tarzı istedi; deneme yapıldı, yerleri değişmeyecek. Sonra ağaç/yol/ışık.

## İnsanlar
- **Tarz:** "Hırt Simulator" gibi çizgi film, iri burun yok; kadınlarda sakal/bıyık olmaz. Modeller kodla üretilir: `tools/characters/` → `cast.mjs` (hikâye kişileri), `crowd.mjs` (yayalar), `build.mjs` (şekil → üçgen, köşe renkleri, gölge, kemik ağırlıkları), `shrink.mjs` (üçgen azaltma; paketleri proje dışında kurulu).
- **Hikâye kişileri (15):** `public/models/toon/`, `world/toonPeople.js`, `look.toon` adıyla. 7–10 bin üçgen, 190–280 KB, kişi başına tek çizim. Barış parçalı (`split`): kıyafet, saç, şapka, sakal `dressToon` ile `places.look` değerlerine göre görünür ve boyanır. Bacaklar kısa olduğu için oturunca `seatLift` kadar kaldırılır.
- **Yayalar (19):** `public/models/toon/y_*.glb`, `world/toonCrowd.js`: `CROWD` (cinsiyet, tür, renk listeleri), `pickCrowd(look)` kişiyi seçer, `paintCrowd` köşe renklerini boyar (`tint:true` modellerde kıyafet/saç/başörtüsü beyazdır, köşede `_region` numarası; istek başına en çok 8 renk takımı). İpuçları: `gender, kid, worker, young, old, player, apron, scarf`; belli biri için `toon:'y_...'`.
- **Yedek:** Çizgi film modeli yüklenemezse Mixamo (`public/models/people/`, `look.template`) indirilir; o da olmazsa kutu insan çizilir. Mixamo dosyalarını oyunda kullanmak serbest, tek başına dağıtmak yasak (`License.txt`). Hareketler `animations.glb` içinde (walk, idle, run, sit, talk, wave, sittalk).
- **İskelet (`world/peopleAssets.js`):** `loadPeopleModels`, `createPersonModel(look)`, `setRigMode(g,'sit'|'talk'|...)`, yürüyüş `animateWalk` → `driveRigWalk` (adım evresi t'den; a≥.8 koşu), `tickPeopleRigs` (30 m içi gölge, 95 m dışı gizli). `createPerson({...,model:true})` modeli dener. Oyuncunun duruşu `applySeatPose` / `resetRigPose`.
- **Ölçüler:** `MODEL_SCALE` 1,17 (±%3), boy ~2,05 m. Oturan modelin kalçası ~0,70 m: bankta y=.07, yerde -.5, kafede -.25.
- **Eşya takma:** kutu insana göre ölçülmüş eşya `propHolder(g)` içine, kask `attachToBone(..., 'mixamorigHead')`, poşet `attachToRightHand`, sırt çantası `attachToBack`. Modelde `userData.legL/armR...` boş yer tutucudur; modellerin kemik birimleri farklı.
- **Sokak hayatı:** `npc/streetLife.js` → `streetLifeTick` (yarım saniyede bir): oturan esnaf, simitçi, balkondaki komşu. `pedestrians` listesinde `custom:true, stay:true, streetLife:'...'`; konuşulabilir, yürümez; saat/yağmur/uzaklığa göre kaldırılır. Yüksektekiler araba çarpmasından muaf. Simitçi kaldırımın bina tarafında durur, `onSidewalk` tutmazsa çıkmaz. Bank yönü `atan2(merkez - bank)`.

## Araçlar ve trafik
- **Modeller:** `public/models/vehicles/` Sketchfab (yapanlar ve lisanslar `KAYNAKLAR.txt`). **Golf CC BY-NC-SA: oyun satılırsa çıkarılmalı.** `world/realVehicles.js`: `loadRealVehicles`, `buildRealVehicle(ad,{color,lights})`; yön, gerçek boy (×1,15) ve parça görevleri (paint, glass, head, tail…) `MODELS` içinde. Şahin'de eksik arka tekerlek kopyalanır.
- Kullanım: sedan → Tofaş/Golf, taksi → sarı Doblo + TAKSİ levhası, panelvan → Doblo (`world/models.js` → `createRealCar`); motor → PCX/CG (adına göre), bisiklet, minibüs (turkuaz), İETT otobüsü (beyaz, hat renginde şerit) (`vehicles/vehicleModels.js`). Otobüsler modellerden önce kurulduğu için açılışta `upgradeBusModels` ile değiştirilir. Kamyonet oyundan kalktı.
- Kenney arabaları (`public/models/cars/`, `world/vehicleAssets.js`): polis bunlardan, diğerleri yedek. O da yüklenemezse kutu araba çizilir.
- Motorda sürücü yüksekliği `userData.seat`; eller gidonda: `grip` → `userData.grips`, `setRideVehicle` ve `solveRideArms` (iki kemikli IK, gövde `rideLean` kadar eğilir).
- Galeri: `vehicleCatalog` (fiyatlar; eski kayıt adları `oldCatalogNames`). Tepe hızları `vehicleSpecs` (m/sn), aynı türde farklı gidenler `vehicleSpecsByName` (CG 100, Golf 180 km/s).
- **Sürüş (`driveCar`):** direksiyon `c.steer` yavaş kırılır/toplanır, dönüş hızı = hız ÷ dingil mesafesi (`L`×0,58) × tan(direksiyon); dururken dönmez.
- **Çarpışma:** aracın gerçek ölçüsünde dönen kutu, `vehicles/vehicleBox.js` (`vehicleHalfSize`, `pushOutOfVehicleBox`); yürürken `core/loop.js`, sürerken `driveCar`. İç içe giren araçlar birbirinden uzaklaşabilir (`hitBox`), araçtan boş tarafa inilir (`exitSpot`).
- **Trafik kuralları ve hasar kapalı (Kartal'ın isteği):** `trafficRules=false` (`vehicles/police.js`: ceza, radar, kovalama yok), `vehicleDamage=false` (`vehicles/playerVehicle.js`: çarpınca seker). Geri açmak için `true`.
- **Bisiklet:** yeni oyunda verilir (`giveStarterBike`), tür `bisiklet`. Motor sesi, yakıt çubuğu, radyo, polis ve kaza yok (`onBike`, `bikeRide`, `onBicycle`).
- **Yol verme (`aiTraffic.js` → `trafficRelation`):** aynı yöndeki araç beklenir, karşıdan gelen engel sayılmaz, yandan gelende numarası (`no`) büyük olan yol verir (otobüse herkes); 3 sn bekleyen 2,5 sn kimseye yol vermeden geçer. `a.waitFor` kimi beklediğini gösterir. Kavşakta kavis çizilir (görünen konum `a.vx/a.vz`), çıkmaz sokakta geri dönülür.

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
- İlk oyun haftası fatura gelmez (`systems/bank.js`). Yağmur, dere ve gök gürültüsü sesleri yarıya indirildi.
- **Emeği geçenler:** liste `data/credits.json`, ekran `src/ui/credits.js`.

## Test
- Kartal oyunu normal Chrome'da `localhost:5173` adresinde dener. Claude uygulamasının içindeki tarayıcı paneli fare kilidine (pointer lock) izin vermez; bu oyunun hatası değil.
- Trafik: oyunu duraklatıp `updateAiCars(.05)` döngüde çalıştır, 40 sn'den uzun duran olmamalı.
- Hikâye: her bölümü iki yoldan (hep ilk / hep son seçenek) baştan sona oynat.
