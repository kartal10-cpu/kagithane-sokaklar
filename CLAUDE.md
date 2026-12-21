# Kağıthane Sokaklar — Proje Notları

Bu dosya, Claude'un her oturumda projeyi ve çalışma kurallarını hatırlaması içindir.

## Kullanıcı kim?
- Kartal. Yazılım bilmiyor, yeni öğreniyor.
- İki hedefi var: oyunu gerçekten yayınlanabilir hale getirmek ve bu süreçte yazılım öğrenmek.
- Her şeyi **sade Türkçe** ile, yazılım bilmeyen birine anlatır gibi anlat. Teknik bir terim kullanırsan ne demek olduğunu bir cümleyle açıkla.
- Öğretme tarzı: **işi uzatma, ders moduna geçme.** Geliştirmeyi yaparken yol üstünde küçük, kısa bilgiler ver; uzun vadede yavaş yavaş seviye atlasın. Gereken işi kendin yap, her adımda soru sorup işi yavaşlatma.

## Projenin durumu (başlangıç: Aralık 2026)
- Repo: github.com/kartal10-cpu/kagithane-sokaklar. GitHub Pages'te yayında.
- Bütün oyun tek bir `index.html` dosyasında: yaklaşık 2.084 satır. Kod sıkıştırılmış, değişken adları kısa (`R`, `rr`, `pk`, `P`), bazı satırlar 1.000 karakteri geçiyor.
- Three.js r128 kullanılıyor (eski), CDN'den yükleniyor.
- Boş catch blokları var (yaklaşık 11-12 tane). WebGL olmayan cihazda oyun "Şehir kuruluyor…" ekranında takılıyor ve hata göstermiyor.
- Hikaye (`defineStory`) kodun içine gömülü.
- Binalar, arabalar ve insanlar kodla çizilmiş basit kutulardan oluşuyor.
- Kayıt `localStorage`'da tutuluyor, sürüm numarası yok.
- 6 bölüm ve "Kağıthane Sokaklar 2"ye kayıt aktarma sistemi var, ama hiçbir bölüm cilalı değil.

## Alınmış kararlar
- Oyun web'de kalacak, Three.js ile devam edecek. Motor değişmeyecek.
- Önce **sadece Bölüm 1** bitirilip cilalanacak. 2. oyun ve devam kodu sistemi rafta: **onlara dokunma**.
- Şimdilik backend ya da veritabanı yok. İleride bulut kaydı gerekirse Supabase kullanılacak, ama şimdi değil.
- Her hafta oynanabilir yeni bir sürüm yayınlanacak.

