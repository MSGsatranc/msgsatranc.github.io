/*
 * MSG Satranç · kitap ön sipariş sunucusu (Cloudflare Worker: "msgsiparis")
 * Ayrı bir Worker olarak çalışır; Altı Nokta sunucusuna (ucnokta-giris) dokunmaz.
 *
 * Herkese açık:
 *   POST /siparis               { ad, tel, eposta, il, ilce, adres, adet, imza, notlar } → { no: "MSG-0001" }
 * Yalnızca kurucu kodu ile (başlık: x-kod):
 *   GET  /siparis/liste         tüm siparişler
 *   POST /siparis/durum         { no, durum: yeni|odendi|kargolandi|iptal, kargo }
 *   GET  /siparis/csv           Excel için liste (UTF-8, ; ayraçlı)
 *
 * Depo: KV ad alanı, değişken adı "SIPARIS".
 * Ayar (isteğe bağlı): IZINLI_SITELER
 */
const TUZ = 'siparis-2026:';
const KURUCU = '286464aefc38673ec778cda9b0f7ea037cdb01782e034ff382658562729e5948';
const FIYAT = 1350;
const DURUMLAR = ['yeni', 'odendi', 'kargolandi', 'iptal'];
const SINIR = { ad: 80, tel: 25, eposta: 100, il: 40, ilce: 60, adres: 400, imza: 120, notlar: 300, kargo: 60 };

const json = (veri, durum = 200, cors = {}) =>
  new Response(JSON.stringify(veri), { status: durum, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...cors } });

function corsBasliklari(istek, env) {
  const kaynak = istek.headers.get('origin') || '';
  const izinli = (env.IZINLI_SITELER || 'https://msgsatranc.github.io,https://msgsatranc.com,https://www.msgsatranc.com').split(',').map(s => s.trim());
  if (!izinli.includes(kaynak)) return null;
  return { 'access-control-allow-origin': kaynak, 'access-control-allow-methods': 'GET, POST, OPTIONS',
           'access-control-allow-headers': 'content-type, x-kod', 'vary': 'origin' };
}

async function ozet(k) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(TUZ + k));
  return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
}

const temiz = (d, ad) => String(d == null ? '' : d).replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, SINIR[ad] || 100);

async function kurucuMu(istek, env) {
  const kod = String(istek.headers.get('x-kod') || '').replace(/\D/g, '');
  if (kod.length !== 6) return false;
  const ip = istek.headers.get('cf-connecting-ip') || '-';
  const dA = 'deneme:' + ip + ':' + new Date().toISOString().slice(0, 13);
  const den = +(await env.SIPARIS.get(dA)) || 0;
  if (den >= 20) return 'cok';
  if (await ozet(kod) === KURUCU) return true;
  await env.SIPARIS.put(dA, String(den + 1), { expirationTtl: 3700 });
  return false;
}

async function siparisVer(istek, env, cors) {
  let g; try { g = await istek.json(); } catch { return json({ hata: 'istek_bozuk' }, 400, cors); }
  const s = {};
  for (const a of ['ad', 'tel', 'eposta', 'il', 'ilce', 'adres', 'imza', 'notlar']) s[a] = temiz(g[a], a);
  s.adet = Math.trunc(+g.adet);
  if (!s.ad || !s.il || !s.ilce || !s.adres) return json({ hata: 'eksik_bilgi' }, 400, cors);
  if (s.tel.replace(/\D/g, '').length < 10) return json({ hata: 'telefon' }, 400, cors);
  if (!(s.adet >= 1 && s.adet <= 10)) return json({ hata: 'adet' }, 400, cors);
  if (s.eposta && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.eposta)) s.eposta = '';

  const ip = istek.headers.get('cf-connecting-ip') || '-';
  const sA = 'sinir:' + ip + ':' + new Date().toISOString().slice(0, 13);
  const say = +(await env.SIPARIS.get(sA)) || 0;
  if (say >= 5) return json({ hata: 'cok_siparis' }, 429, cors);
  await env.SIPARIS.put(sA, String(say + 1), { expirationTtl: 3700 });

  const n = (+(await env.SIPARIS.get('sayac')) || 0) + 1;
  await env.SIPARIS.put('sayac', String(n));
  let no = 'MSG-' + String(n).padStart(4, '0');
  if (await env.SIPARIS.get('siparis:' + no)) no += '-' + Math.random().toString(36).slice(2, 5).toUpperCase();
  const kayit = { no, ...s, tutar: s.adet * FIYAT, durum: 'yeni', kargo: '', tarih: new Date().toISOString() };
  await env.SIPARIS.put('siparis:' + no, JSON.stringify(kayit));
  return json({ no, tutar: kayit.tutar }, 200, cors);
}

