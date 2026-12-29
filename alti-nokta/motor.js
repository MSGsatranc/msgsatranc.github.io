/*
 * Altı Nokta · satranç motoru bağlantısı (Stockfish 19 lite + chess.js)
 *
 * Asistanın altın kuralı: hamle ve pozisyon konusunda son söz motorundur.
 * Bu dosya motoru konuşur hale getirir:
 *   - hamleYap("Nf3")      → kurala uygun mu? Değilse nedenini söyler.
 *   - degerlendir("Bd3")   → kullanıcının hamlesini motorun en iyi hamlesiyle karşılaştırır.
 *   - ipucu(1|2)           → 1: hangi taşa bakmalı, 2: hamlenin kendisi ve nedeni.
 *   - durum()              → "Pozisyon eşit", "Beyaz açık önde", "Beyaz 3 hamlede mat ediyor".
 *   - tehditler()          → rakibin tehdidi ve korumasız taşlar.
 *   - rakipOyna(seviye)    → bilgisayar rakip olarak oynar (seviye 0-20).
 * Tarayıcıda: Stockfish bir Web Worker içinde, ziyaretçinin kendi bilgisayarında çalışır.
 * Sunucu masrafı yok, aynı anda kaç kişi girerse girsin her biri kendi motorunu kullanır.
 *
 * Kullanım (tarayıcı):
 *   import { Chess } from './chess.js';
 *   const M = new UcNoktaMotor({ Chess, KonumSes, motorYolu: 'stockfish-19-lite-single.js' });
 *   const c = await M.degerlendir('Nf3'); A.yanitla(c.sesli);
 */
