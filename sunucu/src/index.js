/*
 * Üç Nokta · davet kodu sunucusu (Cloudflare Worker)
 * - Davet kodunu doğrular. Kodlar burada yalnızca özet (SHA-256) olarak durur.
 * - Kurum kodları "misafir" asistanı kullanır: bir oturum en çok 5 dakika (ElevenLabs ayarı),
 *   kod başına toplam 2 oturum = toplam 10 dakika. Sayaç sunucuda tutulur, cihaz değiştirmek işe yaramaz.
 * - Geçerli koda ElevenLabs'ten tek kullanımlık imzalı bağlantı alır; anahtar burada gizli kalır.
 * Gizli ayar (Cloudflare panelinde Secret): ELEVENLABS_API_KEY
 * Ayarlar (Variables): AJAN_ANA, AJAN_MISAFIR, IZINLI_SITELER
 * Depo: KV ad alanı "KODLAR" (yalnızca kullanım sayaçları)
 */
const TUZ = 'ucnokta-sunucu-2026:';
const DAVET = {
  '9738501d3dd07a025b5f0eacc7124702d4eaf3203eeb03c48e0311ffef5acbc1': { ajan: 'misafir', toplam: 2 }, // IBCA
  '9c13075f76dec2966ea03246aa875d3ee23df2fcaf45c4972d15bae8fc02efa2': { ajan: 'misafir', toplam: 2 }, // FIDE Engelliler Komisyonu
  '870af1942490c1837049da2386ae87b8c21edfd6ca37004509293825c115bbb7': { ajan: 'misafir', toplam: 2 }, // IBSA Satranç Komitesi
  '05c83c8a98e5c8eec9dd8aaeeb66171bb2a61948ea6a763ba89398bbac14ce03': { ajan: 'misafir', toplam: 2 }, // İngiltere BCA
  'e6f1651a5c259b540a55cb8fa25f1ed69316c5efddc896d9584f7df10b27de60': { ajan: 'misafir', toplam: 2 }, // ABD USBCA
  '4e4953e064169228283f1f89364d493334e28e417d39b633769948db3130cc5d': { ajan: 'misafir', toplam: 2 }, // Almanya DBSB
  '1d5de7c52c408a1b7bb77d22175ebc3a82da9a22ce26254cdde31a5cb5543f15': { ajan: 'misafir', toplam: 2 }, // Avusturya
  'a050efa1f3eae15acf26259919839b3c53aad9358092b865bb113ae185054f83': { ajan: 'misafir', toplam: 2 }, // Arjantin ACUA
  'bbe3d94957b1228f44e5026eb1dfd77fc8b120a0f02c0f3d8a1ccb1c00768882': { ajan: 'misafir', toplam: 2 }, // Fransa AEPA
  '2219f1e0d91b37a8de3811455be9afc54003e12b0f44d03c5a9cf995ef996e0a': { ajan: 'misafir', toplam: 2 }, // Fransa FFE
  '78dfea6deedf7b3ea3dee3b0d3b8c821195afff25e78a9b10140694e4313ef36': { ajan: 'misafir', toplam: 2 }, // Kanada Québec FQE
  '0043a9d769c82b2de7ac4e31f59ed0b95d484704d3739d59433376660e00af05': { ajan: 'misafir', toplam: 2 }, // Belçika Ligue Braille
  '91811f7e3809d780bfdfa6020b63f270c9153b00c347c1b8a3f1b8c4d7c2d41b': { ajan: 'misafir', toplam: 2 }, // Arap Satranç Federasyonu
  'b379c140090d800d6f6a5751e7ddc628e820f78cd4dfa9907c54a6e1a14a198c': { ajan: 'misafir', toplam: 2 }, // Mısır
  '1f5c75ec13e9a5c96ad4283d1d9e9a461bd512eb98b218b26975a6b1e1284067': { ajan: 'misafir', toplam: 2 }, // Fas
  'ef95142be72cee5b347ae896d769e9b9919558e72d0285ab6f77347896c29810': { ajan: 'misafir', toplam: 2 }, // Tunus
  '1145365cc1da176e7f3a9760ed8502874707b2593d26d57ca513d454eae44cbe': { ajan: 'misafir', toplam: 2 }, // Suudi Arabistan Gambit
  '848e755c7343969fccd1731fc2ba45e99d99103abf9604db183f44618223e25a': { ajan: 'misafir', toplam: 2 }, // Azerbaycan
  '0e716513f89cd60425a7638452e2b35641c2f48c1076dc9436b5400470302fe8': { ajan: 'misafir', toplam: 2 }, // Hindistan AICFB
  '6e0454b2d91da74e0fe3fa0c0b4138f8a81cb97fd9c9ac9a7dc43e81fb1f6ec5': { ajan: 'misafir', toplam: 2 }, // İran
  '4549892f58b42a206acfcc9d0f06c559de73b4d3600a399df56a60c49c9755d8': { ajan: 'misafir', toplam: 2 }, // İsrail
  'f4036223ef7f7ee64c6b736f828b2cc518f6e6b518da2a6dc902ab4552b8938b': { ajan: 'misafir', toplam: 2 }, // Sırbistan
  '3444750166d899726decac784e4f20961d5222fc4a3ab25a5cdfe1e3f3aa297d': { ajan: 'misafir', toplam: 2 }, // Kuzey Makedonya
  '21789f88ca07b1ad202a12fc7e9f062a9a637bde18afb837183d5f88dd3a37a8': { ajan: 'misafir', toplam: 2 }, // Güney Afrika
  'f7ec70080cc8ece4af46aa8eacec68ea41234b5bd3f4b596736a426c78ca6c1d': { ajan: 'misafir', toplam: 2 }, // Bangladeş
  '69229d77ebf32a3b1eaf10f0d50e7799cb19026cd2ebd115f8917ae16b075d28': { ajan: 'misafir', toplam: 2 }, // Jimnastik Fed. Başkanı
  'f842a7c5a95ff4791200553d77b7b4bacf587178adc5a3787d48ae93ffe1a615': { ajan: 'ana', toplam: 0 }, // Türkiye (genel)
};

