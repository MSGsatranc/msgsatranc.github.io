/*
 * Üç Nokta · davet kodu sunucusu (Cloudflare Worker)
 * Görevleri:
 *  1) Davet kodunu doğrular, günlük oturum sınırını uygular.
 *  2) Geçerli koda ElevenLabs'ten tek kullanımlık "imzalı bağlantı" alır.
 *     ElevenLabs anahtarı burada gizli durur, sayfada hiç görünmez.
 *  3) Yönetici paneli için: kod üretme, listeleme, kapatma.
 * Gizli ayarlar (Cloudflare panelinde "Secrets"): ELEVENLABS_API_KEY, YONETICI_SIFRESI
 * Ayarlar (wrangler.toml [vars]): AGENT_ID, IZINLI_SITELER, GUNLUK_OTURUM
 * Depo: KV ad alanı "KODLAR"
 */

const json = (veri, durum = 200, cors = {}) =>
  new Response(JSON.stringify(veri), { status: durum, headers: { 'content-type': 'application/json; charset=utf-8', ...cors } });

function corsBasliklari(istek, env) {
  const kaynak = istek.headers.get('origin') || '';
  const izinli = (env.IZINLI_SITELER || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!izinli.includes(kaynak)) return null;
  return {
    'access-control-allow-origin': kaynak,
    'access-control-allow-methods': 'POST, GET, OPTIONS',
    'access-control-allow-headers': 'content-type, x-yonetici-sifresi',
    'vary': 'origin'
  };
}

// Türkiye saatine göre bugünün tarihi (günlük sınır gece yarısı sıfırlanır)
function bugun() {
  return new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}

function kodTemizle(k) { return String(k || '').replace(/\D/g, ''); }

// Sabit zamanlı karşılaştırma (şifre tahmini zorlaşsın)
function esit(a, b) {
  a = String(a || ''); b = String(b || '');
  if (!a || a.length !== b.length) return false;
  let f = 0; for (let i = 0; i < a.length; i++) f |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return f === 0;
}

function rastgeleKod() {
  const d = new Uint32Array(1); crypto.getRandomValues(d);
  return String(100000 + (d[0] % 900000));            // 6 haneli, sesle söylemesi kolay
}

async function girisYap(istek, env, cors) {
  let govde; try { govde = await istek.json(); } catch { return json({ hata: 'istek_bozuk' }, 400, cors); }
  const kod = kodTemizle(govde.kod);
  if (kod.length !== 6) return json({ hata: 'kod_gecersiz', mesaj: 'Kod altı haneli olmalı.' }, 400, cors);

  // Kaba deneme koruması: aynı IP'den saatte en fazla 20 yanlış deneme
  const ip = istek.headers.get('cf-connecting-ip') || 'bilinmiyor';
  const denemeAnahtari = 'deneme:' + ip + ':' + new Date().toISOString().slice(0, 13);
  const denemeler = +(await env.KODLAR.get(denemeAnahtari)) || 0;
  if (denemeler >= 20) return json({ hata: 'cok_deneme', mesaj: 'Çok fazla yanlış deneme oldu. Bir saat sonra tekrar deneyin.' }, 429, cors);

  const kayit = await env.KODLAR.get('kod:' + kod, 'json');
  if (!kayit || kayit.kapali) {
    await env.KODLAR.put(denemeAnahtari, String(denemeler + 1), { expirationTtl: 3700 });
    return json({ hata: 'kod_yok', mesaj: 'Bu davet kodu geçerli değil.' }, 403, cors);
  }

  const sinir = kayit.gunluk || +env.GUNLUK_OTURUM || 3;
  const kAnahtar = 'kullanim:' + kod + ':' + bugun();
  const kullanim = +(await env.KODLAR.get(kAnahtar)) || 0;
  if (kullanim >= sinir) return json({ hata: 'gunluk_sinir', mesaj: 'Bugünkü ders hakkın doldu. Yarın yine bekliyorum.' }, 429, cors);

  let signed_url;
  try {
    const taban = env.ELEVENLABS_TABAN || 'https://api.elevenlabs.io';   // yalnızca yerel deneme için değişir
    const yanit = await fetch(taban + '/v1/convai/conversation/get-signed-url?agent_id=' + encodeURIComponent(env.AGENT_ID),
      { headers: { 'xi-api-key': env.ELEVENLABS_API_KEY } });
    if (!yanit.ok) throw new Error('durum ' + yanit.status);
    signed_url = (await yanit.json()).signed_url;
    if (!signed_url) throw new Error('bağlantı yok');
  } catch (e) {
    return json({ hata: 'ses_servisi', mesaj: 'Ses servisine şu an bağlanılamadı. Biraz sonra tekrar deneyin.' }, 502, cors);
  }

  await env.KODLAR.put(kAnahtar, String(kullanim + 1), { expirationTtl: 3 * 86400 });
  kayit.son = new Date().toISOString(); kayit.toplam = (kayit.toplam || 0) + 1;
  await env.KODLAR.put('kod:' + kod, JSON.stringify(kayit));
  return json({ signedUrl: signed_url, kalan: sinir - kullanim - 1 }, 200, cors);
}

