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
def accordion(m, d):
    t = T(d); x = 0
    for det in (.9965, 1.0035): p = 2*np.pi*hz(m)*det*t; x = x+sum(np.sin(p*k)/k**(1 if k%2 else 1.5) for k in range(1,8))
    return filt(x,2600,"low")*np.minimum(1,t*30)*np.minimum(1,(d-t)*18)*(1+.12*np.sin(2*np.pi*6*t))*.3
B = 60/176
CH = {"m":(0,3,7),"M":(0,4,7),"7":(0,4,10)}
def waltz(a, b, prog, mel=None, g=1.):          # oom-pah-pah
    n = 0; t = a
    while t < b-.05:
        r,q = prog[(n//3)%len(prog)]; bt = n%3
        if bt == 0: add(mus,t,pluck(r-12,.5,4),.42*g); add(mus,t,kick(),.16*g)
        else:
            for c in CH[q]: add(mus,t,pluck(r+12+c,.18,14),.085*g)
            add(mus,t,snare(.05),.05*g)
        if mel is not None:
            m = mel[n%len(mel)]
            if m: add(mus,t,accordion(m,B*(1.9 if mel[(n+1)%len(mel)] is None else .92)),.12*g)
        n += 1; t = a+n*B
def sneak(a, b, k=0, g=1.):                    # tiptoe pizzicato
    n = 0; t = a
    while t < b-.05:
        add(mus,t,pluck([45,52,51,52,45,53,52,48][n%8]+k,.4,6),.30*g)
        if n%4 == 2: add(mus,t,bell([76,75,72,71][n//4%4]+k,1.1),.04*g)
        if n%2: add(mus,t,snare(.04),.05*g)
        n += 1; t = a+n*.27
P = [(50,"m"),(50,"m"),(57,"7"),(57,"7"),(57,"7"),(57,"7"),(50,"m"),(50,"m")]
M = [69,74,77, 76,None,74, 73,76,79, 77,None,76, 73,None,69, 70,69,67, 69,None,65, 62,None,None]
waltz(0,7.6,P,M); sneak(7.65,9.15); waltz(9.2,13.6,P,M,.9); sneak(13.75,15.0,0,.7)
waltz(15.05,19.9,P,None,1.1); sneak(20.0,24.4); sneak(24.5,28.1,2); waltz(28.2,33.6,P,M,1.05)
waltz(33.7,36.3,[(53,"M"),(48,"7")],None,.7); sneak(38.65,41.1,-2,.9); waltz(41.2,45.4,P,M,1.05); sneak(47.0,50.4,-5,.8)
for m in (50,57,62,65): add(mus,46.25,brass(m,.8),.10)
for i,m in enumerate([62,66,69,74,78]): add(mus,52.72+i*.07,accordion(m,1.2-i*.07),.10); add(mus,52.72+i*.07,bell(m+12,1.1),.06)
for s in [1.55,3.55,5.3,6.5,7.65,9.2,11.15,13.75,15.05,17.05,18.35,20.0,22.55,24.5,26.0,28.2,30.8,33.7,37.0,38.65,41.15,43.2,45.5,47.1,48.25,52.4]: add(fx,s-.35,whoosh(.6),.085)
def paper(d=.14): t=T(d); return filt(noise(d),(1800,7000),"band")*np.sin(np.pi*t/d)**.6
def clank(m=70): t=T(.3); return sum(np.sin(2*np.pi*hz(m)*r*t)*np.exp(-t*q) for r,q in [(1,14),(2.31,18),(3.87,25)])*.5
add(fx,.62,thud(),.4); add(fx,.62,clank(64),.12); add(fx,1.6,bell(93,.6),.07); 
for i in range(3): add(fx,2.7+i*.9,clank(84),.08)
for i in range(7): add(fx,3.6+i*.09,filt(noise(.06),(500,2500),"band")*np.hanning(int(.06*SR)),.16)
add(fx,5.75,clank(76),.28); add(fx,6.45,clank(62),.10); add(fx,6.6,boing(),.09)
for i in range(9): add(fx,6.65+i*.08,paper(.07),.09)
for i in range(7): add(fx,7.7+i*.21,thud(.14),.17); add(fx,7.78+i*.21,paper(.1),.10)
for i in range(7): add(fx,9.25+i*.27,filt(thud(.1),500,"low"),.15)
add(fx,10.9,bell(88,.8),.12)
for i in range(6): add(fx,11.2+i*.14,filt(thud(.12),350,"low"),.14)
add(fx,15.07,boing(.45),.12); add(fx,15.8,thud(.2),.3); add(fx,15.8,clank(72),.10)
for i in range(6): add(fx,17.25+i*.15,paper(.1),.09)
t=T(1.4); add(fx,18.5,np.sin(2*np.pi*620*t)*(np.sin(2*np.pi*9*t)>.3)*np.exp(-t*1.2),.02)
add(fx,21.95,boing(),.12); add(fx,23.75,bell(100,.5),.09)
for s in (24.6,24.8,24.95,25.1,26.1,26.25,26.45,26.65,27.72,27.87): add(fx,s,filt(noise(.09),(2500,6000),"band")*np.hanning(int(.09*SR)),.16)
add(fx,27.9,bell(90,.7),.10); add(fx,28.9,bell(86,.5),.08)
for i in range(4): add(fx,29.8+i*.1,paper(.1),.12)
add(fx,30.3,bell(98,.5),.12); add(fx,30.42,bell(103,.6),.12)
t=T(1.1); add(fx,31.4,sum(np.sin(2*np.pi*f*t) for f in (622,740,932))*np.minimum(1,t*20)*np.minimum(1,(1.1-t)*5)*.3+filt(noise(1.1),3000,"high")*.05,.12)
add(fx,31.75,thud(),.35); x=32.0; g=.34
while x < 33.6: add(fx,x,filt(noise(.16),(300,2200),"band")*np.exp(-T(.16)*18),.20); x+=g; g=max(.14,g*.86)
add(fx,34.35,paper(.25),.14); add(fx,36.45,boing(.35),.06)
for i in range(5): add(fx,36.97+i*.2,paper(.13),.17); add(fx,37.0+i*.2,thud(.12),.14)
add(fx,38.15,filt(noise(.5),(400,900),"band")*np.hanning(int(.5*SR)),.05)
for i in range(3): add(fx,39.3+i*.13,filt(thud(.09),700,"low"),.35)
t=T(.35); add(fx,39.8,np.sin(2*np.pi*np.cumsum(420+280*t/.35+30*np.sin(2*np.pi*31*t))/SR)*np.hanning(len(t)),.07)
add(fx,39.95,boing(.4),.09)
for i in range(10): add(fx,40.38+i*.07,filt(thud(.09),420,"low"),.22*(1-i/12))
add(fx,42.15,bell(91,.9),.15); add(fx,44.45,thud(),.4); add(fx,44.45,clank(66),.10); add(fx,44.6,boing(.35),.08)
add(fx,45.55,thud(.2),.3); add(fx,46.2,clank(80),.2)
for i in range(6): add(fx,45.85+i*.09,filt(thud(.09),420,"low"),.2)
add(fx,47.12,clank(50),.4); add(fx,47.12,thud(),.5)
for i in range(13): add(fx,50.95+i*.09,filt(noise(.07),(2200,6500),"band")*np.hanning(int(.07*SR)),.15)
add(fx,52.85,thud(),.35); add(fx,52.85,bell(98,.9),.08)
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
