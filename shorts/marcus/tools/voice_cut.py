"""Ben's one take, gaps tightened, with Marcus's line and the ex cut in. python3 tools/voice_cut.py BEN MARCUS EX OUT [rant]
rant: hardly any gaps, then 1.25x speed and slightly higher. Marcus's line there is Ben doing an impression of him
(voice/ben-as-marcus.mp3). PRE and SLOT hold it where the animation expects it: "every" as the drawer opens, and the rest unmoved."""
import json, os, re, subprocess, sys
import numpy as np
SR = 44100
ben, marcus, ex, out = sys.argv[1:5]
RANT = sys.argv[5:] == ['rant']
WANT, M, X = (39, 36, 37) if RANT else (36, 33, 34)   # gaps in the take; where Marcus and the ex go
load = lambda p: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
def silences(p, d=0.2):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', f'silencedetect=n=-38dB:d={d}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return list(zip(map(float, re.findall(r'silence_start: ([\d.]+)', e)), map(float, re.findall(r'silence_end: ([\d.]+)', e))))
def fade(y, s=0.012):
    n = int(s * SR); y = y.copy(); r = np.linspace(0, 1, n); y[:n] *= r; y[-n:] *= r[::-1]; return y
def rms(y): return np.sqrt((y[np.abs(y) > 0.01] ** 2).mean())
b, S = load(ben), silences(ben, 0.12 if RANT else 0.2)
if len(S) != WANT: sys.exit(f'expected {WANT} gaps, got {len(S)}: check the take')
def line(p):
    y, s = load(p), silences(p)
    a = s[0][1] if s and s[0][0] < 0.05 else 0
    z = s[-1][0] + 0.06 if s and s[-1][1] > len(y) / SR - 0.1 else len(y) / SR
    a = max(0, a - 0.04); y = y[int(a * SR):int(z * SR)]
    return fade(y * rms(b) / rms(y)), a
# longer beats after: the little spoon, the footage, the meltdown, minus aura, last line
HOLD = {4: 0.36, 5: 0.36, 20: 0.4, 21: 0.45, 23: 0.36, 35: 0.6}
PRE, SLOT = 0.236, 3.196
if RANT: HOLD = {M: 0.25, X: 0.25, 38: 0.6}
parts, t, starts, spans = [], 0.0, [], []
def put(y, gap, who='ben', src=0.0):
    global t
    spans.append((who, src, src + len(y) / SR, t))
    starts.append(t); parts.extend([y, np.zeros(int(gap * SR), np.float32)]); t += len(y) / SR + gap
edge = 0.0
for i, (a, z) in enumerate(S, 1):
    src = max(0, edge - 0.05); put(fade(b[int(src * SR):int((a + 0.07) * SR)]), 0.0 if i == WANT else max(0, HOLD.get(i, 0.1 if RANT else 0.2) - 0.12), src=src)
    if i == M:
        y, a0 = line(marcus)
        if RANT: put(np.zeros(1, np.float32), PRE, ''); put(y, SLOT - PRE - len(y) / SR, 'marcus', a0)
        else: put(y, 0.4, 'marcus', a0)
    if i == X: y, a0 = line(ex); put(y, 0.35, 'ex', a0)
    edge = z
y = np.concatenate(parts); y *= 0.89 / np.abs(y).max()
fx = ['-af', f'asetrate={int(SR * 1.05)},aresample={SR},atempo={1.25 / 1.05:.4f},alimiter=limit=0.89'] if RANT else []
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', *fx, '-b:a', '192k', out], input=y.astype(np.float32).tobytes(), check=True)
print(f'{t:.1f}s', [round(s, 1) for s in starts])

# where every word lands in the finished file, and how loud the voice is in each video frame (30 a second)
wf = os.path.join(os.path.dirname(ben), 'words-rant.json')
if RANT and os.path.exists(wf):
    src, V, k = json.load(open(wf)), [], 1.25
    for who in src:
        mine = [q for q in spans if q[0] == who]
        for w, s0, e0 in src[who]:              # a word timed inside a trimmed pause goes to the nearest speech
            m = min(s0 + 0.08, (s0 + e0) / 2); _, a, z, at = min(mine, key=lambda q: max(q[1] - m, m - q[2], 0)); s1 = min(max(s0, a), z - 0.2)
            V.append([w, (at + s1 - a) / k, (at + max(min(e0, z), s1 + 0.1) - a) / k, who])
    V.sort(key=lambda q: q[1])
    y = load(out); F = SR // 30; L = [float(np.sqrt((y[i:i + F] ** 2).mean())) for i in range(0, len(y), F)]; hi = float(np.percentile(L, 93))
    open('src/timing.js', 'w').write('// written by tools/voice_cut.py\nexport default ' + json.dumps({'words': [[w, round(a, 3), round(e, 3), 'ben' if who == 'marcus' else who] for w, a, e, who in V], 'level': [round(min(1, x / hi), 2) for x in L]}) + ';\n')
