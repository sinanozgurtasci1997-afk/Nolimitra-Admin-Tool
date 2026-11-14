# Atölye

Ajans masası. Firmalar ve markalar, SEO / yazılım / performans hatları, ekibe atanan görevler, sözleşme bitişleri ve her ay kesilecek tutar tek yerde durur.

Masaüstü program değildir. Tarayıcıdan açılan bir sunucu uygulamasıdır.

## Ne yapılır

- Firma kartı: markalar, sözleşmeler, WordPress, hosting, alan adı, GA4, Shopify ve reklam hesabı. Alan adı ve hosting için yenileme tarihi tutulur.
- Sözleşme: ücret ve bitiş değişir, süre uzar, değişiklik izi kalır. Özet, düğmeye basmadan sonraki üç ayın kesilecek tutarını gösterir.
- Projeler: adını yazdığınız pano. İçinde SEO, web tasarım, performans pazarlama ve analiz listeleri. Kartta etiket, personel, termin, kontrol listesi, yorum ve iş kaydı var.
- Takvim fatura gününü, kart terminini, alan adı bitişini ve planı aynı ayda gösterir. Plan haftalık iş ve yanıt içindir.
- Kullanıcı, oturumun bağlandığı kişidir. Parayı ve kasayı yürütme ile finans görür. Ay ve tekrarlayan kartlar kendiliğinden açılır.
- Aylık defter: sözleşmeden üretilecek gelir, tahsil ve ajans gideri. Müşteri adına geçen reklam bakiyesi işletme giderinden ayrıdır.
- Bağlantılar: Shopify Partner, GA4 ve Meta anahtarı yokken örnek kayıtlar görünür. Anahtar bağlanınca veriler aynı kampanya kartına yazılır. Claude ve Grok yalnızca taslak üretir; reklam hesabına bir şey göndermez.

Örnek stüdyo ilk açılışta yüklenir. Özetten silinebilir.

## Çalıştırma

```bash
npm install
npm run dev
```

Uygulama `http://127.0.0.1:3847` adresinde açılır.

```bash
npm test
npm run lint
npm run build
```

Yerelde veritabanı adresi yoksa kayıtlar bellek içi Postgres’te durur ve süreç kapanınca sıfırlanır. Yayınlanan kopya kendi Postgres veritabanını kullanır.

## Anahtarlar

Canlı çekim için uygulamanın okuduğu adlar:

- `SHOPIFY_PARTNER_TOKEN`
- `SHOPIFY_ORGANIZATION_ID`
- `GA4_ACCESS_TOKEN`
- `META_ACCESS_TOKEN`
- `ANTHROPIC_API_KEY`
- `XAI_API_KEY`

Bunlar yokken masa örnek veriyle çalışır. Değerleri sohbete yapıştırmayın; yayın ekranındaki sırlar bölümünden ekleyin.

GA4 mülk numarası ve Meta reklam hesabı, firmanın panel kaydındaki dış numara alanındadır.

## Görünürlük

Sözleşme ve panel bilgisi ekip içindir. Uygulamayı özel ya da takım görünürlüğünde açın. Giriş Cursor hesabıyla yapılır.
