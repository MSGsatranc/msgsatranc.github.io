// Hesap motoru: öğretmen asistanı sonucu söylemeden önce buradan kontrol eder.
// math.js (sayısal işlem, birimler, kesir) + nerdamer (denklem çözme, çarpanlara ayırma, türev).
(function (kok) {
  const TABAN = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/motor\.js.*$/, '') : '../ortak/hesap/';
  let hazir = null;
  function yukle(src) {
    return new Promise((ok, hata) => { const s = document.createElement('script'); s.src = TABAN + src; s.onload = ok; s.onerror = () => hata(new Error(src + ' yüklenemedi')); document.head.appendChild(s); });
  }
  function hazirla() {
    if (!hazir) hazir = Promise.all([kok.math ? 1 : yukle('math.js'), kok.nerdamer ? 1 : yukle('nerdamer.js')]);
    return hazir;
  }
  // Öğrencinin ve asistanın yazdığı işaretleri motorun anlayacağı biçime çevir
  function temizle(s) {
    return String(s || '')
      .replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/,(?=\d)/g, '.')
      .replace(/√\s*\(/g, 'sqrt(').replace(/√\s*([0-9.]+|[a-z])/gi, 'sqrt($1)').replace(/∛\s*\(/g, 'cbrt(')
      .replace(/²/g, '^2').replace(/³/g, '^3').replace(/π/g, 'pi').replace(/≤/g, '<=').replace(/≥/g, '>=')
      .replace(/%\s*(\d+(?:\.\d+)?)/g, '($1/100)').replace(/(\d+(?:\.\d+)?)\s*%/g, '($1/100)').trim();
  }
  function bicimle(x, kesirli) {
    const m = kok.math;
    try {
      if (typeof x === 'number') {
        if (!isFinite(x)) return String(x);
        const k = m.fraction(x);
        const ondalik = m.format(x, { precision: 10 });
        return (kesirli && Math.abs(k.d) > 1 && k.d < 10000 && Math.abs(m.number(k) - x) < 1e-12) ? (k.s * k.n) + '/' + k.d + ' (= ' + ondalik + ')' : ondalik;
      }
      return m.format(x, { precision: 10 });
    } catch (e) { return String(x); }
  }
  // Wolfram|Alpha: yalnızca iki motor anlaşamazsa ya da hesaplayamazsa hakem olarak sorulur (sunucu üzerinden; anahtar sunucuda gizli)
  async function wolfram(soru) {
    try {
      const r = await fetch('/api/wolfram?q=' + encodeURIComponent(soru), { cache: 'no-store' });
      if (!r.ok) return null;
      const t = (await r.text()).trim();
      return t && t.length < 400 ? t : null;
    } catch (e) { return null; }
  }
  async function hesapla({ ifade, islem }) {
    await hazirla();
    const m = kok.math, n = kok.nerdamer, s = temizle(ifade);
    islem = (islem || 'hesapla').toLowerCase();
    try {
      if (islem.startsWith('sadele')) return 'Sadeleşmiş: ' + n(s).expand().toString() + ' · Çarpanlarına ayrılmış: ' + n.factor(s).toString();
      if (islem.startsWith('carpan') || islem.startsWith('çarpan')) return 'Çarpanlarına ayrılmış: ' + n.factor(s).toString();
      if (islem.startsWith('turev') || islem.startsWith('türev')) return 'Türev: ' + n.diff(s, 'x').toString();
      if (islem.startsWith('integral')) return 'İntegral: ' + n.integrate(s, 'x').toString() + ' + C';
      const sonuc = m.evaluate(s);
      // Çapraz kontrol: sayısal sonucu ikinci motorla da hesapla
      if (typeof sonuc === 'number' && isFinite(sonuc)) {
        try {
          const ikinci = +n(s.replace(/\*\*/g, '^')).evaluate().text('decimals');
          if (isFinite(ikinci) && Math.abs(ikinci - sonuc) > 1e-9 * Math.max(1, Math.abs(sonuc))) {
            const w = await wolfram(s);
            if (w) return 'İki motor farklı buldu (' + bicimle(sonuc) + ' ve ' + ikinci + '); hakem Wolfram|Alpha: ' + w + '. Wolfram sonucunu esas al ama öğrenciyle bir kez de adım adım kontrol et.';
            return 'UYARI: iki motor farklı sonuç verdi (' + bicimle(sonuc) + ' ve ' + ikinci + '). Bu sonucu öğrenciye söyleme; işlemi adım adım birlikte yapın.';
          }
          let sembolik = '';
          if (/sqrt|cbrt|pi/.test(s)) { try { sembolik = ' · Köklü biçim: ' + n(s).toString(); } catch (e) {} }
          return 'Sonuç: ' + bicimle(sonuc, s.includes('/')) + sembolik + ' (iki motorla doğrulandı)';
        } catch (e) { /* ikinci motor bu yazımı anlamadı: birinci motorun sonucu geçerli */ }
      }
      return 'Sonuç: ' + bicimle(sonuc, s.includes('/'));
    } catch (e) {
      try { return 'Sonuç (sembolik): ' + n(s).evaluate().toString(); } catch (e2) {
        const w = await wolfram(String(ifade));
        if (w) return 'Sonuç (Wolfram|Alpha): ' + w;
        return 'Motor bu ifadeyi hesaplayamadı (' + e.message + '). İfadeyi sadeleştirip tekrar dene; emin olmadığın sonucu öğrenciye söyleme.';
      }
    }
  }
  async function denklem_coz({ denklem, degisken }) {
    await hazirla();
    const n = kok.nerdamer;
    const parcalar = String(denklem || '').split(/[;\n]/).map(temizle).filter(Boolean).map(d => d.includes('=') ? d : d + '=0');
    try {
      if (parcalar.length > 1) {
        const c = n.solveEquations(parcalar);
        return 'Çözüm: ' + c.map(([a, v]) => a + ' = ' + v).join(', ');
      }
      const dg = degisken || ((parcalar[0].match(/[a-z]/i) || ['x'])[0]);
      const [sol, sag] = parcalar[0].split('=');
      const k = n('solve((' + sol + ')-(' + sag + '),' + dg + ')').toString().replace(/^\[|\]$/g, '');
      if (!k) return 'Bu denklemin gerçek çözümü bulunamadı.';
      const ham = k.split(',');
      if (ham.some(x => /\bi\b/.test(x))) return 'Bu denklemin gerçek sayılarda çözümü yok (kökler karmaşık sayı).';
      const kokler = ham.map(x => { try { const d = +(+n(x).evaluate().text('decimals')).toPrecision(10); return String(d) === x.trim() ? x : x + ' ≈ ' + d; } catch (e) { return x; } });
      return 'Çözüm (' + dg + '): ' + kokler.join(' ; ');
    } catch (e) {
      const w = await wolfram('solve ' + parcalar.join(', ') + (degisken ? ' for ' + degisken : ''));
      if (w) return 'Çözüm (Wolfram|Alpha): ' + w;
      return 'Motor bu denklemi çözemedi (' + e.message + '). Denklemi sadeleştirip tekrar dene; emin olmadığın sonucu öğrenciye söyleme.';
    }
  }
  kok.HesapMotoru = { hesapla, denklem_coz, hazirla };
})(window);
