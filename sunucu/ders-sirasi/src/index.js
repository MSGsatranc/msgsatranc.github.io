// MSG Satranç · özel ders sırası (Cloudflare Worker + Durable Object)
// POST /sira/gir     {id}  -> {durum:'hazir'} | {durum:'bekle', sira, tahminDk}
// POST /sira/kontrol {id}  -> aynı cevap; ders sürerken her 20 sn çağrılır (canlılık)
// POST /sira/bitir   {id}
// GET  /yonetici/durum   başlık: x-yonetici-sifresi  -> {aktif, kapasite, bekleyen, bugun:{ders, dakika}}
// Gizli ayar: YONETICI_SIFRESI (Cloudflare panelinde "Secret" olarak)

const BEKLEME_ZAMAN_ASIMI = 30e3;   // sıradaki 30 sn ses vermezse çıkar
const DERS_ZAMAN_ASIMI = 70e3;      // derstekinden 70 sn ses gelmezse yer boşalır

export class Sira {
  constructor(state, env) {
    this.state = state; this.env = env;
    this.aktif = new Map(); this.bekleyen = []; this.son = new Map();
    this.state.blockConcurrencyWhile(async () => {
      const k = await this.state.storage.get('kayit');
      if (k) { this.aktif = new Map(k.aktif); this.bekleyen = k.bekleyen; this.son = new Map(k.son); }
    });
  }
  async kaydet() { await this.state.storage.put('kayit', { aktif: [...this.aktif], bekleyen: this.bekleyen, son: [...this.son] }); }
  kapasite() { return Math.max(1, parseInt(this.env.KAPASITE || '4', 10)); }
  async gunluk(dk) {
    const g = new Date().toISOString().slice(0, 10);
    const s = (await this.state.storage.get('gun:' + g)) || { ders: 0, dakika: 0 };
    if (dk === 'ders') s.ders++; else if (dk) s.dakika += dk;
    if (dk) await this.state.storage.put('gun:' + g, s);
    return s;
  }
  async temizle() {
    const t = Date.now(), azami = (parseInt(this.env.DERS_DAKIKA || '20', 10) + 10) * 60e3;
    for (const [id, a] of this.aktif) if (t - (this.son.get(id) || 0) > DERS_ZAMAN_ASIMI || t - a.bas > azami) await this.cik(id);
    this.bekleyen = this.bekleyen.filter(id => t - (this.son.get(id) || 0) < BEKLEME_ZAMAN_ASIMI);
    while (this.aktif.size < this.kapasite() && this.bekleyen.length) {
      const id = this.bekleyen.shift(); this.aktif.set(id, { bas: Date.now() }); await this.gunluk('ders');
    }
  }
  async cik(id) {
    const a = this.aktif.get(id);
    if (a) { this.aktif.delete(id); await this.gunluk(Math.round((Date.now() - a.bas) / 60e3)); }
    this.bekleyen = this.bekleyen.filter(x => x !== id); this.son.delete(id);
  }
  cevap(id) {
    if (this.aktif.has(id)) return { durum: 'hazir' };
    const i = this.bekleyen.indexOf(id);
    if (i < 0) return { durum: 'yok' };
    const dk = parseInt(this.env.DERS_DAKIKA || '20', 10);
    return { durum: 'bekle', sira: i + 1, tahminDk: Math.ceil((i + 1) / this.kapasite()) * dk };
  }
  async fetch(istek) {
    const yol = new URL(istek.url).pathname;
    if (yol === '/yonetici/durum') {
      await this.temizle(); await this.kaydet();
      return Response.json({ aktif: this.aktif.size, kapasite: this.kapasite(), bekleyen: this.bekleyen.length, bugun: await this.gunluk() });
    }
    const { id } = await istek.json().catch(() => ({}));
    if (!id || !/^[a-z0-9-]{8,64}$/i.test(id)) return Response.json({ hata: 'kimlik' }, { status: 400 });
    if (yol === '/sira/bitir') { await this.cik(id); await this.temizle(); await this.kaydet(); return Response.json({ durum: 'bitti' }); }
    this.son.set(id, Date.now());
    if (yol === '/sira/gir' && !this.aktif.has(id) && !this.bekleyen.includes(id)) this.bekleyen.push(id);
    await this.temizle(); await this.kaydet();
    return Response.json(this.cevap(id));
  }
}

function cors(istek, env, yanit) {
  const k = istek.headers.get('Origin') || '';
  const izin = (env.IZINLI_SITELER || '').split(',').map(s => s.trim());
  const h = new Headers(yanit.headers);
  if (izin.includes(k)) { h.set('Access-Control-Allow-Origin', k); h.set('Vary', 'Origin'); }
  h.set('Access-Control-Allow-Methods', 'GET,POST,OPTIONS'); h.set('Access-Control-Allow-Headers', 'content-type,x-yonetici-sifresi');
  return new Response(yanit.body, { status: yanit.status, headers: h });
}

export default {
  async fetch(istek, env) {
    if (istek.method === 'OPTIONS') return cors(istek, env, new Response(null, { status: 204 }));
    const yol = new URL(istek.url).pathname;
    const sira = env.SIRA.get(env.SIRA.idFromName('ozel-ders'));
    if (yol === '/yonetici/durum') {
      if (!env.YONETICI_SIFRESI || istek.headers.get('x-yonetici-sifresi') !== env.YONETICI_SIFRESI)
        return cors(istek, env, Response.json({ hata: 'yetki' }, { status: 401 }));
      return cors(istek, env, await sira.fetch(istek));
    }
    if (istek.method === 'POST' && ['/sira/gir', '/sira/kontrol', '/sira/bitir'].includes(yol)) {
      const k = istek.headers.get('Origin') || '';
      if (!(env.IZINLI_SITELER || '').split(',').map(s => s.trim()).includes(k)) return Response.json({ hata: 'site' }, { status: 403 });
      return cors(istek, env, await sira.fetch(istek));
    }
    return cors(istek, env, new Response('MSG Satranç ders sırası', { status: 200 }));
  }
};
