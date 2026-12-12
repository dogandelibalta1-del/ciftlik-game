# Yonca Vadisi oyun tasarımı

Oyuncu, tepeden bakılan iki boyutlu bir arazide kendi çiftliğini düzenler. Renk, ölçek ve kısa eylemler erken sosyal çiftlik oyunlarını anımsatır. Binaların yeri ve hangi ürünlerin ne zaman ekileceği oyuncunun kararıdır. Sezonlar temel üretimi durdurmaz. İsim geçicidir ve arayüzün ilk dili Türkçedir.

## Başlangıç ve ilerleme

İlk çiftlik 12 × 12 karo, 1. seviye, 1.000 altın, 10 elmas ve 80 depo yeriyle açılır. Bir ev, kırmızı ahır, elma ağacı, iki tavuk, 18 tarla ve taş yolla çevrili küçük bir bahçesi vardır. Birkaç hazır ürün, oyuncunun ilk dakika içinde hasat ve satış yapmasını sağlar. Eğitim isteğe bağlıdır. Kendi ektiğin ilk çilek 6 saniyede yetişir. İlk toplu ekimde bu ayrıcalık yalnızca ilk kareye verilir.

Bir sonraki seviye için gereken XP, mevcut seviye L olmak üzere `round(20 + 9L + 2L^1.68)` ile belirlenir. Üst sınır 100. Her atlamada yeni seviyenin beş katına 40 eklenerek altın verilir. Beşin katlarında bir elmas eklenir. Elmas özel süslerde ve süreli bir ürünü hemen hazır yapmakta kullanılır. Normal ilerleme için elmas gerekmez. Gerçek para alışverişleri kapalıdır.

| Hedef alan | Seviye | Altın |
| --- | ---: | ---: |
| 14 × 14 | 3 | 750 |
| 16 × 16 | 6 | 1455 |
| 18 × 18 | 10 | 2823 |
| 20 × 20 | 14 | 5476 |
| 24 × 24 | 20 | 10624 |
| 28 × 28 | 28 | 20610 |
| 32 × 32 | 40 | 39983 |
| 40 × 40 | 55 | 77566 |
| 48 × 48 | 72 | 150479 |
| 64 × 64 | 90 | 291929 |

## Hasat ve gelir

Toprak sürme bir altındır. Tohum ekildiğinde süre ve son hasat tarihi kaydedilir. Sürenin %12, %38 ve %68'inde sırasıyla filiz, küçük bitki ve gelişen ürün görünür. Süre tamamlandığında olgun, hasat penceresi dolduğunda solmuş görünür. Solmuş ürün ve anız yeniden sürülebilir.

Toplam değerin dörtte biri yukarı yuvarlanıp hasatta ödenir. Kalan tutar depodaki ürünü satarak alınır. Siparişler kalan satış değeri üzerinden %35 prim ve XP verir. İşlemeye ayrılan hammadde depodan düşer. Tablodaki net tutar altınla alınan tohumu ve bir kez toprak sürmeyi içerir. Sipariş bonusu ve seviye ödülleri dahil değildir. XP sütunu ekim ve hasadı ayrı gösterir. Solma sütunu olgunlaştıktan sonraki süreyi belirtir.

