# Forma kurulumu / Form setup (send.php)

Konsültasyon formu artık `send.php` üzerinden sunucu tarafında çalışıyor.
Tüm sayfalardaki form (`index, hair-transplant, beard-eyebrow, results, about, contacts`)
aynı endpoint'e gönderir.

## Sunucu gereksinimleri
- **PHP 7.4+** (fileinfo + random_bytes mevcut).
- Apache + mod_php ise `.htaccess` upload limitlerini ayarlar.
  Nginx/php-fpm kullanıyorsan bu değerleri `php.ini` içine koy:
  ```
  upload_max_filesize = 26M
  post_max_size       = 28M
  ```
- `mail()` fonksiyonunun çalışması için sunucuda SMTP/sendmail yapılandırılmış olmalı.
  Çalışmazsa form yine de başarılı döner ve kayıt `uploads/leads.csv` dosyasına yazılır
  (e-posta kaybolmaz, log'dan takip edebilirsin). Daha güvenilir teslim için PHPMailer + SMTP önerilir.

## Ayarlanacak değerler (`send.php` başındaki CONFIG)
- `$TO_EMAIL`   → başvuruların gideceği e-posta (şu an `treatmentinturkeyant@gmail.com`).
- `$MAX_BYTES`  → dosya boyut limiti (şu an 25 MB). `.htaccess` değerleriyle uyumlu tut.
- `$ALLOWED`    → izin verilen dosya türleri.

## Dosya yükleme
- Forma fotoğraf/video alanı eklendi: **JPG, PNG, WEBP, HEIC, MP4, MOV, WEBM — en fazla 25 MB**.
- Boyut/tür kontrolü hem tarayıcıda (anında uyarı) hem de `send.php` içinde (gerçek MIME ile) yapılır.
- Yüklenen dosyalar `uploads/` klasörüne rastgele isimle kaydedilir; `uploads/.htaccess`
  bu klasörde betik çalıştırmayı engeller. `uploads/` klasörü web sunucusu tarafından
  yazılabilir olmalı (`chmod 775`).

## Spam koruması
- Gizli "honeypot" alanı (`company`) eklendi; botlar doldurursa istek sessizce yok sayılır.

## Test
1. Dosyaları PHP destekli bir sunucuya yükle.
2. Formu doldur, opsiyonel olarak bir foto/video ekle, gönder.
3. `$TO_EMAIL` gelen kutusunu ve `uploads/leads.csv` dosyasını kontrol et.

> Not: Form `fetch('send.php')` ile gönderildiği için statik önizlemede (PHP'siz)
> "gönderilemedi" hatası verir — bu normaldir; canlı PHP sunucusunda çalışır.
