# Geliştirme günlüğü

## 12 Aralık 2026 · Yonca Vadisi 0.1.0

### Durum

Yeni oyun `dogandelibalta1-del/ciftlik-game` deposunun `yonca-vadisi` dalında geliştirildi. Eski oyunun ana dalına dokunulmadı. Özel test yayını için platform oturumu ve D1, bağımsız kurulum için e-posta ve şifre akışı ayrıldı. Gerçek para alışverişi yok. Genel oyuncu erişimi kapalı.

### Geliştirme sırası ve dosyalar

1. `package.json`, `package-lock.json`, `tsconfig.json`, `wrangler.jsonc`, `scripts/` ve `drizzle/` ile TypeScript, sunucu sözleşmesi, şema ve yerel SQLite çalışması kuruldu.
2. `src/game/space.ts`, `src/web/scene.ts`, `src/web/input.ts` ve `src/web/assets.ts` ile 2:1 dönüşüm, kamera, taban çakışması, kenar çitleri, yönlü yollar ve yerleşim önizlemesi eklendi.
3. `public/art/`, `public/icon192.png`, `public/icon512.png` ve `src/web/atlas.json` ile 13 özgün kayıpsız WebP atlası ve 246 çizim hücresi paketlendi. Ürün ve meyve simgeleri, genç bitkiler ve hayvan pozları ayrı işlendi.
4. `src/game/catalog.ts`, `farm.ts`, `growth.ts`, `inventory.ts`, `progression.ts` ve `missions.ts` ile ekim, hasat, seviye, ağaç, yem, kuyruk, depo, sipariş, geri alma, yarışma ve ödül kuralları bağlandı. Genişlemede eski koordinatlar korunuyor.
5. `src/server/index.ts`, `store.ts`, `accounts.ts`, `social.ts` ve `admin.ts` ile kalıcı hesap, çakışan işlemleri reddetme, kayıt ve ziyaret ayrımı, komşuluk, sezon puanları, yetki ve işlem geçmişi eklendi.
6. `src/web/main.ts`, `management.ts`, `sound.ts`, `public/index.html`, `farm.css`, `sw.js` ve `app.webmanifest` ile Türkçe dokunmatik arayüz, eğitim, atölye, ses ve ana ekrana ekleme desteği tamamlandı.
7. `tests/` altında oyun, HTTP, derlenmiş Worker, yerel yük ve tarayıcı senaryoları hazırlandı. `README.md`, `GAME_DESIGN.md`, `ARCHITECTURE.md`, `ART_DIRECTION.md`, `TODO.md` ve `AGENTS.md` proje devamlılığı için eklendi.

### Kararlar ve veritabanı

- TypeScript ile Canvas 2D kullanıldı. Aynı bağlamda vektör çizimi, dokular, saydam atlaslar ve önizlemeler var. Ek çalışma zamanı bağımlılığı yok. Fiziksel cihazda PixiJS ile karşılaştırmalı performans ölçümü yapılmadı.
- Başlangıç adı Yonca Vadisi. Normal para altın, ikinci para elmas. Hasatta yaklaşık %25 anında ödenir. Kalan değer depodan satış, sipariş veya işleme ile değerlendirilir. Tek üründen iki defa tam ödeme çıkmaz.
- `0001_farm.sql` ana kayıtları, ilişki ve günlük tablolarını, `0002_art.sql` özel görselleri kurar. Hesap, revizyon ve işlem kimliği D1 toplu yazmada kontrol edilir. Ayrı bitki zamanlayıcısı yoktur.
- Özel yayında hesap sunucuda doğrulanmış platform kimliğine bağlıdır. Bağımsız dağıtım için ayrı D1 kimliği gerekir. Hiçbir gerçek anahtar veya yerel oyuncu kaydı kaynakta yer almaz.

### Bulunan hatalar ve düzeltmeler

- Açılışta kamera merkez düğmesinin kimliği eksikti. Kimlik bağlandı, çiftlik tekrar açıldı.
- Dar ekranda alt araçlar taşıyordu. Küçük ekran stilleri ve gösterge genişliği değiştirildi. 320 piksel genişlikte yeniden gözden geçirildi.
- Başlangıçtaki hazır ürünler kendi çileğini yetiştirme eğitim adımını geçirebiliyordu. Oyuncunun ektiği çilek ayrıca sayılıyor.
- İşlenmiş ürünün katalogdaki yerleştirilebilir nesneler arasında aranması bazı koleksiyon hesaplarını bozabiliyordu. Ürün ve nesne kimlikleri ayrıldı. Geçmiş kayıtta beklenmeyen kimliklere karşı test eklendi.
- Toplu taşımada hedefin engellenmesi halinde parçaların bir kısmının kayması önlendi. Çitler gruba dahil edildi. Depoya kaldırılan ağaç ve hayvanların zamanı yerleştirmeye kadar durur.
- Worker paketindeki uyumsuz dışa aktarım temizlendi. Derlenmiş ESM yerel Worker çalışma ortamında tekrar sınandı.

