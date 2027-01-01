// MSG Satranç · özel derste neşe: sesler, kutlama, karakter köşesi, mini oyunlar, bulmaca, sertifika
const F = 'abcdefgh';
let ses = null;
function ac() { if (!ses) { try { ses = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ses && ses.state === 'suspended') ses.resume(); return ses; }
function ton(fr, bas, sure, tip = 'sine', guc = 0.18) {
  const c = ac(); if (!c || window.msgSessiz) return;
  const o = c.createOscillator(), g = c.createGain(); o.type = tip; o.frequency.value = fr;
  g.gain.setValueAtTime(0, c.currentTime + bas); g.gain.linearRampToValueAtTime(guc, c.currentTime + bas + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + bas + sure);
  o.connect(g).connect(c.destination); o.start(c.currentTime + bas); o.stop(c.currentTime + bas + sure + 0.05);
}
export const Ses = {
  tik() { ton(520, 0, 0.08, 'triangle', 0.12); },
  dogru() { [660, 880, 1320].forEach((f, i) => ton(f, i * 0.09, 0.25)); },
  harika() { [523, 659, 784, 1047, 1319].forEach((f, i) => ton(f, i * 0.08, 0.35, 'triangle')); },
  yanlis() { ton(330, 0, 0.18, 'sine', 0.12); ton(262, 0.15, 0.3, 'sine', 0.12); },
  alkis() { const c = ac(); if (!c || window.msgSessiz) return; for (let i = 0; i < 18; i++) { const b = c.createBuffer(1, 2200, c.sampleRate), d = b.getChannelData(0); for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * Math.exp(-j / 300); const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 0.25; s.buffer = b; s.connect(g).connect(c.destination); s.start(c.currentTime + i * 0.07 + Math.random() * 0.04); } },
  saat() { ton(880, 0, 0.05, 'square', 0.05); }
};
document.addEventListener('pointerdown', ac, { once: true });

/* ---------- konfeti / yağmur ---------- */
const TEMA = { 'Elif': ['🎉', '⭐', '💛'], 'Can': ['🎉', '⚡', '⭐'], 'Zıpzıp Tavşan': ['🥕', '⭐', '🐰'], 'Satranç Perisi': ['✨', '🌟', '💫'], 'Bilge Baykuş': ['🌙', '⭐', '🦉'], 'Kaplumbağa Dede': ['🍃', '🌼', '⭐'], 'Kaptan Kale': ['🏰', '⭐', '🎈'] };
let tuval = null;
function yagmur(kok, isaretler, adet = 60, sure = 2200) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!tuval) { tuval = document.createElement('canvas'); tuval.className = 'eg-tuval'; tuval.setAttribute('aria-hidden', 'true'); }
  kok.appendChild(tuval);
  const r = kok.getBoundingClientRect(), dpr = devicePixelRatio || 1;
  tuval.width = r.width * dpr; tuval.height = r.height * dpr;
  const x = tuval.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const renk = ['#e4573d', '#ffc83d', '#1f6b3a', '#2f7de1', '#ec1e8c'];
  const p = Array.from({ length: adet }, () => ({ x: Math.random() * r.width, y: -20 - Math.random() * r.height * 0.5, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, d: Math.random() * 6, e: Math.random() < 0.45 ? isaretler[Math.floor(Math.random() * isaretler.length)] : null, c: renk[Math.floor(Math.random() * renk.length)], s: 14 + Math.random() * 14 }));
  const t0 = performance.now();
  (function kare(t) {
    x.clearRect(0, 0, r.width, r.height);
    for (const q of p) { q.x += q.vx; q.y += q.vy; q.d += 0.1;
      if (q.e) { x.font = q.s + 'px serif'; x.fillText(q.e, q.x, q.y); }
      else { x.save(); x.translate(q.x, q.y); x.rotate(q.d); x.fillStyle = q.c; x.fillRect(-4, -2, 8, 5); x.restore(); } }
    if (t - t0 < sure) requestAnimationFrame(kare); else tuval.remove();
  })(t0);
}

