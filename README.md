# Görev Diyarı iOS

`oyun/index.html` dosyasındaki oyunu Capacitor 9 ile iPhone uygulamasına çevirir. Oyun uygulamanın içinde durur, internet gerekmez.

## Klasörler

| Yer | İçerik |
|---|---|
| `oyun/index.html` | Oyun. Yayındaki 1798144690-4bac sürümünden türedi, üzerine hata düzeltmeleri yapıldı |
| `native/` | iOS köprüsü: kayıt kopyası, yedek alma ve yükleme, titreşim, bildirim, çentik payı |
| `ios/` | Xcode projesi |
| `ios/App/Widget` | Ana ekran ve kilit ekranı bileşeni |
| `ios/App/Watch` | Apple Watch uygulaması |
| `ios/App/Shared` | Uygulama, bileşen ve saatin ortak veri modeli. Alanlar oyundaki `deviceState()` ile aynı olmalı |
| `assets/icon.svg` | Simge ve açılış ekranının kaynağı. PNG'ler `ios/App/App/Assets.xcassets` içinde |
| `.github/workflows/testflight.yml` | İmzalama ve TestFlight yüklemesi, Mac gerekmez |

## Oyunu güncellemek

1. Değişiklikleri `oyun/index.html` içinde yap. Web sürümünü olduğu gibi üzerine yazma: buradaki düzeltmeler web sürümünde yok, silinirler.
   Savaş formülünü (`heroAct`, `petAct`, `monAct`) değiştirirsen kazanma şansını hesaplayan `simFight` işlevini de değiştir.
2. `npm ci`, `npm test`, `npm run sync` çalıştır (Node 24 gerekir). Oyunun yapısı köprüyü bozacak kadar değiştiyse `sync` hata verip durur.

## Yayına kadar kalan adımlar

1. **Derleme testi.** GitHub'daki `Derleme testi` akışı projeyi gerçek Xcode ile derler. Apple hesabı gerekmez.
2. **Apple Developer üyeliği.** [Hesap sayfasında](https://developer.apple.com/account) üyelik etkin görünmeli. Takım kimliği (Team ID) aynı sayfada.
3. **Uygulama kimliği.** [Identifiers](https://developer.apple.com/account/resources/identifiers/list) sayfasında kaydedilir. İlk yüklemeden sonra değiştirilemez. Değişecekse `capacitor.config.json` ve `project.pbxproj` içinde birlikte değiştir.
4. **Uygulama kaydı.** [App Store Connect](https://appstoreconnect.apple.com/apps)'te aynı kimlikle yeni uygulama oluştur.
5. **API anahtarı.** App Store Connect > Users and Access > Integrations bölümünde **Admin** yetkili takım anahtarı oluştur. Daha düşük yetki bulutta imzalamaya yetmez.
6. **GitHub secret'ları.** Depoda Settings > Secrets and variables > Actions altına `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (dosyanın tüm içeriği) ve `APPLE_TEAM_ID` ekle. `.p8` dosyasını depoya koyma.
7. **TestFlight.** Actions > `TestFlight` akışını çalıştır. Kendini iç test kullanıcısı olarak ekle.
8. **App Store.** Ekran görüntüleri, açıklama, gizlilik politikası adresi, gizlilik formu ve yaş derecelendirmesi gerekir. Uygulama hiçbir veri toplamaz ve dışarı göndermez.

## Game Center sıralaması

Kod hazır, tablolar App Store Connect'te elle açılır: uygulamanın sayfasında Game Center bölümüne girip üç klasik sıralama tablosu (Classic Leaderboard) ekle. Puan biçimi tam sayı, sıralama yüksekten düşüğe, puan türü en iyi puan. Kimlikler: `gorevdiyari.gorev`, `gorevdiyari.seri`, `gorevdiyari.kat`. Tablolar açılana kadar oyundaki düğme "henüz açılmadı" der.

## Gerçek iPhone'da denenecekler

- [ ] Ana ekran bileşeni ekleniyor, görev bitince sayısı değişiyor
- [ ] Saatte tamamlanan görev, iPhone'da oyun açılınca ödül veriyor

- [ ] Oyun açılıyor, 3B karakter akıcı dönüyor
- [ ] Klavye açılınca görev adı alanı görünür kalıyor
- [ ] Uygulama tamamen kapatılıp açılınca kayıt duruyor
- [ ] Yedek al Dosyalar'a kaydediyor, Yedekten yükle o dosyayı açıyor
- [ ] İş sürerken uygulama arka plana atılınca ya da tamamen kapatılınca, iş bitiminde sesli bildirim geliyor
- [ ] Enerji 10'a dolunca bildirim geliyor
- [ ] Düğmeye basınca titreşim hissediliyor, listeyi kaydırırken titremiyor
- [ ] Uçak modunda çalışıyor
- [ ] Görev yapılmayan günde akşam hatırlatması seçilen saatte geliyor
- [ ] Ses ve müzik duyuluyor, sessiz modda susuyor, başka uygulamanın müziğini kesmiyor, uygulamaya dönünce sürüyor

## Bilinen sınırlar

- Yalnızca iPhone ve dikey ekran, iOS 16 ve üstü.
- Uygulama silinirse kayıt da silinir. Yedek elle alınır, cihazlar arası eşitleme yoktur.
- Web sürümündeki ilerleme kendiliğinden gelmez, çünkü web oyununda yedek alma yok.
