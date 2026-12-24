// Soundtracks are synthesised on the device: nothing to license, nothing to download.
const hz = n => 440 * 2 ** ((n - 69) / 12);
export function score(ctx, out, tr, from = 0) {
  const t0 = ctx.currentTime + 0.06 - from,
    bus = ctx.createGain(),
    comp = ctx.createDynamicsCompressor(),
    made = [];
  bus.gain.value = 0.8;
  bus.connect(comp);
  comp.connect(out);
  const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
    d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const at = T => t0 + T,
    ok = T => T >= from - 0.01;
  const env = (T, a, dur, v) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at(T));
    g.gain.linearRampToValueAtTime(v, at(T) + a);
    g.gain.exponentialRampToValueAtTime(0.0001, at(T) + dur);
    return g;
  };
  const osc = (T, f, dur, v, type = 'sine', { a = 0.01, to, cut, det = 0, q = 1 } = {}) => {
    if (!ok(T)) return;
    const o = ctx.createOscillator(),
      g = env(T, a, dur, v);
    o.type = type;
    o.detune.value = det;
    o.frequency.setValueAtTime(f, at(T));
    if (to) o.frequency.exponentialRampToValueAtTime(to, at(T) + dur * 0.7);
    let n = o;
    if (cut) {
      const l = ctx.createBiquadFilter();
      l.type = 'lowpass';
      l.frequency.setValueAtTime(cut, at(T));
      l.Q.value = q;
      o.connect(l);
      n = l;
    }
    n.connect(g);
    g.connect(bus);
    o.start(at(T));
    o.stop(at(T) + dur + 0.05);
    made.push(o);
  };
  const hiss = (T, dur, v, f, type = 'bandpass', { a = 0.005, to, q = 1 } = {}) => {
    if (!ok(T)) return;
    const s = ctx.createBufferSource(),
      b = ctx.createBiquadFilter(),
      g = env(T, a, dur, v);
    s.buffer = nb;
    s.loop = true;
    b.type = type;
    b.Q.value = q;
    b.frequency.setValueAtTime(f, at(T));
    if (to) b.frequency.exponentialRampToValueAtTime(to, at(T) + dur);
    s.connect(b);
    b.connect(g);
    g.connect(bus);
    s.start(at(T));
    s.stop(at(T) + dur + 0.05);
    made.push(s);
  };
  const chord = (T, ns, dur, v, type, o) => ns.forEach((n, i) => osc(T, hz(n), dur, v, type, { det: i % 2 ? 6 : -6, ...o }));
  const boom = (T, v = 0.9) => {
    osc(T, 95, 1.1, v, 'sine', { to: 32 });
    hiss(T, 0.35, v * 0.4, 240, 'lowpass');
  };
  const braam = (T, n, dur = 1.8, v = 0.16) => {
    chord(T, [n, n + 12, n + 12.1, n + 7], dur, v, 'sawtooth', { a: 0.04, cut: 700, q: 3 });
    boom(T, 0.8);
  };
  const riser = (T, dur) => hiss(T, dur, 0.22, 400, 'bandpass', { a: dur * 0.9, to: 5000, q: 2 });
  const cues = tr.cues,
    G = tr.spec.genre.music,
    ti = tr.titleAt,
    end = tr.dur,
    body = cues[1],
    spb = 60 / G.bpm,
    r = G.root;
  const bell = (T, n, v = 0.12, dur = 1.1) => {
    osc(T, hz(n), dur, v, 'sine');
    osc(T, hz(n + 12), dur * 0.5, v * 0.35, 'sine');
    osc(T, hz(n + 19), dur * 0.3, v * 0.15, 'sine');
  };
  // opening slate: a soft projector and one chord
  for (let T = 0; T < body - 0.1; T += 0.083) hiss(T, 0.03, 0.03, 2600);
  chord(0.05, [r + 24, r + 28, r + 31], 1.4, 0.05, 'triangle', { a: 0.2 });
  const styles = {
    kaiju() {
      cues.slice(1, -1).forEach((c, i) => c < ti && braam(c, r + [0, 1, -2, 3][i % 4]));
      for (let T = body, i = 0; T < ti - 0.2; T += spb / 2, i++)
        if ([0, 3, 4, 6, 7].includes(i % 8)) {
          osc(T, i % 8 ? 78 : 62, 0.35, 0.5, 'sine', { to: 40 });
          hiss(T, 0.08, 0.12, 900, 'lowpass');
        }
      riser(ti - 1.6, 1.6);
      braam(ti, r - 2, 2.6, 0.22);
    },
    space() {
      const ch = [
        [0, 7, 12, 16],
        [-3, 4, 9, 12],
        [-7, 0, 9, 12],
        [-5, 2, 7, 11],
      ];
      const L = (ti - body) / 4;
      for (let i = 0; i < 4; i++) {
        const T = body + i * L;
        chord(
          T,
          ch[i].map(n => r + 12 + n),
          L * 1.2,
          0.05,
          'sawtooth',
          { a: 0.5, cut: 900 },
        );
        osc(T, hz(r + ch[i][0]), L, 0.3, 'triangle', { a: 0.05 });
        for (let k = 0; (k * spb) / 2 < L - 0.05; k++) bell(T + (k * spb) / 2, r + 36 + ch[i][[0, 2, 1, 3, 2, 1][k % 6]], 0.045, 0.5);
      }
      riser(ti - 1.4, 1.4);
      boom(ti);
      chord(ti, [r + 12, r + 19, r + 24, r + 28, r + 31], 3, 0.07, 'sawtooth', { a: 0.05, cut: 1800 });
    },
    noir() {
      const b = [0, 3, 5, 6, 7, 10, 12, 10];
      for (let T = body, i = 0; T < ti - 0.1; T += spb, i++) {
        osc(T, hz(r + b[i % 8]), spb * 0.95, 0.42, 'triangle', { cut: 500 });
        hiss(T + (i % 2 ? 0 : spb * 0.66), 0.09, 0.05, 6500, 'highpass');
        if (i % 2) hiss(T, 0.16, 0.07, 3500);
      }
      const mel = [
        [0, 24, 1.5],
        [1.5, 22, 0.5],
        [2, 19, 2],
        [4.5, 18, 0.5],
        [5, 17, 1],
        [6, 15, 2],
        [8.5, 19, 0.5],
        [9, 22, 1],
        [10, 24, 2.5],
      ];
      for (const [bt, n, l] of mel) {
        const T = body + bt * spb * 1.4;
        if (T < ti - 0.3) osc(T, hz(r + n), l * spb * 1.5, 0.1, 'sawtooth', { a: 0.07, cut: 1300, q: 4 });
      }
      chord(ti, [r + 12, r + 15, r + 18, r + 22], 2.6, 0.1, 'triangle', { a: 0.02 });
      boom(ti, 0.6);
      hiss(ti, 1.6, 0.1, 7000, 'highpass');
    },
    romance() {
      const pr = [
          [0, 4, 7],
          [-3, 0, 4],
          [-7, -3, 0],
          [-5, -1, 2],
        ],
        mel = [16, 19, 24, 23, 19, 16, 21, 19, 17, 14, 19, 23];
      let i = 0;
      for (let T = body; T < ti - 0.1; T += spb, i++) {
        const c = pr[Math.floor(i / 3) % 4];
        if (i % 3 === 0) osc(T, hz(r + c[0]), spb * 2.6, 0.25, 'triangle');
        else
          chord(
            T,
            c.map(n => r + 12 + n),
            spb * 0.8,
            0.05,
            'triangle',
          );
        bell(T, r + 12 + mel[i % 12], 0.11, spb * 2);
      }
      chord(ti, [r + 12, r + 16, r + 19, r + 24], 3, 0.08, 'triangle', { a: 0.15 });
      [0, 4, 7, 12, 16, 19, 24].forEach((n, k) => bell(ti + k * 0.09, r + 24 + n, 0.08, 1.6));
    },
  };
  styles[G.style]();
  const e = cues[tr.scenes.findIndex(s => s.title) + (tr.spec.ticket ? 2 : 1)];
  if (tr.spec.ticket) {
    const c = cues[tr.scenes.findIndex(s => s.title) + 1];
    for (let k = 0; k < 90; k++)
      hiss(c + 0.25 + k * 0.044 + Math.random() * 0.04, 0.05, 0.05 + 0.05 * Math.random(), 1100 + 900 * Math.random(), 'bandpass', { q: 0.8 });
    [
      [0, [12, 16, 19]],
      [0.3, [12, 16, 19]],
      [0.45, [14, 17, 21]],
      [0.75, [16, 19, 24]],
      [2.4, [14, 17, 23]],
      [2.9, [12, 16, 19, 24]],
    ].forEach(([d, ns]) =>
      chord(
        c + d,
        ns.map(n => r + 12 + n),
        d === 0.75 || d === 2.9 ? 1.5 : 0.3,
        0.06,
        'sawtooth',
        { a: 0.02, cut: 2200 },
      ),
    );
  } // applause and a fanfare
  [0, 4, 7, 12].forEach((n, k) => bell(e + k * 0.14, r + 24 + n, 0.1, 1.8));
  chord(e, [r + 12, r + 16, r + 19], 2.6, 0.04, 'triangle', { a: 0.3 });
  if (tr.spec.sponsor || tr.spec.open) [7, 12].forEach((n, k) => bell(end - 1.7 + k * 0.18, r + 24 + n, 0.09, 1.2));
  return () => {
    made.forEach(o => {
      try {
        o.stop();
      } catch {}
    });
    setTimeout(() => comp.disconnect(), 60);
  };
}
