#!/usr/bin/env python3
"""Rakibime Hazırlan arşivi.

Lichess'te yayınlanan Türkiye turnuvalarının oyunlarını indirir, her oyunun
açılışını bulur ve oyuncu başına arama dosyaları yazar:

  konular/rakibime-hazirlan/veri/oyuncular.json   arama listesi
  konular/rakibime-hazirlan/veri/k/XX.json         oyuncuların oyunları (256 kova)

İndirilen turnuvalar araclar/rakip/onbellek/ içinde saklanır; biten bir
turnuva bir daha indirilmez.

Kullanım:
  python3 olustur.py --acilislar /yol/chess-openings          (Lichess'ten indir)
  python3 olustur.py --acilislar ... --pgn-klasoru ornek/     (yalnızca yerel PGN)
"""
import argparse, collections, gzip, hashlib, io, json, os, re, sys, time, unicodedata
import urllib.request, urllib.parse, urllib.error

import chess, chess.pgn

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
VERI = os.path.join(KOK, 'konular', 'rakibime-hazirlan', 'veri')
ONBELLEK = os.path.join(KOK, 'araclar', 'rakip', 'onbellek')
CIKARILAN = os.path.join(KOK, 'araclar', 'rakip', 'cikarilanlar.txt')
ARAMALAR = ['Türkiye', 'Turkiye', 'Turkey', 'Turkish', 'TSF', 'Türkiye Satranç', 'İstanbul', 'Istanbul',
            'Ankara', 'İzmir', 'Izmir', 'Antalya', 'Bursa', 'Kocaeli', 'Bolu', 'Siirt', 'Diyarbakır', 'Konya']
TR_IZ = re.compile(r'türk|turk|tsf|istanbul|ankara|izmir|antalya|bursa|kocaeli|bolu|siirt|diyarbak|konya'
                   r'|eskişehir|eskisehir|kayseri|trabzon|samsun|mersin|gaziantep|adana|denizli|muğla|mugla', re.I)
UA = 'MSGsatranc.com Rakibime Hazirlan arsivi (https://msgsatranc.github.io)'


# ---------- açılışlar ----------
def acilis_tablosu(klasor):
    tablo = {}
    for h in 'abcde':
        with open(os.path.join(klasor, h + '.tsv'), encoding='utf-8') as f:
            next(f)
            for satir in f:
                eco, ad, pgn = satir.rstrip('\n').split('\t')
                b = chess.Board()
                try:
                    for t in re.sub(r'\d+\.', ' ', pgn).split():
                        b.push_san(t)
                except ValueError:
                    continue
                tablo[b.epd()] = (eco, ad)
    return tablo


def acilis_bul(oyun, tablo):
    b = oyun.board()
    son = None
    for i, h in enumerate(oyun.mainline_moves()):
        if i >= 40:
            break
        b.push(h)
        a = tablo.get(b.epd())
        if a:
            son = a
    return son


# ---------- isimler ----------
def sade(s):
    s = s.replace('İ', 'i').replace('I', 'ı').lower()
    s = s.replace('ı', 'i')
    s = unicodedata.normalize('NFKD', s)
    s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def isim_anahtari(ad):
    p = sorted(sade(ad).split())
    return ' '.join(p)


def guzel_isim(ad):
    ad = ad.strip()
    if ',' in ad:
        soy, _, ilk = ad.partition(',')
        ad = (ilk.strip() + ' ' + soy.strip()).strip()
    return re.sub(r'\s+', ' ', ad)


# ---------- Lichess ----------
def indir(url, json_mu=False, deneme=5):
    for i in range(deneme):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers={
                'User-Agent': UA, 'Accept': 'application/json' if json_mu else 'application/x-chess-pgn'}), timeout=120)
            v = r.read().decode('utf-8', 'replace')
            time.sleep(1.2)
            return json.loads(v) if json_mu else v
        except urllib.error.HTTPError as e:
            if e.code == 429:
                print('  429, 65 sn bekleniyor', flush=True); time.sleep(65); continue
            if e.code == 404:
                return None
            print('  hata', e.code, url, flush=True); time.sleep(5)
        except Exception as e:
            print('  hata', e, url, flush=True); time.sleep(5)
    return None