async function yonetici(istek, env, cors, yol) {
  if (!env.YONETICI_SIFRESI || !esit(istek.headers.get('x-yonetici-sifresi'), env.YONETICI_SIFRESI))
    return json({ hata: 'yetkisiz', mesaj: 'Yönetici şifresi yanlış.' }, 401, cors);

  if (yol === '/yonetici/kod-uret' && istek.method === 'POST') {
    const g = await istek.json().catch(() => ({}));
    const adet = Math.max(1, Math.min(200, +g.adet || 1));
    const kurum = String(g.kurum || '').slice(0, 80);
    const gunluk = Math.max(1, Math.min(20, +g.gunluk || +env.GUNLUK_OTURUM || 3));
    const yeni = [];
    while (yeni.length < adet) {
      const k = rastgeleKod();
      if (await env.KODLAR.get('kod:' + k)) continue;
      await env.KODLAR.put('kod:' + k, JSON.stringify({ kurum, gunluk, olusturma: new Date().toISOString(), toplam: 0 }));
      yeni.push(k);
    }
    return json({ kodlar: yeni, kurum, gunluk }, 200, cors);
  }
  if (yol === '/yonetici/kodlar' && istek.method === 'GET') {
    const liste = []; let cursor;
    do {
      const s = await env.KODLAR.list({ prefix: 'kod:', cursor });
      for (const a of s.keys) {
        const k = a.name.slice(4), v = await env.KODLAR.get(a.name, 'json');
        const bugunku = +(await env.KODLAR.get('kullanim:' + k + ':' + bugun())) || 0;
        liste.push({ kod: k, ...v, bugun: bugunku });
      }
      cursor = s.list_complete ? null : s.cursor;
    } while (cursor);
    return json({ kodlar: liste }, 200, cors);
  }
  if (yol === '/yonetici/kod-kapat' && istek.method === 'POST') {
    const g = await istek.json().catch(() => ({}));
    const k = kodTemizle(g.kod), v = await env.KODLAR.get('kod:' + k, 'json');
    if (!v) return json({ hata: 'kod_yok' }, 404, cors);
    v.kapali = g.ac ? false : true;
    await env.KODLAR.put('kod:' + k, JSON.stringify(v));
    return json({ kod: k, kapali: v.kapali }, 200, cors);
  }
  return json({ hata: 'bulunamadi' }, 404, cors);
}

export default {
  async fetch(istek, env) {
    const yol = new URL(istek.url).pathname;
    const cors = corsBasliklari(istek, env);
    if (istek.method === 'OPTIONS') return cors ? new Response(null, { status: 204, headers: cors }) : new Response(null, { status: 403 });
    if (!cors) return json({ hata: 'izinsiz_site' }, 403);
    if (yol === '/giris' && istek.method === 'POST') return girisYap(istek, env, cors);
    if (yol.startsWith('/yonetici/')) return yonetici(istek, env, cors, yol);
    return json({ hata: 'bulunamadi' }, 404, cors);
  }
};
