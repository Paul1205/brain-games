import json, sys
sys.path.insert(0, '.')
from fill import runs
pool = json.load(open(sys.argv[1]))
ws = {}
for g in pool:
    for s in runs(g):
        w = ''.join(g[r][c] for r, c in s)
        ws[w] = ws.get(w, 0) + 1
print(len(ws))
print(' '.join(sorted(ws)))
