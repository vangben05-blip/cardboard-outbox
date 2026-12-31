"""Lifts the girlfriend's low lines in the one take of "No, Ma'am" so she stays higher than him. python3 tools/maam-her.py"""
import subprocess, numpy as np
SR, SRC, OUT = 44100, 'voice/maam.mp3', 'voice/maam-her.mp3'
ff = lambda *o, i=b'': subprocess.run(['ffmpeg', '-v', 'error', '-y', *o], input=i, capture_output=True, check=True).stdout
raw = ['-f', 'f32le', '-ar', str(SR), '-ac', '1']
y = np.frombuffer(ff('-i', SRC, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'), np.float32).copy()
# her low lines, cut in the silence each side (seconds), and how far to raise each, in semitones
HER = [(15.72, 16.95, 4), (53.15, 56.1, 4), (67.15, 67.9, 6), (72.0, 73.05, 5), (81.7, 83.1, 6), (90.4, 93.28, 6)]
rms = lambda t: np.sqrt((y[int((t - .02) * SR):int((t + .02) * SR)] ** 2).mean())
for a, z, st in HER:
    assert max(rms(a), rms(min(z, 93.25))) < .004, (a, z, 'not silent'); i, j = int(a * SR), int(z * SR); seg = y[i:j].copy()
    p = np.frombuffer(ff(*raw, '-i', '-', '-af', f'rubberband=pitch={2 ** (st / 12):.4f}:formant=preserved:pitchq=quality', '-f', 'f32le', '-', i=seg.tobytes()), np.float32)
    n = min(len(seg), len(p)); q = np.zeros_like(seg); q[:n] = p[:n]; q *= np.sqrt((seg ** 2).mean() / max(1e-9, (q ** 2).mean()))
    m = int(.01 * SR); r = np.linspace(0, 1, m); q[:m] = q[:m] * r + seg[:m] * (1 - r); q[-m:] = q[-m:] * r[::-1] + seg[-m:] * (1 - r[::-1]); y[i:j] = q; print(f'{a:.2f}-{z:.2f} +{st} (cut length differs by {len(p) - len(seg)} samples)')
ff(*raw, '-i', '-', '-af', 'alimiter=limit=0.95', '-b:a', '192k', OUT, i=y.tobytes())
