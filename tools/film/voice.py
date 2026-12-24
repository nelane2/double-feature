# The narrator of the film: Kokoro, an open text-to-speech model that runs on this computer.
# python voice.py <folder with kokoro-v1.0.onnx and voices-v1.0.bin> <out folder> [voice]
import json, re, sys, wave, numpy as np
from kokoro_onnx import Kokoro
SRC, OUT, VOICE = sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'am_michael'
BAR = 240/104
# bar of the film, last bar it may reach, words
LINES = [
 (.42, 1.0, 'This is Arang.'),
 (1.06, 2.0, 'One plain photo. One vet bill.'),
 (2.1, 3.25, 'With a plain photo, the wait is often longer.'),
 (3.3, 4.0, 'So we got Arang a movie deal.'),
 (6.12, 6.85, 'Double Feature.'),
 (6.9, 8.0, "Your pet's trailer pays a rescue's vet bill."),
 (8.2, 9.95, 'Give it one photo of your pet. The photo never leaves your phone.'),
 (10.15, 11.2, 'This is the real site, running live.'),
 (11.3, 12.4, 'It finds the cat, and cuts it out.'),
 (12.55, 13.1, 'Type a name.'),
 (13.25, 14.2, 'Pick a movie.'),
 (15.7, 16.95, 'Every choice redraws the trailer.'),
 (17.3, 19.0, 'Your own browser films it, in twenty-one seconds.'),
 (20.1, 21.0, 'Your pet is the star.'),
 (22.15, 23.2, 'And introducing... Arang.'),
 (24.1, 25.95, 'A ticket costs nine ringgit ninety. Most of it goes to vet bills.'),
 (26.15, 27.4, 'Paying is only simulated here.'),
 (27.7, 28.5, 'The receipt shows the split.'),
 (28.6, 29.9, 'And the vet bill moves at once.'),
 (30.2, 31.7, 'One shop opens the bill. Eight tickets close it.'),
 (32.1, 32.9, 'Who gets the part?'),
 (33.0, 34.0, 'Not the cutest. The one who may wait longest.'),
 (34.1, 36.0, 'In our simulation, that beats letting visitors choose, four to one.'),
 (36.12, 37.98, "It learned from fifteen thousand listings. Guessing gets fifty. It gets seventy-one."),
 (38.12, 39.98, 'A second model learned which photos get looks. It gets sixty-nine.'),
 (40.15, 41.10, 'A rescuer adds photos.'),
 (41.20, 42.50, 'A model hints which one may get the most looks.'),
 (42.75, 43.70, 'Copied photos get flagged.'),
 (43.90, 45.10, 'A few facts, and one vet bill.'),
 (45.40, 47.10, 'A person calls the clinic, and only then it opens.'),
 (47.35, 48.00, 'It speaks Malay, too.'),
 (48.10, 49.25, 'Filming costs nothing. Your own phone does the work.'),
 (49.35, 51.00, "Will people pay? We don't know yet. A trial will tell."),
 (51.00, 51.27, 'Your cat.'), (51.25, 51.52, 'Your dog.'), (51.50, 51.78, 'Their movie.'),
 (51.80, 52.45, 'One vet bill less.'),
 (53.10, 54.20, 'Put your pet in a movie.'),
]
k = Kokoro(SRC + '/kokoro-v1.0.onnx', SRC + '/voices-v1.0.bin')
lang = 'en-gb' if VOICE[0] == 'b' else 'en-us'
out = []
ONLY = float(sys.argv[4]) if len(sys.argv) > 4 else None # the start bar of one line, to record just that one again
for i, (a, b, text) in enumerate(LINES):
    if ONLY is not None and a != ONLY: out.append([a, f'v{i:02d}.wav']); continue
    ph = k.tokenizer.phonemize(text, lang)
    ph = ph.replace('ɹˈɪŋdʒɪt', 'ɹˈɪŋɡɪt')
    if 'Arang' in text: # a Malay name: ah-RAHNG
        ph = 'ɑːɹˈɑːŋ'.join(k.tokenizer.phonemize(t.strip(' .'), lang) + (' ' if j == 0 else '') if t.strip(' .') else '' for j, t in enumerate(text.split('Arang'))) + '.'
        ph = re.sub(r'ŋ(?=[^ .])', 'ŋ ', ph)
    room = (b - a) * BAR
    speed = 1.0
    for _ in range(4):
        x, sr = k.create(ph, voice=VOICE, speed=speed, lang=lang, is_phonemes=True)
        on = np.where(abs(x) > .01)[0]
        x = x[max(0, on[0] - 240):on[-1] + 1200]
        d = len(x) / sr
        if d <= room or speed >= 1.35: break
        speed = min(1.35, speed * d / room * 1.03)
    w = wave.open(f'{OUT}/v{i:02d}.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes((np.clip(x / abs(x).max() * .9, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
    out.append([a, f'v{i:02d}.wav'])
    print(f'{a:6.2f} {d:4.1f}/{room:4.1f}s speed {speed:.2f}', '' if d <= room else 'LONG', text, ph)
json.dump(out, open(f'{OUT}/voice.json', 'w'))
