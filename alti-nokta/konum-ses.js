/*
 * Altı Nokta · konum ve hamle seslendirme (Türkçe + Kurmancî)
 *  - FEN → sesli özet (Şah → Vezir → Kale → Fil → At → Piyon; önce Beyaz, sonra Siyah)
 *  - SAN/PGN hamlesi → konuşma dili ("Vezir h7'deki piyonu alır, şah!")
 *  - Sesli komutları anlar ("fil be beş", "d4 karesinde ne var", "siyah vezir nerede")
 * Bağımlılık yok. Tarayıcıda window.KonumSes, Node'da module.exports.
 */
(function (root) {
  'use strict';
  var FILES = 'abcdefgh';
  var ORDER = ['k', 'q', 'r', 'b', 'n', 'p'];
  var VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

  var L = {
    tr: {
      ad: { k: 'Şah', q: 'Vezir', r: 'Kale', b: 'Fil', n: 'At', p: 'Piyon' },
      adCok: { k: 'Şah', q: 'Vezirler', r: 'Kaleler', b: 'Filler', n: 'Atlar', p: 'Piyonlar' },
      renk: { w: 'Beyaz', b: 'Siyah' }, renkCok: { w: 'Beyazlar', b: 'Siyahlar' },
      sira: function (c) { return 'Sıra ' + (c === 'w' ? 'Beyazda' : 'Siyahta') + '.'; },
      ve: ' ve ', bos: 'boş',
      denge: function (d) { if (!d) return 'Malzeme eşit.'; return (d > 0 ? 'Beyaz' : 'Siyah') + ' ' + Math.abs(d) + ' puan önde.'; },
      kisa: 'Kısa rok', uzun: 'Uzun rok', sah: 'şah!', mat: 'mat!',
      // h7'ye / h7'deki / h7'de : sayının okunuşuna göre ünlü uyumu
      yonelme: ["'e", "'ye", "'e", "'e", "'e", "'ya", "'ye", "'e"],
      bulunma: ["'de", "'de", "'te", "'te", "'te", "'da", "'de", "'de"],
      bulunmaKi: ["'deki", "'deki", "'teki", "'teki", "'teki", "'daki", "'deki", "'deki"],
      gider: function (tas, kare, ilerle) { return tas + ' ' + kare + yon(this, kare) + (ilerle ? ' ilerler' : ' gider'); },
      alir: function (tas, kare, hedef) { return tas + ' ' + kare + bulKi(this, kare) + ' ' + (hedef ? tasAkk(hedef) : 'taşı') + ' alır'; },
      gecerken: function (kaynak, kare) { return kaynak + ' dikeyindeki piyon, ' + kare + bul(this, kare) + ' geçerken alır'; },
      terfi: function (t) { return t.toLowerCase() + (t === 'Vezir' || t === 'Fil' ? 'e' : t === 'At' ? 'a' : 'ye') + ' terfi eder'; },
      kareBos: function (k) { return k + ' karesi boş.'; },
      karede: function (k, c, t) { return k + ' karesinde ' + c.toLowerCase() + ' ' + t.toLowerCase() + ' var.'; },
      yok: function (c, t) { return c + ' ' + t.toLowerCase() + ' tahtada yok.'; }
    },
    ku: {
      ad: { k: 'Key', q: 'Ferzîn', r: 'Gerdûne', b: 'Tîravêj', n: 'Hesp', p: 'Serbaz' },
      adCok: { k: 'Key', q: 'Ferzîn', r: 'Gerdûne', b: 'Tîravêj', n: 'Hesp', p: 'Serbaz' },
      renk: { w: 'Spî', b: 'Reş' }, renkCok: { w: 'Spî', b: 'Reş' },
      sira: function (c) { return (c === 'w' ? 'Spî' : 'Reş') + ' dilîze.'; },
      ve: ' û ', bos: 'vala',
      denge: function (d) { if (!d) return 'Materyal wekhev e.'; return (d > 0 ? 'Spî' : 'Reş') + ' ' + Math.abs(d) + ' xalan li pêş e.'; },
      kisa: 'Keygerda kurt', uzun: 'Keygerda dirêj', sah: 'keygef!', mat: 'keybend!',
      // pirtûk: a1ê, e2yê, b3yê, d4ê … (du, sê bi dengdêrê diqedin → yê)
      ek: ['ê', 'yê', 'yê', 'ê', 'ê', 'ê', 'ê', 'ê'],
      gider: function (tas, kare) { return tas + ' diçe ' + kare + this.ek[+kare[1] - 1]; },
      alir: function (tas, kare, hedef) { return tas + ' ' + (hedef ? hedef.toLowerCase() + 'ê' : 'kevirê') + ' li ' + kare + this.ek[+kare[1] - 1] + ' digire'; },
      gecerken: function (kaynak, kare) { return 'Serbazê stûna ' + kaynak + ' bi rêbirînê li ' + kare + this.ek[+kare[1] - 1] + ' digire'; },
      terfi: function (t) { return 'dibe ' + t.toLowerCase(); },
      kareBos: function (k) { return 'Çarçika ' + k + ' vala ye.'; },
      karede: function (k, c, t) { return 'Li ' + k + this.ek[+k[1] - 1] + ' ' + t.toLowerCase() + 'ê ' + c.toLowerCase() + ' heye.'; },
      yok: function (c, t) { return t + 'ê ' + c.toLowerCase() + ' li ser textê nîne.'; }
    }
  };
  function yon(D, k) { return D.yonelme[+k[1] - 1]; }
  function bul(D, k) { return D.bulunma[+k[1] - 1]; }
  function bulKi(D, k) { return D.bulunmaKi[+k[1] - 1]; }
  function tasAkk(t) { var s = t.toLowerCase(); return s + ({ 'şah': 'ı', 'vezir': 'i', 'kale': 'yi', 'fil': 'i', 'at': 'ı', 'piyon': 'u' }[s] || 'i'); }

  // ---- FEN ----
  function fen(f) {
    var p = f.trim().split(/\s+/), b = {}, rows = p[0].split('/');
    for (var r = 0; r < 8; r++) {
      var f2 = 0;
      for (var i = 0; i < rows[r].length; i++) {
        var ch = rows[r][i];
        if (/\d/.test(ch)) f2 += +ch; else { b[FILES[f2] + (8 - r)] = ch; f2++; }
      }
    }
    return { b: b, side: p[1] || 'w', castle: p[2] || '-', ep: p[3] || '-' };
  }
  function renkOf(ch) { return ch === ch.toUpperCase() ? 'w' : 'b'; }
  function kareSirala(a, b) { return a[0] === b[0] ? a[1] - b[1] : a.charCodeAt(0) - b.charCodeAt(0); }
  function liste(arr, D) { return arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + D.ve + arr[arr.length - 1]; }

  function renkTaslari(P, c, D) {
    var parts = [];
    ORDER.forEach(function (t) {
      var sq = Object.keys(P.b).filter(function (k) { var ch = P.b[k]; return renkOf(ch) === c && ch.toLowerCase() === t; }).sort(kareSirala);
      if (!sq.length) return;
      parts.push((sq.length > 1 ? D.adCok[t] : D.ad[t]) + ' ' + liste(sq, D));
    });
    return D.renkCok[c] + ': ' + parts.join(', ') + '.';
  }
  function denge(P) {
    var d = 0; Object.keys(P.b).forEach(function (k) { var ch = P.b[k]; d += (renkOf(ch) === 'w' ? 1 : -1) * VAL[ch.toLowerCase()]; });
    return d;
  }

  function ozet(f, dil) {
    var D = L[dil || 'tr'], P = fen(f);
    return [D.sira(P.side), D.denge(denge(P)), renkTaslari(P, 'w', D), renkTaslari(P, 'b', D)].join(' ');
  }
  function renkOku(f, c, dil) { return renkTaslari(fen(f), c, L[dil || 'tr']); }
  function kareSor(f, kare, dil) {
    var D = L[dil || 'tr'], ch = fen(f).b[kare];
    return ch ? D.karede(kare, D.renk[renkOf(ch)], D.ad[ch.toLowerCase()]) : D.kareBos(kare);
  }
  function tasNerede(f, c, t, dil) {
    var D = L[dil || 'tr'], P = fen(f);
    var sq = Object.keys(P.b).filter(function (k) { var ch = P.b[k]; return renkOf(ch) === c && ch.toLowerCase() === t; }).sort(kareSirala);
    if (!sq.length) return D.yok(D.renk[c], D.ad[t]);
    return (dil === 'ku' ? D.ad[t] + 'ê ' + D.renk[c].toLowerCase() : D.renk[c] + ' ' + D.ad[t].toLowerCase()) + ': ' + liste(sq, D) + '.';
  }

  // ---- SAN → konuşma ----
  // harf: PGN İngilizce (KQRBN); Türkçe kitap (ŞVKFA); Kürtçe kitap (KFGTH)
  var HARF = {
    en: { K: 'k', Q: 'q', R: 'r', B: 'b', N: 'n' },
    tr: { 'Ş': 'k', V: 'q', K: 'r', F: 'b', A: 'n' },
    ku: { K: 'k', F: 'q', G: 'r', T: 'b', H: 'n' }
  };
  function hamleSesli(san, f, dil, notasyon) {
    var D = L[dil || 'tr'], H = HARF[notasyon || 'en'], s = san.trim();
    var son = /#$/.test(s) ? D.mat : /\+$/.test(s) ? D.sah : '';
    s = s.replace(/[+#!?]+$/, '').replace(/\s*e\.p\.$/, '');
    var out;
    if (/^[O0]-[O0]-[O0]$/.test(s)) out = D.uzun;
    else if (/^[O0]-[O0]$/.test(s)) out = D.kisa;
    else {
      var m = s.match(/^([^a-h\d])?([a-h])?([1-8])?(x)?([a-h][1-8])(?:=?([^a-h\d]))?$/);
      if (!m) return s;                                   // tanınmadı: olduğu gibi oku
      var tas = m[1] ? H[m[1]] : 'p', hedefKare = m[5], P = f ? fen(f) : null;
      var tasAd = D.ad[tas] || D.ad.p;
      if (m[4]) {
        var hedef = P && P.b[hedefKare];
        if (!hedef && tas === 'p' && P && P.ep === hedefKare) out = D.gecerken(m[2], hedefKare);
        else out = D.alir(tasAd, hedefKare, hedef ? D.ad[hedef.toLowerCase()] : null);
      } else out = D.gider(tasAd, hedefKare, tas === 'p');
      if (m[6]) out += ', ' + D.terfi(D.ad[H[m[6]] || 'q']);
    }
    return out + (son ? ', ' + son : '.');
  }

  // ---- sesli komutları anlama ----
  var SAYI = {
    tr: { bir: 1, iki: 2, 'üç': 3, uc: 3, 'dört': 4, dort: 4, 'beş': 5, bes: 5, 'altı': 6, alti: 6, yedi: 7, sekiz: 8 },
    ku: { yek: 1, du: 2, 'sê': 3, se: 3, 'çar': 4, car: 4, 'pênc': 5, penc: 5, 'şeş': 6, ses: 6, heft: 7, 'heşt': 8, hest: 8 }
  };
  var HARFSES = { a: 'a', be: 'b', b: 'b', ce: 'c', se: 'c', c: 'c', de: 'd', d: 'd', e: 'e', fe: 'f', f: 'f', ge: 'g', g: 'g', he: 'h', ha: 'h', h: 'h' };
  var TASSES = {
    tr: { 'şah': 'k', sah: 'k', vezir: 'q', kale: 'r', fil: 'b', at: 'n', piyon: 'p' },
    ku: { key: 'k', 'ferzîn': 'q', ferzin: 'q', 'gerdûne': 'r', gerdune: 'r', 'tîravêj': 'b', taravej: 'b', tiravej: 'b', hesp: 'n', serbaz: 'p' }
  };
  function normal(metin, dil) {
    var w = metin.toLocaleLowerCase(dil === 'ku' ? 'ku' : 'tr').replace(/[.,!?']/g, ' ').split(/\s+/).filter(Boolean), out = [];
    for (var i = 0; i < w.length; i++) {
      var a = w[i], b = w[i + 1];
      var m = a.match(/^([a-h])([1-8])$/);                       // "d4"
      if (m) { out.push(a); continue; }
      if (HARFSES[a] !== undefined && b && (SAYI[dil][b] || /^[1-8]$/.test(b))) {   // "be beş", "d 4"
        out.push(HARFSES[a] + (SAYI[dil][b] || b)); i++; continue;
      }
      out.push(a);
    }
    return out;
  }
  function komutAnla(metin, dil) {
    dil = dil || 'tr';
    var w = normal(metin, dil), j = ' ' + w.join(' ') + ' ';
    var kare = w.filter(function (x) { return /^[a-h][1-8]$/.test(x); });
    var tas = null, renk = null;
    w.forEach(function (x) { var y = TASSES[dil][x] ? x : x.replace(/(ya|yê|a|ê|ên)$/, ''); if (TASSES[dil][y]) tas = tas || TASSES[dil][y]; if (/^(beyaz|spî|spi)/.test(x)) renk = 'w'; if (/^(siyah|reş|res)$/.test(x)) renk = 'b'; });
    var tr = dil === 'tr';
    if (/( pozisyon| konum| tahtayı| özetle| oku )/.test(j) && tr && !kare.length && !renk) return { tip: 'ozet' };
    if (!tr && /( konum| text| hemû )/.test(j) && !kare.length && !renk) return { tip: 'ozet' };
    if (/( son hamle| tekrar| dubare| pêngava dawî)/.test(j)) return { tip: 'sonHamle' };
    if (/( ipucu| tehdit| alîkarî| gef )/.test(j)) return { tip: 'ipucu' };
    if (/( geri al| paşve)/.test(j)) return { tip: 'geriAl' };
    if (renk && tas && /( nerede| li ku)/.test(j)) return { tip: 'tasNerede', renk: renk, tas: tas };
    if (renk && /( taşlar| taşları| kevir)/.test(j)) return { tip: 'renk', renk: renk };
    if (kare.length === 1 && /( kare| ne var| çi heye| çarçik)/.test(j)) return { tip: 'kare', kare: kare[0] };
    if (kare.length >= 1) {                                    // hamle: "fil be beş", "e4", "at f3 alır"
      var al = /( alır| al | x | digire)/.test(j);
      var harf = { k: 'K', q: 'Q', r: 'R', b: 'B', n: 'N' }[tas] || '';
      if (/( kısa rok| keygerda kurt)/.test(j)) return { tip: 'hamle', san: 'O-O' };
      if (/( uzun rok| keygerda dirêj)/.test(j)) return { tip: 'hamle', san: 'O-O-O' };
      return { tip: 'hamle', san: harf + (al ? 'x' : '') + kare[kare.length - 1] };
    }
    if (/( kısa rok| keygerda kurt)/.test(j)) return { tip: 'hamle', san: 'O-O' };
    if (/( uzun rok| keygerda dirêj)/.test(j)) return { tip: 'hamle', san: 'O-O-O' };
    return { tip: 'anlasilmadi' };
  }

  var API = { fen: fen, ozet: ozet, renkOku: renkOku, kareSor: kareSor, tasNerede: tasNerede, hamleSesli: hamleSesli, komutAnla: komutAnla };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.KonumSes = API;
})(this);
