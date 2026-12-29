/* MSG Benim Öğretmenim · Tahta çizim katmanı
 * Öğretmen (sesli asistan) tahtaya_yaz aracına "ÇİZ:{...}" biçiminde bir JSON yazınca
 * bu dosya tahtaya SVG şekil, grafik, şema ya da küçük bir deney çizer.
 * eval / new Function kullanılmaz; fonksiyon ifadeleri kendi ayrıştırıcımızla hesaplanır.
 * Tüm çizimler özgündür (ders kitabı görseli kopyalanmamıştır). */
(function (G) {
'use strict';
const NS = 'http://www.w3.org/2000/svg';
const R = { beyaz: '#F4F1E8', sari: '#F2C46B', kirmizi: '#FF9A84', yesil: '#9BE3B0', mavi: '#9CC9FF', mor: '#D7B4FF', turuncu: '#FFB870', gri: 'rgba(244,241,232,.42)', soluk: 'rgba(244,241,232,.14)', tahta: '#1F3D33' };
const SIRA = ['sari', 'mavi', 'kirmizi', 'yesil', 'mor', 'turuncu', 'beyaz'];
const renk = (r, i) => R[r] || (typeof r === 'string' && /^#[0-9a-f]{3,8}$/i.test(r) ? r : R[SIRA[(i || 0) % SIRA.length]]);
const az = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sayi = (v, d) => { const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : +v; return v !== null && v !== '' && isFinite(n) ? n : d; };
const yuv = (n, b = 2) => { if (!isFinite(n)) return ''; const r = Math.round(n * 10 ** b) / 10 ** b; return String(Object.is(r, -0) ? 0 : r).replace('.', ','); };
const dizi = v => Array.isArray(v) ? v : v == null || v === '' ? [] : String(v).split(/\s*[;|]\s*/);
const sinirla = (n, a, b) => Math.max(a, Math.min(b, n));
const D2R = Math.PI / 180;
let kimlik = 0, kirpNo = 0;

// ---------- Stil ----------
function stilEkle() {
  if (document.getElementById('cizimStil')) return;
  const s = document.createElement('style'); s.id = 'cizimStil';
  s.textContent = `
.etk{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.15);border-radius:14px;padding:12px;color:#F4F1E8;font-size:16px;line-height:1.45}
.etk .yon{font-size:14px;color:#cfe3d8;margin:0 0 8px}
.etk button{font:inherit;cursor:pointer;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#F4F1E8;padding:8px 10px;margin:4px}
.etk button:hover{background:rgba(255,255,255,.16)}
.etk .ok{background:#2f7d4f!important;border-color:#5fd18b!important}.etk .no{background:#8a3a2e!important;border-color:#ff9a85!important}
.etk .sec{outline:3px solid #F2C46B}
.etk .ana{background:#c8962e;color:#fff;border:0;font-weight:700}
.etk .kutu{display:inline-block;background:rgba(242,196,107,.15);border:1px solid #F2C46B;border-radius:10px;padding:8px 10px;margin:4px}
.etk .sonuc{margin-top:8px;font-weight:700;color:#F2C46B}
.etk table{width:100%;border-collapse:collapse}.etk td,.etk th{border:1px solid rgba(255,255,255,.2);padding:6px;vertical-align:top}.etk th{color:#F2C46B}
.etk input{font:inherit;width:100%;box-sizing:border-box;border-radius:8px;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.25);color:#fff;padding:5px}
.etk .kart{min-height:120px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:20px;background:rgba(242,196,107,.12);border:2px solid #F2C46B;border-radius:14px;padding:16px;cursor:pointer;margin:6px 0}
.etk .sutunlar{display:flex;gap:8px;flex-wrap:wrap}.etk .sutunlar>div{flex:1;min-width:140px;border:1px dashed rgba(255,255,255,.3);border-radius:10px;padding:6px;min-height:60px}
.cizim{margin:10px auto 14px;max-width:560px;width:100%;font-family:system-ui,sans-serif;white-space:normal}
.cizim svg{display:block;width:100%;height:auto;overflow:visible}
.cizim .bas{font-family:"Caveat","Comic Sans MS",cursive;font-size:26px;color:#F2C46B;text-align:center;margin:0 0 4px}
.cizim text{font-family:"Caveat","Comic Sans MS","Segoe Print",cursive;fill:#F4F1E8}
.cizim text.ek{font-family:system-ui,sans-serif}
.cizim .c{stroke-dasharray:1;stroke-dashoffset:1;animation:cz-ciz .9s ease forwards}
.cizim .f{opacity:0;animation:cz-gel .6s ease forwards}
@keyframes cz-ciz{to{stroke-dashoffset:0}} @keyframes cz-gel{to{opacity:1}}
.cizim .kontrol{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:center;margin-top:8px;font-family:system-ui,sans-serif;font-size:15px;color:#F4F1E8}
.cizim .kontrol label{display:flex;align-items:center;gap:8px;font-weight:600;margin:0;flex-wrap:wrap;justify-content:center}
.cizim .kontrol input[type=range]{width:150px;accent-color:#F2C46B;font-size:16px;padding:0;letter-spacing:0;border:0;max-width:none}
.cizim .kontrol button{font-size:15px;min-height:40px;padding:6px 14px;border-radius:999px;background:#F2C46B;color:#1B1F1D;border:0;font-weight:700}
.cizim .kontrol output{min-width:44px;color:#F2C46B;font-weight:700}
.cizim .sonuc{text-align:center;font-family:system-ui,sans-serif;font-size:15px;line-height:1.45;color:#9BE3B0;margin-top:6px;min-height:20px}
.cizim table{border-collapse:collapse;margin:0 auto;font-family:"Caveat",cursive;font-size:24px;color:#F4F1E8}
.cizim td,.cizim th{border:2px solid rgba(244,241,232,.5);padding:4px 12px;text-align:center}
.cizim th{color:#F2C46B}
.cizim .kartlar{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.cizim .kart2{border:2px solid rgba(244,241,232,.5);border-radius:12px;padding:10px 14px;min-width:120px;text-align:center;font-family:"Caveat",cursive;font-size:24px}
.cizim .kart2 small{display:block;font-family:system-ui,sans-serif;font-size:14px;color:#9CC9FF}
.cizim .balon{max-width:85%;margin:6px 0;padding:8px 14px;border-radius:16px;font-family:"Caveat",cursive;font-size:23px;background:rgba(156,201,255,.18);border:2px solid #9CC9FF}
.cizim .balon.b{margin-left:auto;background:rgba(242,196,107,.18);border-color:#F2C46B}
.cizim .balon b{font-family:system-ui,sans-serif;font-size:13px;display:block;color:#9BE3B0}
@media (prefers-reduced-motion:reduce){.cizim .c{animation:none;stroke-dashoffset:0}.cizim .f{animation:none;opacity:1}}
`;
  document.head.append(s);
}

// ---------- Güvenli ifade ayrıştırıcı ----------
const FONK = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: x => 1 / Math.tan(x), sec: x => 1 / Math.cos(x), csc: x => 1 / Math.sin(x),
  asin: Math.asin, acos: Math.acos, atan: Math.atan, arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan,
  sqrt: Math.sqrt, kok: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, mutlak: Math.abs,
  ln: Math.log, log: Math.log10, log10: Math.log10, log2: Math.log2, exp: Math.exp, floor: Math.floor, ceil: Math.ceil,
  round: Math.round, sgn: Math.sign, sign: Math.sign
};
const TRIG = new Set(['sin', 'cos', 'tan', 'cot', 'sec', 'csc']);
function onIsle(s) {
  return String(s).toLowerCase()
    .replace(/[−–—]/g, '-').replace(/[×·⋅]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi')
    .replace(/²/g, '^2').replace(/³/g, '^3').replace(/√/g, 'sqrt').replace(/∛/g, 'cbrt')
    .replace(/(\d),(\d)/g, '$1.$2').replace(/\*\*/g, '^').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ü/g, 'u');
}
function ayristir(girdi, degisken = 'x', derece = false) {
  const s = onIsle(girdi); let i = 0; const T = [];
  const adlar = [...Object.keys(FONK), 'pi', 'e', 'x', 't'];
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) { let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; T.push({ t: 'n', v: parseFloat(s.slice(i, j)) }); i = j; continue; }
    if (/[a-z_]/.test(c)) { let j = i; while (j < s.length && /[a-z_0-9]/.test(s[j])) j++; let w = s.slice(i, j);
      while (w) { const ad = adlar.filter(a => w.startsWith(a)).sort((a, b) => b.length - a.length)[0];
        if (!ad) throw new Error('tanınmayan sembol: ' + w); T.push({ t: 'i', v: ad }); w = w.slice(ad.length); }
      i = j; continue; }
    if ('+-*/^()|!'.includes(c)) { T.push({ t: c }); i++; continue; }
    throw new Error('beklenmeyen karakter: ' + c);
  }
  let p = 0; const bak = () => T[p], al = () => T[p++];
  const tr = f => derece && TRIG.has(f) ? (x => FONK[f](x * D2R)) : FONK[f];
  function ifade() { let a = terim(); while (bak() && (bak().t === '+' || bak().t === '-')) { const o = al().t, b = terim(), A = a; a = o === '+' ? v => A(v) + b(v) : v => A(v) - b(v); } return a; }
  const baslar = () => { const k = bak(); return k && (k.t === 'n' || k.t === 'i' || k.t === '('); };
  function terim() { let a = tekli(); for (;;) { const k = bak(); if (k && (k.t === '*' || k.t === '/')) { al(); const b = tekli(), A = a; a = k.t === '*' ? v => A(v) * b(v) : v => A(v) / b(v); } else if (baslar()) { const b = us(), A = a; a = v => A(v) * b(v); } else return a; } }
  function tekli() { const k = bak(); if (k && k.t === '-') { al(); const a = tekli(); return v => -a(v); } if (k && k.t === '+') { al(); return tekli(); } return us(); }
  function us() { const a = sonek(); if (bak() && bak().t === '^') { al(); const b = tekli(); return v => Math.pow(a(v), b(v)); } return a; }
  function sonek() { let a = birincil(); while (bak() && bak().t === '!') { al(); const A = a; a = v => { const n = Math.round(A(v)); if (n < 0 || n > 170) return NaN; let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; }; } return a; }
  function birincil() {
    const k = al(); if (!k) throw new Error('ifade eksik');
    if (k.t === 'n') return () => k.v;
    if (k.t === '(') { const a = ifade(); if (!bak() || al().t !== ')') throw new Error('parantez kapanmadı'); return a; }
    if (k.t === '|') { const a = ifade(); if (!bak() || al().t !== '|') throw new Error('mutlak değer kapanmadı'); return v => Math.abs(a(v)); }
    if (k.t === 'i') {
      if (k.v === 'pi') return () => Math.PI; if (k.v === 'e') return () => Math.E;
      if (k.v === degisken || k.v === 'x' || k.v === 't') return v => v;
      const f = tr(k.v); if (!f) throw new Error('bilinmeyen fonksiyon: ' + k.v);
      const ar = bak() && bak().t === '(' ? birincil() : us(); return v => f(ar(v));
    }
    throw new Error('beklenmeyen işaret: ' + k.t);
  }
  const f = ifade(); if (p < T.length) throw new Error('fazla karakter');
  return v => { const r = f(v); return typeof r === 'number' ? r : NaN; };
}

