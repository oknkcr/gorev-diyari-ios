# Görev Diyarı iOS

`oyun/index.html` dosyasındaki oyunu Capacitor 9 ile iPhone uygulamasına çevirir. Oyun uygulamanın içinde durur, internet gerekmez.

## Klasörler

| Yer | İçerik |
|---|---|
| `oyun/index.html` | Oyun. Yayındaki 1798144690-4bac sürümünden türedi, üzerine hata düzeltmeleri yapıldı |
| `oyun/ekler/` | Sonradan eklenen bölümler. `scripts/build.js` ada göre sırayla oyunun içine koyar. Oyuna `EK` listesinden bağlanırlar (`00-ortak.js`) |
| `oyun/dil/en.json` | İngilizce sözlük: Türkçe metin → İngilizcesi |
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

## İki dil

Oyun Türkçe yazılır. Derlemede `scripts/dil.js` metinleri sözlükten çevirip `game.en.js` ve `native.en.js` üretir. Hangisinin açılacağını `native/start.js` seçer: kayıttaki `data.dil`, kayıt yoksa telefonun dili. Oyuncu ⚙️ › Ayarlar'dan değiştirir.

Yeni bir Türkçe metin yazınca İngilizcesini `oyun/dil/en.json` dosyasına ekle, unutulursa `npm test` söyler. `"Bugün "+n+" görev"` gibi birleştirmelerin anahtarı `Bugün {0} görev` olur. Bileşen ve saat yazıları Swift içinde `say("Türkçe", "İngilizce")` ile yazılır.

## Yayına kadar kalan adımlar