(function (root) {
  'use strict';

  // ---------- motor bağlantısı (tarayıcı: Worker, Node: npm stockfish) ----------
  function motorAc(yol) {
    var dinleyiciler = [];
    var gonder;
    if (typeof Worker !== 'undefined') {
      var w = new Worker(yol || 'stockfish-19-lite-single.js');
      w.onmessage = function (e) { var l = typeof e.data === 'string' ? e.data : ''; dinleyiciler.forEach(function (f) { f(l); }); };
      gonder = function (k) { w.postMessage(k); };
      return { gonder: gonder, dinle: function (f) { dinleyiciler.push(f); }, birak: function (f) { dinleyiciler = dinleyiciler.filter(function (g) { return g !== f; }); }, kapat: function () { w.terminate(); } };
    }
    var sf = require('stockfish')('lite-single', function (l) { dinleyiciler.forEach(function (f) { f(l); }); });
    // Node'da motorun kendi çıktısı içinden komut gönderilemez; sıra bozulmadan bir sonraki tura erteliyoruz
    return { gonder: function (k) { setTimeout(function () { sf.processCommand(k); }, 0); }, dinle: function (f) { dinleyiciler.push(f); }, birak: function (f) { dinleyiciler = dinleyiciler.filter(function (g) { return g !== f; }); }, kapat: function () { sf.terminate(); } };
  }

  var AD = { k: 'şah', q: 'vezir', r: 'kale', b: 'fil', n: 'at', p: 'piyon' };
  var AD_BUYUK = { k: 'Şah', q: 'Vezir', r: 'Kale', b: 'Fil', n: 'At', p: 'Piyon' };
  var RENK = { w: 'Beyaz', b: 'Siyah' };
  var DEGER = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  var YONELME = ["'e", "'ye", "'e", "'e", "'e", "'ya", "'ye", "'e"];
  var BULUNMA_KI = ["'deki", "'deki", "'teki", "'teki", "'teki", "'daki", "'deki", "'deki"];
  function ye(k) { return k + YONELME[+k[1] - 1]; }
  function deki(k) { return k + BULUNMA_KI[+k[1] - 1]; }
  function akk(t) { return t + ({ 'şah': 'ı', vezir: 'i', kale: 'yi', fil: 'i', at: 'ı', piyon: 'u' }[t] || 'i'); }
  function bas(s) { return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1); }
  function iyelik(t) { return t + ({ 'şah': 'ına', vezir: 'ine', kale: 'ne', fil: 'ine', at: 'ına', piyon: 'una' }[t] || 'ine'); }
  function noktasiz(c) { return c.replace(/\.$/, ''); }            // "mat!" korunur, sondaki nokta gider
  function cumle2(c) { return /[.!?]$/.test(c) ? c : c + '.'; }

  function Motor(o) {
    o = o || {};
    this.Chess = o.Chess || (typeof require !== 'undefined' ? require('chess.js').Chess : null);
    this.KS = o.KonumSes || (typeof require !== 'undefined' ? require('./konum-ses.js') : null);
    this.oyun = new this.Chess(o.fen || undefined);
    this.derinlik = o.derinlik || 14;           // lite motor için hızlı ve yeterli
    this.m = motorAc(o.motorYolu);
    this._hazir = this._baslat();
    this._sira = Promise.resolve();             // motora aynı anda tek soru gitsin
    this.sonHamle = null;
  }

  Motor.prototype._baslat = function () {
    var self = this;
    return new Promise(function (ok) {
      function f(l) { if (l === 'uciok') { self.m.gonder('isready'); } if (l === 'readyok') { self.m.birak(f); ok(); } }
      self.m.dinle(f);
      self.m.gonder('uci');
    });
  };

  // ---------- ham analiz: { satirlar: [{uci, san, puan, mat, pv}] } (puan: sırası gelen tarafın gözünden, santipiyon) ----------
  Motor.prototype.analiz = function (fen, cokluPV, derinlik) {
    var self = this;
    fen = fen || this.oyun.fen();
    var is = function () {
      return self._hazir.then(function () {
        return new Promise(function (ok) {
          var sat = {};
          function f(l) {
            var m = l.match(/^info .*?depth (\d+).*?multipv (\d+) score (cp|mate) (-?\d+).*? pv (.+)$/);
            if (m) sat[m[2]] = { tur: m[3], deger: +m[4], pv: m[5].split(' ') };
            if (/^bestmove/.test(l)) {
              self.m.birak(f);
              var C = self.Chess, out = [];
              Object.keys(sat).sort().forEach(function (k) {
                var s = sat[k], g = new C(fen), san = null;
                try { san = g.move({ from: s.pv[0].slice(0, 2), to: s.pv[0].slice(2, 4), promotion: s.pv[0][4] }).san; } catch (e) {}
                out.push({ uci: s.pv[0], san: san, puan: s.tur === 'cp' ? s.deger : (s.deger > 0 ? 100000 - s.deger : -100000 - s.deger), mat: s.tur === 'mate' ? s.deger : null, pv: s.pv });
              });
              ok({ fen: fen, satirlar: out });
            }
          }
          self.m.dinle(f);
          self.m.gonder('setoption name MultiPV value ' + (cokluPV || 1));
          self.m.gonder('position fen ' + fen);
          self.m.gonder('go depth ' + (derinlik || self.derinlik) + ' movetime 1500');   // yavaş telefonda da en çok 1,5 saniye düşünsün
        });
      });
    };
    var p = this._sira.then(is, is);
    this._sira = p.catch(function () {});
    return p;
  };

  // ---------- puanı söze çevir (Beyaz gözünden) ----------
  Motor.prototype.puanSoz = function (s, siraKimde) {
    var isaret = siraKimde === 'w' ? 1 : -1;
    if (s.mat !== null) {
      var kazanan = (s.mat * isaret) > 0 ? 'Beyaz' : 'Siyah';
      var n = Math.abs(s.mat);
      return n === 1 ? kazanan + ' tek hamlede mat ediyor.' : kazanan + ' ' + n + ' hamlede mat ediyor.';
    }
    var cp = s.puan * isaret, a = Math.abs(cp), kim = cp > 0 ? 'Beyaz' : 'Siyah';
    if (a < 40) return 'Pozisyon eşit.';
    if (a < 100) return kim + ' biraz önde.';
    if (a < 250) return kim + ' açık önde.';
    if (a < 600) return kim + ' kazanmaya çok yakın.';
    return kim + ' kazanıyor.';
  };

  // ---------- hamleyi tanı: "Nf3", "e2e4", {from,to} ----------
  Motor.prototype._coz = function (h, g) {
    var kopya = new this.Chess((g || this.oyun).fen());
    try {
      if (typeof h === 'object') return kopya.move(h);
      h = String(h).trim();
      if (/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(h)) return kopya.move({ from: h.slice(0, 2), to: h.slice(2, 4), promotion: h[4] || 'q' });
      return kopya.move(h);
    } catch (e) { return null; }
  };

  // neden olmadığını açıkla
  Motor.prototype._nedenGecersiz = function (h) {
    var g = this.oyun, s = String(h).replace(/[+#!?]/g, '');
    var hedef = (s.match(/([a-h][1-8])(=?[QRBN])?$/) || [])[1];
    var tas = /^[KQRBN]/.test(s) ? s[0].toLowerCase() : 'p';
    if (/^O-O/.test(s)) return g.inCheck() ? 'Şah altındayken rok yapılamaz.' : 'Şu an rok yapılamıyor. Şahın ya da kalenin önü kapalı, ya da daha önce oynamışlar.';
    if (!hedef) return 'Bu hamleyi anlayamadım.';
    var adaylar = g.moves({ verbose: true }).filter(function (m) { return m.piece === tas; });
    if (!adaylar.length) return 'Oynayabilecek ' + AD[tas] + ' yok.';
    var oraya = adaylar.filter(function (m) { return m.to === hedef; });
    if (g.inCheck()) return 'Şahın tehdit altında. Önce şahı kurtarman gerekiyor.';
    var kendi = g.get(hedef);
    if (kendi && kendi.color === g.turn()) return hedef + ' karesinde kendi ' + AD[kendi.type] + ' duruyor.';
    if (!oraya.length) {
      var gidebilir = adaylar.map(function (m) { return m.to; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 6);
      return bas(AD[tas]) + ' ' + ye(hedef) + ' gidemiyor. ' + bas(AD[tas]) + ' şu karelere gidebilir: ' + gidebilir.join(', ') + '.';
    }
    return 'Bu hamle kurallara uygun değil.';
  };

  // ---------- 1) hamle yap (sadece kural denetimi) ----------
  Motor.prototype.hamleYap = function (h) {
    var once = this.oyun.fen(), m = this._coz(h);
    if (!m) return { ok: false, sesli: this._nedenGecersiz(h) };
    this.oyun.move(m.san);
    this.sonHamle = { san: m.san, fen: once };
    return { ok: true, san: m.san, sesli: this.KS.hamleSesli(m.san, once, 'tr'), fen: this.oyun.fen(), bitti: this._bitis() };
  };

  Motor.prototype._bitis = function () {
    var g = this.oyun;
    if (g.isCheckmate()) return 'Mat! ' + RENK[g.turn() === 'w' ? 'b' : 'w'] + ' kazandı.';
    if (g.isStalemate()) return 'Pat oldu. Oyun berabere.';
    if (g.isThreefoldRepetition()) return 'Aynı pozisyon üç kez tekrarlandı. Oyun berabere.';
    if (g.isInsufficientMaterial()) return 'Mat edecek taş kalmadı. Oyun berabere.';
    if (g.isDraw()) return 'Oyun berabere.';
    return null;
  };

  // ---------- 2) kullanıcının hamlesini değerlendir, sonra oyna ----------
  Motor.prototype.degerlendir = function (h) {
    var self = this, fen = this.oyun.fen(), m = this._coz(h);
    if (!m) return Promise.resolve({ ok: false, sesli: this._nedenGecersiz(h) });
    return this.analiz(fen, 3).then(function (a) {
      var enIyi = a.satirlar[0];
      var gSonra = new self.Chess(fen); gSonra.move(m.san);
      return self.analiz(gSonra.fen(), 1).then(function (b) {
        var sonra = b.satirlar[0];
        var kullaniciPuan = sonra ? -sonra.puan : (gSonra.isCheckmate() ? 100000 : 0);   // rakip gözünden geldi, çevir
        var kayip = Math.max(0, enIyi.puan - kullaniciPuan);
        var enIyiMi = enIyi.uci === (m.from + m.to + (m.promotion || ''));
        var sinif = enIyiMi || kayip < 20 ? 'enIyi' : kayip < 60 ? 'iyi' : kayip < 150 ? 'zayif' : kayip < 300 ? 'hata' : 'buyukHata';
        var hamleSoz = self.KS.hamleSesli(m.san, fen, 'tr');
        var cumle, cumle_ = function (c) { return cumle2(c); };
        if (sinif === 'enIyi') cumle = 'Harika hamle! Analize göre de en iyisi bu.';
        else if (sinif === 'iyi') cumle = 'İyi hamle. Bir alternatif daha vardı: ' + cumle_(self.KS.hamleSesli(enIyi.san, fen, 'tr')) + ' ' + self.neden(fen, enIyi.san);
        else {
          cumle = ({ zayif: 'Olur, fena değil. ', hata: 'Bir dakika, bu hamle zayıf kaldı. ', buyukHata: 'Dikkat, bu hamle sana pahalıya mal olabilir. ' })[sinif];
          // önce neden kötü: rakibin cevabı
          if (sonra && sonra.san && (sinif === 'hata' || sinif === 'buyukHata')) {
            var gC = new self.Chess(gSonra.fen()), cev = gC.move(sonra.san);
            var cevSoz = noktasiz(self.KS.hamleSesli(sonra.san, gSonra.fen(), 'tr'));
            if (sonra.mat !== null && sonra.mat > 0) cumle += 'Çünkü rakip şimdi mat edebilir: ' + cumle_(cevSoz) + ' ';
            else if (cev.captured) cumle += 'Çünkü rakip şimdi şunu yapabilir: ' + cumle_(cevSoz) + ' ';
          }
          cumle += 'Daha iyisi şuydu: ' + cumle_(self.KS.hamleSesli(enIyi.san, fen, 'tr')) + ' ' + self.neden(fen, enIyi.san);
        }
        var durumSoz = sonra ? self.puanSoz(sonra, gSonra.turn()) : '';
        self.oyun.move(m.san);
        self.sonHamle = { san: m.san, fen: fen };
        var bitti = self._bitis();
        return { ok: true, san: m.san, sinif: sinif, kayip: kayip, enIyi: enIyi.san,
          sesli: hamleSoz + ' ' + cumle.trim() + (bitti ? ' ' + bitti : (durumSoz ? ' Şimdi: ' + durumSoz : '')), bitti: bitti, fen: self.oyun.fen(),
          geriAlinabilir: sinif === 'hata' || sinif === 'buyukHata' };
      });
    });
  };

  // ---------- en iyi hamlenin basit nedeni (yapay zekâ beyni eklenince daha ayrıntılı anlatır) ----------
  Motor.prototype.neden = function (fen, san) {
    var C = this.Chess, g = new C(fen), m;
    try { m = g.move(san); } catch (e) { return ''; }
    var r = [];
    if (g.isCheckmate()) return 'Çünkü bu mat!';
    if (m.captured) {
      var korunuyor = g.attackers(m.to, g.turn()).length > 0;
      r.push(korunuyor ? bas(akk(AD[m.captured])) + ' alıyorsun, değiş tokuş oluyor.' : bas(AD[m.captured]) + ' korumasızdı, bedavaya alınıyor.');
    }
    if (g.isCheck()) r.push('Üstelik şah çekiyor.');
    // hamleden sonra saldırılan değerli rakip taşlar
    var hedefler = [];
    g.board().forEach(function (sira) { sira.forEach(function (k) {
      if (k && k.color === g.turn() && k.type !== 'p' && k.type !== 'k' && g.attackers(k.square, m.color).indexOf(m.to) >= 0) hedefler.push(k);
    }); });
    if (hedefler.length >= 2) r.push('Aynı anda iki taşa saldırıyor: ' + hedefler.slice(0, 2).map(function (k) { return deki(k.square) + ' ' + AD[k.type]; }).join(' ve ') + '. Bu bir çatal.');
    else if (hedefler.length === 1 && !m.captured) r.push(deki(hedefler[0].square) + ' ' + AD[hedefler[0].type] + ' tehdit altına giriyor.');
    if (/O-O/.test(m.san)) r.push('Şahını güvenceye alıyor, kalesini oyuna sokuyor.');
    if (!r.length && (m.piece === 'n' || m.piece === 'b') && /[18]/.test(m.from[1])) r.push('Taşını oyuna sokuyor, gelişimini tamamlıyor.');
    if (!r.length && m.piece === 'p' && /[de]/.test(m.to[0])) r.push('Merkezi güçlendiriyor.');
    return r.join(' ');
  };

  // ---------- 3) ipucu: seviye 1 taş, seviye 2 hamle ----------
  Motor.prototype.ipucu = function (seviye) {
    var self = this, fen = this.oyun.fen();
    return this.analiz(fen, 1).then(function (a) {
      var e = a.satirlar[0]; if (!e) return { sesli: 'Oynanacak hamle kalmadı.' };
      var g = new self.Chess(fen), m = g.move(e.san);
      if (seviye !== 2) return { sesli: 'İpucu: ' + deki(m.from) + ' ' + iyelik(AD[m.piece]) + ' bak. Bir daha ipucu istersen hamlenin kendisini söylerim.', enIyi: e.san };
      return { sesli: 'En güçlü hamle: ' + self.KS.hamleSesli(e.san, fen, 'tr') + ' ' + self.neden(fen, e.san), enIyi: e.san };
    });
  };

  // ---------- 4) durum ----------
  Motor.prototype.durum = function () {
    var self = this, g = this.oyun;
    var b = this._bitis(); if (b) return Promise.resolve({ sesli: b });
    return this.analiz(g.fen(), 1).then(function (a) { return { sesli: self.puanSoz(a.satirlar[0], g.turn()) + (g.inCheck() ? ' Şahın tehdit altında!' : '') }; });
  };

  // Açmazları (bağlamaları) kuralla bul: şaha bağlı (mutlak) ve vezire bağlı (göreli). Asistan açmazı yalnızca buradan söyler.
  Motor.prototype.acmazlar = function (fen) {
    var g = fen ? new this.Chess(fen) : this.oyun, out = [], F = 'abcdefgh';
    var yon = [[1,0,'d'],[-1,0,'d'],[0,1,'d'],[0,-1,'d'],[1,1,'c'],[1,-1,'c'],[-1,1,'c'],[-1,-1,'c']];
    ['w','b'].forEach(function (renk) {
      var hedefler = [];
      g.board().forEach(function (sira) { sira.forEach(function (k) { if (k && k.color === renk && (k.type === 'k' || k.type === 'q')) hedefler.push(k); }); });
      hedefler.forEach(function (h) {
        yon.forEach(function (y) {
          var f = F.indexOf(h.square[0]), r = +h.square[1], ara = null;
          for (;;) {
            f += y[0]; r += y[1]; if (f < 0 || f > 7 || r < 1 || r > 8) break;
            var sq = F[f] + r, t = g.get(sq); if (!t) continue;
            if (!ara) { if (t.color === renk && t.type !== 'k') { ara = { sq: sq, t: t }; continue; } break; }
            var uyar = t.type === 'q' || (y[2] === 'd' ? t.type === 'r' : t.type === 'b');
            if (t.color !== renk && uyar && !(h.type === 'q' && t.type === 'q') && !(h.type === 'q' && ara.t.type === 'q')) {
              out.push({ renk: renk, tas: ara.t.type, kare: ara.sq, baglayan: t.type, bkare: sq, hedef: h.type });
            }
            break;
          }
        });
      });
    });
    return out;
  };
  Motor.prototype.acmazSoz = function (fen) {
    var a = this.acmazlar(fen); if (!a.length) return '';
    return 'Açmaz: ' + a.map(function (x) {
      return (x.renk === 'w' ? 'beyaz ' : 'siyah ') + deki(x.kare) + ' ' + AD[x.tas] + ', ' + deki(x.bkare) + ' ' + AD[x.baglayan] + ' tarafından ' + (x.hedef === 'k' ? 'şaha' : 'vezire') + ' bağlanmış';
    }).join('; ') + '.';
  };
  // ---------- 5) tehditler: korumasız taşlar + rakibin en büyük tehdidi ----------
  Motor.prototype.tehditler = function () {
    var self = this, g = this.oyun, ben = g.turn(), rakip = ben === 'w' ? 'b' : 'w', s = [];
    if (g.inCheck()) s.push('Şahın tehdit altında! Önce onu kurtarmalısın.');
    g.board().forEach(function (sira) { sira.forEach(function (k) {
      if (k && k.color === ben && k.type !== 'k') {
        var sald = g.attackers(k.square, rakip), kor = g.attackers(k.square, ben);
        if (sald.length && !kor.length) s.push(bas(deki(k.square)) + ' ' + AD[k.type] + ' saldırı altında ve korumasız.');
        else if (sald.length && sald.some(function (sq) { return DEGER[g.get(sq).type] < DEGER[k.type]; })) s.push(bas(deki(k.square)) + ' ' + AD[k.type] + ' daha değersiz bir taşın saldırısı altında.');
      }
    }); });
    var ac = this.acmazSoz(); if (ac) s.push(ac);
    if (g.inCheck()) return Promise.resolve({ sesli: s.join(' ') });
    // sırayı rakibe verip ne yapmak istediğine bak (sıfır hamle yöntemi)
    var p = fen2Rakip(g.fen());
    return this.analiz(p, 1).then(function (a) {
      var e = a.satirlar[0];
      if (e && e.san) {
        var gg = new self.Chess(p), m = gg.move(e.san);
        if (m.captured || gg.isCheck() || e.mat !== null) s.push('Rakibin planı: ' + cumle2(noktasiz(self.KS.hamleSesli(e.san, p, 'tr'))) + ' Buna karşı önlem al.');
      }
      return { sesli: s.length ? s.join(' ') : 'Şu an doğrudan bir tehdit yok.' };
    }).catch(function () { return { sesli: s.length ? s.join(' ') : 'Şu an doğrudan bir tehdit yok.' }; });
  };
  function fen2Rakip(fen) { var p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-'; return p.join(' '); }

  // ---------- 6) bilgisayar rakip ----------
  Motor.prototype.rakipOyna = function (seviye) {
    var self = this, fen = this.oyun.fen();
    var sev = Math.max(0, Math.min(20, seviye == null ? 5 : seviye));
    self.m.gonder('setoption name Skill Level value ' + sev);
    return this.analiz(fen, 1, sev < 10 ? 6 + sev : this.derinlik).then(function (a) {
      self.m.gonder('setoption name Skill Level value 20');
      var e = a.satirlar[0]; if (!e) return { sesli: self._bitis() || 'Oyun bitti.' };
      self.oyun.move(e.san); self.sonHamle = { san: e.san, fen: fen };
      var bitti = self._bitis();
      return { san: e.san, sesli: 'Rakibin hamlesi: ' + self.KS.hamleSesli(e.san, fen, 'tr') + (bitti ? ' ' + bitti : ''), bitti: bitti, fen: self.oyun.fen() };
    });
  };

  // ---------- yardımcılar ----------
  Motor.prototype.geriAl = function () {
    var m = this.oyun.undo(); if (!m) return { sesli: 'Geri alınacak hamle yok.' };
    return { sesli: 'Geri aldım: ' + cumle2(noktasiz(this.KS.hamleSesli(m.san, m.before, 'tr'))) + ' Sıra yine ' + (this.oyun.turn() === 'w' ? 'beyazda.' : 'siyahta.') };
  };
  Motor.prototype.yeniOyun = function (fen) { this.oyun = new this.Chess(fen || undefined); this.sonHamle = null; return { sesli: 'Yeni oyun başladı. Taşlar başlangıç yerlerinde. Sıra beyazda.' }; };
  Motor.prototype.sonHamleSoz = function () { return { sesli: this.sonHamle ? 'Son hamle: ' + this.KS.hamleSesli(this.sonHamle.san, this.sonHamle.fen, 'tr') : 'Henüz hamle yapılmadı.' }; };
  Motor.prototype.kapat = function () { this.m.kapat(); };

  if (typeof module !== 'undefined' && module.exports) module.exports = Motor; else root.UcNoktaMotor = Motor;
})(this);
