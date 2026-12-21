# Özel ders sırası

Aynı anda en fazla `KAPASITE` ders yapılır, fazlası sıraya girer. Yönetici ekranı: `ozel-ders/yonetici.html`.

Kurulum (bir kez): Cloudflare panelinde Workers → bu klasörü yükle (veya `npx wrangler deploy`),
"Settings → Variables → Secrets" kısmına `YONETICI_SIFRESI` ekle. Çıkan adresi `ozel-ders/sira.js` içindeki `SIRA_SUNUCU` satırına yaz.
