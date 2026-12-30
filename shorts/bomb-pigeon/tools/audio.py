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
# --- the tune: a cheeky 1940s swing march in F, two beats per bar, long-short eighths
CH = {"F":(41,[57,60,65]),"F7":(41,[57,60,63]),"Bb":(46,[58,62,65]),"Bdim":(47,[56,59,62]),"C7":(48,[58,60,64]),"Dm":(50,[57,62,65]),"D7":(50,[57,60,66]),"G7":(43,[59,62,65]),"Gm":(43,[58,62,67])}
TUNE = [("F",[65,None,69,72]),("F",[74,72,69,None]),("C7",[70,None,67,64]),("C7",[60,64,67,None]),("Gm",[67,None,70,74]),("C7",[76,74,70,None]),("F",[69,72,77,None]),("F",[72,None,69,65]),
        ("F7",[75,None,72,69]),("Bb",[70,74,77,None]),("Bdim",[80,None,77,74]),("F",[72,77,81,None]),("D7",[78,None,74,72]),("G7",[71,74,77,None]),("C7",[76,79,76,72]),("F",[77,None,65,None])]
B = 60/132; SW = .64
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
gap = .05
shuffle(0,Z["lunch"]-gap,0,1.); sneak(A["war"],Z["miss"]-gap,0,1.,.21); shuffle(A["skinner"],Z["hire"]-gap,8,.95,lead="banjo")
shuffle(A["train"],Z["peck"]-gap,0,.9); sneak(A["strap"],Z["screen"]-gap,2,1.,.24)
for i,m in enumerate((65,69,72)): add(mus,at("plan",(.08,.35,.6)[i]),piano(m,.8),.2); add(mus,at("plan",(.08,.35,.6)[i]),bass(41+(0,4,7)[i],.6),.36)    # one rising note per blueprint row
hit(A["steer"],(41,57,60,65),.12); sneak(A["wrong"],Z["wrong"]-gap,5,1.,.2); shuffle(A["three"],Z["cheque"]-gap,8,1.)
hit(at("works",.55),(41,57,60,65,69),.13); shuffle(A["show"],Z["hits"]-gap,0,1.05)
for i in range(4): add(mus,A["chuckle"]+.1+i*.28,bass(41-i,.5),.36); add(mus,A["chuckle"]+.1+i*.28,piano(57-i,.5),.12)       # the mood sinks while they laugh
soft(A["never"],Z["never"]-.1,8,.8); sneak(A["general"],Z["general"]-.35,0,1.,.23); hit(A["general"]+2.5,(38,44,50,56),.11)
SL, FI = json.loads(subprocess.run(["node","--input-type=module","-e","import {STAMP,FIRED} from './src/script.js'; console.log(JSON.stringify([STAMP,FIRED]))"],capture_output=True,check=True,text=True,cwd=here+"/..").stdout)
for i in range(5): add(mus,A["cancel"]+.25+i*.25,bass(38+i%2,.3),.26)
soft(SL+.35,Z["nofly"]-.1,12,.8); soft(A["home"],Z["home"]-gap,8,1.1); sneak(A["six"],Z["six"]-gap,7,.8,.18); shuffle(A["again"],Z["right"]-gap,8,1.1)
soft(A["over"],Z["over"]-gap,6,1.); shuffle(A["told"],Z["told"]-gap,14,1.1)
for i in range(4): add(mus,A["fired"]+.05+i*.12,filt(noise(.09),(900,5000),"band")*np.exp(-T(.09)*30),.05+.03*i)     # a short drum roll, then the stamp in silence
for i in range(3): add(mus,FI+.32+i*.21,reed((58,57,55)[i],.2 if i < 2 else .5),.20); add(mus,FI+.32+i*.21,bass((46,45,43)[i],.4),.3)      # wah, wah, waah
shuffle(A["next"],DUR-1.2,0,.85,lead="banjo"); hit(DUR-1.0,(41,57,60,65,69,72),.15)
# --- effects. Pigeons, people and planes are recorded-style clips (ElevenLabs); taps, stamps, splashes and coins are earshot; whooshes are made here
def clip(n): return np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",f"{here}/sfx/{n}.mp3","-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout,np.float32).astype(float)
CL = {n[:-4]:clip(n[:-4]) for n in sorted(os.listdir(here+"/sfx"))}
def play(n, a, d, db, off=0., fi=.004, fo=.1):             # db = loudness of the loudest 0.2 s
    x = CL[n][int(off*SR):int((off+d)*SR)].copy(); t = T(len(x)/SR)[:len(x)]; x = x[:len(t)]; D = len(x)/SR; w = SR//5
    pk = np.sqrt(max(1e-9,fftconvolve(x*x,np.ones(w)/w,"full").max())); add(fx,a,x/pk*np.clip(t/fi,0,1)*np.sin(np.pi/2*np.clip((D-t)/fo,0,1))**2,10**(db/20))
