// Elif ile Can'ın Matematik Okulu · hareketli görseller (SVG + CSS animasyon)
const EMO = { 'elma': '🍎', 'havuç': '🥕', 'bilye': '🔵', 'yıldız': '⭐', 'kalem': '✏️' };
const NS = 'http://www.w3.org/2000/svg';
const yuvarla = (n, a, b) => Math.max(a, Math.min(b, Math.round(+n || 0)));
const svg = (w, h, ic) => `<svg viewBox="0 0 ${w} ${h}" role="img" xmlns="${NS}">${ic}</svg>`;

function nesne({ a, b, islem = '+', nesne = 'elma' }) {
  a = yuvarla(a, 0, 20); b = yuvarla(b, 0, 20); const e = EMO[nesne] || '🍎';
  if (islem === '-') {
    b = Math.min(b, a);
    const ogeler = Array.from({ length: a }, (_, i) => `<span class="o" style="animation-delay:${i * 120}ms">${e}${i >= a - b ? `<i class="cik" style="animation-delay:${a * 120 + 500 + (i - a + b) * 250}ms"></i>` : ''}</span>`).join('');
    return { html: `<div class="nes">${ogeler}</div><p class="denk">${a} − ${b} = <b class="gec" style="animation-delay:${a * 120 + 700 + b * 250}ms">${a - b}</b></p>`, ozet: `${a} ${nesne} gösterildi, ${b} tanesi tek tek çıkarıldı; ${a - b} kaldı.` };
  }
  const g1 = Array.from({ length: a }, (_, i) => `<span class="o" style="animation-delay:${i * 120}ms">${e}</span>`).join('');
  const g2 = Array.from({ length: b }, (_, i) => `<span class="o iki" style="animation-delay:${a * 120 + 500 + i * 150}ms">${e}</span>`).join('');
  return { html: `<div class="nes"><div class="grup">${g1}</div><span class="arti">+</span><div class="grup">${g2}</div></div><p class="denk">${a} + ${b} = <b class="gec" style="animation-delay:${a * 120 + b * 150 + 900}ms">${a + b}</b></p>`, ozet: `${a} ${nesne} ve ${b} ${nesne} gösterildi; toplam ${a + b}.` };
}

function sayiDogrusu({ a, b }) {
  a = yuvarla(a, -50, 1000); b = yuvarla(b, -100, 100); const son = a + b;
  let bas = Math.min(a, son), bit = Math.max(a, son);
  const ad = Math.abs(b) <= 10 ? 1 : Math.abs(b) <= 30 ? 2 : Math.abs(b) <= 60 ? 5 : 10;
  bas = Math.floor((bas - ad) / ad) * ad; bit = Math.ceil((bit + ad) / ad) * ad;
  const W = 640, H = 170, px = v => 30 + (v - bas) * (W - 60) / (bit - bas);
  let ic = `<line x1="20" y1="120" x2="${W - 20}" y2="120" class="eks"/>`;
  for (let v = bas; v <= bit; v += ad) ic += `<line x1="${px(v)}" y1="112" x2="${px(v)}" y2="128" class="eks"/><text x="${px(v)}" y="150" class="et${v === a || v === son ? ' vurgu' : ''}">${v}</text>`;
  const adim = Math.abs(b) <= 10 ? 1 : ad, sayi = Math.ceil(Math.abs(b) / adim), yon = Math.sign(b) || 1;
  let v = a;
  for (let i = 0; i < sayi; i++) {
    const n = yon > 0 ? Math.min(v + adim, son) : Math.max(v - adim, son);
    const x1 = px(v), x2 = px(n), yk = 120 - Math.min(70, 26 + Math.abs(x2 - x1) * .35);
    ic += `<path d="M${x1} 118 Q${(x1 + x2) / 2} ${yk} ${x2} 118" class="sek" style="animation-delay:${400 + i * 450}ms"/>`;
    ic += `<text x="${(x1 + x2) / 2}" y="${yk + 8}" class="sekyaz" style="animation-delay:${600 + i * 450}ms">${yon > 0 ? '+' : '−'}${Math.abs(n - v)}</text>`;
    v = n;
  }
  ic += `<circle cx="${px(a)}" cy="120" r="9" class="nokta"/><circle cx="${px(son)}" cy="120" r="9" class="nokta son" style="animation-delay:${400 + sayi * 450}ms"/>`;
  return { html: svg(W, H, ic) + `<p class="denk">${a} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = <b class="gec" style="animation-delay:${500 + sayi * 450}ms">${son}</b></p>`, ozet: `Sayı doğrusunda ${a} noktasından ${b > 0 ? 'ileri' : 'geri'} ${Math.abs(b)} zıplandı, ${son} bulundu.` };
}

