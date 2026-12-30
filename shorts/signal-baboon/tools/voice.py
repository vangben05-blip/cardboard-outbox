"""Tighten a narration take and write word timings: the words come from SCRIPT.txt, the times from speech recognition (sherpa-onnx, Parakeet TDT).
Usage: voice.py IN.mp3 OUT.wav words.json MODEL_DIR [SECONDS]"""
import difflib, json, re, subprocess, sys
from pathlib import Path
import numpy as np, sherpa_onnx
SR, MAXGAP = 48000, 0.17
src, wav, out, mod = sys.argv[1:5]; goal = float(sys.argv[5]) if len(sys.argv) > 5 else 63.0
def pcm(f, sr): return np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",f,"-ac","1","-ar",str(sr),"-f","f32le","-"],capture_output=True,check=True).stdout,np.float32)
a = pcm(src, SR); hop = SR//100
rms = np.sqrt(np.array([np.mean(a[i:i+hop]**2) for i in range(0,len(a)-hop,hop)])); quiet = rms < 0.03*np.percentile(rms,95)
keep, cap, started, i = [], int(MAXGAP*100), False, 0
while i < len(quiet):
    j = i
    while j < len(quiet) and quiet[j] == quiet[i]: j += 1
    seg = a[i*hop:j*hop]
    if quiet[i]:
        if not started: seg = seg[-3*hop:]
        elif j-i > cap: h = cap//2*hop; f = np.linspace(1,0,hop); x, y = seg[:h].copy(), seg[-h:].copy(); x[-hop:] *= f; y[:hop] *= f[::-1]; seg = np.concatenate([x,y])
    else: started = True
    keep.append(seg); i = j
b = np.concatenate(keep); tempo = max(1.0, len(b)/SR/goal)
subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac","1","-i","-","-af",f"atempo={tempo},highpass=f=70,loudnorm=I=-15:TP=-1.5","-ar",str(SR),wav],input=b.astype(np.float32).tobytes(),check=True)
r = sherpa_onnx.OfflineRecognizer.from_transducer(*[str(next(Path(mod).glob(k+"*.onnx"))) for k in ("encoder","decoder","joiner")],tokens=f"{mod}/tokens.txt",num_threads=3,model_type="nemo_transducer")
x = pcm(wav,16000); D = len(x)/16000; heard = []
t0 = 0.
while t0 < D-.3:                                  # windows of about 20 s, cut at a quiet spot
    t1 = min(D, t0+20)
    if t1 < D: w = [np.mean(x[int((t1-4+k*.05)*16000):int((t1-4+k*.05+.12)*16000)]**2) for k in range(78)]; t1 = t1-4+int(np.argmin(w))*.05+.06
    s = r.create_stream(); s.accept_waveform(16000,np.concatenate([x[int(t0*16000):int(t1*16000)],np.zeros(8000,np.float32)])); r.decode_stream(s); y = s.result
    for tok,t in zip(y.tokens,y.timestamps):
        if tok[0] in " ▁" or not heard: heard.append([tok.strip(" ▁"),t0+t])
        else: heard[-1][0] += tok
    t0 = t1
n = lambda s: re.sub(r"[^a-z0-9]","",s.lower())
W = Path("SCRIPT.txt").read_text().split(); S = []
S = [(k,n(w)) for k,w in enumerate(W)]
H = [n(h[0]) for h in heard]; t = [None]*len(W)
for tag,i1,i2,j1,j2 in difflib.SequenceMatcher(None,[p for _,p in S],H,autojunk=False).get_opcodes():
    if tag == "equal":
        for d in range(i2-i1): t[i1+d] = heard[j1+d][1]
    else: print(tag,[W[k] for k in range(i1,i2)],"heard",[h[0] for h in heard[j1:j2]],"at",round(heard[min(j1,len(heard)-1)][1],2)); 
    if tag == "replace": t[i1] = heard[j1][1]
if t[0] is None: t[0] = 0.
for k in range(len(t)):
    if t[k] is None: q = next(m for m in range(k,len(t)+1) if m == len(t) or t[m] is not None); e = D if q == len(t) else t[q]; t[k] = t[k-1]+(e-t[k-1])/(q-k+1)
o = [[w,round(max(0,t[k]),2),round(min(t[k+1] if k+1 < len(t) else D, t[k]+.9),2)] for k,w in enumerate(W)]
json.dump(o,open(out,"w")); print("trimmed",round(len(b)/SR,1),"tempo",round(tempo,3),"length",round(D,2),"words/s",round(len(W)/D,2))
