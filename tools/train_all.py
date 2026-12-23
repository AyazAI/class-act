"""Train every set and size three times. Run in the work folder, after prepare.py and
g++ -O3 -march=native -o anneal <repo>/tools/train.cpp"""
import os, subprocess
from concurrent.futures import ThreadPoolExecutor

SETS = {'daydream': 'apple,ice cream,hourglass,rainbow', 'lost': 'candle,envelope,umbrella,pants', 'beach': 'sailboat,t-shirt,envelope,lollipop'}
SIZES = [(2, 4), (3, 5), (4, 6), (5, 8)]     # people per table, people in the M row
SECONDS = '40'


def train(job):
    key, (k, m), seed = job
    env = {**os.environ, 'NZ': '.035', 'NT': '2000'}     # share of wrong hands during training, doodles of each kind
    print(subprocess.run(['./anneal', str(k), str(m), SECONDS, str(seed), f'nets/{key}_{k}_{seed}.txt', *SETS[key].split(',')], capture_output=True, text=True, env=env).stdout.strip(), flush=True)


with ThreadPoolExecutor(4) as pool:
    list(pool.map(train, [(d, s, i) for i in (1, 2, 3) for d in SETS for s in SIZES]))
