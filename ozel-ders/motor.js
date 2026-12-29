// MSG Satranç · özel ders için hesaplayıcı: tehdit edilen kareler (kural hesabı) ve Stockfish analizi.
// Öğretmen kare, tehdit ya da en iyi hamle söylemeden önce bunları kullanır; tahmin yürütmez.
import { Chess } from '../alti-nokta/chess.js';

const F = 'abcdefgh';
const AD = { k: 'şah', q: 'vezir', r: 'kale', b: 'fil', n: 'at', p: 'piyon' };
const DEGER = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const TR = { K: 'Ş', Q: 'V', R: 'K', B: 'F', N: 'A' };
const renkKodu = r => (String(r || '').startsWith('s') || r === 'b') ? 'b' : 'w';

// Bir taşın saldırdığı kareler (kendi taşının durduğu kareler dahil = o taşı korur)
function saldiri(tas, k) {
  const t = tas[k], f0 = F.indexOf(k[0]), y0 = +k[1], s = [];
  const ic = (f, y) => f >= 0 && f < 8 && y >= 1 && y <= 8;
  const kay = yon => yon.forEach(([df, dy]) => { let f = f0 + df, y = y0 + dy; while (ic(f, y)) { const q = F[f] + y; s.push(q); if (tas[q]) break; f += df; y += dy; } });
  const tek = l => l.forEach(([a, b]) => { if (ic(f0 + a, y0 + b)) s.push(F[f0 + a] + (y0 + b)); });
  const DUZ = [[1, 0], [-1, 0], [0, 1], [0, -1]], CAP = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  if (t.t === 'r') kay(DUZ); else if (t.t === 'b') kay(CAP); else if (t.t === 'q') kay(DUZ.concat(CAP));
  else if (t.t === 'n') tek([[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]);
  else if (t.t === 'k') tek(DUZ.concat(CAP));
  else if (t.t === 'p') tek(t.c === 'w' ? [[-1, 1], [1, 1]] : [[-1, -1], [1, -1]]);
  return s;
}

export function saldirilar(tas, renk) {
  const m = {};
  Object.entries(tas).filter(([, v]) => v.c === renk).forEach(([k, v]) => saldiri(tas, k).forEach(q => (m[q] = m[q] || []).push(AD[v.t] + ' ' + k)));
  return m;
}

// Tehdit raporu: renk = saldıran taraf ("beyaz" / "siyah"). Tahtada işaretler ve sözlü özet döner.
export function tehditRaporu(tahta, renk, isaretle = true) {
  const c = renkKodu(renk), d = c === 'w' ? 'b' : 'w', RA = { w: 'beyaz', b: 'siyah' };
  const sal = saldirilar(tahta.tas, c), kor = saldirilar(tahta.tas, d);
  const hedef = Object.entries(tahta.tas).filter(([k, v]) => v.c === d && sal[k]);
  const bosKare = Object.keys(sal).filter(k => !tahta.tas[k]).sort();
  const parca = [];
  if (!Object.keys(sal).length) return RA[c] + ' tarafının tahtada taşı yok.';
  if (hedef.length) {
    parca.push(RA[c] + ' taşlarının saldırdığı ' + RA[d] + ' taşları: ' + hedef.map(([k, v]) => {
      const korunur = !!kor[k];
      return AD[v.t] + ' ' + k + ' (' + sal[k].join(' ve ') + ' saldırıyor' + (v.t === 'k' ? '; bu ŞAH demek' : korunur ? '; korunuyor' : '; KORUNMUYOR, alınabilir') + ')';
    }).join('; ') + '.');
  } else parca.push(RA[c] + ' taşları şu an hiçbir ' + RA[d] + ' taşına saldırmıyor.');
  parca.push(RA[c] + ' taşlarının kontrol ettiği boş kareler: ' + (bosKare.join(', ') || 'yok') + '.');
  if (isaretle) {
    tahta.vurgu = {};
    bosKare.forEach(k => tahta.vurgu[k] = 'rgba(255,200,61,.55)');
    hedef.forEach(([k]) => tahta.vurgu[k] = 'rgba(228,87,61,.8)');
    tahta.ciz();
    parca.push('Tahtada saldırılan taşlar kırmızı, kontrol edilen boş kareler sarı işaretlendi.');
  }
  return parca.join(' ');
}

// ---------- Stockfish ----------
let motor = null, kuyruk = Promise.resolve();
function motorAc() {
  if (motor) return motor;
  try { motor = new Worker('../alti-nokta/stockfish-19-lite-single.js'); motor.postMessage('uci'); motor.postMessage('isready'); } catch (e) { motor = null; }
  return motor;
}
function sor(fen, ms) {
  const is = () => new Promise(coz => {
    const m = motorAc(); if (!m) return coz(null);
    let son = { cp: 0, mate: null, pv: [] };
    const bitis = setTimeout(() => m.postMessage('stop'), ms + 2500);
    m.onmessage = e => {
      const l = String(e.data);
      if (l.startsWith('info') && / pv /.test(l)) {
        const cp = l.match(/score cp (-?\d+)/), mt = l.match(/score mate (-?\d+)/), pv = l.split(' pv ')[1];
        son = { cp: cp ? +cp[1] : null, mate: mt ? +mt[1] : null, pv: pv ? pv.trim().split(' ') : [] };
      }
      if (l.startsWith('bestmove')) { clearTimeout(bitis); coz({ ...son, en: l.split(' ')[1] }); }
    };
    m.postMessage('position fen ' + fen); m.postMessage('go movetime ' + ms);
  });
  return (kuyruk = kuyruk.then(is, is));
}
const trSAN = san => san.replace(/^[KQRBN]/, x => TR[x]).replace(/=([QRBN])/, (_, x) => '=' + TR[x]);

export async function enIyiHamle(tahta, okCiz = true) {
  if (!tahta._tamKural()) return 'Analiz için tahtada bir beyaz ve bir siyah şah olmalı. Bu konumda analiz yapamıyorum; kural hesabıyla (tehditleri_goster) yardımcı olabilirim.';
  let c; try { c = new Chess(tahta._fen()); } catch (e) { return 'Bu konum kurallara uygun değil, analiz yapılamaz: ' + e.message; }
  if (c.isCheckmate()) return 'Konum mat. ' + (c.turn() === 'w' ? 'Siyah' : 'Beyaz') + ' kazandı.';
  if (c.isStalemate()) return 'Konum pat, oyun berabere.';
  const r = await sor(c.fen(), 1500);
  if (!r || !r.en || r.en === '(none)') return 'Analiz şu an sonuç vermedi, bir daha deneyelim.';
  const hamleler = []; const k = new Chess(c.fen());
  for (const u of r.pv.slice(0, 5)) { try { const h = k.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }); hamleler.push(trSAN(h.san)); } catch (e) { break; } }
  const sira = c.turn() === 'w' ? 'Beyaz' : 'Siyah';
  let deg;
  if (r.mate !== null) deg = r.mate > 0 ? sira + ' ' + r.mate + ' hamlede mat ediyor' : 'karşı taraf ' + (-r.mate) + ' hamlede mat ediyor';
  else {
    const cp = r.cp / 100, a = Math.abs(cp), lehte = cp >= 0 ? sira : (sira === 'Beyaz' ? 'Siyah' : 'Beyaz');
    deg = a < 0.3 ? 'pozisyon dengeli' : a < 1 ? lehte + ' biraz daha iyi' : a < 3 ? lehte + ' açıkça üstün' : lehte + ' kazanan durumda';
  }
  if (okCiz) { tahta.oklar = [{ a: r.en.slice(0, 2), b: r.en.slice(2, 4), r: 'yesil' }]; tahta.okCizim(); }
  return 'Analize göre en iyi hamle (' + sira.toLowerCase() + ' için): ' + (hamleler[0] || r.en) + ' (' + r.en.slice(0, 2) + '-' + r.en.slice(2, 4) + '). Değerlendirme: ' + deg + '. Devamı: ' + hamleler.join(' ') + '.' + (okCiz ? ' Tahtada yeşil okla gösterildi.' : '');
}

