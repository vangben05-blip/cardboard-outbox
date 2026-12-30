"""Opens a silence before the closing question, for the FIRED stamp. python3 tools/gap.py VOICE.wav WORDS.json SECONDS (changes both files; run once, right after voice.py)"""
import json, sys, numpy as np
from scipy.io import wavfile
wav, wj, sec = sys.argv[1], sys.argv[2], float(sys.argv[3]); sr, x = wavfile.read(wav); W = json.load(open(wj))
i = max(k for k, w in enumerate(W) if w[0] == "So,"); t = W[i][1]
assert t-W[i-1][1] < 1.2, "the gap is already there"
lo = int((t-.35)*sr); h = sr//50; e = [float(np.mean(np.square(x[k:k+h], dtype=float))) for k in range(lo, int((t+.02)*sr), h//2)]
c = lo+int(np.argmin(e))*(h//2)+h//2; f = np.linspace(0, 1, h//2); a, b = x[:c].astype(float), x[c:].astype(float); a[-len(f):] *= f[::-1]; b[:len(f)] *= f
wavfile.write(wav, sr, np.concatenate([a, np.zeros(int(sec*sr)), b]).astype(x.dtype)); W[i-1][2] = round(c/sr, 2)
for w in W[i:]: w[1] = round(w[1]+sec, 2); w[2] = round(w[2]+sec, 2)
json.dump(W, open(wj, "w")); print("cut at", round(c/sr, 2), "level", min(e)**.5)
