"""Episode 2: effects under the finished voice, no music. Usage: python3 tools/audio2.py"""
import json, subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
TM = json.loads(open('src/timing2.js').read().split('export default ')[1].rstrip().rstrip(';')); D = TM['shift']; BITCH = next(w[1] for w in TM['words'] if w[0] == 'BITCH')
SR, DUR = 48000, 44.1 + D; N = int(SR * DUR); rng = np.random.default_rng(4); fx = np.zeros(N)
T = lambda d: np.arange(int(d * SR)) / SR
filt = lambda x, f, k: sosfilt(butter(2, f, k, fs=SR, output='sos'), x)
def load(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def add(t, x, g): i = int(t * SR); x = x[:max(0, N - i)]; fx[i:i + len(x)] += x * g
noise = lambda d: rng.normal(size=int(d * SR))
def whoosh(a, d=.4, g=.09): t = T(d); n = noise(d); add(a, (filt(n, (300, 1200), 'band') * (1 - t / d) + filt(n, (1200, 5000), 'band') * t / d * .7) * np.sin(np.pi * t / d) ** 2, g)
def thud(a, g=.4, d=.35): t = T(d); add(a, np.sin(2 * np.pi * (46 * t + 3 * (1 - np.exp(-t * 30)))) * np.exp(-t * 13) + filt(noise(d), 400, 'low') * np.exp(-t * 25), g)
def pop(a, g=.25): t = T(.09); add(a, np.sin(2 * np.pi * (380 * t + 5 * (1 - np.exp(-t * 60)))) * np.exp(-t * 55) + filt(noise(.09), (900, 4000), 'band') * np.exp(-t * 90) * .3, g)
def ting(a, f=2100, g=.035): t = T(.9); add(a, sum(np.sin(2 * np.pi * f * r * t) * np.exp(-t * q) * k for r, q, k in [(1, 6, 1), (2.76, 9, .4), (5.4, 14, .2)]), g)
CL = {n: load(f'tools/sfx/{n}.mp3') for n in 'tape pieces bus busdoor cameras needle'.split()}
def play(n, a, d, db, off=0., fi=.01, fo=.15):   # db: loudness of the loudest 50 ms
    x = CL[n][int(off * SR):int((off + d) * SR)].copy(); t = np.arange(len(x)) / SR; D = len(x) / SR
    pk = np.sqrt(np.convolve(x * x, np.ones(2400) / 2400, 'same').max()); add(a, x / pk * np.clip(t / fi, 0, 1) * np.clip((D - t) / fo, 0, 1), 10 ** (db / 20))
B = .484
# bedroom
thud(1.76, .3); whoosh(1.68, .25, .07); whoosh(3.04, .4, .11); thud(3.4, .3); [ting(t, f) for t, f in ((4.05, 1900), (4.25, 2300), (4.7, 2100), (5.08, 2500), (5.3, 2800))]
whoosh(6.0, .35, .11); [ting(6.12 + i * .09, 1500 + 280 * i) for i in range(6)]; [whoosh(7.55 + i * .38, .34, .08) for i in range(7)]; whoosh(10.18, .25, .1); thud(10.44, .8); [ting(10.47 + i * .05, 2600 - 300 * i, .025) for i in range(3)]
# the drop
[thud(np.ceil(10.63 / B) * B + i * B, .15, .15) for i in range(5)]; whoosh(12.86, .28, .13); thud(13.12, .6); pop(13.12, .3); pop(13.67, .45); whoosh(13.62, .35, .1); [pop(13.7 + i * .08, .1) for i in range(3)]
[whoosh(14.86 + i * .26, .22, .05) for i in range(3)]; thud(15.56, .3)
# on the bus
play('bus', 16.1, 6.68, -31, 0, .1, .1); play('bus', 25.18, 1.56, -32, 5, .1, .08); play('bus', 28.47 + D, 5.25, -31, 12, .1, .1)
whoosh(17.34, .3, .1); ting(17.7, 2300); thud(18.13, .2); play('cameras', 20.45, 2.3, -21, .35); play('cameras', 20.62, 2.1, -24, 4.5); thud(22.2, .45)
whoosh(22.7, .35, .13); whoosh(23.5, .4, .12); [ting(23.7 + i * .07, 1500 + 300 * i, .04) for i in range(5)]; thud(23.72, .4); thud(24.33, .5); ting(24.35, 3000, .05)
whoosh(25.5, .3, .08); whoosh(26.3, .5, .1)
# tattoo shop camera
play('needle', 26.74, 1.73 + D, -25, 5, .02, .05); add(26.74, filt(noise(1.73 + D), (500, 3000), 'band'), .006); thud(BITCH, .3)
# the reveal, and him
pop(29.36 + D, .2); whoosh(30.1 + D, 1.0, .06); [ting(31.27 + D + i * .06, 1500 + 300 * i, .035) for i in range(5)]; thud(32.62 + D, .6); thud(33.08 + D, .5)
play('busdoor', 33.95 + D, 1.1, -12, 2.72, .02); [ting(34.4 + D + i * .12, 2000 + 300 * i) for i in range(3)]; whoosh(36.68 + D, .38, .11); thud(37.05 + D, .3); [ting(37.08 + D + i * .18, 2100 + 300 * i) for i in range(3)]
pop(38.56 + D, .3); whoosh(38.5 + D, .3, .08); [ting(39.1 + D + i * .15, 1800 + 350 * i) for i in range(3)]; thud(40.46 + D, .45)
play('tape', 41.05 + D, .85, -19, 1.05); pop(41.98 + D, .5); thud(42.0 + D, .55); whoosh(41.92 + D, .4, .13); [thud(42.35 + D + i * B / 2, .22, .14) for i in range(7)]; [pop(43.0 + D + i * B / 4, .1) for i in range(8)]; [ting(43.0 + D + i * .12, 1700 + 200 * i, .025) for i in range(7)]
v = np.zeros(N); x = load('voice/episode-2-rant.mp3')[:N]; v[:len(x)] = x
# through the shop camera: thin, boxy and slightly overdriven
a, b = int(26.74 * SR), int((28.47 + D) * SR); y = sosfilt(butter(4, (380, 3800), 'band', fs=SR, output='sos'), v[a:b]); y = np.tanh(y / np.abs(y).max() * 2.2); v[a:b] = y * np.sqrt((v[a:b] ** 2).mean() / (y ** 2).mean())
env = fftconvolve(np.abs(v), np.ones(SR // 10) / (SR // 10), 'same'); mix = v + fx * (1 - .3 * np.clip(env / .06, 0, 1)); mix[-SR // 10:] *= np.linspace(1, 0, SR // 10)
wavfile.write('out/pre-2.wav', SR, mix.astype(np.float32)); subprocess.run('ffmpeg -v error -y -i out/pre-2.wav -af loudnorm=I=-14:TP=-1.5:LRA=9,volume=1.6dB -ar 48000 -ac 2 public/mix-2.wav'.split(), check=True)
L = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9); m = env > .03; print(f'voice {L(v[m]):.1f} dB, effects under it {L((mix - v)[m]):.1f} dB')
