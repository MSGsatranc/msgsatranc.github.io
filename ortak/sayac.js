// MSG Satranç · ders/sohbet sayacı (ücretsiz Abacus sayaç hizmeti; hata olursa sayaç görünmez)
(function () {
  var API = 'https://abacus.jasoncameron.dev';
  var AD = 'msgsatranc';
  function yaz(el, n, metin) {
    if (!el || typeof n !== 'number' || n < 1) return;
    el.textContent = metin.replace('{n}', n.toLocaleString('tr-TR'));
    el.hidden = false;
  }
  window.MSGSayac = {
    goster: function (anahtar, el, metin) {
      fetch(API + '/get/' + AD + '/' + anahtar).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (j) yaz(el, j.value, metin); }).catch(function () {});
    },
    artir: function (anahtar, el, metin) {
      fetch(API + '/hit/' + AD + '/' + anahtar).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (j) yaz(el, j.value, metin); }).catch(function () {});
    }
  };
})();
