# Üç Nokta davet kodu sunucusu

Cloudflare Workers üzerinde çalışan küçük sunucu. Gizli bilgi içermez; gizli bilgiler Cloudflare panelinde "Secrets" olarak durur.

- `POST /giris` — `{ "kod": "123456" }` → kod geçerliyse ve günlük hak dolmadıysa ElevenLabs'ten tek kullanımlık imzalı bağlantı döner.
- `POST /yonetici/kod-uret` — `{ "kurum", "adet", "gunluk" }` (başlık: `x-yonetici-sifresi`)
- `GET /yonetici/kodlar` — tüm kodlar ve kullanımları
- `POST /yonetici/kod-kapat` — `{ "kod", "ac": false }`

Gizli ayarlar: `ELEVENLABS_API_KEY`, `YONETICI_SIFRESI`. Depo: KV ad alanı `KODLAR`.
Korumalar: sadece izinli sitelerden istek, kod başına günlük oturum sınırı (her oturum en fazla 30 dakika), IP başına saatte 20 yanlış deneme sınırı.
