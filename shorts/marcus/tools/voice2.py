"""Episode 2: Ben's one take with its gaps tightened, 1.25x speed and slightly higher, plus src/timing2.js. python3 tools/voice2.py"""
import json, re, subprocess
import numpy as np
SR, SRC, OUT, K = 44100, 'voice/ben-2.mp3', 'voice/episode-2-rant.mp3', 1.25
load = lambda p, *o: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, *o, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
e = subprocess.run(['ffmpeg', '-hide_banner', '-i', SRC, '-af', 'silencedetect=n=-38dB:d=0.12', '-f', 'null', '-'], capture_output=True, text=True).stderr
S = list(zip(map(float, re.findall(r'silence_start: ([\d.]+)', e)), map(float, re.findall(r'silence_end: ([\d.]+)', e)))); assert len(S) == 36, len(S)
# longer beats after: 2003, not tasteful, sweetheart, cooked, aura, footage, bitch, "return to Marcus", boyfriend, one too, "I'm Marcus", never again
HOLD = {6: .2, 13: .22, 17: .4, 19: .22, 22: .25, 23: .3, 24: .35, 27: .6, 28: .28, 32: .2, 34: .8, 35: .55}
b, parts, spans, t, edge = load(SRC), [], [], 0.0, 0.0
# "Make it sluttier, bitch" is its own camp take, a touch quicker, spliced over the first one; LINE: where its words really start and end in that file
CAMP, FAST, LINE, shift = load('voice/benji-sluttier.mp3', '-af', 'atempo=1.1'), 1.1, [(.15, .4), (.42, .55), (.8, 1.9), (1.95, 2.9)], None
for i, (a, z) in enumerate(S, 1):
    src = max(0, edge - .05); y = b[int(src * SR):int((a + .07) * SR)].copy(); n = int(.012 * SR); r = np.linspace(0, 1, n); y[:n] *= r; y[-n:] *= r[::-1]
    end = src + len(y) / SR
    if i == 24:
        old, c = y, CAMP[int(.12 / FAST * SR):int(2.98 / FAST * SR)].copy(); y = c * np.sqrt((old ** 2).mean() / (c ** 2).mean()); y[:n] *= r; y[-n:] *= r[::-1]; shift, camp = (len(y) - len(old)) / SR / K, t
    gap = max(0, HOLD.get(i, .1) - .12); spans.append((src, end, t)); parts += [y, np.zeros(int(gap * SR), np.float32)]; t += len(y) / SR + gap; edge = z
y = np.concatenate(parts); y *= .89 / np.abs(y).max()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'asetrate={int(SR * 1.05)},aresample={SR},atempo={K / 1.05:.4f},alimiter=limit=0.89', '-b:a', '192k', OUT], input=y.astype(np.float32).tobytes(), check=True)
V = []
for w, s0, e0 in json.load(open('voice/words-2.json')):
    m = min(s0 + .08, (s0 + e0) / 2); a, z, at = min(spans, key=lambda q: max(q[0] - m, m - q[1], 0)); s1 = min(max(s0, a), z - .2); V.append([w, round((at + s1 - a) / K, 3), round((at + max(min(e0, z), s1 + .1) - a) / K, 3), 'ben'])
k = next(i for i, w in enumerate(V) if w[0] == 'SLUTTIER') - 2
for j, (a, z) in enumerate(LINE): V[k + j][1:3] = [round((camp + (q - .12) / FAST) / K, 3) for q in (a, z)]
y = load(OUT); F = SR // 30; L = [float(np.sqrt((y[i:i + F] ** 2).mean())) for i in range(0, len(y), F)]; hi = float(np.percentile(L, 93))
open('src/timing2.js', 'w').write('// written by tools/voice2.py\nexport default ' + json.dumps({'shift': round(shift, 3), 'words': V, 'level': [round(min(1, x / hi), 2) for x in L]}) + ';\n'); print(f'{len(y) / SR:.2f}s, later by {shift:.3f}'); print(' '.join(f'{w}@{a}' for w, a, _, _ in V), V[-1])
