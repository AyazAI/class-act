"""Pick the best trained net for each set and size, test it on doodles it never saw, and write ../nets.js.

Rows 0-3999 of each kind of doodle are for training, 4000-5499 for choosing between nets,
and 5500 onward are only touched here, for the numbers the page and README quote.
"""
import json, os, sys
import numpy as np

here = os.path.dirname(os.path.abspath(__file__))
work = sys.argv[1]                      # folder with bits.npz, data/ and nets/
SETS = {
    'daydream': ('Daydream', ['apple', 'ice cream', 'hourglass', 'rainbow']),
    'lost': ('Lost property', ['candle', 'envelope', 'umbrella', 'pants']),
    'beach': ('Beach bag', ['sailboat', 't-shirt', 'envelope', 'lollipop']),
}
SIZES = [(2, 4), (3, 5), (4, 6), (5, 8)]
bits = np.load(os.path.join(work, 'bits.npz'))
CELL = [[((c // 3) + (q // 2) * 3) * 6 + c % 3 + (q % 2) * 3 for c in range(9)] for q in range(4)]


def load(path, k, m):
    rows = [list(map(int, l.split())) for l in open(path)]
    e = 4 * k
    return dict(eyes=rows[:e], mids=rows[e:e + m], outs=rows[e + m:e + m + 4], k=k)


def forward(net, x, slip=0, rng=None, asleep=None):
    """asleep: index into eyes+middles of one person whose hand never goes up."""
    k = net['k']
    h = np.stack([(x[:, CELL[i // k]] @ np.array(r[:9]) >= r[9]) for i, r in enumerate(net['eyes'])], 1).astype(int)
    if slip: h ^= rng.random(h.shape) < slip
    if asleep is not None and asleep < h.shape[1]: h[:, asleep] = 0
    m = np.stack([(h @ np.array(r[:-1]) >= r[-1]) for r in net['mids']], 1).astype(int)
    if slip: m ^= rng.random(m.shape) < slip
    if asleep is not None and asleep >= h.shape[1]: m[:, asleep - h.shape[1]] = 0
    return h, m, np.stack([m @ np.array(r[:-1]) + r[-1] for r in net['outs']], 1)


def score(o, y):
    """A tie for first place counts as wrong."""
    t = o[np.arange(len(y)), y]
    return float(((o >= t[:, None]).sum(1) == 1).mean())


def split(kinds, a, b):
    x = np.concatenate([bits[c][a:b] for c in kinds]).astype(int)
    return x, np.repeat(np.arange(4), [len(bits[c][a:b]) for c in kinds])


def learn(net, kinds, rounds=(4, 8, 12, 16, 24, 40), classes=60):
    """Lesson 2: only the four answer cards learn, by the rule printed on their sheets."""
    x, y = split(kinds, 0, 4000)
    xt, yt = split(kinds, 5500, None)
    pick = np.random.default_rng(1).permutation(len(xt))[:2000]
    mt, yt = np.c_[forward(net, xt[pick])[1], np.ones(2000, int)], yt[pick]
    got = {r: [] for r in rounds}
    for seed in range(classes):
        rng = np.random.default_rng(seed)
        w = np.zeros((4, len(net['mids']) + 1), int)      # the last column is "always", which counts as a hand that is up
        order = np.concatenate([rng.permutation(4) for _ in range(max(rounds) // 4)])   # each kind once in every four
        for n, c in enumerate(order, 1):
            i = rng.integers(4000) + 4000 * c
            m = np.append(forward(net, x[i:i + 1])[1][0], 1)
            s = w @ m
            rivals = [a for a in range(4) if a != c and s[a] >= s[c]]
            if rivals:
                w[c] += m
                for a in rivals: w[a] -= m
            if n in got: got[n].append(score(mt @ w.T, yt))
    return {r: round(float(np.median(v)), 3) for r, v in got.items()}


out, table = {}, []
for key, (title, kinds) in SETS.items():
    xv, yv = split(kinds, 4000, 5500)
    xt, yt = split(kinds, 5500, None)
    nets = {}
    for k, m in SIZES:
        best = None
        for seed in range(1, 10):
            p = os.path.join(work, 'nets', f'{key}_{k}_{seed}.txt')
            if not os.path.exists(p): continue
            net = load(p, k, m)
            rng = np.random.default_rng(0)
            v = score(forward(net, xv)[2], yv) + score(forward(net, xv, .03, rng)[2], yv)
            if best is None or v > best[0]: best = (v, net)
        net = best[1]
        low = min(r[-1] + sum(w for w in r[:-1] if w < 0) for r in net['outs'])
        for r in net['outs']: r[-1] -= low          # same shift for all four, so nobody has to hold up minus two fingers
        high = max(r[-1] + sum(w for w in r[:-1] if w > 0) for r in net['outs'])
        rng = np.random.default_rng(5)
        o = forward(net, xt)[2]
        people = 4 * k + m
        stats = dict(
            right=round(score(o, yt), 3),
            each=[round(score(o[yt == c], yt[yt == c]), 3) for c in range(4)],
            tie=round(float(((o == o.max(1)[:, None]).sum(1) > 1).mean()), 3),
            slip2=round(score(forward(net, xt, .02, rng)[2], yt), 3),
            slip5=round(score(forward(net, xt, .05, rng)[2], yt), 3),
            asleep=round(float(np.mean([score(forward(net, xt, asleep=i)[2], yt) for i in range(people)])), 3),
            worst=round(float(np.min([score(forward(net, xt, asleep=i)[2], yt) for i in range(people)])), 3),
            learn=learn(net, kinds), fingers=high)
        nets[people + 4] = dict(k=k, eyes=net['eyes'], mids=net['mids'], outs=net['outs'], stats=stats)
        table.append((key, people + 4, len(yt), stats))
    out[key] = dict(title=title, kinds=kinds, nets=nets)
for t in table: print(*t)

# Doodles shipped with the page: test rows in file order, not picked by hand.
def doodles(kind, n):
    r, seen = [], 0
    for line in open(os.path.join(work, 'data', kind + '.ndjson')):
        d = json.loads(line)
        if not d['recognized'] or all(len(s[0]) < 2 for s in d['drawing']): continue
        seen += 1
        if seen <= 5500: continue
        st = [s for s in d['drawing'] if len(s[0]) > 1]
        xs = [v for s in st for v in s[0]]; ys = [v for s in st for v in s[1]]
        size = max(max(xs) - min(xs), max(ys) - min(ys)) or 1
        f = 570 / size
        cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
        r.append([[c for p in zip(s[0], s[1]) for c in (round(300 + (p[0] - cx) * f), round(300 + (p[1] - cy) * f))] for s in st])
        if len(r) == n: return r

pics = {k: doodles(k, 40) for k in sorted({k for _, ks in SETS.values() for k in ks})}
with open(os.path.join(here, '..', 'nets.js'), 'w') as f:
    f.write('// Made by tools/evaluate.py. Doodles: Quick, Draw! dataset by Google, CC BY 4.0.\n')
    f.write('const SETS = ' + json.dumps(out, separators=(',', ':')) + ';\nconst DOODLES = ' + json.dumps(pics, separators=(',', ':')) + ";\nif (typeof module !== 'undefined') module.exports = { SETS, DOODLES };\n")
