"""Voice and word times for "No, Ma'am": adds the beat for the throw-up after "grab the cone", snaps words to where their sound starts, writes voice/maam-final.wav and src/timing-maam.js"""
import json, re, subprocess, numpy as np
SR, GAP, CUT, TAIL = 48000, 1.0, 86.38, 1.35
y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice/maam-her.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
# the script, word for word. n: narrator, h: her, y: you
TXT = """n You're drunk as fuck and you told your girlfriend you'd be home by ten and it's 2:47 so you take your shoes off and you're being so quiet you're a fucking ninja and you knock over every single thing you own and the light comes on and she's just sitting there and she goes|h are you drunk?|n and you go|y no ma'am|n and she goes|h how many did you have?|n and you go|y two|n and she goes|h two what?|n and you go|y bars|n and you get into bed and she has no idea you fucking nailed it and the room starts spinning so you put one foot on the floor and she goes|h what are you doing?|n and you go|y stretching|n and you close your eyes and that's so much worse there goes the lamp there goes your girlfriend there goes the lamp there goes your girlfriend and she goes|h why are you hugging the headboard?|n and you go|y I just love this headboard|n and it's really quiet and she goes|h babe is that a traffic cone?|n and you go|y it's for you|n and she's trying so hard not to laugh and she gets you some water and she rubs your back and you go|y I showed the Uber driver your picture|n and she goes|h yeah?|n and you go|y he said you could do better|n and she goes|h what'd you say?|n and you go|y I said I know|n and the room finally stops and you go|y I'm gonna marry you|n and she goes|h you're gonna throw up|n and you go|y no ma'am|n and you grab the cone and you go|y it's okay I got it all in the cone|n and she goes|h babe what's at the bottom of a cone?"""
S = [(p[0], x) for p in TXT.split('|') for x in p[2:].split()]
W = []
for w, a, b in json.load(open('voice/words-maam.json')):   # join "ma 'am" and "two forty seven"
    if w.startswith("'") or w.lower().startswith(('forty', 'seven')) and W[-1][0].lower().startswith('two'): W[-1][2] = b; continue
    W.append([w, a, b])
n = lambda s: re.sub('[^a-z]', '', s.lower())
for (k, s), (w, *_ ) in zip(S, W): assert n(s)[:2] == n(w)[:2] or s == '2:47', (s, w)
assert len(S) == len(W), (len(S), len(W))
F = SR // 100; L = np.sqrt([np.mean(y[i:i + F] ** 2) for i in range(0, len(y) - F, F)]); on = L > .012
V = []; last = 0
for (k, s), (_, a, b) in zip(S, W):
    i = int(max(a, last) * 100)
    while i < len(on) - 1 and not on[i] and i < a * 100 + 60: i += 1      # skip silence before the word
    a = max(a, i / 100, last); b = max(b, a + .12); last = a + .06; q = GAP if a > CUT else 0
    V.append([s.upper(), round(a + q, 2), round(b + q, 2), k])
c = int(CUT * SR); z = np.concatenate([y[:c], np.zeros(int(GAP * SR), np.float32), y[c:], np.zeros(int(TAIL * SR), np.float32)]); from scipy.io import wavfile
wavfile.write('voice/maam-final.wav', SR, z); f = SR / 30; R = np.array([np.sqrt(np.mean(z[int(i * f):int((i + 1) * f)] ** 2)) for i in range(int(len(z) / f))]); R /= np.percentile(R, 95)
json.dump; open('src/timing-maam.js', 'w').write('// written by tools/maam-time.py\nexport default ' + json.dumps({'end': round(len(z) / SR, 3), 'words': V, 'level': [round(float(min(1, x)), 2) for x in R]}) + ';\n'); print(len(z) / SR, 'loudness at the cut', L[int(CUT * 100)]); print(' '.join(f'{w}@{a}{k}' for w, a, b, k in V))