| Ürün | Seviye | Dakika | Tohum | Toplam | Net | XP | Solma (sa.) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Çilek | 1 | 5 | 7 | 15 | 7 | 1 + 3 | 6 |
| Marul | 1 | 10 | 9 | 20 | 10 | 1 + 4 | 6 |
| Turp | 2 | 15 | 11 | 24 | 12 | 1 + 4 | 6 |
| Havuç | 2 | 30 | 14 | 32 | 17 | 1 + 5 | 6 |
| Buğday | 2 | 60 | 18 | 41 | 22 | 1 + 6 | 6 |
| Domates | 3 | 120 | 23 | 54 | 30 | 1 + 7 | 6 |
| Salatalık | 4 | 120 | 24 | 56 | 31 | 2 + 7 | 6 |
| Patates | 5 | 180 | 28 | 66 | 37 | 2 + 9 | 6 |
| Soğan | 6 | 240 | 31 | 75 | 43 | 2 + 10 | 8 |
| Biber | 7 | 240 | 32 | 77 | 44 | 2 + 10 | 8 |
| Patlıcan | 8 | 360 | 38 | 91 | 52 | 2 + 11 | 12 |
| Mısır | 8 | 360 | 39 | 93 | 53 | 2 + 11 | 12 |
| Bezelye | 9 | 480 | 43 | 104 | 60 | 3 + 13 | 16 |
| Fasulye | 10 | 480 | 44 | 106 | 61 | 3 + 13 | 16 |
| Lahana | 11 | 600 | 49 | 117 | 67 | 3 + 14 | 20 |
| Ayçiçeği | 12 | 720 | 53 | 127 | 73 | 3 + 15 | 24 |
| Karpuz | 13 | 720 | 54 | 129 | 74 | 3 + 15 | 24 |
| Kavun | 14 | 720 | 55 | 131 | 75 | 3 + 15 | 24 |
| Pirinç | 15 | 960 | 61 | 147 | 85 | 4 + 17 | 32 |
| Balkabağı | 16 | 960 | 62 | 149 | 86 | 4 + 17 | 32 |
| Pamuk | 18 | 1080 | 65 | 157 | 91 | 4 + 18 | 36 |
| Brokoli | 20 | 1080 | 66 | 159 | 92 | 4 + 18 | 36 |
| Sarımsak | 22 | 1200 | 69 | 167 | 97 | 4 + 19 | 40 |
| Lavanta | 24 | 1440 | 74 | 180 | 105 | 4 + 21 | 48 |
| Üzüm | 26 | 1440 | 75 | 182 | 106 | 5 + 21 | 48 |
| Şeker kamışı | 28 | 1440 | 76 | 184 | 107 | 5 + 21 | 48 |
| Kırmızı lahana | 30 | 1440 | 77 | 186 | 108 | 5 + 21 | 48 |
| Kahve | 34 | 2160 | 89 | 217 | 127 | 5 + 25 | 72 |
| Ananas | 38 | 2880 | 99 | 243 | 143 | 5 + 29 | 96 |
| Kakao | 42 | 2880 | 100 | 245 | 144 | 5 + 29 | 96 |

## Meyve, hayvan ve üretim

15 ağaç türünün gövdesi sabit kalır. Önce ham, sonra olgun meyveler belirir. Ağaç yeni çevrimini hasatta başlatır. Hayvanlar satın alındıklarında ilk çevrime girer. Sonraki ürün için üç altın veya bir çuval yem gerekir. Besleyici yem süreyi yarıya indirir. Hayvanlar ölmez. Yer kaplayan bir ağacı veya hayvanı depoya kaldırmak sayacını durdurur. Oyundan çıkmak arazideki sayaçları durdurmaz.

| Hayvan | Ürün | Seviye | Dakika | Alım | Ürünün toplam değeri |
| --- | --- | ---: | ---: | ---: | ---: |
| Tavuk | Yumurta | 1 | 15 | 60 | 14 |
| İnek | Süt | 3 | 60 | 190 | 39 |
| Koyun | Yün | 4 | 120 | 240 | 54 |
| Keçi | Keçi sütü | 5 | 75 | 210 | 47 |
| Ördek | Ördek yumurtası | 2 | 30 | 100 | 21 |
| Kaz | Kaz yumurtası | 6 | 45 | 160 | 32 |
| Hindi | Hindi tüyü | 7 | 180 | 300 | 64 |
| Domuz | Trüf | 9 | 240 | 450 | 95 |
| At | Binicilik bileti | 10 | 360 | 630 | 140 |
| Tavşan | Angora yünü | 3 | 45 | 120 | 26 |
| Arı | Bal | 6 | 90 | 280 | 62 |

