# Kağıthane Sokaklar — Proje Notları

Bu dosya, Claude'un her oturumda projeyi ve çalışma kurallarını hatırlaması içindir.

## Kullanıcı kim?
- Kartal. Yazılım bilmiyor, yeni öğreniyor.
- İki hedefi var: oyunu gerçekten yayınlanabilir hale getirmek ve bu süreçte yazılım öğrenmek.
- Her şeyi **sade Türkçe** ile, yazılım bilmeyen birine anlatır gibi anlat. Teknik bir terim kullanırsan ne demek olduğunu bir cümleyle açıkla.
- Öğretme tarzı: **işi uzatma, ders moduna geçme.** Geliştirmeyi yaparken yol üstünde küçük, kısa bilgiler ver; uzun vadede yavaş yavaş seviye atlasın. Gereken işi kendin yap, her adımda soru sorup işi yavaşlatma.

## Projenin durumu (Aralık 2026)
- Repo: github.com/kartal10-cpu/kagithane-sokaklar (herkese açık). Canlı oyun: https://kartal10-cpu.github.io/kagithane-sokaklar/
- **Bölüm yok (Kartal, 23 Aralık 2026):** oyuncu dükkânlara ve kişilere gidip iş alır, para ve itibar kazanır. Eski 6 bölüm 11 ayrı işe dönüştü (`data/story/isler/`), yeni işler eklendikçe büyür (plan: `data/story/TASLAK.md`).
- Günlük dükkân işleri, tag, kurye, garsonluk, yan görevler ve mini oyunlar çalışıyor.
- Vite + Three.js. Kod `src/` altında klasörlere bölünmüş; hikâye metinleri `data/story/` altında JSON dosyalarında.
- İnsanlar kendi yaptığımız çizgi film modelleri, araçlar gerçek modeller, apartmanlar kodla kuruluyor ve gerçek duvar fotoğraflarıyla kaplanıyor.
- Kayıt tarayıcıda (`localStorage`) tutuluyor; dosyaya indirilip geri yüklenebiliyor.

## Alınmış kararlar
- Oyun web'de kalacak, Three.js ile devam edecek. Motor değişmeyecek.
- **2. oyun olmayacak; 15 bölümlük hikâyeden de vazgeçildi (Kartal, Aralık 2026).** Oyun Hırt Simulator düzeninde: iş bul, kazan, büyü. Sadece düzeni örnek alınır; onun adları, kişileri ve cümleleri kullanılmaz.
- **Günlük işler (Kartal, 23 Aralık 2026):** işler her sabah yenilenir. Motorla tag (yolcu taşıma) günde en çok 5 kişi. Borçlar (Sabri 5.000, Haydar 2.000) zorlamaz: süresi yok, araca el konmaz.
- **Ana karakter Burak** (Kartal, Aralık 2026): beş yıl sonra hapisten çıkar, evde tek yaşar, annesi ve kardeşi yok. Görünüşü hırt: keko tıraşı, Cengo gibi şeritli eşofman takımı. Açılış Kartal'ın kendi senaryosu.
- **İdare – Nurtepe kavgası (Kartal, Aralık 2026; "savaş" denmez):** Burak'ın evi İdare'de, mahallenin abisi Sedat Abi, Nurtepe çetesinin başı Gökhan. Telsizler İdare'ye, Ortabayır Nurtepe'ye katıldı; Nurtepe haritada kırmızı.
- **Kayıp arkadaşın adı Yusuf; herkes racon keser gibi konuşur; Nurtepeliler geri adım atmaz (Kartal, Aralık 2026).** Cengo, Burak'ı cezaevinden iki CG ile alır, birini hediye eder; hediye CG'nin 2.000 ₺ borcu Nurtepeli tefeci Haydar'a (Cengo'nun kendi CG'si borçsuz). Yusuf'un motoru Burak'a verilmez, Rıfat Usta'da kalır. Nurtepe'de ve İdare'de sabah akşam mahalleyi kollayan eşofmanlı gruplar var.
- **Kısa konuşma ve serbest gezme (Kartal, Aralık 2026):** konuşmalar kısa ve sokak ağzı ("iki gözüm", "yeğenim"; kurallar `data/story/README.md`). Oyun hiçbir işi zorlamaz: açılıştan sonra oyuncu serbesttir, alınan iş telefondaki Görevler'den bırakılabilir.
- **Dükkânlar yan yana durmaz, haritaya dağınıktır. Telefonda harita, banka, radyo, araçlarım, cüzdan, ayarlar ve profil yok (Kartal, Aralık 2026).** Harita M tuşunda, radyo araçta R tuşunda, ayarlar menüde.
- **Şehirden kalkanlar (Kartal, Aralık 2026):** otobüs, dolmuş, metro, taksi, bisiklet, Gülbahçe, Harmantepe, Şişli, Kuştepe, Beşiktaş, sular (dere yeşil park, havuz çiçeklik oldu). Dükkânlar sadece on tür: bakkal, market, berber, kahvehane, çaycı, tamirci (tek: Rıfat Usta), modifiyeci, marketli benzinlik, kıyafetçi, kuyumcu.
- **Şehir gerçekçi, karakterler çizgi film (Kartal, Aralık 2026).** Sıra: ışık, binalar, ağaçlar ve yerler, telefon ayarı.
- Şimdilik backend ya da veritabanı yok. İleride bulut kaydı gerekirse Supabase kullanılacak, ama şimdi değil.
- Her hafta oynanabilir yeni bir sürüm yayınlanacak.

