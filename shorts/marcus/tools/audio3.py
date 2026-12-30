"""Episode 3: effects under the finished voice, no music. Usage: python3 tools/audio3.py"""
import subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR, DUR = 48000, 45.5; N = int(SR * DUR); rng = np.random.default_rng(4); fx = np.zeros(N)
T = lambda d: np.arange(int(d * SR)) / SR
filt = lambda x, f, k: sosfilt(butter(2, f, k, fs=SR, output='sos'), x)
def load(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def add(t, x, g): i = int(t * SR); x = x[:max(0, N - i)]; fx[i:i + len(x)] += x * g
noise = lambda d: rng.normal(size=int(d * SR))
def whoosh(a, d=.4, g=.09): t = T(d); n = noise(d); add(a, (filt(n, (300, 1200), 'band') * (1 - t / d) + filt(n, (1200, 5000), 'band') * t / d * .7) * np.sin(np.pi * t / d) ** 2, g)
def thud(a, g=.4, d=.35): t = T(d); add(a, np.sin(2 * np.pi * (46 * t + 3 * (1 - np.exp(-t * 30)))) * np.exp(-t * 13) + filt(noise(d), 400, 'low') * np.exp(-t * 25), g)
def pop(a, g=.25): t = T(.09); add(a, np.sin(2 * np.pi * (380 * t + 5 * (1 - np.exp(-t * 60)))) * np.exp(-t * 55) + filt(noise(.09), (900, 4000), 'band') * np.exp(-t * 90) * .3, g)
def ting(a, f=2100, g=.035): t = T(.9); add(a, sum(np.sin(2 * np.pi * f * r * t) * np.exp(-t * q) * k for r, q, k in [(1, 6, 1), (2.76, 9, .4), (5.4, 14, .2)]), g)
CL = {n: load(f'tools/sfx/{n}.mp3') for n in 'tape pieces buzz fingers taxi cafe'.split()}
def play(n, a, d, db, off=0., fi=.01, fo=.15):   # db: loudness of the loudest 50 ms
    x = CL[n][int(off * SR):int((off + d) * SR)].copy(); t = np.arange(len(x)) / SR; D = len(x) / SR
    pk = np.sqrt(np.convolve(x * x, np.ones(2400) / 2400, 'same').max()); add(a, x / pk * np.clip(t / fi, 0, 1) * np.clip((D - t) / fo, 0, 1), 10 ** (db / 20))
B = .484
def tap(a, g=.16): t = T(.06); add(a, filt(noise(.06), (500, 2600), 'band') * np.exp(-t * 95) + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 80), g)
def blip(a, f=880, g=.07): t = T(.22); add(a, (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 16) * np.clip(t * 400, 0, 1), g)
# bedroom, the sleeve, the phone
thud(1.8, .4); whoosh(1.76, .3, .08); thud(2.36, .25); whoosh(3.2, .3, .12); pop(3.4, .4); [whoosh(4.58 + i * .12, .14, .06) for i in range(3)]
for a in (5.04, 5.4, 5.76, 6.12): play('buzz', a, .24, -20)
whoosh(6.36, .25, .09); blip(6.92, 740); blip(7.02, 1110); thud(7.52, .35); thud(8.08, .3); thud(8.34, .35)
# the club; it comes off
whoosh(10.5, .3, .1); thud(10.66, .7); [thud(11.616 + i * B, .15, .15) for i in range(1)]; whoosh(11.8, .3, .1); pop(12.08, .6); [whoosh(12.12 + i * .2, .2, .07 - .012 * i) for i in range(3)]; ting(12.55, 2600)
# running for it
play('fingers', 13.24, 1.0, -15, .15, .01, .05); whoosh(14.18, .32, .12); play('taxi', 14.5, 1.0, -14, 0, .005, .35)
# the likes
whoosh(15.45, .25, .07); whoosh(16.08, .25, .08); pop(16.42, .35); blip(16.5, 990, .05); whoosh(17.6, .25, .11); thud(17.86, .5)
[tap(t, .3) for t in (19.36, 19.74, 20.07)]; whoosh(20.8, .3, .09); pop(20.98, .55); [pop(21.06 + i * .09, .14) for i in range(4)]; blip(21.3, 660); thud(21.87, .6); whoosh(22.05, .55, .05)
# his version
add(22.64, filt(noise(3.28), (1200, 7000), 'band') * np.clip(np.minimum(T(3.28) * 8, (3.28 - T(3.28)) * 8), 0, 1), .011); [tap(22.8 + i * .24, .2) for i in range(6)]; [ting(24.42 + i * .08, 1500 + 280 * i) for i in range(4)]; whoosh(24.95, .25, .13); thud(25.18, .55); [ting(25.2 + i * .07, 1700 + 300 * i) for i in range(5)]
# the footage
whoosh(26.3, .3, .09); whoosh(27.1, .42, .12); add(27.52, filt(noise(1.8), (500, 3000), 'band'), .006); whoosh(28.3, .3, .1); pop(28.46, .5); whoosh(28.5, .7, .12); thud(29.1, .3)
# down the road to brunch
[tap(29.4 + i * .28, .22) for i in range(3)]; thud(30.1, .3); play('cafe', 30.6, 11.4, -27, 2, .1, .06); ting(30.8, 2700, .05); whoosh(31.3, .35, .09); pop(32.4, .35); [pop(32.1 + i * .2, .12) for i in range(3)]; [ting(32.14 + i * .2, 1900 + 250 * i, .025) for i in range(3)]
whoosh(33.38, .3, .07); thud(34.8, .3); whoosh(36.2, .35, .11); [ting(36.42 + i * .06, 1500 + 300 * i, .05) for i in range(6)]; thud(37.5, .6); pop(37.46, .4); [ting(37.6 + i * .11, 2000 + 200 * i, .02) for i in range(5)]
pop(40.52, .6); thud(40.6, .5); ting(40.6, 3100, .05)
# the end
thud(42.24, .4); play('tape', 42.9, .68, -19, 1.05); pop(43.6, .5); thud(43.62, .55); whoosh(43.55, .4, .13); [thud(44.044 + i * B / 2, .2, .14) for i in range(3)]; pop(44.4, .5); whoosh(44.42, .72, .14); thud(45.12, .7)
v = np.zeros(N); x = load('voice/episode-3-rant.mp3')[:N]; v[:len(x)] = x
# through the club camera: thin, boxy and slightly overdriven
a, b = int(27.52 * SR), int(29.32 * SR); y = sosfilt(butter(4, (380, 3800), 'band', fs=SR, output='sos'), v[a:b]); y = np.tanh(y / np.abs(y).max() * 2.2); v[a:b] = y * np.sqrt((v[a:b] ** 2).mean() / (y ** 2).mean())
env = fftconvolve(np.abs(v), np.ones(SR // 10) / (SR // 10), 'same'); mix = v + fx * (1 - .3 * np.clip(env / .06, 0, 1)); mix[-SR // 10:] *= np.linspace(1, 0, SR // 10)
wavfile.write('out/pre-3.wav', SR, mix.astype(np.float32)); subprocess.run('ffmpeg -v error -y -i out/pre-3.wav -af loudnorm=I=-14:TP=-1.5:LRA=9,volume=1.6dB -ar 48000 -ac 2 public/mix-3.wav'.split(), check=True)
L = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9); m = env > .03; print(f'voice {L(v[m]):.1f} dB, effects under it {L((mix - v)[m]):.1f} dB')
