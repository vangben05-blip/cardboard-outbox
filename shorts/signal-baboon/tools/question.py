"""Adds the closing question after the narration. python3 tools/question.py VOICE.wav WORDS.json QUESTION.mp3 OUT.wav OUT.json
Times below belong to the take used (a long pause after "So" is shortened); START/G0/G1/STOP and WORDS change with a new take."""
import json, subprocess, sys, numpy as np
from scipy.io import wavfile
vin, win, qin, vout, wout = sys.argv[1:]; SR = 48000; K = 1.1; GAP = 1.35                     # K: speed, GAP: silence for the stamp
START, G0, G1, STOP = .2, .80, 1.10, 3.4
WORDS = [("So,", .2), ("which", 1.15), ("animal", 1.5), ("should", 2.0), ("we", 2.24), ("hire", 2.44), ("next?", 2.96)]; LAST = 3.25
def read(a, af="anull"):
    r = subprocess.run(["ffmpeg", "-v", "error", *a, "-af", af, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()
v = read(["-i", vin]); f = int(.02*SR); ramp = np.linspace(0, 1, f)
trim = f"[0:a]asplit[p][q];[p]atrim={START}:{G0},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={G0-START-.02}:d=0.02[a];[q]atrim={G1}:{STOP},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={STOP-G1-.08}:d=0.08[b];[a][b]concat=n=2:v=0:a=1,atempo={K},highpass=f=70[o]"
r = subprocess.run(["ffmpeg", "-v", "error", "-i", qin, "-filter_complex", trim, "-map", "[o]", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
x = np.frombuffer(r.stdout, np.float32).copy()
loud = lambda a: np.sqrt(np.mean(a[np.abs(a) > .02]**2)); x = np.clip(x*loud(v)/loud(x), -.84, .84)
W = json.load(open(win)); at = W[-1][2]+GAP; m = lambda t: round(at+(t-START-(G1-G0 if t > 1 else 0))/K, 2)
e = [m(t) for _, t in WORDS]+[m(LAST)]; W += [[w, e[i], e[i+1]] for i, (w, _) in enumerate(WORDS)]; json.dump(W, open(wout, "w"))
i = int(at*SR); o = np.zeros(i+len(x)); o[:len(v)] = v[:len(o)]; o[i:] += x; wavfile.write(vout, SR, o.astype(np.float32))
