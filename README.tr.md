# TasteRelay

**Spotify’da tekrar tekrar dinlediğin parçaları bul ve YouTube Music’te nereden başlayacağını seç.** Uygulama kayıtlı şarkılarını ve hiç beğeni vermeden sık sık açtığın parçaları birlikte değerlendirir.

[**Projeyi ZIP olarak indir**](https://github.com/atasardacagan/TasteRelay/archive/refs/heads/main.zip) · [English](README.md) · [MIT lisansı](LICENSE)

## Kullanım

1. İndirdiğin proje ZIP’ini çıkar. İçindeki **TasteRelay.html** dosyasını güncel bir masaüstü tarayıcısında aç. Gerekirse sağ üstten Türkçeyi seç.
2. **Örnekle dene** düğmesiyle kurgusal verileri incele. Kendi verilerin için [Spotify gizlilik sayfasından](https://www.spotify.com/account/privacy/) geniş kapsamlı dinleme geçmişini iste. İstersen hesap verilerini de iste.
3. **ZIP veya JSON seç** düğmesiyle Spotify’dan gelen arşivleri birlikte seç. Her yeni seçim önceki analizi temizler. ZIP açılamazsa içindeki müzik geçmişi JSON dosyalarını ve varsa YourLibrary.json dosyasını birlikte seç.
4. **Başlangıç seçkisi** en çok 30 şarkı ve sanatçı başına en çok iki parça gösterir. Son 90 günü tüm geçmişle karşılaştır. **Sanatçılar** ve **Şarkılar** görünümlerinde diğer sonuçlara ulaşabilirsin.
5. Kendi arşivinde bir sonucun yanındaki **YT Music ↗** bağlantısıyla sanatçı veya parçayı ara. Doğru kaydı bulduğunda beğenebilir, sanatçıya abone olabilirsin. Sanatçı seçimi ekranında her isim görünmeyebilir.

Uygulama otomatik dinleme yapmaz, hesabında değişiklik yapmaz. Dinleme tarihleri ve öneri algoritması aktarılmaz. Müzik türü etiketleri tahmin edilmez.

## Puanlama

Seçilen dönem arşivdeki son geçerli dinleme gününde biter. Günler UTC’ye göredir. Atlanan parçalar, tanınabilen gizli oturumlar, podcast’ler, sesli kitaplar ve 30 saniyeden önce kesilen dinlemeler çıkarılır. Kısa bir şarkıyı tamamladıysan sayılır. Standart geçmişte bu bilgilerin bazıları eksik olabilir.

Dinleme başına en çok dört dakika puanlanır. Her dakika bir puan kazandırır, tamamlanan dinlemelerde bu değer %25 artar. Parçaya dinlendiği her farklı gün için iki puan eklenir. Kitaplıkta bulunan parçanın toplam puanı %15 artar. Sanatçı puanı, parçalarının puanları toplamıdır.

İki geçmiş türü birlikte seçildiğinde yalnızca geniş kapsamlı geçmiş kullanılır. Bu arşiv eksikse bazı dönemler görünmeyebilir. Aynı sanatçı, şarkı, zaman ve süredeki kayıtlar bir kez sayılır. İsimleri aynı olan farklı kayıtlar birleşebilir.

## Gizlilik

Analiz cihazında çalışır. Arama bağlantısı yalnızca seçtiğin sorguyu YouTube Music’e iletir. CSV çıktısı filtrelenmiş listenin tamamını içerir. Sanatçı görünümünde bir örnek şarkı ve sanatçının toplam dinlenmesi gösterilir. Sayfayı kapatsan da indirdiğin CSV cihazında kalır. Arşivlerini ve gerçek verilerini GitHub’da paylaşma.

Her JSON için 100 MB, toplamda 400 MB açılmış veri sınırı vardır. Çok büyük dosyalar cihazın belleğini aşabilir. ZIP64 veya şifreli arşivleri önce çıkar. Katkı sunmak için [geliştirici rehberini](CONTRIBUTING.md) inceleyebilirsin.
