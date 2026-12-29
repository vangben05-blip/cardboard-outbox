"""Original music and effects made from scratch, mixed under the narration. Usage: audio.py public/voice.wav public/mix.wav"""
import subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
SR, DUR = 48000, 54.0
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
B = 60/124
def march(a, b, tonic, g=1, light=False):
    prog = [0,0,5,7]; n = 0; t = a
    while t < b-.05:
        r = tonic+prog[(n//4)%4]; beat = n%4
        add(mus,t,pluck(r-12 if beat%2==0 else r-5,.4,5),.34*g)
        for h in ([.5] if light else [.5,.75] if beat==3 else [.5]): add(mus,t+h*B,pluck(r+[12,15,19,15][beat],.22,11),.17*g)
        if not light:
            add(mus,t,kick(),.34*g if beat%2==0 else 0); add(mus,t+(0 if beat%2 else .75*B),snare(),.15*g)
        n += 1; t = a+n*B
march(0,14.7,50); march(14.8,25.0,52)
mel=[62,65,69,65,67,64,60,None]
for r,(a,k) in enumerate([(3.8,0),(3.8+8*B,0),(9.9,0)]):
    for i,m in enumerate(mel):
        if m: add(mus,a+i*B,brass(m+k,B*.8),.11)
for i in range(26):                                             # night: sparse and sneaky
    t=25.15+i*B
    if t<37.3: add(mus,t,pluck([50,57,53,57,49,56,53,56][i%8],.5,5),.26); 
    if t<37 and i%4==2: add(mus,t,bell([74,77,73,76][i//4%4],1.4),.05)
t=T(12.4); cr=np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*23*t)>0)*(np.sin(2*np.pi*.9*t)>.2); add(fx,25,filt(cr,3000,"high"),.012)
march(37.6,40.0,53,.9,True)
for i,m in enumerate([50,57,62,65,69]): add(mus,40.75,brass(m,1.5),.10)
march(42.4,47.0,50,.75,True)
for i,m in enumerate([65,64,63,62]): add(mus,42.6+i*.36,brass(m-12,.34 if i<3 else .8),.16)
for m in (50,57,62,66): add(mus,47.95,brass(m,1.9),.10)
march(49.9,51.7,50,.6,True)
for i,m in enumerate([62,66,69,74]): add(mus,51.95+i*.09,brass(m,1.6-i*.09),.12); add(mus,51.95+i*.09,bell(m+12,1.6),.07)
for s in [3.72,8.45,9.85,13.7,14.75,16.9,21.85,25.1,30.0,34.65,37.45,40.1,42.35,44.3,45.7,47.0]: add(fx,s-.4,whoosh(),.13)
add(fx,.33,thud(),.25); add(fx,1.95,boing(),.12); add(fx,2.25,bell(81),.12); add(fx,2.55,bell(86),.10)
for i in range(26): add(fx,3.7+i*.185,filt(thud(.12),260,"low"),.17)
for s in (10.73,10.95,11.03): add(fx,s,thud(),.45)
for i in range(11): add(fx,15.25+i*.095,(filt(noise(.09),(500,4000),"band")*np.exp(-T(.09)*45)+kick(.09)),.15)
for i in range(14): add(fx,15.95+i*.07,filt(thud(.1),300,"low"),.16*(1-i/16))
add(fx,20.75,snare(.05),.5); add(fx,20.86,snare(.04),.35); add(fx,20.9,boing(.4),.08)
t=T(3.5); eng=np.sign(np.sin(2*np.pi*(27+2*np.sin(2*np.pi*1.3*t))*t))*(.7+.3*np.sin(2*np.pi*13*t)); add(fx,21.6,filt(eng,240,"low")*np.minimum(1,np.minimum(t*3,(3.5-t)*3)),.09)
for i in range(34): add(fx,21.8+i*.095,filt(thud(.1),320,"low"),.09)
add(fx,35.6,bell(83,.5),.12); add(fx,35.6,brass(71,.35),.14)
for i in range(18): add(fx,36.1+i*.07,filt(thud(.1),300,"low"),.18*(1-i/22))
add(fx,40.75,boing(),.13); add(fx,40.75,thud(),.4)
t=T(2); add(fx,42.4,filt(np.sign(np.sin(2*np.pi*22*t)),200,"low")*np.minimum(1,(2-t)*1.5),.06)
for s in (44.75,45.05,45.4): add(fx,s,bell(98,.35),.05)
add(fx,47.9,thud(),.5); add(fx,47.92,boing(),.09); add(fx,52.0,bell(93,.8),.09)
raw = subprocess.run(["ffmpeg","-v","error","-i",sys.argv[1],"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout
v = np.zeros(N); x = np.frombuffer(raw,np.float32)[:N]; v[:len(x)] = x
env = np.convolve(np.abs(v),np.ones(SR//8)/(SR//8),"same"); duck = 1-.5*np.clip(env/.05,0,1)
mix = v + mus*duck*.62 + fx*(1-.25*np.clip(env/.05,0,1))*.9
echo = np.zeros_like(mus); d=int(.021*SR); echo[d:] = mus[:-d]
L, Rr = mix+echo*.12, mix-echo*.12
out = np.stack([L,Rr],1); f = np.ones(N); f[-SR//2:] = np.linspace(1,0,SR//2); out *= f[:,None]
wavfile.write("/tmp/pre.wav" if len(sys.argv)<4 else sys.argv[3],SR,out.astype(np.float32))
subprocess.run(["ffmpeg","-v","error","-y","-i","/tmp/pre.wav" if len(sys.argv)<4 else sys.argv[3],"-af","loudnorm=I=-14:TP=-1.5:LRA=9","-ar","48000",sys.argv[2]],check=True)
rms=lambda a,m:20*np.log10(np.sqrt(np.mean(a[m]**2))+1e-9); m=env>.03
print("voice dB",rms(v,m).round(1),"bed dB",rms(mix-v,m).round(1))
