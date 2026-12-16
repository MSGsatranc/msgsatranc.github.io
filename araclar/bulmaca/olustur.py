"""MSG Satranç bulmaca seti.
Lichess bulmaca arşivinden (CC0, database.lichess.org) dört seviye için bulmaca seçer:
m1 = 1 hamlede mat, mat = taş kazan, m2 = 2 hamlede mat, m3 = 3 hamlede mat.
Her seviyede yarısı beyaz, yarısı siyah oynar. Her bulmaca Stockfish ile ayrıca denetlenir.
Kullanım: zstd -dc lichess_db_puzzle.csv.zst | python3 olustur.py --stockfish /usr/games/stockfish --cikti oyna/bulmacalar.json
"""
import sys, csv, json, argparse, random
import chess, chess.engine

ap = argparse.ArgumentParser()
ap.add_argument('--stockfish', default='/usr/games/stockfish')
ap.add_argument('--cikti', default='oyna/bulmacalar.json')
ap.add_argument('--adet', type=int, default=200)
A = ap.parse_args()
YARI = A.adet // 2
ARALIK = {'m1': (400, 1500), 'mat': (700, 1700), 'm2': (800, 2000), 'm3': (1000, 2300)}
HAVUZ = {k: {'w': [], 'b': []} for k in ARALIK}
SINIR = 4000  # her seviye ve renk için toplanacak aday sayısı

def seviye(themes, moves):
    t = set(themes.split())
    if 'mateIn1' in t: return 'm1'
    if 'mateIn2' in t: return 'm2'
    if 'mateIn3' in t: return 'm3'
    if 'mate' in t: return None
    if ('crushing' in t or 'advantage' in t) and ('oneMove' in t or ('short' in t and len(moves) == 4)):
        return 'mat'
    return None

okunan = 0
for row in csv.DictReader(sys.stdin):
    okunan += 1
    try:
        pop, plays, rd, rating = int(row['Popularity']), int(row['NbPlays']), int(row['RatingDeviation']), int(row['Rating'])
    except ValueError:
        continue
    if pop < 85 or plays < 800 or rd > 90:
        continue
    moves = row['Moves'].split()
    k = seviye(row['Themes'], moves)
    if not k: continue
    lo, hi = ARALIK[k]
    if not (lo <= rating <= hi): continue
    b = chess.Board(row['FEN'])
    try:
        b.push_uci(moves[0])
    except Exception:
        continue
    renk = 'w' if b.turn == chess.WHITE else 'b'
    h = HAVUZ[k][renk]
    if len(h) < SINIR:
        h.append({'id': row['PuzzleId'], 'fen': b.fen(), 'son': moves[0], 'sol': moves[1:], 'r': rating, 'tema': row['Themes']})
    if all(len(HAVUZ[x][c]) >= SINIR for x in HAVUZ for c in 'wb'):
        break
print('okunan satır', okunan, {k: {c: len(v) for c, v in d.items()} for k, d in HAVUZ.items()}, file=sys.stderr)

eng = chess.engine.SimpleEngine.popen_uci(A.stockfish)
for o, v in (('Threads', 2), ('Hash', 128)):
    try: eng.configure({o: v})
    except Exception: pass

def mat_dogrula(p, n):
    b = chess.Board(p['fen'])
    info = eng.analyse(b, chess.engine.Limit(depth=22, time=1.5))
    sc = info['score'].pov(b.turn)
    if not sc.is_mate() or sc.mate() != n: return False
    # çözüm satırı geçerli ve gerçekten mat ile bitiyor mu?
    for u in p['sol']:
        m = chess.Move.from_uci(u)
        if m not in b.legal_moves: return False
        b.push(m)
    if not b.is_checkmate(): return False
    # ilk hamle de n hamlede mat ediyor mu?
    b2 = chess.Board(p['fen']); b2.push_uci(p['sol'][0])
    if b2.is_checkmate(): return n == 1
    i2 = eng.analyse(b2, chess.engine.Limit(depth=22, time=1.5))
    s2 = i2['score'].pov(b2.turn)
    return s2.is_mate() and s2.mate() == -(n - 1)

def tas_dogrula(p):
    b = chess.Board(p['fen'])
    multi = eng.analyse(b, chess.engine.Limit(depth=20, time=1.5), multipv=2)
    best = multi[0]
    if best['pv'][0].uci() != p['sol'][0]: return False
    s1 = best['score'].pov(b.turn)
    if s1.is_mate() or s1.score() is None or s1.score() < 200: return False
    if len(multi) > 1:
        s2 = multi[1]['score'].pov(b.turn)
        v2 = 10000 if s2.is_mate() and s2.mate() > 0 else (-10000 if s2.is_mate() else s2.score())
        if v2 > s1.score() - 150: return False   # tek doğru hamle olsun
    for u in p['sol']:
        if chess.Move.from_uci(u) not in b.legal_moves: return False
        b.push_uci(u)
    return True

sonuc = []
random.seed(64)
for k, n in (('m1', 1), ('mat', 0), ('m2', 2), ('m3', 3)):
    for c in 'wb':
        aday = sorted(HAVUZ[k][c], key=lambda p: p['r'])
        # kolaydan zora: aday listesini eşit aralıklı dilimlere bölüp her dilimden sırayla dene
        secilen = []
        dilim = max(1, len(aday) // (YARI * 3))
        sira = list(range(0, len(aday), dilim)) + [i for i in range(len(aday)) if i % dilim]
        for i in sira:
            if len(secilen) >= YARI: break
            p = aday[i]
            ok = mat_dogrula(p, n) if n else tas_dogrula(p)
            if ok: secilen.append(p)
        secilen.sort(key=lambda p: p['r'])
        print(k, c, 'seçilen', len(secilen), file=sys.stderr)
        for p in secilen:
            sonuc.append({'k': k, 'fen': p['fen'], 'son': p['son'], 'sol': p['sol'], 'r': p['r'], 'id': p['id']})
eng.quit()
# seviye içinde beyaz ve siyahı karıştır, zorluk sırasını koru
cikti = []
for k in ('m1', 'mat', 'm2', 'm3'):
    l = sorted([p for p in sonuc if p['k'] == k], key=lambda p: p['r'])
    cikti += l
json.dump({'kaynak': 'Lichess bulmaca arşivi (CC0), Stockfish ile denetlendi', 'bulmacalar': cikti}, open(A.cikti, 'w'), ensure_ascii=False, separators=(',', ':'))
print('toplam', len(cikti), file=sys.stderr)
