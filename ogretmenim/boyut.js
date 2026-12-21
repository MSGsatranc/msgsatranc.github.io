// Öğretmenim sayfaları yalnızca msgogretmenim.com'da (giriş kapısının arkasında) açılır
if (/github\.io$/.test(location.hostname)) location.replace('https://msgogretmenim.com' + location.pathname.replace(/^\/ogretmenim/, '') + location.search + location.hash);
// Sayfa büyüt / küçült: sağ altta A− ve A+ düğmeleri. Seçim bu cihazda saklanır.
(function () {
  const ADIMLAR = [0.85, 1, 1.15, 1.3, 1.5, 1.75];
  let i = 1;
  try { const k = parseFloat(localStorage.getItem('ogretmenim.boyut')); const j = ADIMLAR.indexOf(k); if (j >= 0) i = j; } catch (e) {}
  function uygula() {
    document.documentElement.style.zoom = ADIMLAR[i];
    try { localStorage.setItem('ogretmenim.boyut', ADIMLAR[i]); } catch (e) {}
    if (kutu) {
      kutu.querySelector('[data-b="-"]').disabled = i === 0;
      kutu.querySelector('[data-b="+"]').disabled = i === ADIMLAR.length - 1;
      kutu.querySelector('span').textContent = Math.round(ADIMLAR[i] * 100) + '%';
    }
  }
  let kutu = null;
  function kur() {
    kutu = document.createElement('div');
    kutu.setAttribute('role', 'group');
    kutu.setAttribute('aria-label', 'Yazı boyutu');
    kutu.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:9999;display:flex;align-items:center;gap:4px;background:#1F3D33;padding:5px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.25);font-family:system-ui,sans-serif';
    const st = 'min-height:40px;min-width:44px;padding:4px 10px;border:0;border-radius:999px;background:#F2C46B;color:#1B1F1D;font-size:17px;font-weight:800;cursor:pointer';
    kutu.innerHTML = '<button type="button" data-b="-" aria-label="Yazıyı küçült" style="' + st + '">A−</button>' +
      '<span style="color:#F4F1E8;font-size:12px;min-width:38px;text-align:center"></span>' +
      '<button type="button" data-b="+" aria-label="Yazıyı büyüt" style="' + st + '">A+</button>';
    kutu.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      i = Math.max(0, Math.min(ADIMLAR.length - 1, i + (b.dataset.b === '+' ? 1 : -1)));
      uygula();
    });
    document.body.appendChild(kutu);
    uygula();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
  document.documentElement.style.zoom = ADIMLAR[i];
})();