// Öğrencinin ya da öğretmenin önerdiği hamleyi motorla puanla
export async function hamleDegerlendir(tahta, nereden, nereye) {
  if (!tahta._tamKural()) return 'Analiz için iki şah da tahtada olmalı.';
  const c = new Chess(tahta._fen()); let h;
  try { h = c.move({ from: String(nereden).toLowerCase(), to: String(nereye).toLowerCase(), promotion: 'q' }); } catch (e) { return 'Bu hamle kurallara uygun değil.'; }
  const once = await sor(new Chess(tahta._fen()).fen(), 1000), sonra = await sor(c.fen(), 1000);
  if (!once || !sonra) return 'Analiz şu an sonuç vermedi.';
  const puan = x => x.mate !== null ? (x.mate > 0 ? 10000 - x.mate : -10000 - x.mate) : x.cp;
  const kayip = puan(once) + puan(sonra);   // sonra karşı taraf açısından; toplam = kayıp
  const enIyi = once.en === h.from + h.to + (h.promotion && h.piece === 'p' && /[18]$/.test(h.to) ? h.promotion : '');
  const sinif = enIyi || kayip <= 30 ? 'çok iyi, en iyi hamlelerden' : kayip <= 90 ? 'iyi ama daha güçlüsü var' : kayip <= 220 ? 'hata' : 'büyük hata';
  return trSAN(h.san) + ' hamlesi: ' + sinif + '.' + (enIyi ? '' : ' Analize göre en iyisi: ' + once.en.slice(0, 2) + '-' + once.en.slice(2, 4) + '.');
}
