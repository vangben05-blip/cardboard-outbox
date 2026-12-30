"""Tighten a narration take and write word timings. Usage: voice.py IN.mp3 public/ src/words.json"""
import json, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel
SR, MAXGAP, TEMPO = 48000, 0.15, 1.2
TENDER = 62.0   # raw second where the sad part starts: longer pauses and a slower voice from here
src, pub, out = sys.argv[1:4]
a = np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",src,"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout,np.float32)
hop = SR//100
rms = np.sqrt(np.array([np.mean(a[i:i+hop]**2) for i in range(0,len(a)-hop,hop)]))
quiet = rms < 0.03*np.percentile(rms,95)
keep, run, cap, cut = [], 0, int(MAXGAP*100), 0
started = False
i = 0
while i < len(quiet):
    j = i
    while j < len(quiet) and quiet[j] == quiet[i]: j += 1
    seg = a[i*hop:j*hop]
    if i > TENDER*100 and cap < 45: cap = 45; cut = sum(map(len, keep))
    if quiet[i]:
        if not started: seg = seg[-3*hop:]
        elif j-i > cap:
            h = cap//2*hop; f = np.linspace(1,0,hop)
            x, y = seg[:h].copy(), seg[-h:].copy(); x[-hop:]*=f; y[:hop]*=f[::-1]; seg = np.concatenate([x,y])
    else: started = True
    keep.append(seg); i = j
b = np.concatenate(keep)
def speed(x, k): return np.frombuffer(subprocess.run(["ffmpeg","-v","error","-f","f32le","-ar",str(SR),"-ac","1","-i","-","-af",f"atempo={k}","-f","f32le","-"],input=x.astype(np.float32).tobytes(),capture_output=True,check=True).stdout,np.float32)
b = np.concatenate([speed(b[:cut],TEMPO),speed(b[cut:],1.06)])
subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac","1","-i","-","-af","highpass=f=70,loudnorm=I=-15:TP=-1.5","-ar",str(SR),f"{pub}/voice.wav"],input=b.tobytes(),check=True)
m = WhisperModel("small.en",compute_type="int8",cpu_threads=2)
pcm = np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",f"{pub}/voice.wav","-ac","1","-ar","16000","-f","f32le","-"],capture_output=True,check=True).stdout,np.float32)
segs,_ = m.transcribe(pcm,word_timestamps=True)
w = [[x.word.strip(),round(x.start,2),round(x.end,2)] for s in segs for x in s.words]
json.dump(w,open(out,"w"))
print(len(b)/SR,len(w)); print(" ".join(f"{t}@{s}" for t,s,e in w))
# spelling the transcriber gets wrong
FIX = {}
o = []
for t,s,e in w:
    if t.startswith("-"): o[-1][0] += t; o[-1][2] = e; continue
    o.append([FIX.get(t,t),s,e])
json.dump(o,open(out,"w"))