### Test kayıtları

| Deneme | Gözlem |
| --- | --- |
| `npm run check` | TypeScript geçti |
| `npm test` | 18 test geçti, hata yok. Yerleşim, büyüme, ücret, sıra, geçiş, görevler, iki oturum, sosyal, yönetim ve aynı isteğin tekrarı |
| `npm run test:worker` | Bir ek test geçti. Yerel Miniflare ve D1 üzerinde paketlenmiş Worker, kimliksiz erişim, sahip ve ziyaretçi rolleri, kayıt ve işlem tekrarı |
| Ekonomi örneği | Altışar çilek ekilip 60 turda 360 ürün satıldı. En düşük bakiye 952, son bakiye 4.450, son seviye 13 |
| Dolu arazi | 4.096 nesne birer kez sıralandı. Bir koşuda 36 ms. Bu süre çizim süresi veya FPS değildir |
| Manuel tarayıcı | Masaüstü 1363 × 936. Dört karelik hasatta 30 altın ve 18 XP, yenilemede 1.030 altın. Market açıldı. Dikey görünümde tek sürüm, çilek ekimi, bekleme ve hasat sonrası 1.026 altın |
| Boyut kontrolü | 390 × 844, 844 × 390 ve 320 × 480 tarayıcı görünümleri. Fiziksel telefon kullanılmadı |
| Wrangler | Yerel D1 geçişleri uygulandı. Tekrar kontrolde bekleyen geçiş yok. Bağımsız dağıtım provasında DB ve ASSETS bağlamaları tanındı |

### Yerel yük denemesi

12 Aralık'taki ölçümde aynı Node sürecinde ayrı sentetik kimliklerle önce açılış, sonra tek kare sürme istekleri topluca başlatıldı. Derlenmiş kod ve bellek içi SQLite kullanıldı. Her çiftlikte 999 altın ve bir günlük satırı doğrulandı.

| Kullanıcı | Açılış p95 | Sürme p95 |
| ---: | ---: | ---: |
| 100 | 64 ms | 79 ms |
| 1.000 | 511 ms | 583 ms |
| 2.000 | 1.058 ms | 1.103 ms |

Bunlar canlı trafik ölçümü değildir. Ağ, gerçek D1 yazma gecikmesi ve uç cihaz çizimi kapsam dışında. Kullanıcı kapasitesi garantisi verilmedi.

### Kalan doğrulamalar

Tarayıcı kontrolleri son atölye, yarışma, grup taşıma ve atlas eklemelerinden önce yapıldı. Son değişiklikler kod ve sunucu testleriyle denetlendi. Playwright senaryosu yazıldı, burada çalıştırılmadı. Gerçek posta teslimi, gerçek cihazlar, fiziksel internet kesintisi, uzun süreli ekonomi ve birden fazla canlı kullanıcı henüz doğrulanmadı. Öncelikler ve kabul ölçütleri [açık işler](TODO.md) dosyasında.

## 12 Aralık 2026 · İlk yükleme iyileştirmesi

İlk özel yayın etkinleşti. Canlı DB bağlantısında beklenen 10 tablo ve ilk çiftlik kaydı görüldü. Otomatik yayın görseli yükleme ekranında kalmıştı. İlk durum istekleri kısa sürede iptal edilmiş görünüyordu. Bu yüzden açılışta sıralı beklemeler kaldırıldı.

- `public/index.html` ana betik ve üç temel atlasın indirilmesini öne alır. `src/web/main.ts` ilk kayıt okumasını resimlerin çözülmesini beklemeden başlatır. Gecikmiş eski bir yanıt yeni revizyonun üzerine yazılmaz.
- `src/web/scene.ts` önbelleğe alacağı çim dokusunu daha az işlemle hazırlar. `src/server/index.ts` kimlik kontrolünden sonraki bağımsız veritabanı işlerini birlikte başlatır. Yetki, hız sınırı ve yazma kuralları korunur. Şema değişmedi.
- Tür kontrolü, 18 uygulama testi ve bir paketlenmiş Worker testi tekrar geçti. Aynı yerel yük denemesinde 100, 1.000 ve 2.000 çiftliğin hepsi kayıt doğrulamasından geçti. Açılış p95 değerleri sırasıyla 77, 483 ve 1.113 ms, ilk sürme p95 değerleri 65, 670 ve 1.138 ms oldu. Bu ölçüm gerçek cihazda ilk çizim süresini içermez.

