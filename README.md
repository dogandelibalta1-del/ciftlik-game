# Yonca Vadisi

Türkçe, 2B izometrik çiftlik oyunu. Mobil tarayıcıda ve bilgisayarda çalışır. Bu dal, önceki denemeden bağımsız bir oyun içerir. Eski sürüm `main` dalında korunur. Geçici oyun adı Yonca Vadisi.

## İlk dakikan

1. Çapa ile boş kare seç ve **Toprak sür** düğmesine bas. Seçimi onaylamadan altın harcanmaz.
2. **Ekim** menüsünden çilek alıp aynı kareye ek. İlk çileğin 6 saniyede, sonraki çilekler 5 dakikada yetişir.
3. **Hasat** aracını hazır tarlalarda sürükle. Altının ilk kısmını hemen alırsın. Kalanı için **Depo** bölümünde satabilir, **Siparişler** panosuna teslim edebilir veya ürünü işleyebilirsin.
4. Reçel atölyesini kurup üç çilek ve dört altınla üretimi başlat. Sekiz dakika sonra bina üzerindeki sepet, reçelin hazır olduğunu gösterir.
5. **Düzenle** ile bir nesneye dokun veya alan seçip grup taşı. Kamera için araçtan çıkıp sürükle. İki parmağınla, fare tekerleğiyle veya + ve − düğmeleriyle ölçeği değiştir.

## Yerel kurulum

Node.js 24 ve npm ile test edildi. Node.js için alt sınır 22.18. GitHub dalını doğrudan indirmek için aşağıdaki komutları kullan.

```sh
git clone --single-branch --branch yonca-vadisi https://github.com/dogandelibalta1-del/ciftlik-game.git yonca-vadisi
cd yonca-vadisi
npm ci
npm start
```

Tarayıcıda [localhost:5173](http://localhost:5173) adresini aç. Sunucu yerel SQLite dosyasını ve tablolarını ilk çalışmada oluşturur. `FARM_FILE` farklı bir test veritabanı seçer. `PORT` dinleme portudur. Kod düzenledikten sonra `npm start` ile yeniden derle. `valley.sqlite` ve eşlik eden dosyalarını kaynak denetimine ekleme.

**Kayıt türü önemlidir.** Bağımsız sürüm misafir olarak açılır. Bu ilerleme yalnızca o tarayıcıda kalır. Sol üstteki portreden kayıt olunca hesaba bağlı ayrı bir çiftlik açılır. Misafir verileri bir sunucu hesabına taşınmaz. Yerel sunucuda aynı dosyayı kullandığın sürece kayıt korunur. Cloudflare kurulumu kendi D1 veritabanını kullanır. Özel çevrimiçi sürümde platform oturumu ilk ziyarette doğrudan hesaba bağlı çiftliği açar.

## Bağımsız Cloudflare kurulumu

`wrangler.jsonc` içindeki sıfırlı kimlik, yerel kullanıma ayrılmış bir yer tutucudur. Bağımsız bir yayın için kendi hesabında bir D1 veritabanı oluştur. Daha önce kurulmuş bir çiftlikte mevcut DB kimliğini koru.

```sh
npx wrangler login
npx wrangler d1 create yonca-vadisi
```

Dönen UUID değerini `wrangler.jsonc` dosyasındaki `d1_databases[0].database_id` alanına yerleştir. Bağlama adı `DB`, SQL dizini `drizzle` olarak kalmalı. Önce yerel deneme, ardından hedef veritabanı kontrolü ve yayın yap.

```sh
npm run check
npm test
npm run build
npx wrangler d1 migrations apply DB --local
npx wrangler deploy --dry-run
npx wrangler d1 migrations list DB --remote
npx wrangler d1 migrations apply DB --remote
npm run deploy
```

Gerçek kullanıcı almadan önce e-posta göndericisini kur. Parola sıfırlama ve doğrulama için Resend uyumlu gönderici, doğrulanmış e-posta adresi ve HTTPS oyun kökü gerekir. Linkler 30 dakika geçerlidir. Kayıttan sonra **Profil ve hesap → E-postamı doğrula** bağlantıyı yollar. Anahtar yoksa normal ekim ve kayıt çalışır, doğrulama gerektiren sosyal işlemler kapalı kalır.

```sh
npx wrangler secret put MAIL_KEY
npx wrangler secret put MAIL_FROM
npx wrangler secret put APP_ORIGIN
npx wrangler secret put ADMIN_ID
npx wrangler secret put DEVELOPER_ID
```

`APP_ORIGIN` için sonuna eğik çizgi koymadan kendi HTTPS adresini gir. İki rol için oyun içindeki profil penceresinin altındaki hesap UUID değerlerini kullan. Yetkiyi kullanıcı adına bağlama. Anahtar değerlerini kaynak koduna, komut geçmişine veya günlüğe yazma. `LOCAL_CODES` sadece yerel entegrasyon testi içindir. Gerçek yayında tanımlama. `npm run deploy` bağımsız paketi tekrar üretir. `SITE_BUILD=1` kimlik üstbilgilerini yalnızca güvenilir, özel yayın ortamında kullanır. Bu paketi internete doğrudan sunan bir Worker'a yükleme.

## Kontroller

| Komut | Kapsam |
| --- | --- |
| `npm run check` | TypeScript, kaynak ve test dosyaları |
| `npm test` | Oyun kuralları ve HTTP isteklerini bellek içi SQLite üzerinde işleyen sunucu |
| `npm run test:worker` | Özel sürümün derlenmiş Worker dosyası, Miniflare ve yerel D1 |
| `npm run test:load` | Aynı süreçte 100, 1.000 ve 2.000 yapay kullanıcıyla açılış ve işlem |
| `npm run e2e` | Açık yerel bağımsız sunucuda dört ekran boyutuyla Playwright senaryosu |

Son iki sunucu testi özel sürümü `dist` içine yazar. Tarayıcı testi için önce bir terminalde `npm start`, diğerinde Chromium yürütülebilir dosyasının yolunu `CHROMIUM_PATH` ortam değişkenine tanımlayıp `npm run e2e` çalıştır. Kodda kullanılan `playwright-core` yanında tarayıcı gelmez. Test yalnızca yerel hedefi kabul eder.

## Devam ederken

[Oyun tasarımı](GAME_DESIGN.md) • [Mimari](ARCHITECTURE.md) • [Geliştirme günlüğü](DEVELOPMENT_LOG.md) • [Açık işler](TODO.md) • [Görsel üretim notları](ART_DIRECTION.md)

Görsellerin paketlenmiş sürümleri `public/art` altındadır. Nunito yazı tipinin lisansı derlenmiş istemcide `nunito-license.txt` adıyla bulunur. Gerçek para ödemesi yoktur.