def turnuvalari_bul():
    bulunan = {}
    for q in ARAMALAR:
        for sayfa in range(1, 21):
            v = indir('https://lichess.org/api/broadcast/search?' + urllib.parse.urlencode({'q': q, 'page': sayfa}), True)
            if not v:
                break
            sonuc = v.get('currentPageResults') or v.get('results') or []
            for x in sonuc:
                tur = x.get('tour') or x
                tid, ad = tur.get('id'), tur.get('name') or ''
                if not tid:
                    continue
                metin = ad + ' ' + (tur.get('description') or '') + ' ' + json.dumps(tur.get('info') or {}, ensure_ascii=False)
                if TR_IZ.search(metin):
                    bulunan[tid] = {'ad': ad, 'bitti': bool(tur.get('finishedAt') or tur.get('finished')
                                                            or (x.get('round') or {}).get('finished'))}
            if not v.get('nextPage'):
                break
        print(f'"{q}" sonrası {len(bulunan)} turnuva', flush=True)
    return bulunan


def pgnleri_topla(yerel):
    """(kaynak, pgn metni) çiftleri döndürür."""
    if yerel:
        for ad in sorted(os.listdir(yerel)):
            if ad.endswith('.pgn'):
                yield ad, open(os.path.join(yerel, ad), encoding='utf-8').read()
        return
    os.makedirs(ONBELLEK, exist_ok=True)
    durum_yol = os.path.join(ONBELLEK, 'durum.json')
    durum = json.load(open(durum_yol)) if os.path.exists(durum_yol) else {}
    turnuvalar = turnuvalari_bul()
    for tid, b in turnuvalar.items():
        yol = os.path.join(ONBELLEK, tid + '.pgn.gz')
        if os.path.exists(yol) and durum.get(tid, {}).get('bitti'):
            continue
        pgn = indir(f'https://lichess.org/api/broadcast/{tid}.pgn')
        if pgn is None:
            continue
        with gzip.open(yol, 'wt', encoding='utf-8') as f:
            f.write(pgn)
        durum[tid] = b
        print('  indirildi:', b['ad'][:70], flush=True)
    json.dump(durum, open(durum_yol, 'w'), ensure_ascii=False, indent=0, sort_keys=True)
    for ad in sorted(os.listdir(ONBELLEK)):
        if ad.endswith('.pgn.gz'):
            with gzip.open(os.path.join(ONBELLEK, ad), 'rt', encoding='utf-8') as f:
                yield ad, f.read()


# ---------- arşiv ----------
def cikarilanlar():
    s = set()
    if os.path.exists(CIKARILAN):
        for satir in open(CIKARILAN, encoding='utf-8'):
            satir = satir.split('#')[0].strip()
            if satir:
                s.add(satir if satir.isdigit() else isim_anahtari(satir))
    return s


