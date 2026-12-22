/* MSG Satranç – site kilidi. Altı Nokta dışındaki sayfalar şimdilik sadece kurucu koduyla açılır. */
(function () {
  var H = 'afe645df1c5ba7afaa8e80ac1d16745ede7161a6a80c7a531ad4dc3cb2d5ed2a', A = 'msg-kapi';
  if (/(^|\.)msgogretmenim\.com$/.test(location.hostname)) return; // o sitenin kendi kapısı var
  try { if (localStorage.getItem(A) === H) return; } catch (e) {}
  var s = document.createElement('style');
  s.textContent = 'html.kilitli body>*:not(#msgKapi){display:none!important}#msgKapi{position:fixed;inset:0;display:grid;place-items:center;background:#1f3d33;font-family:system-ui,sans-serif;z-index:2147483647}#msgKapi form{background:#fff;color:#1b1f1e;border-radius:18px;padding:28px 24px;width:min(340px,90vw);text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.3)}#msgKapi h1{margin:0 0 6px;font-size:22px}#msgKapi p{margin:0 0 16px;color:#555}#msgKapi input{width:100%;box-sizing:border-box;font-size:24px;letter-spacing:6px;text-align:center;padding:12px;border:2px solid #ccc;border-radius:12px}#msgKapi button{margin-top:14px;width:100%;padding:14px;font-size:18px;border:0;border-radius:12px;background:#c8962e;color:#fff;font-weight:700;cursor:pointer}#msgKapi .h{color:#b00020;min-height:1.2em;margin-top:10px}';
  document.documentElement.classList.add('kilitli');
  document.head ? document.head.appendChild(s) : document.documentElement.appendChild(s);
  var m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex,nofollow';
  (document.head || document.documentElement).appendChild(m);
  function kur() {
    var d = document.createElement('div'); d.id = 'msgKapi';
    d.innerHTML = '<form><h1>MSG Satranç</h1><p>Site hazırlanıyor. Giriş kodunu yazın.</p><input inputmode="numeric" maxlength="6" autocomplete="off" aria-label="Giriş kodu"><button>Giriş</button><div class="h" role="alert"></div></form>';
    document.body.appendChild(d);
    var f = d.querySelector('form'), i = d.querySelector('input'), h = d.querySelector('.h');
    i.focus();
    f.onsubmit = async function (e) {
      e.preventDefault();
      var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('msgsatranc-kapi:' + i.value.replace(/\D/g, '')));
      var x = Array.from(new Uint8Array(b)).map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
      if (x === H) { try { localStorage.setItem(A, H); } catch (e) {} d.remove(); document.documentElement.classList.remove('kilitli'); }
      else { h.textContent = 'Kod geçerli değil.'; i.select(); }
    };
  }
  document.body ? kur() : document.addEventListener('DOMContentLoaded', kur);
})();