## Yol haritası (bu sırayla; bir adım bitmeden diğerine geçme)
Kartal'ın sırası (22 Aralık 2026):
1. [ ] Bir hafta oyna, başkalarına oynat, çıkan hataları düzelt (diğer adımlarla birlikte sürüyor)
2. [x] Emeği geçenler ekranı ve kaydı dosyaya indirme
3. [x] CLAUDE.md temizliği
4. [x] Kod temizliği
5. [ ] Kendi alan adımız (domain); satın almayı Kartal yapar

**Kartal isteyince araya girer:** itch.io'ya yükleme için yol gösterme.

**Daha önce bitenler:** kodu klasörlere bölme, otomatik yayın, hata mesajları, güncel Three.js, hikâyeyi JSON'a taşıma, kayıt sürümü, performans, Bölüm 1 cilası, görsel yenileme (ışık, apartman, ağaç, sokak hayatı, karakterler), gerçek araçlar, 15 bölüm.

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

## Teknik özet
Ayrıntılar `docs/teknik-notlar.md` dosyasında. **Bir parçaya dokunmadan önce oradaki ilgili başlığı oku; iş bitince notu güncelle.** Buraya sadece her işte lazım olan kural yazılır.

- Bilgisayar Windows 11, komutlar PowerShell'de. `npm run dev` → http://localhost:5173. Yayın paketi: `npm run build` (çıktı `dist/`).
- **Yayın otomatik:** `main` dalına her gönderişte (push) GitHub Actions (`.github/workflows/deploy.yml`) oyunu GitHub Pages'e koyar (1-2 dk). Bu yüzden yarım iş `main`'e gitmez: her adım ayrı dalda yapılır, test edilir, Pull Request ile katılır.
- **Gerçek e-posta repoya girmesin.** Commit'lerde GitHub'ın gizli (noreply) adresi kullanılır. `gh pr merge` gerçek adresi yazdığı için birleştirme bilgisayarda `git merge --no-ff` ile yapılıp gönderilir.
- **Yüklenme sırası:** `src/game.js` belirler. Dosya kendinden önce yüklenenlerden doğrudan, sonra yüklenenlerden `game.js` üzerinden import eder.
- **Şehrin zarı:** `seededRandom` çağrılarının sırası değişmez; yeni rastgele seçimler kendi zarını kullanır. Yoksa bütün şehir kayar.
- **Işık sayısı hiç değişmez:** kullanılmayan ışığın gücü 0 yapılır, sahneden çıkarılmaz. Yoksa oyun donar.
- **Konumlar** ilk şehrin ölçüsünde yazılır ve `cityX` / `cityZ` ile çevrilir.
- **Kaydın biçimi değişirse** `SAVE_VERSION` artar ve `saveMigrations`'a çeviren adım eklenir.
- **Yakalanan hata** `reportError('nerede', e)` ile yazılır.
- **Yazım düzeni:** her satırda tek iş, 2 boşluk girinti, satır en çok 120 karakter.
- **Yeni model, doku ya da ses** eklenince adı, yapanı ve lisansı `data/credits.json`'a da yazılır.

## Fikir parkı
Henüz istenmemiş ama ileride değerlendirilebilecek fikirler. Kartal onay vermeden bunlara başlama.

- Simitçiden simit satın alma (açlığı biraz giderir, birkaç lira). Simitçi 4. aşamada eklendi, şimdilik sadece konuşuyor.

## Kartal'ın yazdıkları
- Aralık 2026: Kayıt başarısız olunca oyuncuya uyarı (`saveGame` içindeki catch, `src/systems/save.js`). Öğrendi: try/catch, import, TypeError ile ReferenceError farkı.
