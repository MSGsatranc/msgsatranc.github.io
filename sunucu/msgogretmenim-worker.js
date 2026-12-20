// msgogretmenim.com → MSG Benim Öğretmenim
// Cloudflare Worker: siteyi msgsatranc.github.io/ogretmenim/ adresinden sunar,
// adres çubuğunda msgogretmenim.com görünür.
const KAYNAK = 'https://msgsatranc.github.io';
const UST_KLASORLER = new Set(['alti-nokta', 'analiz', 'araclar', 'cizgi-film', 'elif', 'gorseller', 'izle', 'konular',
  'kulup', 'matematik', 'ogretmenim', 'ortak', 'oyna', 'ozel-ders', 'turnuva-kosesi', 'uc-nokta', 'yasal']);

export default {
  async fetch(istek, env) {
    const url = new URL(istek.url);
    // Wolfram|Alpha hakemi: anahtar Cloudflare'de gizli değişken (WOLFRAM_APPID); tarayıcıya hiç gitmez
    if (url.pathname === '/api/wolfram') {
      const q = (url.searchParams.get('q') || '').slice(0, 300);
      if (!q || !env.WOLFRAM_APPID) return new Response('', { status: 503 });
      const w = await fetch('https://api.wolframalpha.com/v1/result?units=metric&appid=' + encodeURIComponent(env.WOLFRAM_APPID) + '&i=' + encodeURIComponent(q));
      return new Response(w.ok ? await w.text() : '', { status: w.ok ? 200 : 502, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
    }
    if (url.hostname.startsWith('www.')) {
      url.hostname = url.hostname.slice(4);
      return Response.redirect(url.toString(), 301);
    }
    let yol = url.pathname;
    const ilk = yol.split('/')[1] || '';
    if (yol === '/' || yol === '') yol = '/ogretmenim/';
    else if (!UST_KLASORLER.has(ilk)) yol = '/ogretmenim' + yol;   // kocluk.html, destek.html …
    const cevap = await fetch(KAYNAK + yol + url.search, {
      method: istek.method, headers: { 'User-Agent': istek.headers.get('User-Agent') || 'msgogretmenim' },
      redirect: 'manual', cf: { cacheTtl: 300 }
    });
    // GitHub'ın yönlendirmelerini kendi alan adımıza çevir
    if (cevap.status >= 300 && cevap.status < 400) {
      const hedef = cevap.headers.get('Location') || '/';
      const yeni = new URL(hedef, KAYNAK);
      let p = yeni.pathname;
      if (p.startsWith('/ogretmenim/')) p = p.slice('/ogretmenim'.length);
      return Response.redirect('https://' + url.host + p + yeni.search, cevap.status === 301 ? 301 : 302);
    }
    const h = new Headers(cevap.headers);
    h.delete('x-github-request-id');
    return new Response(cevap.body, { status: cevap.status, headers: h });
  }
};
