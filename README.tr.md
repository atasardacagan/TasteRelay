# TasteRelay

## Doğrudan Spotify → YouTube Music aktarımı

**CSV gerekmez.** Projeyi ZIP olarak indirip çıkar. Windows’ta **TasteRelay.cmd** dosyasını aç. Diğer sistemlerde proje klasöründe `node connect.mjs` çalıştır. Node.js 24+ gerekir. Tarayıcı açılmazsa terminaldeki özel bağlantıyı kullan ve bu adresi paylaşma. Tek başına HTML dosyası aşağıdaki çevrimdışı sürümü açar.

1. [Spotify Dashboard](https://developer.spotify.com/dashboard) içinde kişisel Web API uygulamanın dönüş adresine tam olarak `http://127.0.0.1:43827/spotify` ekle. Client ID değerini yerel ekrana gir. Spotify sırrı gerekmez. **Bağlan** ile Spotify’da onay ver.
2. [Google Cloud](https://console.cloud.google.com/apis/library/youtube.googleapis.com) içinde YouTube Data API v3’ü aç. OAuth izin ekranını yapılandır, test modunda kendi Google hesabını test kullanıcısı olarak ekle. [Kimlik bilgileri](https://console.cloud.google.com/apis/credentials) bölümünden **OAuth Client ID → Desktop app** oluştur. İndirilen istemci JSON’unu yalnızca yerel ekranda seç. YouTube Music altında **Bağlan** ile doğru kanalı yetkilendir. İstemci dosyası bir defalık uygulama ayarıdır. Şarkı dosyası gerekmez.
3. Favorilerini, beğenilenlerini veya **Listelerimi getir** ile sahibi olduğun bir listeyi seç. **Otomatik eşleştir** her sanatçı ve başlığı YouTube’da arar. En fazla 50 kayıtlık gruplarla çalışır. Alternatif kayıtlara bak, istemediklerini atla ve listeye ad ver. **İncele → Onayla ve aktar** ile yalnızca seçilenleri yeni özel YouTube listesine ekle. Her yeni grup ayrı liste oluşturur. Yarım kalan aynı grup için **Sürdür** kullan.
4. **YouTube Music’te aç** bağlantısıyla kontrol et. YouTube Music tüm videoları müzik olarak tanımayabilir. API kotası ve hesap erişim kısıtları uygulanır. Beğeni veya abonelik değişmez. Mevcut çevrimdışı seçkini de başlatıcı açıkken aktarım penceresindeki **Doğrudan aktar** ile gönderebilirsin.

Yalnızca kendi bilgisayarında kullan. Yetkiler geniş kapsamlı YouTube yönetim izni içerir. Spotify salt okunurdur. Oturum anahtarları bellektedir. Yeniden bağlanmak için istemci bilgilerini tekrar seç. Bağlantıyı kes ve terminali kapat. Kalıcı izinleri [Google](https://myaccount.google.com/connections) ve [Spotify](https://www.spotify.com/account/apps/) üzerinden kaldırabilirsin. İstemci dosyalarını depoya yükleme.

## Çevrimdışı kullanım

**Spotify’da tekrar tekrar dinlediğin şarkılardan YouTube Music için bir başlangıç listesi hazırla.** Eski bir aya dön, kaydetmediğin favorilerini bul ve seçtiğin parçaların dinlemelerinin ne kadarını kapsadığını gör. Türkçe ve İngilizce çalışan tek bir çevrimdışı HTML dosyası.

[English](README.md) · [GitHub’da HTML dosyasını aç](TasteRelay.html) · [Katkı rehberi](CONTRIBUTING.md) · [MIT](LICENSE)

![Kurgusal geçmişteki dinlemelerin yüzde 77’sini kapsayan 30 şarkı, aylık grafik ve seçkiye göre çizilen plak kapağı](docs/profil.jpg)

## Arşivini beklerken dene

1. GitHub’da [TasteRelay.html](TasteRelay.html) dosyasını açıp **Download raw file** düğmesine bas. İstersen depo sayfasından **Code → Download ZIP** yoluyla tüm projeyi indirip ZIP’i çıkar.
2. **TasteRelay.html** dosyasını güncel bir masaüstü tarayıcısında aç. Kurulum veya hesap gerekmez. Gerekirse sağ üstten **TR** seç.
3. **Örnekle dene** düğmesine bas. Kurgusal son 90 günde 718 geçerli dinleme var. İlk 30 parça bunların %77’sini kapsıyor. Üst sınırı 10’a indirip farkı gör.
4. **Gizli favoriler** seçeneğini dene veya grafikte bir aya tıkla. **Neden bu parça?** bölümünde önerinin dayandığı sayıları incele. **Kapak tasarla** ile 1600 × 1600 piksel PNG indir. B yüzünde ilk 10 şarkı ve sanatçıları görünür.

TasteRelay müzik çalmaz, hesap bağlamaz ve öneri algoritmalarını taşımaz. Hangi kayıtları ekleyeceğine sen karar verirsin.

## Kendi seçkini oluştur

[Spotify gizlilik sayfasından](https://www.spotify.com/account/privacy/) **geniş kapsamlı dinleme geçmişini** iste. Kayıtlı şarkıların için **hesap verilerini** de isteyebilirsin. Gelen ZIP’leri birlikte seç veya açılış ekranına sürükle. Arşiv açılamazsa aşağıdaki JSON dosyalarını çıkarıp birlikte seç.

| Dosya | Analize katkısı |
| --- | --- |
| `Streaming_History_Audio*.json` veya `endsong*.json` | Dinlemeler, varsa atlama ve tamamlama bilgileri |
| `StreamingHistory_music*.json` veya `StreamingHistory*.json` | Geçerli geniş kapsamlı müzik kaydı yoksa standart geçmiş |
| `YourLibrary.json` | Kitaplık eşleşmesi, ek puan ve Gizli favoriler görünümü |

**Öneriler** ilk açılışta en fazla 30 şarkı, sanatçı başına iki parça seçer. Bu sınırları değiştirebilirsin. **Şarkılar** sekmesinden listeye ekleme yap, **Sanatçılar** sekmesinden bir müzisyenin parçalarına bak. Bir parçayı eklediğinde, çıkardığında, taşıdığında veya işaretlediğinde listen sabitlenir. Bundan sonra farklı aylara geçsen de düzenlemelerin korunur. Yeni bir liste istersen **Önerileri kullan** düğmesine bas. Arama yalnızca görünümü ve raporu filtreler.

| Seçki | Kural |
| --- | --- |
| Dengeli | Dönemin en yüksek puanlı parçaları |
| Son 30 günün favorileri | Seçilen dönemin son 30 gününde en çok dinlenenler. Daha kısa bir dönemde o dönemin tamamı kullanılır. |
| Yükselenler | En az iki farklı gün dinlediğin, hemen önceki aynı uzunluktaki döneme göre dinlenmesi en fazla artan parçalar. Yeterli geçmiş gerektirir. |
| Gizli favoriler | En az iki farklı günde dinlediğin ve verdiğin kitaplıkta bulunmayan parçalar |

Kapağın yanındaki yüzde, listedeki şarkıların o dönemin geçerli dinlemelerindeki payıdır. Örneğin toplam 60 dinlemenin 12’sini tek bir parça oluşturuyorsa o parçanın payı %20’dir. Bu oran YouTube Music’in ne önereceğini tahmin etmez.

## YouTube Music’e aktar

**İncele ve aktar** düğmesine bas. Oklarla parçaların sırasını değiştirebilirsin. İki yol var.

- **Tek tek aktarım.** Kendi arşivinde parçanın yanındaki oynat simgesiyle YouTube Music’te arama aç. Doğru kaydı orada ekledikten sonra TasteRelay’de işaretle. Örnek veride arama kapalıdır.
- **Toplu aktarım.** **Çalma listesi CSV** dosyasını indir. [Soundiiz rehberindeki](https://soundiiz.com/tutorial/import-excel-to-youtube-music) **Import Playlist → From File** adımlarını izle. Eşleşmeleri kontrol edip YouTube Music’i seç. Bu üçüncü taraf, seçtiğin dosyayı alır ve hesap veya ücret isteyebilir. Sadece çalma listesi dosyasını gönder. [YouTube Music aktarım seçeneklerini incele](https://support.google.com/youtubemusic/answer/14729358?hl=tr).

**CSV ile karşılaştır** ile başka bir listede bulunan şarkıları işaretleyebilirsin. Dosya en fazla 2 MB olmalı. Şarkı adı ve sanatçı sütunları (`title`, `artist`) gerekir. Albüm isteğe bağlıdır. Önerilen eşleşmeleri inceleyip onayla. Albümü farklı olan parçalar işaretlenmez. **Sadece kalanlar** ile sonraki dosyaya yalnızca işaretlenmemiş parçaları al.

| Çıktı | İçerik |
| --- | --- |
| Çalma listesi CSV, TXT veya sanatçılar CSV | Şarkı, sanatçı ve varsa albüm bilgisi, düz metin halinde `Sanatçı - Şarkı` satırları veya benzersiz sanatçı adları |
| Rapor CSV | Aramana uyan sonuçlar ve dinleme sayıları. Sanatçı raporunda bir örnek parça bulunur. |
| İlerlemeyi kaydet | Sıralı liste, işaretler, örnek veri bilgisi, kapak rengi ve başlığını içeren JSON. Ana ekrandaki **Kayıtlı listeyi aç** ile arşivi tekrar vermeden devam edebilirsin. |
| Kapak tasarla | Seçtiğin şarkılara ve sıralarına göre cihazında çizilir. Şarkı adlarını göstermek istemiyorsan A yüzünü seç. |

## Hesaplama

Dönem son müzik kaydının olduğu gün biter. Günler UTC’ye göredir. Tanınabilen gizli oturumlar, podcast’ler, sesli kitaplar, atlamalar ve 30 saniyeden önce yarıda kalan dinlemeler çıkarılır. Kısa bir parçayı bitirdiysen sayılır. Standart geçmişte bazı işaretler eksik olabilir.

Her dakika bir puan getirir. Dinleme başına en çok dört dakika puanlanır. Tamamlanan dinlemeler %25 ek puan alır. Her farklı dinleme günü şarkıya iki puan kazandırır. Kitaplıkta bulunan parçanın toplam puanı %15 artar. Üç dakikalık bir parçayı tek günde bir kez bitirirsen 5,75 puan kazanır. Kitaplıktaysa puanı 6,6125 olur. Sanatçı puanı, parçalarının puanları toplamıdır. Çubuklar puanları filtrelenmiş listedeki en yüksek puanla karşılaştırır.

Geniş kapsamlı geçmiş eksik olsa bile standart geçmişin yerini alır. Sanatçı, parça, zaman ve süre aynıysa kayıt bir kez sayılır. Aynı adla yayımlanan farklı kayıtlar birleşebilir, farklı yazımlar ayrı sayılabilir. Grafikte geçerli dinleme olan en fazla 12 ay görünür. Daha eski aylara dönem menüsünden ulaşabilirsin.

## Gizlilik ve sınırlar

Analiz tarayıcının belleğinde, arka planda yapılır. İzleme kodu, dış kütüphane veya otomatik kalıcı kayıt yoktur. Arama bağlantısını açtığında sorgu YouTube Music’e gider. Sayfayı kapatmak veya temizlemek indirilen dosyaları silmez. Kişisel arşivlerini, raporlarını, listelerini ve B yüzünü paylaşmadan önce içeriklerini kontrol et. [Spotify’ın veri açıklamaları](https://support.spotify.com/us/article/understanding-your-data/).

Güvendiğin arşivleri, Web Workers ve ham DEFLATE destekleyen güncel bir tarayıcıda aç. ZIP64 veya şifreli arşivleri önce çıkar. Her JSON en fazla 100 MB, toplam açılmış veri en fazla 400 MB olabilir. Aktarım listesi 500 parçayla, kayıtlı liste dosyası 8 MB ile sınırlı. Büyük dosyalar cihazının belleğini aşabilir.

Geliştirmek için Node.js 24 veya daha güncel bir sürümle `node build.mjs` ve `node --test` çalıştır. Ayrıntılar [katkı rehberinde](CONTRIBUTING.md).

TasteRelay bağımsız bir açık kaynak projesidir. Spotify, Google ve Soundiiz ile kurumsal bağı yoktur.