function onluk({ a }) {
  a = yuvarla(a, 0, 999); const y = Math.floor(a / 100), o = Math.floor(a / 10) % 10, b = a % 10;
  let d = 0, html = '<div class="blok">';
  const k = (sinif, n) => Array.from({ length: n }, () => `<i class="${sinif}" style="animation-delay:${(d++) * 140}ms"></i>`).join('');
  if (y) html += `<div class="bg"><div class="sira">${k('yuz', y)}</div><span>${y} yüzlük</span></div>`;
  html += `<div class="bg"><div class="sira">${k('on', o)}</div><span>${o} onluk</span></div><div class="bg"><div class="sira">${k('bir', b)}</div><span>${b} birlik</span></div></div>`;
  return { html: html + `<p class="denk">${a} = ${y ? y * 100 + ' + ' : ''}${o * 10} + ${b}</p>`, ozet: `${a} sayısı ${y ? y + ' yüzlük, ' : ''}${o} onluk ve ${b} birlik blokla gösterildi.` };
}

function kesir({ a, b }) {
  b = yuvarla(b, 1, 12); a = yuvarla(a, 0, b); const R = 90, C = 110;
  let ic = '';
  for (let i = 0; i < b; i++) {
    const t0 = 2 * Math.PI * i / b - Math.PI / 2, t1 = 2 * Math.PI * (i + 1) / b - Math.PI / 2;
    const p = b === 1 ? `<circle cx="${C}" cy="${C}" r="${R}"` : `<path d="M${C} ${C} L${C + R * Math.cos(t0)} ${C + R * Math.sin(t0)} A${R} ${R} 0 ${1 / b > .5 ? 1 : 0} 1 ${C + R * Math.cos(t1)} ${C + R * Math.sin(t1)} Z"`;
    ic += `${p} class="dilim${i < a ? ' dolu' : ''}" style="animation-delay:${i < a ? 300 + i * 350 : 0}ms"/>`;
  }
  return { html: svg(220, 220, ic) + `<p class="denk">$\\frac{${a}}{${b}}$ <span class="kucuk">(${b} eş parçanın ${a} tanesi)</span></p>`, ozet: `Pasta ${b} eş dilime bölündü, ${a} dilim boyandı: ${a}/${b}.` };
}

function saat({ a, b }) {
  const h = yuvarla(a, 0, 23) % 12, m = yuvarla(b, 0, 59), C = 110;
  let ic = `<circle cx="${C}" cy="${C}" r="100" class="kadran"/>`;
  for (let i = 1; i <= 12; i++) { const t = i * Math.PI / 6 - Math.PI / 2; ic += `<text x="${C + 80 * Math.cos(t)}" y="${C + 80 * Math.sin(t) + 7}" class="sa">${i}</text>`; }
  for (let i = 0; i < 60; i++) { const t = i * Math.PI / 30, r1 = i % 5 ? 94 : 88; ic += `<line x1="${C + r1 * Math.sin(t)}" y1="${C - r1 * Math.cos(t)}" x2="${C + 99 * Math.sin(t)}" y2="${C - 99 * Math.cos(t)}" class="cizgi"/>`; }
  const ah = h * 30 + m / 2, am = m * 6;
  ic += `<line x1="${C}" y1="${C}" x2="${C}" y2="${C - 50}" class="akol" style="--a:${ah}deg"/><line x1="${C}" y1="${C}" x2="${C}" y2="${C - 76}" class="ukol" style="--a:${am}deg"/><circle cx="${C}" cy="${C}" r="6" class="merkez"/>`;
  return { html: svg(220, 220, ic) + `<p class="denk kucuk">Kısa kol saati, uzun kol dakikayı gösterir.</p>`, ozet: `Analog saat ${h || 12}:${String(m).padStart(2, '0')} gösterecek şekilde döndü.` };
}

