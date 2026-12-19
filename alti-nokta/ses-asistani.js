/*
 * Altı Nokta / Hevpeyvîna bi deng · sesli asistan modülü
 * - Web Speech API varsa onu kullanır; yoksa sunucuya ses kaydı gönderir (yedek yol).
 * - Ekran okuyucu (NVDA, JAWS, VoiceOver, TalkBack) ile çakışmaz:
 *     · Sesli yanıt (TTS) varsayılan olarak kullanıcının seçimine bağlıdır.
 *     · Her yanıt ayrıca aria-live bölgesine yazılır; ekran okuyucu bunu kendisi okur.
 *     · "Ekran okuyucum var" seçiliyse sitenin kendi sesi kapanır, çift okuma olmaz.
 * - Mikrofon yalnızca kullanıcı düğmeye bastığında açılır (Safari/iOS kuralı).
 */
(function (global) {
  'use strict';

  var SR = global.SpeechRecognition || global.webkitSpeechRecognition || null;
  var TTS = ('speechSynthesis' in global) ? global.speechSynthesis : null;

  function Asistan(opts) {
    this.lang = opts.lang || 'tr-TR';              // Kurmancî için: 'ku' (tarayıcı desteği yok → sunucu yolu)
    this.liveEl = opts.liveRegion;                 // <div aria-live="polite"> öğesi
    this.onText = opts.onText || function () {};   // tanınan metin geldiğinde
    this.onState = opts.onState || function () {}; // 'hazir' | 'dinliyor' | 'isleniyor' | 'hata'
    this.serverSTT = opts.serverSTT || null;       // function(blob, lang) -> Promise<string>
    this.serverTTS = opts.serverTTS || null;       // function(text, lang) -> Promise<url>
    this.ekranOkuyucu = load('ekranOkuyucu', false);
    this.sesliYanit = load('sesliYanit', true);
    this.hiz = load('hiz', 1);
    this._rec = null; this._media = null; this._chunks = [];
  }

  // ---- yetenekler ----
  Asistan.prototype.yetenek = function () {
    var tarayiciTanima = !!SR && this.lang !== 'ku';
    return {
      tarayiciTanima: tarayiciTanima,
      sunucuTanima: !!(this.serverSTT && global.MediaRecorder && navigator.mediaDevices),
      tarayiciSes: !!TTS && this.sesBul() !== null,
      guvenliBaglanti: global.isSecureContext === true        // mikrofon için HTTPS şart
    };
  };

  // ---- dinleme (yalnızca bir tıklama/tuş olayından çağrılmalı) ----
  Asistan.prototype.dinle = function () {
    var y = this.yetenek(), self = this;
    if (!y.guvenliBaglanti) return this._hata('Mikrofon yalnızca https:// sayfalarda çalışır.');
    this.sustur();                                   // kendi sesimizi mikrofona almayalım
    if (y.tarayiciTanima) return this._tarayiciDinle();
    if (y.sunucuTanima) return this._kayitDinle();
    return this._hata('Bu tarayıcı sesli komutu desteklemiyor. Soruyu yazarak sorabilirsiniz.');
  };

  Asistan.prototype._tarayiciDinle = function () {
    var self = this, r = new SR();
    r.lang = this.lang; r.interimResults = false; r.maxAlternatives = 3; r.continuous = false;
    r.onstart = function () { self.onState('dinliyor'); self.duyur('Dinliyorum.'); };
    r.onresult = function (e) {
      var t = e.results[0][0].transcript;
      self.onState('isleniyor'); self.onText(t, Array.prototype.map.call(e.results[0], function (a) { return a.transcript; }));
    };
    r.onerror = function (e) {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') return self._hata('Mikrofon izni verilmedi. Tarayıcı ayarlarından izin verin.');
      if (e.error === 'no-speech') return self._hata('Ses duyulmadı. Tekrar deneyin.');
      if (e.error === 'network' && self.serverSTT) return self._kayitDinle();   // çevrimdışı/ağ: yedek yol
      self._hata('Ses tanınamadı (' + e.error + ').');
    };
    r.onend = function () { self._rec = null; self.onState('hazir'); };
    this._rec = r;
    try { r.start(); } catch (err) { this._hata('Dinleme başlatılamadı.'); }
  };

  // Firefox ve Kurmancî için: kısa ses kaydı → sunucu (ör. Whisper / ElevenLabs Scribe)
  Asistan.prototype._kayitDinle = function () {
    var self = this;
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (stream) {
      var mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].filter(function (m) { return global.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m); })[0] || '';
      var mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      self._media = mr; self._chunks = [];
      mr.ondataavailable = function (e) { if (e.data.size) self._chunks.push(e.data); };
      mr.onstop = function () {
        stream.getTracks().forEach(function (t) { t.stop(); });
        self.onState('isleniyor');
        self.serverSTT(new Blob(self._chunks, { type: mime || 'audio/webm' }), self.lang)
          .then(function (t) { self.onText(t, [t]); self.onState('hazir'); })
          .catch(function () { self._hata('Ses sunucuya gönderilemedi.'); });
      };
      mr.start(); self.onState('dinliyor'); self.duyur('Dinliyorum. Bitince düğmeye tekrar basın.');
      setTimeout(function () { if (mr.state === 'recording') mr.stop(); }, 8000);   // en fazla 8 sn
    }).catch(function () { self._hata('Mikrofon izni verilmedi.'); });
  };

  Asistan.prototype.durdur = function () {
    if (this._rec) this._rec.stop();
    if (this._media && this._media.state === 'recording') this._media.stop();
  };

  // ---- yanıt: önce yazı (ekran okuyucu), sonra isteğe bağlı ses ----
  Asistan.prototype.yanitla = function (metin) {
    this.duyur(metin);
    if (this.ekranOkuyucu || !this.sesliYanit) return;    // ekran okuyucu varsa çift okuma yapma
    var ses = this.sesBul();
    if (TTS && ses) {
      var u = new SpeechSynthesisUtterance(metin);
      u.voice = ses; u.lang = ses.lang; u.rate = this.hiz;
      TTS.cancel(); TTS.speak(u);
    } else if (this.serverTTS) {                          // Kurmancî ya da ses yoksa: sunucu sesi (ElevenLabs)
      this.serverTTS(metin, this.lang).then(function (url) { var a = new Audio(url); a.play().catch(function () {}); });
    }
  };

  Asistan.prototype.sustur = function () { if (TTS) TTS.cancel(); };

  Asistan.prototype.sesBul = function () {
    if (!TTS) return null;
    var dil = this.lang.toLowerCase().slice(0, 2);
    var v = TTS.getVoices().filter(function (s) { return s.lang && s.lang.toLowerCase().indexOf(dil) === 0; });
    return v.find(function (s) { return s.localService; }) || v[0] || null;
  };

  // aria-live: ekran okuyucunun okuması için; aynı metin tekrar gelirse de okunsun diye önce temizlenir
  Asistan.prototype.duyur = function (metin) {
    if (!this.liveEl) return;
    var el = this.liveEl; el.textContent = '';
    setTimeout(function () { el.textContent = metin; }, 60);
  };

  Asistan.prototype._hata = function (m) { this.onState('hata'); this.duyur(m); };

  Asistan.prototype.ayar = function (k, v) { this[k] = v; try { localStorage.setItem('ucnokta.' + k, JSON.stringify(v)); } catch (e) {} };
  function load(k, d) { try { var v = localStorage.getItem('ucnokta.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }

  // Chrome sesleri geç yükler
  if (TTS && TTS.onvoiceschanged !== undefined) TTS.onvoiceschanged = function () {};

  global.UcNoktaAsistan = Asistan;
})(window);