async function hepsi(env) {
  const out = []; let cursor;
  do {
    const l = await env.SIPARIS.list({ prefix: 'siparis:', cursor });
    const parcalar = await Promise.all(l.keys.map(k => env.SIPARIS.get(k.name)));
    for (const p of parcalar) { try { if (p) out.push(JSON.parse(p)); } catch {} }
    cursor = l.list_complete ? null : l.cursor;
  } while (cursor);
  return out.sort((a, b) => (a.tarih < b.tarih ? 1 : -1));
}

async function durumDegistir(istek, env, cors) {
  let g; try { g = await istek.json(); } catch { return json({ hata: 'istek_bozuk' }, 400, cors); }
  const no = String(g.no || '').slice(0, 20);
  const k = await env.SIPARIS.get('siparis:' + no);
  if (!k) return json({ hata: 'siparis_yok' }, 404, cors);
  const s = JSON.parse(k);
  if (g.durum != null) { if (!DURUMLAR.includes(g.durum)) return json({ hata: 'durum' }, 400, cors); s.durum = g.durum; }
  if (g.kargo != null) s.kargo = temiz(g.kargo, 'kargo');
  s.guncelleme = new Date().toISOString();
  await env.SIPARIS.put('siparis:' + no, JSON.stringify(s));
  return json({ tamam: true, siparis: s }, 200, cors);
}

const DURUM_ADI = { yeni: 'Yeni', odendi: 'Ödendi', kargolandi: 'Kargolandı', iptal: 'İptal' };
function csv(liste) {
  const h = v => { let t = String(v == null ? '' : v).replace(/\r?\n/g, ' '); if (/^[=@]|^[+\-][^\d\s]/.test(t)) t = "'" + t; return /[";]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const bas = ['Sipariş no', 'Tarih', 'Ad soyad', 'Telefon', 'E-posta', 'İl', 'İlçe', 'Adres', 'Adet', 'Tutar (TL)', 'İmza', 'Not', 'Durum', 'Kargo no'];
  const sat = liste.map(s => [s.no, new Date(s.tarih).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' }), s.ad, s.tel, s.eposta, s.il, s.ilce, s.adres,
    s.adet, s.tutar, s.imza, s.notlar, DURUM_ADI[s.durum] || s.durum, s.kargo].map(h).join(';'));
  return '\uFEFF' + [bas.join(';'), ...sat].join('\r\n');
}

export default {
  async fetch(istek, env) {
    const yol = new URL(istek.url).pathname.replace(/\/+$/, '');
    const cors = corsBasliklari(istek, env);
    if (istek.method === 'OPTIONS') return cors ? new Response(null, { status: 204, headers: cors }) : new Response(null, { status: 403 });
    if (!cors) return json({ hata: 'izinsiz_site' }, 403);
    if (!env.SIPARIS) return json({ hata: 'depo_yok', mesaj: 'SIPARIS depolama alanı bağlanmamış.' }, 503, cors);
    try {
      if (yol === '/siparis' && istek.method === 'POST') return await siparisVer(istek, env, cors);
      if (yol.startsWith('/siparis/')) {
        const yetki = await kurucuMu(istek, env);
        if (yetki === 'cok') return json({ hata: 'cok_deneme' }, 429, cors);
        if (!yetki) return json({ hata: 'kod_yanlis' }, 403, cors);
        if (yol === '/siparis/liste' && istek.method === 'GET') return json({ siparisler: await hepsi(env), fiyat: FIYAT }, 200, cors);
        if (yol === '/siparis/durum' && istek.method === 'POST') return await durumDegistir(istek, env, cors);
        if (yol === '/siparis/csv' && istek.method === 'GET')
          return new Response(csv(await hepsi(env)), { headers: { 'content-type': 'text/csv; charset=utf-8',
            'content-disposition': 'attachment; filename="siparisler.csv"', 'cache-control': 'no-store', ...cors } });
      }
      return json({ hata: 'bulunamadi' }, 404, cors);
    } catch (e) {
      return json({ hata: 'sunucu', mesaj: String(e && e.message || e).slice(0, 200) }, 500, cors);
    }
  }
};