function carpim({ a, b, nesne = 'yıldız' }) {
  a = yuvarla(a, 1, 10); b = yuvarla(b, 1, 10); const e = EMO[nesne] || '⭐';
  const satir = Array.from({ length: a }, (_, i) => `<div class="cs" style="animation-delay:${i * 450}ms">${Array.from({ length: b }, () => `<span>${e}</span>`).join('')}<em>${b}</em></div>`).join('');
  return { html: `<div class="carp">${satir}</div><p class="denk">${Array(a).fill(b).join(' + ')} = ${a} × ${b} = <b class="gec" style="animation-delay:${a * 450 + 300}ms">${a * b}</b></p>`, ozet: `${a} sıra, her sırada ${b} ${nesne}: ${a} × ${b} = ${a * b}.` };
}

function grafik({ ifade = 'x*x', a = -5, b = 5 }) {
  if (!/^[\sx0-9+\-*/().,^a-zA-Z]*$/.test(ifade) || /[a-wyzA-Z]/.test(ifade.replace(/Math\.(sin|cos|tan|log|log10|log2|exp|sqrt|abs|pow|PI|E)/g, ''))) return { html: '<p>Bu ifade çizilemedi.</p>', ozet: 'İfade güvenlik nedeniyle çizilmedi; yalnızca x, sayılar, + - * / ( ) ve Math.sin, Math.cos, Math.log, Math.sqrt gibi işlevler kullan.' };
  let f; try { f = new Function('x', 'return ' + ifade.replace(/\^/g, '**')); f(1); } catch (e) { return { html: '<p>Bu ifade çizilemedi.</p>', ozet: 'İfade hatalı: ' + e.message }; }
  a = +a; b = +b; if (!(b > a)) { a = -5; b = 5; }
  const W = 560, H = 360, N = 400, pts = [];
  for (let i = 0; i <= N; i++) { const xv = a + (b - a) * i / N, yv = f(xv); pts.push([xv, Number.isFinite(yv) ? yv : null]); }
  const ys = pts.map(p => p[1]).filter(v => v !== null).sort((p, q) => p - q);
  let y0 = ys[Math.floor(ys.length * .02)] ?? -5, y1 = ys[Math.ceil(ys.length * .98) - 1] ?? 5; if (y1 - y0 < 1) { y0 -= 1; y1 += 1; }
  const pad = (y1 - y0) * .1; y0 -= pad; y1 += pad; y0 = Math.min(y0, 0); y1 = Math.max(y1, 0);
  const px = v => 40 + (v - a) * (W - 60) / (b - a), py = v => H - 30 - (v - y0) * (H - 50) / (y1 - y0);
  let ic = '', d = '', kalem = false;
  const xa = Math.max(a, Math.min(b, 0));
  ic += `<line x1="40" y1="${py(0)}" x2="${W - 20}" y2="${py(0)}" class="eks"/><line x1="${px(xa)}" y1="20" x2="${px(xa)}" y2="${H - 30}" class="eks"/>`;
  const adm = (b - a) <= 12 ? 1 : (b - a) <= 30 ? 5 : 10;
  for (let v = Math.ceil(a / adm) * adm; v <= b; v += adm) if (v) ic += `<text x="${px(v)}" y="${py(0) + 18}" class="et kucuk">${v}</text>`;
  ic += `<text x="${W - 16}" y="${py(0) - 6}" class="et">x</text><text x="${px(xa) + 12}" y="28" class="et">y</text>`;
  for (const [xv, yv] of pts) { if (yv === null || yv < y0 - (y1 - y0) || yv > y1 + (y1 - y0)) { kalem = false; continue; } d += (kalem ? 'L' : 'M') + px(xv).toFixed(1) + ' ' + py(yv).toFixed(1); kalem = true; }
  ic += `<path d="${d}" class="egri" pathLength="1"/>`;
  return { html: svg(W, H, ic) + `<p class="denk">$y=${ifade.replace(/Math\./g, '\\').replace(/\*\*/g, '^').replace(/\*/g, '\\cdot ')}$</p>`, ozet: `y = ${ifade} grafiği x ∈ [${a}, ${b}] aralığında çizildi.` };
}

const TUR = { nesne, sayi_dogrusu: sayiDogrusu, onluk, kesir, saat, carpim, grafik };
export function sekilGoster(kutu, p) {
  const fn = TUR[p.tur]; if (!fn) return 'Bilinmeyen görsel türü.';
  const r = fn(p);
  kutu.innerHTML = `<div class="gorsel g-${p.tur}">${r.html}${p.aciklama ? `<p class="acik"></p>` : ''}</div>`;
  if (p.aciklama) kutu.querySelector('.acik').textContent = p.aciklama;
  kutu.hidden = false;
  return r.ozet + ' Görsel ekranda hareketli olarak oynuyor.';
}