for i in A:
    if A[i] > 0 and i not in ("lunch","screen","wrong","chuckle","again","fired"): add(fx,A[i]-.2,whoosh(.55),.06)
def pop(a, m=84): add(fx,a,bell(m,.5),.07); add(fx,a,paper(.06),.12)
def pecks(i, f, db=-25, o=0., a=0., b=1.):                  # on the same frames as the drawn pecks (pk in scene.js)
    for k in range(int(A[i]*f)-1,int(Z[i]*f)+2):
        t = (k+.14-o)/f
        if at(i,a) <= t < at(i,b)-.03: play("peck",t-.01,.17,db+rng.uniform(-1.5,1),0,.001,.05)
def seeds(a, n, d, db=-31):                                # grain dropping into the dish
    for k in range(n): play("peck",a+d*k/n+rng.uniform(0,.02),.06,db+rng.uniform(-4,2),0,.001,.03)
    play("grain",a,.11,db-1)
def coo(a, d=1., db=-25, off=0.): play("coo",a,d,db,off,.05,.25)
def fall(a, d=.9, g=.035): t = T(d); add(fx,a,np.sin(2*np.pi*np.cumsum(1500-900*(t/d)**1.3)/SR)*np.hanning(len(t))**.5,g)
play("plane",0,2.2,-27,2,.05,.5); coo(1.15,.8,-27); pecks("lunch",2.4,-23); seeds(at("lunch",.3),5,.4)
play("plane",A["war"],2.6,-23,6,.2,.6); fall(A["war"]+.1); fall(A["war"]+.45,.8,.028); play("splash",at("war",.6),1.6,-22); play("splash",A["miss"]+.35,1.6,-18); play("splash",A["miss"]+1.05,1.2,-22)
pop(A["skinner"]+.9); coo(at("skinner",.72),.7,-28,1.5)
for i in range(7): add(fx,at("idea",.36)+i*.08,filt(paper(.06),900,"high"),.10)          # chalk crossing out the plan
play("wings",at("hire",.2),.9,-24,.2,.05,.3); pop(at("hire",.62),88)
pecks("train",2.2,-22); pecks("grain",2.4,-22,0,0,.45); seeds(at("grain",.45),16,.75,-28); pop(at("grain",.45),86)
for i in range(4): pecks("peck",2.7,-25-i*1.2,i*.05)
play("buckle",A["strap"]+.55,.4,-19); play("buckle",A["strap"]+1.15,.4,-22); play("wings",A["strap"]+.05,.6,-27,.3,.05,.2); coo(at("strap",.72),.65,-26,2.6)
for u in (.08,.35,.6): pop(at("plan",u),80+int(u*10)); 
play("peck",at("plan",.56),.17,-20); play("plane",A["steer"],1.4,-26,10,.1,.4); add(fx,A["steer"]+.2,whoosh(.9),.22)
pecks("wrong",2.4,-21,0,.45,1); add(fx,at("wrong",.5),bass(46,.3),.2); add(fx,at("wrong",.5)+.16,bass(40,.45),.24)
for i in range(3): pop(A["three"]+(.05,.32,.57)[i],82+i*3)
for i,u in enumerate((.16,.32,.46)): play("flip",at("vote",u)-.03,.24,-20); add(fx,at("vote",u),bell((86,79,86)[i],.5),.07)
for i in range(3): add(fx,at("vote",.63)+i*.07,bell((84,88,91)[i],.6),.06)
play("coins",at("cheque",.12),1.4,-25,0,.01,.4); play("stamp",at("cheque",.62),.38,-16); add(fx,at("cheque",.62),thud(.25),.45)
pecks("works",2.6,-23); play("wings",at("works",.5),.8,-27,.3,.05,.3); pecks("show",1.6,-24); pecks("hits",2.8,-20)
play("chuckle",at("hits",.8),2.2,-22,.6,.3,.7)
coo(at("never",.12),.8,-26,.2); pecks("general",1.8,-23); seeds(A["general"]+1.0,5,.5,-32); pop(at("general",.5),70)
add(fx,SL-.25,whoosh(.3),.22); play("stamp",SL,.38,-13); add(fx,SL,thud(.4),.85)
play("plane",A["nofly"],2.0,-25,12,.3,.6); coo(at("nofly",.6),.7,-28,2.6)
play("wings",A["home"]+.1,1.4,-24,.2,.05,.4); coo(at("home",.45),1.0,-25,0); pop(A["home"]+.8,88)
for n in range(1,7): play("flip",at("six",(n-.35)/9)-.03,.24,-18+(n == 6)*2)
pop(at("again",.25),86); pecks("right",2.7,-20); [pecks("right",2.7,-25,i*.04) for i in (1,2,3)]; add(fx,at("right",.75),bell(91,.7),.06)
coo(A["over"]+.2,.8,-26,2.6); pecks("told",2.6,-20,0,.55,1); play("wings",A["told"]+.15,.5,-27,.3,.05,.2)
def slam():                                                 # rubber and wood hitting the desk: a crack, a wooden knock, a deep boom, a little room
    d = 1.1; t = T(d); x = filt(noise(d),(1200,7500),"band")*np.exp(-t*70)*1.1+filt(noise(d),(180,900),"band")*np.exp(-t*26)*1.5
    x += np.sin(2*np.pi*(52*t+4.5*(1-np.exp(-t*34))))*np.exp(-t*7)*1.5+sum(np.sin(2*np.pi*f*t)*np.exp(-t*q)*g for f,q,g in [(236,34,.7),(411,42,.45),(655,55,.3)])
    r = filt(noise(d),(200,2500),"band")*np.exp(-t*9)*.10; r[:int(.03*SR)] = 0; return np.tanh((x+r)*1.1)