1. **Derleme testi.** GitHub'daki `Derleme testi` akışı projeyi gerçek Xcode ile derler. Apple hesabı gerekmez.
2. **Apple Developer üyeliği.** [Hesap sayfasında](https://developer.apple.com/account) üyelik etkin görünmeli. Takım kimliği (Team ID) aynı sayfada.
3. **Uygulama kimliği.** [Identifiers](https://developer.apple.com/account/resources/identifiers/list) sayfasında kaydedilir. İlk yüklemeden sonra değiştirilemez. Değişecekse `capacitor.config.json` ve `project.pbxproj` içinde birlikte değiştir.
4. **Uygulama kaydı.** [App Store Connect](https://appstoreconnect.apple.com/apps)'te aynı kimlikle yeni uygulama oluştur.
5. **API anahtarı.** App Store Connect > Users and Access > Integrations bölümünde **Admin** yetkili takım anahtarı oluştur. Daha düşük yetki bulutta imzalamaya yetmez.
6. **GitHub secret'ları.** Depoda Settings > Secrets and variables > Actions altına `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (dosyanın tüm içeriği) ve `APPLE_TEAM_ID` ekle. `.p8` dosyasını depoya koyma.
7. **TestFlight.** Actions > `TestFlight` akışını çalıştır. Kendini iç test kullanıcısı olarak ekle.
8. **App Store.** Ekran görüntüleri, açıklama, gizlilik politikası adresi, gizlilik formu ve yaş derecelendirmesi gerekir. Online bölüme katılan oyuncunun adı, oyun ilerlemesi ve sohbet mesajları sunucuya gider; gizlilik formunda User ID, Gameplay Content ve Other User Content seçilir, takip yoktur. Hesap açan oyuncunun e-postası ve görevleriyle birlikte oyun kaydı da saklanır: Email Address de seçilir. Hesap açmayan ve online bölüme katılmayan oyuncudan veri toplanmaz.

## Online bölüm (pazar, açık artırma, takas, sıralama, sohbet)

Oyundaki kod `oyun/ekler/15-online.js`, sunucu kuralları `sunucu/` içinde. Sunucu Supabase'dir.

- **Kurulum:** Supabase'de `sunucu/01-sema.sql`, `sunucu/02-esyalar.sql` ve `sunucu/03-savas.sql` (arena, dünya canavarı, ikili zindan) ve `sunucu/07-birlik.sql` (görev düellosu, lonca, usta ve çırak) çalıştırılır. Projenin adresi ve **publishable** anahtarı `sunucu/baglanti.json` içine yazılır. Bu anahtar herkese açık olabilir; `secret` ya da `service_role` anahtarı bu depoya asla konmaz. Dosya boşken online bölüm oyunda görünmez.
- **Yeni eşya eklenince:** `npm run build && npm run esyalar`, sonra `02-esyalar.sql` Supabase'de yeniden çalıştırılır. Yoksa sunucu yeni eşyayı kabul etmez.
- **Kural denemesi:** `DENEME_DB=postgres://... node --test test/sunucu.test.js`. Oyuncuları siler, yalnızca boş bir deneme veritabanında çalıştır.
- **Şikâyetler:** Supabase'de `oyun.reports` tablosu. Bir oyuncuyu kapatmak için `oyun.players` satırında `banned` alanı `true` yapılır. 3 ayrı oyuncu şikâyet edince mesaj kendiliğinden gizlenir.
- **Sınır:** Altın ve eşyalar telefondaki kayıtta durur. Sunucu uydurma eşyayı, aşırı fiyatı ve çift satışı engeller, ama kaydını değiştirip altın üreten birini kesin olarak yakalayamaz.

## Game Center sıralaması

Kod hazır, tablolar App Store Connect'te elle açılır: uygulamanın sayfasında Game Center bölümüne girip üç klasik sıralama tablosu (Classic Leaderboard) ekle. Puan biçimi tam sayı, sıralama yüksekten düşüğe, puan türü en iyi puan. Kimlikler: `gorevdiyari.gorev`, `gorevdiyari.seri`, `gorevdiyari.kat`. Tablolar açılana kadar oyundaki düğme "henüz açılmadı" der.

## iCloud yedeği

Kayıt iCloud anahtar-değer deposuna kopyalanır. Bunun için [Identifiers](https://developer.apple.com/account/resources/identifiers/list) sayfasında uygulama kimliğinin iCloud yetkisi açık olmalı.

## Gerçek iPhone'da denenecekler

- [ ] Odak ya da iş başlayınca kilit ekranında ve Dynamic Island'da sayaç çıkıyor, bitince kapanıyor
- [ ] Oyun silinip yeniden kurulunca kayıt geri gelebiliyor
- [ ] Takvimdeki etkinlikler göreve dönüşüyor
- [ ] Dil İngilizce yapılınca oyun, bildirimler, bileşen ve saat İngilizce oluyor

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
- Uygulama silinirse kayıt da silinir. iCloud kopyası ya da elle alınan yedek varsa geri yüklenir. İki cihazda aynı anda oynanmaz, seçilen kayıt diğerinin yerine geçer.
- Web sürümündeki ilerleme kendiliğinden gelmez, çünkü web oyununda yedek alma yok.

## Yükleme ve giriş ekranı

- `native/giris.js` ekranları, `native/sahne.js` arka planı, `native/muzik.js` müziği, `native/hesap.js` sunucuyla konuşmayı içerir. Hepsi oyundan önce çalışır.
- Sunucu: `sunucu/05-hesap.sql` (hesap, giriş, kayıt yedeği, sıfırlama kodu), `sunucu/06-hesap-sil.sql` (hesap silme), `sunucu/posta/index.ts` (sıfırlama e-postası, Supabase'de "posta" adlı Edge Function).
- E-posta için Supabase > Edge Functions > Secrets içinde `POSTA_ADRES` (Gmail adresi) ve `POSTA_SIFRE` (Google uygulama şifresi) bulunmalı. Yoksa oyun "henüz açılmadı" der.
- Kurallar: `DENEME_DB=... node --test test/hesap.test.js`. Canlı veritabanında çalıştırma, bütün hesapları siler.
- Müzik `scripts/giris-muzigi.html` ile üretilir.
