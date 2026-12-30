"""Episode 4: effects under the finished voice, no music. Usage: python3 tools/audio4.py"""
import json, subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR, DUR = 48000, 47.3; N = int(SR * DUR); rng = np.random.default_rng(4); fx = np.zeros(N)
T = lambda d: np.arange(int(d * SR)) / SR
filt = lambda x, f, k: sosfilt(butter(2, f, k, fs=SR, output='sos'), x)
def load(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def add(t, x, g): i = int(t * SR); x = x[:max(0, N - i)]; fx[i:i + len(x)] += x * g
noise = lambda d: rng.normal(size=int(d * SR))
def whoosh(a, d=.4, g=.09): t = T(d); n = noise(d); add(a, (filt(n, (300, 1200), 'band') * (1 - t / d) + filt(n, (1200, 5000), 'band') * t / d * .7) * np.sin(np.pi * t / d) ** 2, g)
def thud(a, g=.4, d=.35): t = T(d); add(a, np.sin(2 * np.pi * (46 * t + 3 * (1 - np.exp(-t * 30)))) * np.exp(-t * 13) + filt(noise(d), 400, 'low') * np.exp(-t * 25), g)
def pop(a, g=.25): t = T(.09); add(a, np.sin(2 * np.pi * (380 * t + 5 * (1 - np.exp(-t * 60)))) * np.exp(-t * 55) + filt(noise(.09), (900, 4000), 'band') * np.exp(-t * 90) * .3, g)
def ting(a, f=2100, g=.035): t = T(.9); add(a, sum(np.sin(2 * np.pi * f * r * t) * np.exp(-t * q) * k for r, q, k in [(1, 6, 1), (2.76, 9, .4), (5.4, 14, .2)]), g)
CL = {n: load(f'tools/sfx/{n}.mp3') for n in 'tape pieces fryer coins gasp sizzle door'.split()}
def play(n, a, d, db, off=0., fi=.01, fo=.15):   # db: loudness of the loudest 50 ms
    x = CL[n][int(off * SR):int((off + d) * SR)].copy(); t = np.arange(len(x)) / SR; D = len(x) / SR
    pk = np.sqrt(np.convolve(x * x, np.ones(2400) / 2400, 'same').max()); add(a, x / pk * np.clip(t / fi, 0, 1) * np.clip((D - t) / fo, 0, 1), 10 ** (db / 20))
B = .484
def tap(a, g=.16): t = T(.06); add(a, filt(noise(.06), (500, 2600), 'band') * np.exp(-t * 95) + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 80), g)
def blip(a, f=880, g=.07): t = T(.22); add(a, (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 16) * np.clip(t * 400, 0, 1), g)
TM = json.loads(open('src/timing4.js').read().split('export default ')[1].rstrip(';\n'))['words']
def w(s, n=1): return [a for x, a, *_ in TM if x == s][n - 1]
A, Z = w('WHO'), w('HE'); FA, FB = round((A - .05) * 30) / 30, round((Z - .05) * 30) / 30
# the burger place: a quiet room under every shot that is there
for a, b in [(0, w('JUST')), (w('DO', 2) - .1, w('IN', 2)), (w('THEN'), FA), (FB, w('GOOD', 2) - .35)]: play('fryer', a, b - a, -33, a % 8, .08, .08)
# waking up in it
thud(w('RUINED'), .45); whoosh(w('RUINED') - .05, .3, .08); thud(w('LIFE'), .3); whoosh(w("I'M"), .3, .08); thud(w('UNIFORM'), .4); whoosh(w("DON'T") - .05, .25, .1); thud(w("DON'T"), .35)
whoosh(w('AND') + .15, .9, .06); thud(w('DENISE'), .6); ting(w('DENISE') + .03, 2300, .05); blip(w('YOU') - .1, 1320, .05); blip(w('YOU') + .02, 1760, .05); thud(w('BITCH'), .4); thud(w('LOOK'), .45); whoosh(w('LOOK') - .05, .25, .09)
# the club
whoosh(w('JUST') - .1, .3, .1); pop(w('JUST'), .3); whoosh(w('ONE') - .05, w('TRUST') - w('ONE') - .1, .13); ting(w('TRUST') - .3, 2700, .05); thud(w('TRUST') - .03, .4); pop(w('TRUST') + .02, .3); whoosh(w('I', 5), .3, .08); [ting(w('OWNER') + i * .08, 1700 + 250 * i, .03) for i in range(3)]
thud(w('NOT'), .5); [whoosh(w('NOT') + .1 + i * .28, .2, .05) for i in range(3)]; thud(w('OWNER', 2), .45)
# the wall
whoosh(w('WALL') - .05, .3, .08); [ting(w('WALL') + .15 + i * .09, 1500 + 260 * i, .035) for i in range(4)]; [ting(w('MONTH') + i * .07, 1600 + 300 * i, .045) for i in range(6)]; thud(w('MONTH'), .35); thud(w('NIGHT'), .5)
# out, nearly
[tap(w('TRY') + .02 + i * .24, .26) for i in range(4)]; play('gasp', w('DENISE', 3) - .12, 1.0, -21, .38); thud(w('DENISE', 3), .5); thud(w('NO'), .7); play('sizzle', w('COOKED') - .15, .95, -20, 2.6, .04, .2); thud(w('COOKED'), .5)
# his version
whoosh(w('IN', 2) - .1, .35, .1); [whoosh(w('RUN') + i * .24, .22, .06) for i in range(5)]; [pop(w('RUN') + i * .1, .14) for i in range(5)]; pop(w('HEADSET') + .1, .4); whoosh(w('PURE') - .2, .25, .13); thud(w('PURE'), .55); [ting(w('PURE') + i * .07, 1700 + 300 * i) for i in range(5)]
# the footage
whoosh(w('KITCHEN') - .2, .3, .1); thud(w('KITCHEN'), .3); whoosh(A - .5, .42, .12); add(FA, filt(noise(FB - FA), (500, 3000), 'band'), .006); pop(w('THICK'), .6); whoosh(w('THICK'), .4, .12); [pop(w('THICK') + .15 + i * .11, .12) for i in range(5)]; thud(w('BITCHES'), .4)
# the money
play('coins', FB, 1.55, -19, .36, .01, .15); thud(w('HUNDRED'), .5); whoosh(w('MY', 4), .25, .08); tap(w('MY', 4) + .1, .4); thud(w('THAT'), .5)
blip(w('NEXT') - .05, 1180, .06); blip(w('NEXT') + .07, 890, .06); whoosh(w('MY', 5), .35, .1); thud(w('BOSS'), .85); whoosh(w('SO', 2) - .15, .3, .09); blip(w('SO', 2), 740, .05)
# the real one
play('door', w('THEN', 2) - .14, .7, -17, 1.28); thud(w('THEN', 2) - .05, .8); [tap(w('THE', 9) + i * .2, .3) for i in range(4)]; thud(w('DENISE', 4), .6); whoosh(w('BACK') - .08, .25, .1); thud(w('BACK'), .55); whoosh(w("I'VE") - .1, .3, .11); tap(w("I'VE"), .5); tap(w('NOTHING'), .2)
# the end
thud(w('NEVER'), .4); play('tape', w('AGAIN') - .02, .55, -19, 1.05); whoosh(w('AGAIN') + .36, .2, .1); tap(w('AGAIN') + .45, .5); g = w('GOOD', 2); pop(g - .3, .5); thud(g - .28, .55); whoosh(g - .32, .4, .13); e = w('EVENING'); whoosh(e, .6, .13); pop(e + .35, .4); thud(e + .45, .55); ting(e + .47, 2400, .06)
v = np.zeros(N); x = load('voice/episode-4-rant.mp3')[:N]; v[:len(x)] = x
# through the club camera: thin, boxy and slightly overdriven
a, b = int(FA * SR), int(FB * SR); y = sosfilt(butter(4, (380, 3800), 'band', fs=SR, output='sos'), v[a:b]); y = np.tanh(y / np.abs(y).max() * 2.2); v[a:b] = y * np.sqrt((v[a:b] ** 2).mean() / (y ** 2).mean())
env = fftconvolve(np.abs(v), np.ones(SR // 10) / (SR // 10), 'same'); mix = v + fx * (1 - .3 * np.clip(env / .06, 0, 1)); mix[-SR // 10:] *= np.linspace(1, 0, SR // 10)
wavfile.write('out/pre-4.wav', SR, mix.astype(np.float32)); subprocess.run('ffmpeg -v error -y -i out/pre-4.wav -af loudnorm=I=-14:TP=-1.5:LRA=9,volume=1.6dB -ar 48000 -ac 2 public/mix-4.wav'.split(), check=True)
L = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9); m = env > .03; print(f'voice {L(v[m]):.1f} dB, effects under it {L((mix - v)[m]):.1f} dB')
