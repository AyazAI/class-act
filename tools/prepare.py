"""Download the doodles and turn each one into 36 squares. Run it in an empty work folder; needs numpy."""
import json, os, urllib.parse, urllib.request
from multiprocessing import Pool
import numpy as np

KINDS = ['apple', 'ice cream', 'hourglass', 'rainbow', 'candle', 'envelope', 'umbrella', 'pants', 'sailboat', 't-shirt', 'lollipop']
KEEP = 9000


def one(kind):
    path = f'data/{kind}.ndjson'
    if not os.path.exists(path):
        # The first 11 MB of each file holds more than enough.
        q = urllib.request.Request('https://storage.googleapis.com/quickdraw_dataset/full/simplified/' + urllib.parse.quote(kind) + '.ndjson', headers={'Range': 'bytes=0-11000000'})
        with urllib.request.urlopen(q) as r, open(path, 'wb') as f: f.write(r.read())
    rng = np.random.default_rng(sum(map(ord, kind)))
    rows = []
    for line in open(path, 'rb'):
        if len(rows) >= KEEP: break
        try: d = json.loads(line)
        except ValueError: continue         # the cut-off last line
        if not d['recognized']: continue
        pts = []
        for s in d['drawing']:
            x, y = np.array(s[0], float), np.array(s[1], float)
            for i, k in enumerate(np.hypot(np.diff(x), np.diff(y))):
                n = max(1, int(round(k / 2)))
                t = (np.arange(n) + .5) / n
                pts.append(np.c_[x[i] + t * (x[i + 1] - x[i]), y[i] + t * (y[i + 1] - y[i]), np.full(n, k / n)])
        if not pts: continue
        p = np.concatenate(pts)
        lo, hi = p[:, :2].min(0), p[:, :2].max(0)
        size = (hi - lo).max() + 1e-6
        # People don't fill the grid perfectly, so vary the size, the position and what counts as "a line in the square".
        zoom = rng.uniform(.90, 1.0)
        slack = (1 - zoom) / 2
        u = (p[:, :2] - (lo + hi) / 2) / size * zoom + .5 + rng.uniform(-slack, slack, 2)
        length, _, _ = np.histogram2d(u[:, 1], u[:, 0], bins=6, range=[[0, 1], [0, 1]], weights=p[:, 2] / size * zoom * 6)
        rows.append((length > rng.uniform(.2, .4)).astype('u1').ravel())
    return kind, np.array(rows)


if __name__ == '__main__':
    os.makedirs('data', exist_ok=True); os.makedirs('bin', exist_ok=True); os.makedirs('nets', exist_ok=True)
    with Pool() as p: r = dict(p.map(one, KINDS))
    np.savez('bits.npz', **r)
    for kind, v in r.items(): v.tofile(f'bin/{kind}.bin')
