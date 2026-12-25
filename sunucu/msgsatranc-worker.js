// msgsatranc.com kapı sunucusu: sayfaları msgsatranc.github.io adresinden getirir.
// Gizli bilgi içermez. Cloudflare'de Worker adı: msgsatranc. Özel alan adları: msgsatranc.com ve www.msgsatranc.com
const KAYNAK = 'https://msgsatranc.github.io';
export default {
  async fetch(istek) {
    const url = new URL(istek.url);
    if (url.hostname.startsWith('www.')) { url.hostname = url.hostname.slice(4); return Response.redirect(url.toString(), 301); }
    if (istek.method !== 'GET' && istek.method !== 'HEAD') return new Response('Yöntem desteklenmiyor', { status: 405 });
    const cevap = await fetch(KAYNAK + url.pathname + url.search, {
      method: istek.method, headers: { 'User-Agent': istek.headers.get('User-Agent') || 'msgsatranc' },
      redirect: 'manual', cf: { cacheTtl: 300 }
    });
    const baslik = new Headers(cevap.headers);
    if (cevap.status >= 300 && cevap.status < 400) {
      const yeni = new URL(cevap.headers.get('Location') || '/', KAYNAK);
      if (yeni.hostname === 'msgsatranc.github.io') { yeni.hostname = url.hostname; yeni.protocol = 'https:'; }
      baslik.set('Location', yeni.toString());
    }
    return new Response(cevap.body, { status: cevap.status, headers: baslik });
  }
};
