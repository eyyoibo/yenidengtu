# GTÜ Döngü Pazarı

GTÜ Sürdürülebilirlik Ofisi için canlı çevresel etki sayacı, QR ürün künyeleri, güvenli kasa ve kategori yönetimi uygulaması.

## Teknolojiler

- React + Vite
- Tailwind CSS
- React Router
- Supabase Auth, PostgreSQL, Realtime ve Storage
- Lucide Icons
- `qrcode.react`

## Proje Yapısı

```text
src/
├── components/       # Ortak görünüm bileşenleri
├── lib/              # Supabase istemcisi ve yardımcı fonksiyonlar
├── pages/            # Ana, ürün ve yönetim sayfaları
├── App.jsx           # Rota tanımları
├── main.jsx          # Uygulama giriş noktası
└── styles.css        # Tailwind ve ortak stil kuralları
supabase_schema.sql   # Tek seferlik Supabase kurulum betiği
.env.example          # Gerekli ortam değişkenleri
```

## 1. Supabase Kurulumu

1. https://supabase.com adresinden ücretsiz bir proje oluşturun.
2. Supabase panelinde **SQL Editor** açın.
3. Bu klasördeki [`supabase_schema.sql`](./supabase_schema.sql) dosyasının tüm içeriğini SQL Editor'e yapıştırıp çalıştırın.
4. Betik şunları oluşturur:
   - `settings`, `categories`, `sales` tabloları
   - Örnek 5 kategori
   - Her tablo için genel okuma ve giriş yapmış kullanıcı yazma RLS politikaları
   - `sales` için Realtime yayını
   - Herkese açık `product-images` Storage bucket'ı
5. **Authentication > Users > Add user** bölümünden yönetici e-posta ve şifresi oluşturun.
6. Bu kullanıcı, `/admin` giriş ekranıyla panelde oturum açar.

## 2. Ortam Değişkenleri

Kök dizinde `.env` dosyası oluşturun:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Supabase **Project Settings > API** bölümünden URL ve `anon/publishable` anahtarı alın. `service_role` anahtarını frontend veya bu repoya kesinlikle eklemeyin.

## 3. Yerel Çalıştırma

```bash
npm install
npm run dev
```

Varsayılan adres genellikle `http://localhost:5173` olur.

## 4. Üretim Derlemesi

```bash
npm run build
npm run preview
```

Oluşan `dist/` klasörü statik bir sunucuya yüklenebilir.

## 5. Vercel veya Statik Hosting

### Vercel

1. Bu klasörü GitHub'a yükleyin.
2. Vercel'de yeni proje olarak depoyu seçin.
3. Framework olarak **Vite** seçin.
4. `VITE_SUPABASE_URL` ve `VITE_SUPABASE_ANON_KEY` ortam değişkenlerini ekleyin.
5. Deploy edin.

> Güvenlik: `.env` dosyasını GitHub'a yüklemeyin. `.gitignore` dosyasında zaten `.env` hariç tutulmuştur. Supabase URL ve Publishable/anon key değerlerini yalnızca Vercel'in Environment Variables bölümünde girin.

React Router yolları için hosting sağlayıcısının tüm bilinmeyen yollarını `index.html` dosyasına yönlendirmesi gerekir. Vercel'de Vite projeleri için gerekli yönlendirme derleme sırasında otomatik olarak çalışır.

### GitHub Pages veya Okul Sunucusu

1. `npm run build` komutunu çalıştırın.
2. `dist/` klasörünün içeriğini yayınlayın.
3. `/urun/:slug` ve `/admin` yollarında sunucu düzeyinde SPA fallback yapılandırın: bilinmeyen yollar `index.html` sayfasına yönlendirilmeli.

## Güvenlik Kontrolleri

- Yönetici işlemleri Supabase Auth oturumu gerektirir.
- Veritabanı yazma işlemleri RLS politikalarıyla giriş yapmış kullanıcılarla sınırlandırılmıştır.
- Frontend'de yalnızca anon/publishable anahtar kullanılmalıdır.
- Üretim ortamında Supabase Auth'ta güçlü bir yönetici parolası kullanın.
