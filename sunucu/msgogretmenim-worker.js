// msgogretmenim.com → MSG Benim Öğretmenim
// Cloudflare Worker: siteyi msgsatranc.github.io/ogretmenim/ adresinden sunar,
// adres çubuğunda msgogretmenim.com görünür.
// Site kapalıdır: yalnızca GIRIS listesindeki kodla girilir (şimdilik yalnızca kurucu).
const KAYNAK = 'https://msgsatranc.github.io';
const UST = new Set(['alti-nokta', 'analiz', 'araclar', 'cizgi-film', 'elif', 'gorseller', 'izle', 'konular',
  'kulup', 'matematik', 'ogretmenim', 'ortak', 'oyna', 'ozel-ders', 'turnuva-kosesi', 'uc-nokta', 'yasal']);
// sha256('ogretmenim-2026:' + kod) — siteye girebilecek kodlar
const GIRIS = new Set(['acf17aee1ef99c18ac6d58864cd71e6f3b29a27178f35d61a68bbfe390da3742', 'c5510d11a3b22e2253b6ce11beeff8a6b52a9401e210707c43e03d5e4b5ebb0a']);

async function ozet(kod) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ogretmenim-2026:' + kod));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function cerez(istek, ad) {
  const m = (istek.headers.get('Cookie') || '').match(new RegExp('(?:^|; )' + ad + '=([^;]+)'));
  return m ? m[1] : '';
}
function kapiSayfasi(hata) {
  return new Response('<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>MSG Benim Öğretmenim</title>' +
    '<style>body{margin:0;font-family:system-ui,sans-serif;background:#1F3D33;color:#F4F1E8;display:grid;place-items:center;min-height:100vh}form{background:#fff;color:#1B1F1D;padding:26px;border-radius:16px;max-width:340px;width:90%}h1{font-size:22px;margin:0 0 6px}p{margin:0 0 14px;color:#4A524E}input{font-size:24px;letter-spacing:4px;padding:10px;width:100%;box-sizing:border-box;border:2px solid #C9C2B4;border-radius:10px}button{margin-top:12px;width:100%;font-size:18px;font-weight:700;padding:12px;border:0;border-radius:12px;background:#D9822B;cursor:pointer}.h{color:#9B1C1C;margin-top:10px}</style></head><body>' +
    '<form method="post" action="/giris"><h1>MSG Benim Öğretmenim</h1><p>Site hazırlanıyor. Giriş kodunuzu yazın.</p><input name="kod" inputmode="numeric" maxlength="6" autocomplete="off" required autofocus><button>Giriş</button>' +
    (hata ? '<p class="h">Kod geçerli değil.</p>' : '') + '</form></body></html>',
    { status: 401, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

// ---------- Randevu paneli (KV bağlaması: RANDEVU) ----------
// Tek kayıt "veri": { acik: ["2026-12-23T10:00", …], randevu: { "2026-12-23T10:00": { ad, tel, ders, not, zaman } } }
// Saatler Türkiye saatidir (UTC+3). Öğretmen işlemleri yalnızca kurucu koduyla girene açıktır.
const KURUCU = 'acf17aee1ef99c18ac6d58864cd71e6f3b29a27178f35d61a68bbfe390da3742';
const SLOT = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]0$/;
const gelecekte = s => Date.parse(s + ':00+03:00') > Date.now();
const jsonYanit = (veri, durum) => new Response(JSON.stringify(veri), { status: durum || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const temiz = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
async function randevuApi(istek, env, ogretmen) {
  if (!env.RANDEVU) return jsonYanit({ hata: 'kapali' }, 503);
  let veri = {};
  try { veri = (await env.RANDEVU.get('veri', 'json')) || {}; } catch (e) {}
  const acik = new Set((veri.acik || []).filter(gelecekte));
  const randevu = {};
  for (const [k, v] of Object.entries(veri.randevu || {})) if (gelecekte(k) || ogretmen) randevu[k] = v;
  const kaydet = () => env.RANDEVU.put('veri', JSON.stringify({ acik: [...acik].sort(), randevu }));
  const m = istek.method;
  if (m === 'GET') {
    const dolu = Object.keys(randevu).filter(gelecekte);
    return jsonYanit(ogretmen ? { ogretmen: true, acik: [...acik].sort(), dolu, randevu } : { acik: [...acik].filter(s => !randevu[s]).sort(), dolu });
  }
  let g = {};
  try { g = await istek.json(); } catch (e) { return jsonYanit({ hata: 'istek' }, 400); }
  if (m === 'POST') {
    const slot = String(g.slot || '');
    const ad = temiz(g.ad, 60), tel = temiz(g.tel, 20).replace(/[^\d+ ]/g, '');
    if (!SLOT.test(slot) || !gelecekte(slot)) return jsonYanit({ hata: 'saat' }, 400);
    if (ad.length < 2 || tel.replace(/\D/g, '').length < 10) return jsonYanit({ hata: 'bilgi' }, 400);
    if (!acik.has(slot)) return jsonYanit({ hata: 'kapali-saat' }, 409);
    if (randevu[slot]) return jsonYanit({ hata: 'dolu' }, 409);
    randevu[slot] = { ad, tel, ders: temiz(g.ders, 40), not: temiz(g.not, 300), zaman: new Date().toISOString() };
    await kaydet();
    return jsonYanit({ ok: true, slot });
  }
  if (!ogretmen) return jsonYanit({ hata: 'yetki' }, 403);
  if (m === 'PUT') {
    for (const s of (g.ekle || []).slice(0, 500)) if (SLOT.test(s) && gelecekte(s)) acik.add(s);
    for (const s of (g.cikar || []).slice(0, 500)) if (!randevu[s]) acik.delete(s);
    await kaydet();
    return jsonYanit({ ok: true, acik: [...acik].sort() });
  }
  if (m === 'DELETE') {
    const slot = String(g.slot || '');
    if (!randevu[slot]) return jsonYanit({ hata: 'yok' }, 404);
    delete randevu[slot];
    if (g.kapat) acik.delete(slot);
    await kaydet();
    return jsonYanit({ ok: true });
  }
  return jsonYanit({ hata: 'yontem' }, 405);
}

export default {
  async fetch(istek, env) {
    const url = new URL(istek.url);
    if (url.hostname.startsWith('www.')) { url.hostname = url.hostname.slice(4); return Response.redirect(url.toString(), 301); }
    // Giriş
    if (url.pathname === '/giris' && istek.method === 'POST') {
      const kod = String((await istek.formData()).get('kod') || '').replace(/\D/g, '');
      const oz = await ozet(kod);
      if (!GIRIS.has(oz)) return kapiSayfasi(true);
      return new Response(null, { status: 303, headers: { Location: '/', 'Set-Cookie': 'giris=' + oz + '; Path=/; Max-Age=2592000; Secure; HttpOnly; SameSite=Lax' } });
    }
    if (!GIRIS.has(cerez(istek, 'giris'))) return kapiSayfasi(false);
    if (url.pathname === '/api/randevu') return randevuApi(istek, env, cerez(istek, 'giris') === KURUCU);
    // Wolfram|Alpha hakemi: anahtar Cloudflare'de gizli değişken (WOLFRAM_APPID); tarayıcıya hiç gitmez
    if (url.pathname === '/api/wolfram') {
      const q = (url.searchParams.get('q') || '').slice(0, 300);
      if (!q || !env.WOLFRAM_APPID) return new Response('', { status: 503 });
      const w = await fetch('https://api.wolframalpha.com/v1/result?units=metric&appid=' + encodeURIComponent(env.WOLFRAM_APPID) + '&i=' + encodeURIComponent(q));
      return new Response(w.ok ? await w.text() : '', { status: w.ok ? 200 : 502, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
    }
    let yol = url.pathname;
    const ilk = yol.split('/')[1] || '';
    if (yol === '/' || yol === '') yol = '/ogretmenim/';
    else if (!UST.has(ilk)) yol = '/ogretmenim' + yol;
    const cevap = await fetch(KAYNAK + yol + url.search, {
      method: istek.method, headers: { 'User-Agent': istek.headers.get('User-Agent') || 'msgogretmenim' },
      redirect: 'manual', cf: { cacheTtl: 300 }
    });
    if (cevap.status >= 300 && cevap.status < 400) {
      const yeni = new URL(cevap.headers.get('Location') || '/', KAYNAK);
      let p = yeni.pathname;
      if (p.startsWith('/ogretmenim/')) p = p.slice('/ogretmenim'.length);
      return Response.redirect('https://' + url.host + p + yeni.search, cevap.status === 301 ? 301 : 302);
    }
    const h = new Headers(cevap.headers);
    h.delete('x-github-request-id');
    h.set('cache-control', 'private, no-store');
    return new Response(cevap.body, { status: cevap.status, headers: h });
  }
};
