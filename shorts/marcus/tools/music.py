"""The series song (Voyage Voyage, Electro Edit) under a finished episode: one steady level all the way through, faded in and out, silent only for the camera footage.
python3 tools/music.py 3 -> out/<name>.mp4, from out/<name>-nomusic.mp4. The picture is copied, never re-rendered.
Needs music/voyage.m4a, which is not in the repo: the repo is public and the song isn't ours."""
import re, subprocess, sys
import numpy as np
from scipy.signal import fftconvolve
from scipy.io import wavfile
SR, BEAT, UNDER, FADE_IN, FADE_OUT = 48000, .484, 6, 1.5, 1.8     # UNDER: how many dB the song sits below the voice, always
K = 60 / 123.5 / BEAT                                              # the song (123.5 bpm) is stretched 0.4% to the beat the dances are animated on
BAR = lambda n: (.13 + n * 240 / 123.5) / K                        # seconds into the stretched song where bar n starts; bar 22 is the drop, bar 30 the end
# name, voice, the footage scene (start, end), and for each side of it: (video time, the song bar that lands there)
EP = {3: ('missing-hand', 'voice/episode-3-rant.mp3', (27.52, 29.32), (10.648, 6), (43.56, 22)),
      4: ('denise', 'voice/episode-4-rant.mp3', (27.62, 29.65), (11.132, 6), (45.012, 22))}   # on the club's beat; the drop on Good evening
NAME, VOX, (A, B), ONE, TWO = EP[int(sys.argv[1])]; VID, TMP, OUT = f'out/{NAME}-nomusic.mp4', f'out/{NAME}-tmp.wav', f'out/{NAME}.mp4'
def load(p, ch=1, *o): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, *o, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float).reshape(-1, ch)
rms = lambda x: np.sqrt((x ** 2).mean()); db = lambda x: 20 * np.log10(rms(x) + 1e-9)
song, base = load('music/voyage.m4a', 2, '-af', f'atempo={K:.6f}'), load(VID)[:, 0]; N = len(base)
v = load(VOX)[:, 0]; e = np.sqrt(fftconvolve(v * v, np.ones(SR // 10) / (SR // 10), 'same').clip(0)); voice = db(v[e > rms(v) * .35])
bed = np.zeros((N, 2))
for a, b, (t, bar) in [(0, A, ONE), (B, N / SR, TWO)]:
    s, i, n = BAR(bar) - t + a, int(a * SR), int(round((b - a) * SR)); n = min(n, N - i); assert 0 <= s and (s + n / SR) * SR <= len(song), (a, s); bed[i:i + n] = song[int(s * SR):int(s * SR) + n]
# even out the song's own quiet bars over a few seconds, then hold it at the one level
on = np.ones(N); on[int(A * SR):int(B * SR)] = 0; w = np.hanning(3 * SR); p = fftconvolve((bed ** 2).mean(1), w, 'same').clip(1e-12) / fftconvolve(on, w, 'same').clip(1e-3)
bed *= (np.sqrt(p[on > 0].mean() / p).clip(.6, 1.6) * on)[:, None]; bed *= 10 ** ((voice - UNDER - db(bed[on > 0])) / 20)
T = np.arange(N) / SR; q = .012; bed *= (np.clip(T / FADE_IN, 0, 1) ** 1.5 * np.clip((N / SR - T) / FADE_OUT, 0, 1) ** 1.5 * np.where(T < A, np.clip((A - T) / q, 0, 1), np.clip((T - B) / q, 0, 1)))[:, None]
wavfile.write(TMP, SR, (base[:, None] + bed).astype(np.float32))
I = float(re.findall(r'I:\s+(-[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-i', TMP, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', VID, '-i', TMP, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', f'volume={-14 - I:.2f}dB,alimiter=limit=0.8:level=0:attack=2:release=60', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', OUT], check=True)
print(OUT, f'{I} LUFS before levelling; voice {voice:.1f} dB. Song level every 2 s:'); print(' '.join(f'{t}:{db(bed[t * SR:(t + 2) * SR]):.1f}' for t in range(0, N // SR - 1, 2))); print('footage', bed[int(A * SR):int(B * SR)].any())
