"""The series song (Voyage Voyage, Electro Edit), edited to an episode and laid under its finished video. The picture is copied, never re-rendered.
python3 tools/music.py 2     (or 1, 3) -> out/<name>-music.mp4
Needs music/voyage.m4a, which is not in the repo: the repo is public and the song isn't ours."""
import re, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
from scipy.io import wavfile
SR, BEAT = 48000, .484                   # the dances are animated on this beat; the song (123.5 bpm) is stretched 0.4% to match
BAR = lambda n: (.13 + n * 240 / 123.5)  # seconds into the song where bar n starts. Phrases start on even bars; bar 22 is the drop after the break
# (start, stop, bar, beat, sound, level dB, how it stops). `beat`: video time where that bar lands. sound: full, muffled (next room), open (muffled, then clear), tinny (headphones)
# how it stops: cut (dead silence, for the joke) or tape (slows down and dies)
EP = {
 1: ('out/marcus.mp4', 'voice/episode-1-rant.mp3', 'marcus', [
  (0, 1.74, 0, 0, 'muffled', 0, 'cut'), (1.74, 3.66, 4, 1.772, 'full', 0, 'cut'),          # ... my ex's / BED
  (5.42, 6.55, 7, 5.05, 'open', -1, 'cut'), (6.55, 10.46, 12, 6.55, 'full', 1, 'tape'),    # that's Marcus ... how I like my / EGGS
  (10.97, 15.0, 22, 10.97, 'full', 5, 'cut'),                                             # the club / she did NOT
  (18.5, 19.68, 7, 18.5, 'muffled', 0, 'cut'), (19.68, 23.24, 14, 19.844, 'full', 4, 'tape'),
  (23.3, 24.33, 4, 23.3, 'muffled', -1, 'cut'), (28.3, 28.98, 16, 28.3, 'full', 3, 'cut'),  # doorbell; fifty minutes, then he falls to bits
  (31.44, 34.68, 18, 31.44, 'full', 3, 'cut'), (34.68, 36.05, 20, 34.68, 'muffled', 0, 'cut'),
  (38.74, 40.55, 12, 38.74, 'full', 1, 'cut'), (41.6, 42.74, 4, 41.6, 'muffled', 0, 'cut'), # EVERY; toothbrush
  (45.96, 48.3, 22, 46.0, 'full', 5, 'end')]),
 2: ('out/tramp-stamp.mp4', 'voice/episode-2-rant.mp3', 'tramp-stamp', [
  (0, 1.7, 0, 0, 'muffled', 0, 'cut'), (1.7, 6.06, 4, 1.741, 'full', 0, 'cut'),            # the full / 2003
  (7.27, 10.44, 12, 7.27, 'full', 1, 'tape'),                                             # above my fucking / ASS
  (10.63, 14.58, 22, 10.648, 'full', 5, 'cut'),                                           # the club / it was NOT
  (16.1, 17.62, 8, 16.1, 'tinny', 0, 'cut'),                                              # on the bus / he bends over
  (20.3, 22.16, 18, 20.32, 'full', 1, 'cut'), (22.78, 25.14, 14, 22.78, 'full', 4, 'tape'), # I'm / COOKED; dragon, pure aura
  (25.2, 26.74, 4, 25.2, 'open', -1, 'cut'), (29.17, 30.56, 6, 29.17, 'tinny', -1, 'cut'), # the footage; what it says /
  (33.32, 36.0, 24, 33.32, 'full', 3, 'cut'), (36.0, 37.32, 26, 36.0, 'muffled', 1, 'cut'), # EX'S BOYFRIEND, bus doors; don't be mad, king
  (37.32, 38.58, 18, 37.42, 'full', 2, 'cut'),                                            # and he's got one too / his just says
  (42.68, 44.8, 22, 42.808, 'full', 5, 'end')]),
 3: ('out/missing-hand-nomusic.mp4', 'voice/episode-3-rant.mp3', 'missing-hand', [
  (0, 1.74, 0, 0, 'muffled', 0, 'cut'), (1.78, 3.36, 4, 1.8, 'full', 0, 'cut'),             # drops on RUINED; stops for the empty sleeve
  (5.02, 6.38, 8, 5.02, 'tinny', 0, 'cut'), (8.95, 10.2, 4, 8.95, 'muffled', 0, 'cut'),     # out of the phone; trying to remember
  (10.24, 13.22, 22, 10.648, 'full', 5, 'cut'),                                            # the club / it did NOT
  (15.05, 17.62, 6, 15.05, 'muffled', 1, 'cut'), (20.95, 21.78, 14, 20.96, 'full', 4, 'tape'), # from / 2019; HEART / cooked
  (22.68, 25.93, 14, 22.7, 'full', 4, 'tape'), (26.0, 27.5, 4, 26.0, 'open', -1, 'cut'),    # pure aura; the footage / the scream
  (28.45, 29.3, 22, 28.46, 'full', 5, 'cut'), (30.66, 33.1, 12, 30.66, 'full', 0, 'cut'),   # he throws it; brunch / she goes
  (37.46, 38.34, 18, 37.47, 'full', 3, 'cut'), (43.6, 45.5, 22, 43.56, 'full', 5, 'end')])} # ENGAGED; Good evening
