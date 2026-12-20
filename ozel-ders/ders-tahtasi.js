// MSG Satranç · ders tahtası (özel ders öğretmeni için)
// Öğretmen konum kurar, kare yakar, ok çizer, taş oynatır; öğrenci fareyle/parmakla oynatır.
// Şahlar tahtadaysa tam satranç kuralı (chess.js), değilse taşların gidiş kuralları uygulanır.
import { Chess } from '../alti-nokta/chess.js';

const F = 'abcdefgh';
const AD = { k: 'şah', q: 'vezir', r: 'kale', b: 'fil', n: 'at', p: 'piyon' };
const RENK_AD = { w: 'beyaz', b: 'siyah' };
const IMG = (c, t) => '../gorseller/taslar/' + c + t.toUpperCase() + '.svg';
const VURGU = { kirmizi: 'rgba(228,87,61,.75)', yesil: 'rgba(46,157,74,.7)', sari: 'rgba(255,200,61,.85)' };
const OK = { kirmizi: '#d63b22', yesil: '#2e9d4a', mavi: '#2f7de1' };

export class DersTahtasi {
  constructor(kok, { hamleBildir } = {}) {
    this.kok = kok; this.hamleBildir = hamleBildir || (() => {});
    this.tas = {}; this.sira = 'w'; this.oynanir = false; this.sec = null;
    this.gecmis = []; this.ileri = []; this.vurgu = {}; this.oklar = []; this.yildizlar = new Set(); this.oyunTik = null; this.yildizHamle = null; this.sonrasi = null;
    kok.innerHTML = '<div class="dt-tahta" role="grid" aria-label="Ders tahtası"></div><svg class="dt-ok" viewBox="0 0 800 800" aria-hidden="true"><defs>' +
      Object.entries(OK).map(([k, c]) => `<marker id="uc-${k}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>`).join('') +
      '</defs></svg><img class="dt-hayalet" alt="" hidden>';
    this.izgara = kok.querySelector('.dt-tahta'); this.svg = kok.querySelector('.dt-ok'); this.hay = kok.querySelector('.dt-hayalet');
    this._olaylar(); this.kur('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR', 'w', false);
  }

  /* ---------- geri al / ileri al ---------- */
  _anlik() { return { tas: JSON.parse(JSON.stringify(this.tas)), sira: this.sira, oynanir: this.oynanir }; }
  _kaydet() { if (Object.keys(this.tas).length) { this.gecmis.push(this._anlik()); if (this.gecmis.length > 200) this.gecmis.shift(); } this.ileri = []; }
  _yukle(a) { this.tas = a.tas; this.sira = a.sira; this.oynanir = a.oynanir; this.sec = null; this.vurgu = {}; this.oklar = []; this.ciz(); }
  geriAl(adim = 1) {
    let n = 0; adim = Math.max(1, Math.min(50, Number(adim) || 1));
    while (n < adim && this.gecmis.length) { this.ileri.push(this._anlik()); this._yukle(this.gecmis.pop()); n++; }
    this._gezinti && this._gezinti();
    return n ? n + ' adım geri alındı. ' + this.ozet() : 'Geri alınacak hamle yok.';
  }
  ileriAl(adim = 1) {
    let n = 0; adim = Math.max(1, Math.min(50, Number(adim) || 1));
    while (n < adim && this.ileri.length) { this.gecmis.push(this._anlik()); this._yukle(this.ileri.pop()); n++; }
    this._gezinti && this._gezinti();
    return n ? n + ' adım ileri gidildi. ' + this.ozet() : 'İleride hamle yok.';
  }

