"""Original music and effects, mixed under the narration. Shot times come from src/scene.js, so sounds follow the picture.
Usage: audio.py public/voice.wav public/mix.wav   (needs numpy, scipy, node, ffmpeg)"""
import json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
here = os.path.dirname(os.path.abspath(__file__))
DUR, SH = json.loads(subprocess.run(["node","--input-type=module","-e","import {SHOTS,DURATION} from './src/scene.js'; console.log(JSON.stringify([DURATION,Object.fromEntries(SHOTS.map(s=>[s.id,[s.t,s.end]]))]))"],capture_output=True,check=True,text=True,cwd=here+"/..").stdout)
A = {k:v[0] for k,v in SH.items()}; Z = {k:v[1] for k,v in SH.items()}
at = lambda i,u=0.: A[i]+(Z[i]-A[i])*u                       # a share of the way through a shot
SR = 48000; N = int(SR*DUR); rng = np.random.default_rng(11); mus, fx = np.zeros(N), np.zeros(N)
T = lambda d: np.arange(int(d*SR))/SR
def filt(x, f, kind): return sosfilt(butter(2, f, kind, fs=SR, output="sos"), x)
def add(b, t, x, g=1.0):
    i = max(0,int(t*SR)); x = x[:max(0, N-i)]; b[i:i+len(x)] += x*g
hz = lambda m: 440*2**((m-69)/12)
def noise(d): return rng.normal(size=int(d*SR))
def banjo(m, d=.45):                                        # plucked string (Karplus-Strong), bright and short
    n = int(SR/hz(m)); b = rng.uniform(-1,1,n); y = np.zeros(int(d*SR)); y[:n] = b
    for i in range(n,len(y),n): s = y[i-n:i]; k = min(n,len(y)-i); y[i:i+k] = (.5*(s+np.roll(s,1))*.985)[:k]
    return filt(y,180,"high")*np.minimum(1,(d-T(d))*25)
def bass(m, d=.4): t = T(d); return sum(np.sin(2*np.pi*hz(m)*k*t)*np.exp(-t*(5+2*k))/k**1.6 for k in range(1,6))*np.minimum(1,t*250)
def reed(m, d):                                             # harmonica-like
    t = T(d); p = 2*np.pi*np.cumsum(hz(m)*(1+.006*np.sin(2*np.pi*5.2*t)*np.minimum(1,t*3)))/SR
    return filt(sum(np.sin(p*k+k)/k**.9 for k in range(1,9)),(300,3200),"band")*np.minimum(1,t*30)*np.minimum(1,(d-t)*16)*.5
def piano(m, d=.6):
    t = T(d); x = 0
    for det in (.9988,1.0015): x = x+sum(np.sin(2*np.pi*hz(m)*det*k*(1+.0004*k*k)*t+k)*np.exp(-t*(3+k*1.4))/k**1.2 for k in range(1,9))
    return x*.5*np.minimum(1,t*500)*np.minimum(1,(d-t)*30)
def bell(m, d=1.2): t = T(d); return sum(np.sin(2*np.pi*hz(m)*r*t)*np.exp(-t*q)*a for r,q,a in [(1,3,1),(2.76,5,.5),(5.4,8,.25)])
def brush(d=.1): t = T(d); return filt(noise(d),(2200,8000),"band")*np.exp(-t*32)*np.minimum(1,t*200)
def kick(d=.25): t = T(d); return np.sin(2*np.pi*(48*t+3.2*(1-np.exp(-t*30))))*np.exp(-t*13)
def thud(d=.35): t = T(d); return kick(d)+filt(noise(d),400,"low")*np.exp(-t*25)
def whoosh(d=.6): t = T(d); n = noise(d); return (filt(n,(300,1200),"band")*(1-t/d)+filt(n,(1200,5000),"band")*(t/d)*.7)*np.sin(np.pi*t/d)**2
def paper(d=.14): t = T(d); return filt(noise(d),(1800,7000),"band")*np.sin(np.pi*t/d)**.6
# --- the tune: a train shuffle in G, two beats per bar, long-short eighths
CH = {"G":(43,[59,62,67]),"C":(48,[60,64,67]),"D":(50,[57,62,66]),"Em":(40,[59,64,67]),"E7":(40,[59,62,68]),"A7":(45,[61,64,67]),"Gm":(43,[58,62,67]),"Eb":(39,[58,63,67])}
TUNE = [("G",[62,64,67,None]),("G",[71,None,69,67]),("C",[64,67,72,None]),("G",[71,69,67,None]),("Em",[71,None,74,71]),("A7",[73,71,69,None]),("D",[66,69,74,72]),("G",[71,None,67,None]),
        ("C",[76,None,74,72]),("G",[71,74,79,None]),("E7",[76,74,71,68]),("A7",[69,None,73,76]),("D",[78,76,74,None]),("D",[72,69,66,62]),("G",[67,71,74,79]),("G",[79,None,67,None])]
