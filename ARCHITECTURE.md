# Mimari

## İstemci ve sunucu sınırı

TypeScript kodu esbuild ile iki pakete ayrılır. `dist/client` statik dosyaları ve `dist/server/index.js` tek bir ESM Worker'ı içerir. `scripts/local.mjs` aynı istek işleyicisini Node üzerinde çalıştırır. `scripts/sqlite.mjs`, D1 için yazılan hazırlanmış SQL ifadelerini yerel SQLite'a uyarlar. Özel yayında `DB` bağlamasıyla D1 kullanılır. `wrangler.jsonc` bağımsız kurulum içindir.

| Kaynak | İşlev |
| --- | --- |
| `src/game/catalog.ts` | Ekonomi, seviye eğrisi, nesne boyutları, süreler ve tarifler |
| `src/game/space.ts` | İzometrik dönüşüm, hücre ve kenar dizinleri, görünme sırası, çizgi ve dikdörtgen |
| `src/game/farm.ts` | İlk yerleşim, komut doğrulaması, toplu maliyet, ekim, alışveriş, üretim ve düzenleme |
| `src/game/growth.ts` | Bitki aşamaları ve zamanlı nesne durumları |
| `src/game/inventory.ts` | Depo kullanımı, ilk ödeme, satış değeri ve hediye nesneleri |
| `src/game/progression.ts` | Deneyim, seviye, günlük seri ve takvim yenilemeleri |
| `src/game/missions.ts` | Açılabilir siparişler, tek seferlik hedefler ve başarımlar |
| `src/web/main.ts` | İstemci oturumu, araç seçimi, paneller, market, eğitim, yeniden deneme ve HUD |
| `src/web/input.ts` | Pointer Events, sürükleme, kaydırma ve iki parmak hareketi |
| `src/web/scene.ts` | Kamera, görüntü alanı, çizim, efektler, hayvan pozları ve isabet kontrolü |
| `src/web/assets.ts`, `src/web/atlas.json` | Alfa içeren atlaslar, kaynak dikdörtgenler, önbellek, yol ve çit çizimi |
| `src/web/management.ts`, `src/web/sound.ts` | Yetkili paneller ve Web Audio |
| `src/server/index.ts` | HTTP, aynı köken, istek boyutu, rol ve kayıt denetimleri |
| `src/server/store.ts` | Veri erişimi, hız sınırlama ve çoklu yazma |
| `src/server/accounts.ts` | Bağımsız oturumlar ve güvenilir platform kimliği |
| `src/server/social.ts` | Arkadaşlık, karşılıklı erişim, hediye, sulama, ziyaret, yarışma ve sıralama |
| `src/server/admin.ts` | Katalog, görsel ayarı, duyuru, yarışma, yönetim ve denetim kaydı |

## Bir eylemin ömrü

1. İstemci tıklamayı kamera dönüşümünün tersiyle karoya çevirir. `validCells` aynı hücreyi tek kez sayar, uygun olmayanları eler ve tahmini maliyeti üretir.
2. Hesaplı oyunda tarayıcı eylemi, son sunucu sürümünü (`rev`) ve bir istek kimliğini (`nonce`) kullanıcıya özel bekleme anahtarına kaydeder. Aynı anda bir komut gönderilir. Misafir kaydı ayrı yerel alandadır.
3. Worker sahibi oturumdan belirler. Geçerli kuralları ve çiftliği okur. Bilinen istek kimliği güncel kaydı döndürür. Eski sürüm 409 yanıtıyla yeniden eşitleme gerektirir.
4. Sunucu saatine göre `apply` komutun fiyat, konum, erişim ve büyüme kurallarını tekrar uygular. Zamanlar mutlak milisaniyedir. Hesaplı oyunda cihaz saati geçerli hasat tarihini belirleyemez.
5. İşlem günlüğü ve çiftlik güncellemesi tek D1 `batch` işlemindedir. Sahip ve revizyon çiftinin benzersizliği yarışan bir yazıyı reddeder. Sosyal işlemlerde iki çiftliğin kayıtları aynı gruptadır. İşlem başarısız olursa bellekteki değişiklik atılır.
6. İstemci dönen kaydı kullanır. Onay kaybolursa saklanan komutu aynı kimlikle tekrar yollar. Bağlantı olmadan hesaba yeni kazanç yazılmaz. Görsel önbellek API yanıtlarını saklamaz.

## HTTP yüzeyi