  /* ---------- öğretmenin araçları ---------- */
  kur(fen, sira = 'w', oynanir = false) {
    const yer = String(fen || '').trim().split(/\s+/)[0];
    const satirlar = yer.split('/');
    if (satirlar.length !== 8) throw new Error('FEN 8 sıra olmalı.');
    const tas = {};
    const onceki = this.tas && Object.keys(this.tas).length ? this._anlik() : null;
    for (let i = 0; i < 8; i++) {
      let f = 0;
      for (const ch of satirlar[i]) {
        if (/\d/.test(ch)) f += +ch;
        else if (/[kqrbnpKQRBNP]/.test(ch)) { if (f > 7) throw new Error('Bir sırada 8 kareden fazlası var.'); tas[F[f] + (8 - i)] = { c: ch === ch.toUpperCase() ? 'w' : 'b', t: ch.toLowerCase() }; f++; }
        else throw new Error('FEN içinde tanınmayan harf: ' + ch);
      }
      if (f !== 8) throw new Error((8 - i) + '. sıra 8 kare değil.');
    }
    if (onceki) { this.gecmis.push(onceki); this.ileri = []; }
    this.tas = tas; this.sira = sira === 'b' || sira === 'siyah' ? 'b' : 'w'; this.oynanir = !!oynanir;
    this.sec = null; this.vurgu = {}; this.oklar = []; this.ciz();
    return this.ozet();
  }
  kareler(liste, renk = 'kirmizi') {
    this.vurgu = {};
    String(liste || '').toLowerCase().split(/[\s,;]+/).filter(k => /^[a-h][1-8]$/.test(k)).forEach(k => this.vurgu[k] = VURGU[renk] || VURGU.kirmizi);
    this.ciz();
  }
  okCiz(liste, renk = 'mavi') {
    this.oklar = String(liste || '').toLowerCase().split(/[\s,;]+/).map(s => s.match(/^([a-h][1-8])\W*([a-h][1-8])$/)).filter(Boolean).map(m => ({ a: m[1], b: m[2], r: OK[renk] ? renk : 'mavi' }));
    this.okCizim();
  }
  ogretmenOynat(a, b) {
    a = String(a).toLowerCase().trim(); b = String(b).toLowerCase().trim();
    const s = this._hamle(a, b, true);
    if (!s.ok) return 'Olmadı: ' + s.neden;
    return s.soz + ' ' + this.ozet();
  }
  ozet() {
    const p = [];
    for (const c of ['w', 'b']) {
      const l = Object.entries(this.tas).filter(([, v]) => v.c === c).map(([k, v]) => AD[v.t] + ' ' + k);
      p.push(RENK_AD[c] + ': ' + (l.length ? l.join(', ') : 'taş yok'));
    }
    return 'Tahtada ' + p.join('; ') + '. Sıra ' + (this.sira === 'w' ? 'beyazda' : 'siyahta') + '.';
  }

