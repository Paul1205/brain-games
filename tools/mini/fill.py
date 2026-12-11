"""Offline generator for the dense mini crossword pool (src/games/mini/puzzles.ts).

Usage (run from this folder): python fill.py LANG N_PUZZLES VOCAB_TOP SEED [EXISTING.json] > out.json

Needs: pip install wordfreq english-words spylls, and for Romanian the Hunspell dictionary
(apt-get install hunspell-ro, read from /usr/share/hunspell). Words come from the most frequent
VOCAB_TOP words, must be in the dictionary, must not be in blacklist.<lang>.txt and, if
approved.<lang>.txt exists, must be in it. Given EXISTING.json, puzzles that are still valid are
kept and only the rest are regenerated. Every word used needs a clue in src/games/mini/clues.<lang>.ts.
"""
import json, random, sys, unicodedata
import wordfreq

FOLD = str.maketrans({'ș': 's', 'ş': 's', 'ț': 't', 'ţ': 't', 'ă': 'a', 'â': 'a', 'î': 'i'})


def fold(w):
    w = w.lower().translate(FOLD)
    return unicodedata.normalize('NFD', w).encode('ascii', 'ignore').decode()


def load_blacklist(lang):
    try:
        return {l.strip().upper() for l in open(f'blacklist.{lang}.txt') if l.strip() and not l.startswith('#')}
    except FileNotFoundError:
        return set()


def vocab(lang, top):
    black = load_blacklist(lang)
    minlen = 3
    out = {}
    try:
        approved = {l.strip() for l in open(f'approved.{lang}.txt') if l.strip()}
    except FileNotFoundError:
        approved = None
    if lang == 'en':
        from english_words import get_english_words_set
        web2 = get_english_words_set(['web2'], lower=False, alpha=True)

        def ok(w):
            if w in web2:
                return True
            for suf, add in (('s', ''), ('es', ''), ('ed', ''), ('ed', 'e'), ('d', ''), ('ing', ''), ('ing', 'e'), ('er', ''), ('ly', '')):
                if w.endswith(suf) and (w[: -len(suf)] + add) in web2:
                    return True
            return False
    else:
        from spylls.hunspell import Dictionary
        d = Dictionary.from_files('/usr/share/hunspell/ro_RO')

        def ok(w):
            return d.lookup(w.replace('ş', 'ș').replace('ţ', 'ț').replace('Ş', 'Ș').replace('Ţ', 'Ț'))
    for w in wordfreq.top_n_list(lang, top):
        raw = w
        w = fold(w)
        if not w.isalpha() or not w.isascii() or not (minlen <= len(w) <= 6):
            continue
        if not ok(raw):
            continue
        W = w.upper()
        if W in black or W in out or (approved is not None and W not in approved):
            continue
        out[W] = wordfreq.zipf_frequency(raw, lang)
    return out


def runs(pattern):
    """pattern: list of strings with '#' for black, '.' white. Returns slots as lists of (r,c)."""
    R, C = len(pattern), len(pattern[0])
    slots = []
    for r in range(R):
        c = 0
        while c < C:
            if pattern[r][c] != '#':
                s = c
                while c < C and pattern[r][c] != '#':
                    c += 1
                slots.append([(r, k) for k in range(s, c)])
            else:
                c += 1
    for c in range(C):
        r = 0
        while r < R:
            if pattern[r][c] != '#':
                s = r
                while r < R and pattern[r][c] != '#':
                    r += 1
                slots.append([(k, c) for k in range(s, r)])
            else:
                r += 1
    return slots


def valid_pattern(p, minlen):
    R, C = len(p), len(p[0])
    sl = runs(p)
    if any(len(s) < minlen for s in sl):
        return False
    # connected
    whites = [(r, c) for r in range(R) for c in range(C) if p[r][c] != '#']
    seen, stack = {whites[0]}, [whites[0]]
    while stack:
        r, c = stack.pop()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (r + dr, c + dc)
            if 0 <= n[0] < R and 0 <= n[1] < C and p[n[0]][n[1]] != '#' and n not in seen:
                seen.add(n)
                stack.append(n)
    if len(seen) != len(whites):
        return False
    # every row and column has at least one word (no fully-black lines)
    if any(all(ch == '#' for ch in row) for row in p) or any(all(p[r][c] == '#' for r in range(R)) for c in range(C)):
        return False
    return True