/* ---------- karakter köşesi ---------- */
export class Karakter {
  constructor(kutu) { this.kutu = kutu; this.img = kutu.querySelector('img'); this.balon = kutu.querySelector('.eg-balon'); this.ad = ''; }
  ayarla(ad, resim) { this.ad = ad; this.img.src = resim; this.img.alt = ad; this.kutu.hidden = false; }
  durum(d) { this.kutu.dataset.durum = d; }
  soyle(metin, sure = 2600) { this.balon.textContent = metin; this.balon.hidden = false; clearTimeout(this._t); this._t = setTimeout(() => this.balon.hidden = true, sure); }
}

export function kutla(tur, { kok, karakter }) {
  const ad = karakter ? karakter.ad : 'Elif', ise = TEMA[ad] || TEMA['Elif'];
  if (tur === 'az_kaldi') { Ses.yanlis(); if (karakter) { karakter.durum('dusunuyor'); karakter.soyle('Az kaldı! 💭'); setTimeout(() => karakter.durum(''), 1800); } return 'Yumuşak bir "az kaldı" işareti gösterildi.'; }
  if (tur === 'yildiz') { Ses.harika(); Ses.alkis(); yagmur(kok, ['⭐', '🌟', '✨'], 90, 3000); }
  else if (tur === 'harika') { Ses.harika(); yagmur(kok, ise, 80, 2600); }
  else { Ses.dogru(); yagmur(kok, ise, 45, 1800); }
  if (karakter) { karakter.durum('sevinc'); karakter.soyle(tur === 'yildiz' ? 'Yıldız kazandın! ⭐' : tur === 'harika' ? 'Harikasın! 🎉' : 'Doğru! 👏'); setTimeout(() => karakter.durum(''), 1800); }
  return 'Kutlama ekranda gösterildi.';
}

/* ---------- taş yürüme animasyonu ---------- */
export function yurut(tahta, a, b) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ka = tahta.izgara.querySelector(`[data-k="${a}"]`), kb = tahta.izgara.querySelector(`[data-k="${b}"]`);
  const img = kb && kb.querySelector('img'); if (!ka || !img) return;
  const ra = ka.getBoundingClientRect(), rb = kb.getBoundingClientRect();
  img.animate([{ transform: `translate(${ra.left - rb.left}px, ${ra.top - rb.top}px)` }, { transform: 'translate(0,0)' }], { duration: 650, easing: 'cubic-bezier(.3,.7,.3,1)' });
  // iz: aradaki kareler
  const f0 = F.indexOf(a[0]), y0 = +a[1], f1 = F.indexOf(b[0]), y1 = +b[1];
  const df = Math.sign(f1 - f0), dy = Math.sign(y1 - y0), duz = f0 === f1 || y0 === y1 || Math.abs(f1 - f0) === Math.abs(y1 - y0);
  if (duz) { let f = f0 + df, y = y0 + dy; let i = 0; while ((f !== f1 || y !== y1) && i < 8) { const k = tahta.izgara.querySelector(`[data-k="${F[f]}${y}"]`); if (k) { const iz = document.createElement('i'); iz.className = 'eg-iz'; iz.style.animationDelay = (i * 70) + 'ms'; k.appendChild(iz); setTimeout(() => iz.remove(), 1400); } f += df; y += dy; i++; } }
  Ses.tik();
}

