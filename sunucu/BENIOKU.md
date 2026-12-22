# Üç Nokta davet kodu sunucusu

Cloudflare Workers üzerinde çalışan küçük sunucu. Gizli bilgi içermez; gizli bilgiler Cloudflare panelinde "Secrets" olarak durur.

- `POST /giris` — `{ "kod": "123456" }` → kod geçerliyse ve günlük hak dolmadıysa ElevenLabs'ten tek kullanımlık imzalı bağlantı döner.
- `POST /yonetici/kod-uret` — `{ "kurum", "adet", "gunluk" }` (başlık: `x-yonetici-sifresi`)
- `GET /yonetici/kodlar` — tüm kodlar ve kullanımları
- `POST /yonetici/kod-kapat` — `{ "kod", "ac": false }`

Gizli ayarlar: `ELEVENLABS_API_KEY`, `YONETICI_SIFRESI`. Depo: KV ad alanı `KODLAR`.
Korumalar: sadece izinli sitelerden istek, kod başına günlük oturum sınırı (her oturum en fazla 30 dakika), IP başına saatte 20 yanlış deneme sınırı.

# msgogretmenim.com kapı sunucusu (msgogretmenim-worker.js)

Cloudflare'deki `msgogretmenim` Worker'ı. Siteyi giriş koduyla açar, sayfaları `msgsatranc.github.io/ogretmenim/` adresinden getirir.

## Randevu paneli (randevu.html)
- `GET /api/randevu` — açık saatler ve dolu saatler. Kurucu koduyla girene ayrıca randevu ayrıntıları (ad, telefon, ders, not).
- `POST /api/randevu` — `{ slot: "2026-12-23T18:20", ad, tel, ders, not }` randevu alır (saat açık ve boş olmalı).
- `PUT /api/randevu` — `{ ekle: [...], cikar: [...] }` açık saatleri değiştirir (yalnızca kurucu).
- `DELETE /api/randevu` — `{ slot }` randevuyu iptal eder (yalnızca kurucu).
- Saatler Türkiye saatidir, dersler 20 dakikalık dilimlerdir.

**Açmak için (bir kez):**
1. Cloudflare › Storage & Databases › KV › "Create namespace": adı `RANDEVU`.
2. Workers › `msgogretmenim` › Settings › Bindings › KV namespace ekle: Variable name `RANDEVU`, namespace `RANDEVU`.
3. Worker kodunu bu dosyadaki güncel `msgogretmenim-worker.js` ile değiştirip Deploy.

Bu yapılmadan sayfa "Randevu sistemi henüz açılmadı" yazar, hiçbir şey bozulmaz.
