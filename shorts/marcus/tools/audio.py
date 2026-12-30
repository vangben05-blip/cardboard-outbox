"""Effects under the finished voice, with no music (the TikTok sound is added when posting). Usage: python3 tools/audio.py"""
import subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR, DUR = 48000, 48.3; N = int(SR * DUR); rng = np.random.default_rng(4); fx = np.zeros(N)
T = lambda d: np.arange(int(d * SR)) / SR
filt = lambda x, f, k: sosfilt(butter(2, f, k, fs=SR, output='sos'), x)
def load(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def add(t, x, g): i = int(t * SR); x = x[:max(0, N - i)]; fx[i:i + len(x)] += x * g
noise = lambda d: rng.normal(size=int(d * SR))
def whoosh(a, d=.4, g=.09): t = T(d); n = noise(d); add(a, (filt(n, (300, 1200), 'band') * (1 - t / d) + filt(n, (1200, 5000), 'band') * t / d * .7) * np.sin(np.pi * t / d) ** 2, g)
def thud(a, g=.4, d=.35): t = T(d); add(a, np.sin(2 * np.pi * (46 * t + 3 * (1 - np.exp(-t * 30)))) * np.exp(-t * 13) + filt(noise(d), 400, 'low') * np.exp(-t * 25), g)
def pop(a, g=.25): t = T(.09); add(a, np.sin(2 * np.pi * (380 * t + 5 * (1 - np.exp(-t * 60)))) * np.exp(-t * 55) + filt(noise(.09), (900, 4000), 'band') * np.exp(-t * 90) * .3, g)
def ting(a, f=2100, g=.035): t = T(.9); add(a, sum(np.sin(2 * np.pi * f * r * t) * np.exp(-t * q) * k for r, q, k in [(1, 6, 1), (2.76, 9, .4), (5.4, 14, .2)]), g)
CL = {n: load(f'tools/sfx/{n}.mp3') for n in 'sizzle tape pieces door drawer buzz'.split()}
def play(n, a, d, db, off=0., fi=.01, fo=.15):   # db: loudness of the loudest 50 ms
    x = CL[n][int(off * SR):int((off + d) * SR)].copy(); t = np.arange(len(x)) / SR; D = len(x) / SR
    pk = np.sqrt(np.convolve(x * x, np.ones(2400) / 2400, 'same').max()); add(a, x / pk * np.clip(t / fi, 0, 1) * np.clip((D - t) / fo, 0, 1), 10 ** (db / 20))
B = .484
thud(1.77, .45); thud(2.25, .25); [whoosh(t - .1) for t in (3.3, 4.3)]; whoosh(5.35, .5, .11)
play('sizzle', 6.55, 4.42, -31, 2.8, .1, .1); whoosh(6.6, .8, .06); thud(7.62, .55); [ting(8.3 + i * .13, 1900 + 260 * i) for i in range(5)]; whoosh(9.5, .3); thud(10.52, .25)
[whoosh(10.97 + i * .21, .2, .07) for i in range(4)]; [thud(10.97 + i * .21, .13, .12) for i in range(4)]; [whoosh(11.86 + i * .325, .26, .1) for i in range(2)]; whoosh(12.5, .6, .12); [pop(12.52 + i * .11, .1) for i in range(5)]
pop(13.14, .35); whoosh(13.1, .25); [(thud(14.0 + i * .419 + j * .07, .2 - j * .03, .15), pop(14.0 + i * .419 + j * .07, .07)) for i in range(3) for j in range(4) if 14.0 + i * .419 + j * .07 < 15]
thud(15.42, .45); play('buzz', 16.5, 1.35, -27, .15); play('buzz', 17.95, .45, -29, 2.1); whoosh(18.5, .8, .06)
whoosh(19.62, .4); [thud(np.ceil(19.7 / B) * B + i * B, .16, .15) for i in range(6)]; thud(22.53, .6); [ting(22.55 + i * .07, 1500 + 300 * i, .04) for i in range(5)]; pop(22.69, .25)
whoosh(23.75, .3); whoosh(24.5, .85, .13); thud(26.14, .4); add(25.4, filt(noise(5.17), (500, 3000), 'band'), .006)
[pop(28.36 + i * .05, .06) for i in range(13)]; play('pieces', 28.98, 1.4, -15, .57)
play('door', 31.06, .9, -11, 1.28); whoosh(31.4, .3, .1); [ting(31.6 + i * .1, 2000 + 300 * i) for i in range(3)]; whoosh(32.4, .4, .07); thud(32.91, .3)
play('tape', 33.55, .5, -20, 1.05); play('tape', 34.05, .4, -20, 1.8); pop(34.38, .3); whoosh(35.1, .6, .06); whoosh(37.15, .25, .07)
play('drawer', 38.6, .95, -16, 1.45, .05); whoosh(40.55, .35, .13); thud(40.7, .5); thud(42.37, .4); whoosh(42.72, .25)
play('tape', 45.45, .5, -20, 1.05); pop(45.96, .4); whoosh(45.95, .4, .1); [ting(46.0 + i * .06, 1500 + 300 * i, .03) for i in range(4)]
[(thud(47.02 + i * .419 + j * .07, .24 - j * .03, .15), pop(47.02 + i * .419 + j * .07, .09)) for i in range(3) for j in range(4)]
v = np.zeros(N); x = load('voice/episode-1-rant.mp3')[:N]; v[:len(x)] = x
# through the doorbell: thin, boxy and slightly overdriven
a, b = int(25.40 * SR), int(28.28 * SR); y = sosfilt(butter(4, (450, 3300), 'band', fs=SR, output='sos'), v[a:b]); y = np.tanh(y / np.abs(y).max() * 3.2); v[a:b] = y * np.sqrt((v[a:b] ** 2).mean() / (y ** 2).mean()) * .95
env = fftconvolve(np.abs(v), np.ones(SR // 10) / (SR // 10), 'same'); mix = v + fx * (1 - .3 * np.clip(env / .06, 0, 1)); mix[-SR // 10:] *= np.linspace(1, 0, SR // 10)
wavfile.write('out/pre.wav', SR, mix.astype(np.float32)); subprocess.run('ffmpeg -v error -y -i out/pre.wav -af loudnorm=I=-14:TP=-1.5:LRA=9,volume=1.6dB -ar 48000 -ac 2 public/mix.wav'.split(), check=True)
L = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9); m = env > .03; print(f'voice {L(v[m]):.1f} dB, effects under it {L((mix - v)[m]):.1f} dB')
