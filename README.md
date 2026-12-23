**Türkçe** · [English](README.en.md)

# İçimizdeki Sahte

![İçimizdeki Sahte](assets/img/cover.webp)

Çizim ve blöf oyunu. Herkes aynı kelimeyi çizer, bir kişi kelimeyi bilmez. Çizimlere bakıp onu bulmaya çalışırsınız.

## Bir tur nasıl geçer

1. Herkes kartına bakar. Sahteye kelime yerine yalnız konu gelir.
2. Çizersiniz. Üç kez başkasının kâğıdına göz atabilirsin, ama baktığın kişi bunu öğrenir.
3. Resimler tek tek sergilenir, üstlerine damga basılır.
4. Konuşur, şüphelendiğiniz kâğıda kendi resminizi iğneler, sonra oy verirsiniz.
5. Yakalanan sahte sekiz kelime arasından doğrusunu seçerse puanın bir kısmını kurtarır.

## Neler var

- **Üç oyun türü:** Kendi kâğıdın, Tek resim ve sahtenin sahte olduğunu bilmediği Benzer kelime.
- **172 kelime, 96 benzer çift**, sekiz konu, iki dil.
- **Botlar:** Kendileri çizer, konuşur, şüphelenir ve bazen kötü çizip suçsuz yere yakalanır.
- **Sürpriz sahte sayısı:** İstersen iki sahte, istersen bazı turlarda hiç.
- **Bütün resimler:** Oyun bitince her turun kâğıtları bir arada.

## Kimlerle

- Tek başına botlarla.
- Çevrimiçi odalarda 8 kişiye kadar. Oyun sürerken gelen, sonraki turda katılır.
- Tek telefonla 3-10 kişi, elden ele.

## Tuşlar

Fare, kalem ya da parmakla çizilir. Klavyede 1-8 renk, Q ve W kalınlık, E silgi, Z geri al, X temizle, R göz at, Enter onay. Renkler dışındaki tuşlar Ayarlar'dan değişir.

## Geliştiriciler için

Derleme gerekmez, statik dosyalardır. game.cayadev.com'da SDK sitenin kendisinden gelir.

Yerelde çalıştırmak için klasörü bir yerel sunucuyla aç: `npx serve .` Aynı tarayıcıda birkaç sekme açınca Çevrimiçi oyna onları aynı odada buluşturur.

Testler (Node 20+): `npm test`. `GAMECAYADEV_PATH` ortam değişkeni site deposunu gösterirse `cayagame.json` sitenin denetleyicisinden de geçer.

| Dosya | İş |
|---|---|
| `js/words.js` | Kelimeler, benzer çiftler, botların bildiği resimler |
| `js/ink.js` | Kalem, kâğıt ve çizgilerin sıkıştırılması |
| `js/bots.js` | Botların çizmesi ve şüphelenmesi |
| `js/round.js` | Roller, süreler, oylama ve puan. Yalnız oda sahibinde çalışır |
| `js/ekran.js` | Oyun ekranları |
| `js/elden.js` | Tek telefonla elden ele |
| `js/duvar.js` | Menünün arkasında kendi kendine çizen duvar |
| `js/app.js` | Menü, oda, ayarlar, başarımlar |
| `js/kit/` | Ortak yardımcılar ve ses |
| `tools/` | Bot dengesini ölçen ve kâğıt dokusunu üreten betikler |

Kelime ve sahtenin kimliği oda durumuna hiç yazılmaz, rolü yalnız sahibine gönderilir.

[Tizemi](https://github.com/CaYatur/Tizemi) ve [Kovaru](https://github.com/CaYatur/Kovaru) oyuncu olarak seçilebilir. Görseller ve sesler kodla üretilir. Yazı tipi: [Geist](https://vercel.com/font) (SIL OFL 1.1).

## Lisans

Kod MIT, ayrıntı için `LICENSE` dosyasına bak. Tizemi ve Kovaru karakterleri © Çağan Turgut, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.tr).