add(fx,FI-.28,whoosh(.32),.28); add(fx,FI,slam(),.9); play("stamp",FI,.38,-14); play("wings",FI+.08,.7,-22,.2,.02,.3)
play("wings",at("next",.3),.8,-24,.3,.05,.3); pop(A["next"]+1.2,88); coo(DUR-1.1,.9,-22,0)
v = np.zeros(N); x = np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",sys.argv[1],"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout,np.float32)[:N]; v[:len(x)] = x
env = np.clip(fftconvolve(np.abs(v),np.ones(SR//8)/(SR//8),"same")/.05,0,1)
bed = mus*(1-.5*env)*.31; mix = v+bed+fx*(1-.25*env)*.9
echo = np.zeros(N); d = int(.021*SR); echo[d:] = mus[:-d]; out = np.stack([mix+echo*.12,mix-echo*.12],1); f = np.ones(N); f[-SR//3:] = np.linspace(1,0,SR//3); out *= f[:,None]
tmp = sys.argv[2]+".pre.wav"; wavfile.write(tmp,SR,out.astype(np.float32))
subprocess.run(["ffmpeg","-v","error","-y","-i",tmp,"-af","loudnorm=I=-14:TP=-1.5:LRA=9","-ar","48000",sys.argv[2]],check=True); os.remove(tmp)
db = lambda x,m: round(float(20*np.log10(np.sqrt(np.mean(x[m]**2))+1e-9)),1); m = env > .6
print("voice",db(v,m),"music",db(bed,m),"effects",db(fx*.9,m),"| bed by shot:"," ".join(f"{k} {db(v[int(A[k]*SR):int(Z[k]*SR)],slice(None))}/{db((mix-v)[int(A[k]*SR):int(Z[k]*SR)],slice(None))}" for k in A))
