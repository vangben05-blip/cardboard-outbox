"""Episode 4: Ben's one take with its gaps tightened, 1.25x speed and slightly higher, plus src/timing4.js. python3 tools/voice4.py"""
import json, re, subprocess
import numpy as np
SR, SRC, OUT, K = 44100, 'voice/ben-4.mp3', 'voice/episode-4-rant.mp3', 1.3
load = lambda p, *o: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, *o, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
e = subprocess.run(['ffmpeg', '-hide_banner', '-i', SRC, '-af', 'silencedetect=n=-38dB:d=0.12', '-f', 'null', '-'], capture_output=True, text=True).stderr
S = list(zip(map(float, re.findall(r'silence_start: ([\d.]+)', e)), map(float, re.findall(r'silence_end: ([\d.]+)', e))))
# one phrase per stretch of sound, and the longer beat (seconds) left after it
P = [(2, 0.1), (7, 0.22), (4, 0.1), (4, 0.24), (7, 0.42), (3, 0.1), (3, 0.16), (5, 0.36), (6, 0.16), (3, 0.34), (2, 0.16), (4, 0.3), (7, 0.4), (5, 0.3), (5, 0.14), (3, 0.4), (4, 0.24), (4, 0.1), (2, 0.16), (2, 0.45), (3, 0.1), (4, 0.22), (2, 0.24), (1, 0.12), (1, 0.5), (6, 0.34), (6, 0.36), (6, 0.24), (6, 0.4), (2, 0.34), (4, 0.24), (3, 0.5), (2, 0.12), (6, 0.6), (6, 0.24), (5, 0.3), (5, 0.8), (4, 0.75), (2, 0.3)]
assert len(S) == len(P) == 39, len(S)
b, W, parts, V, t, edge, k = load(SRC), json.load(open('voice/words-4.json')), [], [], 0.0, 0.0, 0; assert sum(n for n, _ in P) == len(W), (sum(n for n, _ in P), len(W))
for (a, z), (n, hold) in zip(S, P):
    src = max(0, edge - .05); y = b[int(src * SR):int((a + .07) * SR)].copy(); m = int(.012 * SR); r = np.linspace(0, 1, m); y[:m] *= r; y[-m:] *= r[::-1]
    # the transcript also timed the [tags], so each phrase's words are fitted to where its sound really is
    w = W[k:k + n]; k += n; s0, e0 = w[0][1], w[-1][2]; f = lambda q: (t + edge - src + (q - s0) / (e0 - s0) * (a - edge)) / K
    V += [[x[0], round(f(x[1]), 3), round(f(x[2]), 3), 'ben'] for x in w]; parts += [y, np.zeros(int(max(0, hold - .12) * SR), np.float32)]; t += len(y) / SR + max(0, hold - .12); edge = z
y = np.concatenate(parts); y *= .89 / np.abs(y).max()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'asetrate={int(SR * 1.05)},aresample={SR},atempo={K / 1.05:.4f},alimiter=limit=0.89', '-b:a', '192k', OUT], input=y.astype(np.float32).tobytes(), check=True)
y = load(OUT); F = SR // 30; L = [float(np.sqrt((y[i:i + F] ** 2).mean())) for i in range(0, len(y), F)]; hi = float(np.percentile(L, 93))
open('src/timing4.js', 'w').write('// written by tools/voice4.py\nexport default ' + json.dumps({'words': V, 'level': [round(min(1, x / hi), 2) for x in L]}) + ';\n'); print(f'{len(y) / SR:.2f}s'); print(' '.join(f'{w}@{a}' for w, a, _, _ in V), V[-1])
