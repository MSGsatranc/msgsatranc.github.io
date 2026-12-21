// Özel ders sırası (istemci). Sunucu adresi boşsa sıra kullanılmaz, ders doğrudan başlar.
window.SIRA_SUNUCU = ''; // Örnek: 'https://ders-sirasi.KULLANICI.workers.dev'
(function () {
  const id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)).replace(/[^a-z0-9-]/gi, '');
  let nabiz = null;
  const iste = (yol) => fetch(window.SIRA_SUNUCU + yol, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }), keepalive: yol === '/sira/bitir' }).then(r => r.json());
  // Sıra boşalana kadar bekler. guncelle(sira, dk) ekrana yazar; iptal() true dönerse vazgeçer.
  window.siraBekle = async function (guncelle, iptal) {
    if (!window.SIRA_SUNUCU) return true;
    try {
      let c = await iste('/sira/gir');
      while (c.durum === 'bekle') {
        guncelle(c.sira, c.tahminDk);
        await new Promise(r => setTimeout(r, 5000));
        if (iptal && iptal()) { iste('/sira/bitir').catch(() => {}); return false; }
        c = await iste('/sira/kontrol');
        if (c.durum === 'yok') c = await iste('/sira/gir');
      }
      return true;
    } catch (e) { console.warn('Sıra sunucusuna ulaşılamadı, ders doğrudan başlıyor.', e); return true; }
  };
  window.siraNabiz = () => { if (window.SIRA_SUNUCU && !nabiz) nabiz = setInterval(() => iste('/sira/kontrol').catch(() => {}), 20000); };
  window.siraBitir = () => { clearInterval(nabiz); nabiz = null; if (window.SIRA_SUNUCU) iste('/sira/bitir').catch(() => {}); };
  addEventListener('pagehide', () => window.siraBitir());
})();