VID, VOX, NAME, CUES = EP[int(sys.argv[1])]; TMP = f'out/{NAME}-tmp.wav'
def load(p, ch=1, *o): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, *o, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float).reshape(-1, ch)
k = 60 / 123.5 / BEAT; song = load('music/voyage.m4a', 2, '-af', f'atempo={k:.6f}'); base = load(VID)[:, 0]; N = len(base)
F = lambda x, f, kind, n=3: sosfiltfilt(butter(n, f, kind, fs=SR, output='sos'), x, axis=0)
rms = lambda x: np.sqrt((x ** 2).mean()); db = lambda x: 20 * np.log10(rms(x) + 1e-9); song *= 10 ** (-20 / 20) / rms(song[SR * 5:SR * 40])
SOUND = {'full': lambda x: x, 'muffled': lambda x: F(x, 420, 'low') * 1.0, 'tinny': lambda x: F(x, (500, 3600), 'band', 2) * 4}
bed = np.zeros((N, 2))
for a, b, bar, beat, sound, lift, stop in CUES:
    at, end = int(a * SR), min(N, int(b * SR)); n = end - at; s0 = BAR(bar) / k + a - beat; assert s0 >= -.001, (a, bar)
    pos = np.arange(n) / SR
    if stop == 'tape': L = .42; u = np.clip((pos - (n / SR - L)) / L, 0, 1); pos = pos - L * u ** 2 / 2          # speed falls evenly to zero
    i = (max(0, s0) + pos) * SR; j = i.astype(int); f = (i - j)[:, None]; pad = song[max(0, j[0]):j[-1] + 2]; j = j - max(0, j[0]); x = pad[j] * (1 - f) + pad[j + 1] * f
    if sound == 'open': w = np.clip(np.arange(n) / n, 0, 1)[:, None] ** 2; x = SOUND['muffled'](x) * (1 - w) + x * w
    else: x = SOUND[sound](x)
    x *= 10 ** (lift / 20); q = int(.006 * SR); x[:q] *= np.linspace(0, 1, q)[:, None]; q = int({'cut': .012, 'tape': .1, 'end': .05}[stop] * SR); x[-q:] *= np.linspace(1, 0, q)[:, None]; bed[at:end] += x
# the music steps back under the voice, most of all where speech lives
v = np.zeros(N); y = load(VOX)[:N, 0]; v[:len(y)] = y; e = np.sqrt(fftconvolve(v * v, np.ones(SR // 25) / (SR // 25), 'same').clip(0)); talk = np.clip(e / (rms(v) * .35), 0, 1)
h = SR // 100; r = talk[::h].copy()
for i in range(1, len(r)): r[i] = max(r[i], r[i - 1] - .01 / .22)                                                  # quick down, slower back up
d = np.interp(np.arange(N), np.arange(len(r)) * h, fftconvolve(r, np.ones(5) / 5, 'same').clip(0, 1))[:, None]
mid = F(bed, (350, 3800), 'band', 2); bed = (bed - mid) * 10 ** (-5 * d / 20) + mid * 10 ** (-11 * d / 20)
mix = base[:, None] + bed; wavfile.write(TMP, SR, mix.astype(np.float32))
I = float(re.findall(r'I:\s+(-[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-i', TMP, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
OUT = f'out/{NAME}-music.mp4'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', VID, '-i', TMP, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', f'volume={-14 - I:.2f}dB,alimiter=limit=0.8:level=0:attack=2:release=60', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', OUT], check=True)
wavfile.write(f'out/{NAME}-bed.wav', SR, bed.astype(np.float32)); print(OUT, f'was {I} LUFS')
T = talk > .6
for a, b, bar, beat, sound, lift, stop in CUES:
    i, j = int(a * SR), int(b * SR); t = T[i:j]; m, w = bed[i:j].mean(1), base[i:j]; print(f'{a:6.2f}-{b:5.2f} {sound:8}{stop:5} music {db(m[t]) if t.any() else 0:6.1f} under voice {db(w[t]) if t.any() else 0:6.1f}; {db(m[~t]) if (~t).any() else 0:6.1f} in gaps')