B = 60/126; SW = .62
def shuffle(a, b, k=0, g=1., mel=True, lead="reed"):
    n, t = 0, a
    while t < b-.08:
        c, m = TUNE[(k+n//2)%16]; r, ch = CH[c]
        add(mus,t,bass(r if n%2 == 0 else r+7),.34*g); add(mus,t,kick(),.13*g)
        for q,v in ((0,.05),(.31,.035),(.5,.10),(SW+.19,.045)): add(mus,t+B*q,brush(),v*g)          # chugga-chugga
        if t+B*.5 < b-.05:
            for j,x in enumerate(ch): add(mus,t+B*.5+j*.012,banjo(x,.3),.075*g)
        if mel:
            for h in (0,1):
                x = m[(n%2)*2+h]; u = t+h*B*SW
                if x and u < b-.05: add(mus,u,banjo(x+(12 if lead == "banjo" else 0),.5),.17*g); lead == "reed" and add(mus,u,reed(x,B*.62),.10*g)
        n += 1; t = a+n*B
def soft(a, b, k=0, g=1.):                                    # the same tune slowed down on piano
    n, t, bt = 0, a, B*1.3
    while t < b-.08:
        c, m = TUNE[(k+n//2)%16]; r, ch = CH[c]
        for i,x in enumerate([r+12 if n%2 == 0 else ch[0]]+ch): add(mus,t+i*bt/4,piano(x,.9),.085*g)
        for h in (0,1):
            x = m[(n%2)*2+h]
            if x and t+h*bt/2 < b-.05: add(mus,t+h*bt/2,piano(x,1.2),.16*g); add(mus,t+h*bt/2,bell(x+12,1.1),.03*g)
        n += 1; t = a+n*bt
def sneak(a, b, k=0, g=1., st=.25):
    n, t = 0, a
    while t < b-.05: add(mus,t,bass([43,46,50,49,43,55,51,50][n%8]+k,.35),.30*g); n%2 and add(mus,t,brush(),.06*g); n%4 == 2 and add(mus,t,banjo([70,73,74,69][n//4%4]+k,.4),.09*g); n += 1; t = a+n*st
def hit(t, ms, g=.15):
    for m in ms: add(mus,t,piano(m,1.3),g)
    add(mus,t,kick(),.2)
shuffle(0,Z["happy"]-.05,0,.95); shuffle(A["africa"],Z["jumper"]-.05,0,1.05,lead="reed"); sneak(A["miss"],at("miss",.8),2,1.,.16)
hit(A["boots"],(31,43,46,50),.13); soft(at("boots",.35),Z["boots"],4,.7)
shuffle(A["pegs"],Z["job"],8,.9,lead="banjo")
for i in range(5): add(mus,A["heavy"]+.05+i*.55,bass([43,42,41,40,39][i],.7),.42); add(mus,A["heavy"]+.05+i*.55,piano([58,57,56,55,54][i],.7),.12)
sneak(A["market"],Z["oxen"],0); soft(A["home"],Z["home"]-.1,8,1.1); hit(26.81,(55,59,62,67,71),.10)
shuffle(A["trolley"],Z["watch"]-.1,0,1.05); sneak(A["toot"],at("learn",.95),0,.8); shuffle(A["pull"],Z["feet"]-.1,8,1.1)
sneak(A["look"],A["sees"]-.05,3,1.,.2); hit(at("sees",.28),(38,44,50,56,59),.13)
for i in range(3): add(mus,A["complain"]+i*.24,thud(.25),.25); add(mus,A["complain"]+i*.24,bass(38-i,.3),.4)
sneak(A["test"],Z["test"]-.05,1,1.,.3)
for i in range(4): add(mus,A["whistle1"]+i*.6,bass(38+i,.6),.36)          # nearly nothing: let the test play
hit(A["stumped"],(43,55,59,62,67),.12); shuffle(A["stumped"]+.35,Z["pay"]-.05,8,1.,lead="banjo"); shuffle(A["years"],Z["years"]-.05,0,1.15)
soft(A["never"],Z["never"]-.05,8,1.1); sneak(A["fired"],Z["fired"]-.1,3,1.,.22)
H = Z["hired"]-1.35                                                  # the HIRED stamp lands
for i,m in enumerate([43,55,59,62,67,71,74,79]): add(mus,H+.24+i*.05,piano(m,1.3),.30); add(mus,H+.24+i*.05,banjo(m+12,.6),.12)
for m in (55,59,62,67): add(mus,H+.24,reed(m,1.0),.12)
# --- effects. Living things and machines are recorded-style clips (ElevenLabs sound effects); hits and whooshes are made here
def clip(n): return np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",f"{here}/sfx/{n}.mp3","-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout,np.float32).astype(float)
CL = {n:clip(n) for n in ("baboon","train","whistle","lever","market","small","crowd1")}
def play(n, a, d, db, off=0., fi=.02, fo=.2):               # db = loudness of the loudest 0.2 s
    x = CL[n][int(off*SR):int((off+d)*SR)].copy(); t = T(len(x)/SR)[:len(x)]; x = x[:len(t)]; D = len(x)/SR; w = SR//5
    pk = np.sqrt(max(1e-9,fftconvolve(x*x,np.ones(w)/w,"full").max())); add(fx,a,x/pk*np.clip(t/fi,0,1)*np.sin(np.pi/2*np.clip((D-t)/fo,0,1))**2,10**(db/20))
for i in A:
    if A[i] > 0 and i not in ("lever1","whistle2","lever2"): add(fx,A[i]-.2,whoosh(.55),.07)
def pop(a, m=84): add(fx,a,bell(m,.5),.08); add(fx,a,paper(.06),.13)
def step(a, wood=0): add(fx,a,filt(thud(.09),900 if wood else 600,"low"),.2 if wood else .1); wood and add(fx,a,banjo(45,.08),.10)
def slide(a, d, f0, f1, g=.06): t = T(d); add(fx,a,np.sin(2*np.pi*np.cumsum(f0+(f1-f0)*t/d+14*np.sin(2*np.pi*6*t))/SR)*np.hanning(len(t))**.4,g)
def toot(a, db=-17, d=.75): play("whistle",a,d,db,0,.01,.15)
def clunk(a, db=-17): play("lever",a,.8,db,0,.002,.3)
clunk(at("happy",.24),-19); play("train",0,4.2,-24,3.6,.05,.5); clunk(.02,-22); play("baboon",1.05,.75,-27,1.0,.05,.2); play("train",A["africa"],2.3,-25,4.4,.2,.6); toot(A["africa"]+.25,-27)
pop(A["james"]+.5); pop(A["jumper"]+.55,88); play("train",A["jump"],3.6,-28,3.6,.2,.4); slide(at("jump",.1),.75,420,900,.05); add(fx,at("jump",.9),thud(.25),.4)
slide(A["miss"]+.25,.85,1000,260,.07); play("train",A["boots"]-.1,1.7,-22,5.0,.05,.7); add(fx,at("boots",.62),thud(.2),.3)
for i in range(4): step(at("pegs",.15+i*.2),1)
pop(at("job",.2),86); clunk(at("job",.6),-26)
for i in range(3): play("lever",A["heavy"]+.35+i*.8,.3,-27,0,.002,.15)
play("market",A["market"],3.1,-24,1.9,.2,.5)
play("baboon",A["home"]+.75,1.0,-25,.9,.05,.25); pop(A["home"]+1.35,88)
play("train",A["trolley"],1.8,-31,1.0,.2,.4)
for i in range(6): step(A["trolley"]+.1+i*.285)
for i in range(6): play("lever",A["ride"]+.05+i*.19,.12,-31,0,.002,.08)   # wheels over the rail joints
for i in range(3): add(fx,A["keys"]+.3+i*.16,bell(93+i*2,.35),.05)
play("train",A["keys"],2.0,-31,2.4,.2,.4); clunk(at("watch",.18),-25); clunk(at("watch",.6),-25); play("baboon",at("watch",.72),.7,-28,.8,.05,.2)
toot(A["toot"]+.35,-19)
for i in range(3): pop(A["learn"]+.15+i*.3,84+i*3)
toot(A["pull"]+.2,-23); clunk(at("pull",.52),-17); add(fx,at("feet",.45),thud(.15),.35); add(fx,at("feet",.5),thud(.12),.25)
play("train",A["look"],3.0,-27,2.6,.1,.5); play("baboon",at("sees",.45),.8,-21,1.45,.02,.25)
play("small",A["complain"],1.0,-27,.5,.05,.4); add(fx,A["complain"]+.1,paper(.2),.2)
for i in range(3): step(A["test"]+.2+i*.3)
toot(A["whistle1"],-16,.5); clunk(A["lever1"]+.22,-15); toot(A["whistle2"],-16,.22); toot(A["whistle2"]+.24,-16,.26); clunk(A["lever2"]+.24,-15)
play("small",A["stumped"],1.2,-28,2.,.1,.4); add(fx,A["payroll"]+.35,paper(.18),.2); add(fx,A["payroll"]+.7,thud(.15),.3)
for i in range(5): add(fx,A["pay"]+.12+i*.07,bell(90+(i*5)%7,.3),.05)
add(fx,A["pay"]+1.42,thud(.15),.3); add(fx,A["pay"]+1.44,bell(86,.6),.07)
clunk(at("years",.1),-24); play("train",A["years"],1.9,-26,3.2,.1,.6); toot(at("years",.6),-29); add(fx,at("never",.55),bell(88,.8),.06)
play("train",A["fired"],2.1,-30,2.4,.1,.4); 
for i in range(5): add(mus,A["hired"]+.1+i*.13,filt(noise(.09),(900,5000),"band")*np.exp(-T(.09)*30),.05+.03*i)   # a short drum roll, then a gap
add(fx,H-.28,whoosh(.32),.28)
def slam():                                                 # rubber and wood hitting the desk: a crack, a wooden knock, a deep boom, a little room
    d = 1.1; t = T(d); x = filt(noise(d),(1200,7500),"band")*np.exp(-t*70)*1.1+filt(noise(d),(180,900),"band")*np.exp(-t*26)*1.5
    x += np.sin(2*np.pi*(52*t+4.5*(1-np.exp(-t*34))))*np.exp(-t*7)*1.5+sum(np.sin(2*np.pi*f*t)*np.exp(-t*q)*g for f,q,g in [(236,34,.7),(411,42,.45),(655,55,.3)])
    r = filt(noise(d),(200,2500),"band")*np.exp(-t*9)*.10; r[:int(.03*SR)] = 0; return np.tanh((x+r)*1.1)
add(fx,H,slam(),.95); play("lever",H+.005,.5,-20,0,.002,.2); add(fx,H+.22,paper(.1),.18)
play("crowd1",H+.3,1.2,-23,.5,.12,.5); play("baboon",H+.42,.7,-22,1.45,.02,.25)
sneak(A["next"]+.1,DUR-1.25,0,.8,.25); n0 = DUR-1.17; hit(n0,(43,55,59,62,67),.14); add(fx,n0,slam(),.30); pop(n0+.1,88); play("baboon",n0+.3,.6,-25,1.0,.05,.2)
v = np.zeros(N); x = np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",sys.argv[1],"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout,np.float32)[:N]; v[:len(x)] = x
env = np.clip(fftconvolve(np.abs(v),np.ones(SR//8)/(SR//8),"same")/.05,0,1)
bed = mus*(1-.5*env)*.31; mix = v+bed+fx*(1-.25*env)*.9
echo = np.zeros(N); d = int(.021*SR); echo[d:] = mus[:-d]; out = np.stack([mix+echo*.12,mix-echo*.12],1); f = np.ones(N); f[-SR//3:] = np.linspace(1,0,SR//3); out *= f[:,None]
tmp = sys.argv[2]+".pre.wav"; wavfile.write(tmp,SR,out.astype(np.float32))
subprocess.run(["ffmpeg","-v","error","-y","-i",tmp,"-af","loudnorm=I=-14:TP=-1.5:LRA=9","-ar","48000",sys.argv[2]],check=True); os.remove(tmp)
db = lambda x,m: round(float(20*np.log10(np.sqrt(np.mean(x[m]**2))+1e-9)),1); m = env > .6
print("voice",db(v,m),"music",db(bed,m),"effects",db(fx*.9,m),"| bed by shot:"," ".join(f"{k} {db(v[int(A[k]*SR):int(Z[k]*SR)],slice(None))}/{db((mix-v)[int(A[k]*SR):int(Z[k]*SR)],slice(None))}" for k in A))
