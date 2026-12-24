# The sound of the film: one song, cut on its bars, and effects placed on the picture. python sound.py <folder with snd/> <out.wav> <seconds>
import json, os, subprocess, sys, numpy as np
D, OUT, END = sys.argv[1], sys.argv[2], float(sys.argv[3]); SR = 48000; BT = 60/104; BAR = 4*BT
def rd(n):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{D}/snd/{n}.wav','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).copy()
N = int(END*SR); music = np.zeros((N,2)); fx = np.zeros((N,2)); song = rd('song'); OFF = .025
def put(buf, x, t, g=1.0):
    i = int(t*SR); x = x[max(0,-i):]; i = max(0,i); x = x[:max(0,N-i)]; buf[i:i+len(x)] += x*g
def part(a, b, film, fade=.012): # bars a..b of the song at a bar of the film
    s = song[int((a*BAR+OFF)*SR)-int(fade*SR):int((b*BAR+OFF)*SR)].copy(); k = int(fade*SR)
    s[:k] *= np.linspace(0,1,k)[:,None]; s[-k:] *= np.linspace(1,0,k)[:,None]; put(music, s, film*BAR-fade)
part(4, 56, 0); part(80, 84.9, 52)
music[:int(4*BAR*SR)] *= 1.5 # the quiet opening of the song is lifted a little
F = {n: rd(n) for n in 'hit whoosh swish meow kaching shutter riser bark pop roar stamp applause rip'.split()}
for n in F: F[n] /= abs(F[n]).max()
PEAK = {n: abs(F[n]).max(1).argmax()/SR for n in F}
def sfx(n, bar, g, beats=0, a=None, b=None):
    x = F[n]; p = PEAK[n]
    if a is not None:
        x = x[int(a*SR):int(b*SR)].copy(); k = int(.02*SR); x[-k:] *= np.linspace(1,0,k)[:,None]; p = abs(x).max(1).argmax()/SR
    put(fx, x, bar*BAR+beats*BT-p, g)
raw = sfx
def sfx(n, bar, *a): # the bars below are those of film.js; this is where arrange() puts them
    for lo, hi, to in ((0,10,0),(12,16,20),(16,18,24),(18,20,30),(20,24,32),(27.25,28,47.25),(28,32,48),(32,40,52)):
        if lo <= bar < hi: return raw(n, bar-lo+to, *a)
    if 11 < bar < 12: raw(n, 20, *a)
CAM = json.load(open(f'{D}/cam/cam.json'))
for c in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'cuts.json'),encoding='utf-8')):
    L = CAM[c['clip']]; T = [(0 if k[1]=='start' else L['marks'][k[1]])+(k[2] if len(k)>2 else 0) for k in c['keys']]; B = [k[0] for k in c['keys']]
    if c['bar'] != 17: raw('whoosh', c['bar'], .5)
    for t,_,_ in L['clicks']:
        if T[0] <= t < T[-1]: raw('pop', c['bar'], .55, float(np.interp(t, T, B)))
    for n,b,g in c['sound']: raw(n, c['bar'], g, b)
raw('riser', 24, .8, -.05); raw('hit', 24, .55)
for b in (36,38): # the two models
    raw('whoosh', b, .5); raw('pop', b, .5, .6); raw('pop', b, .5, 1.1); raw('stamp', b, .5, 4)
sfx('meow', 0, .55, .9, 1.7, 2.55)
sfx('stamp', 1, .7, 1.5)
for b in (2,10,13.98,16,18,22,25.25,26.25,27.25,29.25): sfx('whoosh', b, .5)
for i in range(6): sfx('pop', 2, .28, .4+i*.25)
sfx('swish', 3.25, .5, 1.75); sfx('riser', 4, .8, -.05); sfx('riser', 24, .8, -.05)
for b,g in ((4,.8),(6,.8),(24,.55),(28,.6),(32,.7)): sfx('hit', b, g)
sfx('roar', 4, .75, .7); sfx('bark', 5.5, .6, .4); sfx('shutter', 8, .7, .05)
for i in range(4): sfx('pop', 10, .6, i*1.5)
sfx('applause', 15, .4, 1.2); sfx('rip', 16, .75, 3.1); sfx('stamp', 18, .7, 1.1)
for i in range(8): sfx('pop', 18, .55, 3+i*.5)
sfx('stamp', 18, .9, 7); sfx('kaching', 18, .8, 7.1)
for i in range(3): sfx('pop', 22, .5, .55+i)
sfx('swish', 20, .3, 4.1); sfx('pop', 24, .6, 2.1); sfx('stamp', 25.25, .6, 1.8); sfx('pop', 26.25, .6, 2); sfx('stamp', 26.25, .9, 2.5)
sfx('pop', 27.25, .6, 1.5); sfx('stamp', 29.25, .5, 1.1)
sfx('meow', 31, .55, .35, 1.7, 2.55); sfx('bark', 31.25, .7, .3); sfx('swish', 31.75, .4, 0); sfx('stamp', 31.75, .7, .5); sfx('applause', 32, .6, 1.4); sfx('meow', 35, .5, 3.2, 1.7, 2.55)
# the song steps back for the big hits
duck = np.ones(N)
for b in (4,6,24,48,52):
    i = int(b*BAR*SR); n = int(.45*SR); duck[i:i+n] = np.minimum(duck[i:i+n], np.linspace(.62,1,n))
# the narrator: warm, even in level, and the music makes room while it speaks
voice = np.zeros(N); talk = np.zeros(N)
if os.path.exists(f'{D}/voice/voice.json'):
    for bar, f in json.load(open(f'{D}/voice/voice.json')):
        v = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{D}/voice/{f}','-af','highpass=f=70,bass=g=4:f=140,treble=g=2:f=5000,acompressor=threshold=-22dB:ratio=3.5:attack=4:release=90:makeup=4','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
        loud = np.sqrt(np.mean(v[abs(v) > .02]**2)); v = v*(.2/loud); i = int(bar*BAR*SR); n = min(len(v), N-i)
        voice[i:i+n] += v[:n]; talk[max(0,i-int(.06*SR)):i+n] = 1
    k = int(.16*SR); talk = np.convolve(talk, np.ones(k)/k, 'same')
music *= (1-.72*talk)[:,None]; fx *= (1-.55*talk)[:,None]
print(f'voice against the rest while it speaks: {20*np.log10(np.sqrt(np.mean(voice[talk>.9]**2))/np.sqrt(np.mean((music*duck[:,None]*.8+fx*.75)[talk>.9]**2))):.1f} dB')
x = music*duck[:,None]*.8 + fx*.75 + voice[:,None]
k = int(1.1*SR); x[-k:] *= np.linspace(1,0,k)[:,None]**1.5
x = np.tanh(x*.7)
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','loudnorm=I=-14:TP=-1.2:LRA=11','-ar',str(SR),'-c:a','pcm_s16le',OUT],input=x.astype(np.float32).tobytes(),check=True)