// ---------- SVG yardımcıları ----------
function Sahne(W, H) {
  const ic = []; let gec = 0;
  const g = d => { gec = Math.min(gec + (d === undefined ? 0.1 : d), 1.4); return gec.toFixed(2); };
  const S = {
    W, H, ic,
    ekle: s => ic.push(s),
    cizgi(x1, y1, x2, y2, o = {}) { ic.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${renk(o.renk || 'beyaz')}" stroke-width="${o.k || 2.6}" stroke-linecap="round"${o.kesik ? ' stroke-dasharray="6 6"' : ` pathLength="1" class="c" style="animation-delay:${g(o.d)}s"`}${o.ok ? ` marker-end="url(#ok${o.ok})"` : ''}/>`); },
    yol(d, o = {}) { ic.push(`<path d="${d}" fill="${o.dolgu ? renk(o.dolgu) : 'none'}"${o.dolgu ? ` fill-opacity="${o.saydam || .25}"` : ''} stroke="${o.renk === 'yok' ? 'none' : renk(o.renk || 'beyaz')}" stroke-width="${o.k || 2.6}" stroke-linejoin="round" stroke-linecap="round"${o.kesik ? ' stroke-dasharray="6 6"' : ` pathLength="1" class="c" style="animation-delay:${g(o.d)}s"`}${o.ok ? ` marker-end="url(#ok${o.ok})"` : ''}/>`); },
    cember(cx, cy, r, o = {}) { S.yol(`M${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}Z`, o); },
    elips(cx, cy, rx, ry, o = {}) { ic.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${o.dolgu ? renk(o.dolgu) : 'none'}" fill-opacity="${o.saydam || .25}" stroke="${renk(o.renk || 'beyaz')}" stroke-width="${o.k || 2.6}"${o.kesik ? ' stroke-dasharray="6 6"' : ''} class="f" style="animation-delay:${g(o.d)}s"/>`); },
    nokta(x, y, o = {}) { ic.push(`<circle cx="${x}" cy="${y}" r="${o.r || 4.5}" fill="${o.bos ? R.tahta : renk(o.renk || 'sari')}" stroke="${renk(o.renk || 'sari')}" stroke-width="2.5" class="f" style="animation-delay:${g(o.d === undefined ? .04 : o.d)}s"/>`); },
    yazi(x, y, t, o = {}) { if (t === '' || t == null) return; ic.push(`<text x="${x}" y="${y}" font-size="${o.b || 20}" text-anchor="${o.h || 'middle'}" dominant-baseline="middle" class="f${o.ek ? ' ek' : ''}" style="${o.renk ? `fill:${renk(o.renk)};` : ''}${o.kalin ? 'font-weight:700;' : ''}animation-delay:${g(o.d === undefined ? .03 : o.d)}s">${esc(t)}</text>`); },
    dikdortgen(x, y, w, h, o = {}) { S.yol(`M${x} ${y}h${w}v${h}h${-w}Z`, o); },
    kutu(x, y, w, h, metin, o = {}) { ic.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx || 8}" fill="${R.tahta}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx || 8}" fill="${renk(o.renk || 'mavi')}" fill-opacity="${o.saydam || .18}" stroke="${renk(o.renk || 'mavi')}" stroke-width="2" class="f" style="animation-delay:${g(o.d)}s"/>`); S.yazi(x + w / 2, y + h / 2 + 1, metin, { b: o.b || 18, renk: o.yazirenk, ek: o.ek }); }
  };
  return S;
}
function svgYap(S, baslik) {
  const k = ++kimlik;
  const ok = c => `<marker id="ok${c}${k}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${R[c]}"/></marker>`;
  const ic = S.ic.join('').replace(/url\(#ok(\w+)\)/g, `url(#ok$1${k})`);
  return `<svg viewBox="0 0 ${S.W} ${S.H}" xmlns="${NS}" role="img" aria-label="${esc(baslik || 'Tahtadaki çizim')}"><defs>${Object.keys(R).map(ok).join('')}</defs>${ic}</svg>`;
}
function gorus(noktalar, W = 400, Hmax = 330, pad = 38, esit = true) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  noktalar.forEach(([x, y]) => { if (isFinite(x) && isFinite(y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } });
  if (!isFinite(x0)) { x0 = 0; x1 = 1; y0 = 0; y1 = 1; }
  const gw = Math.max(x1 - x0, 1e-6), gh = Math.max(y1 - y0, 1e-6);
  let sx = (W - 2 * pad) / gw, sy = (Hmax - 2 * pad) / gh;
  if (esit) sx = sy = Math.min(sx, sy);
  const H = Math.min(Hmax, Math.round(gh * sy + 2 * pad)); const ox = (W - gw * sx) / 2;
  return { W, H, X: x => +(ox + (x - x0) * sx).toFixed(2), Y: y => +(H - pad - (y - y0) * sy).toFixed(2), s: sx };
}
const mesafe = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const orta = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const merkez = pts => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
function disaIt(p, m, uz) { const dx = p[0] - m[0], dy = p[1] - m[1], d = Math.hypot(dx, dy) || 1; return [p[0] + dx / d * uz, p[1] + dy / d * uz]; }

function cokgenCiz(S, P, o = {}) {
  const n = P.length, M = merkez(P);
  S.yol('M' + P.map(p => p.join(' ')).join('L') + 'Z', { renk: o.renk || 'beyaz', dolgu: o.dolgu, saydam: .12, kesik: o.kesik });
  const ad = dizi(o.etiketler);
  P.forEach((p, i) => { if (ad[i]) { const q = disaIt(p, M, 18); S.yazi(q[0], q[1], ad[i], { b: 24, renk: 'sari' }); } });
  const kn = dizi(o.kenarlar);
  P.forEach((p, i) => { const q = P[(i + 1) % n]; if (kn[i]) { const m = orta(p, q), d = disaIt(m, M, 17); S.yazi(d[0], d[1], kn[i], { b: 20, renk: 'mavi' }); } });
  const ac = dizi(o.acilar), dik = new Set(dizi(o.dik).map(v => isNaN(+v) ? ad.indexOf(v) : +v));
  P.forEach((p, i) => {
    const a = P[(i + n - 1) % n], b = P[(i + 1) % n];
    const u1 = [a[0] - p[0], a[1] - p[1]], u2 = [b[0] - p[0], b[1] - p[1]], l1 = Math.hypot(...u1), l2 = Math.hypot(...u2);
    if (!l1 || !l2) return; const e1 = [u1[0] / l1, u1[1] / l1], e2 = [u2[0] / l2, u2[1] / l2];
    if (dik.has(i)) { const k = 13; S.yol(`M${p[0] + e1[0] * k} ${p[1] + e1[1] * k}L${p[0] + (e1[0] + e2[0]) * k} ${p[1] + (e1[1] + e2[1]) * k}L${p[0] + e2[0] * k} ${p[1] + e2[1] * k}`, { renk: 'kirmizi', k: 2 }); }
    else if (ac[i]) {
      const r = 24, s1 = [p[0] + e1[0] * r, p[1] + e1[1] * r], s2 = [p[0] + e2[0] * r, p[1] + e2[1] * r], cr = e1[0] * e2[1] - e1[1] * e2[0];
      S.yol(`M${s1.join(' ')}A${r} ${r} 0 0 ${cr > 0 ? 1 : 0} ${s2.join(' ')}`, { renk: 'kirmizi', k: 2 });
      const bis = [e1[0] + e2[0], e1[1] + e2[1]], bl = Math.hypot(...bis) || 1;
      S.yazi(p[0] + bis[0] / bl * 42, p[1] + bis[1] / bl * 42, ac[i], { b: 18, renk: 'kirmizi' });
    }
  });
}
function sekilCiz(pts, o) {
  const V = gorus(pts, 400, o.yukseklik_px || 300, 58);
  const S = Sahne(400, V.H), P = pts.map(([x, y]) => [V.X(x), V.Y(y)]);
  cokgenCiz(S, P, o); return { S, V, P };
}

// ---------- Üçgen ----------
function ucgenNoktalari(o) {
  if (Array.isArray(o.noktalar) && o.noktalar.length >= 3) return o.noktalar.slice(0, 3).map(p => [sayi(p[0], 0), sayi(p[1], 0)]);
  const ks = dizi(o.kenarlar).map(v => sayi(String(v).replace(/[^0-9.,-]/g, ''), NaN));
  const c = String(o.cesit || '').toLowerCase();
  if (/es?kenar|eşkenar/.test(c)) return [[0, 0], [4, 0], [2, 2 * Math.sqrt(3)]];
  if (/ikiz/.test(c)) return [[0, 0], [4, 0], [2, 3.6]];
  if (/dik/.test(c)) { let a = ks[0], b = ks[1]; if (!(a > 0 && b > 0)) { a = 3; b = 4; } return [[0, a], [0, 0], [b, 0]]; }
  if (ks.length >= 3 && ks.every(v => v > 0)) { const [ab, bc, ca] = ks; const x = (ab * ab + ca * ca - bc * bc) / (2 * ab), y2 = ca * ca - x * x; if (y2 > 0) return [[0, 0], [ab, 0], [x, Math.sqrt(y2)]]; }
  if (/genis|geniş/.test(c)) return [[0, 0], [5, 0], [-1.4, 2.4]];
  return [[0, 0], [5, 0], [1.7, 3.2]];
}
function ucgen(o) {
  const pts = ucgenNoktalari(o);
  const et = dizi(o.etiketler).length ? dizi(o.etiketler) : ['A', 'B', 'C'];
  const isDik = /dik/.test(String(o.cesit || '')) && !o.noktalar;
  const dik = o.dik !== undefined ? o.dik : isDik ? 1 : '';
  const ky = o.kenar_yazilari || (isDik && dizi(o.kenarlar).length >= 2 ? [dizi(o.kenarlar)[0], dizi(o.kenarlar)[1], dizi(o.kenarlar)[2] || ''] : o.kenarlar);
  const { S, P } = sekilCiz(pts, { etiketler: et, kenarlar: ky, acilar: o.acilar, dik, dolgu: 'mavi' });
  dizi(o.ozel).forEach(oz => {
    const [tip, kose] = String(oz).toLowerCase().split(/[:\s]+/); const i = Math.max(0, et.map(e => String(e).toLowerCase()).indexOf(kose || ''));
    const A = P[i], B = P[(i + 1) % 3], C = P[(i + 2) % 3]; let H;
    if (/yuks|yüks/.test(tip)) { const bx = C[0] - B[0], by = C[1] - B[1], t = ((A[0] - B[0]) * bx + (A[1] - B[1]) * by) / (bx * bx + by * by); H = [B[0] + t * bx, B[1] + t * by];
      if (t < 0 || t > 1) S.cizgi(t < 0 ? B[0] : C[0], t < 0 ? B[1] : C[1], H[0], H[1], { renk: 'gri', kesik: true });
      S.cizgi(A[0], A[1], H[0], H[1], { renk: 'yesil', k: 2.2 }); const ul = Math.hypot(bx, by), e = [bx / ul * 10, by / ul * 10], d = [A[0] - H[0], A[1] - H[1]], dl = Math.hypot(...d) || 1, f = [d[0] / dl * 10, d[1] / dl * 10];
      S.yol(`M${H[0] + e[0]} ${H[1] + e[1]}l${f[0]} ${f[1]}l${-e[0]} ${-e[1]}`, { renk: 'yesil', k: 1.8 }); S.yazi(H[0] + 6, H[1] + 18, 'H', { b: 20, renk: 'yesil' }); }
    else if (/kenaro/.test(tip)) { H = orta(B, C); S.cizgi(A[0], A[1], H[0], H[1], { renk: 'turuncu', k: 2.2 }); S.nokta(H[0], H[1], { renk: 'turuncu', r: 3.5 }); S.yazi(H[0] + 6, H[1] + 18, 'D', { b: 20, renk: 'turuncu' }); }
    else if (/aci|açı/.test(tip)) { const b = mesafe(A, C), c = mesafe(A, B); H = [(B[0] * b + C[0] * c) / (b + c), (B[1] * b + C[1] * c) / (b + c)]; S.cizgi(A[0], A[1], H[0], H[1], { renk: 'mor', k: 2.2 }); S.yazi(H[0] + 6, H[1] + 18, 'E', { b: 20, renk: 'mor' }); }
    else if (/agirlik|ağırlık/.test(tip)) { const Gm = merkez(P); P.forEach((p, j) => { const m = orta(P[(j + 1) % 3], P[(j + 2) % 3]); S.cizgi(p[0], p[1], m[0], m[1], { renk: 'turuncu', k: 1.6, kesik: true }); }); S.nokta(Gm[0], Gm[1], { renk: 'turuncu' }); S.yazi(Gm[0] + 14, Gm[1] - 10, 'G', { b: 20, renk: 'turuncu' }); }
    else if (/orta/.test(tip)) { const m1 = orta(A, B), m2 = orta(A, C); S.cizgi(m1[0], m1[1], m2[0], m2[1], { renk: 'yesil', k: 2.2 }); }
  });
  if (o.pisagor) S.yazi(200, S.H - 10, o.pisagor === true ? 'a² + b² = c²' : o.pisagor, { b: 20, renk: 'yesil' });
  return S;
}

// ---------- Dörtgenler ve çokgenler ----------
function dortgen(t, o) {
  let pts, dik = [];
  const a = sayi(o.en || o.taban || o.alt || o.a || o.kenar, NaN), b = sayi(o.boy || o.b, NaN);
  if (/kare/.test(t)) { const k = a > 0 ? a : 4; pts = [[0, 0], [k, 0], [k, k], [0, k]]; dik = [0, 1, 2, 3]; }
  else if (/dikdortgen/.test(t)) { const w = a > 0 ? a : 6, h = b > 0 ? b : sayi(o.yukseklik, 3.5); pts = [[0, 0], [w, 0], [w, h], [0, h]]; dik = [0, 1, 2, 3]; }
  else if (/yamuk/.test(t)) { const alt = a > 0 ? a : 7, ust = sayi(o.ust, alt * .55), h = sayi(o.yukseklik || o.h, 3.2); const dk = /dik/.test(o.cesit || ''); const ofs = dk ? 0 : (alt - ust) / 2; pts = [[0, 0], [alt, 0], [ofs + ust, h], [ofs, h]]; if (dk) dik = [0, 3]; }
  else if (/paralel/.test(t)) { const w = a > 0 ? a : 6, h = b > 0 ? b : sayi(o.yukseklik, 3), k = sayi(o.kayma, 1.8); pts = [[0, 0], [w, 0], [w + k, h], [k, h]]; }
  else if (/eskenar_dortgen|rombus|deltoid/.test(t)) { const k = a > 0 ? a : 4, an = sayi(o.aci, 60) * D2R; pts = [[0, 0], [k, 0], [k + k * Math.cos(an), k * Math.sin(an)], [k * Math.cos(an), k * Math.sin(an)]]; }
  else { const n = sinirla(Math.round(sayi(o.n || o.kenar_sayisi, 6)), 3, 12); pts = Array.from({ length: n }, (_, i) => [Math.cos(Math.PI / 2 + i * 2 * Math.PI / n) * 3, Math.sin(Math.PI / 2 + i * 2 * Math.PI / n) * 3]); }
  const et = dizi(o.etiketler).length ? dizi(o.etiketler) : 'ABCDEFGHIJKL'.slice(0, pts.length).split('');
  const { S, P } = sekilCiz(pts, { etiketler: et, kenarlar: o.kenar_yazilari || o.kenarlar, acilar: o.acilar, dik: o.dik !== undefined ? o.dik : dik, dolgu: 'mavi' });
  if (o.kosegen || o.kosegenler) { const n = P.length; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if (!(i === 0 && j === n - 1)) S.cizgi(P[i][0], P[i][1], P[j][0], P[j][1], { renk: 'gri', kesik: true, k: 2 }); }
  if (/yamuk|paralel/.test(t) && !/dik/.test(o.cesit || '')) { const D = P[3]; S.cizgi(D[0], D[1], D[0], P[0][1], { renk: 'yesil', kesik: true, k: 2 }); S.yazi(D[0] + 8, (D[1] + P[0][1]) / 2, o.h_yazi || ('h' + (o.yukseklik ? ' = ' + o.yukseklik : '')), { b: 18, renk: 'yesil', h: 'start' }); }
  return S;
}
function cokgenNoktadan(o) {
  const pts = (o.noktalar || []).map(p => [sayi(p[0], 0), sayi(p[1], 0)]); if (pts.length < 3) throw new Error('çokgen için en az 3 nokta gerekli');
  const et = dizi(o.etiketler).length ? dizi(o.etiketler) : 'ABCDEFGHIJKL'.slice(0, pts.length).split('');
  return sekilCiz(pts, { etiketler: et, kenarlar: o.kenar_yazilari || o.kenarlar, acilar: o.acilar, dik: o.dik, dolgu: 'mavi' }).S;
}

// ---------- Çember ----------
function cember(o) {
  const S = Sahne(400, 320), cx = 200, cy = 160, r = 120, deg = a => [cx + r * Math.cos(-a * D2R), cy + r * Math.sin(-a * D2R)];
  S.cember(cx, cy, r, { dolgu: /daire/.test(String(o.tur_ham || '')) ? 'mavi' : null, saydam: .12 });
  S.nokta(cx, cy, { r: 3.5 }); S.yazi(cx - 14, cy + 16, o.merkez || 'O', { b: 22, renk: 'sari' });
  dizi(o.parcalar || o.ogeler || 'yaricap').map(s => String(s).toLowerCase()).forEach(p => {
    const [ad, ar] = p.split(':'); const aa = (ar || '').split('-').map(Number).filter(v => isFinite(v));
    if (/yaricap|yarıçap/.test(ad)) { const q = deg(25); S.cizgi(cx, cy, q[0], q[1], { renk: 'sari' }); S.yazi((cx + q[0]) / 2 + 2, (cy + q[1]) / 2 - 14, o.r !== undefined ? 'r = ' + o.r : 'r', { b: 22, renk: 'sari' }); }
    else if (/^cap|çap/.test(ad)) { const a1 = deg(160), a2 = deg(340); S.cizgi(a1[0], a1[1], a2[0], a2[1], { renk: 'mavi' }); S.yazi(cx + 10, cy + 30, 'çap', { b: 20, renk: 'mavi' }); }
    else if (/kiris|kiriş/.test(ad)) { const a1 = deg(aa[0] || 205), a2 = deg(aa[1] || 320); S.cizgi(a1[0], a1[1], a2[0], a2[1], { renk: 'yesil' }); S.nokta(a1[0], a1[1], { renk: 'yesil' }); S.nokta(a2[0], a2[1], { renk: 'yesil' }); S.yazi((a1[0] + a2[0]) / 2, (a1[1] + a2[1]) / 2 + 18, 'kiriş', { b: 20, renk: 'yesil' }); }
    else if (/teget|teğet/.test(ad)) { const a = aa[0] || 70, T = deg(a), d = [-Math.sin(-a * D2R), Math.cos(-a * D2R)]; S.cizgi(T[0] - d[0] * 110, T[1] - d[1] * 110, T[0] + d[0] * 110, T[1] + d[1] * 110, { renk: 'kirmizi' }); S.cizgi(cx, cy, T[0], T[1], { renk: 'gri', kesik: true }); S.nokta(T[0], T[1], { renk: 'kirmizi' }); S.yazi(T[0] + 10, T[1] - 16, 'T', { b: 20, renk: 'kirmizi' }); }
    else if (/dilim/.test(ad)) { const a1 = aa[0] ?? 20, a2 = aa[1] ?? 110, P1 = deg(a1), P2 = deg(a2); S.yol(`M${cx} ${cy}L${P1.join(' ')}A${r} ${r} 0 ${((a2 - a1 + 360) % 360) > 180 ? 1 : 0} 0 ${P2.join(' ')}Z`, { renk: 'turuncu', dolgu: 'turuncu', saydam: .3 }); S.yazi(cx + 40 * Math.cos(-(a1 + a2) / 2 * D2R), cy + 40 * Math.sin(-(a1 + a2) / 2 * D2R), ((a2 - a1 + 360) % 360) + '°', { b: 18, renk: 'turuncu' }); }
    else if (/yay/.test(ad)) { const a1 = aa[0] ?? 120, a2 = aa[1] ?? 200, P1 = deg(a1), P2 = deg(a2); S.yol(`M${P1.join(' ')}A${r} ${r} 0 ${((a2 - a1 + 360) % 360) > 180 ? 1 : 0} 0 ${P2.join(' ')}`, { renk: 'mor', k: 5 }); const q = disaIt(deg((a1 + a2) / 2), [cx, cy], 20); S.yazi(q[0], q[1], 'yay', { b: 20, renk: 'mor' }); }
    else if (/merkez/.test(ad)) { const a1 = aa[0] ?? 300, a2 = aa[1] ?? 20, P1 = deg(a1), P2 = deg(a2); S.cizgi(cx, cy, P1[0], P1[1], { renk: 'turuncu' }); S.cizgi(cx, cy, P2[0], P2[1], { renk: 'turuncu' }); S.yazi(cx + 42, cy + 6, ((a2 - a1 + 360) % 360) + '°', { b: 18, renk: 'turuncu' }); }
    else if (/cevre|çevre/.test(ad)) { const a1 = aa[0] ?? 300, a2 = aa[1] ?? 20, a3 = aa[2] ?? 160, P1 = deg(a1), P2 = deg(a2), V = deg(a3); S.cizgi(V[0], V[1], P1[0], P1[1], { renk: 'yesil' }); S.cizgi(V[0], V[1], P2[0], P2[1], { renk: 'yesil' }); S.nokta(V[0], V[1], { renk: 'yesil' }); S.yazi(V[0] - 16, V[1], 'C', { b: 20, renk: 'yesil' }); S.yazi(V[0] + 40, V[1] + 4, (((a2 - a1 + 360) % 360) / 2) + '°', { b: 18, renk: 'yesil' }); }
  });
  return S;
}

// ---------- Açı, paralel doğrular ----------
function aci(o) {
  const S = Sahne(400, 240), d = sinirla(sayi(o.derece || o.olcu, 50), 1, 359), O = [140, 190], L = 190;
  const A = [O[0] + L, O[1]], B = [O[0] + L * Math.cos(-d * D2R), O[1] + L * Math.sin(-d * D2R)];
  S.cizgi(O[0], O[1], A[0], A[1], { ok: 'beyaz' }); S.cizgi(O[0], O[1], B[0], B[1], { ok: 'beyaz' });
  const r = 40, p2 = [O[0] + r * Math.cos(-d * D2R), O[1] + r * Math.sin(-d * D2R)];
  if (Math.abs(d - 90) < .01) S.yol(`M${O[0] + 16} ${O[1]}l0 -16l-16 0`, { renk: 'kirmizi' }); else S.yol(`M${O[0] + r} ${O[1]}A${r} ${r} 0 ${d > 180 ? 1 : 0} 0 ${p2.join(' ')}`, { renk: 'kirmizi' });
  S.yazi(O[0] + 64 * Math.cos(-d / 2 * D2R), O[1] + 64 * Math.sin(-d / 2 * D2R), o.etiket || (d + '°'), { b: 22, renk: 'kirmizi' });
  S.yazi(O[0] - 14, O[1] + 4, o.kose || 'O', { b: 22, renk: 'sari' });
  const tur = d < 90 ? 'dar açı' : d === 90 ? 'dik açı' : d < 180 ? 'geniş açı' : d === 180 ? 'doğru açı' : 'tam açıdan küçük, 180°den büyük açı';
  if (o.tur_yaz !== false) S.yazi(395, 225, tur, { b: 18, renk: 'gri', h: 'end' });
  return S;
}
function paralelKesen(o) {
  const S = Sahne(400, 280), a = sinirla(sayi(o.aci, 60), 15, 165), t = Math.tan(a * D2R);
  S.cizgi(20, 90, 380, 90, { ok: 'beyaz' }); S.cizgi(20, 200, 380, 200, { ok: 'beyaz' });
  S.yazi(368, 72, o.d1 || 'd₁', { b: 20, renk: 'gri' }); S.yazi(368, 182, o.d2 || 'd₂', { b: 20, renk: 'gri' });
  const P = [200 + 55 / t, 90], Q = [200 - 55 / t, 200], dx = P[0] - Q[0], dy = P[1] - Q[1], dl = Math.hypot(dx, dy);
  S.cizgi(Q[0] - dx / dl * 70, Q[1] - dy / dl * 70, P[0] + dx / dl * 70, P[1] + dy / dl * 70, { renk: 'sari', ok: 'sari' });
  const isim = dizi(o.etiketler); const b = 180 - a;
  const yer = (K, ang, i) => { S.yazi(K[0] + 30 * Math.cos(-ang * D2R), K[1] + 30 * Math.sin(-ang * D2R), isim[i] || '', { b: 18, renk: i % 2 ? 'mavi' : 'kirmizi' }); };
  if (isim.length) [[P, 0], [Q, 4]].forEach(([K, s]) => { yer(K, a / 2, s); yer(K, a + b / 2, s + 1); yer(K, 180 + a / 2, s + 2); yer(K, 180 + a + b / 2, s + 3); });
  else { S.yazi(P[0] + 36, P[1] - 14, a + '°', { b: 18, renk: 'kirmizi' }); S.yazi(Q[0] + 36, Q[1] - 14, a + '°', { b: 18, renk: 'kirmizi' }); S.yazi(200, 262, 'd₁ ∥ d₂ ise yöndeş açılar eşittir', { b: 18, renk: 'gri' }); }
  return S;
}

// ---------- Fonksiyon grafiği ----------
function eksenler(S, V, xmin, xmax, ymin, ymax, o = {}) {
  const adim = (a, b) => { const r = (b - a) / 8, p = 10 ** Math.floor(Math.log10(r)); return [1, 2, 5, 10].map(k => k * p).find(k => k >= r) || r; };
  const ax = adim(xmin, xmax), ay = adim(ymin, ymax);
  if (o.izgara !== false) {
    for (let x = Math.ceil(xmin / ax) * ax; x <= xmax + 1e-9; x += ax) S.ekle(`<line x1="${V.X(x)}" y1="${V.Y(ymin)}" x2="${V.X(x)}" y2="${V.Y(ymax)}" stroke="${R.soluk}" stroke-width="1"/>`);
    for (let y = Math.ceil(ymin / ay) * ay; y <= ymax + 1e-9; y += ay) S.ekle(`<line x1="${V.X(xmin)}" y1="${V.Y(y)}" x2="${V.X(xmax)}" y2="${V.Y(y)}" stroke="${R.soluk}" stroke-width="1"/>`);
  }
  const y0 = sinirla(0, ymin, ymax), x0 = sinirla(0, xmin, xmax);
  S.ekle(`<line x1="${V.X(xmin)}" y1="${V.Y(y0)}" x2="${V.X(xmax) + 8}" y2="${V.Y(y0)}" stroke="${R.beyaz}" stroke-width="2" marker-end="url(#okbeyaz)"/>`);
  S.ekle(`<line x1="${V.X(x0)}" y1="${V.Y(ymin)}" x2="${V.X(x0)}" y2="${V.Y(ymax) - 8}" stroke="${R.beyaz}" stroke-width="2" marker-end="url(#okbeyaz)"/>`);
  S.ekle(`<text x="${V.X(xmax)}" y="${V.Y(y0) - 9}" font-size="15" text-anchor="end" class="ek" style="fill:${R.beyaz};paint-order:stroke;stroke:${R.tahta};stroke-width:4px">${esc(o.xad || 'x')}</text><text x="${V.X(x0) + 8}" y="${V.Y(ymax) - 2}" font-size="15" class="ek" style="fill:${R.beyaz}">${esc(o.yad || 'y')}</text>`);
  for (let x = Math.ceil(xmin / ax) * ax; x <= xmax + 1e-9; x += ax) if (Math.abs(x) > 1e-9) S.ekle(`<line x1="${V.X(x)}" y1="${V.Y(y0) - 4}" x2="${V.X(x)}" y2="${V.Y(y0) + 4}" stroke="${R.beyaz}" stroke-width="1.5"/><text x="${V.X(x)}" y="${V.Y(y0) + 16}" font-size="13" text-anchor="middle" class="ek" style="fill:${R.gri}">${yuv(x, 3)}</text>`);
  for (let y = Math.ceil(ymin / ay) * ay; y <= ymax + 1e-9; y += ay) if (Math.abs(y) > 1e-9) S.ekle(`<line x1="${V.X(x0) - 4}" y1="${V.Y(y)}" x2="${V.X(x0) + 4}" y2="${V.Y(y)}" stroke="${R.beyaz}" stroke-width="1.5"/><text x="${V.X(x0) - 7}" y="${V.Y(y) + 4}" font-size="13" text-anchor="end" class="ek" style="fill:${R.gri}">${yuv(y, 3)}</text>`);
}
function fonkAyikla(f) {
  let s = String(f).trim(), alan = null, esit = '=', tur = 'y';
  const m = s.match(/\[\s*([^,;\]]+)\s*[,;]\s*([^\]]+)\]\s*$/); if (m) { alan = [sayi(m[1].trim(), -Infinity), sayi(m[2].trim(), Infinity)]; s = s.slice(0, m.index).trim(); }
  const m2 = s.match(/^\s*([a-z]\s*\(\s*x\s*\)|y)\s*(<=|>=|≤|≥|<|>|=)\s*(.+)$/i); if (m2) { esit = m2[2].replace('≤', '<=').replace('≥', '>='); s = m2[3]; }
  const m3 = s.match(/^\s*x\s*=\s*(.+)$/i); if (m3) { tur = 'dikey'; s = m3[1]; }
  return { ifade: s, alan, esit, tur };
}
function grafik(o) {
  const fl = (Array.isArray(o.fonksiyonlar) ? o.fonksiyonlar : dizi(o.fonksiyonlar || o.fonksiyon || o.ifade || '')).filter(Boolean);
  const F = fl.map((f, i) => { const k = fonkAyikla(f); try { return Object.assign(k, { f: ayristir(k.ifade, 'x', !!o.derece), i, ad: String(f) }); } catch (e) { throw new Error('"' + f + '" okunamadı (' + e.message + ')'); } });
  let xmin = sayi(o.xmin, NaN), xmax = sayi(o.xmax, NaN), ymin = sayi(o.ymin, NaN), ymax = sayi(o.ymax, NaN);
  const N = (Array.isArray(o.noktalar) ? o.noktalar : dizi(o.noktalar)).map(n => { if (Array.isArray(n)) return { x: sayi(n[0], 0), y: sayi(n[1], 0), ad: n[2] || '' }; if (n && typeof n === 'object') return { x: sayi(n.x, 0), y: sayi(n.y, 0), ad: n.ad || '' }; const m = String(n).match(/([^\s(]*)\s*\(\s*([-\d.]+)\s*[,;]\s*([-\d.]+)\s*\)/); return m ? { ad: m[1], x: sayi(m[2], 0), y: sayi(m[3], 0) } : null; }).filter(Boolean);
  if (!(xmax > xmin)) { xmin = -6; xmax = 6; const xs = N.map(n => n.x); if (xs.length) { xmin = Math.min(xmin, ...xs.map(x => x - 1)); xmax = Math.max(xmax, ...xs.map(x => x + 1)); } }
  if (!(ymax > ymin)) {
    const ys = []; F.filter(k => k.tur === 'y').forEach(k => { for (let j = 0; j <= 200; j++) { const x = xmin + (xmax - xmin) * j / 200; if (k.alan && (x < k.alan[0] || x > k.alan[1])) continue; const y = k.f(x); if (isFinite(y)) ys.push(y); } });
    N.forEach(n => ys.push(n.y)); ys.sort((a, b) => a - b);
    let lo = ys.length ? ys[Math.floor(ys.length * .03)] : -6, hi = ys.length ? ys[Math.max(0, Math.ceil(ys.length * .97) - 1)] : 6;
    lo = Math.min(lo, 0); hi = Math.max(hi, 0); if (hi - lo < 2) { hi += 1; lo -= 1; } const pd = (hi - lo) * .12; ymin = Math.max(lo - pd, -1e6); ymax = Math.min(hi + pd, 1e6);
  }
  const W = 400, H = sinirla(Math.round(W * (ymax - ymin) / (xmax - xmin)), 230, 360), pad = 30;
  const V = { X: x => +(pad + (x - xmin) / (xmax - xmin) * (W - 2 * pad)).toFixed(2), Y: y => +(H - pad - (y - ymin) / (ymax - ymin) * (H - 2 * pad)).toFixed(2) };
  const S = Sahne(W, H); eksenler(S, V, xmin, xmax, ymin, ymax, o); S.V = V; S.alan = { xmin, xmax, ymin, ymax };
  const cid = 'kirp' + (++kirpNo); S.ekle(`<clipPath id="${cid}"><rect x="${pad - 2}" y="${pad - 2}" width="${W - 2 * pad + 4}" height="${H - 2 * pad + 4}"/></clipPath>`);
  const kirp = `clip-path="url(#${cid})"`, cl = y => sinirla(y, ymin - (ymax - ymin), ymax + (ymax - ymin));
  F.forEach((k, i) => {
    const c = renk(o.renkler && dizi(o.renkler)[i], i);
    if (k.tur === 'dikey') { const xv = k.f(0); S.ekle(`<line x1="${V.X(xv)}" y1="${V.Y(ymin)}" x2="${V.X(xv)}" y2="${V.Y(ymax)}" stroke="${c}" stroke-width="3"${k.esit === '=' ? '' : ' stroke-dasharray="7 6"'} class="f"/>`); return; }
    const a = Math.max(xmin, k.alan ? k.alan[0] : -Infinity), b = Math.min(xmax, k.alan ? k.alan[1] : Infinity); if (!(b > a)) return;
    let d = '', onceki = null; const n = 600;
    for (let j = 0; j <= n; j++) { const x = a + (b - a) * j / n, y = k.f(x);
      if (!isFinite(y)) { onceki = null; continue; }
      const kop = onceki !== null && Math.abs(y - onceki) > (ymax - ymin) * 1.5;
      d += (onceki === null || kop ? 'M' : 'L') + V.X(x) + ' ' + V.Y(cl(y)); onceki = y; }
    if (k.esit !== '=') { const ust = k.esit.startsWith('>'); let alanD = ''; for (let j = 0; j <= 200; j++) { const x = a + (b - a) * j / 200, y = sinirla(k.f(x), ymin, ymax); alanD += (j ? 'L' : 'M') + V.X(x) + ' ' + V.Y(isFinite(y) ? y : ust ? ymax : ymin); } alanD += `L${V.X(b)} ${V.Y(ust ? ymax : ymin)}L${V.X(a)} ${V.Y(ust ? ymax : ymin)}Z`; S.ekle(`<path d="${alanD}" fill="${c}" fill-opacity=".18" ${kirp} class="f"/>`); }
    const kesikli = k.esit === '<' || k.esit === '>';
    if (d) S.ekle(`<path d="${d}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round" ${kesikli ? 'stroke-dasharray="7 6" class="f"' : 'pathLength="1" class="c"'} style="animation-delay:${.25 + i * .35}s" ${kirp}/>`);
    if (k.alan) [k.alan[0], k.alan[1]].forEach(x => { if (x >= xmin && x <= xmax) { const y = k.f(x); if (isFinite(y)) S.ekle(`<circle cx="${V.X(x)}" cy="${V.Y(y)}" r="4" fill="${c}" class="f"/>`); } });
    const lx = a + (b - a) * (0.85 - i * .13), ly = k.f(lx);
    if (o.etiket !== false && isFinite(ly) && ly > ymin && ly < ymax) S.ekle(`<text x="${V.X(lx) + 6}" y="${V.Y(ly) - 12}" font-size="16" class="ek f" style="fill:${c};font-weight:700">${esc(k.ad.length > 24 ? 'f' + (i + 1) : k.ad)}</text>`);
    if (o.kokler !== false && k.esit === '=') { const kok = []; for (let j = 0; j < 400; j++) { const x1 = a + (b - a) * j / 400, x2 = a + (b - a) * (j + 1) / 400, y1 = k.f(x1), y2 = k.f(x2); if (isFinite(y1) && isFinite(y2) && y1 * y2 <= 0 && Math.abs(y1 - y2) < (ymax - ymin)) { let l = x1, r = x2; for (let tt = 0; tt < 40; tt++) { const m = (l + r) / 2; if (k.f(l) * k.f(m) <= 0) r = m; else l = m; } const x = (l + r) / 2; if (!kok.some(z => Math.abs(z - x) < (b - a) / 200)) kok.push(x); } }
      if (kok.length <= (F.length > 1 ? 2 : 5)) kok.forEach(x => S.ekle(`<circle cx="${V.X(x)}" cy="${V.Y(0)}" r="4.5" fill="${R.tahta}" stroke="${c}" stroke-width="2.5" class="f" style="animation-delay:1.1s"/><text x="${V.X(x)}" y="${V.Y(0) - 11}" font-size="13" text-anchor="middle" class="ek f" style="fill:${c};animation-delay:1.1s">(${yuv(x)}, 0)</text>`)); }
    if (o.tepe || o.tepe_noktasi) { for (let j = 1; j < 400; j++) { const x0 = a + (b - a) * (j - 1) / 400, x1 = a + (b - a) * j / 400, x2 = a + (b - a) * (j + 1) / 400, y0 = k.f(x0), y1 = k.f(x1), y2 = k.f(x2); if ((y1 > y0 && y1 >= y2) || (y1 < y0 && y1 <= y2)) { const enb = y1 > y0; let l = x0, r = x2; for (let tt = 0; tt < 60; tt++) { const m1 = l + (r - l) / 3, m2 = r - (r - l) / 3; if ((k.f(m1) < k.f(m2)) === enb) l = m1; else r = m2; } const tx = (l + r) / 2, ty = k.f(tx); S.ekle(`<circle cx="${V.X(tx)}" cy="${V.Y(ty)}" r="5" fill="${c}" class="f" style="animation-delay:1.2s"/><text x="${V.X(tx)}" y="${V.Y(ty) + (enb ? -14 : 22)}" font-size="13" text-anchor="middle" class="ek f" style="fill:${c};animation-delay:1.2s">T(${yuv(tx)}, ${yuv(ty)})</text>`); } } }
  });
  if (o.kesisim !== false && F.length >= 2 && F[0].tur === 'y' && F[1].tur === 'y') { const g = x => F[0].f(x) - F[1].f(x), kx = []; for (let j = 0; j < 400; j++) { const x1 = xmin + (xmax - xmin) * j / 400, x2 = xmin + (xmax - xmin) * (j + 1) / 400; if (isFinite(g(x1)) && isFinite(g(x2)) && g(x1) * g(x2) <= 0 && Math.abs(g(x1) - g(x2)) < (ymax - ymin)) { let l = x1, r = x2; for (let tt = 0; tt < 40; tt++) { const m = (l + r) / 2; if (g(l) * g(m) <= 0) r = m; else l = m; } const x = (l + r) / 2; if (!kx.some(z => Math.abs(z - x) < 1e-3)) kx.push(x); } }
    if (kx.length <= 3) kx.forEach(x => { const y = F[0].f(x); S.ekle(`<circle cx="${V.X(x)}" cy="${V.Y(y)}" r="5.5" fill="${R.kirmizi}" class="f" style="animation-delay:1.3s"/><text x="${V.X(x) + 8}" y="${V.Y(y) + 20}" font-size="13" class="ek f" style="fill:${R.kirmizi};animation-delay:1.3s">(${yuv(x)}, ${yuv(y)})</text>`); }); }
  N.forEach(n => S.ekle(`<circle cx="${V.X(n.x)}" cy="${V.Y(n.y)}" r="5" fill="${R.sari}" class="f"/><text x="${V.X(n.x) + 8}" y="${V.Y(n.y) - 9}" font-size="14" class="ek f" style="fill:${R.sari}">${esc((n.ad || '') + '(' + yuv(n.x) + ', ' + yuv(n.y) + ')')}</text>`));
  return S;
}

// ---------- Koordinat sahnesi ----------
function donustur(p, d) {
  const [x, y] = p; const tip = String(d.islem || '').toLowerCase();
  if (/otele|öteleme/.test(tip)) return [x + sayi(d.dx, 0), y + sayi(d.dy, 0)];
  if (/dondur|döndür/.test(tip)) { const m = d.merkez || [0, 0], a = sayi(d.derece, 90) * D2R, X = x - m[0], Y = y - m[1]; return [m[0] + X * Math.cos(a) - Y * Math.sin(a), m[1] + X * Math.sin(a) + Y * Math.cos(a)]; }
  if (/yansi|yansı|simetri/.test(tip)) { const e = String(d.eksen || 'y').replace(/\s/g, '').toLowerCase();
    if (/^x(-ekseni)?$|^y=0$/.test(e)) return [x, -y]; if (/^y(-ekseni)?$|^x=0$/.test(e)) return [-x, y];
    if (e === 'y=x') return [y, x]; if (e === 'y=-x') return [-y, -x]; if (/orijin|^o$/.test(e)) return [-x, -y];
    let m = e.match(/^x=(.+)$/); if (m) return [2 * sayi(m[1], 0) - x, y]; m = e.match(/^y=(.+)$/); if (m) return [x, 2 * sayi(m[1], 0) - y]; }
  if (/genis|geniş|olcek|ölçek|homoteti/.test(tip)) { const m = d.merkez || [0, 0], k = sayi(d.oran, 2); return [m[0] + (x - m[0]) * k, m[1] + (y - m[1]) * k]; }
  return [x, y];
}
function koordinat(o) {
  const og = Array.isArray(o.ogeler) ? o.ogeler : []; const tum = [[0, 0]];
  const nok = v => Array.isArray(v) ? [sayi(v[0], 0), sayi(v[1], 0)] : v && typeof v === 'object' ? [sayi(v.x, 0), sayi(v.y, 0)] : [0, 0];
  og.forEach((e, i) => {
    const t = String(e.tip || '').toLowerCase();
    if (/donus|dönüş/.test(t)) { const k = og[e.kaynak !== undefined ? e.kaynak : i - 1]; if (k && k.noktalar) { e._pts = k.noktalar.map(nok).map(p => donustur(p, e)); e._ad = dizi(k.etiketler).map(s => s + "'"); } }
    (e._pts || e.noktalar || []).forEach(p => tum.push(nok(p))); ['p', 'q', 'baslangic', 'bitis', 'merkez'].forEach(k => e[k] && tum.push(nok(e[k])));
    if (e.x !== undefined) tum.push([sayi(e.x, 0), sayi(e.y, 0)]); if (e.r && e.merkez) { const m = nok(e.merkez), r = sayi(e.r, 1); tum.push([m[0] - r, m[1] - r], [m[0] + r, m[1] + r]); }
    if (/vekt/.test(t) && !e.bitis && !e.q) { const P = nok(e.baslangic || [0, 0]); tum.push([P[0] + sayi(e.dx, 1), P[1] + sayi(e.dy, 1)]); }
  });
  let xmin = sayi(o.xmin, Math.floor(Math.min(...tum.map(p => p[0])) - 1)), xmax = sayi(o.xmax, Math.ceil(Math.max(...tum.map(p => p[0])) + 1));
  let ymin = sayi(o.ymin, Math.floor(Math.min(...tum.map(p => p[1])) - 1)), ymax = sayi(o.ymax, Math.ceil(Math.max(...tum.map(p => p[1])) + 1));
  const W = 400, H = sinirla(Math.round(W * (ymax - ymin) / (xmax - xmin)), 230, 380), pad = 28;
  const s = Math.min((W - 2 * pad) / (xmax - xmin), (H - 2 * pad) / (ymax - ymin)), ox = (W - (xmax - xmin) * s) / 2, oy = (H - (ymax - ymin) * s) / 2;
  const V = { X: x => +(ox + (x - xmin) * s).toFixed(2), Y: y => +(H - oy - (y - ymin) * s).toFixed(2) };
  const S = Sahne(W, H); eksenler(S, V, xmin, xmax, ymin, ymax, o);
  const cid = 'kirp' + (++kirpNo); S.ekle(`<clipPath id="${cid}"><rect x="${V.X(xmin)}" y="${V.Y(ymax)}" width="${V.X(xmax) - V.X(xmin)}" height="${V.Y(ymin) - V.Y(ymax)}"/></clipPath>`);
  og.forEach((e, i) => {
    const t = String(e.tip || '').toLowerCase(), c = e.renk || SIRA[i % SIRA.length];
    if (/^nokta/.test(t)) { const p = nok(e.noktalar ? e.noktalar[0] : [e.x, e.y]); S.nokta(V.X(p[0]), V.Y(p[1]), { renk: c, bos: e.bos }); S.yazi(V.X(p[0]) + 9, V.Y(p[1]) - 12, (e.ad || '') + (e.koordinat === false ? '' : `(${yuv(p[0])}, ${yuv(p[1])})`), { b: 15, renk: c, h: 'start', ek: true }); }
    else if (/dogru|doğru|isin|ışın/.test(t)) { const P = nok(e.p || (e.noktalar || [])[0]), Q = nok(e.q || (e.noktalar || [])[1]); let A = P, B = Q; const dx = Q[0] - P[0], dy = Q[1] - P[1], L = Math.hypot(dx, dy) || 1, big = (xmax - xmin + ymax - ymin) * 2;
      if (/isin|ışın/.test(t)) B = [P[0] + dx / L * big, P[1] + dy / L * big]; else if (!/parca|parça/.test(t)) { A = [P[0] - dx / L * big, P[1] - dy / L * big]; B = [P[0] + dx / L * big, P[1] + dy / L * big]; }
      S.ekle(`<line x1="${V.X(A[0])}" y1="${V.Y(A[1])}" x2="${V.X(B[0])}" y2="${V.Y(B[1])}" stroke="${renk(c)}" stroke-width="2.8" clip-path="url(#${cid})"${e.kesik ? ' stroke-dasharray="7 6"' : ''} class="f"/>`);
      [P, Q].forEach(z => S.nokta(V.X(z[0]), V.Y(z[1]), { renk: c, r: 3.5 })); if (e.ad) S.yazi(V.X(Q[0]) + 12, V.Y(Q[1]) - 12, e.ad, { b: 18, renk: c, h: 'start' });
      if (e.egim) S.yazi(V.X((P[0] + Q[0]) / 2) + 10, V.Y((P[1] + Q[1]) / 2) + 18, 'eğim = ' + (dx ? yuv(dy / dx) : 'tanımsız'), { b: 14, renk: c, h: 'start', ek: true }); }
    else if (/vekt/.test(t)) { const P = nok(e.baslangic || e.p || [0, 0]), Q = e.bitis || e.q ? nok(e.bitis || e.q) : [P[0] + sayi(e.dx, 1), P[1] + sayi(e.dy, 1)];
      S.cizgi(V.X(P[0]), V.Y(P[1]), V.X(Q[0]), V.Y(Q[1]), { renk: c, ok: R[c] ? c : 'sari', k: 3 }); S.yazi(V.X((P[0] + Q[0]) / 2) - 12, V.Y((P[1] + Q[1]) / 2) - 12, e.ad || '', { b: 20, renk: c }); }
    else if (/cokgen|çokgen|ucgen|üçgen|dortgen|dörtgen|sekil|şekil|donus|dönüş/.test(t)) { const pts = (e._pts || e.noktalar || []).map(nok); if (pts.length < 2) return; const et = e._ad || dizi(e.etiketler);
      S.yol('M' + pts.map(p => V.X(p[0]) + ' ' + V.Y(p[1])).join('L') + 'Z', { renk: c, dolgu: c, saydam: .18, kesik: e.kesik });
      const M = merkez(pts.map(p => [V.X(p[0]), V.Y(p[1])])); pts.forEach((p, j) => { const q = disaIt([V.X(p[0]), V.Y(p[1])], M, 15); if (et[j]) S.yazi(q[0], q[1], et[j], { b: 20, renk: c }); }); }
    else if (/cember|çember|daire/.test(t)) { const m = nok(e.merkez || [0, 0]), r = sayi(e.r, 1); S.cember(V.X(m[0]), V.Y(m[1]), r * s, { renk: c, dolgu: /daire/.test(t) ? c : null }); S.nokta(V.X(m[0]), V.Y(m[1]), { renk: c, r: 3 }); }
    else if (/yazi|yazı|metin/.test(t)) S.yazi(V.X(sayi(e.x, 0)), V.Y(sayi(e.y, 0)), e.metin || '', { b: 18, renk: c });
    else if (/fonk/.test(t)) { try { const f = ayristir(e.ifade || e.fonksiyon, 'x', e.derece); let d = '', on = false; for (let j = 0; j <= 400; j++) { const x = xmin + (xmax - xmin) * j / 400, y = f(x); if (isFinite(y) && y > ymin - 50 && y < ymax + 50) { d += (on ? 'L' : 'M') + V.X(x) + ' ' + V.Y(y); on = true; } else on = false; } if (d) S.ekle(`<path d="${d}" fill="none" stroke="${renk(c)}" stroke-width="3" clip-path="url(#${cid})" class="f"/>`); } catch (er) { /* yoksay */ } }
  });
  return S;
}

// ---------- Sayı doğrusu, kesir, onluk taban, saat, para ----------
function sayiDogrusu(o) {
  const NN = (Array.isArray(o.noktalar) ? o.noktalar : dizi(o.noktalar)).map(n => n && typeof n === 'object' ? n : { deger: sayi(n, 0) });
  const AR = Array.isArray(o.araliklar) ? o.araliklar : [];
  const sonlu = v => v !== null && v !== undefined && isFinite(sayi(v, NaN));
  const vals = [...NN.map(n => sayi(n.deger, 0)), ...AR.flatMap(a => [a.bas, a.son].filter(sonlu).map(v => sayi(v, 0)))];
  const mn = sayi(o.min, Math.floor(Math.min(0, ...vals) - 2)), mx = sayi(o.max, Math.ceil(Math.max(0, ...vals) + 2));
  const S = Sahne(400, 130 + Math.max(0, AR.length - 1) * 12), X = v => 26 + (v - mn) / (mx - mn) * 348, y = 74 + Math.max(0, AR.length - 1) * 12;
  S.ekle(`<line x1="14" y1="${y}" x2="388" y2="${y}" stroke="${R.beyaz}" stroke-width="2.6" marker-end="url(#okbeyaz)" marker-start="url(#okbeyaz)"/>`);
  const adim = sayi(o.adim, Math.max(1, Math.ceil((mx - mn) / 16)));
  for (let v = Math.ceil(mn / adim) * adim; v <= mx + 1e-9; v += adim) S.ekle(`<line x1="${X(v)}" y1="${y - 7}" x2="${X(v)}" y2="${y + 7}" stroke="${R.beyaz}" stroke-width="2"/><text x="${X(v)}" y="${y + 26}" font-size="15" text-anchor="middle" class="ek" style="fill:${R.gri}">${yuv(v, 3)}</text>`);
  AR.forEach((a, i) => { const c = renk(a.renk, i), b = sonlu(a.bas) ? sayi(a.bas, mn) : mn - .5, e = sonlu(a.son) ? sayi(a.son, mx) : mx + .5, yy = y - 18 - i * 14;
    S.ekle(`<line x1="${X(Math.max(b, mn - .4))}" y1="${yy}" x2="${X(Math.min(e, mx + .4))}" y2="${yy}" stroke="${c}" stroke-width="5" stroke-linecap="round" pathLength="1" class="c"/>`);
    if (b >= mn) S.ekle(`<circle cx="${X(b)}" cy="${yy}" r="6" fill="${a.bas_dahil ? c : R.tahta}" stroke="${c}" stroke-width="3" class="f"/>`); if (e <= mx) S.ekle(`<circle cx="${X(e)}" cy="${yy}" r="6" fill="${a.son_dahil ? c : R.tahta}" stroke="${c}" stroke-width="3" class="f"/>`);
    if (a.ad) S.yazi((X(Math.max(b, mn)) + X(Math.min(e, mx))) / 2, yy - 14, a.ad, { b: 18, renk: c }); });
  NN.forEach((n, i) => { const v = sayi(n.deger, 0), c = renk(n.renk, i); S.ekle(`<circle cx="${X(v)}" cy="${y}" r="6" fill="${n.bos ? R.tahta : c}" stroke="${c}" stroke-width="3" class="f"/>`); S.yazi(X(v), y - 22, n.ad || yuv(v), { b: 19, renk: c }); });
  if (Array.isArray(o.atlamalar)) o.atlamalar.slice(0, 12).forEach((a, i) => { const b = sayi(a[0], 0), e = sayi(a[1], 1), m = (X(b) + X(e)) / 2; S.yol(`M${X(b)} ${y - 4}Q${m} ${y - 50} ${X(e)} ${y - 4}`, { renk: 'turuncu', k: 2.2, ok: 'turuncu' }); if (a[2]) S.yazi(m, y - 40, a[2], { b: 17, renk: 'turuncu' }); });
  return S;
}
function kesir(o) {
  const L = Array.isArray(o.kesirler) ? o.kesirler : [{ pay: o.pay, payda: o.payda }];
  const serit = /serit|şerit/.test(String(o.model || '')); const n = Math.min(L.length, 4);
  const S = Sahne(400, serit ? 40 + n * 60 : 200);
  L.slice(0, 4).forEach((k, i) => {
    const q = sinirla(Math.round(sayi(k.payda, 4)), 1, 24), p = sinirla(Math.round(sayi(k.pay, 1)), 0, q), c = renk(k.renk, i);
    if (serit) { const y = 24 + i * 60, w = 300, x = 20; for (let j = 0; j < q; j++) S.ekle(`<rect x="${x + j * w / q}" y="${y}" width="${w / q}" height="36" fill="${j < p ? c : 'none'}" fill-opacity=".55" stroke="${R.beyaz}" stroke-width="2" class="f" style="animation-delay:${.05 * j}s"/>`); S.yazi(358, y + 18, p + '/' + q, { b: 26, renk: c }); }
    else { const cx = (400 / n) * (i + .5), cy = 90, r = Math.min(70, 400 / n / 2 - 14);
      if (q === 1) S.ekle(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${p ? c : 'none'}" fill-opacity=".55" stroke="${R.beyaz}" stroke-width="2"/>`);
      else for (let j = 0; j < q; j++) { const a1 = -90 + j * 360 / q, a2 = a1 + 360 / q, P1 = [cx + r * Math.cos(a1 * D2R), cy + r * Math.sin(a1 * D2R)], P2 = [cx + r * Math.cos(a2 * D2R), cy + r * Math.sin(a2 * D2R)];
        S.ekle(`<path d="M${cx} ${cy}L${P1.join(' ')}A${r} ${r} 0 0 1 ${P2.join(' ')}Z" fill="${j < p ? c : 'none'}" fill-opacity=".55" stroke="${R.beyaz}" stroke-width="2" class="f" style="animation-delay:${.05 * j}s"/>`); }
      S.yazi(cx, cy + r + 24, p + '/' + q, { b: 26, renk: c }); }
  });
  return S;
}
function onlukTaban(o) { // basamak blokları: yüzlük kare, onluk çubuk, birlik küp
  const n = sinirla(Math.round(sayi(o.sayi, 234)), 0, 999), y = Math.floor(n / 100), on = Math.floor(n / 10) % 10, b = n % 10;
  const S = Sahne(400, 230); let x = 14;
  for (let i = 0; i < y; i++) { S.ekle(`<g class="f" style="animation-delay:${i * .1}s">${Array.from({ length: 10 }, (_, r) => Array.from({ length: 10 }, (_, c) => `<rect x="${x + c * 7}" y="${40 + r * 7}" width="7" height="7" fill="${R.mavi}" fill-opacity=".45" stroke="${R.tahta}" stroke-width=".8"/>`).join('')).join('')}</g>`); x += 76; if (x > 160) break; }
  x = Math.max(x, 14) + 6; for (let i = 0; i < on; i++) { S.ekle(`<g class="f" style="animation-delay:${.3 + i * .08}s">${Array.from({ length: 10 }, (_, r) => `<rect x="${x + i * 11}" y="${40 + r * 7}" width="8" height="7" fill="${R.sari}" fill-opacity=".6" stroke="${R.tahta}" stroke-width=".8"/>`).join('')}</g>`); }
  x += on * 11 + 10; for (let i = 0; i < b; i++) S.ekle(`<rect x="${x + (i % 3) * 11}" y="${40 + Math.floor(i / 3) * 11}" width="8" height="8" fill="${R.yesil}" fill-opacity=".8" class="f" style="animation-delay:${.6 + i * .05}s"/>`);
  S.yazi(200, 150, `${y} yüzlük + ${on} onluk + ${b} birlik`, { b: 22 }); S.yazi(200, 185, `${y * 100} + ${on * 10} + ${b} = ${n}`, { b: 24, renk: 'sari' });
  if (y > 2) S.yazi(200, 214, '(yüzlüklerin hepsi sığmadığı için ilk ikisi çizildi)', { b: 13, ek: true, renk: 'gri' });
  return S;
}
function saat(o) {
  const sa = sayi(o.saat, 3) % 12, dk = sinirla(sayi(o.dakika, 0), 0, 59); const S = Sahne(400, 260), cx = 200, cy = 130, r = 110;
  S.cember(cx, cy, r, { dolgu: 'beyaz', saydam: .06, k: 4 });
  for (let i = 1; i <= 12; i++) { const a = (i * 30 - 90) * D2R; S.yazi(cx + (r - 22) * Math.cos(a), cy + (r - 22) * Math.sin(a) + 2, String(i), { b: 22 }); }
  for (let i = 0; i < 60; i++) { const a = (i * 6 - 90) * D2R, r1 = i % 5 ? r - 6 : r - 11; S.ekle(`<line x1="${cx + r1 * Math.cos(a)}" y1="${cy + r1 * Math.sin(a)}" x2="${cx + r * Math.cos(a)}" y2="${cy + r * Math.sin(a)}" stroke="${R.gri}" stroke-width="${i % 5 ? 1 : 2}"/>`); }
  const ak = ((sa + dk / 60) * 30 - 90) * D2R, ad = (dk * 6 - 90) * D2R;
  S.cizgi(cx, cy, cx + 55 * Math.cos(ak), cy + 55 * Math.sin(ak), { renk: 'kirmizi', k: 6 }); S.cizgi(cx, cy, cx + 85 * Math.cos(ad), cy + 85 * Math.sin(ad), { renk: 'sari', k: 4 }); S.nokta(cx, cy, { r: 5 });
  S.yazi(340, 230, `${String(sayi(o.saat, 3)).padStart(2, '0')}:${String(dk).padStart(2, '0')}`, { b: 26, renk: 'sari' }); return S;
}
function nesneler(o) { // sayma: "🍎" gibi semboller yerine basit daireler/yıldızlar; gruplama
  const g = (Array.isArray(o.gruplar) ? o.gruplar : [sayi(o.sayi, 5)]).slice(0, 4).map(v => sinirla(Math.round(sayi(v, 0)), 0, 30));
  const sekil = String(o.sekil || 'elma'); const S = Sahne(400, 60 + Math.ceil(Math.max(...g, 1) / 10) * 34 * g.length);
  let y = 30; g.forEach((n, gi) => { for (let i = 0; i < n; i++) { const x = 30 + (i % 10) * 34, yy = y + Math.floor(i / 10) * 34, c = R[SIRA[gi % SIRA.length]];
    S.ekle(/yildiz|yıldız/.test(sekil) ? `<path d="M${x} ${yy - 12}l3.5 7.5 8 1-6 5.5 1.6 8-7.1-4-7.1 4 1.6-8-6-5.5 8-1z" fill="${c}" class="f" style="animation-delay:${(gi * 10 + i) * .06}s"/>` : `<circle cx="${x}" cy="${yy}" r="12" fill="${c}" fill-opacity=".75" class="f" style="animation-delay:${(gi * 10 + i) * .06}s"/><path d="M${x} ${yy - 12}q3 -6 7 -6" stroke="${R.yesil}" stroke-width="2.5" fill="none" class="f"/>`); }
    S.yazi(385, y + 2, String(n), { b: 24, renk: SIRA[gi % SIRA.length], h: 'end' }); y += Math.ceil(Math.max(n, 1) / 10) * 34 + 10; });
  if (o.islem) S.yazi(200, S.H - 16, o.islem, { b: 24, renk: 'sari' }); return S;
}

// ---------- Venn, ağaç, tablo, istatistik ----------
function venn(o) {
  const K = dizi(o.kumeler).length ? dizi(o.kumeler) : ['A', 'B']; const B = o.bolgeler || {};
  const S = Sahne(400, 270); S.dikdortgen(12, 12, 376, 246, { renk: 'gri', k: 2 }); S.yazi(30, 32, o.evrensel || 'E', { b: 22, renk: 'gri' });
  const uc = K.length >= 3, C = uc ? [[160, 118], [240, 118], [200, 182]] : [[155, 135], [245, 135]], r = uc ? 78 : 92;
  C.forEach((c, i) => { S.cember(c[0], c[1], r, { renk: SIRA[i], dolgu: SIRA[i], saydam: .14 }); const lp = uc ? [[96, 46], [304, 46], [200, 266]][i] : [[85, 48], [315, 48]][i]; S.yazi(lp[0], lp[1], K[i], { b: 24, renk: SIRA[i] }); });
  const yer = uc ? { [K[0]]: [128, 104], [K[1]]: [272, 104], [K[2]]: [200, 222], [K[0] + K[1]]: [200, 90], [K[0] + K[2]]: [160, 168], [K[1] + K[2]]: [240, 168], [K[0] + K[1] + K[2]]: [200, 140] } : { [K[0]]: [112, 135], [K[1]]: [288, 135], [K[0] + K[1]]: [200, 135] };
  yer.dis = [352, 238];
  Object.entries(B).forEach(([k, v]) => { const p = yer[k.replace(/[∩\s,]/g, '')] || yer[k]; if (p) S.yazi(p[0], p[1], v, { b: 19 }); });
  return S;
}
function agac(o) {
  const yap = []; let yaprak = 0;
  (function gez(d, der) { const k = { ad: d.ad || '', p: d.olasilik || '', der, cocuk: [] }; if (der < 4) (d.dallar || []).slice(0, 4).forEach(c => k.cocuk.push(gez(c, der + 1))); k.y = k.cocuk.length ? k.cocuk.reduce((s, c) => s + c.y, 0) / k.cocuk.length : yaprak++; yap.push(k); return k; })({ ad: o.ad || '', dallar: Array.isArray(o.dallar) ? o.dallar : [] }, 0);
  const derin = Math.max(1, ...yap.map(k => k.der)), H = Math.max(140, yaprak * 42 + 30), S = Sahne(400, H);
  const X = d => 30 + d * (330 / derin), Y = y => 24 + y * ((H - 48) / Math.max(1, yaprak - 1));
  yap.forEach(k => k.cocuk.forEach(c => { S.cizgi(X(k.der) + 12, Y(k.y), X(c.der) - 16, Y(c.y), { renk: 'gri', k: 2 }); if (c.p) S.yazi((X(k.der) + X(c.der)) / 2, (Y(k.y) + Y(c.y)) / 2 - 11, c.p, { b: 17, renk: 'mavi' }); }));
  yap.forEach(k => { if (k.der || k.ad) S.yazi(X(k.der), Y(k.y), k.ad || '•', { b: 20, renk: k.cocuk.length ? 'sari' : 'beyaz' }); });
  return S;
}
function istatistik(tur, o) {
  const et = dizi(o.etiketler), dg = dizi(o.degerler).map(v => sayi(v, 0)); if (!dg.length) throw new Error('değerler eksik');
  if (/pasta|daire/.test(tur)) { const S = Sahne(400, Math.max(240, 40 + dg.length * 28)), top = dg.reduce((a, b) => a + b, 0) || 1, cx = 125, cy = 120, r = 100; let a = -90;
    dg.forEach((v, i) => { const da = v / top * 360, a2 = a + da, P1 = [cx + r * Math.cos(a * D2R), cy + r * Math.sin(a * D2R)], P2 = [cx + r * Math.cos(a2 * D2R), cy + r * Math.sin(a2 * D2R)];
      S.ekle(dg.length === 1 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${renk(null, i)}" fill-opacity=".7"/>` : `<path d="M${cx} ${cy}L${P1.join(' ')}A${r} ${r} 0 ${da > 180 ? 1 : 0} 1 ${P2.join(' ')}Z" fill="${renk(null, i)}" fill-opacity=".72" stroke="${R.tahta}" stroke-width="2" class="f" style="animation-delay:${i * .15}s"/>`);
      const m = (a + a2) / 2; if (da > 14) S.ekle(`<text x="${cx + r * .62 * Math.cos(m * D2R)}" y="${cy + r * .62 * Math.sin(m * D2R)}" font-size="14" text-anchor="middle" dominant-baseline="middle" class="ek" style="fill:${R.tahta};font-weight:700">%${yuv(v / top * 100, 0)}</text>`); a = a2;
      S.ekle(`<rect x="250" y="${24 + i * 28}" width="16" height="16" fill="${renk(null, i)}"/>`); S.yazi(274, 32 + i * 28, (et[i] || ('dilim ' + (i + 1))) + ' (' + yuv(v) + ')', { b: 18, h: 'start' }); });
    return S; }
  const W = 400, H = 270, pl = 46, pb = 46, pt = 18, mx = Math.max(...dg, 0) * 1.12 || 1, n = dg.length, bw = (W - pl - 14) / n;
  const S = Sahne(W, H), Y = v => H - pb - v / mx * (H - pb - pt);
  S.ekle(`<line x1="${pl}" y1="${H - pb}" x2="${W - 8}" y2="${H - pb}" stroke="${R.beyaz}" stroke-width="2"/><line x1="${pl}" y1="${H - pb}" x2="${pl}" y2="${pt - 6}" stroke="${R.beyaz}" stroke-width="2"/>`);
  for (let k = 0; k <= 4; k++) { const v = mx / 1.12 * k / 4; S.ekle(`<line x1="${pl}" y1="${Y(v)}" x2="${W - 8}" y2="${Y(v)}" stroke="${R.soluk}"/><text x="${pl - 6}" y="${Y(v) + 4}" font-size="12" text-anchor="end" class="ek" style="fill:${R.gri}">${yuv(v, 1)}</text>`); }
  if (/cizgi|çizgi/.test(tur)) { const pts = dg.map((v, i) => [pl + bw * (i + .5), Y(v)]); S.yol('M' + pts.map(p => p.join(' ')).join('L'), { renk: 'sari', k: 3 }); pts.forEach((p, i) => { S.nokta(p[0], p[1]); S.yazi(p[0], p[1] - 14, yuv(dg[i]), { b: 14, ek: true, renk: 'sari' }); }); }
  else { const hist = /histog/.test(tur); dg.forEach((v, i) => { const x = pl + bw * i + (hist ? 0 : bw * .15), w = hist ? bw : bw * .7; S.ekle(`<rect x="${x}" y="${Y(v)}" width="${w}" height="${H - pb - Y(v)}" fill="${renk(hist ? 'mavi' : null, i)}" fill-opacity=".72" stroke="${hist ? R.tahta : 'none'}" stroke-width="1.5" class="f" style="animation-delay:${i * .1}s"/><text x="${x + w / 2}" y="${Y(v) - 6}" font-size="13" text-anchor="middle" class="ek f" style="fill:${R.beyaz};animation-delay:${i * .1}s">${yuv(v)}</text>`); }); }
  et.forEach((e, i) => S.ekle(`<text x="${pl + bw * (i + .5)}" y="${H - pb + 18}" font-size="${n > 8 ? 11 : 13}" text-anchor="middle" class="ek" style="fill:${R.beyaz}">${esc(e)}</text>`));
  if (o.eksen_x) S.yazi(W / 2, H - 10, o.eksen_x, { b: 14, ek: true, renk: 'gri' });
  if (o.eksen_y) S.ekle(`<text x="13" y="${H / 2}" font-size="14" class="ek" transform="rotate(-90 13 ${H / 2})" text-anchor="middle" style="fill:${R.gri}">${esc(o.eksen_y)}</text>`);
  return S;
}
function tablo(o) {
  const sat = Array.isArray(o.satirlar) ? o.satirlar : []; if (!sat.length) throw new Error('tablo satırları eksik');
  const kucuk = sat.some(r => Array.isArray(r) && r.length > 3); return { html: '<div style="overflow-x:auto"><table' + (kucuk ? ' style="font-size:19px"' : '') + '>' + sat.slice(0, 16).map((r, i) => '<tr>' + (Array.isArray(r) ? r : [r]).slice(0, 9).map(h => i === 0 && o.baslik_satiri !== false ? `<th>${esc(h)}</th>` : `<td>${esc(h)}</td>`).join('') + '</tr>').join('') + '</table></div>' };
}

// ---------- Katı cisimler ve açınımlar ----------
function kati(t, o) {
  const S = Sahne(400, 300), K = .45, A = 35 * D2R, pj = (x, y, z) => [x + z * K * Math.cos(A), y + z * K * Math.sin(A)];
  const ciz = (pts3, kenarlar, gizli, yaz) => { const P = pts3.map(p => pj(...p)), V = gorus(P, 400, 280, 44), Q = P.map(p => [V.X(p[0]), V.Y(p[1])]); S.H = V.H;
    kenarlar.forEach(([a, b]) => { const g = gizli.some(([c, d]) => (c === a && d === b) || (c === b && d === a)); S.cizgi(Q[a][0], Q[a][1], Q[b][0], Q[b][1], g ? { renk: 'gri', kesik: true, k: 2 } : {}); });
    (yaz || []).forEach(([a, b, metin, kay]) => { if (metin === '' || metin == null) return; const m = orta(Q[a], Q[b]); S.yazi(m[0] + (kay ? kay[0] : 0), m[1] + (kay ? kay[1] : 18), String(metin), { b: 19, renk: 'mavi' }); }); };
  if (/kup|prizma|kutu/.test(t)) { const kp = /kup/.test(t), a = sayi(o.en || o.a || o.kenar, kp ? 4 : 6), b = sayi(o.yukseklik || o.c, kp ? a : 3.5), c = sayi(o.derinlik || o.b, kp ? a : 3);
    ciz([[0, 0, 0], [a, 0, 0], [a, b, 0], [0, b, 0], [0, 0, c], [a, 0, c], [a, b, c], [0, b, c]], [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]], [[0, 4], [4, 5], [4, 7]],
      [[0, 1, o.en_yazi || o.en || o.a || o.kenar || ''], [1, 2, kp ? '' : (o.yukseklik_yazi || o.yukseklik || ''), [24, 0]], [1, 5, kp ? '' : (o.derinlik_yazi || o.derinlik || ''), [22, 8]]]); }
  else if (/silindir|koni/.test(t)) { const r = sayi(o.r || o.yaricap, 2), h = sayi(o.h || o.yukseklik, 4), V = gorus([[-r, 0], [r, h + r * .5], [r, -r * .4]], 400, 280, 44), s = V.s, ry = r * s * .32, cx = V.X(0), yb = V.Y(0), yt = V.Y(h); S.H = V.H;
    S.yol(`M${cx - r * s} ${yb}A${r * s} ${ry} 0 0 0 ${cx + r * s} ${yb}`); S.yol(`M${cx - r * s} ${yb}A${r * s} ${ry} 0 0 1 ${cx + r * s} ${yb}`, { renk: 'gri', kesik: true, k: 2 });
    if (/silindir/.test(t)) { S.elips(cx, yt, r * s, ry, { dolgu: 'mavi', saydam: .12 }); S.cizgi(cx - r * s, yb, cx - r * s, yt); S.cizgi(cx + r * s, yb, cx + r * s, yt); S.cizgi(cx, yt, cx + r * s, yt, { renk: 'sari', k: 2 }); S.yazi(cx + r * s / 2, yt - 14, 'r' + (o.r ? ' = ' + o.r : ''), { b: 18, renk: 'sari' }); }
    else { S.cizgi(cx - r * s, yb, cx, yt); S.cizgi(cx + r * s, yb, cx, yt); S.cizgi(cx, yt, cx, yb, { renk: 'gri', kesik: true, k: 2 }); S.cizgi(cx, yb, cx + r * s, yb, { renk: 'sari', k: 2 }); S.yazi(cx + r * s / 2, yb + 20, 'r' + (o.r ? ' = ' + o.r : ''), { b: 18, renk: 'sari' }); }
    S.yazi(cx + r * s + 26, (yb + yt) / 2, 'h' + (o.h || o.yukseklik ? ' = ' + (o.h || o.yukseklik) : ''), { b: 18, renk: 'mavi' }); }
  else if (/kure/.test(t)) { const cx = 200, cy = 130, r = 105; S.H = 260; S.cember(cx, cy, r, { dolgu: 'mavi', saydam: .1 }); S.yol(`M${cx - r} ${cy}A${r} ${r * .3} 0 0 0 ${cx + r} ${cy}`); S.yol(`M${cx - r} ${cy}A${r} ${r * .3} 0 0 1 ${cx + r} ${cy}`, { renk: 'gri', kesik: true, k: 2 }); S.nokta(cx, cy, { r: 3.5 }); S.cizgi(cx, cy, cx + r, cy, { renk: 'sari', k: 2 }); S.yazi(cx + r / 2, cy - 14, 'r' + (o.r ? ' = ' + o.r : ''), { b: 18, renk: 'sari' }); }
  else { const a = sayi(o.en || o.a, 4), h = sayi(o.h || o.yukseklik, 4); ciz([[0, 0, 0], [a, 0, 0], [a, 0, a], [0, 0, a], [a / 2, h, a / 2]], [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [1, 4], [2, 4], [3, 4]], [[2, 3], [3, 0], [3, 4]], [[0, 1, o.en || o.a || '']]); }
  return S;
}
function acinim(t, o) {
  if (/silindir/.test(t)) { const S = Sahne(400, 300); S.dikdortgen(90, 95, 220, 110, { dolgu: 'mavi', saydam: .12 }); S.cember(200, 52, 40, { dolgu: 'sari', saydam: .15 }); S.cember(200, 248, 40, { dolgu: 'sari', saydam: .15 }); S.yazi(200, 150, 'yanal yüz: 2πr × h', { b: 20, renk: 'mavi' }); S.yazi(330, 150, 'h', { b: 22, renk: 'mavi' }); S.yazi(200, 52, 'πr²', { b: 18 }); S.yazi(200, 248, 'πr²', { b: 18 }); return S; }
  if (/koni/.test(t)) { const S = Sahne(400, 300), cx = 200, cy = 30, R0 = 170, a1 = 55, a2 = 125, P1 = [cx + R0 * Math.cos(a1 * D2R), cy + R0 * Math.sin(a1 * D2R)], P2 = [cx + R0 * Math.cos(a2 * D2R), cy + R0 * Math.sin(a2 * D2R)]; S.yol(`M${cx} ${cy}L${P1.join(' ')}A${R0} ${R0} 0 0 1 ${P2.join(' ')}Z`, { dolgu: 'mavi', saydam: .12 }); S.cember(200, 252, 38, { dolgu: 'sari', saydam: .15 }); S.yazi(118, 110, 'ana doğru ℓ', { b: 18, renk: 'mavi' }); S.yazi(200, 252, 'taban', { b: 16 }); return S; }
  const kp = /kup/.test(t), a = sayi(o.en || o.a, kp ? 1 : 1.6), b = sayi(o.boy || o.b, 1), c = sayi(o.yukseklik || o.c, kp ? 1 : .8);
  const L = [[c, 0, a, c], [0, c, c, b], [c, c, a, b], [c + a, c, c, b], [c + a + c, c, a, b], [c, c + b, a, c]];
  const V = gorus(L.flatMap(([x, y, w, h]) => [[x, -y], [x + w, -(y + h)]]), 400, 300, 26), S = Sahne(400, V.H);
  L.forEach(([x, y, w, h], i) => S.ekle(`<rect x="${V.X(x)}" y="${V.Y(-y)}" width="${V.X(x + w) - V.X(x)}" height="${V.Y(-(y + h)) - V.Y(-y)}" fill="${i === 2 ? R.sari : R.mavi}" fill-opacity=".16" stroke="${R.beyaz}" stroke-width="2.4" class="f" style="animation-delay:${i * .15}s"/>`));
  S.yazi(200, V.H - 8, kp ? 'Küpün açınımı: 6 eş kare' : 'Dikdörtgenler prizmasının açınımı: 3 çift eş dikdörtgen', { b: 15, ek: true, renk: 'gri' });
  return S;
}

// ================= FEN BİLİMLERİ =================
function hareketGrafigi(o) {
  const tip = String(o.grafik || 'v-t').toLowerCase(); const ad = { 'x-t': ['t (s)', 'x (m)'], 'v-t': ['t (s)', 'v (m/s)'], 'a-t': ['t (s)', 'a (m/s²)'] }[tip] || ['t', 'y'];
  if (Array.isArray(o.noktalar) && Array.isArray(o.noktalar[0])) {
    const pts = o.noktalar.map(p => [sayi(p[0], 0), sayi(p[1], 0)]), fl = [];
    for (let i = 0; i < pts.length - 1; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], m = (y2 - y1) / ((x2 - x1) || 1); fl.push(`${y1}+(${m})*(x-${x1}) [${x1},${x2}]`); }
    const ys = pts.map(p => p[1]); const S = grafik({ fonksiyonlar: fl, xmin: 0, xmax: Math.max(...pts.map(p => p[0])) * 1.08, ymin: Math.min(0, ...ys) - 1, ymax: Math.max(...ys) * 1.2 + 1, xad: ad[0], yad: ad[1], kokler: false, kesisim: false, etiket: false, renkler: fl.map(() => 'sari') });
    if (tip === 'v-t' && o.alan !== false) { let d = `M${S.V.X(pts[0][0])} ${S.V.Y(0)}`; pts.forEach(p => d += `L${S.V.X(p[0])} ${S.V.Y(p[1])}`); d += `L${S.V.X(pts[pts.length - 1][0])} ${S.V.Y(0)}Z`; S.ekle(`<path d="${d}" fill="${R.sari}" fill-opacity=".14" class="f"/>`); let yol = 0; for (let i = 0; i < pts.length - 1; i++) yol += (pts[i][1] + pts[i + 1][1]) / 2 * (pts[i + 1][0] - pts[i][0]); S.yazi(200, 22, 'Alan = yer değiştirme = ' + yuv(yol) + ' m', { b: 16, ek: true, renk: 'sari' }); }
    return S;
  }
  return grafik({ fonksiyonlar: o.fonksiyonlar || o.ifade || 'x', xmin: 0, xmax: sayi(o.tmax, 10), xad: ad[0], yad: ad[1], kokler: false, kesisim: false });
}
function kuvvetDiyagrami(o) {
  const S = Sahne(400, 300), egim = sayi(o.egim || o.aci, 0), ag = egim * D2R;
  if (egim) { const L = 330, x0 = 35, y0 = 270; S.yol(`M${x0} ${y0}L${x0 + L} ${y0}L${x0 + L} ${y0 - L * Math.tan(ag)}Z`, { renk: 'gri', dolgu: 'gri', saydam: .1 }); S.yazi(x0 + 56, y0 - 12, egim + '°', { b: 18, renk: 'kirmizi' }); }
  const kx = egim ? 235 : 200, ky = egim ? 270 - 200 * Math.tan(ag) - 24 / Math.cos(ag) : 150;
  S.ekle(`<g transform="rotate(${-egim} ${kx} ${ky})"><rect x="${kx - 30}" y="${ky - 22}" width="60" height="44" rx="4" fill="${R.turuncu}" fill-opacity=".35" stroke="${R.turuncu}" stroke-width="2.5" class="f"/><text x="${kx}" y="${ky + 2}" font-size="20" text-anchor="middle" dominant-baseline="middle" class="f">${esc(o.cisim || 'm')}</text></g>`);
  const K = Array.isArray(o.kuvvetler) ? o.kuvvetler : (egim ? [{ ad: 'G', yon: 270, buyukluk: 3 }, { ad: 'N', yon: 90 + egim, buyukluk: 2.4 }, { ad: 'Fs', yon: 180 + egim, buyukluk: 1.3 }] : [{ ad: 'G', yon: 270, buyukluk: 3 }, { ad: 'N', yon: 90, buyukluk: 3 }, { ad: 'F', yon: 0, buyukluk: 2.5 }, { ad: 'Fs', yon: 180, buyukluk: 1.4 }]);
  K.forEach((k, i) => { const y = sayi(k.yon, 0) * D2R, L = 26 * sinirla(sayi(k.buyukluk, 2), .5, 4.6), c = R[k.renk] ? k.renk : SIRA[i % SIRA.length], x2 = kx + Math.cos(y) * L, y2 = ky - Math.sin(y) * L; S.cizgi(kx, ky, x2, y2, { renk: c, ok: c, k: 3.4 }); S.yazi(x2 + Math.cos(y) * 18, y2 - Math.sin(y) * 18, k.ad || '', { b: 22, renk: c }); });
  if (!egim) S.cizgi(110, 172, 290, 172, { renk: 'gri', k: 2 });
  if (o.bileske) S.yazi(200, 290, 'Bileşke kuvvet: ' + o.bileske, { b: 18, renk: 'yesil' });
  return S;
}
function devreSembol(tur, x, y, yatay, ad, o = {}) {
  const t = String(tur).toLowerCase(), g = yatay ? '' : ` transform="rotate(90 ${x} ${y})"`; let s = '';
  if (/pil|batarya|ureteç|üreteç|uretec/.test(t)) s = `<rect x="${x - 14}" y="${y - 20}" width="28" height="40" fill="${R.tahta}"/><line x1="${x - 6}" y1="${y - 18}" x2="${x - 6}" y2="${y + 18}" stroke="${R.beyaz}" stroke-width="3"/><line x1="${x + 6}" y1="${y - 10}" x2="${x + 6}" y2="${y + 10}" stroke="${R.beyaz}" stroke-width="6"/>`;
  else if (/diren|reosta/.test(t)) s = `<rect x="${x - 24}" y="${y - 10}" width="48" height="20" fill="${R.tahta}" stroke="${R.sari}" stroke-width="2.6"/>${/reosta/.test(t) ? `<line x1="${x - 26}" y1="${y + 16}" x2="${x + 26}" y2="${y - 16}" stroke="${R.sari}" stroke-width="2"/>` : ''}`;
  else if (/ampul|lamba/.test(t)) s = `<circle cx="${x}" cy="${y}" r="16" fill="${o.sonuk ? R.tahta : R.sari}" fill-opacity="${o.sonuk ? 1 : .35}" stroke="${R.sari}" stroke-width="2.6"/><path d="M${x - 11} ${y - 11}L${x + 11} ${y + 11}M${x + 11} ${y - 11}L${x - 11} ${y + 11}" stroke="${R.sari}" stroke-width="2"/>`;
  else if (/anahtar/.test(t)) s = `<rect x="${x - 22}" y="${y - 20}" width="44" height="24" fill="${R.tahta}"/><circle cx="${x - 18}" cy="${y}" r="3" fill="${R.beyaz}"/><circle cx="${x + 18}" cy="${y}" r="3" fill="${R.beyaz}"/><line x1="${x - 18}" y1="${y}" x2="${x + (o.acik ? 12 : 18)}" y2="${y - (o.acik ? 16 : 3)}" stroke="${R.beyaz}" stroke-width="3"/>`;
  else if (/amper|volt/.test(t)) s = `<circle cx="${x}" cy="${y}" r="16" fill="${R.tahta}" stroke="${R.mavi}" stroke-width="2.6"/><text x="${x}" y="${y + 1}" font-size="18" text-anchor="middle" dominant-baseline="middle" class="ek" style="fill:${R.mavi};font-weight:700">${/amper/.test(t) ? 'A' : 'V'}</text>`;
  else s = `<rect x="${x - 22}" y="${y - 12}" width="44" height="24" fill="${R.tahta}" stroke="${R.beyaz}" stroke-width="2"/>`;
  return `<g${g}>${s}</g>` + (ad ? `<text x="${yatay ? x : x + 26}" y="${yatay ? y - 26 : y}" font-size="16" text-anchor="${yatay ? 'middle' : 'start'}" dominant-baseline="middle" class="ek" style="fill:${R.mavi}">${esc(ad)}</text>` : '');
}
function devre(o) {
  const E = (Array.isArray(o.elemanlar) ? o.elemanlar : dizi(o.elemanlar || 'pil;anahtar;direnc;ampul')).map(e => typeof e === 'string' ? { tur: e } : e);
  const paralel = /paralel/.test(String(o.baglanti || '')); const S = Sahne(400, paralel ? 290 : 230), x0 = 40, x1 = 360, yu = 50, ya = paralel ? 255 : 195, ym = (yu + ya) / 2;
  S.ekle(`<path d="M${x0} ${ym - 18}V${yu}H${x1}V${ya}H${x0}V${ym + 18}" fill="none" stroke="${R.beyaz}" stroke-width="2.4" pathLength="1" class="c"/>`);
  const pil = E.find(e => /pil|batarya|ureteç|üreteç|uretec/.test(e.tur)) || { tur: 'pil' }, diger = E.filter(e => e !== pil);
  S.ekle(devreSembol('pil', x0, ym, false, pil.ad || 'ε'));
  const ust = paralel ? diger.filter(e => !/diren|ampul|lamba/.test(e.tur)) : diger, kol = paralel ? diger.filter(e => /diren|ampul|lamba/.test(e.tur)) : [];
  ust.forEach((e, i) => S.ekle(devreSembol(e.tur, x0 + (x1 - x0) * (i + 1) / (ust.length + 1), yu, true, e.ad, o)));
  kol.forEach((e, i) => { const x = kol.length === 1 ? 200 : 140 + i * 160 / (kol.length - 1); S.ekle(`<path d="M${x} ${yu}V${ya}" stroke="${R.beyaz}" stroke-width="2.4"/>`); S.ekle(devreSembol(e.tur, x, ym, false, e.ad, o)); });
  S.yazi(200, S.H - 8, paralel ? 'Paralel bağlı devre' : 'Seri bağlı devre', { b: 15, ek: true, renk: 'gri' });
  return S;
}
function isinDiyagrami(o) {
  const tur = NORM(o.alet || o.tur_ham || 'ince kenarli mercek'), S = Sahne(400, 250), cy = 125, cx = 215;
  const ayna = /ayna/.test(tur), yakinsak = ayna ? !/tumsek/.test(tur) : !/kalin|iraksak/.test(tur);
  const f0 = sinirla(sayi(o.f, 2), .5, 4) * 28, d = sinirla(sayi(o.cisim_uzakligi || o.d, 3), .3, 6.5) * 28, h = 38, xo = cx - d, yt = cy - h;
  const f = yakinsak ? f0 : -f0, di = 1 / (1 / f - 1 / d), hi = -h * di / d; // di > 0 gerçek görüntü
  const yon = ayna ? -1 : 1, xi = cx + yon * di, yi = cy - hi;
  S.cizgi(8, cy, 392, cy, { renk: 'gri', k: 1.4 });
  if (ayna) S.yol(`M${cx} ${cy - 95}Q${cx + (yakinsak ? 26 : -26)} ${cy} ${cx} ${cy + 95}`, { renk: 'mavi', k: 4 });
  else S.ekle(`<line x1="${cx}" y1="${cy - 95}" x2="${cx}" y2="${cy + 95}" stroke="${R.mavi}" stroke-width="3" marker-end="url(#ok${yakinsak ? 'mavi' : 'kirmizi'})" marker-start="url(#ok${yakinsak ? 'mavi' : 'kirmizi'})"/>`);
  const odak = ayna ? [yakinsak ? -1 : 1] : [-1, 1]; odak.forEach(s => { S.nokta(cx + s * f0, cy, { r: 3.5 }); S.yazi(cx + s * f0, cy + 18, 'F', { b: 18, renk: 'sari' }); S.nokta(cx + s * 2 * f0, cy, { r: 3, renk: 'gri' }); S.yazi(cx + s * 2 * f0, cy + 18, ayna ? 'M' : '2F', { b: 16, renk: 'gri' }); });
  S.cizgi(xo, cy, xo, yt, { renk: 'yesil', ok: 'yesil', k: 3 }); S.yazi(xo, yt - 13, 'cisim', { b: 15, renk: 'yesil' });
  const uzat = (x1, y1, x2, y2, k, o2) => { const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1; S.cizgi(x1, y1, x1 + dx / L * k, y1 + dy / L * k, o2); };
  const sinir = Math.abs(di) < 260 && isFinite(di);
  // 1. ışın: eksene paralel gelir; 2. ışın: tepe/merkezden geçer
  S.cizgi(xo, yt, cx, yt, { renk: 'kirmizi', k: 2 }); S.cizgi(xo, yt, cx, cy, { renk: 'turuncu', k: 2 });
  if (sinir && di > 0) {
    uzat(cx, yt, xi, yi, Math.max(mesafe([cx, yt], [xi, yi]) + 30, 160), { renk: 'kirmizi', k: 2 });
    uzat(cx, cy, xi, yi, Math.max(mesafe([cx, cy], [xi, yi]) + 30, 160), { renk: 'turuncu', k: 2 });
    S.cizgi(xi, cy, xi, yi, { renk: 'yesil', ok: 'yesil', k: 3 }); S.yazi(sinirla(xi, 90, 310), yi + 16, 'görüntü: gerçek, ters', { b: 14, renk: 'yesil', ek: true });
  } else if (sinir) {
    // sanal görüntü: ışınlar dağılır, uzantıları kesikli çizgiyle görüntüde birleşir
    const out = ayna ? -1 : 1;
    [[cx, yt, 'kirmizi'], [cx, cy, 'turuncu']].forEach(([x, y, r]) => { const dx = x - xi, dy = y - yi, L = Math.hypot(dx, dy) || 1; const ux = Math.sign(dx) === out ? dx / L : -dx / L, uy = Math.sign(dx) === out ? dy / L : -dy / L; S.cizgi(x, y, x + ux * 150, y + uy * 150, { renk: r, k: 2 }); S.cizgi(x, y, xi, yi, { renk: r, kesik: true, k: 1.5 }); });
    S.cizgi(xi, cy, xi, yi, { renk: 'yesil', kesik: true, k: 3 }); S.yazi(sinirla(xi, 90, 310), yi - 14, 'görüntü: sanal, düz', { b: 14, renk: 'yesil', ek: true });
  } else S.yazi(200, 238, 'Cisim odakta: görüntü oluşmaz (ışınlar paralel gider)', { b: 14, renk: 'gri', ek: true });
  return S;
}
function dalga(o) { const A = sinirla(sayi(o.genlik, 1), .2, 3), L = sinirla(sayi(o.dalga_boyu, 4), 1, 12); const S = grafik({ fonksiyonlar: `${A}*sin(2*pi*x/${L})`, xmin: 0, xmax: L * 2.5, ymin: -A * 1.7, ymax: A * 1.7, xad: 'x', yad: 'y', kokler: false, etiket: false });
  S.ekle(`<line x1="${S.V.X(L / 4)}" y1="${S.V.Y(A * 1.35)}" x2="${S.V.X(L * 1.25)}" y2="${S.V.Y(A * 1.35)}" stroke="${R.mavi}" stroke-width="2" marker-end="url(#okmavi)" marker-start="url(#okmavi)"/>`); S.yazi(S.V.X(L * .75), S.V.Y(A * 1.55), 'λ = ' + yuv(L), { b: 18, renk: 'mavi' });
  S.ekle(`<line x1="${S.V.X(L * 1.25) + 12}" y1="${S.V.Y(0)}" x2="${S.V.X(L * 1.25) + 12}" y2="${S.V.Y(A)}" stroke="${R.kirmizi}" stroke-width="2" marker-end="url(#okkirmizi)"/>`); S.yazi(S.V.X(L * 1.25) + 34, S.V.Y(A / 2), 'A', { b: 18, renk: 'kirmizi' }); return S; }

// ---- Deneyler ----
const DENEYLER = {
  serbest_dusme: [['yukseklik', 'Yükseklik (m)', 5, 100, 45, 5]], atis: [['hiz', 'İlk hız (m/s)', 5, 40, 20, 1], ['aci', 'Atış açısı (°)', 10, 80, 45, 5]],
  sarkac: [['uzunluk', 'İp boyu (m)', .2, 3, 1, .1], ['aci', 'Genlik (°)', 5, 40, 20, 1]], yay: [['k', 'Yay sabiti k (N/m)', 5, 100, 20, 5], ['m', 'Kütle m (kg)', .1, 5, 1, .1]],
  ohm: [['V', 'Gerilim V (volt)', 0, 24, 12, 1], ['R', 'Direnç R (ohm)', 1, 100, 6, 1]], gaz: [['T', 'Sıcaklık T (K)', 100, 600, 300, 10], ['V', 'Hacim V (L)', 1, 20, 10, 1]],
  titrasyon: [['hacim', 'Eklenen NaOH (mL)', 0, 50, 0, 1]], tepkime_hizi: [['T', 'Sıcaklık (°C)', 0, 80, 25, 5]],
  durumlar: [['T', 'Sıcaklık (°C)', -40, 140, 20, 5]], enzim: [['T', 'Sıcaklık (°C)', 0, 80, 37, 1], ['pH', 'pH', 1, 13, 7, .5]],
  populasyon: [['r', 'Büyüme hızı r', .1, 1.5, .5, .1], ['K', 'Taşıma kapasitesi K', 100, 1000, 500, 50]],
  cozunurluk: [['T', 'Sıcaklık (°C)', 0, 100, 20, 5]],
  yolculuk: [['mesafe', 'İki şehir arası (km)', 60, 600, 300, 10], ['v1', '1. araç hızı (km/sa)', 20, 140, 80, 5], ['v2', '2. araç hızı (km/sa)', 0, 140, 70, 5], ['yon', 'Yön: 1 karşılıklı, 2 aynı yön', 1, 2, 1, 1]],
  yansima: [['aci', 'Gelme açısı (°)', 0, 85, 40, 1]],
  kirilma: [['aci', 'Gelme açısı (°)', 0, 85, 40, 1], ['n1', '1. ortam kırıcılık n₁', 1, 2.4, 1, .05], ['n2', '2. ortam kırıcılık n₂', 1, 2.4, 1.33, .01]],
  kaldirma: [['dc', 'Cismin yoğunluğu (g/cm³)', .1, 8, .6, .1], ['ds', 'Sıvının yoğunluğu (g/cm³)', .7, 13.6, 1, .1], ['V', 'Cismin hacmi (cm³)', 50, 1000, 300, 50]],
  kaldirac: [['yuk', 'Yük (N)', 10, 200, 100, 5], ['dy', 'Yükün desteğe uzaklığı (m)', .2, 3, 1, .1], ['dk', 'Kuvvetin desteğe uzaklığı (m)', .2, 3, 2, .1]],
  isinma: [['Q', 'Verilen ısı (kJ)', 0, 3200, 0, 20]],
  basinc: [['h', 'Derinlik h (m)', 0, 50, 10, 1], ['d', 'Sıvı yoğunluğu (g/cm³)', .7, 13.6, 1, .1]],
  miknatis: [['g', 'Mıknatıs gücü', 1, 5, 3, 1]], fotosentez: [['isik', 'Işık şiddeti (%)', 0, 100, 50, 5], ['co2', 'CO₂ miktarı (%)', 0, 100, 50, 5]]
};
function deneyAnahtar(t) {
  t = NORM(t); if (DENEYLER[t]) return t; if (/miknatis|manyetik/.test(t)) return 'miknatis'; const k = Object.keys(DENEYLER).find(k => t.includes(k)); if (k) return k;
  if (/yolculuk|sehir|karsilas|arac|otomobil|araba|tren/.test(t)) return 'yolculuk'; if (/yansima/.test(t)) return 'yansima'; if (/kirilma|snell/.test(t)) return 'kirilma';
  if (/kaldirma|yuzme|batma|arsimet|yogunluk/.test(t)) return 'kaldirma'; if (/kaldirac|basit_makine|tork|moment/.test(t)) return 'kaldirac'; if (/isinma|hal_degisim|erime|kaynama/.test(t)) return 'isinma';
  if (/sivi_basinc|derinlik/.test(t)) return 'basinc'; if (/miknatis|manyetik/.test(t)) return 'miknatis';
  if (/dus/.test(t)) return 'serbest_dusme'; if (/atis|egik_at/.test(t)) return 'atis'; if (/sark/.test(t)) return 'sarkac'; if (/yay/.test(t)) return 'yay'; if (/ohm|akim/.test(t)) return 'ohm';
  if (/gaz|basinc|boyle|charles/.test(t)) return 'gaz'; if (/titra|notrles/.test(t)) return 'titrasyon'; if (/hiz|tepkime/.test(t)) return 'tepkime_hizi'; if (/enzim/.test(t)) return 'enzim';
  if (/hal|madde|tanecik|parcacik/.test(t)) return 'durumlar'; if (/populasyon|nufus/.test(t)) return 'populasyon'; if (/cozun/.test(t)) return 'cozunurluk'; if (/fotosentez/.test(t)) return 'fotosentez';
  return null;
}
function deney(tur, o) {
  const anahtar = deneyAnahtar(tur); if (!anahtar) throw new Error('bilinmeyen deney: ' + tur + '. Seçenekler: ' + Object.keys(DENEYLER).join(', '));
  const KAY = DENEYLER[anahtar], W = 400; let H = 260;
  const kok = document.createElement('div'); kok.className = 'cizim';
  const dongulu = /serbest|atis|sarkac|yay|durumlar|gaz|yolculuk|kaldirma|miknatis/.test(anahtar);
  kok.innerHTML = `<svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" role="img" aria-label="Deney: ${esc(anahtar.replace(/_/g, ' '))}"></svg><div class="kontrol">${KAY.map(([k, ad, mn, mx, v, st]) => { const d = sinirla(sayi(o[k], v), mn, mx); return `<label>${esc(ad)} <input type="range" min="${mn}" max="${mx}" step="${st}" value="${d}" data-k="${k}" aria-label="${esc(ad)}"><output>${String(d).replace('.', ',')}</output></label>`; }).join('')}${dongulu ? '<button type="button" data-oynat>▶ Başlat</button>' : ''}</div><div class="sonuc" aria-live="polite"></div>`;
  const svg = kok.querySelector('svg'), sonuc = kok.querySelector('.sonuc'), deg = {}; kok.querySelectorAll('input').forEach(i => { deg[i.dataset.k] = +i.value; });
  let anim = null, t0 = 0, calisiyor = false; const gA = 9.8, btn = kok.querySelector('[data-oynat]');
  const yer = `<line x1="10" y1="${H - 20}" x2="${W - 10}" y2="${H - 20}" stroke="${R.gri}" stroke-width="2"/>`;
  const grafikIc = S2 => { H = S2.H; svg.setAttribute('viewBox', `0 0 400 ${S2.H}`); return S2.ic.join('').replace(/ class="c"/g, '').replace(/ class="f"/g, '').replace(/class="ek f"/g, 'class="ek"'); };
  const ciz = z => { let s = '';
    if (anahtar === 'serbest_dusme') { const h = deg.yukseklik, T = Math.sqrt(2 * h / gA), tt = Math.min(z, T), y = h - .5 * gA * tt * tt, sc = (H - 50) / h, py = H - 20 - y * sc - 12;
      s = yer + `<line x1="80" y1="${H - 20}" x2="80" y2="${H - 20 - h * sc}" stroke="${R.gri}" stroke-dasharray="5 5"/><text x="72" y="${H - 20 - h * sc / 2}" font-size="15" text-anchor="end" class="ek" style="fill:${R.gri}">${h} m</text>`;
      for (let k = 0; k <= Math.floor(tt * 4); k++) { const tk = k / 4, yk = h - .5 * gA * tk * tk; s += `<circle cx="200" cy="${H - 20 - yk * sc - 12}" r="10" fill="${R.sari}" opacity=".18"/>`; }
      s += `<circle cx="200" cy="${py}" r="12" fill="${R.turuncu}"/><text x="228" y="${py}" font-size="15" class="ek" style="fill:${R.beyaz}">v = ${yuv(gA * tt, 1)} m/s</text>`;
      sonuc.textContent = `t = ${yuv(tt, 2)} s · Düşme süresi ${yuv(T, 2)} s · Yere çarpma hızı ${yuv(gA * T, 1)} m/s (g = 9,8 m/s², hava direnci yok)`; if (z >= T && calisiyor) dur(); }
    else if (anahtar === 'atis') { const v = deg.hiz, a = deg.aci * D2R, T = 2 * v * Math.sin(a) / gA, Rr = v * v * Math.sin(2 * a) / gA, Hm = (v * Math.sin(a)) ** 2 / (2 * gA), sc = Math.min((W - 60) / Math.max(Rr, 1), (H - 60) / Math.max(Hm, 1)) * .95, tt = Math.min(z, T); let d = '';
      for (let k = 0; k <= 60; k++) { const tk = T * k / 60; d += (k ? 'L' : 'M') + (30 + v * Math.cos(a) * tk * sc) + ' ' + (H - 20 - (v * Math.sin(a) * tk - .5 * gA * tk * tk) * sc); }
      s = yer + `<path d="${d}" fill="none" stroke="${R.gri}" stroke-dasharray="5 6" stroke-width="2"/><circle cx="${30 + v * Math.cos(a) * tt * sc}" cy="${H - 20 - (v * Math.sin(a) * tt - .5 * gA * tt * tt) * sc}" r="9" fill="${R.turuncu}"/>`;
      sonuc.textContent = `Menzil ${yuv(Rr, 1)} m · En yüksek nokta ${yuv(Hm, 1)} m · Uçuş süresi ${yuv(T, 2)} s (en uzak menzil 45°'de)`; if (z >= T && calisiyor) dur(); }
    else if (anahtar === 'sarkac') { const L = deg.uzunluk, a0 = deg.aci * D2R, P = 2 * Math.PI * Math.sqrt(L / gA), th = a0 * Math.cos(2 * Math.PI * z / P), px = 200, py = 30, Lp = 60 + L * 55, bx = px + Lp * Math.sin(th), by = py + Lp * Math.cos(th);
      s = `<line x1="140" y1="${py}" x2="260" y2="${py}" stroke="${R.gri}" stroke-width="4"/><line x1="${px}" y1="${py}" x2="${px}" y2="${py + Lp + 20}" stroke="${R.soluk}" stroke-dasharray="4 6"/><line x1="${px}" y1="${py}" x2="${bx}" y2="${by}" stroke="${R.beyaz}" stroke-width="2.4"/><circle cx="${bx}" cy="${by}" r="13" fill="${R.turuncu}"/>`;
      sonuc.textContent = `Periyot T = 2π√(L/g) = ${yuv(P, 2)} s (küçük açılarda kütleye ve genliğe bağlı değildir)`; }
    else if (anahtar === 'yay') { const k = deg.k, m = deg.m, w = Math.sqrt(k / m), P = 2 * Math.PI / w, y = 140 + 40 * Math.cos(w * z); let d = 'M200 20'; for (let j = 1; j <= 14; j++) d += `L${200 + (j % 2 ? 14 : -14)} ${20 + (y - 40) * j / 14}`; d += `L200 ${y - 20}`;
      s = `<line x1="150" y1="20" x2="250" y2="20" stroke="${R.gri}" stroke-width="4"/><path d="${d}" fill="none" stroke="${R.beyaz}" stroke-width="2.4"/><rect x="178" y="${y - 20}" width="44" height="40" fill="${R.turuncu}" fill-opacity=".75"/><text x="200" y="${y + 1}" font-size="14" text-anchor="middle" dominant-baseline="middle" class="ek" style="fill:${R.tahta}">${yuv(m, 1)} kg</text>`;
      sonuc.textContent = `Periyot T = 2π√(m/k) = ${yuv(P, 2)} s`; }
    else if (anahtar === 'ohm') { const V = deg.V, Rr = deg.R, I = V / Rr; const S2 = devre({ elemanlar: [{ tur: 'pil', ad: V + ' V' }, { tur: 'anahtar' }, { tur: 'ampermetre', ad: yuv(I, 2) + ' A' }, { tur: 'direnc', ad: Rr + ' Ω' }] }); s = grafikIc(S2); sonuc.textContent = `Ohm yasası: I = V / R = ${V} / ${Rr} = ${yuv(I, 2)} A`; }
    else if (anahtar === 'gaz') { const T = deg.T, V = deg.V, P = 0.0821 * T / V, w = 40 + V * 14, hiz = Math.sqrt(T / 300); s = `<rect x="30" y="40" width="${w}" height="160" fill="none" stroke="${R.beyaz}" stroke-width="3"/><rect x="${30 + w - 6}" y="36" width="12" height="168" fill="${R.gri}"/>`;
      for (let j = 0; j < 26; j++) { const x = 38 + ((j * 37 + z * 60 * hiz * (1 + j % 3)) % Math.max(10, w - 20)), y = 50 + ((j * 53 + z * 45 * hiz * (1 + j % 2)) % 140); s += `<circle cx="${x}" cy="${y}" r="4" fill="${T > 400 ? R.kirmizi : R.mavi}"/>`; }
      s += `<text x="${Math.min(w + 50, 300)}" y="90" font-size="17" class="ek" style="fill:${R.beyaz}">P ≈ ${yuv(P, 2)} atm</text><text x="${Math.min(w + 50, 300)}" y="118" font-size="13" class="ek" style="fill:${R.gri}">PV = nRT, n = 1 mol</text>`;
      sonuc.textContent = 'Sıcaklık artınca tanecikler hızlanır; hacim küçülünce çarpışma artar, basınç yükselir.'; }
    else if (anahtar === 'titrasyon') { const ph = v => { const na = .1 * 25, nb = .1 * v, Vt = (25 + v) / 1000; if (nb < na - 1e-9) return -Math.log10((na - nb) / 1000 / Vt); if (Math.abs(nb - na) < 1e-9) return 7; return 14 + Math.log10((nb - na) / 1000 / Vt); };
      const S2 = grafik({ fonksiyonlar: [], xmin: 0, xmax: 50, ymin: 0, ymax: 14, xad: 'NaOH (mL)', yad: 'pH', kokler: false }); let d = ''; for (let v = 0; v <= 50; v += .25) d += (v ? 'L' : 'M') + S2.V.X(v) + ' ' + S2.V.Y(ph(v));
      s = grafikIc(S2) + `<path d="${d}" fill="none" stroke="${R.sari}" stroke-width="3"/><circle cx="${S2.V.X(deg.hacim)}" cy="${S2.V.Y(ph(deg.hacim))}" r="7" fill="${R.kirmizi}"/>`;
      sonuc.textContent = `25 mL 0,1 M HCl + ${deg.hacim} mL 0,1 M NaOH → pH ≈ ${yuv(ph(deg.hacim), 2)}${Math.abs(deg.hacim - 25) < .6 ? ' (eşdeğerlik noktası, nötr)' : ''}`; }
    else if (anahtar === 'tepkime_hizi') { const k = Math.pow(2, (deg.T - 25) / 10); const S2 = grafik({ fonksiyonlar: [`1-exp(-${(k * .25).toFixed(4)}*x)`, '1-exp(-0.25*x)'], xmin: 0, xmax: 20, ymin: 0, ymax: 1.1, xad: 'zaman', yad: 'ürün miktarı', kokler: false, kesisim: false, etiket: false, renkler: ['kirmizi', 'gri'] }); s = grafikIc(S2);
      sonuc.textContent = `Yaklaşık kural: sıcaklık 10 °C artınca hız ~2 katına çıkar. ${deg.T} °C'de hız 25 °C'ye göre ~${yuv(k, 1)} kat (gri çizgi: 25 °C).`; }
    else if (anahtar === 'enzim') { const f = x => Math.exp(-((x - 37) ** 2) / 120) * (x > 45 ? Math.exp(-(x - 45) / 4) : 1), ak = f(deg.T) * Math.exp(-((deg.pH - 7) ** 2) / 4);
      const S2 = grafik({ fonksiyonlar: ['exp(-((x-37)^2)/120)'], xmin: 0, xmax: 80, ymin: 0, ymax: 1.15, xad: 'Sıcaklık (°C)', yad: 'enzim aktivitesi', kokler: false, etiket: false }); s = grafikIc(S2) + `<circle cx="${S2.V.X(deg.T)}" cy="${S2.V.Y(ak)}" r="7" fill="${R.kirmizi}"/>`;
      sonuc.textContent = `Aktivite ≈ %${yuv(ak * 100, 0)} · İnsan enzimleri ~37 °C ve uygun pH'ta en iyi çalışır; yüksek sıcaklıkta yapı bozulur (denatürasyon).`; }
    else if (anahtar === 'durumlar') { const T = deg.T, hal = T < 0 ? 'katı (buz)' : T < 100 ? 'sıvı (su)' : 'gaz (su buharı)'; s = `<rect x="110" y="20" width="180" height="200" fill="none" stroke="${R.beyaz}" stroke-width="3"/>`;
      for (let j = 0; j < 36; j++) { const gx = j % 6, gy = Math.floor(j / 6); let x, y; if (T < 0) { x = 140 + gx * 24 + Math.sin(z * 12 + j) * 1.5; y = 70 + gy * 24 + Math.cos(z * 12 + j) * 1.5; } else if (T < 100) { x = 122 + ((gx * 28 + z * 30 * (1 + j % 3)) % 156); y = 138 + gy * 14 + Math.sin(z * 4 + j) * 4; } else { x = 122 + ((gx * 31 + j * 7 + z * 120 * (1 + j % 3)) % 156); y = 32 + ((gy * 33 + j * 11 + z * 90 * (1 + j % 2)) % 176); } s += `<circle cx="${x}" cy="${y}" r="8" fill="${R.mavi}" fill-opacity=".8"/>`; }
      s += `<text x="200" y="244" font-size="20" text-anchor="middle" style="fill:${R.sari}">${T} °C → ${hal}</text>`; sonuc.textContent = 'Isı aldıkça taneciklerin hareketi ve aralarındaki uzaklık artar.'; }
    else if (anahtar === 'populasyon') { const r = deg.r, K = deg.K, N0 = 10; const S2 = grafik({ fonksiyonlar: [`${K}/(1+${(K - N0) / N0}*exp(-${r}*x))`, `${N0}*exp(${r}*x)`], xmin: 0, xmax: 25, ymin: 0, ymax: K * 1.3, xad: 'zaman', yad: 'birey sayısı', kokler: false, kesisim: false, etiket: false, renkler: ['yesil', 'gri'] });
      s = grafikIc(S2) + `<line x1="30" y1="${S2.V.Y(K)}" x2="370" y2="${S2.V.Y(K)}" stroke="${R.kirmizi}" stroke-dasharray="6 6"/><text x="368" y="${S2.V.Y(K) - 8}" font-size="14" text-anchor="end" class="ek" style="fill:${R.kirmizi}">K</text>`;
      sonuc.textContent = `Yeşil: sınırlı kaynakta S biçimli büyüme, K = ${K} sınırına yaklaşır. Gri: sınırsız kaynakta J biçimli (üstel) büyüme.`; }
    else if (anahtar === 'cozunurluk') { const KNO3 = x => 13 + .6 * x + .02 * x * x, NaCl = x => 35.7 + .04 * x; const S2 = grafik({ fonksiyonlar: ['13+0.6x+0.02x^2', '35.7+0.04x'], xmin: 0, xmax: 100, ymin: 0, ymax: 280, xad: 'Sıcaklık (°C)', yad: 'g / 100 g su', kokler: false, kesisim: false, etiket: false, renkler: ['turuncu', 'mavi'] });
      s = grafikIc(S2) + `<line x1="${S2.V.X(deg.T)}" y1="${S2.V.Y(0)}" x2="${S2.V.X(deg.T)}" y2="${S2.V.Y(280)}" stroke="${R.kirmizi}" stroke-dasharray="5 5"/><text x="60" y="40" font-size="14" class="ek" style="fill:${R.turuncu}">KNO₃ (yaklaşık)</text><text x="60" y="58" font-size="14" class="ek" style="fill:${R.mavi}">NaCl (yaklaşık)</text>`;
      sonuc.textContent = `${deg.T} °C'de 100 g suda yaklaşık KNO₃ ${yuv(KNO3(deg.T), 0)} g, NaCl ${yuv(NaCl(deg.T), 1)} g çözünür (eğriler öğretim amaçlı yaklaşık değerlerdir).`; }
    else if (anahtar === 'fotosentez') { const hz = (1 - Math.exp(-deg.isik / 30)) * (1 - Math.exp(-deg.co2 / 30)); const S2 = grafik({ fonksiyonlar: [`(1-exp(-x/30))*${(1 - Math.exp(-deg.co2 / 30)).toFixed(4)}`], xmin: 0, xmax: 100, ymin: 0, ymax: 1.1, xad: 'Işık şiddeti (%)', yad: 'fotosentez hızı', kokler: false, etiket: false, renkler: ['yesil'] });
      s = grafikIc(S2) + `<circle cx="${S2.V.X(deg.isik)}" cy="${S2.V.Y(hz)}" r="7" fill="${R.kirmizi}"/>`; sonuc.textContent = `Fotosentez hızı ≈ %${yuv(hz * 100, 0)}. Işık artınca hız artar, bir noktadan sonra CO₂ gibi başka bir etken sınırlar.`; }
    else if (anahtar === 'yolculuk') { const L = deg.mesafe, v1 = deg.v1, v2 = deg.v2, kars = deg.yon < 1.5, x0 = 40, x1 = 360, sc = (x1 - x0) / L;
      const tBul = kars ? L / Math.max(v1 + v2, 1e-9) : (v1 > v2 ? L / (v1 - v2) : Infinity); const hz = 0.6; let tt = z * hz; if (isFinite(tBul) && tt >= tBul) tt = tBul;
      const p1 = Math.min(v1 * tt, kars ? L : 1e9), p2 = kars ? L - v2 * tt : L + v2 * tt;
      const araba = (x, y, r, sag) => `<g transform="translate(${x} ${y})${sag ? '' : ' scale(-1 1)'}"><rect x="-22" y="-14" width="44" height="14" rx="4" fill="${r}"/><path d="M-12 -14 L-6 -24 L10 -24 L16 -14z" fill="${r}"/><circle cx="-12" cy="2" r="5" fill="${R.beyaz}"/><circle cx="12" cy="2" r="5" fill="${R.beyaz}"/></g>`;
      s = `<rect x="${x0}" y="150" width="${x1 - x0}" height="26" fill="${R.soluk}"/><line x1="${x0}" y1="163" x2="${x1}" y2="163" stroke="${R.gri}" stroke-dasharray="10 8"/>`;
      s += `<rect x="${x0 - 30}" y="96" width="34" height="54" fill="${R.mavi}" fill-opacity=".35"/><text x="${x0 - 13}" y="88" font-size="15" text-anchor="middle" style="fill:${R.mavi}">A</text>`;
      s += `<rect x="${x1 - 4}" y="96" width="34" height="54" fill="${R.mor}" fill-opacity=".35"/><text x="${x1 + 13}" y="88" font-size="15" text-anchor="middle" style="fill:${R.mor}">B</text>`;
      s += `<text x="200" y="210" font-size="15" text-anchor="middle" class="ek" style="fill:${R.gri}">A — ${L} km — B</text>`;
      s += araba(x0 + p1 * sc, 146, R.turuncu, true); if (v2 > 0 || kars) s += araba(Math.min(x1 + 20, x0 + p2 * sc), 146, R.yesil, !kars);
      s += `<text x="20" y="34" font-size="15" class="ek" style="fill:${R.turuncu}">1. araç: ${v1} km/sa · yol ${yuv(p1, 0)} km</text><text x="20" y="56" font-size="15" class="ek" style="fill:${R.yesil}">2. araç: ${v2} km/sa ${kars ? '(B’den A’ya)' : '(B’den aynı yöne)'}</text><text x="20" y="246" font-size="15" class="ek" style="fill:${R.beyaz}">t = ${yuv(tt, 2)} saat</text>`;
      sonuc.textContent = kars ? `Karşılıklı: karşılaşma süresi t = mesafe ÷ (v₁ + v₂) = ${L} ÷ ${v1 + v2} = ${yuv(tBul, 2)} saat.` : (isFinite(tBul) ? `Aynı yön: yetişme süresi t = aradaki mesafe ÷ (v₁ − v₂) = ${L} ÷ ${v1 - v2} = ${yuv(tBul, 2)} saat.` : 'Aynı yön: 1. araç daha hızlı olmadıkça 2. araca yetişemez.');
      if (isFinite(tBul) && z * hz >= tBul && calisiyor) dur(); if (!isFinite(tBul) && z * hz > 6 && calisiyor) dur(); }
    else if (anahtar === 'yansima' || anahtar === 'kirilma') { const a = deg.aci * D2R, cx = 200, cy = 130, Lr = 120, kir = anahtar === 'kirilma';
      s = kir ? `<rect x="10" y="${cy}" width="380" height="120" fill="${R.mavi}" fill-opacity=".16"/><text x="20" y="${cy - 10}" font-size="14" class="ek" style="fill:${R.gri}">n₁ = ${yuv(deg.n1, 2)}</text><text x="20" y="${cy + 24}" font-size="14" class="ek" style="fill:${R.mavi}">n₂ = ${yuv(deg.n2, 2)}</text>` : `<rect x="40" y="${cy}" width="320" height="10" fill="${R.gri}"/><text x="200" y="${cy + 30}" font-size="14" text-anchor="middle" class="ek" style="fill:${R.gri}">düz ayna</text>`;
      s += `<line x1="${cx}" y1="${cy - 125}" x2="${cx}" y2="${cy + (kir ? 120 : 0)}" stroke="${R.beyaz}" stroke-dasharray="5 6"/><text x="${cx + 6}" y="${cy - 110}" font-size="13" class="ek" style="fill:${R.gri}">normal</text>`;
      const gx = cx - Lr * Math.sin(a), gy = cy - Lr * Math.cos(a); s += `<line x1="${gx}" y1="${gy}" x2="${cx}" y2="${cy}" stroke="${R.sari}" stroke-width="3" marker-end="url(#oksari)"/>`;
      const yay = (r, b1, b2, renk, et) => { const p = (t) => [cx + r * Math.sin(t), cy + r * Math.cos(t)], A = p(b1), B = p(b2); return `<path d="M${A[0]} ${A[1]} A${r} ${r} 0 0 ${b2 > b1 ? 0 : 1} ${B[0]} ${B[1]}" fill="none" stroke="${R[renk]}" stroke-width="2"/><text x="${p((b1 + b2) / 2)[0]}" y="${p((b1 + b2) / 2)[1]}" font-size="14" text-anchor="middle" style="fill:${R[renk]}">${et}</text>`; };
      s += yay(42, Math.PI, Math.PI + a, 'sari', '');
      s += `<text x="${cx - 60 * Math.sin(a / 2) - 4}" y="${cy - 60 * Math.cos(a / 2)}" font-size="15" text-anchor="middle" style="fill:${R.sari}">${deg.aci}°</text>`;
      const yans = (alfa) => `<line x1="${cx}" y1="${cy}" x2="${cx + Lr * Math.sin(a)}" y2="${cy - Lr * Math.cos(a)}" stroke="${R.turuncu}" stroke-width="3" stroke-opacity="${alfa}" marker-end="url(#okturuncu)"/>`;
      if (!kir) { s += yans(1) + `<text x="${cx + 60 * Math.sin(a / 2) + 4}" y="${cy - 60 * Math.cos(a / 2)}" font-size="15" text-anchor="middle" style="fill:${R.turuncu}">${deg.aci}°</text>`; sonuc.textContent = `Yansıma kanunu: gelme açısı = yansıma açısı = ${deg.aci}°. Açılar normalden (kesikli çizgi) ölçülür.`; }
      else { const sn = deg.n1 * Math.sin(a) / deg.n2; if (sn > 1) { s += yans(1); const kr = Math.asin(deg.n2 / deg.n1) / D2R; sonuc.textContent = `Tam yansıma! Gelme açısı sınır açıyı (${yuv(kr, 1)}°) geçti; ışık ikinci ortama geçemez.`; }
        else { const b = Math.asin(sn); s += yans(.28) + `<line x1="${cx}" y1="${cy}" x2="${cx + Lr * Math.sin(b)}" y2="${cy + Lr * Math.cos(b)}" stroke="${R.kirmizi}" stroke-width="3" marker-end="url(#okkirmizi)"/><text x="${cx + 62 * Math.sin(b / 2) + 6}" y="${cy + 62 * Math.cos(b / 2) + 5}" font-size="15" text-anchor="middle" style="fill:${R.kirmizi}">${yuv(b / D2R, 1)}°</text>`;
          sonuc.textContent = `Snell: n₁·sin(gelme) = n₂·sin(kırılma) → kırılma açısı ${yuv(b / D2R, 1)}°. ${deg.n2 > deg.n1 ? 'Çok yoğun ortama geçerken ışık normale yaklaşır.' : deg.n2 < deg.n1 ? 'Az yoğun ortama geçerken ışık normalden uzaklaşır.' : 'Kırıcılıklar eşit: ışık kırılmaz.'}`; } } }
    else if (anahtar === 'kaldirma') { const dc = deg.dc, ds = deg.ds, V = deg.V, k = Math.min(1, dc / ds), su = 120, kenar = 30 + Math.cbrt(V) * 4.5;
      const hedef = dc < ds ? su - kenar * (1 - k) : (dc === ds ? su + (230 - su - kenar) / 2 : 230 - kenar), y0 = 30, yy = y0 + (hedef - y0) * (1 - Math.exp(-z * 2.2));
      s = `<rect x="90" y="40" width="220" height="190" fill="none" stroke="${R.beyaz}" stroke-width="3"/><rect x="92" y="${su}" width="216" height="108" fill="${R.mavi}" fill-opacity=".28"/>`;
      s += `<rect x="${200 - kenar / 2}" y="${yy}" width="${kenar}" height="${kenar}" fill="${R.turuncu}" fill-opacity=".85"/>`;
      const Fk = ds * Math.min(V, V * Math.max(0, Math.min(1, (yy + kenar - su) / kenar))) * 9.8 / 1000, G = dc * V * 9.8 / 1000;
      s += `<line x1="${200}" y1="${yy + kenar / 2}" x2="200" y2="${yy + kenar / 2 + 28 + G * 6}" stroke="${R.kirmizi}" stroke-width="3" marker-end="url(#okkirmizi)"/><text x="${206}" y="${yy + kenar / 2 + 36 + G * 6}" font-size="14" style="fill:${R.kirmizi}">G</text>`;
      if (Fk > 0) s += `<line x1="${200 - kenar / 2 - 12}" y1="${yy + kenar / 2}" x2="${200 - kenar / 2 - 12}" y2="${yy + kenar / 2 - 26 - Fk * 6}" stroke="${R.yesil}" stroke-width="3" marker-end="url(#okyesil)"/><text x="${200 - kenar / 2 - 30}" y="${yy + kenar / 2 - 30 - Fk * 6}" font-size="14" style="fill:${R.yesil}">Fk</text>`;
      sonuc.textContent = dc < ds ? `Cisim yüzer: yoğunluğu sıvıdan küçük. Hacminin yaklaşık %${yuv(k * 100, 0)}'i sıvıya batar. Kaldırma kuvveti = ağırlık ≈ ${yuv(G, 2)} N.` : dc === ds ? 'Yoğunluklar eşit: cisim sıvının içinde askıda kalır.' : `Cisim batar: yoğunluğu sıvıdan büyük. Kaldırma kuvveti ${yuv(ds * V * 9.8 / 1000, 2)} N, ağırlığı ${yuv(G, 2)} N.`; }
    else if (anahtar === 'kaldirac') { const Y = deg.yuk, dy = deg.dy, dk = deg.dk, F = Y * dy / dk, sc = 50, cx = 200, cy = 170;
      s = `<path d="M${cx} ${cy} L${cx - 16} ${cy + 30} L${cx + 16} ${cy + 30}z" fill="${R.gri}"/><line x1="${cx - dy * sc}" y1="${cy}" x2="${cx + dk * sc}" y2="${cy}" stroke="${R.sari}" stroke-width="7" stroke-linecap="round"/>`;
      s += `<rect x="${cx - dy * sc - 18}" y="${cy - 36}" width="36" height="32" fill="${R.turuncu}" fill-opacity=".85"/><text x="${cx - dy * sc}" y="${cy - 44}" font-size="15" text-anchor="middle" style="fill:${R.turuncu}">${Y} N</text>`;
      s += `<line x1="${cx + dk * sc}" y1="${cy - 70}" x2="${cx + dk * sc}" y2="${cy - 6}" stroke="${R.yesil}" stroke-width="3" marker-end="url(#okyesil)"/><text x="${cx + dk * sc}" y="${cy - 78}" font-size="15" text-anchor="middle" style="fill:${R.yesil}">F = ${yuv(F, 1)} N</text>`;
      s += `<text x="${cx - dy * sc / 2}" y="${cy + 50}" font-size="14" text-anchor="middle" class="ek" style="fill:${R.gri}">${yuv(dy, 1)} m</text><text x="${cx + dk * sc / 2}" y="${cy + 50}" font-size="14" text-anchor="middle" class="ek" style="fill:${R.gri}">${yuv(dk, 1)} m</text>`;
      sonuc.textContent = `Denge: Yük × yük kolu = Kuvvet × kuvvet kolu → ${Y} × ${yuv(dy, 1)} = F × ${yuv(dk, 1)} → F = ${yuv(F, 1)} N. ${F < Y ? 'Kuvvet kolu uzun: kuvvetten kazanç var.' : F > Y ? 'Kuvvet kolu kısa: kuvvetten kayıp, yoldan kazanç var.' : 'Kollar eşit: kazanç yok.'}`; }
    else if (anahtar === 'isinma') { const m = 1, cb = 2.1, cs = 4.18, cg = 2.0, Le = 334, Lb = 2260; const ad = [cb * 20, Le, cs * 100, Lb, cg * 20], top = ad.reduce((a, b) => a + b, 0);
      const T = q => { let r = q; if (r <= ad[0]) return -20 + r / cb; r -= ad[0]; if (r <= Le) return 0; r -= Le; if (r <= ad[2]) return r / cs; r -= ad[2]; if (r <= Lb) return 100; r -= Lb; return 100 + Math.min(r, ad[4]) / cg; };
      const S2 = grafik({ fonksiyonlar: [], xmin: 0, xmax: Math.ceil(top / 100) * 100, ymin: -30, ymax: 130, xad: 'verilen ısı (kJ)', yad: 'sıcaklık (°C)', kokler: false }); let d = ''; for (let q = 0; q <= top; q += top / 300) d += (q ? 'L' : 'M') + S2.V.X(q) + ' ' + S2.V.Y(T(q));
      const q = Math.min(deg.Q, top), t = T(q), hal = q < ad[0] ? 'buz ısınıyor' : q < ad[0] + Le ? 'buz eriyor (sıcaklık sabit 0 °C)' : q < ad[0] + Le + ad[2] ? 'su ısınıyor' : q < top - ad[4] ? 'su kaynıyor (sıcaklık sabit 100 °C)' : 'buhar ısınıyor';
      s = grafikIc(S2) + `<path d="${d}" fill="none" stroke="${R.sari}" stroke-width="3"/><circle cx="${S2.V.X(q)}" cy="${S2.V.Y(t)}" r="7" fill="${R.kirmizi}"/>`; sonuc.textContent = `1 kg buz, −20 °C'den başlıyor. Şu an ${yuv(t, 1)} °C: ${hal}. Hal değişirken verilen ısı sıcaklığı artırmaz.`; }
    else if (anahtar === 'basinc') { const h = deg.h, d = deg.d, P = d * 1000 * 9.8 * h / 1000, sc = 3.6, y0 = 40;
      s = `<rect x="80" y="${y0}" width="160" height="${50 * sc}" fill="${R.mavi}" fill-opacity="${.12 + d / 30}"/><rect x="80" y="${y0}" width="160" height="${50 * sc}" fill="none" stroke="${R.beyaz}" stroke-width="2"/>`;
      s += `<circle cx="160" cy="${y0 + h * sc}" r="9" fill="${R.turuncu}"/><line x1="260" y1="${y0}" x2="260" y2="${y0 + h * sc}" stroke="${R.sari}" stroke-width="2" marker-end="url(#oksari)"/><text x="268" y="${y0 + h * sc / 2}" font-size="15" style="fill:${R.sari}">h = ${h} m</text>`;
      [0, 1, 2, 3].forEach(i => { const a = i * Math.PI / 2, L = 10 + P / 40; s += `<line x1="${160 + 12 * Math.cos(a)}" y1="${y0 + h * sc + 12 * Math.sin(a)}" x2="${160 + (12 + L) * Math.cos(a)}" y2="${y0 + h * sc + (12 + L) * Math.sin(a)}" stroke="${R.kirmizi}" stroke-width="2" marker-start="url(#okkirmizi)"/>`; });
      sonuc.textContent = `Sıvı basıncı P = d·g·h = ${yuv(d, 1)}·1000 × 9,8 × ${h} ≈ ${yuv(P, 1)} kPa. Derinlik ve yoğunluk arttıkça basınç artar; basınç her yöne etki eder.`; }
    else if (anahtar === 'miknatis') { const g = deg.g; s = '';
      const B = (x, y) => { let bx = 0, by = 0; [[150, 130, 1], [250, 130, -1]].forEach(([qx, qy, q]) => { const dx = x - qx, dy = y - qy, r3 = Math.pow(dx * dx + dy * dy, 1.5) || 1; bx += q * dx / r3; by += q * dy / r3; }); return [bx, by]; };
      for (let i = 0; i < 4 + g; i++) { const a0 = Math.PI - (i + 1) * (Math.PI * .85) / (5 + g); [1, -1].forEach(sg => { let x = 150 + 8 * Math.cos(a0), y = 130 + sg * 8 * Math.sin(a0), d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
        for (let k = 0; k < 900; k++) { const [bx, by] = B(x, y), L = Math.hypot(bx, by) || 1; x += bx / L * 2; y += by / L * 2; if (x < -40 || x > 440 || y < -40 || y > 300) break; d += `L${x.toFixed(1)} ${y.toFixed(1)}`; if (Math.hypot(x - 250, y - 130) < 8) break; }
        s += `<path d="${d}" fill="none" stroke="${R.gri}" stroke-width="1.5"/>`; }); }
      s += `<rect x="140" y="112" width="60" height="36" fill="${R.kirmizi}"/><rect x="200" y="112" width="60" height="36" fill="${R.mavi}"/><text x="170" y="137" font-size="20" text-anchor="middle" style="fill:#1F3D33">N</text><text x="230" y="137" font-size="20" text-anchor="middle" style="fill:#1F3D33">S</text>`;
      for (let j = 0; j < 10; j++) { const a = j / 10 * 2 * Math.PI + z * .5, px = 200 + 165 * Math.cos(a), py = 130 + 100 * Math.sin(a), [bx, by] = B(px, py), ang = Math.atan2(by, bx) / D2R + 90;
        s += `<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${ang.toFixed(1)})"><circle r="11" fill="${R.tahta}" stroke="${R.beyaz}" stroke-width="1"/><path d="M0 -9 L3.5 0 L-3.5 0z" fill="${R.beyaz}"/><path d="M0 9 L3.5 0 L-3.5 0z" fill="${R.kirmizi}"/></g>`; }
      sonuc.textContent = 'Manyetik alan çizgileri mıknatısın dışında N kutbundan çıkar, S kutbuna girer. Pusula iğnesinin kırmızı ucu alan yönünü gösterir. Aynı kutuplar iter, zıt kutuplar çeker.'; }
    svg.innerHTML = `<defs>${Object.keys(R).map(c => `<marker id="ok${c}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${R[c]}"/></marker>`).join('')}</defs>` + s;
  };
  const dongu = now => { if (!calisiyor) return; ciz((now - t0) / 1000); anim = requestAnimationFrame(dongu); };
  function oynat() { if (az && /serbest|atis|yolculuk/.test(anahtar)) { ciz(999); return; } calisiyor = true; t0 = performance.now(); if (btn) btn.textContent = '⏸ Durdur'; anim = requestAnimationFrame(dongu); }
  function dur() { calisiyor = false; cancelAnimationFrame(anim); if (btn) btn.textContent = '▶ Başlat'; }
  if (btn) btn.onclick = () => calisiyor ? dur() : oynat();
  kok.querySelectorAll('input').forEach(i => i.oninput = () => { deg[i.dataset.k] = +i.value; i.nextElementSibling.textContent = i.value.replace('.', ','); if (!calisiyor) ciz(0); });
  ciz(0);
  const gozcu = setInterval(() => { if (!kok.isConnected && kok.dataset.eklendi) { dur(); clearInterval(gozcu); } if (kok.isConnected) kok.dataset.eklendi = '1'; }, 1500);
  return { dom: kok };
}

// ---- Kimya ----
const ELEMENT = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr'.split(' ');
const ELAD = { H: 'Hidrojen', He: 'Helyum', Li: 'Lityum', Be: 'Berilyum', B: 'Bor', C: 'Karbon', N: 'Azot', O: 'Oksijen', F: 'Flor', Ne: 'Neon', Na: 'Sodyum', Mg: 'Magnezyum', Al: 'Alüminyum', Si: 'Silisyum', P: 'Fosfor', S: 'Kükürt', Cl: 'Klor', Ar: 'Argon', K: 'Potasyum', Ca: 'Kalsiyum', Fe: 'Demir', Cu: 'Bakır', Zn: 'Çinko', Br: 'Brom', Kr: 'Kripton' };
function konfig(z) { const sira = [['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 6], ['4s', 2], ['3d', 10], ['4p', 6]], ust = n => String(n).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''); let k = z; const out = []; sira.forEach(([o, m]) => { if (k > 0) { const n = Math.min(m, k); out.push(o + ust(n)); k -= n; } }); let s = out.join(' '); if (z === 24) s = s.replace('4s² 3d⁴', '4s¹ 3d⁵'); if (z === 29) s = s.replace('4s² 3d⁹', '4s¹ 3d¹⁰'); return s; }
function katmanlar(z) { if (z <= 2) return [z]; if (z <= 10) return [2, z - 2]; if (z <= 18) return [2, 8, z - 10]; if (z <= 20) return [2, 8, 8, z - 18]; const d = Math.min(z - 20, 10), p = Math.max(0, z - 30); const ozel = z === 24 || z === 29; return [2, 8, 8 + d - (ozel ? 1 : 0), 2 + p - (ozel ? 1 : 0)]; }
function bohr(o) {
  let z = Math.round(sayi(o.z || o.atom_numarasi, NaN)); const sem = String(o.element || o.sembol || ''); if (!(z > 0)) z = ELEMENT.indexOf(sem) + 1; if (!(z > 0)) { const bul = Object.entries(ELAD).find(([, v]) => NORM(v) === NORM(sem)); z = bul ? ELEMENT.indexOf(bul[0]) + 1 : 6; } z = sinirla(z, 1, 36);
  const s = ELEMENT[z - 1], kab = katmanlar(z), S = Sahne(400, 300), cx = 150, cy = 150;
  S.ekle(`<circle cx="${cx}" cy="${cy}" r="22" fill="${R.kirmizi}" fill-opacity=".5" stroke="${R.kirmizi}" stroke-width="2" class="f"/>`); S.yazi(cx, cy + 1, s, { b: 24 });
  kab.forEach((n, i) => { const r = 44 + i * 30; S.cember(cx, cy, r, { renk: 'gri', k: 1.6 }); for (let j = 0; j < n; j++) { const a = j / n * 2 * Math.PI - Math.PI / 2; S.nokta(cx + r * Math.cos(a), cy + r * Math.sin(a), { renk: 'mavi', r: 5, d: .02 }); } });
  const kd = konfig(z), x = 300; S.yazi(x, 60, (ELAD[s] || s) + ` (Z = ${z})`, { b: 21, renk: 'sari' }); S.yazi(x, 94, 'Katmanlar: ' + kab.join(' · '), { b: 16, renk: 'mavi', ek: true });
  const parca = kd.split(' '); for (let i = 0; i < parca.length; i += 4) S.yazi(x, 126 + i / 4 * 24, parca.slice(i, i + 4).join(' '), { b: 17, ek: true });
  S.yazi(x, 214, 'Değerlik elektronu: ' + kab[kab.length - 1], { b: 15, renk: 'yesil', ek: true }); S.yazi(x, 238, 'Periyot: ' + kab.length, { b: 15, renk: 'gri', ek: true });
  return S;
}
function periyodik(o) {
  const vurgu = new Set(dizi(o.vurgula || o.elementler)), S = Sahne(400, 200), w = 21.6, h = 30;
  const yer = z => z === 1 ? [0, 0] : z === 2 ? [17, 0] : z <= 10 ? [z <= 4 ? z - 3 : z + 7, 1] : z <= 18 ? [z <= 12 ? z - 11 : z - 1, 2] : [z - 19, 3];
  ELEMENT.forEach((e, i) => { const z = i + 1, [x, y] = yer(z), X = 7 + x * w, Y = 22 + y * h, v = vurgu.has(e), grp = [1, 3, 11, 19].includes(z) ? 'kirmizi' : [2, 10, 18, 36].includes(z) ? 'mor' : [9, 17, 35].includes(z) ? 'yesil' : [4, 12, 20].includes(z) ? 'turuncu' : null;
    S.ekle(`<rect x="${X}" y="${Y}" width="${w - 2}" height="${h - 2}" rx="3" fill="${v ? R.sari : grp ? R[grp] : R.mavi}" fill-opacity="${v ? .95 : .22}" stroke="${v ? R.sari : R.gri}" stroke-width="1"/><text x="${X + (w - 2) / 2}" y="${Y + h / 2}" font-size="11" text-anchor="middle" dominant-baseline="middle" class="ek" style="fill:${v ? R.tahta : R.beyaz};font-weight:700">${e}</text>`); });
  S.yazi(200, 160, '1A alkali metal · 2A toprak alkali · 7A halojen · 8A soy gaz', { b: 13, ek: true, renk: 'gri' }); S.yazi(200, 182, 'İlk 36 element gösteriliyor', { b: 12, ek: true, renk: 'gri' });
  return S;
}
const MOLEKUL = {
  H2O: { a: [['O', 0, 0, 2], ['H', -1, -.8], ['H', 1, -.8]], b: [[0, 1, 1], [0, 2, 1]], ad: 'Su (kırık doğru, 104,5°)' }, CO2: { a: [['C', 0, 0], ['O', -1.4, 0, 2], ['O', 1.4, 0, 2]], b: [[0, 1, 2], [0, 2, 2]], ad: 'Karbondioksit (doğrusal)' },
  NH3: { a: [['N', 0, 0, 1], ['H', -1, -.7], ['H', 1, -.7], ['H', 0, -1.25]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], ad: 'Amonyak (üçgen piramit)' }, CH4: { a: [['C', 0, 0], ['H', -1.1, 0], ['H', 1.1, 0], ['H', 0, 1.1], ['H', 0, -1.1]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], ad: 'Metan (düzgün dörtyüzlü)' },
  O2: { a: [['O', -.7, 0, 2], ['O', .7, 0, 2]], b: [[0, 1, 2]], ad: 'Oksijen molekülü (çift bağ)' }, N2: { a: [['N', -.7, 0, 1], ['N', .7, 0, 1]], b: [[0, 1, 3]], ad: 'Azot molekülü (üçlü bağ)' },
  HCL: { a: [['H', -.7, 0], ['Cl', .7, 0, 3]], b: [[0, 1, 1]], ad: 'Hidrojen klorür' }, H2: { a: [['H', -.6, 0], ['H', .6, 0]], b: [[0, 1, 1]], ad: 'Hidrojen molekülü' }, CL2: { a: [['Cl', -.7, 0, 3], ['Cl', .7, 0, 3]], b: [[0, 1, 1]], ad: 'Klor molekülü' },
  NACL: { a: [['Na⁺', -1, 0], ['Cl⁻', 1, 0, 4]], b: [], ad: 'Sodyum klorür (iyonik bağ)' }, C2H4: { a: [['C', -.7, 0], ['C', .7, 0], ['H', -1.4, .8], ['H', -1.4, -.8], ['H', 1.4, .8], ['H', 1.4, -.8]], b: [[0, 1, 2], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]], ad: 'Eten (etilen)' },
  BF3: { a: [['B', 0, 0], ['F', 0, 1.2, 3], ['F', -1.05, -.6, 3], ['F', 1.05, -.6, 3]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], ad: 'Bor triflorür (düzlem üçgen)' }
};
function molekul(o) {
  const ad = String(o.formul || o.molekul || 'H2O').replace(/[₀-₉]/g, c => '0123456789'['₀₁₂₃₄₅₆₇₈₉'.indexOf(c)]).replace(/\s/g, '').toUpperCase(); const M = MOLEKUL[ad];
  if (!M) throw new Error('bu molekül için hazır çizim yok: ' + ad + '. Hazır olanlar: H2O, CO2, NH3, CH4, O2, N2, HCl, H2, Cl2, NaCl, C2H4, BF3');
  const V = gorus(M.a.map(a => [a[1], a[2]]).concat([[-2, -1.6], [2, 1.6]]), 400, 240, 40), S = Sahne(400, V.H + 24), P = M.a.map(a => [V.X(a[1]), V.Y(a[2])]), M0 = merkez(P);
  M.b.forEach(([i, j, d]) => { const dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], L = Math.hypot(dx, dy), nx = -dy / L * 6, ny = dx / L * 6, k = 22 / L; for (let q = 0; q < d; q++) { const o2 = q - (d - 1) / 2; S.cizgi(P[i][0] + dx * k + nx * o2, P[i][1] + dy * k + ny * o2, P[j][0] - dx * k + nx * o2, P[j][1] - dy * k + ny * o2, { k: 2.6 }); } });
  M.a.forEach((a, i) => { const c = /^H/.test(a[0]) ? 'beyaz' : /^O/.test(a[0]) ? 'kirmizi' : /^N(?!a)/.test(a[0]) ? 'mavi' : /^C(?!l)/.test(a[0]) ? 'gri' : /^Na/.test(a[0]) ? 'mor' : 'yesil';
    S.ekle(`<circle cx="${P[i][0]}" cy="${P[i][1]}" r="18" fill="${R[c]}" fill-opacity=".25" stroke="${R[c]}" stroke-width="2" class="f"/>`); S.yazi(P[i][0], P[i][1] + 1, a[0], { b: 21, renk: c === 'gri' ? 'beyaz' : c });
    const lp = a[3] || 0; for (let q = 0; q < lp; q++) { const base = M.a.length === 1 || (Math.abs(P[i][0] - M0[0]) < 1 && Math.abs(P[i][1] - M0[1]) < 1) ? -Math.PI / 2 : Math.atan2(P[i][1] - M0[1], P[i][0] - M0[0]), an = base + (q - (lp - 1) / 2) * (lp > 2 ? .95 : 1.1), x = P[i][0] + Math.cos(an) * 30, y = P[i][1] + Math.sin(an) * 30, px = -Math.sin(an) * 4, py = Math.cos(an) * 4; S.ekle(`<circle cx="${x + px}" cy="${y + py}" r="2.6" fill="${R.sari}"/><circle cx="${x - px}" cy="${y - py}" r="2.6" fill="${R.sari}"/>`); } });
  S.yazi(200, V.H - 4, M.ad, { b: 15, ek: true, renk: 'sari' }); if (M.a.some(a => a[3])) S.yazi(200, V.H + 14, 'sarı noktalar: ortaklanmamış elektron çiftleri', { b: 12, ek: true, renk: 'gri' }); return S;
}
function denklem(o) { const m = String(o.denklem || o.tepkime || '').trim(); if (!m) throw new Error('denklem metni eksik');
  const alt = s => s.replace(/([A-Za-z)\]])(\d+)/g, (_, a, n) => a + n.split('').map(c => '₀₁₂₃₄₅₆₇₈₉'[c]).join('')).replace(/\^(\d*[+-])/g, (_, z) => z.split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻'['0123456789+-'.indexOf(c)]).join(''));
  const t = alt(m).replace(/\s*(<=>|⇌)\s*/g, '  ⇌  ').replace(/\s*(->|→|=)\s*/g, '  →  '); const S = Sahne(400, 110);
  S.yazi(200, 54, t, { b: t.length > 40 ? 17 : t.length > 30 ? 21 : 26 }); if (o.kosul) S.yazi(200, 22, o.kosul, { b: 16, renk: 'gri' }); if (o.aciklama) S.yazi(200, 94, o.aciklama, { b: 16, renk: 'yesil' }); return S; }
function lab(o) {
  const A = dizi(o.aletler || o.alet || 'beher;erlen;deney tüpü;büret').slice(0, 6), S = Sahne(400, 240), w = 400 / A.length, sv = renk(o.sivi_renk || 'mavi');
  A.forEach((a, i) => { const cx = w * (i + .5), t = NORM(a);
    if (/beher/.test(t)) { S.yol(`M${cx - 30} 90V190Q${cx - 30} 196 ${cx - 24} 196H${cx + 24}Q${cx + 30} 196 ${cx + 30} 190V90M${cx - 30} 90l-6 -6`); S.ekle(`<rect x="${cx - 28}" y="140" width="56" height="54" fill="${sv}" fill-opacity=".35"/>`); [120, 140, 160].forEach(y => S.cizgi(cx + 16, y, cx + 28, y, { k: 1.4, renk: 'gri' })); }
    else if (/erlen/.test(t)) { S.yol(`M${cx - 9} 80V115L${cx - 36} 192H${cx + 36}L${cx + 9} 115V80`); S.ekle(`<path d="M${cx - 24} 165L${cx - 36} 192H${cx + 36}L${cx + 24} 165Z" fill="${sv}" fill-opacity=".35"/>`); }
    else if (/tup/.test(t)) { S.yol(`M${cx - 12} 70V180A12 12 0 0 0 ${cx + 12} 180V70`); S.ekle(`<path d="M${cx - 11} 140V180A11 11 0 0 0 ${cx + 11} 180V140Z" fill="${sv}" fill-opacity=".4"/>`); }
    else if (/buret/.test(t)) { S.yol(`M${cx - 7} 20V170L${cx - 2} 185H${cx + 2}L${cx + 7} 170V20`); S.ekle(`<rect x="${cx - 6}" y="60" width="12" height="108" fill="${sv}" fill-opacity=".35"/>`); for (let y = 30; y < 170; y += 14) S.cizgi(cx + 2, y, cx + 7, y, { k: 1, renk: 'gri' }); S.yol(`M${cx - 14} 160H${cx + 14}`, { renk: 'sari' }); }
    else if (/balon|dibi/.test(t)) { S.yol(`M${cx - 8} 70V125A34 34 0 1 0 ${cx + 8} 125V70`); S.ekle(`<circle cx="${cx}" cy="155" r="26" fill="${sv}" fill-opacity=".3"/>`); }
    else if (/mezur|dereceli/.test(t)) { S.yol(`M${cx - 14} 40V190H${cx + 14}V40`); S.yol(`M${cx - 24} 196H${cx + 24}`); S.ekle(`<rect x="${cx - 13}" y="110" width="26" height="79" fill="${sv}" fill-opacity=".35"/>`); for (let y = 60; y < 190; y += 16) S.cizgi(cx, y, cx + 14, y, { k: 1.2, renk: 'gri' }); }
    else if (/ocak|bek|ispirto/.test(t)) { S.yol(`M${cx - 20} 196H${cx + 20}L${cx + 12} 150H${cx - 12}Z`); S.ekle(`<path d="M${cx} 106Q${cx + 14} 130 ${cx} 148Q${cx - 14} 130 ${cx} 106" fill="${R.turuncu}" fill-opacity=".85"/>`); }
    else if (/huni/.test(t)) { S.yol(`M${cx - 30} 90L${cx - 5} 140V190M${cx + 30} 90L${cx + 5} 140V190M${cx - 30} 90H${cx + 30}`); }
    else S.dikdortgen(cx - 24, 120, 48, 70);
    S.yazi(cx, 222, a, { b: A.length > 4 ? 14 : 17, renk: 'sari' }); });
  return S;
}
function phSkalasi(o) { const S = Sahne(400, 130), v = o.ph !== undefined ? sayi(o.ph, 7) : null; const rk = i => `hsl(${i < 7 ? i * 9 : i === 7 ? 120 : 120 + (i - 7) * 22}deg 70% 55%)`;
  for (let i = 0; i <= 14; i++) S.ekle(`<rect x="${12 + i * 25.1}" y="40" width="25" height="34" fill="${rk(i)}" fill-opacity=".85"/><text x="${24.5 + i * 25.1}" y="92" font-size="13" text-anchor="middle" class="ek" style="fill:${R.beyaz}">${i}</text>`);
  S.yazi(60, 22, 'asidik', { b: 18, renk: 'kirmizi' }); S.yazi(200, 22, 'nötr', { b: 18, renk: 'yesil' }); S.yazi(340, 22, 'bazik', { b: 18, renk: 'mor' });
  if (v !== null) { const x = 24.5 + sinirla(v, 0, 14) * 25.1; S.ekle(`<path d="M${x} 36l-8 -12h16z" fill="${R.sari}"/>`); S.yazi(x, 116, (o.madde ? o.madde + ': ' : '') + 'pH ' + yuv(v, 1), { b: 18, renk: 'sari' }); }
  return S; }

// ---- Biyoloji ----
function hucre(o) {
  const bitki = /bitki/.test(NORM(o.cesit || '')), S = Sahne(400, 300), cx = 155, cy = 150;
  if (bitki) { S.dikdortgen(30, 30, 250, 240, { renk: 'yesil', k: 5 }); S.dikdortgen(38, 38, 234, 224, { renk: 'yesil', k: 2, dolgu: 'yesil', saydam: .08 }); S.ekle(`<rect x="100" y="80" width="110" height="120" rx="30" fill="${R.mavi}" fill-opacity=".25" stroke="${R.mavi}" stroke-width="2" class="f"/>`); }
  else S.yol(`M${cx - 120} ${cy}C${cx - 120} ${cy - 120} ${cx + 125} ${cy - 130} ${cx + 120} ${cy}C${cx + 115} ${cy + 120} ${cx - 120} ${cy + 125} ${cx - 120} ${cy}Z`, { renk: 'turuncu', dolgu: 'turuncu', saydam: .08, k: 3 });
  const ck = bitki ? [235, 85] : [cx - 10, cy - 5]; S.cember(ck[0], ck[1], 34, { renk: 'mor', dolgu: 'mor', saydam: .3 }); S.nokta(ck[0], ck[1], { renk: 'mor', r: 9 });
  const mito = (x, y, r) => S.ekle(`<g transform="rotate(${r} ${x} ${y})" class="f"><ellipse cx="${x}" cy="${y}" rx="22" ry="11" fill="${R.kirmizi}" fill-opacity=".35" stroke="${R.kirmizi}" stroke-width="2"/><path d="M${x - 16} ${y}q4 -8 8 0t8 0t8 0" fill="none" stroke="${R.kirmizi}" stroke-width="1.5"/></g>`);
  const m1 = bitki ? [70, 230] : [80, 210], m2 = bitki ? [240, 232] : [225, 120]; mito(...m1, 20); mito(...m2, -30);
  if (bitki) [[68, 70], [80, 135], [252, 160]].forEach(([x, y]) => S.ekle(`<ellipse cx="${x}" cy="${y}" rx="16" ry="9" fill="${R.yesil}" fill-opacity=".6" stroke="${R.yesil}" stroke-width="1.5" class="f"/>`));
  const er = bitki ? [140, 225] : [200, 190]; S.yol(`M${er[0]} ${er[1]}q12 -10 24 0t24 0t24 0`, { renk: 'sari', k: 2 }); S.yol(`M${er[0]} ${er[1] + 10}q12 -10 24 0t24 0t24 0`, { renk: 'sari', k: 2 });
  const rb = bitki ? [[60, 250], [130, 250], [150, 60]] : [[110, 95], [140, 230], [230, 230]]; rb.forEach(([x, y]) => S.nokta(x, y, { renk: 'beyaz', r: 2.5 }));
  const et = bitki ? [['Hücre duvarı', 30, 30], ['Kloroplast', 68, 70], ['Koful', 155, 140], ['Çekirdek', 235, 85], ['Mitokondri', m1[0], m1[1]], ['Hücre zarı', 38, 262], ['E. retikulum', er[0] + 36, er[1]]] : [['Hücre zarı', 55, 80], ['Çekirdek', ck[0], ck[1]], ['Mitokondri', m1[0], m1[1]], ['Mitokondri', m2[0], m2[1]], ['E. retikulum', er[0] + 36, er[1]], ['Ribozom', 140, 230], ['Sitoplazma', 205, 245]];
  et.forEach(([ad, x, y], i) => { const ly = 24 + i * 38; S.cizgi(x, y, 300, ly, { renk: 'gri', k: 1.1 }); S.yazi(304, ly, ad, { b: 13, h: 'start', ek: true, renk: 'sari' }); });
  S.yazi(155, 292, bitki ? 'Bitki hücresi (şematik)' : 'Hayvan hücresi (şematik)', { b: 14, ek: true, renk: 'gri' });
  return S;
}
function bolunme(o) {
  const mayoz = /mayoz/.test(NORM(o.tip || o.tur_ham || '')), E = mayoz ? ['Profaz I', 'Metafaz I', 'Anafaz I', 'Telofaz I', '4 hücre (n)'] : ['İnterfaz', 'Profaz', 'Metafaz', 'Anafaz', 'Telofaz'];
  const S = Sahne(400, 160), w = 400 / E.length;
  E.forEach((ad, i) => { const cx = w * (i + .5), cy = 66; const kr = (x, y, a, c) => S.ekle(`<g transform="rotate(${a} ${x} ${y})" class="f"><path d="M${x - 3} ${y - 10}L${x + 3} ${y + 10}M${x + 3} ${y - 10}L${x - 3} ${y + 10}" stroke="${R[c]}" stroke-width="3.5" stroke-linecap="round"/></g>`);
    const adim = mayoz ? i + 1 : i;
    if (mayoz && i === 4) [[-15, -15], [15, -15], [-15, 15], [15, 15]].forEach(([dx, dy], k) => { S.cember(cx + dx, cy + dy, 13, { renk: 'turuncu', k: 1.5 }); S.ekle(`<line x1="${cx + dx}" y1="${cy + dy - 6}" x2="${cx + dx}" y2="${cy + dy + 6}" stroke="${R[k % 2 ? 'mavi' : 'kirmizi']}" stroke-width="3"/>`); });
    else { S.cember(cx, cy, 34, { renk: 'turuncu', k: 2 });
      if (adim === 0) S.cember(cx, cy, 16, { renk: 'mor', k: 1.5, dolgu: 'mor', saydam: .2 });
      else if (adim === 1) { kr(cx - 10, cy - 6, 20, 'kirmizi'); kr(cx + 8, cy + 6, -30, 'mavi'); kr(cx + 10, cy - 12, 70, 'kirmizi'); kr(cx - 8, cy + 12, -60, 'mavi'); }
      else if (adim === 2) { [-15, -5, 5, 15].forEach((dy, k) => kr(cx, cy + dy, 90, k % 2 ? 'mavi' : 'kirmizi')); S.cizgi(cx - 32, cy, cx - 8, cy, { renk: 'gri', k: 1 }); S.cizgi(cx + 32, cy, cx + 8, cy, { renk: 'gri', k: 1 }); }
      else if (adim === 3) [-12, 0, 12].forEach((dy, k) => S.ekle(`<path d="M${cx - 14} ${cy + dy}l-8 -4M${cx - 14} ${cy + dy}l-8 4M${cx + 14} ${cy + dy}l8 -4M${cx + 14} ${cy + dy}l8 4" stroke="${R[k % 2 ? 'mavi' : 'kirmizi']}" stroke-width="3" class="f"/>`));
      else { S.cizgi(cx, cy - 34, cx, cy + 34, { renk: 'turuncu', k: 2 }); kr(cx - 14, cy, 0, 'kirmizi'); kr(cx + 14, cy, 0, 'mavi'); } }
    S.yazi(cx, 122, ad, { b: E.length > 4 ? 15 : 17, renk: 'sari' }); if (i < E.length - 1) S.yazi(w * (i + 1), 66, '›', { b: 22, renk: 'gri' }); });
  S.yazi(200, 150, mayoz ? 'Mayoz: 1 hücre → 4 hücre (2n → n), çeşitlilik sağlar' : 'Mitoz: 1 hücre → 2 özdeş hücre (2n → 2n)', { b: 14, ek: true, renk: 'gri' });
  return S;
}
function dna(o) { const rna = !!o.rna, dz = String(o.dizi || (rna ? 'AUGCGUAC' : 'ATGCGTAC')).toUpperCase().replace(/[^ATGCU]/g, '').slice(0, 14) || 'ATGC', es = { A: 'T', T: 'A', G: 'C', C: 'G', U: 'A' }, n = dz.length, w = 360 / n, S = Sahne(400, 210), Yf = x => 105 + 48 * Math.sin((x - 20) / 360 * Math.PI * 2 * (n / 8));
  let d1 = '', d2 = ''; for (let i = 0; i <= 60; i++) { const x = 20 + i * 6, y = Yf(x); d1 += (i ? 'L' : 'M') + x + ' ' + y; d2 += (i ? 'L' : 'M') + x + ' ' + (210 - y); }
  S.yol(d1, { renk: 'mavi', k: 3 }); if (!rna) S.yol(d2, { renk: 'turuncu', k: 3 });
  dz.split('').forEach((b, i) => { const x = 20 + w * (i + .5), y1 = Yf(x); if (!rna) S.cizgi(x, y1, x, 210 - y1, { renk: 'gri', k: 2 }); S.yazi(x, y1 + (y1 < 105 ? -14 : 14), b, { b: 18, renk: 'sari' }); if (!rna) S.yazi(x, 210 - y1 + (y1 < 105 ? 14 : -14), es[b], { b: 18, renk: 'yesil' }); });
  S.yazi(200, 12, rna ? 'RNA: tek zincir, T yerine U (urasil)' : 'DNA: A–T ve G–C eşleşir (çift zincir)', { b: 14, ek: true, renk: 'gri' }); return S; }
function punnett(o) {
  const p1 = String(o.ebeveyn1 || 'Aa').replace(/\s/g, ''), p2 = String(o.ebeveyn2 || 'Aa').replace(/\s/g, '');
  const gamet = g => (g.match(/[A-Za-z]{2}/g) || ['Aa']).reduce((acc, c) => acc.flatMap(a => [a + c[0], a + c[1]]), ['']);
  const g1 = [...new Set(gamet(p1))], g2 = [...new Set(gamet(p2))]; if (g1.length * g2.length > 16) throw new Error('en çok iki özellik (dihibrit) desteklenir');
  const birles = (a, b) => a.split('').map((c, i) => [c, b[i]].sort((x, y) => (x === x.toUpperCase() ? 0 : 1) - (y === y.toUpperCase() ? 0 : 1)).join('')).join('');
  const satir = [[p1 + ' × ' + p2, ...g2]], fen = {}, gen = {};
  g1.forEach(a => { const r = [a]; g2.forEach(b => { const z = birles(a, b); r.push(z); gen[z] = (gen[z] || 0) + 1; const f = z.match(/../g).map(p => p[0] === p[0].toUpperCase() ? p[0].toUpperCase() + '_' : p[0].toLowerCase() + p[0].toLowerCase()).join(' '); fen[f] = (fen[f] || 0) + 1; }); satir.push(r); });
  const T = tablo({ satirlar: satir }), top = g1.length * g2.length;
  T.html += `<p class="sonuc">Genotip: ${Object.entries(gen).map(([k, v]) => `${k} ${v}/${top}`).join(' · ')}<br>Fenotip: ${Object.entries(fen).map(([k, v]) => `${k} ${v}/${top}`).join(' · ')} (büyük harf baskın)</p>`; return T;
}
function besinZinciri(o) { const L = dizi(o.canlilar || o.zincir || 'Güneş;Ot;Çekirge;Kurbağa;Yılan;Şahin').slice(0, 7), S = Sahne(400, 120), w = 380 / L.length;
  L.forEach((ad, i) => { const x = 10 + w * (i + .5); S.ekle(`<rect x="${x - w / 2 + 4}" y="40" width="${w - 8}" height="40" rx="8" fill="${R[SIRA[i % SIRA.length]]}" fill-opacity=".2" stroke="${R[SIRA[i % SIRA.length]]}" stroke-width="2" class="f" style="animation-delay:${i * .2}s"/>`); S.yazi(x, 61, ad, { b: L.length > 5 ? 14 : 18 }); if (i < L.length - 1) S.cizgi(x + w / 2 - 6, 60, x + w / 2 + 6, 60, { renk: 'sari', ok: 'sari', k: 2 }); });
  S.yazi(200, 104, 'Ok yönü = enerjinin aktarıldığı yön', { b: 14, ek: true, renk: 'gri' }); S.yazi(200, 20, o.baslik_ic || 'Besin zinciri', { b: 18, renk: 'sari' }); return S; }
function organ(o) {
  const t = NORM(o.organ || o.tur_ham || 'kalp'), S = Sahne(400, 300);
  if (/kalp|dolasim/.test(t)) { S.yol('M200 270C110 210 70 150 90 100C110 50 170 50 200 95C230 50 290 50 310 100C330 150 290 210 200 270Z', { renk: 'kirmizi', dolgu: 'kirmizi', saydam: .12, k: 3 }); S.cizgi(200, 95, 200, 255, { k: 2 }); S.cizgi(95, 150, 305, 150, { k: 2 });
    [['Sağ kulakçık', 140, 122], ['Sol kulakçık', 260, 122], ['Sağ karıncık', 148, 195], ['Sol karıncık', 252, 195]].forEach(([a, x, y]) => S.yazi(x, y, a, { b: 14, ek: true })); S.cizgi(130, 62, 130, 22, { renk: 'mavi', ok: 'mavi' }); S.yazi(130, 12, 'akciğere (kirli kan)', { b: 12, ek: true, renk: 'mavi' }); S.cizgi(270, 22, 270, 62, { renk: 'kirmizi', ok: 'kirmizi' }); S.yazi(300, 12, 'akciğerden (temiz kan)', { b: 12, ek: true, renk: 'kirmizi' });
    S.yazi(200, 290, 'Şematik, ön görünüm: sağ-sol vücuda göredir', { b: 12, ek: true, renk: 'gri' }); }
  else if (/solunum|akciger/.test(t)) { S.cizgi(200, 20, 200, 110, { renk: 'mavi', k: 8 }); S.yol('M200 110L150 140M200 110L250 140', { renk: 'mavi', k: 5 }); S.yol('M150 130C90 130 70 200 90 250C110 280 170 270 180 230C190 190 185 150 150 130Z', { renk: 'kirmizi', dolgu: 'kirmizi', saydam: .15 }); S.yol('M250 130C310 130 330 200 310 250C290 280 230 270 220 230C210 190 215 150 250 130Z', { renk: 'kirmizi', dolgu: 'kirmizi', saydam: .15 }); S.yol('M60 285Q200 250 340 285', { renk: 'turuncu', k: 4 });
    [['Soluk borusu', 210, 50], ['Bronş', 260, 120], ['Sol akciğer', 120, 200], ['Sağ akciğer', 280, 200], ['Diyafram', 200, 290]].forEach(([a, x, y]) => S.yazi(x, y, a, { b: 14, ek: true, renk: 'sari', h: 'start' })); }
  else { const P = [['Ağız', 200, 30], ['Yutak', 200, 62], ['Yemek borusu', 200, 100], ['Mide', 240, 140], ['İnce bağırsak', 190, 200], ['Kalın bağırsak', 145, 250]]; S.yol('M200 30V110Q200 125 225 128Q262 136 250 160Q232 174 200 170Q160 175 160 195Q165 214 200 210Q230 206 230 222Q222 236 190 232Q150 230 140 250Q150 272 200 272Q250 272 262 250', { renk: 'turuncu', k: 6 });
    S.ekle(`<path d="M60 112Q110 96 185 114Q168 150 90 146Z" fill="${R.mor}" fill-opacity=".3" stroke="${R.mor}" stroke-width="2" class="f"/>`); S.yazi(110, 128, 'Karaciğer', { b: 14, ek: true, renk: 'mor' });
    P.forEach(([a, x, y], i) => { S.cizgi(x, y, 312, 30 + i * 46, { renk: 'gri', k: 1 }); S.yazi(316, 30 + i * 46, a, { b: 14, h: 'start', ek: true, renk: 'sari' }); }); }
  return S;
}

// ================= SÖZEL DERSLER =================
function zamanCizelgesi(o) {
  const O = (Array.isArray(o.olaylar) ? o.olaylar : []).map(e => Array.isArray(e) ? { yil: e[0], ad: e[1] } : e).filter(e => e && e.ad !== undefined).slice(0, 10); if (!O.length) throw new Error('olaylar eksik: [{"yil":1919,"ad":"..."}]');
  const ys = O.map(e => sayi(String(e.yil).replace(/[^\d.-]/g, ''), NaN)), sayisal = ys.every(isFinite), mn = Math.min(...ys), mx = Math.max(...ys);
  const S = Sahne(400, 90 + O.length * 34), x0 = 60; S.cizgi(x0, 20, x0, S.H - 20, { renk: 'gri', k: 3 });
  O.forEach((e, i) => { const y = sayisal && mx > mn ? 34 + (ys[i] - mn) / (mx - mn) * (S.H - 68) : 34 + i * ((S.H - 68) / Math.max(1, O.length - 1)); const yy = Math.max(y, 34 + i * 30) ; S.nokta(x0, yy, { renk: SIRA[i % SIRA.length], r: 6 }); S.yazi(x0 - 10, yy, String(e.yil), { b: 15, h: 'end', ek: true, renk: SIRA[i % SIRA.length], kalin: true }); S.yazi(x0 + 16, yy, e.ad, { b: String(e.ad).length > 34 ? 15 : 18, h: 'start' }); });
  return S;
}
function harita(o) { // şematik konum haritası: bölgeler kutu, oklar yön
  const Y = (Array.isArray(o.yerler) ? o.yerler : []).slice(0, 12); const S = Sahne(400, 280); S.dikdortgen(10, 10, 380, 260, { renk: 'gri', k: 1.5 });
  S.yazi(372, 30, 'K', { b: 18, renk: 'gri' }); S.cizgi(372, 66, 372, 42, { renk: 'gri', ok: 'beyaz', k: 2 });
  Y.forEach((p, i) => { const x = sinirla(sayi(p.x, 50), 0, 100) * 3.6 + 20, y = 260 - sinirla(sayi(p.y, 50), 0, 100) * 2.4; S.nokta(x, y, { renk: SIRA[i % SIRA.length], r: 6 }); S.yazi(x + 10, y - 12, p.ad || '', { b: 17, h: 'start', renk: SIRA[i % SIRA.length] }); });
  (Array.isArray(o.oklar) ? o.oklar : []).forEach(([a, b, et]) => { const A = Y[a], B = Y[b]; if (!A || !B) return; const x1 = sayi(A.x, 0) * 3.6 + 20, y1 = 260 - sayi(A.y, 0) * 2.4, x2 = sayi(B.x, 0) * 3.6 + 20, y2 = 260 - sayi(B.y, 0) * 2.4; S.cizgi(x1, y1, x2, y2, { renk: 'turuncu', ok: 'turuncu', k: 2.4 }); if (et) S.yazi((x1 + x2) / 2, (y1 + y2) / 2 - 12, et, { b: 15, renk: 'turuncu' }); });
  S.yazi(200, 272, 'Şematik gösterim (ölçeksiz)', { b: 12, ek: true, renk: 'gri' }); return S;
}
function kavramHaritasi(o) {
  const merkezAd = o.merkez || o.ana || 'Konu', D = dizi(o.dallar).slice(0, 8), S = Sahne(400, 300), cx = 200, cy = 150;
  D.forEach((d, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / D.length, x = cx + 145 * Math.cos(a), y = cy + 112 * Math.sin(a); S.cizgi(cx, cy, x, y, { renk: 'gri', k: 2 }); const w = Math.min(130, 16 + String(d).length * 8.5); S.kutu(x - w / 2, y - 16, w, 32, d, { renk: SIRA[(i + 1) % SIRA.length], b: 16 }); });
  const w = Math.min(170, 30 + String(merkezAd).length * 10); S.kutu(cx - w / 2, cy - 22, w, 44, merkezAd, { renk: 'sari', b: 20, saydam: .3 }); return S;
}
function kelimeKartlari(o) { const K = (Array.isArray(o.kelimeler) ? o.kelimeler : []).slice(0, 12); if (!K.length) throw new Error('kelimeler eksik: [{"kelime":"apple","anlam":"elma"}]');
  return { html: '<div class="kartlar">' + K.map(k => Array.isArray(k) ? { kelime: k[0], anlam: k[1], ornek: k[2] } : k).map(k => `<div class="kart2">${esc(k.kelime)}<small>${esc(k.anlam || '')}${k.ornek ? '<br><i>' + esc(k.ornek) + '</i>' : ''}</small></div>`).join('') + '</div>' }; }
function diyalog(o) { const D = (Array.isArray(o.satirlar) ? o.satirlar : []).slice(0, 10); if (!D.length) throw new Error('satirlar eksik: [{"kisi":"A","metin":"..."}]'); const kisiler = [];
  return { html: D.map(d => Array.isArray(d) ? { kisi: d[0], metin: d[1] } : d).map(d => { if (!kisiler.includes(d.kisi)) kisiler.push(d.kisi); return `<div class="balon${kisiler.indexOf(d.kisi) % 2 ? ' b' : ''}"><b>${esc(d.kisi || '')}</b>${esc(d.metin || '')}</div>`; }).join('') }; }
function cumleOgeleri(o) { // cümleyi parçalara ayırıp altına öge adı yazar
  const P = (Array.isArray(o.parcalar) ? o.parcalar : []).slice(0, 8).map(p => Array.isArray(p) ? { metin: p[0], ad: p[1] } : p); if (!P.length) throw new Error('parcalar eksik: [{"metin":"Ali","ad":"özne"}]');
  const S = Sahne(400, 120), top = P.reduce((s, p) => s + String(p.metin).length + 2, 0); let x = 8;
  P.forEach((p, i) => { const w = (String(p.metin).length + 2) / top * 384; S.kutu(x + 2, 26, w - 4, 40, p.metin, { renk: SIRA[i % SIRA.length], b: w < 60 ? 15 : 20 }); S.yazi(x + w / 2, 86, p.ad, { b: 14, ek: true, renk: SIRA[i % SIRA.length] }); x += w; });
  return S;
}


// ---------- Coğrafya ve tarih ----------
const TR_ANADOLU = [[29.1,41.2],[30.0,41.15],[31.4,41.3],[32.5,41.8],[33.5,42.0],[34.9,42.05],[35.2,41.7],[36.1,41.6],[36.9,41.3],[38.0,40.95],[39.5,41.05],[40.6,41.0],[41.5,41.5],[42.5,41.45],[43.5,41.1],[43.7,40.7],[43.6,40.1],[44.8,39.7],[44.3,39.0],[44.2,37.9],[44.8,37.2],[44.2,37.15],[43.0,37.35],[42.3,37.15],[41.2,37.1],[40.0,36.85],[38.8,36.7],[38.0,36.85],[37.0,36.65],[36.7,36.8],[36.6,36.2],[35.9,35.9],[36.2,36.6],[35.5,36.6],[34.6,36.8],[33.7,36.2],[32.5,36.1],[31.5,36.7],[30.6,36.8],[30.4,36.25],[29.5,36.2],[28.3,36.7],[27.4,36.95],[27.2,37.4],[27.0,38.0],[26.3,38.25],[26.8,38.7],[26.7,39.4],[26.1,39.5],[26.2,40.0],[26.7,40.35],[27.5,40.35],[28.9,40.4],[29.9,40.72],[29.0,40.95]];
const TR_TRAKYA = [[26.2,40.05],[26.7,40.45],[27.5,40.95],[28.9,41.0],[29.05,41.22],[28.0,41.95],[27.5,42.0],[26.6,42.05],[26.3,41.7],[26.6,41.3],[26.1,40.8]];
const SEHIR = { istanbul:[41.01,28.98], ankara:[39.93,32.86], izmir:[38.42,27.14], bursa:[40.19,29.06], antalya:[36.9,30.7], adana:[37.0,35.32], konya:[37.87,32.48], samsun:[41.29,36.33], trabzon:[41.0,39.72], erzurum:[39.9,41.27], sivas:[39.75,37.02], amasya:[40.65,35.83], kayseri:[38.72,35.49], diyarbakir:[37.91,40.24], van:[38.49,43.38], gaziantep:[37.07,37.38], sanliurfa:[37.16,38.79], urfa:[37.16,38.79], malatya:[38.35,38.31], eskisehir:[39.78,30.52], bolu:[40.73,31.61], edirne:[41.68,26.56], canakkale:[40.15,26.41], kars:[40.6,43.1], mersin:[36.8,34.63], hatay:[36.2,36.16], antakya:[36.2,36.16], mugla:[37.21,28.36], denizli:[37.78,29.09], afyon:[38.76,30.54], afyonkarahisar:[38.76,30.54], kutahya:[39.42,29.98], zonguldak:[41.45,31.79], sinop:[42.03,35.15], rize:[41.02,40.52], artvin:[41.18,41.82], agri:[39.72,43.05], mardin:[37.31,40.74], kahramanmaras:[37.58,36.93], elazig:[38.67,39.22], balikesir:[39.65,27.88], manisa:[38.61,27.43], aydin:[37.85,27.84], kocaeli:[40.77,29.92], izmit:[40.77,29.92], sakarya:[40.78,30.4], tekirdag:[40.98,27.51], nevsehir:[38.62,34.71], isparta:[37.76,30.55], kastamonu:[41.38,33.78], ordu:[40.98,37.88], giresun:[40.91,38.39], tokat:[40.31,36.55], corum:[40.55,34.95], yozgat:[39.82,34.81], kirikkale:[39.85,33.51], aksaray:[38.37,34.03], nigde:[37.97,34.68], karaman:[37.18,33.22], erzincan:[39.75,39.49], mus:[38.74,41.49], bitlis:[38.4,42.11], hakkari:[37.57,43.74], batman:[37.88,41.13], siirt:[37.93,41.94], sirnak:[37.52,42.46], adiyaman:[37.76,38.28], osmaniye:[37.07,36.25], usak:[38.68,29.41], burdur:[37.72,30.29], bilecik:[40.14,29.98], duzce:[40.84,31.16], karabuk:[41.2,32.62], bartin:[41.63,32.34], cankiri:[40.6,33.61], kirsehir:[39.15,34.16], kirklareli:[41.73,27.22], yalova:[40.65,29.27], igdir:[39.92,44.04], ardahan:[41.11,42.7], bayburt:[40.26,40.23], gumushane:[40.46,39.48], tunceli:[39.11,39.55], bingol:[38.88,40.5], kilis:[36.72,37.12], havza:[40.97,35.66], dumlupinar:[38.85,30.0], sakarya_meydan:[39.6,31.9], inonu:[39.81,30.15], 'agri dagi':[39.7,44.3], erciyes:[38.53,35.45] };
const BOLGELER = [['Marmara',40.4,28.2,'mavi'],['Ege',38.6,28.4,'yesil'],['Akdeniz',37.0,32.8,'turuncu'],['İç Anadolu',39.2,33.6,'sari'],['Karadeniz',41.0,35.6,'mor'],['Doğu Anadolu',39.2,41.5,'kirmizi'],['Güneydoğu Anadolu',37.5,39.6,'beyaz']];
function turkiyeHaritasi(o) {
  const S = Sahne(400, 230), X = lon => 12 + (lon - 25.6) * 19.5, Y = lat => 18 + (42.3 - lat) * 30.5;
  const kd = P => 'M' + P.map(([a, b]) => X(a).toFixed(1) + ' ' + Y(b).toFixed(1)).join('L') + 'Z';
  S.yazi(60, 22, 'Karadeniz', { b: 13, ek: true, renk: 'mavi' }); S.yazi(70, 214, 'Akdeniz', { b: 13, ek: true, renk: 'mavi' }); S.yazi(20, 150, 'Ege', { b: 12, ek: true, renk: 'mavi' });
  S.yol(kd(TR_ANADOLU), { dolgu: 'yesil', saydam: .12, renk: 'beyaz', k: 1.8 }); S.yol(kd(TR_TRAKYA), { dolgu: 'yesil', saydam: .12, renk: 'beyaz', k: 1.8 });
  S.elips(X(33.4), Y(38.8), 7, 5, { dolgu: 'mavi', saydam: .7, renk: 'mavi', k: 1 }); S.elips(X(42.9), Y(38.6), 10, 6, { dolgu: 'mavi', saydam: .7, renk: 'mavi', k: 1 });
  const bolgeIste = o.bolgeler === true || o.bolge || /bolge/.test(NORM(o.tur || ''));
  if (bolgeIste) BOLGELER.forEach(([ad, la, lo, r]) => { const vurgu = o.bolge && NORM(ad).includes(NORM(o.bolge)); S.elips(X(lo), Y(la), vurgu ? 44 : 30, vurgu ? 24 : 17, { dolgu: r, saydam: vurgu ? .45 : .2, renk: r, k: vurgu ? 2.5 : 1 }); S.yazi(X(lo), Y(la), ad, { b: vurgu ? 14 : 11, renk: r }); });
  const yerler = dizi(o.sehirler || o.yerler || o.iller).map(v => typeof v === 'object' ? v : { ad: v });
  const konum = v => { if (isFinite(+v.enlem) && isFinite(+v.boylam)) return [+v.enlem, +v.boylam]; const k = SEHIR[NORM(v.ad || '').replace(/_/g, ' ')] || SEHIR[NORM(v.ad || '').replace(/[\s_]/g, '')]; return k; };
  const P = yerler.map(v => ({ ad: v.ad, k: konum(v) })).filter(v => v.k);
  if (o.rota || o.yol || /rota|yolculuk|milli_mucadele|kurtulus/.test(NORM(o.tur || ''))) for (let i = 1; i < P.length; i++) S.cizgi(X(P[i - 1].k[1]), Y(P[i - 1].k[0]), X(P[i].k[1]), Y(P[i].k[0]), { renk: 'turuncu', k: 2.4, ok: 'turuncu', kesik: true });
  P.forEach((v, i) => { S.nokta(X(v.k[1]), Y(v.k[0]), { renk: o.rota ? 'turuncu' : SIRA[i % SIRA.length], r: 4 }); S.yazi(X(v.k[1]) + 6, Y(v.k[0]) - 9, (o.rota && P.length > 1 ? (i + 1) + '. ' : '') + v.ad, { b: 12, h: 'start', renk: 'beyaz' }); });
  S.yazi(386, 24, 'K', { b: 14, renk: 'gri' }); S.cizgi(386, 52, 386, 34, { renk: 'gri', ok: 'gri', k: 1.6 });
  const bilinmeyen = yerler.filter(v => !konum(v)).map(v => v.ad); if (bilinmeyen.length) S.yazi(200, 226, 'Haritada bulunamadı: ' + bilinmeyen.join(', '), { b: 10, ek: true, renk: 'gri' });
  return S;
}
function iklimGrafigi(o) { const sic = dizi(o.sicaklik).map(Number), yag = dizi(o.yagis).map(Number); if (sic.length !== 12 && yag.length !== 12) throw new Error('12 aylık "sicaklik" ve/veya "yagis" dizisi ver: {"sicaklik":"5;6;9;...","yagis":"80;70;..."}');
  const S = Sahne(400, 280), x0 = 46, x1 = 354, y0 = 236, y1 = 30, w = (x1 - x0) / 12, ay = ['O', 'Ş', 'M', 'N', 'M', 'H', 'T', 'A', 'E', 'E', 'K', 'A'];
  const ymax = Math.max(100, ...yag.filter(isFinite)) * 1.1, tmin = Math.min(-10, ...sic.filter(isFinite)), tmax = Math.max(30, ...sic.filter(isFinite)), Ty = t => y0 - (t - tmin) / (tmax - tmin) * (y0 - y1);
  S.cizgi(x0, y0, x1, y0, { renk: 'gri', k: 1.5 }); S.cizgi(x0, y0, x0, y1, { renk: 'kirmizi', k: 1.5 }); S.cizgi(x1, y0, x1, y1, { renk: 'mavi', k: 1.5 });
  yag.forEach((v, i) => { if (!isFinite(v)) return; const h = v / ymax * (y0 - y1); S.dikdortgen(x0 + i * w + 3, y0 - h, w - 6, h, { dolgu: 'mavi', saydam: .55, renk: 'mavi', k: 1 }); });
  let d = ''; sic.forEach((t, i) => { if (isFinite(t)) d += (d ? 'L' : 'M') + (x0 + i * w + w / 2) + ' ' + Ty(t).toFixed(1); }); if (d) S.yol(d, { renk: 'kirmizi', k: 3 }); sic.forEach((t, i) => isFinite(t) && S.nokta(x0 + i * w + w / 2, Ty(t), { renk: 'kirmizi', r: 3.5 }));
  ay.forEach((a, i) => S.yazi(x0 + i * w + w / 2, y0 + 14, a, { b: 12, renk: 'gri' }));
  [tmin, 0, tmax].forEach(t => S.yazi(x0 - 6, Ty(t), Math.round(t) + '°', { b: 11, h: 'end', renk: 'kirmizi' })); S.yazi(x1 + 6, y1, Math.round(ymax) + ' mm', { b: 11, h: 'start', renk: 'mavi' });
  const ort = sic.filter(isFinite), top = yag.filter(isFinite); S.yazi(200, 268, (ort.length ? 'Yıllık ort. ' + yuv(ort.reduce((a, b) => a + b, 0) / ort.length, 1) + ' °C' : '') + (top.length ? ' · toplam yağış ' + Math.round(top.reduce((a, b) => a + b, 0)) + ' mm' : ''), { b: 13, ek: true, renk: 'beyaz' });
  return S; }
function nufusPiramidi(o) { const E = dizi(o.erkek).map(Number), K = dizi(o.kadin).map(Number); const G = dizi(o.gruplar || '0-9;10-19;20-29;30-39;40-49;50-59;60-69;70-79;80+'); const n = Math.max(E.length, K.length); if (!n) throw new Error('"erkek" ve "kadin" yüzdelerini ver (gençten yaşlıya): {"erkek":"9;8;8;7;6;5;3;2;1","kadin":"8;8;8;7;6;5;4;2;1"}');
  const S = Sahne(400, 40 + n * 24), cx = 200, mx = Math.max(...E, ...K, 1), sc = 150 / mx;
  for (let i = 0; i < n; i++) { const y = 20 + (n - 1 - i) * 24; if (isFinite(E[i])) S.dikdortgen(cx - 22 - E[i] * sc, y, E[i] * sc, 18, { dolgu: 'mavi', saydam: .6, renk: 'mavi', k: 1 }); if (isFinite(K[i])) S.dikdortgen(cx + 22, y, K[i] * sc, 18, { dolgu: 'mor', saydam: .6, renk: 'mor', k: 1 }); S.yazi(cx, y + 9, G[i] || '', { b: 11, renk: 'gri' }); }
  S.yazi(60, 30 + n * 24 - 6, 'Erkek %', { b: 12, renk: 'mavi' }); S.yazi(340, 30 + n * 24 - 6, 'Kadın %', { b: 12, renk: 'mor' });
  const genc = (E[0] || 0) + (K[0] || 0), yasli = (E[n - 1] || 0) + (K[n - 1] || 0); S.yazi(200, 30 + n * 24 + 4, genc > yasli * 2 ? 'Tabanı geniş: genç ve hızla artan nüfus' : genc < yasli ? 'Tabanı dar: yaşlanan nüfus' : 'Dengeli yapı', { b: 12, ek: true, renk: 'beyaz' });
  return S; }
function mevsimler(o) { const S = Sahne(400, 290), cx = 200, cy = 130; S.elips(cx, cy, 160, 82, { renk: 'gri', k: 1.4 }); S.cember(cx, cy, 24, { dolgu: 'sari', saydam: .9, renk: 'sari' }); S.yazi(cx, cy, 'Güneş', { b: 11, renk: 'tahta' });
  [[360, 130, '21 Haziran', 'Kuzey Yarım Küre’de yaz'], [200, 48, '23 Eylül', 'Ekinoks: gece = gündüz'], [40, 130, '21 Aralık', 'Kuzey Yarım Küre’de kış'], [200, 212, '21 Mart', 'Ekinoks: gece = gündüz']].forEach(([x, y, t, a], i) => {
    S.cember(x, y, 15, { dolgu: 'mavi', saydam: .7, renk: 'mavi' }); const e = 23.5 * D2R; S.cizgi(x + 22 * Math.sin(e), y - 22 * Math.cos(e), x - 22 * Math.sin(e), y + 22 * Math.cos(e), { renk: 'beyaz', k: 1.5 });
    S.yazi(x + (i === 0 ? -6 : i === 2 ? 6 : 0), y + (i === 1 ? -26 : 28), t, { b: 12, h: i === 0 ? 'end' : i === 2 ? 'start' : 'middle', renk: 'sari' }); S.yazi(x + (i === 0 ? -6 : i === 2 ? 6 : 0), y + (i === 1 ? -40 : 42), a, { b: 10, h: i === 0 ? 'end' : i === 2 ? 'start' : 'middle', ek: true, renk: 'gri' }); });
  S.yazi(200, 282, 'Eksen eğikliği 23,5° → mevsimler oluşur', { b: 12, ek: true, renk: 'beyaz' }); return S; }
function enlemBoylam(o) { const S = Sahne(400, 280), cx = 200, cy = 140, r = 110; S.cember(cx, cy, r, { dolgu: 'mavi', saydam: .15, renk: 'beyaz', k: 2 });
  [-60, -30, 0, 30, 60].forEach(la => { const y = cy - r * Math.sin(la * D2R), w = r * Math.cos(la * D2R); S.elips(cx, y, w, w * .16, { renk: la === 0 ? 'kirmizi' : 'gri', k: la === 0 ? 2.2 : 1 }); S.yazi(cx + w + 6, y, la === 0 ? 'Ekvator 0°' : Math.abs(la) + '° ' + (la > 0 ? 'K' : 'G'), { b: 11, h: 'start', renk: la === 0 ? 'kirmizi' : 'gri' }); });
  [0, 30, 60, -30, -60].forEach(lo => S.elips(cx, cy, Math.abs(r * Math.sin(lo * D2R)) || 1, r, { renk: lo === 0 ? 'sari' : 'gri', k: lo === 0 ? 2.2 : 1 })); S.yazi(cx, cy - r - 12, 'Başlangıç meridyeni 0° (Greenwich)', { b: 11, renk: 'sari' });
  if (isFinite(+o.enlem) && isFinite(+o.boylam)) { const la = +o.enlem * D2R, lo = +o.boylam * D2R; const x = cx + r * Math.cos(la) * Math.sin(lo), y = cy - r * Math.sin(la); S.nokta(x, y, { renk: 'turuncu', r: 6 }); S.yazi(x + 8, y - 12, (o.ad || '') + ' ' + o.enlem + '° , ' + o.boylam + '°', { b: 12, h: 'start', renk: 'turuncu' }); }
  S.yazi(200, 272, 'Paraleller doğu-batı, meridyenler kuzey-güney yönlü', { b: 11, ek: true, renk: 'gri' }); return S; }
function yerSekli(o) { const tip = NORM(o.sekil || o.tip || o.tur || ''); const S = Sahne(400, 220);
  const ciz = (d, ad, ac) => { S.yol(d, { dolgu: 'yesil', saydam: .3, renk: 'yesil', k: 2 }); S.yazi(200, 200, ad, { b: 15, renk: 'sari' }); if (ac) S.yazi(200, 18, ac, { b: 11, ek: true, renk: 'gri' }); };
  if (/vadi/.test(tip)) ciz('M10 60 L150 60 L190 170 L210 170 L250 60 L390 60 L390 190 L10 190Z', 'Vadi', 'Akarsuyun aşındırarak açtığı uzun çukur');
  else if (/delta/.test(tip)) { S.dikdortgen(10, 120, 380, 80, { dolgu: 'mavi', saydam: .35, renk: 'mavi', k: 1 }); ciz('M170 20 L230 20 L220 110 L330 170 L70 170 L180 110Z', 'Delta', 'Akarsuyun ağzında biriktirdiği üçgen ova'); S.yol('M200 20 L200 110 L130 165 M200 110 L270 165 M200 110 L200 168', { renk: 'mavi', k: 2 }); }
  else if (/plato/.test(tip)) ciz('M10 190 L60 80 L340 80 L390 190Z', 'Plato', 'Akarsularla yarılmış, yüksek düzlük');
  else if (/kanyon/.test(tip)) ciz('M10 50 L170 50 L172 180 L228 180 L230 50 L390 50 L390 195 L10 195Z', 'Kanyon', 'Yamaçları dik, derin vadi');
  else if (/volkan|yanardag/.test(tip)) { ciz('M20 190 L170 50 L230 50 L380 190Z', 'Volkanik dağ', 'Magmanın yeryüzüne çıkmasıyla oluşur'); S.yol('M200 190 L200 50', { renk: 'turuncu', k: 4 }); S.yazi(200, 34, 'krater', { b: 11, renk: 'turuncu' }); }
  else ciz('M10 190 L120 90 L180 120 L240 40 L310 110 L390 190Z', 'Dağ', 'Çevresine göre yüksek ve engebeli yer şekli');
  return S; }


// ---------- Zıt kavramlar (ilkokul, Maarif: her kavram görselle) ----------
const ZIT = {
  kisa_uzun: ['Kısa', 'Uzun'], uzun_kisa: ['Uzun', 'Kısa'], zayif_sisman: ['Zayıf', 'Şişman'], ince_kalin: ['İnce', 'Kalın'], kalin_ince: ['Kalın', 'İnce'],
  buyuk_kucuk: ['Büyük', 'Küçük'], kucuk_buyuk: ['Küçük', 'Büyük'], agir_hafif: ['Ağır', 'Hafif'], hafif_agir: ['Hafif', 'Ağır'], az_cok: ['Az', 'Çok'], cok_az: ['Çok', 'Az'],
  yuksek_alcak: ['Yüksek', 'Alçak'], alcak_yuksek: ['Alçak', 'Yüksek'], sicak_soguk: ['Sıcak', 'Soğuk'], soguk_sicak: ['Soğuk', 'Sıcak'], dolu_bos: ['Dolu', 'Boş'], bos_dolu: ['Boş', 'Dolu'],
  genis_dar: ['Geniş', 'Dar'], dar_genis: ['Dar', 'Geniş'], uzun_boylu_kisa_boylu: ['Uzun boylu', 'Kısa boylu'], kisa_boylu_uzun_boylu: ['Kısa boylu', 'Uzun boylu'],
  ic_dis: ['İç', 'Dış'], dis_ic: ['Dış', 'İç'], once_sonra: ['Önce', 'Sonra'], yakin_uzak: ['Yakın', 'Uzak'], uzak_yakin: ['Uzak', 'Yakın'] };
function zitCiz(S, ad, cx, by, i) { // by: zemin y; cx: orta
  const r = i ? 'mavi' : 'sari', k = NORM(ad);
  const insan = (x, boy, gov) => { const bas = by - boy; S.cember(x, bas + 12, 12, { renk: r }); S.elips(x, bas + 24 + (boy - 60) * .32, gov, (boy - 60) * .3, { renk: r, dolgu: r, saydam: .25 }); const kal = bas + 24 + (boy - 60) * .62;
    S.cizgi(x - gov * .5, kal, x - gov * .5, by, { renk: r }); S.cizgi(x + gov * .5, kal, x + gov * .5, by, { renk: r }); };
  if (/boylu/.test(k)) insan(cx, /uzun/.test(k) ? 150 : 95, 13);
  else if (/zayif/.test(k)) insan(cx, 130, 9); else if (/sisman/.test(k)) insan(cx, 130, 30);
  else if (/kisa|uzun/.test(k)) { const L = /uzun/.test(k) ? 140 : 55; S.yol(`M${cx - L / 2} ${by - 30}h${L - 14}l14 -7l-14 -7h${-(L - 14)}Z`, { renk: r, dolgu: r, saydam: .3 }); S.yazi(cx, by - 60, /uzun/.test(k) ? 'uzun kalem' : 'kısa kalem', { b: 15, renk: 'gri' }); }
  else if (/ince|kalin/.test(k)) { const h = /kalin/.test(k) ? 70 : 14; S.dikdortgen(cx - 45, by - h, 90, h, { renk: r, dolgu: r, saydam: .3 }); S.yazi(cx, by - h - 14, /kalin/.test(k) ? 'kalın kitap' : 'ince kitap', { b: 15, renk: 'gri' }); }
  else if (/buyuk|kucuk/.test(k)) { const rr = /buyuk/.test(k) ? 55 : 18; S.cember(cx, by - rr, rr, { renk: r, dolgu: r, saydam: .3 }); }
  else if (/agir|hafif/.test(k)) { const ag = /agir/.test(k); S.dikdortgen(cx - 4, by - 100, 8, 100, { renk: 'gri' }); S.cizgi(cx - 55, by - 100 + (ag ? 22 : -22), cx + 55, by - 100 + (ag ? -22 : 22), { renk: 'beyaz', k: 3 });
    S.dikdortgen(cx - 70, by - 100 + (ag ? 22 : -22) - (ag ? 34 : 14), ag ? 30 : 18, ag ? 34 : 14, { renk: r, dolgu: r, saydam: .5 }); S.yazi(cx, by - 155, ag ? 'ağır taraf aşağı iner' : 'hafif taraf yukarı kalkar', { b: 13, renk: 'gri' }); }
  else if (/az|cok/.test(k)) { const n = /cok/.test(k) ? 12 : 3; for (let j = 0; j < n; j++) S.cember(cx - 50 + (j % 4) * 33, by - 18 - Math.floor(j / 4) * 33, 12, { renk: r, dolgu: r, saydam: .4, d: .03 }); }
  else if (/yuksek|alcak/.test(k)) { const h = /yuksek/.test(k) ? 150 : 50; S.dikdortgen(cx - 30, by - h, 60, h, { renk: r, dolgu: r, saydam: .25 }); for (let y = by - h + 12; y < by - 14; y += 24) { S.dikdortgen(cx - 20, y, 14, 12, { renk: r }); S.dikdortgen(cx + 6, y, 14, 12, { renk: r }); } }
  else if (/sicak|soguk/.test(k)) { const sc = /sicak/.test(k); S.dikdortgen(cx - 8, by - 140, 16, 120, { renk: 'beyaz' }); S.cember(cx, by - 14, 16, { renk: sc ? 'kirmizi' : 'mavi', dolgu: sc ? 'kirmizi' : 'mavi', saydam: .8 });
    const h = sc ? 110 : 25; S.dikdortgen(cx - 4, by - 22 - h, 8, h, { renk: sc ? 'kirmizi' : 'mavi', dolgu: sc ? 'kirmizi' : 'mavi', saydam: .8 }); }
  else if (/dolu|bos/.test(k)) { S.yol(`M${cx - 40} ${by - 120}L${cx - 30} ${by}H${cx + 30}L${cx + 40} ${by - 120}`, { renk: 'beyaz' }); if (/dolu/.test(k)) S.yol(`M${cx - 38} ${by - 105}L${cx - 30} ${by}H${cx + 30}L${cx + 38} ${by - 105}Z`, { renk: 'mavi', dolgu: 'mavi', saydam: .5 }); }
  else if (/genis|dar/.test(k)) { const w = /genis/.test(k) ? 120 : 40; S.yol(`M${cx - w / 2} ${by}L${cx - w / 6} ${by - 140}M${cx + w / 2} ${by}L${cx + w / 6} ${by - 140}`, { renk: r, k: 3 }); S.yazi(cx, by - 150, /genis/.test(k) ? 'geniş yol' : 'dar yol', { b: 15, renk: 'gri' }); }
  else if (/ic|dis/.test(k)) { S.dikdortgen(cx - 55, by - 110, 110, 100, { renk: 'beyaz' }); const ic = /^ic/.test(k); S.cember(ic ? cx : cx + 80, by - 40, 14, { renk: r, dolgu: r, saydam: .7 }); S.yazi(cx, by - 124, ic ? 'top kutunun içinde' : 'top kutunun dışında', { b: 14, renk: 'gri' }); }
  else if (/yakin|uzak/.test(k)) { const yk = /yakin/.test(k); S.cember(cx - 60, by - 20, 14, { renk: 'beyaz' }); S.cember(yk ? cx - 20 : cx + 70, by - 20, 14, { renk: r, dolgu: r, saydam: .7 }); }
  else if (/once|sonra/.test(k)) { const on = /once/.test(k); S.cember(cx, by - 70, 42, { renk: r, dolgu: on ? null : 'sari', saydam: .4 }); if (on) S.yazi(cx, by - 70, 'yumurta', { b: 15, renk: 'gri' }); else { S.nokta(cx - 12, by - 80, { renk: 'beyaz' }); S.yol(`M${cx + 30} ${by - 72}l18 4l-18 6`, { renk: 'turuncu' }); S.yazi(cx, by - 130, 'civciv', { b: 15, renk: 'gri' }); } }
  else { S.yazi(cx, by - 70, ad, { b: 26, renk: r }); }
  S.yazi(cx, by + 24, ad, { b: 26, renk: r, kalin: true });
}
function zitKavram(o) {
  let ciftler = [];
  if (o.ciftler) ciftler = dizi(o.ciftler).map(c => Array.isArray(c) ? c : String(c).split(/\s*[-–/]\s*/));
  else if (o.kavramlar) ciftler = [dizi(o.kavramlar)];
  else { const k = NORM(o.cift || o.kavram || o.konu || ''); ciftler = [ZIT[k] || (k ? k.split('_').map(s => s[0].toLocaleUpperCase('tr') + s.slice(1)) : null)].filter(Boolean); }
  ciftler = ciftler.filter(c => c && c.length >= 2).slice(0, 3);
  if (!ciftler.length) throw new Error('çift ver: {"tur":"zit_kavram","cift":"kisa_uzun"} ya da {"ciftler":["kısa-uzun","zayıf-şişman"]}. Hazır çiftler: ' + Object.keys(ZIT).filter((x, i) => i % 2 === 0).join(', '));
  const H = 250, S = Sahne(400, H * ciftler.length);
  ciftler.forEach((c, j) => { const by = H * j + 200; S.cizgi(20, by, 380, by, { renk: 'gri', k: 1.5 }); zitCiz(S, c[0], 110, by, 0); zitCiz(S, c[1], 290, by, 1); S.yazi(200, by - 70, '↔', { b: 30, renk: 'gri' }); });
  return S;
}

// ---------- Yer kabuğu canlandırmaları (coğrafya, fen): dağ oluşumu, deprem ----------
function yerKabugu(o) {
  const tip = /kirilma|deprem|fay/.test(NORM((o.tur || '') + ' ' + (o.olay || o.tip || ''))) ? 'deprem' : 'kivrim';
  const W = 400, H = 280, kok = document.createElement('div'); kok.className = 'cizim';
  kok.innerHTML = `<svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" role="img" aria-label="${tip === 'deprem' ? 'Depremin oluşumu' : 'Kıvrım dağlarının oluşumu'}"></svg><div class="kontrol"><label>Zaman <input type="range" min="0" max="100" step="1" value="${tip === 'deprem' ? 0 : 0}" aria-label="Zaman"></label><button type="button" data-oynat>▶ Oynat</button></div><div class="sonuc" aria-live="polite"></div>`;
  const svg = kok.querySelector('svg'), sl = kok.querySelector('input'), son = kok.querySelector('.sonuc'), btn = kok.querySelector('[data-oynat]');
  const KAT = [R.turuncu, R.sari, '#c9a46a', R.kirmizi];
  const yz = (x, y, t, b = 14, c = R.beyaz) => `<text x="${x}" y="${y}" font-size="${b}" text-anchor="middle" dominant-baseline="middle" class="ek" style="fill:${c}">${esc(t)}</text>`;
  const ok = (x1, y1, x2, y2, c = R.beyaz) => { const a = Math.atan2(y2 - y1, x2 - x1); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="3"/><path d="M${x2} ${y2}L${x2 - 10 * Math.cos(a - .45)} ${y2 - 10 * Math.sin(a - .45)}L${x2 - 10 * Math.cos(a + .45)} ${y2 - 10 * Math.sin(a + .45)}Z" fill="${c}"/>`; };
  function kivrim(t) { // t 0..1
    const L = 55 + 45 * t, Rr = 345 - 45 * t, s = []; const taban = 230, kal = 22;
    const y = (u, i) => taban - i * kal - 95 * t * Math.exp(-(((u - .5) / .17) ** 2)) - 35 * t * Math.exp(-(((u - .2) / .1) ** 2)) - 35 * t * Math.exp(-(((u - .8) / .1) ** 2)) + 25 * t * Math.exp(-(((u - .33) / .07) ** 2)) + 25 * t * Math.exp(-(((u - .67) / .07) ** 2));
    for (let i = 3; i >= 0; i--) { let d = ''; for (let q = 0; q <= 60; q++) { const u = q / 60; d += (q ? 'L' : 'M') + (L + (Rr - L) * u).toFixed(1) + ' ' + y(u, i + 1).toFixed(1); } for (let q = 60; q >= 0; q--) { const u = q / 60; d += 'L' + (L + (Rr - L) * u).toFixed(1) + ' ' + y(u, i).toFixed(1); }
      s.push(`<path d="${d}Z" fill="${KAT[i]}" fill-opacity=".55" stroke="${R.beyaz}" stroke-width="1.2"/>`); }
    s.push(`<rect x="${L - 4}" y="${taban - 4 * kal - 10}" width="0" height="0"/>`);
    s.push(ok(Math.max(4, L - 50), taban - 40, L - 6, taban - 40, R.mavi), ok(Math.min(396, Rr + 50), taban - 40, Rr + 6, taban - 40, R.mavi));
    s.push(yz(Math.max(22, L - 28), taban - 62, 'itme', 13, R.mavi), yz(Math.min(378, Rr + 28), taban - 62, 'itme', 13, R.mavi), yz(200, 262, 'tortul tabakalar (katman katman birikmiş kayaçlar)', 12, R.gri));
    if (t > .6) s.push(yz(200, y(.5, 4) - 16, 'kıvrım dağı', 16, R.sari));
    svg.innerHTML = s.join('');
    son.textContent = t < .05 ? 'Başlangıç: deniz dibinde yatay tortul tabakalar var. Zaman çubuğunu ilerlet.' : t < .6 ? 'Levhalar iki yandan birbirine doğru itiyor. Esnek tabakalar kırılmadan bükülmeye başlıyor.' : 'Milyonlarca yılda tabakalar kıvrılıp yükseldi: kıvrım dağı oluştu. Örnek: Toros ve Kuzey Anadolu Dağları, Alpler, Himalayalar.'; }
  function deprem(t) {
    const s = [], yer = 70, kay = t < .5 ? 0 : Math.min(1, (t - .5) / .15) * 26, bk = t < .5 ? t / .5 : 1; const fx1 = 170, fx2 = 250; // fay: (fx1,yer) -> (fx2,260)
    s.push(`<path d="M10 ${yer}H${fx1}L${fx2} 260H10Z" fill="${R.turuncu}" fill-opacity=".4" stroke="${R.beyaz}" stroke-width="1.5"/>`);
    s.push(`<path d="M${fx1} ${yer + kay}H390V260H${fx2}Z" transform="translate(0 0)" fill="${R.sari}" fill-opacity=".35" stroke="${R.beyaz}" stroke-width="1.5"/>`);
    s.push(`<line x1="${fx1}" y1="${yer}" x2="${fx2}" y2="260" stroke="${R.kirmizi}" stroke-width="3" stroke-dasharray="8 5"/>`, yz(fx2 + 34, 245, 'fay', 14, R.kirmizi));
    const ox = fx1 + (fx2 - fx1) * .55, oy = yer + (260 - yer) * .55; // odak
    if (t < .5) { s.push(ok(60, 170, 60 + 50 * bk + 10, 170, R.mavi), ok(340, 170, 340 - 50 * bk - 10, 170, R.mavi)); s.push(yz(200, 30, 'Gerilme birikiyor ' + '●'.repeat(1 + Math.floor(bk * 4)), 14, R.mavi)); }
    else { const rr = Math.min(1, (t - .5) / .5); for (let j = 0; j < 4; j++) { const r = rr * 240 - j * 45; if (r > 6) s.push(`<circle cx="${ox}" cy="${oy}" r="${r.toFixed(1)}" fill="none" stroke="${R.yesil}" stroke-width="2" opacity="${Math.max(0, 1 - r / 260).toFixed(2)}"/>`); }
      s.push(`<circle cx="${ox}" cy="${oy}" r="7" fill="${R.kirmizi}"/>`, yz(ox - 44, oy, 'odak', 14, R.kirmizi));
      s.push(`<line x1="${ox}" y1="${yer + 2}" x2="${ox}" y2="${oy - 8}" stroke="${R.gri}" stroke-dasharray="4 4"/>`, `<path d="M${ox} ${yer - 2}l-8 -14h16Z" fill="${R.sari}"/>`, yz(ox, yer - 28, 'merkez üssü', 14, R.sari)); }
    svg.innerHTML = `<rect x="0" y="0" width="${W}" height="${yer}" fill="none"/>` + s.join('');
    son.textContent = t < .05 ? 'Yer kabuğunda bir kırık var: fay hattı. Zaman çubuğunu ilerlet.' : t < .5 ? 'Levhalar hareket ettikçe fayın iki yanında gerilme birikir. Kayaçlar bir süre dayanır.' : 'Gerilme dayanılamayacak kadar artınca kayaçlar fay boyunca aniden kayar. Açığa çıkan enerji odaktan dalgalar hâlinde yayılır: deprem. Odağın tam üstündeki yere merkez üssü denir; sarsıntı en çok orada hissedilir.'; }
  const ciz = () => (tip === 'deprem' ? deprem : kivrim)(+sl.value / 100);
  let anim = null; const dur = () => { if (anim) cancelAnimationFrame(anim); anim = null; btn.textContent = '▶ Oynat'; };
  sl.addEventListener('input', () => { dur(); ciz(); });
  btn.addEventListener('click', () => { if (anim) return dur(); if (+sl.value >= 100) sl.value = 0; btn.textContent = '⏸ Durdur'; let t0 = null, v0 = +sl.value; const adim = ts => { if (t0 === null) t0 = ts; const v = v0 + (ts - t0) / (tip === 'deprem' ? 90 : 120); sl.value = Math.min(100, v); ciz(); if (v < 100) anim = requestAnimationFrame(adim); else dur(); }; anim = requestAnimationFrame(adim); });
  if (az) sl.value = 100; ciz();
  return { dom: kok };
}

// ---------- Etkinlikler (tarih ve sözel dersler) ----------
const karistir = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ESIT = (a, b) => NORM(String(a)).replace(/[^a-z0-9]/g, '') === NORM(String(b)).replace(/[^a-z0-9]/g, '');
function bildir(m) { try { G.etkinlikSonucu && G.etkinlikSonucu(m); } catch (e) {} }
function etkKutu(baslik, yon) { const d = document.createElement('div'); d.className = 'cizim etk'; d.innerHTML = (yon ? `<p class="yon">${esc(yon)}</p>` : ''); return d; }
function siralama(o) { const L = dizi(o.olaylar).map(v => typeof v === 'object' ? v : { ad: v }); if (L.length < 3) throw new Error('en az 3 olay ver: {"olaylar":[{"yil":1071,"ad":"Malazgirt"},...]}');
  const dogru = L.slice().sort((a, b) => (+a.yil) - (+b.yil)); const d = etkKutu('', o.yonerge || 'Olayları eskiden yeniye doğru sırayla dokun.'); const sira = [];
  const alan = document.createElement('div'), sec = document.createElement('div'), son = document.createElement('div'); son.className = 'sonuc'; sec.innerHTML = '<b>Senin sıran:</b> ';
  karistir(L).forEach(v => { const b = document.createElement('button'); b.textContent = v.ad; b.onclick = () => { if (b.disabled) return; b.disabled = true; b.classList.add('sec'); sira.push(v); sec.insertAdjacentHTML('beforeend', `<span class="kutu">${sira.length}. ${esc(v.ad)}</span>`);
    if (sira.length === L.length) { let n = 0; sira.forEach((x, i) => { if (x === dogru[i]) n++; }); son.innerHTML = `${n}/${L.length} doğru yerde.<br>Doğru sıra: ` + dogru.map(x => `${esc(x.ad)} (${esc(String(x.yil))})`).join(' → '); bildir(`Kronolojik sıralama: ${n}/${L.length} doğru. Öğrencinin sırası: ${sira.map(x => x.ad).join(' → ')}`); } }; alan.appendChild(b); });
  const yeni = document.createElement('button'); yeni.textContent = 'Baştan'; yeni.onclick = () => { sira.length = 0; sec.innerHTML = '<b>Senin sıran:</b> '; son.textContent = ''; alan.querySelectorAll('button').forEach(b => { b.disabled = false; b.classList.remove('sec'); }); };
  d.append(alan, sec, yeni, son); return { dom: d }; }
function nedenSonuc(o) { const N = dizi(o.nedenler), S = dizi(o.sonuclar); if (!o.olay || !(N.length + S.length)) throw new Error('{"olay":"...","nedenler":["..."],"sonuclar":["..."]} ver');
  const d = etkKutu('', o.yonerge || 'Her kartı seç, sonra "Neden" ya da "Sonuç" kutusuna dokun.'); d.insertAdjacentHTML('beforeend', `<p style="text-align:center"><span class="kutu" style="font-weight:700">${esc(o.olay)}</span></p>`);
  const kartlar = karistir(N.map(t => ({ t, k: 'n' })).concat(S.map(t => ({ t, k: 's' })))); let secili = null, yer = 0, puan = 0;
  const havuz = document.createElement('div'), sut = document.createElement('div'); sut.className = 'sutunlar'; sut.innerHTML = '<div data-k="n"><b>⬅ Nedenler</b><br></div><div data-k="s"><b>Sonuçlar ➡</b><br></div>'; const son = document.createElement('div'); son.className = 'sonuc';
  kartlar.forEach(c => { const b = document.createElement('button'); b.textContent = c.t; b.onclick = () => { havuz.querySelectorAll('button').forEach(x => x.classList.remove('sec')); b.classList.add('sec'); secili = { b, c }; }; havuz.appendChild(b); });
  sut.querySelectorAll('div').forEach(col => col.onclick = () => { if (!secili) return; const ok = secili.c.k === col.dataset.k; secili.b.classList.remove('sec'); secili.b.classList.add(ok ? 'ok' : 'no'); secili.b.disabled = true; col.appendChild(secili.b); if (ok) puan++; yer++; secili = null;
    if (yer === kartlar.length) { son.textContent = `${puan}/${kartlar.length} doğru.`; bildir(`Neden-sonuç etkinliği (${o.olay}): ${puan}/${kartlar.length} doğru.`); } });
  d.append(havuz, sut, son); return { dom: d }; }
function karsilastirma(o) { const B = dizi(o.basliklar), R = Array.isArray(o.satirlar) ? o.satirlar : []; if (B.length < 2 || !R.length) throw new Error('{"basliklar":["Tanzimat","Islahat"],"satirlar":[{"ozellik":"Yıl","degerler":["1839","1856"],"bos":[1]}]} ver');
  const d = etkKutu('', o.yonerge || 'Boş hücreleri doldur, sonra "Kontrol et"e bas.'); const t = document.createElement('table'); t.innerHTML = '<tr><th></th>' + B.map(b => `<th>${esc(b)}</th>`).join('') + '</tr>'; const girdiler = [];
  R.forEach(r => { const tr = document.createElement('tr'); tr.innerHTML = `<th>${esc(r.ozellik || '')}</th>`; const bos = dizi(r.bos).map(Number); (r.degerler || []).forEach((v, i) => { const td = document.createElement('td'); if (bos.includes(i)) { const inp = document.createElement('input'); girdiler.push({ inp, v, td }); td.appendChild(inp); } else td.textContent = v; tr.appendChild(td); }); t.appendChild(tr); });
  const k = document.createElement('button'); k.className = 'ana'; k.textContent = 'Kontrol et'; const son = document.createElement('div'); son.className = 'sonuc';
  k.onclick = () => { let n = 0; girdiler.forEach(g => { const ok = ESIT(g.inp.value, g.v) || (NORM(g.v).length > 4 && NORM(g.inp.value).length > 3 && NORM(g.v).includes(NORM(g.inp.value))); g.td.className = ok ? 'ok' : 'no'; if (!ok) g.td.title = 'Doğrusu: ' + g.v; if (ok) n++; }); son.innerHTML = `${n}/${girdiler.length} doğru.` + (n < girdiler.length ? '<br>Doğrular: ' + girdiler.filter(g => g.td.className === 'no').map(g => esc(g.v)).join(', ') : ''); bildir(`Karşılaştırma tablosu: ${n}/${girdiler.length} doğru.`); };
  d.append(t, k, son); return { dom: d }; }
function dogruYanlis(o) { const L = Array.isArray(o.ifadeler) ? o.ifadeler : []; if (!L.length) throw new Error('{"ifadeler":[{"metin":"...","dogru":true,"aciklama":"..."}]} ver');
  const d = etkKutu('', o.yonerge || 'Her ifade için Doğru ya da Yanlış seç.'); let n = 0, c = 0; const son = document.createElement('div'); son.className = 'sonuc';
  L.forEach((f, i) => { const r = document.createElement('div'); r.style.margin = '6px 0'; r.innerHTML = `<div>${i + 1}. ${esc(f.metin)}</div>`; const ac = document.createElement('div'); ac.style.cssText = 'font-size:14px;color:#cfe3d8';
    ['Doğru', 'Yanlış'].forEach((t, j) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { if (r.dataset.ok) return; const ok = (j === 0) === !!f.dogru; b.classList.add(ok ? 'ok' : 'no'); r.dataset.ok = 1; c++; if (ok) n++; ac.textContent = (ok ? 'Doğru! ' : 'Olmadı. ') + (f.aciklama || ''); if (c === L.length) { son.textContent = `${n}/${L.length} doğru.`; bildir(`Doğru-yanlış: ${n}/${L.length}.`); } }; r.appendChild(b); }); r.appendChild(ac); d.appendChild(r); });
  d.appendChild(son); return { dom: d }; }
function boslukDoldurma(o) { const C = Array.isArray(o.cumleler) ? o.cumleler : (o.metin ? [{ metin: o.metin, cevaplar: dizi(o.cevaplar) }] : []); if (!C.length) throw new Error('{"cumleler":[{"metin":"Malazgirt Savaşı ___ yılında yapıldı.","cevaplar":["1071"]}]} ver');
  const d = etkKutu('', o.yonerge || 'Boşlukları doldur.' + (o.secenekler ? ' Kelimeler: ' + dizi(o.secenekler).join(', ') : '')); const G2 = [];
  C.forEach(c => { const p = document.createElement('p'); const par = String(c.metin).split('___'); const cv = dizi(c.cevaplar); par.forEach((t, i) => { p.appendChild(document.createTextNode(t)); if (i < par.length - 1) { const inp = document.createElement('input'); inp.style.cssText = 'width:9em;display:inline-block;margin:0 4px'; G2.push({ inp, v: cv[i] || '' }); p.appendChild(inp); } }); d.appendChild(p); });
  const k = document.createElement('button'); k.className = 'ana'; k.textContent = 'Kontrol et'; const son = document.createElement('div'); son.className = 'sonuc';
  k.onclick = () => { let n = 0; G2.forEach(g => { const ok = ESIT(g.inp.value, g.v); g.inp.className = ok ? 'ok' : 'no'; if (ok) n++; else g.inp.title = 'Doğrusu: ' + g.v; }); son.innerHTML = `${n}/${G2.length} doğru.` + (n < G2.length ? '<br>Doğrular: ' + G2.map(g => esc(g.v)).join(', ') : ''); bildir(`Boşluk doldurma: ${n}/${G2.length}.`); };
  d.append(k, son); return { dom: d }; }
function test(o) { const Q = Array.isArray(o.sorular) ? o.sorular : []; if (!Q.length) throw new Error('{"sorular":[{"soru":"...","secenekler":["A","B","C","D"],"dogru":0,"aciklama":"..."}]} ver');
  const d = etkKutu('', o.yonerge || 'Kısa test: her soruda bir seçenek seç.'); let n = 0, c = 0; const son = document.createElement('div'); son.className = 'sonuc'; const H = 'ABCDE';
  Q.forEach((q, i) => { const r = document.createElement('div'); r.style.margin = '8px 0'; r.innerHTML = `<div><b>${i + 1}.</b> ${esc(q.soru)}</div>`; const ac = document.createElement('div'); ac.style.cssText = 'font-size:14px;color:#cfe3d8'; const dg = typeof q.dogru === 'number' ? q.dogru : H.indexOf(String(q.dogru).toUpperCase());
    (q.secenekler || []).forEach((t, j) => { const b = document.createElement('button'); b.textContent = H[j] + ') ' + t; b.style.display = 'block'; b.onclick = () => { if (r.dataset.ok) return; r.dataset.ok = 1; c++; const ok = j === dg; b.classList.add(ok ? 'ok' : 'no'); if (!ok) r.querySelectorAll('button')[dg] && r.querySelectorAll('button')[dg].classList.add('ok'); if (ok) n++; ac.textContent = q.aciklama || ''; if (c === Q.length) { son.textContent = `Sonuç: ${n}/${Q.length}`; bildir(`Konu sonu testi: ${n}/${Q.length} doğru.`); } }; r.appendChild(b); }); r.appendChild(ac); d.appendChild(r); });
  d.appendChild(son); return { dom: d }; }
function kavramKartlari(o) { const K = (Array.isArray(o.kartlar) ? o.kartlar : []).map(k => ({ on: k.on || k.kavram || k.soru, arka: k.arka || k.anlam || k.cevap })).filter(k => k.on); if (!K.length) throw new Error('{"kartlar":[{"on":"Misak-ı Millî","arka":"..."}]} ver');
  const A = 'ogr-kartlar', oku = () => { try { return JSON.parse(localStorage.getItem(A) || '{}'); } catch (e) { return {}; } }, yaz = v => { try { localStorage.setItem(A, JSON.stringify(v)); } catch (e) {} };
  const kayit = oku(), simdi = Date.now(), GUN = 864e5; const sira = K.slice().sort((a, b) => ((kayit[a.on] || {}).t || 0) - ((kayit[b.on] || {}).t || 0)); let i = 0, acik = false, bildi = 0;
  const d = etkKutu('', o.yonerge || 'Karta dokun, arkasını gör. Bildiysen "Bildim", bilemediysen "Tekrar" de. Bilemediklerin birkaç gün sonra yeniden çıkar.'); const kart = document.createElement('div'); kart.className = 'kart'; const bil = document.createElement('div'); const son = document.createElement('div'); son.className = 'sonuc';
  const goster = () => { if (i >= sira.length) { kart.textContent = '👏 Bitti!'; bil.innerHTML = ''; son.textContent = `${bildi}/${sira.length} kartı bildin.`; bildir(`Kavram kartları: ${bildi}/${sira.length} bildi.`); return; } acik = false; kart.textContent = sira[i].on; son.textContent = `Kart ${i + 1}/${sira.length}`; };
  kart.onclick = () => { if (i < sira.length) { acik = !acik; kart.textContent = acik ? sira[i].arka : sira[i].on; } };
  const iyi = document.createElement('button'); iyi.textContent = 'Bildim ✓'; const kotu = document.createElement('button'); kotu.textContent = 'Tekrar ↻';
  iyi.onclick = () => { if (i >= sira.length) return; const r = kayit[sira[i].on] || { k: 0 }; r.k = (r.k || 0) + 1; r.t = simdi + Math.min(30, Math.pow(2, r.k)) * GUN; kayit[sira[i].on] = r; yaz(kayit); bildi++; i++; goster(); };
  kotu.onclick = () => { if (i >= sira.length) return; kayit[sira[i].on] = { k: 0, t: simdi + GUN }; yaz(kayit); sira.push(sira[i]); i++; goster(); };
  bil.append(iyi, kotu); d.append(kart, bil, son); goster(); return { dom: d }; }
const TARIH_YER = { otuken:[47.5,102.5], orhun:[47.6,102.8], talas:[42.5,72.2], semerkant:[39.65,66.96], buhara:[39.77,64.42], merv:[37.6,61.8], horasan:[36.3,59.6], dandanakan:[37.5,62.5], bagdat:[33.3,44.4], sam:[33.5,36.3], mekke:[21.4,39.8], medine:[24.5,39.6], kudus:[31.8,35.2], kahire:[30.0,31.2], isfahan:[32.6,51.7], tebriz:[38.1,46.3], malazgirt:[39.1,42.5], miryokefalon:[38.3,30.8], kosedag:[40.0,38.6], konya:[37.9,32.5], kayseri:[38.7,35.5], sogut:[40.0,30.2], bursa:[40.2,29.1], edirne:[41.7,26.6], istanbul:[41.0,29.0], kosova:[42.6,21.0], nigbolu:[43.7,24.9], varna:[43.2,27.9], ankara:[39.9,32.9], mohac:[45.99,18.68], viyana:[48.2,16.4], preveze:[38.95,20.75], mercidabik:[36.6,37.2], ridaniye:[30.1,31.3], caldiran:[39.1,44.0], belgrad:[44.8,20.5], rodos:[36.4,28.2], kirim:[45.0,34.1], karlofca:[45.2,19.9], pasarofca:[44.6,21.2], samsun:[41.3,36.3], amasya:[40.65,35.8], erzurum:[39.9,41.3], sivas:[39.75,37.0], sakarya:[39.6,31.9], inonu:[39.8,30.15], dumlupinar:[38.85,30.0], izmir:[38.4,27.1], canakkale:[40.15,26.4], lozan:[46.5,6.6], ktesifon:[33.1,44.6], kadisiye:[31.9,44.4], hindistan:[22.0,79.0], delhi:[28.6,77.2], gazne:[33.55,68.4], karakurum:[47.2,102.8], ceyhun:[40.0,63.5], seyhun:[42.0,68.0], harzem:[41.5,60.6], hazar:[42.0,51.0], aral:[45.0,60.0], baykal:[53.5,108.0] };
function tarihHaritasi(o) { const yer = dizi(o.yerler || o.sehirler).map(v => typeof v === 'object' ? v : { ad: v });
  const kon = v => (isFinite(+v.enlem) && isFinite(+v.boylam)) ? [+v.enlem, +v.boylam] : TARIH_YER[NORM(v.ad || '').replace(/[^a-z]/g, '')]; const P = yer.map(v => ({ ad: v.ad, k: kon(v) })).filter(v => v.k);
  const bil = yer.filter(v => !kon(v)).map(v => v.ad); if (!P.length) throw new Error('haritada bilinen yer yok; "yerler" ver ya da {ad,enlem,boylam} kullan');
  let la0 = Math.min(...P.map(p => p.k[0])) - 4, la1 = Math.max(...P.map(p => p.k[0])) + 4, lo0 = Math.min(...P.map(p => p.k[1])) - 6, lo1 = Math.max(...P.map(p => p.k[1])) + 6; const S = Sahne(400, 260);
  const X = lo => 20 + (lo - lo0) / (lo1 - lo0) * 360, Y = la => 20 + (la1 - la) / (la1 - la0) * 220;
  for (let g = Math.ceil(lo0 / 10) * 10; g <= lo1; g += 10) { S.cizgi(X(g), 20, X(g), 240, { renk: 'gri', k: .6, kesik: true }); S.yazi(X(g), 252, g + '°D', { b: 9, renk: 'gri' }); }
  for (let g = Math.ceil(la0 / 10) * 10; g <= la1; g += 10) { S.cizgi(20, Y(g), 380, Y(g), { renk: 'gri', k: .6, kesik: true }); S.yazi(14, Y(g), g + '°K', { b: 9, h: 'end', renk: 'gri' }); }
  [['Karadeniz', 43.2, 34.5], ['Akdeniz', 34.5, 20], ['Hazar Denizi', 42, 50.5], ['Aral Gölü', 45, 60], ['Basra Körfezi', 27, 51], ['Kızıldeniz', 21, 38.5]].forEach(([a, la, lo]) => { if (la > la0 && la < la1 && lo > lo0 && lo < lo1) S.yazi(X(lo), Y(la), a, { b: 11, ek: true, renk: 'mavi' }); });
  if (o.rota) for (let i = 1; i < P.length; i++) S.cizgi(X(P[i - 1].k[1]), Y(P[i - 1].k[0]), X(P[i].k[1]), Y(P[i].k[0]), { renk: 'turuncu', k: 2.2, ok: 'turuncu', kesik: true });
  P.forEach((v, i) => { S.nokta(X(v.k[1]), Y(v.k[0]), { renk: o.rota ? 'turuncu' : SIRA[i % SIRA.length], r: 4 }); S.yazi(X(v.k[1]) + 6, Y(v.k[0]) - 8, (o.rota ? (i + 1) + '. ' : '') + v.ad + (v.yil ? ' (' + v.yil + ')' : ''), { b: 11, h: 'start', renk: 'beyaz' }); });
  S.yazi(200, 12, 'Şematik konum haritası', { b: 10, ek: true, renk: 'gri' }); if (bil.length) S.yazi(200, 262, 'Bulunamadı: ' + bil.join(', '), { b: 9, renk: 'gri' }); return S; }

// ---------- Dağıtıcı ----------
function json(v) {
  if (v && typeof v === 'object') return v; let s = String(v || '').trim(); if (!s) return {};
  s = s.replace(/^```(json)?/i, '').replace(/```$/, '').trim(); const a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a >= 0 && b > a) s = s.slice(a, b + 1);
  try { return JSON.parse(s); } catch (e) { /* devam */ }
  try { return JSON.parse(s.replace(/[“”]/g, '"').replace(/'/g, '"').replace(/([{,]\s*)([A-Za-zçğıöşüÇĞİÖŞÜ_][\wçğıöşüÇĞİÖŞÜ]*)\s*:/g, '$1"$2":').replace(/,\s*([}\]])/g, '$1')); } catch (e) { /* devam */ }
  throw new Error('çizim bilgisi okunamadı (JSON biçiminde olmalı)');
}
const NORM = s => String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/ç/g, 'c').replace(/ö/g, 'o').replace(/ğ/g, 'g').replace(/[\s-]+/g, '_');
function uret(o) {
  const tur = NORM(o.tur || o.sekil || o.tip || ''); o.tur_ham = o.tur_ham || o.tur;
  if (/siralama|zaman_tuneli_oyun|kronoloji_oyun/.test(tur)) return siralama(o);
  if (/neden_sonuc|sebep_sonuc/.test(tur)) return nedenSonuc(o);
  if (/karsilastirma/.test(tur)) return karsilastirma(o);
  if (/dogru_yanlis/.test(tur)) return dogruYanlis(o);
  if (/bosluk/.test(tur)) return boslukDoldurma(o);
  if (/^test|mini_test|konu_testi/.test(tur)) return test(o);
  if (/kavram_kart|bilgi_kart|flash/.test(tur)) return kavramKartlari(o);
  if (/tarih_harita|tarihi_harita|turk_tarihi_harita|islam_harita/.test(tur)) return tarihHaritasi(o);
  if (/^(grafik|fonksiyon|egri|parabol|dogrusal)/.test(tur) || (!tur && (o.fonksiyonlar || o.fonksiyon))) return grafik(o);
  if (/nufus_piramidi|piramit_nufus|yas_piramidi/.test(tur)) return nufusPiramidi(o);
  if (/iklim|klimograf|sicaklik_yagis/.test(tur)) return iklimGrafigi(o);
  if (/mevsim/.test(tur)) return mevsimler(o);
  if (/koordinat|analitik|donusum|vektor|sahne/.test(tur)) return koordinat(o);
  if (/acinim/.test(tur)) return acinim(tur + '_' + NORM(o.cisim), o);
  if (/kup|prizma|silindir|koni|kure|piramit|kutu/.test(tur)) return kati(tur, o);
  if (/ucgen/.test(tur)) return ucgen(o);
  if (/kare|dikdortgen|yamuk|paralel_?kenar|eskenar_dortgen|rombus|deltoid|duzgun_cokgen|altigen|besgen|sekizgen/.test(tur)) return dortgen(tur, Object.assign({}, o, { n: /besgen/.test(tur) ? 5 : /altigen/.test(tur) ? 6 : /sekizgen/.test(tur) ? 8 : o.n }));
  if (/^cokgen/.test(tur)) return o.noktalar ? cokgenNoktadan(o) : dortgen('duzgun', o);
  if (/paralel_dogru|kesen/.test(tur)) return paralelKesen(o);
  if (/cember|daire$|^daire|yay$|dilim|kiris|teget/.test(tur) && !/grafik/.test(tur)) return cember(o);
  if (/^aci/.test(tur)) return aci(o);
  if (/sayi_dogrusu|aralik|esitsizlik/.test(tur)) return sayiDogrusu(o);
  if (/kesir/.test(tur)) return kesir(o);
  if (/onluk|basamak|taban_blok/.test(tur)) return onlukTaban(o);
  if (/saat/.test(tur)) return saat(o);
  if (/nesne|sayma|gruplama/.test(tur)) return nesneler(o);
  if (/venn|kume/.test(tur)) return venn(o);
  if (/agac|olasilik/.test(tur)) return agac(o);
  if (/sutun|cubuk|histogram|cizgi_grafik|pasta|daire_grafik|istatistik/.test(tur)) return istatistik(tur, o);
  if (/punnett|caprazlama|mendel|genetik/.test(tur)) return punnett(o);
  if (/^tablo|dizi_tablo/.test(tur)) return tablo(o);
  if (/hareket|x_t|v_t|a_t|konum_zaman|hiz_zaman/.test(tur)) return hareketGrafigi(Object.assign({ grafik: /x_t|konum/.test(tur) ? 'x-t' : /a_t|ivme/.test(tur) ? 'a-t' : 'v-t' }, o));
  if (/kuvvet|serbest_cisim|egik_duzlem/.test(tur)) return kuvvetDiyagrami(Object.assign(/egik/.test(tur) && !o.egim ? { egim: 30 } : {}, o));
  if (/devre/.test(tur)) return devre(o);
  if (/yolculuk|yansima|kirilma|kaldirma|kaldirac|isinma|sivi_basinc|miknatis|manyetik/.test(tur)) return deney(o.deney || tur, o);
  if (/mercek|ayna|isin/.test(tur)) return isinDiyagrami(Object.assign({ alet: o.alet || String(o.tur) }, o));
  if (/dalga/.test(tur)) return dalga(o);
  if (/deney/.test(tur) || deneyAnahtar(tur)) return deney(o.deney || tur, o);
  if (/bohr|atom|elektron/.test(tur)) return bohr(o);
  if (/periyodik/.test(tur)) return periyodik(o);
  if (/lewis|molekul/.test(tur)) return molekul(o);
  if (/denklem|tepkime/.test(tur)) return denklem(o);
  if (/^ph/.test(tur)) return phSkalasi(o);
  if (/lab|beher|erlen|buret|alet/.test(tur)) return lab(o);
  if (/hucre/.test(tur)) return hucre(o);
  if (/mitoz|mayoz|bolunme/.test(tur)) return bolunme(o);
  if (/dna|rna/.test(tur)) return dna(Object.assign({ rna: /rna/.test(tur) }, o));
  if (/besin|zincir/.test(tur)) return besinZinciri(o);
  if (/kalp|sindirim|organ|dolasim|solunum|akciger/.test(tur)) return organ(o);
  if (/zaman_cizelgesi|kronoloji|zaman_seridi/.test(tur)) return zamanCizelgesi(o);
  if (/turkiye|bolgeler|iller_haritasi|milli_mucadele|kurtulus_rota/.test(tur) || (/harita/.test(tur) && (o.sehirler || o.iller || o.bolge || o.bolgeler || o.rota))) return turkiyeHaritasi(o);
  if (/enlem|boylam|paralel_meridyen|kure_cizgi/.test(tur)) return enlemBoylam(o);
  if (/zit|karsit|kavram_cifti/.test(tur)) return zitKavram(o);
  if (/kivrim|dag_olusum|deprem|fay|levha|yer_kabugu|kirilma_dag/.test(tur)) return yerKabugu(o);
  if (/yer_sekli|vadi|delta|plato|kanyon|volkan|yanardag/.test(tur)) return yerSekli(o);
  if (/harita/.test(tur)) return harita(o);
  if (/kavram|zihin/.test(tur)) return kavramHaritasi(o);
  if (/kelime|kart/.test(tur)) return kelimeKartlari(o);
  if (/diyalog|konusma/.test(tur)) return diyalog(o);
  if (/cumle|oge/.test(tur)) return cumleOgeleri(o);
  throw new Error('bilinmeyen çizim türü: "' + (o.tur || '') + '"');
}
function ciz(girdi) {
  stilEkle();
  try {
    const o = json(girdi); const r = uret(o); let kap;
    if (r && r.dom) { kap = r.dom; if (o.baslik) kap.insertAdjacentHTML('afterbegin', `<p class="bas">${esc(o.baslik)}</p>`); }
    else { kap = document.createElement('div'); kap.className = 'cizim'; kap.innerHTML = (o.baslik ? `<p class="bas">${esc(o.baslik)}</p>` : '') + (r.html ? r.html : svgYap(r, o.baslik || o.tur)); }
    return { dom: kap, ozet: 'çizildi: ' + (o.baslik || o.tur || 'şekil') };
  } catch (e) { return { hata: 'Çizilemedi: ' + (e && e.message || 'bilinmeyen hata') + '. JSON\'u düzeltip yeniden dene.' }; }
}
G.Cizim = { ciz, ayristir, DENEYLER: Object.keys(DENEYLER) };
})(window);