const json = (veri, durum = 200, cors = {}) =>
  new Response(JSON.stringify(veri), { status: durum, headers: { 'content-type': 'application/json; charset=utf-8', ...cors } });

function corsBasliklari(istek, env) {
  const kaynak = istek.headers.get('origin') || '';
  const izinli = (env.IZINLI_SITELER || 'https://msgsatranc.github.io,https://msgsatranc.com,https://www.msgsatranc.com').split(',').map(s => s.trim());
  if (!izinli.includes(kaynak)) return null;
  return { 'access-control-allow-origin': kaynak, 'access-control-allow-methods': 'POST, OPTIONS',
           'access-control-allow-headers': 'content-type', 'vary': 'origin' };
}

async function ozet(k) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(TUZ + k));
  return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
}

async function giris(istek, env, cors) {
  let g; try { g = await istek.json(); } catch { return json({ hata: 'istek_bozuk' }, 400, cors); }
  const kod = String(g.kod || '').replace(/\D/g, '');
  if (kod.length !== 6) return json({ hata: 'kod_gecersiz' }, 400, cors);

  const ip = istek.headers.get('cf-connecting-ip') || '-';
  const dA = 'deneme:' + ip + ':' + new Date().toISOString().slice(0, 13);
  const den = +(await env.KODLAR.get(dA)) || 0;
  if (den >= 20) return json({ hata: 'cok_deneme' }, 429, cors);

  const oz = await ozet(kod);
  const k = DAVET[oz];
  if (!k) { await env.KODLAR.put(dA, String(den + 1), { expirationTtl: 3700 }); return json({ hata: 'kod_yok' }, 403, cors); }

  const sA = 'kullanim:' + oz.slice(0, 16);
  const kul = +(await env.KODLAR.get(sA)) || 0;
  if (k.toplam && kul >= k.toplam) return json({ hata: 'kod_bitti' }, 429, cors);

  const ajan = k.ajan === 'ana' ? env.AJAN_ANA : env.AJAN_MISAFIR;
  let url;
  try {
    const y = await fetch('https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=' + encodeURIComponent(ajan),
      { headers: { 'xi-api-key': env.ELEVENLABS_API_KEY } });
    if (!y.ok) throw new Error(String(y.status));
    url = (await y.json()).signed_url;
    if (!url) throw new Error('yok');
  } catch (e) { return json({ hata: 'ses_servisi' }, 502, cors); }

  await env.KODLAR.put(sA, String(kul + 1));
  return json({ signedUrl: url, kalan: k.toplam ? k.toplam - kul - 1 : -1, ajan: k.ajan }, 200, cors);
}

export default {
  async fetch(istek, env) {
    const yol = new URL(istek.url).pathname;
    const cors = corsBasliklari(istek, env);
    if (istek.method === 'OPTIONS') return cors ? new Response(null, { status: 204, headers: cors }) : new Response(null, { status: 403 });
    if (!cors) return json({ hata: 'izinsiz_site' }, 403);
    if (yol === '/giris' && istek.method === 'POST') return giris(istek, env, cors);
    return json({ hata: 'bulunamadi' }, 404, cors);
  }
};
