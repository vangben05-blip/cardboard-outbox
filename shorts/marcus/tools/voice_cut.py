"""Ben's one take, gaps tightened, with Marcus and the ex cut in. python3 tools/voice_cut.py BEN MARCUS EX OUT [rant]
rant: hardly any gaps, then 1.25x speed and slightly higher."""
import re, subprocess, sys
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
    y = y[int(max(0, a - 0.04) * SR):int(z * SR)]
    return fade(y * rms(b) / rms(y))
# longer beats after: the little spoon, the footage, the meltdown, minus aura, last line
HOLD = {4: 0.36, 5: 0.36, 20: 0.4, 21: 0.45, 23: 0.36, 35: 0.6}
if RANT: HOLD = {M: 0.25, X: 0.25, 38: 0.6}
parts, t, starts = [], 0.0, []
def put(y, gap):
    global t
    starts.append(t); parts.extend([y, np.zeros(int(gap * SR), np.float32)]); t += len(y) / SR + gap
edge = 0.0
for i, (a, z) in enumerate(S, 1):
    put(fade(b[int(max(0, edge - 0.05) * SR):int((a + 0.07) * SR)]), 0.0 if i == WANT else max(0, HOLD.get(i, 0.1 if RANT else 0.2) - 0.12))
    if i == M: put(line(marcus), 0.4)
    if i == X: put(line(ex), 0.35)
    edge = z
y = np.concatenate(parts); y *= 0.89 / np.abs(y).max()
fx = ['-af', f'asetrate={int(SR * 1.05)},aresample={SR},atempo={1.25 / 1.05:.4f},alimiter=limit=0.89'] if RANT else []
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', *fx, '-b:a', '192k', out], input=y.astype(np.float32).tobytes(), check=True)
print(f'{t:.1f}s', [round(s, 1) for s in starts])
