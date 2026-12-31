"""Sound for "No, Ma'am": effects under the voice (public/maam-fx.wav) and the same with the song at one steady level (public/maam-mix.wav). python3 tools/maam-audio.py"""
import json, re, subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR = 48000; J = json.loads(open('src/timing-maam.js').read().split('export default ')[1].rstrip(';\n')); TM, DUR = J['words'], J['end']; N = int(SR * DUR); rng = np.random.default_rng(6); fx = np.zeros(N)
T = lambda d: np.arange(int(d * SR)) / SR
filt = lambda x, f, k: sosfilt(butter(2, f, k, fs=SR, output='sos'), x)
def load(p, ch=1, *o): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, *o, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float).reshape(-1, ch)
def add(t, x, g): i = max(0, int(t * SR)); x = x[:max(0, N - i)]; fx[i:i + len(x)] += x * g
noise = lambda d: rng.normal(size=int(d * SR))
def whoosh(a, d=.4, g=.09): t = T(d); n = noise(d); add(a, (filt(n, (300, 1200), 'band') * (1 - t / d) + filt(n, (1200, 5000), 'band') * t / d * .7) * np.sin(np.pi * t / d) ** 2, g)
def thud(a, g=.4, d=.35): t = T(d); add(a, np.sin(2 * np.pi * (46 * t + 3 * (1 - np.exp(-t * 30)))) * np.exp(-t * 13) + filt(noise(d), 400, 'low') * np.exp(-t * 25), g)
def pop(a, g=.25): t = T(.09); add(a, np.sin(2 * np.pi * (380 * t + 5 * (1 - np.exp(-t * 60)))) * np.exp(-t * 55) + filt(noise(.09), (900, 4000), 'band') * np.exp(-t * 90) * .3, g)
def ting(a, f=2100, g=.035, q0=6): t = T(.9); add(a, sum(np.sin(2 * np.pi * f * r * t) * np.exp(-t * q) * k for r, q, k in [(1, q0, 1), (2.76, 9, .4), (5.4, 14, .2)]), g)
def tap(a, g=.16): t = T(.06); add(a, filt(noise(.06), (500, 2600), 'band') * np.exp(-t * 95) + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 80), g)
def click(a, g=.2): t = T(.03); add(a, filt(noise(.03), (1800, 7000), 'band') * np.exp(-t * 260), g); add(a + .05, filt(noise(.03), (1200, 5000), 'band') * np.exp(-t * 260), g * .7)
def beep(a, f=1900, g=.05, d=.09): t = T(d); add(a, np.sign(np.sin(2 * np.pi * f * t)) * .5 * np.clip(t * 500, 0, 1) * np.clip((d - t) * 500, 0, 1), g)
def boing(a, g=.12, f=150): t = T(.6); add(a, np.sin(2 * np.pi * (f * t + 1.6 * np.sin(2 * np.pi * 8 * t) * np.exp(-t * 5))) * np.exp(-t * 6), g)
def squeak(a, f=900, g=.03, d=.13): t = T(d); add(a, np.sin(2 * np.pi * (f * t + 900 * t * t)) * np.sin(np.pi * t / d) ** 2, g)
def pluck(a, f, g=.1): n = int(SR / f); b = rng.uniform(-1, 1, n); y = np.empty(int(1.4 * SR)); y[:n] = b; [y.__setitem__(slice(i, min(i + n, len(y))), (.5 * (y[i - n:i] + np.roll(y[i - n:i], 1)) * .994)[:len(y) - i]) for i in range(n, len(y), n)]; add(a, y * np.exp(-T(1.4) * 2)[:len(y)], g)
def splat(a, g=.3): t = T(.4); add(a, filt(noise(.4), (150, 1600), 'band') * np.exp(-t * 14) * (1 + .7 * np.sin(2 * np.pi * 27 * t)) + np.sin(2 * np.pi * (90 * t + 4 * np.exp(-t * 18))) * np.exp(-t * 16) * .7, g)
def glug(a, d, g=.16): t = T(d); w = .5 + .5 * np.sin(2 * np.pi * 9 * t + 2 * np.sin(2 * np.pi * 2.3 * t)); add(a, (filt(noise(d), (180, 900), 'band') * (.4 + w) + .6 * np.sin(2 * np.pi * np.cumsum(120 + 70 * w) / SR) * w) * np.clip(t * 25, 0, 1) * np.clip((d - t) * 8, 0, 1), g)
def drip(a, g=.09): t = T(.12); add(a, np.sin(2 * np.pi * (700 * t + 2600 * t * t)) * np.exp(-t * 38), g)
def dizzy(a, d, g=.05): t = T(d); add(a, filt(noise(d), (200, 1800), 'band') * (.5 - .5 * np.cos(2 * np.pi * t * (1 + 1.3 * t / d))) * np.sin(np.pi * t / d), g)
CL = {n: load(f'tools/sfx/{n}.mp3')[:, 0] for n in 'pieces door drawer gasp tape'.split()}
def play(n, a, d, db, off=0., fi=.01, fo=.15):
    x = CL[n][int(off * SR):int((off + d) * SR)].copy(); t = np.arange(len(x)) / SR; D = len(x) / SR; pk = np.sqrt(np.convolve(x * x, np.ones(2400) / 2400, 'same').max()); add(a, x / pk * np.clip(t / fi, 0, 1) * np.clip((D - t) / fo, 0, 1), 10 ** (db / 20))