## Yol haritası (bu sırayla; bir adım bitmeden diğerine geçme)
1. [x] Projeyi bilgisayara indir, Git'i kur (Git, Node.js, GitHub CLI, VS Code kuruldu)
2. [x] Bu CLAUDE.md dosyasını oluştur
3. [x] Oyunun davranışını değiştirmeden kodu Vite + ES modülleri yapısına taşı. Klasörler: `core` (renderer, oyun döngüsü, girdi), `world`, `player`, `vehicles`, `npc`, `story`, `systems` (para, kayıt, zaman, yakıt), `ui`. Sonra kısa değişken adlarını anlaşılır isimlerle değiştir ve her dosyanın başına ne işe yaradığını anlatan kısa bir açıklama ekle
4. [x] GitHub Actions ile her `main`'e push'ta build alıp GitHub Pages'e yayınlayan otomatik yayını kur
5. [x] Boş catch bloklarını düzelt. WebGL yoksa oyuncuya anlaşılır bir mesaj göster
6. [x] Three.js'i güncel sürüme yükselt, npm'den kullan, kırılan yerleri düzelt
7. [x] Hikayeyi ve diyalogları `data/story/` altında JSON dosyalarına taşı. Kod sadece bu dosyaları okuyan bir motor olsun
8. [x] Kayıt sistemine sürüm numarası ekle
9. [ ] (Arabalar ✔, müstakil evler ✔ (deneme); apartmanlar kodla kalacak) Kenney.nl'den gelen low-poly `.glb` modellerini GLTFLoader ile yükleyip kutu binaların ve arabaların yerine koy. Dosya boyutlarını küçük tut
10. [x] Performans: hareket etmeyen geometrileri birleştir, instancing kullan, uzak objeleri gizle ya da basitleştir, gölgeleri sınırla. Hareketin kare hızından bağımsız olduğunu kontrol et
11. [ ] Bölüm 1'i cilala ve itch.io'ya yükleme için yol göster (cila ✔, itch.io bekliyor)
12. [ ] Görsel yenileme (Kartal'ın listesi, aşama aşama): 1) ışık ve dokular ✔ 2) apartmanlar: balkon, pencere, kapı, cephe, her bina farklı ✔ 3) ağaç ve sokak eşyası modelleri ✔ 4) sokak hayatı ✔ 5) karakter modelleri ve animasyon. Her aşamada hızı ölç; "gerçekçiye yakın ama akıcı"

## Çalışma kuralları (çok önemli)
- Büyük bir işe başlamadan önce planı sade dille anlat ve **onay bekle**.
- Küçük adımlarla ilerle. Her çalışan adımdan sonra oyunun nasıl test edileceğini söyle.
- Kartal **"çalışıyor"** derse commit at. Commit mesajları **Türkçe** olsun.
- **"Bunu kaydet"** derse commit at. **"Son kayda geri dön"** derse son commit'e dön.
- Her değişiklikten sonra ne yaptığını ve neden yaptığını basitçe anlat.
- Her hafta en az bir küçük özelliği **Kartal'ın kendisinin yazmasını** sağla. O özellikte kodu sen yazma: ipucu ver, o yazsın, sonra kontrol et.
- Hata çıktığında hemen düzeltme. Önce hata mesajının ne anlama geldiğini anlat, Kartal'a tahmin ettir, sonra birlikte düzeltin.
- Kodu tek dosyaya yığma. Yeni kütüphane eklemeden önce sor. Boş catch bloğu yazma.
- İstenmeyen yeni özellik ekleme. İyi bir fikir gelirse sadece öner ve aşağıdaki "Fikir parkı"na yaz.
- Asla şifre, API anahtarı ya da gizli bilgi koda veya repoya koyma.
- Her adımın sonunda nerede olduğumuzu ve sıradaki adımın ne olduğunu kısaca hatırlat.

## Teknik notlar
- Bilgisayar Windows 11. Komutlar PowerShell'de çalışıyor.
- Proje Vite ile çalışıyor: `npm run dev` → http://localhost:5173. Yayın paketi: `npm run build` (çıktı `dist/`).
- **Yayın otomatik.** `main` dalına her gönderişte (push) GitHub Actions (`.github/workflows/deploy.yml`) oyunu paketleyip GitHub Pages'e koyar (1-2 dk). Pages kaynağı "GitHub Actions". Bu yüzden yarım iş `main`'e gitmez: her adım ayrı bir dalda yapılır, test edilince Pull Request ile `main`'e katılır.
- Kod `src/` altında klasörlere bölündü (core, world, world/events, player, vehicles, npc, story, systems, ui, minigames). Giriş: `src/main.js` (önce Three.js ve WebGL var mı bakar, sorun yoksa `src/boot.js`'i yükler). CSS: `src/style.css`.
- **Hikâye:** Metinler `data/story/*.json` dosyalarında (biçim: `data/story/README.md`). `src/story/scriptRunner.js` bunları `say()` çağrılarına çevirir; kod gerektiren olaylar JSON'da `{"action": "isim"}` ile çağrılır. Altı bölümün hepsi JSON'da; olaylar ve hareketli hedefler `story.js` içindeki `storyActions` nesnesinde. İmza toplama (`petitionTalk`) ve final (`finale`, `endGame`) hâlâ kodda. Taşıma yöntemi: eski kodu sahte bir ortamda çalıştırıp metni ve etkileri otomatik çıkar, sonra bölümü iki yoldan (hep ilk / hep son seçenek) oynatıp eski ve yeni konuşma kaydının aynı olduğunu doğrula.
- **3B modeller:** `public/models/cars/` (Kenney Car Kit, CC0). `src/world/vehicleAssets.js` açılışta yükler (`loadCarModels`, boot.js şehirden önce bekler), `buildCarModel` oyun ölçüsüne getirir ve boyar (paletteki boya hücresini yeniden renklendirir). Yüklenemezse eski kutu arabalar çizilir. Motor, otobüs, dolmuş hâlâ kutu. Müstakil evler: `public/models/houses/` (Kenney City Kit Suburban, 8 model), `src/world/houseAssets.js`; çatı kiremit, duvar krem boyanır, evler 120 m'lik bölgelerde renk başına tek parçaya birleştirilir. `cityBuild.js` evin kutusunu çizmez ama rastgele sayı sırası bozulmasın diye kodu aynen çalıştırır (`throwaway`). Ortak boyama: `src/world/paletteColors.js`.
- **Performans (10. adım):** Ağaçlar, lambalar, banklar ve çatı eşyaları `src/world/chunkedInstances.js` → `ChunkedInstances` ile 160 m'lik karelere bölünür; birleştirilmiş bina parçaları `addSplitByArea` ile aynı şekilde bölünür. Böylece ekranda olmayan kareler çizilmez. `src/core/distanceCulling.js` sisin kapattığı nesneleri (küçükler daha erken) Three.js katmanı (layer 31) ile çizimden çıkarır; `visible` ayarına dokunmaz. Hareket `dt` ile kare hızından bağımsız (dt en fazla 0,05 sn). Asıl yük ekran kartında piksel ve gölge: Ayarlar'daki kalite seçeneği bunları zaten değiştiriyor.
- **Bölüm 1 cilası (11. adım):** Bildirimler bölüm kartı/sinematik açıkken bekler (`ui/phone.js`). Anlatıcı satırı için JSON'da `"who": ""` (isim boş görünür). Bölüm bitince `chapterDoneCard` ("Bölüm N tamamlandı") sonra sıradaki bölüm (`story/story.js`). İlk oyun haftası fatura gelmez (`systems/bank.js`). Yeni oyunda bisiklet verilir (`boot.js` → `giveStarterBike`); araç türü `bisiklet` (`vehicleSpecs`, `createBikeMesh`; `bike:true` motor sesini ve yakıt çubuğunu kapatır). Bisiklette trafik cezası ve polis yok (`onBike`, `vehicles/police.js`), kaza da yok: araç, otobüs ve yaya çarpışması, hasar ve duvardan sekme kapalı (`bikeRide`, `driveCar`).
- **Semt isimleri:** Haritadaki 25 karenin her birinin adı `data/map/neighborhoods.json` dosyasında (5×5, üstten alta, soldan sağa; Kartal seçti). Ekranda görünen ad için `neighborhoodAt(x,z)` (`world/layout.js`); `districtAt` / `districtInfo` sadece karenin türü (çarşı, sanayi…) için, adları artık ekranda kullanılmıyor. Hikâyedeki yer adları bulundukları karenin adına göre yazıldı (ev: Çağlayan, Çınaraltı: Ortabayır, Kemal Usta: Gürsel, galeri/yedek parça: Hürriyet, depo: Sanayi, Köşe Kafe: Çeliktepe, meydan: Merkez Meydanı, belediye: Kağıthane Belediyesi). Müşteri arabaları Sarıyer'de çıkar (`sariyerLots`). Bir yerin adını değiştirirsen hikâyedeki geçtiği yerleri de güncelle.
- **Işık ve dokular (12. adım, 1. aşama):** `core/skyEnvironment.js` oyunun gökyüzünü PMREMGenerator ile çevre haritasına çevirir (`scene.environment`, en sık 3 sn'de bir yenilenir); `systems/time.js` → `applyTime` içinde `environmentIntensity` ve kısılmış yarım küre ışığı. Bina camları `roughnessMap` ile parlak (`facadeRoughnessCanvas`, rastgele sayı kullanmaz). Asfalt/kaldırım fotoğraf dokuları `public/textures/` (Poly Haven CC0, 512 px), `world/surfaceTextures.js` yükler; yüklenemezse eski kod dokuları kalır. Asfalt dokusu 3 m, kaldırım 1,8 m kaplar.
- **Apartmanlar (12. adım, 2. aşama):** `world/apartmentFacades.js` 4 yeni cephe çeşidi (panjurlu, salon, tuğla, mozaik; her biri renk, gece ve pürüzlülük resmi) ve kendi zarı `makeRng`. `world/apartmentDetails.js` kat silmesi, zemin taş kaplaması, balkon türleri (açık / camlı / beton), klima, giriş kapısı; `frontBox` cepheye göre kutu kurar. Yeni seçimler şehrin ortak zarını (`seededRandom`) KULLANMAZ, bina konumundan `buildingRng` ile yapılır; yoksa şehrin düzeni kayar. Değişiklikten sonra bina/dükkân konumlarının aynı kaldığını ölç.
- **Ağaçlar ve sokak eşyaları (12. adım, 3. aşama):** `world/streetProps.js`. 4 ağaç türü (çınar, ıhlamur, servi, genç kaldırım ağacı; `trees` girdilerinin 4. değeri yer: street/park/yard), kavisli lamba, sırtlıklı bank (merkeze bakar), çöp kutusu, kaldırım babası, DUR/park yasak tabelası, yangın musluğu, elektrik kutusu (`streetEdges` blok kenarlarından, kendi zarıyla). `buildTrees` eski kodun zar çağrılarını aynı sırayla yapar. Ağaç gizleme: `hideTreesInArea`. Sokak eşyalarında çarpma yok (kaldırıma park eden arabalar sıkışmasın diye).
- **Sokak hayatı (12. adım, 4. aşama):** Balkonlarda çamaşır ipi ve bayrak (`apartmentDetails.js`, `balconySpots`). Dükkân önü kasa/masa/tabela: `world/shopFronts.js` (`shopFronts` cityBuild'de toplanır). `npc/streetLife.js` → `streetLifeTick` (tick.js, yarım saniyede bir): oturan esnaf, simitçi, balkondaki komşu. Hepsi `pedestrians` listesinde `custom:true, stay:true, streetLife:'...'` ile durur (konuşulabilir, yürümez); saat/yağmur/uzaklığa göre kaldırılır. Yüksekteki kişiler araba çarpmasından muaf (`playerVehicle.js`).
- **Karakter modelleri (12. adım, 5. aşama, devam ediyor):** `public/models/people/` Mixamo (Adobe) karakterleri (8 kişi: brian, joe, josh, remy, kate, megan, martha, elizabeth) ve `animations.glb` (walk, idle, run, sit, talk, wave, sittalk). FBX'ten GLB'ye çevrildi, doku 512 px, ortak köşeler birleştirildi; her biri ~1,5–2 MB. Lisans: oyunda kullanmak serbest, dosyaları tek başına dağıtmak yasak (`License.txt`). `world/peopleAssets.js`: `loadPeopleModels` (boot'ta), `createPersonModel(look)` (kemik adları `mixamorig...`, SkeletonUtils ile kopya, gömlek/pantolon/saç gri dokuyla boyanır, `scarf` → başörtüsü), `setRigMode(g,'sit'|'talk'|...)`, yürüyüş `animateWalk` → `driveRigWalk` (adım evresi t'den), `tickPeopleRigs` (loop.js; 30 m içi gölge, 95 m dışı gizli katman 31). `createPerson({...,model:true})` modeli dener, yoksa kutu insan. Modelli olanlar: `npc/routines.js` (yürüyen yayalar, bankta oturanlar, sohbet grupları) ve `npc/streetLife.js` (esnaf, simitçi, balkondakiler); hikâye kişileri (`npc/npcs.js`, `look.template` ile her biri hep aynı karakter; isim etiketi büyütmeden etkilenmez), evdeki anne ve Elif (`interiors.js`, `sideQuests.js`). Barış da modelli (`playerLook()` → remy, `appearance.js`; yürü/koş `driveRigWalk` a≥.8 run, oturma ve araçta `applySeatPose` → sit, inince `resetRigPose`, el sallama wave; bankta y=.07, yerde -.5, kafede -.25). Düğün (halay `animateWalk`, davulcu talk), pazar, dükkân içi (oturanlar sit/sittalk), halı saha, bayram, taksi müşterisi ve motorcular da modelli; kutu insan sadece model yüklenemezse çıkar. Kutu insana göre ölçülmüş eşyalar `propHolder(g)` içine (ters ölçekli kap), kask `attachToBone(..., 'mixamorigHead')`. Modeller `MODEL_SCALE` (1,17, ±%3) ile kutu insan boyuna (~2,05 m) büyütülür; oturan modelin kalçası ~0,70 m: bankta y=.07. Simitçi kaldırımın bina tarafında durur, `onSidewalk` (gerçek blok içi, dereden 14 m uzak) tutmazsa çıkmaz. Bank yönü `atan2(merkez - bank)` (streetProps ile aynı). Modelde `userData.legL/armR...` boş yer tutucudur; poşet `attachToRightHand`, çocuk sırt çantası `attachToBack` (sırt kemiğine, kişiye göre yerleştirilip `attach` ile aktarılır; modellerin kemik birimleri farklı).
- **Kayıt sürümü:** `src/systems/save.js` → `SAVE_VERSION` (şu an 1). Kaydın biçimi değişirse sayıyı artır ve `saveMigrations` listesine eski kaydı çeviren adımı ekle. Sürümsüz eski kayıtlar 0 sayılır; oyundan yeni sürümlü kayıt uyarıyla yüklenir.
- **Hatalar:** Boş catch yok. Yakalanan hatalar `reportError('nerede', e)` ile konsola yazılır; açılışı durduran hatalar `showFatalError` ile ekranda gösterilir (ikisi de `src/core/errors.js`).
- **Yüklenme sırası önemli.** `src/game.js` bütün parçaları eski tek dosyadaki sırayla yükler (`export * from ...`). Bir dosya kendinden ÖNCE yüklenen dosyalardan doğrudan, SONRA yüklenenlerden `game.js` üzerinden import eder. Böylece "Cannot access 'X' before initialization" hatası olmaz. Yeni dosya eklerken `game.js`'teki doğru yere yaz.
- Başka dosyadan değiştirilen değişkenler için "setter" fonksiyonları var (ör. `setMoney`, `setClockMinutes`, `setRenderPhone`); import edilen değişkene doğrudan atama yapılamaz. Kodun "AŞAMA A–F" katmanlarındaki "üzerine yazma" düzeni (ör. `renderPhone`, `jobPrompt`) bu setter'larla çalışıyor.
- Kısa isimler klasör klasör İngilizce, anlaşılır isimlerle değiştiriliyor (ekrandaki Türkçe yazılar aynen kalır). Bitti: `core/` (ör. `P`→`player`, `S`→`storyState`, `pk`→`randomPick`, `$`→`byId`, `clockMin`→`clockMinutes`), `systems/` (ör. `SET`→`settings`, `save`→`saveGame`, `JOB`→`currentJob`, `AC`→`audioCtx`, `dayI`→`dayIndex`), `world/` (ör. `SHOPS`→`shops`, `ROADS`→`roads`, `PL`→`places`, `WX`→`weather`, `MK`→`market`, `GB`→`GeometryBuilder`, `pushOut`→`pushOutOfObstacles`), `vehicles/` (ör. `VS`→`vehicleSpecs`, `BUSES`→`buses`, `CHASE`→`chase`, `OWN`→`ownedVehicles`, `stepAI`→`updateAiCars`), `npc/` (ör. `NPC_DEF`→`npcDefs`, `REL`→`relationships`, `ANIM`→`animals`, `nightK`→`nightFactor`), `player/` (ör. `NEED`→`needs`, `SK`→`skills`, `BANK`→`bank`, `JB`→`careerState`, `skXP`→`addSkillXp`), `story/` (ör. `CH`→`chapters`, `adv`→`advanceStory`, `CUT`→`cutscene`, `SQ`→`sideQuest`), `ui/` (ör. `dlg`→`dialogue`, `PH`→`phoneState`, `WP`→`waypoint`, `F`→`storyFlags`, `phone`→`togglePhone`), `minigames/` (ör. `MG`→`miniGame`, `TV`→`tavlaGame`, `OK`→`okeyGame`). Bütün klasörler bitti.
- İsim değiştirme elle "bul-değiştir" ile yapılmaz; kapsamı (scope) bilen bir araçla yapılır, yoksa başka şeyler de değişir.
- `window.__g` test/hata ayıklama kapısıdır; anahtar adları (ör. `P`, `S`) bilerek eski haliyle bırakıldı.
- Three.js npm'den (r187): her dosya `import * as THREE from 'three'` ile alır. Oyun renkleri kendisi dönüştürdüğü için `main.js`'te `THREE.ColorManagement.enabled = false`. Işık değerleri eski (r128) birimlerle yazılı; `core/renderer.js` → `renderWithLegacyLights` çizimden hemen önce yeni birime çevirir. Yeni ışık eklerken eski birimle düşün; nokta ışığına `decay` vermeyi unutma (eskiden varsayılan 1'di).
- **Test:** Kartal oyunu normal Chrome'da `localhost:5173` adresinde test eder. Claude uygulamasının içindeki tarayıcı paneli fare kilidine (pointer lock) izin vermez; bu oyunun hatası değil.
- Git commit e-postası olarak GitHub'ın gizli (noreply) adresi kullanılıyor. Gerçek e-posta repoya girmesin.

## Fikir parkı
Henüz istenmemiş ama ileride değerlendirilebilecek fikirler. Kartal onay vermeden bunlara başlama.

- Simitçiden simit satın alma (açlığı biraz giderir, birkaç lira). Simitçi 4. aşamada eklendi, şimdilik sadece konuşuyor.

## Kartal'ın yazdıkları
- Aralık 2026: Kayıt başarısız olunca oyuncuya uyarı (`saveGame` içindeki catch, `src/systems/save.js`). Öğrendi: try/catch, import, TypeError ile ReferenceError farkı.