Aksi belirtilmedikçe aynı kökenden `POST` ve JSON kullanılır. Başarılı yanıtlarda `now` sunucu saatidir. Hata metni `error` alanındadır. Hesap oluşturma ve şifre uçları bağımsız mod içindir.

| Yol | İstek |
| --- | --- |
| `/api/state` | Boş nesne. Oturum, roller, çiftlik, revizyon ve kural eklerini döndürür |
| `/api/act` | `op`, `rev`, `nonce` ve eyleme göre `cells`, `id`, `uid`, `uids`, `qty` veya `recipe` |
| `/api/directory` | `sort` ve isteğe bağlı `term`. Sıralama, komşular ve talepler |
| `/api/social` | `other` ve `op`. Ziyaret salt okunur. Yazma işlemlerinde revizyon ve istek kimliği gerekir |
| `/api/admin` | `overview`, `inspect`, `gift`, `item`, `art`, `news`, `event` |
| `/api/sprite/{uuid}` | GET ile sürümlenmiş PNG veya WebP |
| `/api/profile` | Gösterilen ad, çiftlik adı ve avatar numarası |
| `/api/register`, `/api/login`, `/api/logout`, `/api/delete` | Bağımsız hesap açma ve oturum işlemleri |
| `/api/resend`, `/api/verify`, `/api/forgot`, `/api/reset` | Tek kullanımlık doğrulama ve yenileme bağlantıları |

## Depolama ve yetkiler

`drizzle/0001_farm.sql` kullanıcılar, oturumlar, tek kullanımlık bağlantılar, çiftlikler, işlem günlüğü, sosyal ilişkiler, hız sınırları, ayarlar ve yönetim kaydını kurar. `drizzle/0002_art.sql` yüklenmiş görselleri ekler. Yeni şema için yeni bir numara kullan. SQL ifadelerinin arasına `--> statement-breakpoint` koy. Uygulanmış bir geçişi geri dönüp düzenleme.

Her çiftliğin nesneleri, koordinatları, sayaçları, kuyrukları, deposu, elması, görevleri ve son düzenlemesi `farms.data` içinde tek JSON kaydıdır. Sıralama ve ekonomi için gereken özet sütunları ayrıca tutulur. Bu seçim birden fazla hücrenin tek işlemde değişmesini kolaylaştırır. Büyük çiftliklerde her komutun okuduğu ve yazdığı bayt sayısı büyür. Oyun başına 1,5 milyon karakterlik uygulama sınırı vardır. Tam dolu uç durumlarda bölgesel kayda geçiş incelenmeli.

Bağımsız modda kullanıcı parolası rastgele tuzla PBKDF2-SHA256 üzerinden türetilir. Oturum belirteçlerinin ve tek kullanımlık kodların özetleri saklanır. Oturum çerezi HttpOnly, Secure ve SameSite=Lax olarak ayarlanır. Yerel doğrulama kodları yalnızca test ortamında açılmalıdır. Bağımsız yönetim ve atölye rolleri ayrı hesap kimlikleriyle belirlenir. Özel yayında platform tarafından doğrulanan kullanıcı kimliği esas alınır. Sahip rolü sunucu sırrıyla karşılaştırılır. Hiçbir istemci parametresi sahibi seçemez.

## İzometrik motor

`u = 64(x − y)` ve `v = 32(x + y)` dönüşümü 128 × 64 mantıksal piksel verir. Bir bina tabanındaki her hücreyi, bir çit iki köşe arasındaki tek kenarı işgal eder. Kamera kaydırması, ekranın piksel oranı ve yakınlaştırma oyun koordinatlarından ayrı uygulanır. Tam tabanların ekrandaki izdüşüm aralıkları karşılaştırılıp arka ve ön bağımlılıkları üzerinden sıralanır. Sıra çiftlik değiştiğinde hesaplanır. Çim, zemin ve yol dokuları yeniden kullanılır. Görünür alan dışında kalan çizimler atlanır. Hayvan hareketi ilgili karonun içindedir.

Canvas 2D ile atlas kırpması, aynı zemin üzerinde vektörel çit ve yol eklemleri, çizgi ve yerleşim önizlemeleri tek çizim bağlamını paylaşır. Çalışma zamanında ek bir grafik kitaplığı gerekmez. PixiJS ve WebGL'e geçişi belirleyecek veri, yoğun arazilerde fiziksel cihaz kare süreleridir. Sunucu her bitki için zamanlayıcı çalıştırmaz. Sürekli bağlantıya gerek duyulmayan bu sürümde yeni durum giriş, işlem ve sekmeye dönüşte alınır.