/* ---------- mini oyunlar ---------- */
export class MiniOyun {
  constructor({ tahta, kok, panel, bildir, karakter }) { Object.assign(this, { tahta, kok, panel, bildir, karakter }); this.aktif = null; }
  bitir(neden) {
    const o = this.aktif; if (!o) return; this.aktif = null; clearInterval(o.saat); this.tahta.oyunTik = null; this.tahta.yildizlar = new Set(); this.panel.hidden = true; this.tahta.ciz();
    const rapor = o.rapor(); this.bildir('[Tahta] Mini oyun bitti (' + neden + '): ' + rapor + ' Öğrenciyi sonucuna göre kutla ya da cesaretlendir.');
    if (o.iyi()) kutla('harika', { kok: this.kok, karakter: this.karakter }); else kutla('dogru', { kok: this.kok, karakter: this.karakter });
  }
  _panel(baslik, metin) { this.panel.hidden = false; this.panel.innerHTML = `<b>${baslik}</b><span class="eg-hedef"></span><span class="eg-sure"></span><button type="button">Oyunu bitir</button>`; this.panel.querySelector('.eg-hedef').textContent = metin; this.panel.querySelector('button').onclick = () => this.bitir('öğrenci bitirdi'); }
  kareBul(sure = 30) {
    if (this.aktif) this.bitir('yeni oyun');
    sure = Math.max(10, Math.min(90, +sure || 30));
    this.tahta.kur('8/8/8/8/8/8/8/8', 'w', false);
    const yeni = () => F[Math.floor(Math.random() * 8)] + (1 + Math.floor(Math.random() * 8));
    const o = { dogru: 0, yanlis: 0, hedef: yeni(), kalan: sure, rapor: () => `Kareyi bul oyunu: ${sure} saniyede ${o.dogru} doğru, ${o.yanlis} yanlış.`, iyi: () => o.dogru >= 5 && o.dogru > o.yanlis };
    this.aktif = o; this._panel('🎯 Kareyi bul!', 'Bul: ' + o.hedef);
    const sureEl = this.panel.querySelector('.eg-sure'), hedefEl = this.panel.querySelector('.eg-hedef');
    sureEl.textContent = o.kalan + ' sn';
    this.tahta.oyunTik = k => {
      if (k === o.hedef) { o.dogru++; Ses.dogru(); this.tahta.kareler(k, 'yesil'); o.hedef = yeni(); }
      else { o.yanlis++; Ses.yanlis(); this.tahta.kareler(k, 'kirmizi'); }
      hedefEl.textContent = 'Bul: ' + o.hedef + '  ·  ✅ ' + o.dogru;
    };
    o.saat = setInterval(() => { o.kalan--; sureEl.textContent = o.kalan + ' sn'; if (o.kalan <= 5 && o.kalan > 0) Ses.saat(); if (o.kalan <= 0) this.bitir('süre doldu'); }, 1000);
    return `Kareyi bul oyunu başladı: ${sure} saniye. Ekranda bir kare adı çıkıyor, öğrenci tahtada o kareye dokunuyor. Oyun sırasında kısa ve cesaretlendirici konuş; bitince sana sonuç gelecek.`;
  }
  yildizTopla(tas = 'at', bas = 'b1', adet = 4) {
    if (this.aktif) this.bitir('yeni oyun');
    const T = { kale: 'R', fil: 'B', vezir: 'Q', at: 'N', sah: 'K', şah: 'K' }; const harf = T[String(tas).toLowerCase()] || 'N';
    bas = /^[a-h][1-8]$/.test(String(bas).toLowerCase()) ? String(bas).toLowerCase() : 'b1';
    adet = Math.max(2, Math.min(8, +adet || 4));
    // yıldızları taşın ulaşabileceği karelere zincir halinde koy
    this.tahta.tas = { [bas]: { c: 'w', t: harf.toLowerCase() } }; this.tahta.oynanir = true; this.tahta.sira = 'w';
    const yildiz = new Set(); let k = bas, dene = 0;
    while (yildiz.size < adet && dene++ < 200) { this.tahta.tas = { [k]: { c: 'w', t: harf.toLowerCase() } }; const g = this.tahta.gidisler(k).filter(q => q !== bas && !yildiz.has(q)); if (!g.length) break; k = g[Math.floor(Math.random() * g.length)]; yildiz.add(k); }
    this.tahta.tas = { [bas]: { c: 'w', t: harf.toLowerCase() } }; this.tahta.yildizlar = yildiz; this.tahta.vurgu = {}; this.tahta.oklar = []; this.tahta.ciz();
    const o = { hamle: 0, toplam: yildiz.size, rapor: () => `Yıldız topla oyunu: ${o.toplam} yıldızın ${o.toplam - this.tahta.yildizlar.size} tanesi ${o.hamle} hamlede toplandı.`, iyi: () => this.tahta.yildizlar.size === 0 };
    this.aktif = o; this._panel('⭐ Yıldızları topla!', `Taşınla bütün yıldızları topla (${o.toplam} yıldız).`);
    this.tahta.yildizHamle = (b) => { o.hamle++; this.tahta.sira = 'w'; if (this.tahta.yildizlar.has(b)) { this.tahta.yildizlar.delete(b); Ses.dogru(); this.tahta.ciz(); }
      this.panel.querySelector('.eg-hedef').textContent = `Kalan yıldız: ${this.tahta.yildizlar.size} · Hamle: ${o.hamle}`;
      if (!this.tahta.yildizlar.size) { this.tahta.yildizHamle = null; this.bitir('bütün yıldızlar toplandı'); return true; } return true; };
    return `Yıldız topla oyunu başladı: tahtada ${bas} karesinde bir ${tas} ve ${o.toplam} yıldız var. Öğrenci taşı kurallara uygun oynatarak yıldızları topluyor. Hamleleri sana tek tek bildirilmeyecek, oyun bitince sonuç gelecek. Arada kısa ipuçları verebilirsin.`;
  }
}