def patterns(size, minlen, nblack_range, rng, tries=20000):
    found = set()
    cells = [(r, c) for r in range(size) for c in range(size)]
    for _ in range(tries):
        k = rng.randint(*nblack_range)
        g = [['.'] * size for _ in range(size)]
        placed = 0
        while placed < k:
            r, c = rng.choice(cells)
            if g[r][c] == '#':
                continue
            g[r][c] = '#'
            g[size - 1 - r][size - 1 - c] = '#'  # 180° symmetry
            placed = sum(row.count('#') for row in g)
        p = tuple(''.join(row) for row in g)
        if p not in found and valid_pattern(p, minlen):
            found.add(p)
    return sorted(found)


class Filler:
    def __init__(self, words, scores):
        self.scores = scores
        self.by_len = {}
        self.index = {}
        for w in words:
            self.by_len.setdefault(len(w), set()).add(w)
            for i, ch in enumerate(w):
                self.index.setdefault((len(w), i, ch), set()).add(w)

    def cands(self, pat):
        L = len(pat)
        sets = [self.index.get((L, i, ch), set()) for i, ch in enumerate(pat) if ch != '.']
        if not sets:
            return self.by_len.get(L, set())
        sets.sort(key=len)
        out = set(sets[0])
        for s in sets[1:]:
            out &= s
            if not out:
                break
        return out

    def fill(self, pattern, rng, budget=20000, usage=None):
        usage = usage or {}
        slots = runs(pattern)
        grid = [list(row) for row in pattern]
        used = set()
        nodes = [0]

        def pat(s):
            return ''.join(grid[r][c] for r, c in s)

        def rec(open_slots):
            nodes[0] += 1
            if nodes[0] > budget:
                return False
            if not open_slots:
                return True
            best, bc = None, None
            for s in open_slots:
                c = self.cands(pat(s)) - used
                if not c:
                    return False
                if bc is None or len(c) < len(bc):
                    best, bc = s, c
            # prefer common words, avoid overusing a word across the pool, plus noise
            order = sorted(bc, key=lambda w: -(self.scores[w] - 0.8 * usage.get(w, 0) + rng.random() * 6))[:60]
            rest = [s for s in open_slots if s is not best]
            for w in order:
                saved = [grid[r][c] for r, c in best]
                for (r, c), ch in zip(best, w):
                    grid[r][c] = ch
                # words completed by this placement must be unique too
                used.add(w)
                completed = [pat(s) for s in rest if '.' not in pat(s)]
                if len(set(completed)) == len(completed) and w not in completed and not (set(completed) & (used - {w})) and all(x in self.scores for x in completed):
                    for x in completed:
                        used.add(x)
                    still = [s for s in rest if '.' in pat(s)]
                    if rec(still):
                        return True
                    for x in completed:
                        used.discard(x)
                used.discard(w)
                for (r, c), ch in zip(best, saved):
                    grid[r][c] = ch
            return False

        if rec(slots):
            return [''.join(row) for row in grid]
        return None


def main():
    lang, n, top, seed = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
    rng = random.Random(seed)
    voc = vocab(lang, top)
    minlen = 3
    f = Filler(list(voc), voc)
    pats = {5: patterns(5, minlen, (2, 6), rng), 6: patterns(6, minlen, (4, 8), rng)}
    print(f'vocab {len(voc)}, patterns 5:{len(pats[5])} 6:{len(pats[6])}', file=sys.stderr)
    out, usage, attempts = [], {}, 0
    if len(sys.argv) > 5:  # keep earlier puzzles whose words are all still allowed
        for g in json.load(open(sys.argv[5])):
            words = [''.join(g[r][c] for r, c in s) for s in runs(g)]
            if all(w in voc for w in words) and g not in out and len(set(words)) == len(words):
                out.append(g)
                for w in words:
                    usage[w] = usage.get(w, 0) + 1
        print(f'kept {len(out)}', file=sys.stderr)
    while len(out) < n and attempts < n * 40:
        attempts += 1
        size = 5 if sum(len(g) == 5 for g in out) <= sum(len(g) == 6 for g in out) else 6
        p = rng.choice(pats[size])
        g = f.fill(p, rng, usage=usage)
        if g and g not in out:
            words = [''.join(g[r][c] for r, c in s) for s in runs(g)]
            for w in words:
                usage[w] = usage.get(w, 0) + 1
            out.append(g)
            print(len(out), attempts, g, file=sys.stderr)
    json.dump(out, sys.stdout)
    words = sorted({''.join(g[r][c] for r, c in s) for g in out for s in runs(g)})
    print(f'{len(out)} puzzles from {attempts} attempts, {len(words)} unique words', file=sys.stderr)


if __name__ == '__main__':
    main()