Üretim tesisi iki sırayla başlar, altı yükseltmeyle sekize çıkar. Sıradaki her ürün bir öncekinden sonra başlar. Ürün alınırken 15 XP verilir. Kuyruk boşalmadan tesis satılamaz veya depolanamaz. Aynı un iki farklı değirmende üretilebilir.

| Tesis | Malzeme | Ürün | Dakika | Masraf | Satış |
| --- | --- | --- | ---: | ---: | ---: |
| Yel değirmeni | 2 Buğday | Un | 10 | 4 | 96 |
| Su değirmeni | 2 Buğday | Un | 7 | 6 | 96 |
| Fırın | 1 Un | Köy ekmeği | 15 | 6 | 136 |
| Fırın | 1 Un + 2 Yumurta | Kek | 25 | 12 | 192 |
| Süt işleme tesisi | 2 Süt | Krema | 20 | 8 | 126 |
| Peynir mandırası | 3 Süt | Peynir | 35 | 12 | 210 |
| Reçel atölyesi | 3 Çilek | Çilek reçeli | 8 | 4 | 70 |
| Reçel atölyesi | 2 Kiraz | Kiraz reçeli | 20 | 7 | 102 |
| Yem fabrikası | 1 Mısır | Besleyici yem | 10 | 3 | 112 |
| Dokuma atölyesi | 2 Yün | Kumaş | 25 | 12 | 187 |
| Yağ presi | 2 Ayçiçeği | Ayçiçek yağı | 40 | 14 | 318 |
| Bal üretim tesisi | 2 Bal | Süzme bal | 30 | 10 | 195 |
| Arıcılık tesisi | 1 Bal | Balmumu | 15 | 7 | 102 |

## Düzenleme ve komşuluk

- 15 bina ve 11 üretim tesisi, 50 dekorasyon, 5 dekoratif araç, 2 özel süs, 7 yol ve 7 çit bulunur. Çitler iki köşe arasında bir kenar kaplar. Yön değiştirebilen parçalar çitlerdir. Yollar dört komşudan birleşim maskesi çıkarır.
- Kırmızı yerleşim engeli, yeşil yerleşim geçerli konumu gösterir. Grup taşımada bütün parçaların uygun olması gerekir. Ekim ve sürme gibi toplu işlerde yalnız uygun kareler ücretlendirilir. Bir grubun taşınması, temizlik veya depolama sonraki çiftlik eylemine kadar tek adımda geri alınır. Satış onay ister. Bedel, ödenen altının aşağı yuvarlanmış yarısıdır. Başlangıç eşyası ve elmaslı eşya altın getirmez.
- Günlük hediye dizisi 75 altın, 12 çilek tohumu, 40 XP, 150 altın, gül çalısı, 3 elmas, kupa ve 250 altındır. Otuz günlük seri kalp ağacı verir. Gün sınırı Türkiye saatiyle gece yarısı, hafta sınırı pazartesidir.
- Komşular bir başka çiftliğe günde bir kez 15 altın aktarabilir ve bir kez sulayabilir. Her yönde günlük toplam beş hediye ve beş sulama sınırı vardır. Sulama kalan sürenin %10'unu düşürür. Hediye gönderen 15 altın öder.
- Günlük ve haftalık hedeflere ek olarak her mevsim 40 ürünlük bir hedef ve 20 Aralık–7 Ocak arası yılbaşı görevi vardır. Yönetici süreli hasat yarışması açabilir. Hedefi geçen her oyuncu ödülü bir kez alır. Sıralama ilk 50 oyuncuyu gösterir. Yeni yarışma önceki yarışı kapatır.

Tablolar başlangıç kataloğudur. Yetkili panelden kaydedilmiş ayarlar o sunucudaki katalog değerlerini değiştirebilir.