/* ---------- bulmaca ---------- */
let BUL = null;
export async function bulmacaVer(tahta, tur = 'm1', azami = 1000) {
  if (!BUL) { const r = await fetch('../oyna/bulmacalar.json'); BUL = (await r.json()).bulmacalar; }
  const t = { m1: 'm1', '1': 'm1', m2: 'm2', '2': 'm2', m3: 'm3', '3': 'm3', mat: 'mat' }[String(tur)] || 'm1';
  let aday = BUL.filter(b => b.k === t && b.r <= (+azami || 1000)); if (!aday.length) aday = BUL.filter(b => b.k === t);
  const b = aday[Math.floor(Math.random() * aday.length)];
  tahta.kur(b.fen, b.fen.split(' ')[1] === 'b' ? 'b' : 'w', true);
  tahta.kareler(b.son.slice(0, 2) + ' ' + b.son.slice(2, 4), 'sari');
  const s = 'Rakibin son hamlesi ' + b.son.slice(0, 2) + '→' + b.son.slice(2, 4) + ' idi (sarı kareler).';
  const sira = tahta.sira === 'w' ? 'Beyaz' : 'Siyah';
  const cozum = b.sol.map(m => m.slice(0, 2) + '→' + m.slice(2, 4)).join(', ');
  const ne = { m1: 'bir hamlede mat', m2: 'iki hamlede mat', m3: 'üç hamlede mat', mat: 'mat ettir' }[t];
  return `Bulmaca kuruldu (Lichess arşivi, puan ${b.r}). ${s} Şimdi ${sira} oynar, görev: ${ne}. Öğrencinin bulması gereken hamle(ler): ${cozum}. Çözümü hemen söyleme; öğrenci tahtada denesin, takılırsa ipucu ver (önce hangi taşı kullanacağını, sonra hangi kareye gideceğini). İki hamleli bulmacalarda rakibin cevabını tas_oynat ile sen oyna.`;
}

/* ---------- sertifika ---------- */
const BASAMAK = ['', 'Tahta', 'Taşlar ve notasyon', 'Şah, mat ve pat', 'Özel hamleler', 'Taktik', 'Oyunun evreleri', 'Turnuva'];
export function sertifika(ad, basamak, ogretmen) {
  ad = String(ad || '').trim().slice(0, 40) || 'Satranç Öğrencisi'; basamak = Math.max(1, Math.min(7, +basamak || 1));
  let k = document.getElementById('egSertifika');
  if (!k) { k = document.createElement('div'); k.id = 'egSertifika'; k.className = 'eg-kaplama'; k.setAttribute('role', 'dialog'); k.setAttribute('aria-modal', 'true'); k.setAttribute('aria-label', 'Sertifika'); document.body.appendChild(k); }
  const tarih = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  k.innerHTML = `<div class="eg-sertifika"><img src="../gorseller/logo/kalpli-at.svg" alt="" width="90" height="90"><p class="ust">Elif ile Can'ın Satranç Okulu</p><h2>Başarı Belgesi</h2><p class="ad"></p><p>Satranç ders yolunun <b>${basamak}. basamağını</b> başarıyla tamamladı:</p><p class="bas">⭐ ${BASAMAK[basamak]} ⭐</p><p class="alt"></p><div class="dug"><button type="button" class="yaz">🖨️ Yazdır</button><button type="button" class="kap">Kapat</button></div></div>`;
  k.querySelector('.ad').textContent = ad; k.querySelector('.alt').textContent = tarih + ' · Öğretmen: ' + (ogretmen || 'Elif') + ' · msgsatranc.com';
  k.hidden = false; k.querySelector('.yaz').onclick = () => window.print(); k.querySelector('.kap').onclick = () => { k.hidden = true; };
  k.querySelector('.kap').focus(); Ses.alkis();
  return `${ad} için ${basamak}. basamak (${BASAMAK[basamak]}) sertifikası ekranda açıldı; öğrenci yazdırabilir.`;
}