  /* ---------- kurallar ---------- */
  _fen() {
    let r = '';
    for (let y = 8; y >= 1; y--) { let bos = 0; for (let f = 0; f < 8; f++) { const t = this.tas[F[f] + y]; if (!t) { bos++; continue; } if (bos) { r += bos; bos = 0; } r += t.c === 'w' ? t.t.toUpperCase() : t.t; } if (bos) r += bos; if (y > 1) r += '/'; }
    return r + ' ' + this.sira + ' - - 0 1';
  }
  _tamKural() {
    const v = Object.values(this.tas);
    return v.filter(t => t.t === 'k' && t.c === 'w').length === 1 && v.filter(t => t.t === 'k' && t.c === 'b').length === 1;
  }
  gidisler(k) {
    const t = this.tas[k]; if (!t) return [];
    if (this._tamKural()) { try { const c = new Chess(this._fen()); return c.moves({ square: k, verbose: true }).map(m => m.to); } catch (e) {} }
    const f0 = F.indexOf(k[0]), y0 = +k[1], s = [];
    const ekle = (f, y) => { if (f < 0 || f > 7 || y < 1 || y > 8) return 'dis'; const q = F[f] + y, o = this.tas[q]; if (!o) { s.push(q); return 'bos'; } if (o.c !== t.c) s.push(q); return 'dolu'; };
    const kay = (yon) => yon.forEach(([df, dy]) => { let f = f0 + df, y = y0 + dy; while (ekle(f, y) === 'bos') { f += df; y += dy; } });
    const DUZ = [[1, 0], [-1, 0], [0, 1], [0, -1]], CAP = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    if (t.t === 'r') kay(DUZ);
    else if (t.t === 'b') kay(CAP);
    else if (t.t === 'q') kay(DUZ.concat(CAP));
    else if (t.t === 'n') [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(([a, b]) => ekle(f0 + a, y0 + b));
    else if (t.t === 'k') DUZ.concat(CAP).forEach(([a, b]) => ekle(f0 + a, y0 + b));
    else if (t.t === 'p') {
      const d = t.c === 'w' ? 1 : -1, bas = t.c === 'w' ? 2 : 7;
      const bir = F[f0] + (y0 + d);
      if (y0 + d >= 1 && y0 + d <= 8 && !this.tas[bir]) { s.push(bir); const iki = F[f0] + (y0 + 2 * d); if (y0 === bas && !this.tas[iki]) s.push(iki); }
      [-1, 1].forEach(df => { const q = F[f0 + df] + (y0 + d); const o = this.tas[q]; if (f0 + df >= 0 && f0 + df <= 7 && o && o.c !== t.c) s.push(q); });
    }
    return s;
  }
  _hamle(a, b, ogretmen) {
    const t = this.tas[a];
    if (!t) return { ok: false, neden: a + ' karesinde taş yok.' };
    if (!this.gidisler(a).includes(b)) return { ok: false, neden: RENK_AD[t.c] + ' ' + AD[t.t] + ' ' + a + ' karesinden ' + b + ' karesine kurallara göre gidemez.' };
    const alinan = this.tas[b];
    this._kaydet();
    delete this.tas[a]; this.tas[b] = t;
    let ek = '';
    if (t.t === 'p' && (b[1] === '8' || b[1] === '1')) { t.t = 'q'; ek = ' Piyon son sıraya ulaştı ve vezir oldu.'; }
    this.sira = t.c === 'w' ? 'b' : 'w'; this.sec = null; this.oklar = [];
    this.vurgu = { [a]: VURGU.sari, [b]: VURGU.sari };
    this.ciz(); this._gezinti && this._gezinti(); if (this.sonrasi) try { this.sonrasi(a, b); } catch (e) {}
    const soz = RENK_AD[t.c] + ' ' + AD[t.t === 'q' && ek ? 'p' : t.t] + ' ' + a + ' karesinden ' + b + ' karesine gitti' + (alinan ? ' ve ' + RENK_AD[alinan.c] + ' ' + AD[alinan.t] + ' taşını aldı' : '') + '.' + ek;
    return { ok: true, soz };
  }

  /* ---------- çizim ---------- */
  ciz() {
    let h = '';
    for (let y = 8; y >= 1; y--) for (let f = 0; f < 8; f++) {
      const k = F[f] + y, t = this.tas[k], koyu = (f + y) % 2 === 1;
      const hedef = this.sec && this.gidisler(this.sec).includes(k);
      h += `<div class="dt-kare ${koyu ? 'koyu' : 'acik'}${this.sec === k ? ' secili' : ''}" data-k="${k}" role="gridcell" aria-label="${k}${t ? ' ' + RENK_AD[t.c] + ' ' + AD[t.t] : ''}"${this.vurgu[k] ? ` style="box-shadow:inset 0 0 0 999px ${this.vurgu[k]}"` : ''}>` +
        (f === 0 ? `<span class="dt-y">${y}</span>` : '') + (y === 1 ? `<span class="dt-f">${F[f]}</span>` : '') +
        (this.yildizlar.has(k) ? '<span class="eg-yildiz" aria-label="yıldız">⭐</span>' : '') + (t ? `<img src="${IMG(t.c, t.t)}" alt="" draggable="false">` : '') + (hedef ? `<i class="${t ? 'dt-al' : 'dt-nokta'}"></i>` : '') + '</div>';
    }
    this.izgara.innerHTML = h; this.okCizim();
    this.kok.classList.toggle('oynanir', this.oynanir);
  }
  okCizim() {
    const m = k => [(F.indexOf(k[0]) + 0.5) * 100, (8 - +k[1] + 0.5) * 100];
    this.svg.querySelectorAll('line').forEach(l => l.remove());
    for (const o of this.oklar) {
      const [x1, y1] = m(o.a), [x2, y2] = m(o.b), d = Math.hypot(x2 - x1, y2 - y1) || 1, kis = 30;
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2 - (x2 - x1) / d * kis); l.setAttribute('y2', y2 - (y2 - y1) / d * kis);
      l.setAttribute('stroke', OK[o.r]); l.setAttribute('stroke-width', 18); l.setAttribute('stroke-linecap', 'round'); l.setAttribute('opacity', '.85');
      l.setAttribute('marker-end', `url(#uc-${o.r})`); this.svg.appendChild(l);
    }
  }