def w(s, n=1): return [a for x, a, *_ in TM if x == s][n - 1]
# in the door
thud(.12, .6); whoosh(0, .3, .09); [tap(.42 + i * .42 + .05 * (i % 2), .3) for i in range(7)]; [thud(.42 + i * .42 + .05 * (i % 2), .14, .2) for i in range(7)]; whoosh(w('TEN') - .4, .4, .06)
whoosh(w("IT'S") - .1, .35, .09); [beep(w('2:47') + i * .16) for i in range(2)]; [beep(w('2:47') + .5 + i * .16) for i in range(2)]
# shoes, ninja
[tap(w('YOU', 2) + i * .37, .2) for i in range(3)]; pop(w('OFF') + .02, .6); boing(w('OFF') + .02, .1, 210); [squeak(6.98 + i * .56, 700 + 260 * (i % 2)) for i in range(4)]; whoosh(w('NINJA') - .15, .28, .11); ting(w('NINJA') + .02, 3100, .05)
# everything
k = [w('KNOCK'), w('OVER'), w('EVERY'), w('SINGLE'), w('THING')]
thud(k[0] - .1, .8); [pluck(k[0] - .1 + i * .012, f, .11) for i, f in enumerate([82, 110, 147, 196, 247, 330])]; thud(k[1], .5); play('pieces', k[1] + .1, 1.5, -20, .2); [thud(k[2] + .25 + i * .16, .4) for i in range(3)]; [ting(k[3] + .12 + i * .1, 900 + 170 * (i % 3), .05, 16) for i in range(7)]; [tap(k[3] + .3 + i * .11, .3) for i in range(6)]
e = w('OWN') - .02; thud(e, .7); ting(e, 640, .12, 7); [ting(e + .16 + sum(.16 * .88 ** j for j in range(i)), 640, .06 * (.92 ** i), 14) for i in range(9)]   # the pan settling
click(w('ON') - .01, .5); whoosh(w('ON') + .14, .4, .14); thud(w("SHE'S") - .05, .3)
# questioning
whoosh(w('AND', 8) - .1, .25, .06); [squeak(w("MA'AM") + .5, 500, .05, .3)]; tap(w("MA'AM") + .75, .25); whoosh(w('TWO') - .22, .22, .06); pop(w('TWO'), .25); thud(w('BARS'), .25)
# bed
whoosh(w('INTO') - .05, .4, .12); thud(w('BED') + .05, .9); boing(w('BED') + .05, .2, 110); boing(w('BED') + .4, .09, 130); ting(w('NAILED') - .05, 2600, .05); ting(w('NAILED') + .03, 3300, .04)
dizzy(w('ROOM'), 2.3, .11); whoosh(w('SPINNING'), .7, .08); thud(w('FLOOR'), .8); play('tape', w('FLOOR') - .02, .3, -24, 1.05); [squeak(w('STRETCHING') + i * .35, 380, .025, .2) for i in range(2)]
dizzy(w("THAT'S"), 1.8, .12)
for a in [w('LAMP') - .4, w('GIRLFRIEND', 2) - .35, w('LAMP', 2) - .42, w('GIRLFRIEND', 3) - .42]: whoosh(a, .5, .17)
thud(w('GIRLFRIEND', 2), .25); thud(w('GIRLFRIEND', 3), .25); [ting(w('LAMP', n), 1500, .03) for n in (1, 2)]
whoosh(w('HUGGING') - .1, .45, .07); [squeak(w('LOVE') + i * .45, 300, .03, .3) for i in range(3)]
# the cone
t = T(1.35); add(w('QUIET', 2) + .1, np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 26 * t) > .1) * (np.sin(2 * np.pi * 1.6 * t) > 0), .012)   # a cricket
whoosh(w('IS') - .15, .25, .05); squeak(w('CONE?') + .5, 260, .05, .3); pop(w("IT'S", 3) - .32, .5); whoosh(w("IT'S", 3) - .3, .35, .09); [ting(w("IT'S", 3) + i * .08, 1700 + 280 * i, .035) for i in range(5)]
squeak(w('LAUGH') + .02, 620, .05, .1); squeak(w('LAUGH') + .16, 540, .04, .1); ting(w('WATER') + .08, 2300, .04, 10); [add(w('RUBS') + i * .35, filt(noise(.25), (600, 2600), 'band') * np.sin(np.pi * T(.25) / .25) ** 2, .02) for i in range(4)]
whoosh(w('SHOWED'), .25, .06); beep(w('SHOWED') + .28, 1320, .03, .07); beep(w('SHOWED') + .36, 1760, .03, .1)
[ting(w('KNOW') + .15 + i * .11, 1300 + 200 * i, .02) for i in range(4)]; dizzy(75.95, 1.2, .06); [ting(w('MARRY') + .5 + i * .1, 1500 + 250 * i, .022) for i in range(4)]
# oh no
glug(w("MA'AM", 2) + .25, .55, .1); thud(w("MA'AM", 2) + .3, .35); whoosh(w('GRAB'), .3, .16); pop(w('GRAB') + .3, .4); c = w('CONE', 1); whoosh(c + .08, .25, .12); glug(c + .34, .95, .34); splat(c + .5, .5); [splat(c + .72 + i * .2, .22) for i in range(3)]; [drip(w('AND', 38) + .35 + i * .4, .07) for i in range(16)]
whoosh(w('AND', 39) - .1, .3, .07); splat(w('CONE?', 2) + .55, .2)
v = np.zeros(N); x = load('voice/maam-final.wav')[:N, 0]; v[:len(x)] = x; v *= .89 / np.abs(v).max()
env = fftconvolve(np.abs(v), np.ones(SR // 10) / (SR // 10), 'same'); mix = v + fx * .8 * (1 - .35 * np.clip(env / .06, 0, 1)); mix[-SR // 12:] *= np.linspace(1, 0, SR // 12)
db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9); m = env > .03; vl = db(v[m]); print(f'voice {vl:.1f} dB, effects under it {db((mix - v)[m]):.1f} dB')
def save(p, y):
    wavfile.write('out/pre-maam.wav', SR, y.astype(np.float32)); I = float(re.findall(r'I:\s+(-[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-i', 'out/pre-maam.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'out/pre-maam.wav', '-af', f'volume={-14 - I:.2f}dB,alimiter=limit=0.8:level=0:attack=2:release=60', '-ar', str(SR), '-ac', '2', p], check=True)
save('public/maam-fx.wav', mix)
# the song: 62 seconds of it, repeated on the bar line; its drop (bar 22) lands on the throw-up. One level throughout, 6 dB under the voice, faded in and out
B = 240 / 123.5; song = load('music/voyage.m4a', 2); at = lambda n: .13 + n * B; DROP = c + .36; SEG = [(2, 20), (4, 20), (12, 20), (20, 31)]; t0 = DROP - (18 + 16 + 8 + 2) * B; bed = np.zeros((N + SR, 2)); q = int(.012 * SR); t = t0
for i, (a, b) in enumerate(SEG):
    s0, n = at(a) - (0.012 if i else t), (b - a) * B + (0.012 if i else t); st = t - .012 if i else 0; y = song[int(s0 * SR):int((s0 + n) * SR) + q].copy(); e = np.ones(len(y)); e[-q:] = np.linspace(1, 0, q)
    if i: e[:q] = np.linspace(0, 1, q)
    j = int(st * SR); y = y[:len(bed) - j]; bed[j:j + len(y)] += y * e[:len(y), None]; t += (b - a) * B
bed = bed[:N]; wn = np.hanning(3 * SR); p = fftconvolve((bed ** 2).mean(1), wn, 'same').clip(1e-12) / fftconvolve(np.ones(N), wn, 'same'); bed *= np.sqrt(p.mean() / p).clip(.6, 1.6)[:, None]; bed *= 10 ** ((vl - 6 - db(bed)) / 20); X = np.arange(N) / SR; bed *= (np.clip(X / 1.5, 0, 1) ** 1.5 * np.clip((DUR - X) / 1.8, 0, 1) ** 1.5)[:, None]
save('public/maam-mix.wav', mix[:, None] + bed); print('song starts', round(t0, 2), 'drop', round(DROP, 2)); print('song level every 4 s:', ' '.join(f'{db(bed[i * SR:(i + 4) * SR]):.1f}' for i in range(0, int(DUR) - 3, 4)))
