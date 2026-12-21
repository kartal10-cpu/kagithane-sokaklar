# 15 bölümün planı

1–5 ve final eskiden vardı. Yeni bölümler yangın ile final arasına, tek tek eklenir. Her birinde 5–7 görev ve en az bir önemli seçim olur.

| # | Başlık | Ne oluyor | Durum |
|---|---|---|---|
| 1 | Dönüş | Mahalleye dönüş, borç, Sarı Kadir | var |
| 2 | Demir Oto | Kemal Usta, gece minibüs takibi | var |
| 3 | İmza | Deniz, 5 imza, Tuna'nın teklifi | var |
| 4 | Son Gün | Kadir'in deposu ve defter | var |
| 5 | Yangın | Çınaraltı yanıyor, Hüsnü Amca'yı yetiştirme | var |
| 6 | Küllerin Arasında | Kahveyi toparlama, yanık bidon, benzin fişi (`bidon`) | yazıldı |
| 7 | Babamın Sırrı | Annenin sakladığı kutu, kopyalanmış imza (`sahteImza`), eski dere haritası, babanın mektubu | yazıldı |
| 8 | Halı Saha Meselesi | Gülbahçe'de maç, kaleci Rıza'nın ifadesi (`riza`) | yazıldı |
| 9 | Kepenk | Demir Oto açılıyor, ilk müşteri, zabıta, belediyedeki not (`ruhsatNot`) | yazıldı |
| 10 | Elif | Ferhat'ın vakfı, süreli yetişme, Elif'in kopya dosyası (`dosya`) | yazıldı |
| 11 | Yeni Dost | Ferhat'ın teklifi (harita satılabilir), siyah araba takibi | yazıldı |
| 12 | Şantiye | Yahya Kemal'deki gizli kanal, gece 3 fotoğraf (`santiyeFoto` ya da `santiyePaylas`) | yazıldı |
| 13 | Kadir'in Hesabı | Kadir'le pazarlık, süreli belge (`kadirBelge`), Kemal Usta'nın itirafı | yazıldı |
| 14 | Son Gece | Belge çantası kime emanet? Şükrü ve güvenilmeyen Tuna çaldırır (`delilKayip`), minibüs takibi | yazıldı |
| 15 | Mahalle Meclisi | Final; bütün seçimlerin sonucu | var (final.json) |

## Yeni işaretler
- `bidon`: benzin fişi elde (6. bölüm). Finalde +1 ve ayrı bir satır.
- `bidonYol`: 'gizli' / 'acik'. `kahveBorc`: Şükrü'nün defterinde kahvenin borcu var. İleriki bölümlerde kullanılacak.
- `sahteImza`: kırtasiyecinin yazılı ifadesi alındı (7. bölüm). Finalde +1 ve ayrı bir satır.
- `harita`: babanın eski dere haritası (7. bölümde herkes alır). Finalde satır; Ferhat bunu arıyor, 11., 12. ve 14. bölümlerde kullanılacak.
- `mektup`: 'kapali' / 'okundu'. `tunaYumusak` / `tunaKirgin`: Tuna'ya nasıl davrandığın; 11. ve 14. bölümlerde kullanılacak.
- `mac`: maç sonucu. `gecKaldin`, `belgeYandi`: süreli görevlere geç kalındı.
- `haritaSatildi`: 11. bölümde harita Ferhat'a satıldı (`rusvet` de açılır).
- `kadirAnlasma`: Kadir'le "yangını konuşmayacağım" diye anlaşıldı; bidon ve Rıza finalde sayılmaz.
- `delilKayip`: çanta çalındı; `dosya` yoksa kâğıt deliller finalde sayılmaz.

## Final puanı (`councilScore`, `src/story/story.js`)
Rüşvet almamak 2, Kadir'in defteri 2, şunların her biri 1: Tuna, imzalar, benzin fişi, Rıza, kopya imza, belediye notu, Elif'in dosyası, şantiye fotoğrafı, şantiyeyi paylaşmak, Ferhat'ın talimatı, itibar 4+. **Zafer 8**, itiraf edince **Geç Gelen Doğru 5** puan ister; altı Yarım Zafer. Rüşvet alıp susmak Yalnız.