def kova(anahtar):
    return hashlib.sha1(anahtar.encode()).hexdigest()[:2]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--acilislar', required=True)
    ap.add_argument('--pgn-klasoru')
    a = ap.parse_args()

    tablo = acilis_tablosu(a.acilislar)
    print(len(tablo), 'açılış konumu', flush=True)
    yasak = cikarilanlar()

    oyuncu = {}             # anahtar -> {'adlar': Counter, 'fide': str, 'oyunlar': []}
    ad_fide = {}            # isim anahtarı -> fide (aynı kişiyi birleştirmek için)
    gorulen = set()
    toplam = 0
    for kaynak, metin in pgnleri_topla(a.pgn_klasoru):
        akis = io.StringIO(metin)
        while True:
            try:
                oyun = chess.pgn.read_game(akis)
            except Exception:
                continue
            if oyun is None:
                break
            h = oyun.headers
            sonuc = h.get('Result', '*')
            if sonuc not in ('1-0', '0-1', '1/2-1/2'):
                continue
            beyaz, siyah = h.get('White', '').strip(), h.get('Black', '').strip()
            if not beyaz or not siyah or beyaz == '?' or siyah == '?':
                continue
            hamleler = list(oyun.mainline_moves())
            if len(hamleler) < 2:
                continue
            url = h.get('GameURL') or (h.get('Site') if 'lichess.org' in h.get('Site', '') else '')
            imza = url or (h.get('Event', '') + h.get('Round', '') + beyaz + siyah + h.get('Date', ''))
            if imza in gorulen:
                continue
            gorulen.add(imza)
            ac = acilis_bul(oyun, tablo)
            eco, acad = (ac if ac else (h.get('ECO', ''), ''))
            tarih = h.get('Date', '').replace('.', '-')
            if not re.match(r'^\d{4}-\d\d-\d\d$', tarih):
                tarih = (h.get('UTCDate', '') or '').replace('.', '-')
            puan = {'1-0': 1.0, '0-1': 0.0, '1/2-1/2': 0.5}[sonuc]
            toplam += 1
            for renk, ad, fide, rakip in (('b', beyaz, h.get('WhiteFideId', ''), siyah),
                                          ('s', siyah, h.get('BlackFideId', ''), beyaz)):
                fide = fide if fide.isdigit() and fide != '0' else ''
                ia = isim_anahtari(ad)
                if not ia:
                    continue
                if fide:
                    ad_fide.setdefault(ia, fide)
                anahtar = 'f' + fide if fide else 'n' + ia
                k = oyuncu.setdefault(anahtar, {'adlar': collections.Counter(), 'fide': fide, 'oyunlar': []})
                k['adlar'][guzel_isim(ad)] += 1
                k['oyunlar'].append({
                    't': tarih, 'e': h.get('Event', ''), 'r': renk, 'k': guzel_isim(rakip),
                    'p': puan if renk == 'b' else 1 - puan, 'c': eco, 'a': acad, 'u': url})

    # FIDE numarasız kayıtları, aynı isimli tek FIDE kaydıyla birleştir
    for anahtar in [x for x in oyuncu if x.startswith('n')]:
        f = ad_fide.get(anahtar[1:])
        if f and ('f' + f) in oyuncu:
            hedef = oyuncu['f' + f]
            hedef['oyunlar'] += oyuncu[anahtar]['oyunlar']
            hedef['adlar'] += oyuncu[anahtar]['adlar']
            del oyuncu[anahtar]

    os.makedirs(os.path.join(VERI, 'k'), exist_ok=True)
    for ad in os.listdir(os.path.join(VERI, 'k')):
        os.remove(os.path.join(VERI, 'k', ad))
    liste, kovalar = [], collections.defaultdict(dict)
    for anahtar, k in oyuncu.items():
        ad = k['adlar'].most_common(1)[0][0]
        if (k['fide'] and k['fide'] in yasak) or isim_anahtari(ad) in yasak:
            continue
        oy = sorted(k['oyunlar'], key=lambda o: o['t'], reverse=True)
        kv = kova(anahtar)
        liste.append([ad, anahtar, len(oy), k['fide']])
        kovalar[kv][anahtar] = {'ad': ad, 'fide': k['fide'], 'oyunlar': oy}
    liste.sort(key=lambda x: (-x[2], x[0]))
    for kv, icerik in kovalar.items():
        with open(os.path.join(VERI, 'k', kv + '.json'), 'w', encoding='utf-8') as f:
            json.dump(icerik, f, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    with open(os.path.join(VERI, 'oyuncular.json'), 'w', encoding='utf-8') as f:
        json.dump({'guncelleme': time.strftime('%Y-%m-%d'), 'oyunSayisi': toplam, 'oyuncular': liste},
                  f, ensure_ascii=False, separators=(',', ':'))
    print(f'{toplam} oyun, {len(liste)} oyuncu yazıldı', flush=True)


if __name__ == '__main__':
    main()
