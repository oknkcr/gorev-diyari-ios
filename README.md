# Görev Diyarı iOS

`oyun/index.html` dosyasındaki oyunu Capacitor 9 ile iPhone uygulamasına çevirir. Oyun uygulamanın içinde durur, internet gerekmez.

## Klasörler

| Yer | İçerik |
|---|---|
| `oyun/index.html` | Oyun. Yayındaki 1798144690-4bac sürümünden türedi, üzerine hata düzeltmeleri yapıldı |
| `native/` | iOS köprüsü: kayıt kopyası, yedek alma ve yükleme, titreşim, bildirim, çentik payı |
| `ios/` | Xcode projesi |
| `assets/icon.svg` | Simge ve açılış ekranının kaynağı. PNG'ler `ios/App/App/Assets.xcassets` içinde |
| `codemagic.yaml` | Mac gerektirmeyen bulut derleme ayarı |

## Oyunu güncellemek

1. Değişiklikleri `oyun/index.html` içinde yap. Web sürümünü olduğu gibi üzerine yazma: buradaki düzeltmeler web sürümünde yok, silinirler.
   Savaş formülünü (`heroAct`, `monAct`) değiştirirsen kazanma şansını hesaplayan `simFight` işlevini de değiştir.
2. `npm ci`, `npm test`, `npm run sync` çalıştır (Node 24 gerekir). Oyunun yapısı köprüyü bozacak kadar değiştiyse `sync` hata verip durur.

## Yayına kadar kalan adımlar

1. **Derleme testi.** GitHub'daki `Derleme testi` akışı projeyi gerçek Xcode ile derler. Apple hesabı gerekmez. İmzalı yükleme için depoyu [Codemagic](https://codemagic.io)'te bağla.
2. **Apple Developer hesabı.** [Kayıt sayfası](https://developer.apple.com/programs/enroll/). Yıllık 99 USD, iki adımlı doğrulama ve gerçek adın gerekir. Bireysel hesapta App Store'da satıcı olarak gerçek adın görünür.
3. **Uygulama kimliği.** [Identifiers](https://developer.apple.com/account/resources/identifiers/list) sayfasında `com.realmofduty.gorevdiyari` kaydını aç. Bu ad geçici bir öneridir ve App Store Connect'e ilk yüklemeden sonra değiştirilemez. Değiştireceksen `capacitor.config.json`, `codemagic.yaml` ve `project.pbxproj` içinde birlikte değiştir.
4. **Uygulama kaydı.** [App Store Connect](https://appstoreconnect.apple.com)'te aynı kimlikle yeni uygulama oluştur.
5. **API anahtarı.** App Store Connect > Users and Access > Integrations bölümünde App Manager yetkili anahtar oluştur. Codemagic'e `gorev-diyari` adıyla ekle. `.p8` dosyasını depoya koyma.
6. **İmza.** Codemagic > Code signing identities bölümünde dağıtım sertifikası oluştur. Apple'ın [Profiles](https://developer.apple.com/account/resources/profiles/list) sayfasında App Store profili aç ve Codemagic'te "Fetch profiles" ile al.
7. **TestFlight.** `TestFlight` akışını çalıştır. Kendini iç test kullanıcısı olarak ekle.
8. **App Store.** Ekran görüntüleri, açıklama, gizlilik politikası adresi, gizlilik formu ve yaş derecelendirmesi gerekir. Uygulama hiçbir veri toplamaz ve dışarı göndermez.

## Gerçek iPhone'da denenecekler

- [ ] Oyun açılıyor, 3B karakter akıcı dönüyor
- [ ] Klavye açılınca görev adı alanı görünür kalıyor
- [ ] Uygulama tamamen kapatılıp açılınca kayıt duruyor
- [ ] Yedek al Dosyalar'a kaydediyor, Yedekten yükle o dosyayı açıyor
- [ ] İş sürerken uygulama arka plana atılınca, iş bitiminde bildirim geliyor
- [ ] Titreşimler rahatsız etmiyor
- [ ] Uçak modunda çalışıyor

## Bilinen sınırlar

- Yalnızca iPhone ve dikey ekran, iOS 16 ve üstü.
- Uygulama silinirse kayıt da silinir. Yedek elle alınır, cihazlar arası eşitleme yoktur.
- Web sürümündeki ilerleme kendiliğinden gelmez, çünkü web oyununda yedek alma yok.