/* ---------- kısa çizgi film parçası ---------- */
export function parcaOynat(video, bas, bit, bitince) {
  bas = Math.max(0, +bas || 0); bit = +bit || 0;
  const bas1 = () => { try { video.currentTime = bas; } catch (e) {} video.play().catch(() => {}); };
  if (video.readyState >= 1) bas1(); else video.addEventListener('loadedmetadata', bas1, { once: true });
  if (bit > bas) { const izle = () => { if (video.currentTime >= bit) { video.pause(); video.removeEventListener('timeupdate', izle); bitince && bitince(); } }; video.addEventListener('timeupdate', izle); }
}

/* ---------- ödev ve veli raporu ---------- */
export function odevKutusu(ad, ogretmen, { ozet, odev, veli_notu }) {
  ad = String(ad || '').trim().slice(0, 40) || 'Satranç Öğrencisi';
  const t = v => String(v || '').trim().slice(0, 600);
  ozet = t(ozet); odev = t(odev); veli_notu = t(veli_notu);
  if (!odev) return 'Ödev metni boş; önce ödevi söyle, sonra odev_ver aracını odev alanıyla çağır.';
  let k = document.getElementById('egOdev');
  if (!k) { k = document.createElement('div'); k.id = 'egOdev'; k.className = 'eg-kaplama'; k.setAttribute('role', 'dialog'); k.setAttribute('aria-modal', 'true'); k.setAttribute('aria-label', 'Ödevim'); document.body.appendChild(k); }
  const tarih = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  k.innerHTML = `<div class="eg-sertifika eg-odev"><img src="../gorseller/logo/kalpli-at.svg" alt="" width="64" height="64"><p class="ust">Elif ile Can'ın Satranç Okulu</p><h2>📒 Ödevim</h2><p class="alt ust2"></p>
<div class="blok"><h4>Bugün öğrendiklerim</h4><p class="oz"></p></div><div class="blok"><h4>Ödevim</h4><p class="od"></p></div><div class="blok veli"><h4>Veliye not</h4><p class="vn"></p></div>
<div class="dug"><button type="button" class="yaz">🖨️ Yazdır</button><button type="button" class="wa">💬 WhatsApp'a gönder</button><button type="button" class="kap">Kapat</button></div></div>`;
  k.querySelector('.ust2').textContent = ad + ' · ' + tarih + ' · Öğretmen: ' + (ogretmen || 'Elif');
  k.querySelector('.oz').textContent = ozet || '—'; k.querySelector('.od').textContent = odev;
  const vb = k.querySelector('.veli'); if (veli_notu) k.querySelector('.vn').textContent = veli_notu; else vb.remove();
  const metin = `♟️ Elif ile Can'ın Satranç Okulu\n${ad} · ${tarih}\n\nBugün öğrendiklerim: ${ozet || '-'}\n\nÖdevim: ${odev}` + (veli_notu ? `\n\nVeliye not: ${veli_notu}` : '') + `\n\nmsgsatranc.com`;
  k.hidden = false;
  k.querySelector('.yaz').onclick = () => { document.body.classList.add('eg-odev-yaz'); window.print(); setTimeout(() => document.body.classList.remove('eg-odev-yaz'), 500); };
  k.querySelector('.wa').onclick = () => window.open('https://wa.me/?text=' + encodeURIComponent(metin), '_blank', 'noopener');
  k.querySelector('.kap').onclick = () => { k.hidden = true; };
  try { localStorage.setItem('msgSonOdev', JSON.stringify({ ad, tarih, ozet, odev })); } catch (e) {}
  k.querySelector('.kap').focus();
  return `Ödev kutusu ekranda açıldı (${ad}). Öğrenci yazdırabilir ya da WhatsApp ile veliye gönderebilir. Öğrenciye bunu kısaca söyle.`;
}
export function sonOdev() { try { return JSON.parse(localStorage.getItem('msgSonOdev') || 'null'); } catch (e) { return null; } }
