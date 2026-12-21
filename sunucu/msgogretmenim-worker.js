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
