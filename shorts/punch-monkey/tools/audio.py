"""Original music and effects made from scratch, mixed under the narration. Usage: audio.py public/voice.wav public/mix.wav"""
import os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR, DUR = 48000, 69.4
N = int(SR*DUR); rng = np.random.default_rng(7)
mus, fx = np.zeros(N), np.zeros(N)
T = lambda d: np.arange(int(d*SR))/SR
def filt(x, f, kind): return sosfilt(butter(2, f, kind, fs=SR, output="sos"), x)
def add(b, t, x, g=1.0):
    i = int(t*SR); x = x[:max(0, N-i)]; b[i:i+len(x)] += x*g
hz = lambda m: 440*2**((m-69)/12)
def pluck(m, d=.35, br=6):
    t = T(d); return sum(np.sin(2*np.pi*hz(m)*k*t)*np.exp(-t*br*k**.7)/k**1.3 for k in range(1,7))*np.minimum(1,t*300)
def brass(m, d):
    t = T(d); f = hz(m)*(1+.005*np.sin(2*np.pi*5.5*t)*np.minimum(1,t*3)); p = 2*np.pi*np.cumsum(f)/SR
    x = sum(np.sin(p*k)/k**1.1 for k in range(1,9)); return filt(x,1500,"low")*np.minimum(1,t*25)*np.minimum(1,(d-t)*14)*.5
def bell(m, d=1.2):
    t = T(d); return sum(np.sin(2*np.pi*hz(m)*r*t)*np.exp(-t*q)*a for r,q,a in [(1,3,1),(2.76,5,.5),(5.4,8,.25)])
def noise(d): return rng.normal(size=int(d*SR))
def snare(d=.12): t=T(d); return filt(noise(d),1200,"high")*np.exp(-t*34)*.5+np.sin(2*np.pi*190*t)*np.exp(-t*40)*.5
def kick(d=.25): t=T(d); return np.sin(2*np.pi*(48*t+3.2*(1-np.exp(-t*30))))*np.exp(-t*13)
def whoosh(d=.75):
    t=T(d); n=noise(d); e=np.sin(np.pi*t/d)**2; lo=filt(n,(300,1200),"band"); hi=filt(n,(1200,5000),"band"); return (lo*(1-t/d)+hi*(t/d)*.7)*e
def thud(d=.35): t=T(d); return kick(d)+filt(noise(d),400,"low")*np.exp(-t*25)
def boing(d=.5): t=T(d); return np.sin(2*np.pi*np.cumsum(300+260*np.exp(-t*5)*np.sin(2*np.pi*9*t)+180*t)/SR)*np.exp(-t*6)
def piano(m, d=.5, v=1.):                       # soft upright
    t = T(d); x = 0
    for det in (.9994, 1.0008): x = x+sum(np.sin(2*np.pi*hz(m)*det*k*(1+.0004*k*k)*t+k)*np.exp(-t*(3.2+k*1.5))/k**1.15 for k in range(1,9))
    return (x*.5+filt(noise(d),(900,3500),"band")*np.exp(-t*90)*.12)*np.minimum(1,t*500)*np.minimum(1,(d-t)*30)*v
# own tune: a small lullaby in F, three notes to a bar; the same melody is playful at first and tender at the end
CH = {"F":(41,[57,60,65]),"Bb":(46,[58,62,65]),"C7":(48,[58,60,64]),"Dm":(38,[57,62,65]),"Gm":(43,[58,62,67]),"Am":(45,[57,60,64]),"Bbm":(46,[58,61,65])}
TUNE = [("F",[72,None,69]),("Dm",[74,72,None]),("Bb",[70,None,74]),("C7",[72,None,None]),("F",[72,77,76]),("Dm",[74,None,69]),("Gm",[70,69,67]),("C7",[67,None,64]),
        ("Am",[72,None,76]),("Dm",[77,None,74]),("Bb",[74,77,79]),("F",[77,None,72]),("Bb",[74,None,70]),("Bbm",[73,70,None]),("C7",[72,74,76]),("F",[77,None,None])]
def pad(ms, a, d, g=.05):                       # soft strings
    t = T(d); e = np.clip(t/.5,0,1)*np.clip((d-t)/.6,0,1)
    for m in ms:
        p = 2*np.pi*np.cumsum(hz(m)*(1+.003*np.sin(2*np.pi*5*t+m)))/SR; add(mus,a,filt(sum(np.sin(p*k*(1+dt))/k**1.4 for k in range(1,6) for dt in (-.0015,.0015)),1600,"low")*e,g*.5)
