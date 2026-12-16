"""Appends a batch of new puzzles to the mini pool without touching the existing ones.

Usage (run from this folder): python grow.py LANG N SEED POOL.json [CAP] > new.json

POOL.json is the current pool for LANG as a JSON list of grids (each a list of row strings).
Words come from approved.<lang>.txt (minus blacklist.<lang>.txt) plus every word the pool already
uses; words that already have a clue are slightly preferred. No word appears in more than CAP
(default 6) of the new puzzles, so the same corner words don't come back every few days.
Prints how many words still need a clue in src/games/mini/clues.<lang>.ts.

Then: paste the new grids at the end of the language's list in src/games/mini/puzzles.ts, add a
batch start to MINI_BATCHES in src/games/mini/mini.ts, and write the missing clues.
"""
import json, random, sys
import wordfreq
from fill import Filler, patterns, runs

lang, n, seed, pool_path = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
cap = int(sys.argv[5]) if len(sys.argv) > 5 else 6

approved = {l.strip().upper() for l in open(f'approved.{lang}.txt') if l.strip()}
black = {l.strip().upper() for l in open(f'blacklist.{lang}.txt') if l.strip() and not l.startswith('#')}
pool = json.load(open(pool_path))
words_of = lambda g: [''.join(g[r][c] for r, c in s) for s in runs(g)]
usage = {}
for g in pool:
    for w in words_of(g):
        usage[w] = usage.get(w, 0) + 1
words = {w for w in approved | set(usage) if w not in black and w.isalpha() and 3 <= len(w) <= 6}
scores = {w: max(wordfreq.zipf_frequency(w.lower(), lang), 2.5) + (0.7 if w in usage else 0) for w in words}
rng = random.Random(seed)
pats = {5: patterns(5, 3, (2, 6), rng), 6: patterns(6, 3, (4, 8), rng)}
print(f'vocab {len(words)}, patterns 5:{len(pats[5])} 6:{len(pats[6])}', file=sys.stderr)
existing = {tuple(g) for g in pool}
out, batch, attempts = [], {}, 0
while len(out) < n and attempts < n * 60:
    attempts += 1
    size = 5 if sum(len(g) == 5 for g in out) <= sum(len(g) == 6 for g in out) else 6
    filler = Filler([w for w in words if batch.get(w, 0) < cap], scores)
    g = filler.fill(rng.choice(pats[size]), rng, usage=usage)
    if g and tuple(g) not in existing and g not in out:
        for w in words_of(g):
            usage[w] = usage.get(w, 0) + 1
            batch[w] = batch.get(w, 0) + 1
        out.append(g)
        print(len(out), attempts, '/'.join(g), file=sys.stderr)
json.dump(out, sys.stdout)
old = {w for g in pool for w in words_of(g)}
new = sorted({w for g in out for w in words_of(g)} - old)
print(f'{len(out)} puzzles from {attempts} attempts; {len(new)} words need clues: {" ".join(new)}', file=sys.stderr)