  /* ---------- öğrencinin hamlesi ---------- */
  _ogrenci(a, b) {
    if (!this.oynanir) { this.hamleBildir(null, 'Öğretmen şimdi anlatıyor; taşlar oynanamaz.'); return; }
    const t = this.tas[a];
    const s = this._hamle(a, b, false);
    if (s.ok && this.yildizHamle && this.yildizHamle(b)) return;
    if (s.ok) this.hamleBildir('[Tahta] Öğrenci hamle yaptı: ' + s.soz + ' ' + this.ozet(), null);
    else this.hamleBildir('[Tahta] Öğrenci kurala aykırı bir hamle denedi: ' + (t ? RENK_AD[t.c] + ' ' + AD[t.t] + ' ' + a + ' → ' + b : a + ' → ' + b) + '. Tahta buna izin vermedi.', s.neden);
  }
  _kare(x, y) { const r = this.izgara.getBoundingClientRect(); if (x < r.left || y < r.top || x > r.right || y > r.bottom) return null; return F[Math.floor((x - r.left) / r.width * 8)] + (8 - Math.floor((y - r.top) / r.height * 8)); }
  _olaylar() {
    let sur = null;
    this.izgara.addEventListener('pointerdown', e => {
      const k = this._kare(e.clientX, e.clientY);
      if (k && this.oyunTik) { this.oyunTik(k); return; }
      if (!k || !this.oynanir) return;
      if (this.sec && this.sec !== k && (!this.tas[k] || this.tas[k].c !== this.tas[this.sec].c)) { const a = this.sec; this.sec = null; this._ogrenci(a, k); return; }
      if (!this.tas[k]) { this.sec = null; this.ciz(); return; }
      this.sec = k; this.ciz(); sur = { a: k, x: e.clientX, y: e.clientY, tasidi: false };
      this.izgara.setPointerCapture(e.pointerId); e.preventDefault();
    });
    this.izgara.addEventListener('pointermove', e => {
      if (!sur) return;
      if (!sur.tasidi && Math.hypot(e.clientX - sur.x, e.clientY - sur.y) < 5) return;
      if (!sur.tasidi) { sur.tasidi = true; const t = this.tas[sur.a]; this.hay.src = IMG(t.c, t.t); this.hay.hidden = false; const w = this.izgara.getBoundingClientRect().width / 8; this.hay.style.width = this.hay.style.height = w + 'px'; const img = this.izgara.querySelector(`[data-k="${sur.a}"] img`); if (img) img.style.opacity = '.25'; }
      const r = this.kok.getBoundingClientRect(), w = this.hay.offsetWidth;
      this.hay.style.left = (e.clientX - r.left - w / 2) + 'px'; this.hay.style.top = (e.clientY - r.top - w / 2) + 'px';
    });
    const bit = (e, iptal) => { if (!sur) return; const d = sur; sur = null; this.hay.hidden = true; if (!d.tasidi) return; const k = iptal ? null : this._kare(e.clientX, e.clientY); if (k && k !== d.a) this._ogrenci(d.a, k); else this.ciz(); };
    this.izgara.addEventListener('pointerup', e => bit(e, false));
    this.izgara.addEventListener('pointercancel', e => bit(e, true));
  }
}
