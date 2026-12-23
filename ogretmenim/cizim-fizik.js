/* MSG Benim Öğretmenim · Ek çizimler 1: ortak yardımcılar + fizik
 * cizim.js'ten sonra yüklenir. Tüm çizimler bu site için özgün olarak hazırlanmıştır.
 * Hareketler yavaş ve yumuşaktır; "hareketi azalt" ayarında çizimler durağan, son hâliyle gösterilir. */
(function (G) {
'use strict';
const C = G.Cizim; if (!C || !C.kaydet) return;
const { R, SIRA, renk, az, esc, sayi, yuv, dizi, sinirla, D2R, Sahne, svgYap } = C.ic;

// ---------- Ortak yardımcılar (diğer ek dosyalar da kullanır) ----------
const nokta2 = (cx, cy, r, a) => [+(cx + r * Math.cos(a * D2R)).toFixed(2), +(cy - r * Math.sin(a * D2R)).toFixed(2)]; // a: derece, matematik yönü (yukarı 90°)
function yayYolu(cx, cy, r, a1, a2) { const [x1, y1] = nokta2(cx, cy, r, a1), [x2, y2] = nokta2(cx, cy, r, a2), b = Math.abs(a2 - a1) > 180 ? 1 : 0, s = a2 > a1 ? 0 : 1; return `M${x1} ${y1}A${r} ${r} 0 ${b} ${s} ${x2} ${y2}`; }
function aciYayi(S, cx, cy, r, a1, a2, et, rk = 'sari') { S.yol(yayYolu(cx, cy, r, a1, a2), { renk: rk, k: 2 }); const [tx, ty] = nokta2(cx, cy, r + 17, (a1 + a2) / 2); S.yazi(tx, ty, et, { b: 16, renk: rk, ek: true }); }
function adim(maks) { const ham = maks / 5, us = 10 ** Math.floor(Math.log10(ham || 1)), k = ham / us; return (k < 1.5 ? 1 : k < 3.5 ? 2 : k < 7.5 ? 5 : 10) * us; }
// Eksen takımı: o = {x0,y0,w,h,xmin,xmax,ymin,ymax,xad,yad,xadim,yadim,xet:[..], yet:[..]}
function eksen(S, o) {
  const xmin = o.xmin || 0, ymin = o.ymin || 0, xmax = o.xmax, ymax = o.ymax;
  const X = v => +(o.x0 + (v - xmin) / (xmax - xmin) * o.w).toFixed(2), Y = v => +(o.y0 - (v - ymin) / (ymax - ymin) * o.h).toFixed(2);
  const sx = o.xadim || adim(xmax - xmin), sy = o.yadim || adim(ymax - ymin), y0 = Y(Math.max(ymin, Math.min(0, ymax))), x0 = X(Math.max(xmin, Math.min(0, xmax)));
  for (let v = Math.ceil(ymin / sy) * sy; v <= ymax + 1e-9; v += sy) if (Math.abs(v) > 1e-9 || o.sifir) { S.ekle(`<line x1="${o.x0}" y1="${Y(v)}" x2="${o.x0 + o.w}" y2="${Y(v)}" stroke="${R.soluk}" stroke-width="1"/>`); if (!o.yet) S.yazi(o.x0 - 6, Y(v), yuv(v), { b: 13, h: 'end', ek: true, renk: 'gri' }); }
  for (let v = Math.ceil(xmin / sx) * sx; v <= xmax + 1e-9; v += sx) if (Math.abs(v) > 1e-9 || o.sifir) { S.ekle(`<line x1="${X(v)}" y1="${o.y0}" x2="${X(v)}" y2="${o.y0 - o.h}" stroke="${R.soluk}" stroke-width="1"/>`); if (!o.xet) S.yazi(X(v), y0 + 13, yuv(v), { b: 13, ek: true, renk: 'gri' }); }
  (o.xet || []).forEach(([v, t]) => S.yazi(X(v), o.y0 + 13, t, { b: 13, ek: true, renk: 'gri' }));
  (o.yet || []).forEach(([v, t]) => S.yazi(o.x0 - 6, Y(v), t, { b: 13, h: 'end', ek: true, renk: 'gri' }));
  S.cizgi(o.x0, y0, o.x0 + o.w + 12, y0, { renk: 'beyaz', ok: 'beyaz', k: 2 }); S.cizgi(x0, o.y0 + 4, x0, o.y0 - o.h - 12, { renk: 'beyaz', ok: 'beyaz', k: 2 });
  S.yazi(o.x0 + o.w + 8, y0 + 26, o.xad || 'x', { b: 15, h: 'end', ek: true, renk: 'mavi' }); S.yazi(x0 + 8, o.y0 - o.h - 16, o.yad || 'y', { b: 15, h: 'start', ek: true, renk: 'mavi' });
  return { X, Y };
}
const kirik = (P, X, Y) => 'M' + P.map(([a, b]) => X(a) + ' ' + Y(b)).join('L');
// Tekrar düğmeli kap: SMIL animasyonlarını baştan oynatır
function tekrarli(S, baslik, etiket) {
  const kap = document.createElement('div'); kap.className = 'cizim'; kap.innerHTML = svgYap(S, baslik);
  if (!az) { const b = document.createElement('button'); b.type = 'button'; b.className = 'tekrar'; b.textContent = etiket || '↻ Yeniden oynat'; b.onclick = () => { const s = kap.querySelector('svg'); try { s.setCurrentTime(0); s.unpauseAnimations(); } catch (e) { /* eski tarayıcı */ } }; kap.append(b); }
  return { dom: kap };
}
// Taşıt çizimleri: sağa bakar, (0,0) tekerleklerin yere değdiği orta nokta
function tasit(tip, c) {
  const t = String(tip || 'araba').toLocaleLowerCase('tr'), k = `stroke="${R.beyaz}" stroke-width="1.6"`, tek = (x, r = 5, y) => `<circle cx="${x}" cy="${y === undefined ? -r : y}" r="${r}" fill="#203029" ${k}/><circle cx="${x}" cy="${y === undefined ? -r : y}" r="1.6" fill="${R.beyaz}"/>`;
  const cam = 'fill="#CFE6FF" fill-opacity=".75"';
  if (/kamyon|tır|tir/.test(t)) return `<rect x="-26" y="-27" width="34" height="20" rx="2" fill="${c}" fill-opacity=".85" ${k}/><path d="M9 -7V-22H17L23 -15V-7Z" fill="${c}" ${k}/><path d="M12 -20H16L20 -15H12Z" ${cam}/>` + tek(-17) + tek(-5) + tek(16);
  if (/otob/.test(t)) return `<rect x="-27" y="-26" width="54" height="20" rx="4" fill="${c}" fill-opacity=".9" ${k}/>` + [-22, -12, -2, 8].map(x => `<rect x="${x}" y="-23" width="7" height="7" rx="1" ${cam}/>`).join('') + `<path d="M18 -23H24V-14H18Z" ${cam}/>` + tek(-16) + tek(16);
  if (/tren|lokomotif/.test(t)) return `<rect x="-30" y="-24" width="40" height="17" rx="2" fill="${c}" fill-opacity=".9" ${k}/><path d="M10 -24H18L26 -12V-7H10Z" fill="${c}" ${k}/><rect x="-24" y="-31" width="6" height="7" fill="${c}" ${k}/>` + [-22, -14, -6].map(x => `<rect x="${x}" y="-21" width="6" height="6" ${cam}/>`).join('') + tek(-20, 4) + tek(-8, 4) + tek(4, 4) + tek(17, 4);
  if (/bisiklet/.test(t)) return tek(-12, 8) + tek(12, 8) + `<path d="M-12 -8L-3 -8L5 -19L-6 -19ZM-3 -8L-7 -23M5 -19L12 -8M5 -19L6 -24" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="-4" cy="-40" r="4.5" fill="${R.beyaz}"/><path d="M-5 -35L-7 -24M-5 -33L5 -24M-7 -24L-1 -15L-3 -8" fill="none" stroke="${R.beyaz}" stroke-width="2.4" stroke-linecap="round"/>`;
  if (/yaya|insan|kisi|kişi|yuru|yürü|kosu|koşu/.test(t)) return `<circle cx="0" cy="-34" r="5" fill="${c}"/><path d="M0 -29V-14M0 -14L-6 0M0 -14L6 0M0 -25L-7 -18M0 -25L7 -19" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
  if (/uçak|ucak/.test(t)) return `<path d="M-28 -14Q-28 -20 -20 -20H18Q28 -18 30 -14Q28 -10 18 -9H-20Q-28 -9 -28 -14Z" fill="${c}" ${k}/><path d="M-4 -14L-14 2H-8L8 -14ZM-4 -16L-12 -28H-7L6 -16ZM-22 -19L-28 -30H-23L-14 -19Z" fill="${c}" fill-opacity=".8" ${k}/>` + [4, 10, 16].map(x => `<circle cx="${x}" cy="-15" r="1.8" ${cam}/>`).join('');
  if (/gemi|vapur|feribot|tekne/.test(t)) return `<path d="M-30 -12H30L22 0H-22Z" fill="${c}" ${k}/><rect x="-14" y="-22" width="26" height="10" fill="${R.beyaz}" fill-opacity=".85" ${k}/><rect x="2" y="-31" width="6" height="9" fill="${c}" ${k}/>` + [-10, -4].map(x => `<rect x="${x}" y="-19" width="4" height="4" fill="#5E8FC7"/>`).join('');
  return `<path d="M-23 -7V-14Q-22 -16 -18 -16H-11L-5 -23H8L15 -16H20Q23 -15 23 -11V-7Z" fill="${c}" fill-opacity=".92" ${k}/><path d="M-3 -21H2V-16.5H-8ZM4.5 -21H7.5L12 -16.5H4.5Z" ${cam}/>` + tek(-12) + tek(13);
}
const TASIT_AD = t => { t = String(t || 'araba').toLocaleLowerCase('tr'); return /kamyon/.test(t) ? 'Kamyon' : /otob/.test(t) ? 'Otobüs' : /tren/.test(t) ? 'Tren' : /bisiklet/.test(t) ? 'Bisikletli' : /yaya|insan|yuru|yürü/.test(t) ? 'Yaya' : /koş|kos/.test(t) ? 'Koşucu' : /uçak|ucak/.test(t) ? 'Uçak' : /gemi|vapur/.test(t) ? 'Gemi' : /tekne/.test(t) ? 'Tekne' : 'Araba'; };
C.ek = { nokta2, yayYolu, aciYayi, adim, eksen, kirik, tekrarli, tasit };

// ---------- 1. Hareket sahnesi: iki şehir arası yol, taşıtlar, karşılaşma / yetişme / gidiş-dönüş / ortalama hız ----------
function hareketSahnesi(o) {
  const sehir = dizi(o.sehirler || o.yerler || 'A;B'), A = sehir[0] || 'A', B = sehir[1] || 'B';
  const L = Math.max(1, sayi(o.mesafe || o.yol, 120)), mBirim = o.birim === 'm' ? 'm' : 'km', hBirim = mBirim === 'm' ? 'm/s' : 'km/sa', tBirim = mBirim === 'm' ? 's' : 'saat';
  let T = (Array.isArray(o.araclar) ? o.araclar : dizi(o.araclar || 'araba')).slice(0, 3).map((a, i) => typeof a === 'string' ? { arac: a } : a);
  const soru = String(o.soru || o.durum || '').toLocaleLowerCase('tr');
  if (T.length === 1 && /karşı|karsi/.test(soru)) T.push({ arac: 'kamyon', hiz: 60 });
  T = T.map((a, i) => {
    let yon = /sol|geri|b_den|b'den/.test(String(a.yon || '')) ? -1 : /sag|sağ|ileri/.test(String(a.yon || '')) ? 1 : (i === 1 && !/yetiş|yetis|aynı|ayni/.test(soru) ? -1 : 1);
    const bas = sayi(a.bas !== undefined ? a.bas : a.konum, yon < 0 ? L : 0);
    return { tip: a.arac || a.tip || a.tur || 'araba', ad: a.ad || TASIT_AD(a.arac || a.tip), v: Math.max(.01, sayi(a.hiz, i ? 60 : 80)), yon, bas: sinirla(bas, 0, L), gec: Math.max(0, sayi(a.gecikme || a.sonra, 0)), donus: !!(a.donus || /gidiş|gidis|dönüş|donus/.test(soru) && i === 0), vd: sayi(a.donus_hiz, NaN), bol: Array.isArray(a.bolumler) ? a.bolumler : i === 0 && Array.isArray(o.bolumler) ? o.bolumler : null, renk: renk(a.renk, i) };
  });
  // her taşıt için zaman–konum kırık çizgisi
  T.forEach(a => {
    const K = [[0, a.bas]]; let t = a.gec, x = a.bas; if (t) K.push([t, x]);
    if (a.bol) a.bol.slice(0, 5).forEach(b => { const d = Math.max(0, sayi(b.mesafe, L / a.bol.length)), v = Math.max(.01, sayi(b.hiz, a.v)); t += d / v; x = sinirla(x + a.yon * d, 0, L); K.push([t, x]); });
    else { const hedef = a.yon > 0 ? L : 0; t += Math.abs(hedef - x) / a.v; K.push([t, hedef]); if (a.donus) { const vd = isFinite(a.vd) ? a.vd : a.v; t += Math.abs(hedef - a.bas) / vd; K.push([t, a.bas]); } }
    a.K = K;
  });
  const konum = (a, t) => { const K = a.K; if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [t1, x1] = K[i - 1], [t2, x2] = K[i]; return t2 > t1 ? x1 + (x2 - x1) * (t - t1) / (t2 - t1) : x2; } return K[K.length - 1][1]; };
  let tBul = null, xBul = null;
  if (T.length >= 2) { const kir = [...new Set(T[0].K.concat(T[1].K).map(k => k[0]))].sort((p, q) => p - q), f = t => konum(T[0], t) - konum(T[1], t);
    for (let i = 0; i < kir.length - 1 && tBul === null; i++) { const a = kir[i], b = kir[i + 1], fa = f(a), fb = f(b); if (Math.abs(fa) < 1e-9 && a > 0) tBul = a; else if (fa * fb < 0 || (Math.abs(fb) < 1e-9 && b > 0)) tBul = Math.abs(fb) < 1e-9 ? b : a + (b - a) * fa / (fa - fb); }
    if (tBul !== null) xBul = konum(T[0], tBul); }
  const tSon = tBul !== null ? tBul : Math.max(...T.map(a => a.K[a.K.length - 1][0]));
  // sahne
  const ucak = T.some(a => /uçak|ucak/.test(a.tip)), gemi = T.every(a => /gemi|vapur|tekne/.test(a.tip)), ray = T.every(a => /tren/.test(a.tip));
  const XL = 50, XR = 350, px = x => +(XL + x / L * (XR - XL)).toFixed(2), S = Sahne(400, 286);
  S.cizgi(XL, 26, XR, 26, { renk: 'mavi', k: 2 }); S.ekle(`<line x1="${XL}" y1="26" x2="${XR}" y2="26" stroke="${R.mavi}" stroke-width="2" marker-end="url(#okmavi)" marker-start="url(#okmavi)"/>`);
  S.yazi(200, 13, yuv(L) + ' ' + mBirim, { b: 17, renk: 'mavi', kalin: true, ek: true });
  const bina = (cx, ad) => { S.ekle(`<g opacity=".9"><rect x="${cx - 22}" y="66" width="12" height="34" fill="${R.gri}"/><rect x="${cx - 8}" y="54" width="14" height="46" fill="${R.beyaz}" fill-opacity=".55"/><rect x="${cx + 8}" y="72" width="13" height="28" fill="${R.gri}"/>${[60, 70, 80, 90].map(y => `<rect x="${cx - 5}" y="${y}" width="3" height="4" fill="${R.sari}" opacity=".8"/><rect x="${cx + 1}" y="${y}" width="3" height="4" fill="${R.sari}" opacity=".8"/>`).join('')}</g>`); S.yazi(cx, 44, ad, { b: 20, renk: 'sari', kalin: true }); };
  bina(XL, A); bina(XR, B);
  if (gemi) S.ekle(`<rect x="20" y="108" width="360" height="62" fill="#5E8FC7" fill-opacity=".28"/><path d="M20 140q10-5 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0" fill="none" stroke="${R.mavi}" stroke-width="1.5" class="an-nabiz"/>`);
  else if (ray) S.ekle([138, 164].map(y => Array.from({ length: 31 }, (_, i) => `<rect x="${24 + i * 11.6}" y="${y - 1}" width="4" height="7" fill="${R.gri}"/>`).join('') + `<line x1="20" y1="${y}" x2="380" y2="${y}" stroke="${R.beyaz}" stroke-width="2"/><line x1="20" y1="${y + 5}" x2="380" y2="${y + 5}" stroke="${R.beyaz}" stroke-width="2"/>`).join(''));
  else S.ekle(`<rect x="20" y="108" width="360" height="62" rx="4" fill="#3B4A44"/><line x1="20" y1="140" x2="380" y2="140" stroke="${R.sari}" stroke-width="2" stroke-dasharray="12 10"/><line x1="20" y1="110" x2="380" y2="110" stroke="${R.beyaz}" stroke-width="1.5"/><line x1="20" y1="168" x2="380" y2="168" stroke="${R.beyaz}" stroke-width="1.5"/>`);
  [XL, XR].forEach(x => S.ekle(`<line x1="${x}" y1="102" x2="${x}" y2="176" stroke="${R.sari}" stroke-width="2"/>`));
  // bölüm sınırları (ortalama hız)
  if (T[0].bol) { let x = T[0].bas; T[0].bol.slice(0, 5).forEach((b, i) => { const d = sayi(b.mesafe, L / T[0].bol.length), x2 = sinirla(x + T[0].yon * d, 0, L); S.ekle(`<line x1="${px(x2)}" y1="104" x2="${px(x2)}" y2="174" stroke="${R.turuncu}" stroke-width="1.6" stroke-dasharray="4 4"/>`); S.yazi((px(x) + px(x2)) / 2, 96, yuv(d) + ' ' + mBirim + ' · ' + yuv(sayi(b.hiz, T[0].v)) + ' ' + hBirim, { b: 12.5, renk: 'turuncu', ek: true }); x = x2; }); }
  // taşıtlar ve animasyon
  const sure = az ? 0 : sinirla(3 + tSon * 1.2, 4, 9), bas = 0.8;
  T.forEach((a, i) => {
    const hava = /uçak|ucak/.test(a.tip), y = hava ? 84 : (i % 2 ? 164 : 138);
    const Kk = a.K.filter(k => k[0] <= tSon + 1e-9); if (Kk[Kk.length - 1][0] < tSon - 1e-9) Kk.push([tSon, konum(a, tSon)]); else if (Kk[Kk.length - 1][0] < tSon + 1e-9 && tBul !== null) Kk[Kk.length - 1] = [tSon, konum(a, tSon)];
    if (tBul !== null && Kk[Kk.length - 1][0] < tSon) Kk.push([tSon, konum(a, tSon)]);
    const son = konum(a, tSon); let yonAni = a.yon, ic;
    if (az) { const sonYon = Kk.length > 1 && Kk[Kk.length - 1][1] !== Kk[Kk.length - 2][1] ? Math.sign(Kk[Kk.length - 1][1] - Kk[Kk.length - 2][1]) : a.yon; ic = `<g transform="translate(${px(son)} ${y})"><g transform="scale(${sonYon} 1)">${tasit(a.tip, a.renk)}</g></g>`; }
    else {
      const kt = Kk.map(k => +(k[0] / tSon).toFixed(4)); kt[0] = 0; kt[kt.length - 1] = 1; for (let j = 1; j < kt.length; j++) if (kt[j] < kt[j - 1]) kt[j] = kt[j - 1];
      const deger = Kk.map(k => px(k[1]) + ' ' + y).join(';');
      const yonlar = Kk.map((k, j) => j < Kk.length - 1 ? (Kk[j + 1][1] === k[1] ? null : Math.sign(Kk[j + 1][1] - k[1])) : null); let onceki = a.yon; const yv = yonlar.map(v => (onceki = v === null ? onceki : v));
      ic = `<g transform="translate(${px(a.bas)} ${y})"><animateTransform attributeName="transform" type="translate" values="${deger}" keyTimes="${kt.join(';')}" dur="${sure}s" begin="${bas}s" fill="freeze" calcMode="linear"/><g transform="scale(${yv[0]} 1)"><animateTransform attributeName="transform" type="scale" values="${yv.map(v => v + ' 1').join(';')}" keyTimes="${kt.join(';')}" dur="${sure}s" begin="${bas}s" fill="freeze" calcMode="discrete"/>${tasit(a.tip, a.renk)}</g></g>`;
      yonAni = yv[0];
    }
    S.ekle(ic);
    const ok = a.yon > 0 ? '→' : '←', gec = a.gec ? ` · ${yuv(a.gec)} ${tBirim} sonra` : '';
    S.yazi(200, 190 + i * 21, `${a.ad}: ${yuv(a.v)} ${hBirim} ${ok}${a.donus && isFinite(a.vd) ? ' (dönüş ' + yuv(a.vd) + ' ' + hBirim + ')' : ''}${gec}`, { b: 15.5, renk: SIRA[i % SIRA.length] === undefined ? 'beyaz' : null, ek: true });
    S.ekle(`<rect x="70" y="${184 + i * 21}" width="10" height="10" rx="2" fill="${a.renk}"/>`);
  });
  // sonuç
  const sonY = 190 + T.length * 21 + 6, satir = [];
  const gor = (attr) => az ? '' : `<animate attributeName="opacity" from="0" to="1" begin="${(bas + sure).toFixed(2)}s" dur="0.6s" fill="freeze"/>`;
  if (tBul !== null) {
    const mx = px(xBul);
    S.ekle(`<g opacity="${az ? 1 : 0}">${gor()}<line x1="${mx}" y1="102" x2="${mx}" y2="176" stroke="${R.yesil}" stroke-width="2.4" stroke-dasharray="5 4"/><path d="M${mx} 102V84L${mx + 16} 89L${mx} 94" fill="${R.yesil}" stroke="${R.yesil}" stroke-width="1.5"/><circle cx="${mx}" cy="139" r="6" fill="none" stroke="${R.yesil}" stroke-width="2.5"/></g>`);
    const a1 = T[0], a2 = T[1], zit = a1.yon !== a2.yon;
    if (zit && !a1.gec && !a2.gec && !a1.bol) satir.push(`t = ${yuv(Math.abs(a2.bas - a1.bas))} ÷ (${yuv(a1.v)} + ${yuv(a2.v)}) = ${yuv(tBul)} ${tBirim} sonra karşılaşırlar`);
    else if (!zit && !a1.bol) { const ara = Math.abs(konum(a1, Math.max(a1.gec, a2.gec)) - konum(a2, Math.max(a1.gec, a2.gec))); satir.push(`Aradaki fark ${yuv(ara)} ${mBirim}, yaklaşma hızı ${yuv(Math.abs(a1.v - a2.v))} ${hBirim} → ${yuv(tBul)} ${tBirim} sonra yetişir`); }
    else satir.push(`${yuv(tBul)} ${tBirim} sonra aynı noktadalar`);
    satir.push(`Buluşma: ${A}'dan ${yuv(xBul)} ${mBirim}, ${B}'dan ${yuv(L - xBul)} ${mBirim} uzakta`);
  } else if (T[0].donus) {
    const a = T[0], d = Math.abs((a.yon > 0 ? L : 0) - a.bas), vd = isFinite(a.vd) ? a.vd : a.v, t1 = d / a.v, t2 = d / vd;
    satir.push(`Gidiş ${yuv(t1)} ${tBirim} + dönüş ${yuv(t2)} ${tBirim} = ${yuv(t1 + t2)} ${tBirim}`);
    satir.push(`Ortalama sürat = toplam yol ÷ toplam süre = ${yuv(2 * d)} ÷ ${yuv(t1 + t2)} = ${yuv(2 * d / (t1 + t2))} ${hBirim}`);
    satir.push('Başladığı yere döndüğü için yer değiştirme 0, ortalama hız (vektör) 0');
  } else if (T[0].bol) {
    const a = T[0], top = a.bol.reduce((s, b) => s + sayi(b.mesafe, L / a.bol.length), 0), sure2 = a.K[a.K.length - 1][0] - a.gec;
    satir.push(`Toplam yol ${yuv(top)} ${mBirim}, toplam süre ${yuv(sure2)} ${tBirim}`); satir.push(`Ortalama hız = ${yuv(top)} ÷ ${yuv(sure2)} = ${yuv(top / sure2)} ${hBirim}`);
  } else T.forEach(a => { const d = Math.abs(a.K[a.K.length - 1][1] - a.bas); satir.push(`${a.ad}: t = yol ÷ hız = ${yuv(d)} ÷ ${yuv(a.v)} = ${yuv(d / a.v)} ${tBirim}`); });
  S.ekle(`<g opacity="${az ? 1 : 0}">${gor()}${satir.map((s, i) => `<text x="200" y="${sonY + i * 20}" font-size="${s.length > 52 ? 13.5 : 15}" text-anchor="middle" dominant-baseline="middle" class="ek" style="fill:${R.yesil};font-weight:600">${esc(s)}</text>`).join('')}</g>`);
  S.H = sonY + satir.length * 20 + 4;
  return tekrarli(S, o.baslik || 'Hareket sahnesi');
}
C.kaydet(/hareket_sahne|karsilasma|yetisme|gidis_donus|ortalama_hiz|yol_problemi|hareket_problemi|tasit/, hareketSahnesi);

// ---------- 2. Işık ----------
const KIRICILIK = { hava: 1, boşluk: 1, bosluk: 1, su: 1.33, cam: 1.5, elmas: 2.42, yag: 1.47, yağ: 1.47, alkol: 1.36, buz: 1.31 };
const nBul = (ad, n, d) => sayi(n, KIRICILIK[String(ad || '').toLocaleLowerCase('tr')] || d);
function isinCiz(S, x1, y1, x2, y2, rk = 'sari', k = 2.6) { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; S.cizgi(x1, y1, mx, my, { renk: rk, ok: rk, k }); S.cizgi(mx, my, x2, y2, { renk: rk, k }); }
function yansima(o) {
  const S = Sahne(400, 260), cx = 200, cy = 200, th = sinirla(sayi(o.gelme || o.aci, 40), 0, 85), Lr = 150, puruz = /pürüz|puruz|daginik|dağınık/.test(String(o.yuzey || o.tur_ham || ''));
  if (puruz) {
    S.yol('M40 200' + Array.from({ length: 16 }, (_, i) => `l10 ${i % 2 ? 8 : -8}l10 ${i % 2 ? -8 : 8}`).join(''), { renk: 'mavi', k: 3 });
    [-60, -20, 20, 60].forEach((dx, i) => { const x = cx + dx, a = [150, 115, 70, 35][i]; isinCiz(S, x - 120 * Math.sin(th * D2R), 200 - 120 * Math.cos(th * D2R), x, 200, 'sari', 2); const [ex, ey] = nokta2(x, 200, 110, a); isinCiz(S, x, 200, ex, ey, 'turuncu', 2); });
    S.yazi(200, 240, 'Pürüzlü yüzey: dağınık yansıma (her ışın kendi normaline göre yansır)', { b: 14, ek: true, renk: 'yesil' }); return S;
  }
  S.ekle(`<rect x="40" y="200" width="320" height="10" fill="${R.mavi}" fill-opacity=".45"/>` + Array.from({ length: 21 }, (_, i) => `<line x1="${44 + i * 15}" y1="211" x2="${36 + i * 15}" y2="222" stroke="${R.gri}" stroke-width="1.5"/>`).join(''));
  S.cizgi(40, 200, 360, 200, { renk: 'mavi', k: 3 }); S.cizgi(cx, 40, cx, 200, { renk: 'gri', kesik: true, k: 1.6 }); S.yazi(cx, 30, 'normal', { b: 14, ek: true, renk: 'gri' });
  const [gx, gy] = nokta2(cx, cy, Lr, 90 + th), [yx, yy] = nokta2(cx, cy, Lr, 90 - th);
  isinCiz(S, gx, gy, cx, cy, 'sari'); isinCiz(S, cx, cy, yx, yy, 'turuncu');
  if (th > 0) { aciYayi(S, cx, cy, 44, 90, 90 + th, 'i = ' + yuv(th) + '°', 'sari'); aciYayi(S, cx, cy, 58, 90 - th, 90, 'r = ' + yuv(th) + '°', 'turuncu'); }
  S.yazi(gx - 4, gy - 12, 'gelen ışın', { b: 14, ek: true, renk: 'sari' }); S.yazi(yx + 4, yy - 12, 'yansıyan ışın', { b: 14, ek: true, renk: 'turuncu' });
  S.yazi(200, 245, 'Gelme açısı = yansıma açısı (açılar normalle ölçülür)', { b: 15, ek: true, renk: 'yesil' });
  return S;
}
function kirilma(o, tur) {
  let a1 = o.ortam1 || (/sinir|tam_yans/.test(tur) ? 'su' : 'hava'), a2 = o.ortam2 || (/sinir|tam_yans/.test(tur) ? 'hava' : 'su');
  const n1 = nBul(a1, o.n1, 1), n2 = nBul(a2, o.n2, 1.33), krit = n1 > n2 ? Math.asin(n2 / n1) / D2R : null;
  let th = sayi(o.gelme || o.aci, /sinir/.test(tur) && krit ? krit : /tam_yans/.test(tur) && krit ? Math.min(85, krit + 15) : 40); th = sinirla(th, 0, 85);
  const S = Sahne(400, 300), cx = 200, cy = 140, s2 = n1 / n2 * Math.sin(th * D2R), tam = s2 > 1 + 1e-9, th2 = tam ? null : Math.asin(Math.min(1, s2)) / D2R;
  const yogun1 = n1 > n2;
  S.ekle(`<rect x="20" y="20" width="360" height="120" fill="${R.mavi}" fill-opacity="${yogun1 ? .2 : .05}"/><rect x="20" y="140" width="360" height="120" fill="${R.mavi}" fill-opacity="${yogun1 ? .05 : .2}"/>`);
  S.cizgi(20, cy, 380, cy, { renk: 'beyaz', k: 2 }); S.cizgi(cx, 26, cx, 254, { renk: 'gri', kesik: true, k: 1.5 });
  S.yazi(30, 36, `${a1} (n₁ = ${yuv(n1)})`, { b: 15, h: 'start', ek: true, renk: 'mavi' }); S.yazi(30, 244, `${a2} (n₂ = ${yuv(n2)})`, { b: 15, h: 'start', ek: true, renk: 'mavi' });
  const [gx, gy] = nokta2(cx, cy, 130, 90 + th); isinCiz(S, gx, gy, cx, cy, 'sari');
  if (th > 0) aciYayi(S, cx, cy, 40, 90, 90 + th, 'θ₁ = ' + yuv(th, 1) + '°', 'sari');
  const [yx, yy] = nokta2(cx, cy, 120, 90 - th);
  if (tam) { isinCiz(S, cx, cy, yx, yy, 'turuncu'); aciYayi(S, cx, cy, 54, 90 - th, 90, yuv(th, 1) + '°', 'turuncu'); S.yazi(300, 70, 'tam yansıma', { b: 18, renk: 'turuncu' }); }
  else {
    S.ekle(`<line x1="${cx}" y1="${cy}" x2="${yx}" y2="${yy}" stroke="${R.turuncu}" stroke-width="1.4" stroke-opacity=".55" stroke-dasharray="3 4"/>`);
    const [kx, ky] = nokta2(cx, cy, 130, -90 + th2); isinCiz(S, cx, cy, kx, ky, 'yesil');
    if (th2 > 0.5 && th2 < 89.5) aciYayi(S, cx, cy, 42, -90, -90 + th2, 'θ₂ = ' + yuv(th2, 1) + '°', 'yesil');
    if (Math.abs(th2 - 90) < 0.6) S.yazi(310, 126, 'yüzeyi yalayarak gider', { b: 13.5, ek: true, renk: 'yesil' });
  }
  const sat = [`n₁·sin θ₁ = n₂·sin θ₂  →  ${yuv(n1)}·sin ${yuv(th, 1)}° = ${yuv(n2)}·sin θ₂`];
  if (tam) sat.push(`θ₁ sınır açısından (${yuv(krit, 1)}°) büyük: ışın kırılmaz, tamamen yansır`);
  else if (krit && Math.abs(th - krit) < 0.6) sat.push(`θ₁ = sınır açısı (${yuv(krit, 1)}°): kırılma açısı 90°`);
  else sat.push(`θ₂ = ${yuv(th2, 1)}° · ışın ${n2 > n1 ? 'normale yaklaşır (çok kırıcı ortama geçti)' : n2 < n1 ? 'normalden uzaklaşır (az kırıcı ortama geçti)' : 'kırılmadan geçer'}` + (krit ? ` · sınır açısı ${yuv(krit, 1)}°` : ''));
  sat.forEach((t, i) => S.yazi(200, 272 + i * 20, t, { b: t.length > 56 ? 13 : 14.5, ek: true, renk: i ? 'yesil' : 'beyaz' })); S.H = 272 + sat.length * 20;
  return S;
}
function duzAyna(o) {
  const S = Sahne(400, 270), ax = 200, d = sinirla(sayi(o.uzaklik || o.d, 3), 1, 5) * 26, h = sinirla(sayi(o.boy || o.h, 2), .5, 4) * 22, zy = 200, cx = ax - d, ix = ax + d;
  S.ekle(`<rect x="${ax}" y="40" width="6" height="180" fill="${R.mavi}" fill-opacity=".5"/>` + Array.from({ length: 12 }, (_, i) => `<line x1="${ax + 6}" y1="${46 + i * 15}" x2="${ax + 16}" y2="${38 + i * 15}" stroke="${R.gri}" stroke-width="1.5"/>`).join(''));
  S.cizgi(ax, 40, ax, 220, { renk: 'mavi', k: 3 }); S.cizgi(30, zy, 380, zy, { renk: 'gri', k: 1.2 });
  S.cizgi(cx, zy, cx, zy - h, { renk: 'yesil', ok: 'yesil', k: 3.2 }); S.yazi(cx, zy - h - 14, 'cisim', { b: 15, renk: 'yesil', ek: true });
  S.cizgi(ix, zy, ix, zy - h, { renk: 'yesil', kesik: true, k: 2.4 }); S.ekle(`<path d="M${ix - 6} ${zy - h + 9}L${ix} ${zy - h}L${ix + 6} ${zy - h + 9}" fill="none" stroke="${R.yesil}" stroke-width="2.4"/>`); S.yazi(ix, zy - h - 14, 'görüntü', { b: 15, renk: 'yesil', ek: true });
  const gx = 40, gy = 150; S.ekle(`<path d="M${gx - 12} ${gy}Q${gx} ${gy - 10} ${gx + 12} ${gy}Q${gx} ${gy + 10} ${gx - 12} ${gy}Z" fill="none" stroke="${R.beyaz}" stroke-width="2"/><circle cx="${gx + 2}" cy="${gy}" r="3.5" fill="${R.beyaz}"/>`); S.yazi(gx, gy + 22, 'göz', { b: 14, ek: true, renk: 'gri' });
  [[zy - h, 'sari'], [zy, 'turuncu']].forEach(([yy, rk]) => { const t = (ax - gx) / (ix - gx), py = gy + (yy - gy) * t; isinCiz(S, cx, yy, ax, py, rk, 2); isinCiz(S, ax, py, gx + 12, gy, rk, 2); S.cizgi(ax, py, ix, yy, { renk: rk, kesik: true, k: 1.4 }); });
  S.ekle(`<line x1="${cx}" y1="${zy + 16}" x2="${ax}" y2="${zy + 16}" stroke="${R.mavi}" stroke-width="1.6" marker-end="url(#okmavi)" marker-start="url(#okmavi)"/><line x1="${ax}" y1="${zy + 16}" x2="${ix}" y2="${zy + 16}" stroke="${R.mavi}" stroke-width="1.6" marker-end="url(#okmavi)" marker-start="url(#okmavi)"/>`);
  S.yazi((cx + ax) / 2, zy + 30, 'd', { b: 16, renk: 'mavi' }); S.yazi((ax + ix) / 2, zy + 30, 'd', { b: 16, renk: 'mavi' });
  S.yazi(200, 252, 'Düz aynada görüntü: sanal, düz, cisimle aynı boyda, aynaya uzaklığı eşit', { b: 13.5, ek: true, renk: 'yesil' });
  return S;
}
function aciliAyna(o) {
  const al = sinirla(sayi(o.aci, 60), 0, 180), S = Sahne(400, 320);
  if (al < 1) { // paralel aynalar
    const y = 130; S.cizgi(150, 40, 150, 220, { renk: 'mavi', k: 4 }); S.cizgi(250, 40, 250, 220, { renk: 'mavi', k: 4 }); S.nokta(185, y, { renk: 'yesil', r: 7 }); S.yazi(185, y - 18, 'cisim', { b: 14, ek: true, renk: 'yesil' });
    [115, 285, 315 - 400, 385].forEach(() => {}); const G = [2 * 150 - 185, 2 * 250 - 185, 2 * 150 - (2 * 250 - 185), 2 * 250 - (2 * 150 - 185)];
    G.forEach((x, i) => { if (x > 4 && x < 396) { S.nokta(x, y, { renk: 'turuncu', r: 6, bos: true }); S.yazi(x, y + 22, 'G' + (i + 1), { b: 14, ek: true, renk: 'turuncu' }); } });
    S.yazi(28, y, '…', { b: 26, renk: 'turuncu' }); S.yazi(372, y, '…', { b: 26, renk: 'turuncu' });
    S.yazi(200, 260, 'Paralel aynalar: sonsuz sayıda görüntü oluşur', { b: 16, ek: true, renk: 'yesil' }); S.H = 280; return S;
  }
  const Ox = 200, Oy = 250, m1 = 90 - al / 2, m2 = 90 + al / 2, r = 120, Rm = 190;
  const [a1x, a1y] = nokta2(Ox, Oy, Rm, m1), [a2x, a2y] = nokta2(Ox, Oy, Rm, m2);
  S.cizgi(Ox, Oy, a1x, a1y, { renk: 'mavi', k: 4 }); S.cizgi(Ox, Oy, a2x, a2y, { renk: 'mavi', k: 4 }); aciYayi(S, Ox, Oy, 34, m1, m2, yuv(al) + '°', 'mavi');
  S.ekle(`<circle cx="${Ox}" cy="${Oy}" r="${r}" fill="none" stroke="${R.gri}" stroke-width="1.2" stroke-dasharray="4 5"/>`);
  const yans = (f, m) => 2 * m - f, onunde = (f, m, ikinci) => ikinci ? Math.sin((m - f) * D2R) > 1e-6 : Math.sin((f - m) * D2R) > 1e-6;
  const bul = []; [[m1, m2], [m2, m1]].forEach(([ilk, diger]) => { let f = 90, ayna = ilk, guvenlik = 0; while (guvenlik++ < 40) { const ikinci = ayna === m2; if (!onunde(f, ayna, ikinci)) break; f = yans(f, ayna); bul.push(((f % 360) + 360) % 360); ayna = ayna === m1 ? m2 : m1; } });
  const tek = []; bul.forEach(f => { if (Math.abs(((f - 90 + 540) % 360) - 180) < 0.5) return; if (!tek.some(g => Math.abs(((g - f + 540) % 360) - 180) < 0.5)) tek.push(f); });
  const [ox, oy] = nokta2(Ox, Oy, r, 90); S.nokta(ox, oy, { renk: 'yesil', r: 7 }); S.yazi(ox, oy - 18, 'cisim', { b: 14, ek: true, renk: 'yesil' });
  tek.forEach((f, i) => { const [x, y] = nokta2(Ox, Oy, r, f); S.nokta(x, y, { renk: 'turuncu', r: 6, bos: true }); const [tx, ty] = nokta2(Ox, Oy, r + 18, f); S.yazi(tx, ty, 'G' + (i + 1), { b: 13.5, ek: true, renk: 'turuncu' }); });
  const oran = 360 / al, tam = Math.abs(oran - Math.round(oran)) < 1e-6;
  S.yazi(200, 290, tam ? `n = 360° ÷ ${yuv(al)}° − 1 = ${Math.round(oran) - 1} görüntü` : `${tek.length} görüntü (360°/α tam sayı değilse sayı cismin yerine bağlıdır)`, { b: 16, ek: true, renk: 'yesil' });
  S.H = 306; return S;
}
const GOKKUSAGI = ['#FF6B6B', '#FFA24C', '#FFE066', '#7EE08F', '#62B6FF', '#7C83FF', '#C08BFF'], RENK_AD = ['kırmızı', 'turuncu', 'sarı', 'yeşil', 'mavi', 'lacivert', 'mor'];
function prizma(o) {
  const S = Sahne(400, 270), P = [[170, 40], [90, 220], [250, 220]];
  S.yol(`M${P[0]}L${P[1]}L${P[2]}Z`, { renk: 'mavi', dolgu: 'mavi', saydam: .14, k: 2.6 });
  const g = [128, 130], c = [214, 150]; isinCiz(S, 14, 158, g[0], g[1], 'beyaz', 3.2); S.yazi(40, 140, 'beyaz ışık', { b: 15, ek: true });
  GOKKUSAGI.forEach((rk, i) => { const yy = c[1] - 6 + i * 3.2, ex = 392, ey = 150 + (i - 1) * 16 + 8; S.ekle(`<line x1="${g[0]}" y1="${g[1]}" x2="${c[0]}" y2="${yy}" stroke="${rk}" stroke-width="1.6" stroke-opacity=".8"/><line x1="${c[0]}" y1="${yy}" x2="${ex}" y2="${ey}" stroke="${rk}" stroke-width="3" pathLength="1" class="c" style="animation-delay:${(.5 + i * .08).toFixed(2)}s"/>`); S.yazi(ex - 4, ey - 1, RENK_AD[i], { b: 12, h: 'end', ek: true, renk: rk }); });
  S.yazi(200, 246, 'Kırmızı en az, mor en çok kırılır: beyaz ışık renklerine ayrılır (renk tayfı)', { b: 13.5, ek: true, renk: 'yesil' });
  return S;
}
function golge(o) {
  const genis = /genis|geniş|buyuk|büyük|iki/.test(String(o.kaynak || o.tur_ham || '')), S = Sahne(400, 280), kx = 40, cx = 180, cy = 130, r = 30, ex = 360, eh = 50;
  S.ekle(`<rect x="${ex}" y="20" width="10" height="220" fill="${R.beyaz}" fill-opacity=".5"/>`); S.yazi(ex + 5, 254, 'perde', { b: 14, ek: true, renk: 'gri' });
  const uc = (x1, y1, x2, y2) => y1 + (y2 - y1) * (ex - x1) / (x2 - x1);
  if (!genis) {
    const ust = uc(kx, cy, cx, cy - r), alt = uc(kx, cy, cx, cy + r);
    S.ekle(`<path d="M${cx} ${cy - r}L${ex} ${ust}V${alt}L${cx} ${cy + r}Z" fill="#000" fill-opacity=".35"/>`);
    S.cizgi(kx, cy, ex, ust, { renk: 'sari', k: 1.8 }); S.cizgi(kx, cy, ex, alt, { renk: 'sari', k: 1.8 });
    S.ekle(`<rect x="${ex}" y="${ust}" width="10" height="${alt - ust}" fill="#0b1411"/>`); S.yazi(ex - 6, cy, 'tam gölge', { b: 14, h: 'end', ek: true, renk: 'beyaz' });
    S.ekle(`<circle cx="${kx}" cy="${cy}" r="7" fill="${R.sari}"/><circle cx="${kx}" cy="${cy}" r="13" fill="${R.sari}" fill-opacity=".25" class="an-nabiz"/>`); S.yazi(kx, cy + 26, 'noktasal kaynak', { b: 13, ek: true, renk: 'sari' });
  } else {
    const k1 = cy - eh / 2, k2 = cy + eh / 2, tu = uc(kx, k2, cx, cy - r), ta = uc(kx, k1, cx, cy + r), yu = uc(kx, k1, cx, cy - r), ya = uc(kx, k2, cx, cy + r);
    S.ekle(`<path d="M${cx} ${cy - r}L${ex} ${yu}V${ya}L${cx} ${cy + r}Z" fill="#000" fill-opacity=".18"/><path d="M${cx} ${cy - r}L${ex} ${tu}V${ta}L${cx} ${cy + r}Z" fill="#000" fill-opacity=".3"/>`);
    [[k1, cy - r, 'sari'], [k2, cy + r, 'sari'], [k2, cy - r, 'turuncu'], [k1, cy + r, 'turuncu']].forEach(([y1, y2, rk]) => S.cizgi(kx, y1, ex, uc(kx, y1, cx, y2), { renk: rk, k: 1.6 }));
    S.ekle(`<rect x="${ex}" y="${yu}" width="10" height="${ya - yu}" fill="#56605B"/><rect x="${ex}" y="${tu}" width="10" height="${ta - tu}" fill="#0b1411"/>`);
    S.yazi(ex - 6, cy, 'tam gölge', { b: 14, h: 'end', ek: true }); S.yazi(ex - 6, (yu + tu) / 2, 'yarı gölge', { b: 13, h: 'end', ek: true, renk: 'gri' }); S.yazi(ex - 6, (ya + ta) / 2, 'yarı gölge', { b: 13, h: 'end', ek: true, renk: 'gri' });
    S.ekle(`<rect x="${kx - 6}" y="${k1}" width="12" height="${eh}" rx="6" fill="${R.sari}"/><rect x="${kx - 12}" y="${k1 - 6}" width="24" height="${eh + 12}" rx="12" fill="${R.sari}" fill-opacity=".22" class="an-nabiz"/>`); S.yazi(kx, k2 + 22, 'geniş kaynak', { b: 13, ek: true, renk: 'sari' });
  }
  S.ekle(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#7A5534" stroke="${R.beyaz}" stroke-width="2"/>`); S.yazi(cx, cy + r + 16, 'saydam olmayan cisim', { b: 13, ek: true, renk: 'gri' });
  S.yazi(200, 266, genis ? 'Geniş kaynakta tam gölgenin çevresinde yarı gölge oluşur' : 'Noktasal kaynakta yalnız tam gölge oluşur (ışık doğrusal yayılır)', { b: 14, ek: true, renk: 'yesil' });
  return S;
}
C.kaydet(/^(duzlem_)?yansima|puruzlu/, (o) => yansima(o));
C.kaydet(/kirilma|snell|sinir_aci|tam_yansima/, kirilma);
C.kaydet(/duz_ayna|duzlem_ayna/, duzAyna);
C.kaydet(/acili_ayna|paralel_ayna|ayna_sayisi|goruntu_sayisi/, (o, t) => aciliAyna(/paralel/.test(t) && o.aci === undefined ? Object.assign({ aci: 0 }, o) : o));
C.kaydet(/prizma_isik|^prizma$|renk_tayf|tayf|isik_prizma/, (o, t) => prizma(o));
C.kaydet(/golge/, golge);

// ---------- 3. Akışkanlar: kaldırma, sıvı basıncı, hidrolik, U borusu ----------
function kap(S, x, y, w, h, seviye, rk = '#5E8FC7') { S.ekle(`<rect x="${x}" y="${y + seviye}" width="${w}" height="${h - seviye}" fill="${rk}" fill-opacity=".45"/><line x1="${x}" y1="${y + seviye}" x2="${x + w}" y2="${y + seviye}" stroke="${R.mavi}" stroke-width="1.6"/><path d="M${x - 4} ${y - 6}V${y + h}H${x + w}V${y - 6}" fill="none" stroke="${R.beyaz}" stroke-width="2.6" stroke-linejoin="round"/>`); }
function kaldirma(o) {
  const durum = String(o.durum || '').toLocaleLowerCase('tr'), tekli = /yüz|yuz|askı|aski|bat/.test(durum) || o.yogunluk_cisim || o.d_cisim;
  const okC = (S, x, y1, y2, rk, ad, sag) => { S.cizgi(x, y1, x, y2, { renk: rk, ok: rk, k: 3 }); S.yazi(x + (sag ? 14 : -14), (y1 + y2) / 2, ad, { b: 16, h: sag ? 'start' : 'end', renk: rk }); };
  if (!tekli) {
    const S = Sahne(400, 270), w = 104, y = 60, h = 150, sev = 40, bw = 36;
    [['Yüzer', 'Fk = G', 'd_cisim < d_sıvı', 'yuz'], ['Askıda kalır', 'Fk = G', 'd_cisim = d_sıvı', 'aski'], ['Batar', 'Fk < G', 'd_cisim > d_sıvı', 'bat']].forEach(([ad, f, d, k], i) => {
      const x = 22 + i * 128; kap(S, x, y, w, h, sev); const bx = x + w / 2 - bw / 2, by = k === 'yuz' ? y + sev - bw * .55 : k === 'aski' ? y + 80 : y + h - bw;
      S.ekle(`<g class="${k === 'yuz' ? 'an-yuz' : ''}"><rect x="${bx}" y="${by}" width="${bw}" height="${bw}" rx="3" fill="${k === 'yuz' ? '#C89B62' : k === 'aski' ? '#9BE3B0' : '#8D99A6'}" stroke="${R.beyaz}" stroke-width="1.8"/></g>`);
      okC(S, bx + bw / 2 - 8, by + bw / 2, by + bw / 2 + (k === 'bat' ? 44 : 34), 'kirmizi', 'G'); okC(S, bx + bw / 2 + 8, by + bw / 2, by + bw / 2 - (k === 'bat' ? 22 : 34), 'mavi', 'Fk', true);
      S.yazi(x + w / 2, 24, ad, { b: 19, renk: 'sari', kalin: true }); S.yazi(x + w / 2, 230, f, { b: 15, ek: true, renk: 'yesil' }); S.yazi(x + w / 2, 250, d, { b: 12.5, ek: true, renk: 'gri' });
    }); return S;
  }
  const dc = sayi(o.yogunluk_cisim || o.d_cisim, /bat/.test(durum) ? 2.7 : /aski|askı/.test(durum) ? 1 : 0.6), ds = sayi(o.yogunluk_sivi || o.d_sivi, 1), V = sayi(o.hacim, 100);
  const S = Sahne(400, 290), x = 110, y = 50, w = 180, h = 170, sev = 50, b = 64, oran = Math.min(1, dc / ds);
  kap(S, x, y, w, h, sev); const bx = 200 - b / 2, by = dc < ds ? y + sev - b * oran : dc === ds ? y + 90 : y + h - b;
  S.ekle(`<g class="${dc < ds ? 'an-yuz' : ''}"><rect x="${bx}" y="${by}" width="${b}" height="${b}" rx="4" fill="${dc < ds ? '#C89B62' : dc > ds ? '#8D99A6' : '#9BE3B0'}" stroke="${R.beyaz}" stroke-width="2"/></g>`);
  const Fk = ds * Math.min(1, oran) * V * 0.01, Gw = dc * V * 0.01;
  okC(S, 192, by + b / 2, by + b / 2 + 50, 'kirmizi', 'G'); okC(S, 208, by + b / 2, by + b / 2 - (dc > ds ? 30 : 50), 'mavi', 'Fk', true);
  S.yazi(200, 20, `d_cisim = ${yuv(dc)} g/cm³ · d_sıvı = ${yuv(ds)} g/cm³`, { b: 15, ek: true, renk: 'mavi' });
  const sat = dc < ds ? [`Yüzer: batan kısım oranı = d_cisim ÷ d_sıvı = ${yuv(oran)}`, 'Fk = G (kaldırma kuvveti ağırlığa eşit)'] : dc === ds ? ['Askıda kalır: Fk = G'] : ['Batar: Fk < G, kap tabanı cismi destekler (N)', `Fk = V·d_sıvı·g; cismin tamamı sıvıda`];
  sat.forEach((t, i) => S.yazi(200, 244 + i * 20, t, { b: 14.5, ek: true, renk: 'yesil' })); return S;
}
function siviBasinci(o) {
  const S = Sahne(400, 290), x = 60, y = 40, w = 120, h = 190, sev = 20, d = sayi(o.yogunluk || o.d, 1000);
  kap(S, x, y, w, h, sev); const derin = dizi(o.derinlikler || '40;95;150').map(v => sinirla(sayi(v, 50), 10, h - sev - 10)).slice(0, 4);
  derin.forEach((dd, i) => { const hy = y + sev + dd, v = Math.sqrt(dd) * 6.2, tf = Math.sqrt(2 * (y + h - hy + 30) / 9.8) * 1.2, ex = x + w + v * tf, yol = `M${x + w} ${hy}Q${x + w + v * tf * .5} ${hy} ${Math.min(ex, 390)} ${y + h + 30}`;
    S.ekle(`<path d="${yol}" fill="none" stroke="${R.mavi}" stroke-width="3" class="an-akis" style="--t:${(2.2 - i * .3).toFixed(1)}s"/><circle cx="${x + w}" cy="${hy}" r="3" fill="${R.beyaz}"/>`);
    S.ekle(`<line x1="${x - 16}" y1="${y + sev}" x2="${x - 16}" y2="${hy}" stroke="${SIRA[i] && R[SIRA[i]]}" stroke-width="1.6" marker-end="url(#ok${SIRA[i]})"/>`); S.yazi(x - 22 - i * 0, hy, 'h' + (i + 1), { b: 15, h: 'end', renk: SIRA[i] }); });
  S.ekle(`<line x1="20" y1="${y + h + 30}" x2="390" y2="${y + h + 30}" stroke="${R.gri}" stroke-width="1.5"/>`);
  S.yazi(290, 60, 'P = h · d · g', { b: 22, renk: 'sari' }); S.yazi(290, 88, 'Derinlik arttıkça', { b: 14, ek: true, renk: 'yesil' }); S.yazi(290, 106, 'basınç ve fışkırma artar', { b: 14, ek: true, renk: 'yesil' });
  S.yazi(200, 278, 'Sıvı basıncı derinliğe ve sıvının yoğunluğuna bağlıdır, kabın şekline bağlı değildir', { b: 12.5, ek: true, renk: 'gri' });
  return S;
}
function hidrolik(o) {
  const F1 = sayi(o.F1 || o.kuvvet, 20), A1 = sayi(o.A1, 1), A2 = sayi(o.A2, 5), F2 = F1 * A2 / A1, S = Sahne(400, 280);
  const w1 = sinirla(30 * Math.sqrt(A1 / Math.max(A1, A2)) * 2, 22, 60), w2 = sinirla(140 * Math.sqrt(A2 / Math.max(A1, A2)), 40, 150), x1 = 70, x2 = 230, ust = 70, alt = 210, s1 = 110, s2 = 130;
  S.ekle(`<path d="M${x1} ${s1}V${alt}H${x2 + w2}V${s2}H${x2}V${alt - 30}H${x1 + w1}V${s1}Z" fill="#5E8FC7" fill-opacity=".45"/><path d="M${x1} ${ust}V${alt}H${x2 + w2}V${ust}M${x2} ${ust}V${alt - 30}H${x1 + w1}V${ust}" fill="none" stroke="${R.beyaz}" stroke-width="2.6"/>`);
  S.ekle(`<rect x="${x1 + 1}" y="${s1 - 10}" width="${w1 - 2}" height="10" fill="${R.gri}"/><rect x="${x2 + 1}" y="${s2 - 12}" width="${w2 - 2}" height="12" fill="${R.gri}"/><rect x="${x2 + w2 / 2 - 22}" y="${s2 - 44}" width="44" height="32" rx="3" fill="#8D99A6" stroke="${R.beyaz}" stroke-width="1.6"/>`);
  S.cizgi(x1 + w1 / 2, s1 - 60, x1 + w1 / 2, s1 - 12, { renk: 'kirmizi', ok: 'kirmizi', k: 3.4 }); S.yazi(x1 + w1 / 2 + 12, s1 - 52, 'F₁ = ' + yuv(F1) + ' N', { b: 15, h: 'start', ek: true, renk: 'kirmizi' });
  S.cizgi(x2 + w2 / 2, s2 - 44, x2 + w2 / 2, s2 - 84, { renk: 'yesil', ok: 'yesil', k: 3.4 }); S.yazi(x2 + w2 / 2 + 12, s2 - 76, 'F₂ = ' + yuv(F2) + ' N', { b: 15, h: 'start', ek: true, renk: 'yesil' });
  S.yazi(x1 + w1 / 2, alt + 18, 'A₁ = ' + yuv(A1), { b: 14, ek: true, renk: 'mavi' }); S.yazi(x2 + w2 / 2, alt + 18, 'A₂ = ' + yuv(A2), { b: 14, ek: true, renk: 'mavi' });
  S.yazi(200, 250, `F₁/A₁ = F₂/A₂ → F₂ = ${yuv(F1)} · ${yuv(A2)} ÷ ${yuv(A1)} = ${yuv(F2)} N`, { b: 15, ek: true, renk: 'yesil' });
  S.yazi(200, 270, 'Pascal ilkesi: sıvıya uygulanan basınç her yöne aynen iletilir', { b: 13, ek: true, renk: 'gri' }); return S;
}
function uBorusu(o) {
  const d1 = sayi(o.d1, 1), d2 = sayi(o.d2, .8), n1 = o.sivi1 || 'su', n2 = o.sivi2 || 'yağ', h2 = sayi(o.h2 || o.h, 10), h1 = h2 * d2 / d1, S = Sahne(400, 300);
  const sc = 9, xl = 110, xr = 250, w = 40, taban = 240, ara = 150; // ara: ara yüzey seviyesi (sağ kol)
  const ustSag = ara - h2 * sc, ustSol = ara - h1 * sc;
  S.ekle(`<path d="M${xl} ${ustSol}V${taban}A${(xr + w - xl) / 2} 30 0 0 0 ${xr + w} ${taban}V${ara}H${xr}V${taban}A${(xr - xl - w) / 2} 14 0 0 1 ${xl + w} ${taban}V${ustSol}Z" fill="#5E8FC7" fill-opacity=".5"/><rect x="${xr}" y="${ustSag}" width="${w}" height="${ara - ustSag}" fill="${R.sari}" fill-opacity=".45"/>`);
  S.ekle(`<path d="M${xl} 40V${taban}A${(xr + w - xl) / 2} 30 0 0 0 ${xr + w} ${taban}V40M${xl + w} 40V${taban}A${(xr - xl - w) / 2} 14 0 0 1 ${xr} ${taban}V40" fill="none" stroke="${R.beyaz}" stroke-width="2.6"/>`);
  S.ekle(`<line x1="${xl - 20}" y1="${ara}" x2="${xr + w + 20}" y2="${ara}" stroke="${R.yesil}" stroke-width="1.6" stroke-dasharray="6 5"/>`); S.yazi(xr + w + 24, ara, 'eşit basınç', { b: 13, h: 'start', ek: true, renk: 'yesil' });
  S.ekle(`<line x1="${xr + w + 14}" y1="${ara}" x2="${xr + w + 14}" y2="${ustSag}" stroke="${R.sari}" stroke-width="1.6" marker-end="url(#oksari)"/>`); S.yazi(xr + w + 22, (ara + ustSag) / 2, `h₂ = ${yuv(h2)} cm`, { b: 14, h: 'start', ek: true, renk: 'sari' });
  S.ekle(`<line x1="${xl - 14}" y1="${ara}" x2="${xl - 14}" y2="${ustSol}" stroke="${R.mavi}" stroke-width="1.6" marker-end="url(#okmavi)"/>`); S.yazi(xl - 22, (ara + ustSol) / 2, `h₁ = ${yuv(h1)} cm`, { b: 14, h: 'end', ek: true, renk: 'mavi' });
  S.yazi(xl + w / 2, 30, n1, { b: 16, renk: 'mavi' }); S.yazi(xr + w / 2, 30, n2, { b: 16, renk: 'sari' });
  S.yazi(200, 284, `h₁·d₁ = h₂·d₂ → ${yuv(h1)} · ${yuv(d1)} = ${yuv(h2)} · ${yuv(d2)}`, { b: 15, ek: true, renk: 'yesil' }); return S;
}
C.kaydet(/kaldirma|yuzme_batma|arsimet|yuzer|batar/, kaldirma);
C.kaydet(/sivi_basinc|derinlik_basinc|basinc_derinlik/, siviBasinci);
C.kaydet(/hidrolik|pascal/, hidrolik);
C.kaydet(/u_boru|bilesik_kap/, uBorusu);

// ---------- 4. Grafikler: hâl değişimi, kütle–hacim, akım–gerilim ----------
function halDegisimi(o, tur) {
  const sog = /sogu|donma|yogus/.test(tur) || o.sogutma, er = sayi(o.erime, 0), kay = sayi(o.kaynama, 100), bas = sayi(o.bas || o.baslangic, er - 20), son = sayi(o.son, kay + 20);
  const P0 = [[0, bas], [2, er], [5, er], [10, kay], [16, kay], [18, son]], P = sog ? P0.map(([t, T]) => [18 - t, T]).reverse() : P0;
  const S = Sahne(400, 300), ymn = Math.min(0, bas) - 10, ymx = son + 15, E = eksen(S, { x0: 50, y0: 250, w: 320, h: 210, xmin: 0, xmax: 19, ymin: ymn, ymax: ymx, xad: 'zaman', yad: 'sıcaklık (°C)', xet: [], yet: [[er, yuv(er)], [kay, yuv(kay)]].concat(bas !== er ? [[bas, yuv(bas)]] : []).concat(son !== kay ? [[son, yuv(son)]] : []) });
  S.yol(kirik(P, E.X, E.Y), { renk: 'sari', k: 3.4 });
  [[er, 'erime' + (sog ? ' / donma' : '')], [kay, sog ? 'yoğuşma' : 'kaynama']].forEach(([v]) => S.ekle(`<line x1="50" y1="${E.Y(v)}" x2="370" y2="${E.Y(v)}" stroke="${R.gri}" stroke-width="1" stroke-dasharray="3 5"/>`));
  const ad = sog ? ['gaz', 'yoğuşma (gaz + sıvı)', 'sıvı', 'donma (sıvı + katı)', 'katı'] : ['katı', 'erime (katı + sıvı)', 'sıvı', 'kaynama (sıvı + gaz)', 'gaz'];
  for (let i = 0; i < 5; i++) { const [ta, Ta] = P[i], [tb, Tb] = P[i + 1], yat = Ta === Tb; S.yazi((E.X(ta) + E.X(tb)) / 2 + (yat ? 0 : -14), (E.Y(Ta) + E.Y(Tb)) / 2 + (yat ? -14 : 0), ad[i], { b: yat ? 13.5 : 14, ek: true, renk: yat ? 'turuncu' : 'mavi', h: yat ? 'middle' : 'end' }); }
  S.yazi(210, 282, sog ? 'Hâl değişirken sıcaklık sabit kalır; madde ısı verir' : 'Hâl değişirken sıcaklık sabit kalır; alınan ısı hâl değişimine harcanır', { b: 13, ek: true, renk: 'yesil' });
  if (o.madde) S.yazi(210, 22, o.madde, { b: 18, renk: 'sari' }); return S;
}
function kutleHacim(o) {
  const M = (Array.isArray(o.maddeler) ? o.maddeler : dizi(o.maddeler || 'A:2;B:1;C:0,5').map(s => { const [ad, d] = s.split(':'); return { ad, yogunluk: d }; })).slice(0, 4).map(m => ({ ad: m.ad || '?', d: sayi(m.yogunluk || m.d, 1) }));
  const Vm = sayi(o.vmax, 10), mm = Math.max(...M.map(m => m.d)) * Vm, S = Sahne(400, 290), E = eksen(S, { x0: 50, y0: 240, w: 300, h: 200, xmax: Vm, ymax: mm * 1.05, xad: 'V (cm³)', yad: 'm (g)' });
  M.forEach((m, i) => { const rk = SIRA[i], Vs = Math.min(Vm, mm / m.d); S.yol(`M${E.X(0)} ${E.Y(0)}L${E.X(Vs)} ${E.Y(m.d * Vs)}`, { renk: rk, k: 3 }); S.yazi(E.X(Vs) + 6, E.Y(m.d * Vs) - 4, `${m.ad}: d = ${yuv(m.d)} g/cm³`, { b: 14, h: Vs > Vm * .7 ? 'end' : 'start', ek: true, renk: rk }); });
  S.yazi(200, 276, 'Doğrunun eğimi yoğunluğu verir: d = m ÷ V (dik olan daha yoğun)', { b: 13.5, ek: true, renk: 'yesil' }); return S;
}
function akimGerilim(o) {
  const Rl = dizi(o.direncler || o.R || '2;5').map(v => Math.max(.1, sayi(v, 1))).slice(0, 4), Im = sayi(o.imax, 4), Vm = Math.max(...Rl) * Im, S = Sahne(400, 290);
  const E = eksen(S, { x0: 50, y0: 240, w: 300, h: 200, xmax: Im, ymax: Vm * 1.05, xad: 'I (A)', yad: 'V (volt)' });
  Rl.forEach((r, i) => { const rk = SIRA[i], Is = Math.min(Im, Vm / r); S.yol(`M${E.X(0)} ${E.Y(0)}L${E.X(Is)} ${E.Y(r * Is)}`, { renk: rk, k: 3 }); S.yazi(E.X(Is) - 6, E.Y(r * Is) - 10, `R = ${yuv(r)} Ω`, { b: 15, h: 'end', ek: true, renk: rk }); });
  S.yazi(200, 276, 'Ohm yasası V = I · R: grafiğin eğimi direnci verir', { b: 14, ek: true, renk: 'yesil' }); return S;
}
C.kaydet(/hal_degisim|isinma_egri|sicaklik_zaman|sogutma_egri|isitma_egri|erime_kaynama/, halDegisimi);
C.kaydet(/kutle_hacim|yogunluk_grafi/, kutleHacim);
C.kaydet(/akim_gerilim|gerilim_akim|i_v|v_i|ohm_grafi/, akimGerilim);

// ---------- 5. Elektrik ve manyetizma ----------
// Alan çizgisi izleyici: kaynaklar [{x,y,q}], pozitif kaynaktan çıkar, negatifte biter
function alanCizgileri(K, o = {}) {
  const yollar = [], n = o.n || 12, kut = o.kutu || [6, 6, 394, 300], adimB = 2.2;
  const E = (x, y) => { let ex = 0, ey = 0; K.forEach(k => { const dx = x - k.x, dy = y - k.y, r2 = dx * dx + dy * dy + 1, r = Math.sqrt(r2); ex += k.q * dx / (r2 * r); ey += k.q * dy / (r2 * r); }); return [ex, ey]; };
  const poz = K.filter(k => k.q > 0), bas = poz.length ? poz : K.filter(k => k.q < 0), yon = poz.length ? 1 : -1;
  bas.forEach(k => { const m = Math.round(n * Math.abs(k.q) / Math.max(...bas.map(b => Math.abs(b.q)))); for (let i = 0; i < m; i++) { const a = (i + .5) / m * 2 * Math.PI; let x = k.x + Math.cos(a) * (o.r0 || 8), y = k.y + Math.sin(a) * (o.r0 || 8); const P = [[x, y]];
    for (let s = 0; s < 700; s++) { const [ex, ey] = E(x, y), L = Math.hypot(ex, ey) || 1; x += yon * ex / L * adimB; y += yon * ey / L * adimB; if (x < kut[0] || y < kut[1] || x > kut[2] || y > kut[3]) break; P.push([x, y]); if (K.some(q => q !== k && Math.hypot(x - q.x, y - q.y) < (o.r0 || 8) - 1 && (q.q * k.q < 0))) break; }
    if (P.length > 4) yollar.push(P); } });
  return yollar.map(P => ({ d: 'M' + P.filter((_, i) => i % 3 === 0 || i === P.length - 1).map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'), orta: P[Math.floor(P.length / 2)], sonra: P[Math.min(P.length - 1, Math.floor(P.length / 2) + 3)], ters: yon < 0 }));
}
function alanCiz(S, yollar, rk) { yollar.forEach(y => { S.ekle(`<path d="${y.d}" fill="none" stroke="${R[rk]}" stroke-width="1.5" stroke-opacity=".8"/>`); const [a, b] = y.ters ? [y.sonra, y.orta] : [y.orta, y.sonra]; if (a && b) S.ekle(`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${R[rk]}" stroke-width="1.5" marker-end="url(#ok${rk})"/>`); }); }
function yukler(o) {
  const Y = dizi(o.yukler || o.kureler || '+;-').slice(0, 3).map(s => String(s).trim()), S = Sahne(400, 290), xs = Y.length === 1 ? [200] : Y.length === 2 ? [120, 280] : [80, 200, 320], cy = 135;
  const qs = Y.map(s => (/-|−/.test(s) ? -1 : /\+/.test(s) ? 1 : 0) * Math.max(1, (s.match(/[+\-−]/g) || []).length));
  const K = xs.map((x, i) => ({ x, y: cy, q: qs[i] })).filter(k => k.q);
  if (K.length && o.alan !== false) alanCiz(S, alanCizgileri(K, { n: 12, r0: 30, kutu: [8, 20, 392, 250] }), 'mavi');
  xs.forEach((x, i) => { const q = qs[i]; S.ekle(`<circle cx="${x}" cy="${cy}" r="28" fill="${q > 0 ? '#C0563F' : q < 0 ? '#3C6FB5' : '#5B6B64'}" stroke="${R.beyaz}" stroke-width="2"/>`); const isaret = q > 0 ? '+' : q < 0 ? '−' : ''; [[0, 0], [-11, -9], [11, -9], [-11, 10], [11, 10]].slice(0, Math.min(5, 1 + Math.abs(q) * 2)).forEach(([dx, dy]) => q && S.yazi(x + dx, cy + dy, isaret, { b: 16, ek: true, kalin: true })); if (!q) S.yazi(x, cy, 'nötr', { b: 14, ek: true }); });
  if (Y.length === 2 && qs[0] && qs[1]) { const cek = qs[0] * qs[1] < 0, L = 36; [[xs[0], cek ? 1 : -1], [xs[1], cek ? -1 : 1]].forEach(([x, s]) => S.cizgi(x + s * 30, cy + 52, x + s * (30 + L), cy + 52, { renk: 'sari', ok: 'sari', k: 3 })); S.yazi(200, cy + 70, cek ? 'Zıt yükler birbirini çeker' : 'Aynı cins yükler birbirini iter', { b: 17, renk: 'sari' }); }
  S.yazi(200, 270, 'F = k · q₁ · q₂ ÷ d² · Alan çizgileri + yükten çıkar, − yükte biter', { b: 13, ek: true, renk: 'gri' }); return S;
}
function elektroskop(o) {
  const yk = String(o.yuk || 'notr'), yak = String(o.yaklastir || o.cubuk || ''), S = Sahne(400, 300), cx = 200;
  const yYuk = /\+/.test(yk) ? 1 : /-|−/.test(yk) ? -1 : 0, yCub = /\+/.test(yak) ? 1 : /-|−/.test(yak) ? -1 : 0;
  const yaprak = yYuk ? yYuk : -yCub, ust = yYuk ? yYuk : (yCub ? -yCub : 0), acik = Math.abs(yaprak) > 0 ? 26 : 2;
  S.ekle(`<path d="M120 120H280V270H120Z" fill="${R.mavi}" fill-opacity=".06" stroke="${R.beyaz}" stroke-width="2"/><rect x="186" y="110" width="28" height="14" fill="#7A5534"/><circle cx="${cx}" cy="70" r="20" fill="#C8A86A" stroke="${R.beyaz}" stroke-width="2"/><line x1="${cx}" y1="90" x2="${cx}" y2="200" stroke="#C8A86A" stroke-width="5"/>`);
  [-1, 1].forEach(s => { const [x2, y2] = nokta2(cx, 200, 54, -90 + s * acik); S.ekle(`<line x1="${cx}" y1="200" x2="${x2}" y2="${y2}" stroke="${R.sari}" stroke-width="4" stroke-linecap="round"/>`); if (yaprak) S.yazi(x2 + s * 10, y2 - 10, yaprak > 0 ? '+' : '−', { b: 18, ek: true, kalin: true, renk: yaprak > 0 ? 'kirmizi' : 'mavi' }); });
  if (ust) [[-10, 64], [10, 64], [0, 78]].forEach(([dx, y]) => S.yazi(cx + dx, y, ust > 0 ? '+' : '−', { b: 15, ek: true, kalin: true, renk: ust > 0 ? 'kirmizi' : 'mavi' }));
  if (yCub) { S.ekle(`<rect x="${cx + 30}" y="18" width="130" height="16" rx="8" transform="rotate(-12 ${cx + 30} 26)" fill="${yCub > 0 ? '#C0563F' : '#3C6FB5'}" stroke="${R.beyaz}" stroke-width="1.6"/>`); for (let i = 0; i < 4; i++) S.yazi(cx + 44 + i * 24, 30 - i * 5, yCub > 0 ? '+' : '−', { b: 15, ek: true, kalin: true }); S.yazi(cx + 110, 58, (yCub > 0 ? '(+)' : '(−)') + ' yüklü çubuk', { b: 13, ek: true, renk: 'gri' }); }
  S.yazi(200, 290, yCub && !yYuk ? 'Etki ile elektriklenme: topuz zıt, yapraklar çubukla aynı yükü alır ve açılır' : yYuk ? 'Yüklü elektroskop: aynı yüklü yapraklar birbirini iter, açılır' : 'Nötr elektroskop: yapraklar kapalı', { b: 13, ek: true, renk: 'yesil' });
  return S;
}
function miknatis(o) {
  const tip = String(o.durum || o.cift || o.tip || 'tek').toLocaleLowerCase('tr'), S = Sahne(400, 300), cy = 145;
  const cubuk = (x, ters) => S.ekle(`<rect x="${x - 50}" y="${cy - 16}" width="50" height="32" fill="${ters ? '#3C6FB5' : '#C0563F'}" stroke="${R.beyaz}" stroke-width="2"/><rect x="${x}" y="${cy - 16}" width="50" height="32" fill="${ters ? '#C0563F' : '#3C6FB5'}" stroke="${R.beyaz}" stroke-width="2"/><text x="${x - 25}" y="${cy + 1}" font-size="20" text-anchor="middle" dominant-baseline="middle" class="ek" style="font-weight:700">${ters ? 'S' : 'N'}</text><text x="${x + 25}" y="${cy + 1}" font-size="20" text-anchor="middle" dominant-baseline="middle" class="ek" style="font-weight:700">${ters ? 'N' : 'S'}</text>`);
  let K, not;
  if (/nn|n_n|iter|aynı|ayni/.test(NORM(tip))) { K = [{ x: 30, y: cy, q: -1 }, { x: 160, y: cy, q: 1 }, { x: 240, y: cy, q: 1 }, { x: 370, y: cy, q: -1 }]; not = 'Aynı kutuplar (N–N) birbirini iter: çizgiler birbirinden kaçar'; }
  else if (/ns|n_s|cek|çek|zıt|zit|iki/.test(NORM(tip))) { K = [{ x: 30, y: cy, q: -1 }, { x: 160, y: cy, q: 1 }, { x: 240, y: cy, q: -1 }, { x: 370, y: cy, q: 1 }]; not = 'Zıt kutuplar (N–S) birbirini çeker: çizgiler bir kutuptan ötekine geçer'; }
  else { K = [{ x: 155, y: cy, q: 1 }, { x: 245, y: cy, q: -1 }]; not = 'Manyetik alan çizgileri mıknatısın dışında N\'den S\'ye gider'; }
  // kutupları ince şerit gibi modelle: daha düzgün çizgiler
  const Kd = []; K.forEach(k => [-10, 0, 10].forEach(dy => Kd.push({ x: k.x, y: k.y + dy, q: k.q / 3 })));
  const yol = alanCizgileri(Kd.filter(k => k.q > 0).map(k => k).length ? Kd : Kd, { n: 6, r0: 7, kutu: [6, 10, 394, 280] });
  alanCiz(S, yol, 'mavi');
  if (K.length === 2) cubuk(200); else { const nn = K[2].q > 0; cubuk(95); S.ekle(`<g>`); cubuk(305, nn ? false : false); S.ekle('</g>'); if (nn) { /* sağdaki mıknatıs ters dönük */ S.ic.pop(); S.ic.pop(); S.ic.pop(); cubuk(305, true); } }
  S.yazi(200, 288, not, { b: 13.5, ek: true, renk: 'yesil' }); return S;
}
const NORM = C.ic.NORM;
function telManyetik(o) {
  const disa = !/ice|içe|sayfaya|x|⊗/.test(String(o.akim || o.yon || 'disa')), S = Sahne(400, 280);
  // yan görünüm
  const x = 105; S.cizgi(x, 250, x, 30, { renk: 'turuncu', ok: 'turuncu', k: 4 }); S.yazi(x + 14, 40, 'I', { b: 20, h: 'start', renk: 'turuncu' });
  [70, 140, 210].forEach((y, i) => { const rx = 50 - i * 0, ry = 13; S.ekle(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${R.mavi}" stroke-width="1.8" class="an-akis" style="--t:3.4s"/><path d="M${x + 4} ${y + ry}l-9 -5v10z" fill="${R.mavi}"/>`); });
  S.yazi(x, 270, 'yandan', { b: 14, ek: true, renk: 'gri' });
  // kesit görünüm
  const cx = 290, cy = 130; [34, 62, 90].forEach((r, i) => { const yol = disa ? `M${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}` : `M${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}`; S.ekle(`<path d="${yol}" fill="none" stroke="${R.mavi}" stroke-width="1.8"/>`); const [px, py] = nokta2(cx, cy, r, 45 + i * 50), d = disa ? 1 : -1, ta = (45 + i * 50 + d * 90) * D2R; S.ekle(`<line x1="${px}" y1="${py}" x2="${(px + Math.cos(ta) * 8).toFixed(1)}" y2="${(py - Math.sin(ta) * 8).toFixed(1)}" stroke="${R.mavi}" stroke-width="1.8" marker-end="url(#okmavi)"/>`); });
  S.ekle(`<circle cx="${cx}" cy="${cy}" r="12" fill="${R.tahta}" stroke="${R.turuncu}" stroke-width="3"/>` + (disa ? `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${R.turuncu}"/>` : `<path d="M${cx - 6} ${cy - 6}L${cx + 6} ${cy + 6}M${cx + 6} ${cy - 6}L${cx - 6} ${cy + 6}" stroke="${R.turuncu}" stroke-width="3"/>`));
  S.yazi(cx, 240, disa ? 'kesit: akım sayfadan dışarı (⊙)' : 'kesit: akım sayfaya doğru (⊗)', { b: 14, ek: true, renk: 'gri' });
  S.yazi(200, 266, 'Sağ el kuralı: başparmak akım yönü, dört parmak alan yönü', { b: 13.5, ek: true, renk: 'yesil' }); return S;
}
C.kaydet(/elektroskop/, elektroskop);
C.kaydet(/yuk_etkile|elektrik_yuk|kure_yuk|coulomb|elektrik_alan|yuklu_kure|elektrostatik/, yukler);
C.kaydet(/miknatis|manyetik_alan_cizgi|kutup/, miknatis);
C.kaydet(/tel_manyetik|akim_manyetik|telin_alani|duz_tel|sag_el/, telManyetik);

// ---------- 6. Basit makineler ----------
function kaldirac(o) {
  const tip = sinirla(Math.round(sayi(o.tip || o.cesit, 1)), 1, 3), a = Math.max(.1, sayi(o.kuvvet_kolu || o.a, tip === 3 ? 1 : 3)), b = Math.max(.1, sayi(o.yuk_kolu || o.b, tip === 2 ? 1 : tip === 3 ? 3 : 1)), Gy = sayi(o.yuk || o.G, 60), F = Gy * b / a;
  const S = Sahne(400, 270), y = 140, sc = 300 / (tip === 1 ? a + b : Math.max(a, b)), x0 = 50;
  let xd, xy, xf; if (tip === 1) { xy = x0; xd = x0 + b * sc; xf = xd + a * sc; } else if (tip === 2) { xd = x0; xy = x0 + b * sc; xf = x0 + a * sc; } else { xd = x0; xf = x0 + a * sc; xy = x0 + b * sc; }
  S.ekle(`<rect x="${Math.min(xd, xy, xf) - 10}" y="${y - 6}" width="${Math.max(xd, xy, xf) - Math.min(xd, xy, xf) + 20}" height="12" rx="3" fill="#B98552" stroke="${R.beyaz}" stroke-width="1.6"/><path d="M${xd} ${y + 6}L${xd - 18} ${y + 40}H${xd + 18}Z" fill="${R.gri}" stroke="${R.beyaz}" stroke-width="1.6"/>`);
  S.ekle(`<rect x="${xy - 20}" y="${y - 46}" width="40" height="40" rx="3" fill="#8D99A6" stroke="${R.beyaz}" stroke-width="1.6"/>`); S.yazi(xy, y - 26, yuv(Gy) + ' N', { b: 13, ek: true, kalin: true });
  const yukari = tip !== 1; S.cizgi(xf, yukari ? y - 8 : y - 70, xf, yukari ? y - 70 : y - 8, { renk: 'kirmizi', ok: 'kirmizi', k: 3.4 }); S.yazi(xf + (xf > 330 ? -10 : 10), y - 78, 'F = ' + yuv(F) + ' N', { b: 15, h: xf > 330 ? 'end' : 'start', ek: true, renk: 'kirmizi' });
  const olcu = (p, q, yy, t, rk) => { S.ekle(`<line x1="${p}" y1="${yy}" x2="${q}" y2="${yy}" stroke="${R[rk]}" stroke-width="1.6" marker-end="url(#ok${rk})" marker-start="url(#ok${rk})"/>`); S.yazi((p + q) / 2, yy + 14, t, { b: 14, ek: true, renk: rk }); };
  olcu(xd, xf, y + 56, 'kuvvet kolu ' + yuv(a), 'sari'); olcu(xd, xy, y + 88, 'yük kolu ' + yuv(b), 'mavi');
  S.yazi(200, 30, ['', 'Destek ortada (tahterevalli, makas)', 'Yük ortada (el arabası, ceviz kıracağı)', 'Kuvvet ortada (cımbız, olta)'][tip], { b: 15, ek: true, renk: 'sari' });
  S.yazi(200, 256, `F · ${yuv(a)} = ${yuv(Gy)} · ${yuv(b)} → F = ${yuv(F)} N`, { b: 16, ek: true, renk: 'yesil' }); return S;
}
function makara(o) {
  const tip = NORM(o.tip || o.cesit || 'sabit'), Gy = sayi(o.yuk || o.G, 60), n = /palanga/.test(tip) ? sinirla(Math.round(sayi(o.ip || o.n, 4)), 2, 6) : /hareketli/.test(tip) ? 2 : 1, F = Gy / n;
  const S = Sahne(400, 300), tavan = 30; S.ekle(`<rect x="60" y="${tavan - 12}" width="280" height="12" fill="${R.gri}"/>` + Array.from({ length: 14 }, (_, i) => `<line x1="${64 + i * 20}" y1="${tavan - 12}" x2="${72 + i * 20}" y2="${tavan - 22}" stroke="${R.gri}" stroke-width="1.4"/>`).join(''));
  const teker = (cx, cy, r) => S.ekle(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${R.tahta}" stroke="${R.beyaz}" stroke-width="2.4"/><g class="an-don" style="--t:9s"><path d="M${cx - r + 4} ${cy}H${cx + r - 4}M${cx} ${cy - r + 4}V${cy + r - 4}" stroke="${R.gri}" stroke-width="1.6"/></g><circle cx="${cx}" cy="${cy}" r="3" fill="${R.beyaz}"/>`);
  const ip = (x1, y1, x2, y2) => S.ekle(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${R.sari}" stroke-width="2.4"/>`);
  const yukK = (cx, yy) => { S.ekle(`<rect x="${cx - 24}" y="${yy}" width="48" height="40" rx="3" fill="#8D99A6" stroke="${R.beyaz}" stroke-width="1.6"/>`); S.yazi(cx, yy + 20, yuv(Gy) + ' N', { b: 13, ek: true, kalin: true }); };
  if (n === 1) { const cx = 200, cy = 80, r = 30; S.ekle(`<line x1="${cx}" y1="${tavan}" x2="${cx}" y2="${cy}" stroke="${R.beyaz}" stroke-width="3"/>`); ip(cx - r, cy, cx - r, 200); ip(cx + r, cy, cx + r, 170); teker(cx, cy, r); yukK(cx - r, 200); S.cizgi(cx + r, 170, cx + r, 230, { renk: 'kirmizi', ok: 'kirmizi', k: 3.4 }); S.yazi(cx + r + 10, 222, 'F = ' + yuv(F) + ' N', { b: 15, h: 'start', ek: true, renk: 'kirmizi' }); S.yazi(200, 272, 'Sabit makara kuvvetten kazanç sağlamaz, yalnız yönü değiştirir: F = G', { b: 13, ek: true, renk: 'yesil' }); }
  else if (n === 2) { const cx = 200, cy = 170, r = 30; ip(cx - r, tavan, cx - r, cy); ip(cx + r, cy, cx + r, 70); teker(cx, cy, r); S.ekle(`<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy + 40}" stroke="${R.beyaz}" stroke-width="3"/>`); yukK(cx, cy + 40); S.cizgi(cx + r, 70, cx + r, 36, { renk: 'kirmizi', ok: 'kirmizi', k: 3.4 }); S.yazi(cx + r + 10, 50, 'F = G/2 = ' + yuv(F) + ' N', { b: 15, h: 'start', ek: true, renk: 'kirmizi' }); S.yazi(200, 272, 'Hareketli makara: yük iki iple taşınır, kuvvetten 2 kat kazanç, yoldan kayıp', { b: 12.5, ek: true, renk: 'yesil' }); }
  else { const ust = 70, alt = 190, w = 22 * n; S.ekle(`<line x1="200" y1="${tavan}" x2="200" y2="${ust - 18}" stroke="${R.beyaz}" stroke-width="3"/><rect x="${200 - w / 2 - 6}" y="${ust - 18}" width="${w + 12}" height="36" rx="10" fill="none" stroke="${R.beyaz}" stroke-width="2.4"/><rect x="${200 - w / 2 - 6}" y="${alt - 18}" width="${w + 12}" height="36" rx="10" fill="none" stroke="${R.beyaz}" stroke-width="2.4"/>`);
    for (let i = 0; i < n; i++) ip(200 - w / 2 + 11 + i * (w - 22) / (n - 1), ust + 18, 200 - w / 2 + 11 + i * (w - 22) / (n - 1), alt - 18);
    const fx = 200 + w / 2 + 30; ip(200 + w / 2, ust, fx, ust); ip(fx, ust, fx, 150); S.cizgi(fx, 150, fx, 210, { renk: 'kirmizi', ok: 'kirmizi', k: 3.4 }); S.yazi(fx + 10, 200, `F = G/${n} = ${yuv(F)} N`, { b: 15, h: 'start', ek: true, renk: 'kirmizi' });
    S.ekle(`<line x1="200" y1="${alt + 18}" x2="200" y2="${alt + 34}" stroke="${R.beyaz}" stroke-width="3"/>`); yukK(200, alt + 34); S.yazi(200, 286, `Palanga: yükü ${n} ip taşır → F = G ÷ ${n} (makara ağırlığı ihmal)`, { b: 13.5, ek: true, renk: 'yesil' }); }
  return S;
}
function cikrik(o) {
  const Rb = Math.max(.1, sayi(o.R || o.kol, 30)), r = Math.max(.1, sayi(o.r || o.mil, 10)), Gy = sayi(o.yuk || o.G, 90), F = Gy * r / Rb, S = Sahne(400, 290), cx = 170, cy = 120, pR = 80, pr = pR * sinirla(r / Rb, .1, .9);
  S.ekle(`<rect x="${cx - 8}" y="${cy}" width="16" height="130" fill="${R.gri}"/><circle cx="${cx}" cy="${cy}" r="${pR}" fill="none" stroke="${R.beyaz}" stroke-width="1.6" stroke-dasharray="5 6"/><g class="an-don" style="--t:16s"><line x1="${cx}" y1="${cy}" x2="${cx + pR}" y2="${cy}" stroke="#B98552" stroke-width="7" stroke-linecap="round"/><circle cx="${cx + pR}" cy="${cy}" r="7" fill="#B98552"/></g><circle cx="${cx}" cy="${cy}" r="${pr}" fill="#7A5534" stroke="${R.beyaz}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="4" fill="${R.beyaz}"/>`);
  S.ekle(`<line x1="${cx - pr}" y1="${cy}" x2="${cx - pr}" y2="200" stroke="${R.sari}" stroke-width="2.4"/><rect x="${cx - pr - 22}" y="200" width="44" height="38" rx="3" fill="#8D99A6" stroke="${R.beyaz}" stroke-width="1.6"/>`); S.yazi(cx - pr, 219, yuv(Gy) + ' N', { b: 13, ek: true, kalin: true });
  S.cizgi(cx + pR + 12, cy - 30, cx + pR + 12, cy + 30, { renk: 'kirmizi', ok: 'kirmizi', k: 3.4 }); S.yazi(cx + pR + 22, cy + 22, 'F = ' + yuv(F) + ' N', { b: 15, h: 'start', ek: true, renk: 'kirmizi' });
  S.yazi(cx + pR / 2, cy - 14, 'R = ' + yuv(Rb), { b: 14, ek: true, renk: 'sari' }); S.yazi(cx - pr / 2 - 4, cy - pr - 10, 'r = ' + yuv(r), { b: 14, ek: true, renk: 'mavi' });
  S.yazi(200, 262, `F · R = G · r → F = ${yuv(Gy)} · ${yuv(r)} ÷ ${yuv(Rb)} = ${yuv(F)} N`, { b: 15, ek: true, renk: 'yesil' }); S.yazi(200, 282, 'Kol ne kadar uzunsa o kadar az kuvvet gerekir (kuyu çıkrığı, tornavida)', { b: 12.5, ek: true, renk: 'gri' }); return S;
}
function disliYolu(cx, cy, r, n, m) { const ro = r + m, ri = r - m * 1.15, p = 2 * Math.PI / n; let d = ''; for (let k = 0; k < n; k++) { const a = k * p, q = [[ri, a], [ro, a + p * .22], [ro, a + p * .48], [ri, a + p * .7]]; q.forEach(([rr, aa], j) => { d += (k === 0 && j === 0 ? 'M' : 'L') + (cx + rr * Math.cos(aa)).toFixed(1) + ' ' + (cy + rr * Math.sin(aa)).toFixed(1); }); } return d + 'Z'; }
function disli(o) {
  const n1 = sinirla(Math.round(sayi(o.dis1 || o.n1, 24)), 6, 60), n2 = sinirla(Math.round(sayi(o.dis2 || o.n2, 12)), 6, 60), m = 300 / (n1 + n2) / 2 * .9, r1 = n1 * m, r2 = n2 * m, S = Sahne(400, 300), cy = 140, x1 = 200 - (r1 + r2) / 2, x2 = x1 + r1 + r2;
  const t1 = n1 * .7, t2 = n2 * .7;
  S.ekle(`<g class="an-don" style="--t:${t1}s"><path d="${disliYolu(x1, cy, r1, n1, m)}" fill="#C8A86A" fill-opacity=".85" stroke="${R.beyaz}" stroke-width="1.6"/><circle cx="${x1}" cy="${cy}" r="${r1 * .35}" fill="${R.tahta}" stroke="${R.beyaz}" stroke-width="1.6"/><line x1="${x1}" y1="${cy - r1 * .35}" x2="${x1}" y2="${cy - r1 * .8}" stroke="${R.tahta}" stroke-width="4"/></g>`);
  S.ekle(`<g transform="rotate(${180 / n2 + 180} ${x2} ${cy})"><g class="an-don an-ters" style="--t:${t2}s"><path d="${disliYolu(x2, cy, r2, n2, m)}" fill="#9CC9FF" fill-opacity=".7" stroke="${R.beyaz}" stroke-width="1.6"/><circle cx="${x2}" cy="${cy}" r="${r2 * .35}" fill="${R.tahta}" stroke="${R.beyaz}" stroke-width="1.6"/><line x1="${x2}" y1="${cy - r2 * .35}" x2="${x2}" y2="${cy - r2 * .8}" stroke="${R.tahta}" stroke-width="4"/></g></g>`);
  S.yazi(x1, cy + r1 + 26, n1 + ' diş', { b: 15, ek: true, renk: 'sari' }); S.yazi(x2, cy + r2 + 26, n2 + ' diş', { b: 15, ek: true, renk: 'mavi' });
  S.yazi(200, 266, `n₁ · f₁ = n₂ · f₂ → küçük dişli ${yuv(Math.max(n1, n2) / Math.min(n1, n2))} kat hızlı döner`, { b: 14.5, ek: true, renk: 'yesil' }); S.yazi(200, 286, 'Birbirine geçen dişliler zıt yönde döner', { b: 13, ek: true, renk: 'gri' }); return S;
}
C.kaydet(/kaldirac|tahterevalli/, kaldirac);
C.kaydet(/makara|palanga/, makara);
C.kaydet(/cikrik|tekerlek_mil|kuyu/, cikrik);
C.kaydet(/disli|cark/, disli);
})(window);
