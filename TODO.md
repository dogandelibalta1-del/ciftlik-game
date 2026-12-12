# Açık işler ve kabul ölçütleri

## Çok oyunculu deneme öncesi

- [ ] Özel sürümü sahibinin gerçek oturumunda aç. Masaüstünde kaydet, fiziksel iPhone ve Android'de aynı hesaptan devam et. Yalnızca açıkça izin verilen deneme hesaplarıyla ziyaret ve hediye akışını canlı D1 üzerinde tekrar et.
- [ ] Bağımsız kurulum için gerçek gönderici alan adını yapılandır. Doğrulama, bağlantının süresi, yeniden gönderim, iOS e-posta uygulamasından geri dönüş ve şifre sıfırlamayı gerçek posta kutularıyla sınamadan açık kayıt başlatma.
- [ ] `tests/browser.mjs` senaryosunu yerel Chromium ile çalıştır. Gerçek cihazlarda çentik, ana ekrana ekleme, iki parmak, tam ekran, sekme uykusu ve mobil klavyeyi dene. Komut işlendiği anda bağlantıyı keserek aynı isteğin yeniden denendiğini tarayıcıda doğrula.
- [ ] Tasarım, erişilebilirlik ve bağımsız güvenlik incelemesi yap. Oturum politikaları, limit maliyetleri, hesap silme sonrası denetim kayıtları ve kullanıcıya ait yüklemelerin saklama süresini gözden geçir.

## Oynanış ve görsel çalışma

- [ ] Hayvanların bekleme, adım ve beslenme pozlarına ara kareler ekle. Çarpışmasız, birden çok karede serbest dolaşım henüz yok. Yalnız kendi karolarında hareket ediyorlar.
- [ ] Binaların yön değiştirmesi için ikinci açıdan özgün çizimler hazırla. Yön düğmesini yalnız uygun görsel eşleşince aç. Taban ölçülerini anahtar binalarda kare kare gözden geçir. Özellikle dar sera, su çarkı ve değirmen kanatlarının hizasını yakın planda incele.
- [ ] Filiz, küçük bitki ve solmuş aşamalarındaki ortak çizimleri türe özgü varyantlarla zenginleştir. Özgün ses sentezini daha uzun müzik, daha çeşitli hayvan kayıtları ve mevsim ambiyansıyla geliştir.
- [ ] Ekonomi denemelerini farklı çevrim süreleri, tesis yatırımları, uzun ara verme, alanı pahalı süslerle doldurma ve düşük bakiye koşullarına genişlet. Yemin zaman tasarrufu ile satış değerini gerçek oyuncu verileriyle yeniden dengele.
- [ ] Görev editörünü hasat şablonunun ötesine taşı. Birden fazla etkinliği planlama, geçmiş sonuçlar, yarışma derecelerine ayrı ödüller ve oyuncu seviyesine göre tarif açma seçeneklerini değerlendir.
- [ ] Mevcut tabanları değiştirirken kayıtlı çiftliklerin çakışmalarını önceden tarayan bir geçiş aracı ekle. Büyük animasyonları nesne depolamaya taşı. Yüklenen görseller için alfa kalitesi, kare hizası ve sunucuda piksel boyutu denetimi ekle.

## Ölçüm ve mağaza hazırlığı

- [ ] Yalıtılmış bir test yayınında 100, 1.000 ve 2.000 kullanıcı senaryolarına ağ gecikmesi, kuyruk, tekrar gönderim, büyük çiftlik ve D1 yazma yoğunluğu ekle. Yanıt boyutu, p95, başarısız işlem, okunan satır ve maliyetleri izle. Yerel sonuçlardan canlı kapasite çıkarmadan önce ölç.
- [ ] Fiziksel telefonlarda 64 × 64 dolu arazi, yakın ve uzak ölçek, bellek ve pil profillerini çıkar. Gerektiğinde görüntü alanına göre bölümlendirme ve çiftlik kaydında değişen bölümleri gönderme uygula. 30 ve 60 FPS tasarım hedefidir.
- [ ] İstemci metinlerini dil sözlüklerine taşı. Mağaza isim uygunluğu, gizlilik belgeleri, hesap silme akışı, Capacitor paketleri, imzalama ve mağaza incelemesi ayrı teslimatlardır. Şu an kurulum biçimi web ve PWA'dır.