def play_(a, b, k=0, g=1., bt=.29, tr=0):       # playful: plucked bass and chords, piano melody, light shaker
    n = 0; t = a
    while t < b-.05:
        c, m = TUNE[(k+n//3)%16]; r, ch = CH[c]; j = n%3
        if j == 0: add(mus,t,pluck(r+12+tr,.5,5),.36*g); add(mus,t,kick(.2),.07*g)
        else:
            for x in ch: add(mus,t,pluck(x+tr,.3,8),.10*g)
        add(mus,t+bt/2,filt(noise(.04),5000,"high")*np.exp(-T(.04)*90),.05*g)
        if m[j]: add(mus,t,piano(m[j]+tr,.6),.20*g); add(mus,t,pluck(m[j]+12+tr,.4,7),.07*g)
        n += 1; t = a+n*bt
def tender(a, b, k=0, g=1., bt=.44, tr=0, strings=True, mel=True):
    n = 0; t = a
    while t < b-.05:
        c, m = TUNE[(k+n//3)%16]; r, ch = CH[c]; j = n%3
        if j == 0:
            add(mus,t,piano(r+12+tr,1.5),.13*g)
            if strings: pad([x+tr for x in ch],t,min(bt*3+.5,b-t+.5),.05*g)
        add(mus,t+bt/2,piano(ch[j]+tr,1.0),.07*g)
        if mel and m[j]: add(mus,t,piano(m[j]+tr,1.6),.22*g); add(mus,t,bell(m[j]+12+tr,1.4),.035*g)
        n += 1; t = a+n*bt
def tiptoe(a, b, k=0, g=1.):
    n = 0; t = a
    while t < b-.05: add(mus,t,pluck([38,45,50,49,38,46,53,52][n%8]+k,.4,6),.34*g); n += 1; t = a+n*.27
def hit(t, ms, g=.16):
    for m in ms: add(mus,t,piano(m,1.4),g)
tender(0,3.2,0,1.,.36); play_(3.32,5.9,0); tender(5.98,8.2,5,.8,.37); play_(8.3,9.7,4); tiptoe(9.8,11.05); tender(11.15,14.9,8,.9,.42); tiptoe(15.0,16.5,-2); hit(16.65,(38,45,49,53)); play_(17.0,18.1,0,.9,.25)
tender(18.2,22.4,8,1.,.38); play_(22.5,25.95,0); tiptoe(26.1,28.5,0,1.1); hit(28.66,(38,45,50,53)); tiptoe(29.0,30.3,-2); play_(30.45,31.4,4,1.,.24); hit(31.46,(37,44,49,56),.2); play_(32.65,33.55,6,.9,.19); tender(33.65,34.2,0,.9,.4,0,False)
play_(34.3,38.2,0,1.1,.27); tiptoe(38.35,40.4); play_(40.45,42.65,8,1.,.27); hit(42.76,(38,44,50),.18); play_(43.6,44.5,2,1.05,.25); tender(44.6,47.1,8,1.05,.4); play_(47.25,51.0,0,1.05,.28); tender(51.05,53.2,8,1.15,.4)
tender(53.5,57.2,5,.62,.62,0,True); tender(57.45,59.4,0,.7,.6,0,False); tender(59.55,62.0,8,.7,.58)
for i,(m,c) in enumerate(((72,57),(69,53),(74,50))): add(mus,62.25+i*.85,piano(m,2.2),.17); add(mus,62.25+i*.85,piano(c,2.),.06)
tender(64.9,68.2,8,1.25,.42)
for i,m in enumerate((41,53,57,60,65,69,72,77)): add(mus,68.15+i*.06,piano(m,1.25),.14)
pad((53,60,65,69),67.9,1.5,.07)
for s,g in [(1.6,.06),(3.35,.10),(4.3,.07),(6.0,.08),(8.28,.09),(10.1,.07),(11.15,.08),(13.4,.06),(15.0,.08),(17.0,.08),(18.15,.08),(20.6,.07),(22.5,.09),(23.6,.08),(26.05,.09),(27.3,.09),(28.66,.09),(30.45,.08),(32.0,.10),(33.1,.09),(34.6,.11),(36.08,.10),(38.28,.08),(40.8,.07),(41.88,.07),(43.8,.08),(44.58,.07),(47.26,.08),(51.06,.06),(57.2,.04),(65.4,.07)]: add(fx,s-.2,whoosh(.62),g*.75)
def paper(d=.14): t=T(d); return filt(noise(d),(1800,7000),"band")*np.sin(np.pi*t/d)**.6
def clip(n):                                    # natural recordings-style clips made with ElevenLabs sound effects
    r = subprocess.run(["ffmpeg","-v","error","-i",os.path.join(os.path.dirname(os.path.abspath(__file__)),"sfx",n+".mp3"),"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout
    return np.frombuffer(r,np.float32).astype(float)
CL = {n:clip(n) for n in ('small', 'crowd1', 'coo', 'troop')}
def play(n, a, d, db, off=0., fi=.12, fo=.5):   # db = loudness of the loudest half second
    x = CL[n][int(off*SR):int((off+d)*SR)].copy(); t = np.arange(len(x))/SR; D = len(x)/SR
    pk = np.sqrt(fftconvolve(x*x,np.ones(SR//2)/(SR//2),"full").max()); add(fx,a,x/pk*np.clip(t/fi,0,1)*np.sin(np.pi/2*np.clip((D-t)/fo,0,1))**2,10**(db/20))
def steps(a, b, f, g=.13):
    t=a
    while t<b: add(fx,t,filt(thud(.09),700,"low"),g); add(fx,t,paper(.05),g*.25); t+=np.pi/f
def slide(a, d, f0, f1, g=.07): t=T(d); add(fx,a,np.sin(2*np.pi*np.cumsum(f0+(f1-f0)*t/d+14*np.sin(2*np.pi*6*t))/SR)*np.hanning(len(t))**.4,g)
def crash(a, g=.4): add(fx,a,thud(.5),g*1.3); add(fx,a,filt(noise(.35),(300,2600),"band")*np.exp(-T(.35)*12),g)
def pop(a, m=84): add(fx,a,bell(m,.5),.09); add(fx,a,paper(.06),.15)
steps(7.2,8.2,9,.08); play("coo",7.3,1.2,-29,0,.2,.6)
pop(9.2,84); add(fx,9.24,thud(.2),.3); add(fx,9.85,boing(.3),.05)
play("troop",11.2,2.2,-35,2.,.5,1.2)
add(fx,15.1,paper(.2),.12); add(fx,16.88,thud(.2),.3)
for i in range(3): add(fx,17.37+i*.14,thud(.18),.32); add(fx,17.39+i*.14,boing(.2),.03)
add(fx,18.2,bell(89,1.2),.07); steps(18.9,20.2,16,.07); add(fx,20.26,filt(thud(.3),500,"low"),.35); play("coo",20.5,1.6,-27,2.,.2,.7)
add(fx,22.6,boing(.3),.06); add(fx,23.1,boing(.3),.05)
for i in range(6): add(fx,23.7+i*.33,filt(noise(.24),(300,1600),"band")*np.hanning(int(.24*SR)),.16)
play("troop",26.9,2.0,-27,0,.3,.9); add(fx,29.0,thud(.2),.2)
steps(30.45,31.1,12,.08); add(fx,31.45,thud(.35),.45); add(fx,31.5,filt(noise(.95),(250,1400),"band")*np.hanning(int(.95*SR))**.5,.2); play("troop",31.35,1.3,-24,6.,.05,.6); steps(32.65,33.6,22,.12); add(fx,33.63,filt(thud(.3),500,"low"),.4)
for i in range(7): pop(34.42+i*.11,[77,81,84,86,89,93,96][i])
play("small",37.25,1.3,-24,.4,.15,.6)
play("troop",38.4,1.2,-34,3.,.3,.6); pop(40.5,81)
steps(42.0,42.7,12,.08); add(fx,42.74,thud(.3),.45); add(fx,42.98,thud(.2),.25); add(fx,43.58,boing(.35),.07); add(fx,44.08,thud(.2),.3)
play("coo",46.1,1.5,-27,5.,.3,.8); play("troop",47.4,2.0,-30,9.,.3,1.)
wind = filt(noise(9.),(180,520),"band")*np.hanning(int(9.*SR)); add(fx,52.9,wind,.05)
play("crowd1",65.3,3.4,-31,.3,.9,1.8)
raw = subprocess.run(["ffmpeg","-v","error","-i",sys.argv[1],"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout
v = np.zeros(N); x = np.frombuffer(raw,np.float32)[:N]; v[:len(x)] = x
env = fftconvolve(np.abs(v),np.ones(SR//8)/(SR//8),"same"); duck = 1-.5*np.clip(env/.05,0,1)
mix = v + mus*duck*.62 + fx*(1-.25*np.clip(env/.05,0,1))*.9
echo = np.zeros_like(mus); d=int(.021*SR); echo[d:] = mus[:-d]
L, Rr = mix+echo*.12, mix-echo*.12
out = np.stack([L,Rr],1); f = np.ones(N); f[-SR//2:] = np.linspace(1,0,SR//2); out *= f[:,None]
wavfile.write("/tmp/pre.wav" if len(sys.argv)<4 else sys.argv[3],SR,out.astype(np.float32))
subprocess.run(["ffmpeg","-v","error","-y","-i","/tmp/pre.wav" if len(sys.argv)<4 else sys.argv[3],"-af","loudnorm=I=-14:TP=-1.5:LRA=9","-ar","48000",sys.argv[2]],check=True)
rms=lambda a,m:20*np.log10(np.sqrt(np.mean(a[m]**2))+1e-9); m=env>.03
print("voice dB",rms(v,m).round(1),"bed dB",rms(mix-v,m).round(1))
