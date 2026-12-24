// Serene generative music, made live with Web Audio. Nothing is looped or recorded:
// slow pads, a drone, soft bells and air, whose harmony follows what you are doing.
const Music = (() => {
  // each mood: root (MIDI), chords (semitones above it), bell notes, bell gap in seconds, brightness, air, drone
  const M = {
    home:   { r: 50, ch: [[0, 7, 14, 16, 21], [-4, 3, 8, 15, 19], [5, 12, 16, 19, 24], [-2, 5, 14, 17, 21]], b: [24, 26, 28, 31, 33, 36], gap: 3.2, cut: 900, air: .5, sub: .8 },
    trace:  { r: 50, ch: [[0, 7], [0, 7, 12]], b: [24, 31], gap: 5, cut: 420, air: .9, sub: .5 },
    zeros:  { r: 50, ch: [[0, 7, 14], [-5, 2, 9]], b: [12, 14, 19, 21], gap: 1.1, cut: 560, air: .6, sub: .8 },
    poles:  { r: 50, ch: [[0, 7, 14, 18], [2, 9, 16, 18]], b: [30, 33, 36, 38, 42], gap: .9, cut: 1000, air: .6, sub: .6 },
    field:  { r: 45, ch: [[0, 7, 14, 16, 23], [5, 12, 16, 21, 23]], b: [24, 28, 31, 35], gap: 2.4, cut: 1300, air: 1, sub: 1 },
    rounds: { r: 47, ch: [[0, 7, 10, 14], [-4, 3, 7, 12, 15], [-7, 0, 5, 12, 15]], b: [12, 15, 19, 22, 24, 27], gap: .7, cut: 950, air: .5, sub: 1 },
    bump:   { r: 52, ch: [[0, 7, 11, 16, 18], [-3, 4, 9, 14, 19]], b: [24, 28, 30, 35, 40], gap: 1.8, cut: 1500, air: .7, sub: .6 },
    form:   { r: 50, ch: [[0, 7, 12, 14, 19]], b: [12, 14, 16, 19, 21, 24, 26], gap: .45, cut: 1300, air: .8, sub: .8 },
    morph:  { r: 48, ch: [[0, 6, 14, 16, 23], [2, 9, 14, 18, 23]], b: [24, 26, 30, 32, 35, 38], gap: .6, cut: 1500, air: 1.2, sub: .7 },
    dive:   { r: 43, ch: [[0, 7, 15, 17, 22], [-4, 8, 12, 15, 22], [3, 10, 15, 17, 26], [-2, 5, 14, 17, 24]], b: [24, 27, 29, 31, 34, 36, 39], gap: 1.7, cut: 640, air: 1.3, sub: 1.2 },
    julia:  { r: 54, ch: [[0, 7, 11, 14], [-5, 2, 9, 14]], b: [24, 30, 31, 35, 38, 43], gap: 1.2, cut: 1700, air: .4, sub: .4 },
  };
  let C, master, duck, wet, lp, air, sub, analyser, mood = 'home', chord = 0, shift = 0, voices = [], timers = [], on = false, vol = .7, open = 0, wave, avg = .03, begun = false, low = false, told = false, tell = () => {};
  const live = () => on && !!C && C.state === 'running';
  const hz = m => 440 * 2 ** ((m - 69) / 12), pick = a => a[Math.floor(Math.random() * a.length)];
  function init() {
    C = new (window.AudioContext || window.webkitAudioContext)();
    master = C.createGain(); master.gain.value = 0; duck = C.createGain(); duck.gain.value = low ? .3 : 1; const comp = C.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 5;
    analyser = C.createAnalyser(); master.connect(duck); duck.connect(comp);
    // small speakers lose everything low, so phones get more of the upper notes; a limiter keeps the extra level clean
    const small = matchMedia('(pointer: coarse)').matches, lift = C.createBiquadFilter(), gain = C.createGain(), lim = C.createDynamicsCompressor();
    lift.type = 'highshelf'; lift.frequency.value = 500; lift.gain.value = small ? 5 : 0; gain.gain.value = small ? 1.5 : 1;
    lim.threshold.value = -8; lim.knee.value = 4; lim.ratio.value = 20; lim.attack.value = .003; lim.release.value = .2;
    comp.connect(lift); lift.connect(gain); gain.connect(lim); lim.connect(analyser); analyser.connect(C.destination);
    C.onstatechange = kick;
    const n = C.sampleRate * 5, ir = C.createBuffer(2, n, C.sampleRate);          // a big soft room
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let z = 0; for (let i = 0; i < n; i++) { const t = i / n; z += (Math.random() * 2 - 1 - z) * (.55 - .45 * t); d[i] = z * (1 - t) ** 3.2 * Math.min(1, i / 900); } }
    const rev = C.createConvolver(); rev.buffer = ir; wet = C.createGain(); wet.gain.value = .9; wet.connect(rev); rev.connect(master);
    lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = .4; lp.connect(master); lp.connect(wet);
    const nb = C.createBuffer(1, C.sampleRate * 4, C.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ns = C.createBufferSource(); ns.buffer = nb; ns.loop = true; const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = .7;
    const lfo = C.createOscillator(), lg = C.createGain(); lfo.frequency.value = .06; lg.gain.value = 260; lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
    air = C.createGain(); air.gain.value = 0; ns.connect(bp); bp.connect(air); air.connect(wet); ns.start();
    const so = C.createOscillator(); so.type = 'sine'; sub = { o: so, g: C.createGain() }; sub.g.gain.value = 0; so.connect(sub.g); sub.g.connect(master); so.start();
  }
  // phones may refuse or pause audio at any time, so notes are only written while the sound is really running
  function kick() { const l = live(); if (l && !begun) { begun = true; enter(); } if (!l) begun = false; if (l !== told) { told = l; tell(l); } }
  // iPhones mute web audio with the silent switch unless the page says it is playing music
  const session = type => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch {} };
  function pad(m, len, amp) {
    const t = C.currentTime, g = C.createGain(), p = C.createStereoPanner(); p.pan.value = Math.random() * 1.2 - .6;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + 3); g.gain.setValueAtTime(amp, t + len - 1); g.gain.linearRampToValueAtTime(0, t + len + 5); g.connect(p); p.connect(lp);
    const os = [-4, 5].map((c, i) => { const o = C.createOscillator(); o.type = i ? 'triangle' : 'sawtooth'; o.frequency.value = hz(m); o.detune.value = c + Math.random() * 3; const q = C.createGain(); q.gain.value = i ? 1 : .22; o.connect(q); q.connect(g); o.start(t); o.stop(t + len + 5.2); return o; });
    voices.push({ g, os, end: t + len + 5 }); voices = voices.filter(v => v.end > t);
  }
  function bell(m, amp = .1, at = 0) {
    const t = C.currentTime + at, p = C.createStereoPanner(); p.pan.value = Math.random() * 1.6 - .8; p.connect(wet); const dry = C.createGain(); dry.gain.value = .35; p.connect(dry); dry.connect(master);
    [[1, 1, 3.4], [2.001, .32, 1.8], [3.01, .1, .8]].forEach(([k, a, l]) => { const o = C.createOscillator(), g = C.createGain(); o.frequency.value = hz(m) * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp * a, t + .012); g.gain.exponentialRampToValueAtTime(1e-4, t + l); o.connect(g); g.connect(p); o.start(t); o.stop(t + l + .05); });
  }
  function nextChord() {
    if (!live()) return; const q = M[mood], c = q.ch[chord++ % q.ch.length], len = 9 + Math.random() * 3; c.forEach((n, i) => pad(q.r + shift + n, len, .05 / Math.sqrt(1 + i * .5)));
    const t = C.currentTime; lp.frequency.setTargetAtTime(q.cut * (1 + open), t, 2.5); air.gain.setTargetAtTime(.028 * q.air, t, 2.5); sub.o.frequency.setTargetAtTime(hz(q.r + shift + Math.min(...c) - 12), t, .8); sub.g.gain.setTargetAtTime(.085 * q.sub, t, 2.5);
    timers[0] = setTimeout(nextChord, len * 1000);
  }
  function nextBell() { if (!live()) return; const q = M[mood]; bell(q.r + shift + pick(q.b), .035 + Math.random() * .045); if (Math.random() < .22) bell(q.r + shift + pick(q.b), .035, .28); timers[1] = setTimeout(nextBell, q.gap * 1000 * (.5 + Math.random() * 1.3)); }
  function enter() { clearTimeout(timers[0]); clearTimeout(timers[1]); const t = C.currentTime; voices.forEach(v => { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 1.3); v.os.forEach(o => { try { o.stop(t + 7); } catch {} }); }); voices = []; chord = 0; nextChord(); timers[1] = setTimeout(nextBell, 900); }
  const run = (dir, n = 6) => { const q = M[mood], s = [...q.b].sort((a, b) => dir * (a - b)); for (let i = 0; i < n; i++) bell(q.r + shift + s[i % s.length] + (i >= s.length ? 12 * dir : 0), .05, i * .16); };
  return {
    get playing() { return on; }, get live() { return live(); }, set onchange(f) { tell = f; }, get mood() { return mood; }, get node() { return analyser; }, get ctx() { return C; },
    // safe to call on every tap: it asks again if an earlier tap was refused
    start() { if (live()) return; session('playback'); if (!C) init(); on = true; master.gain.setTargetAtTime(vol, C.currentTime, .6); if (C.state !== 'running') C.resume().then(kick, () => {}); kick(); },
    stop() { if (!on) return; on = false; kick(); session('auto'); timers.forEach(clearTimeout); master.gain.setTargetAtTime(0, C.currentTime, .4); setTimeout(() => { if (!on) C.suspend(); }, 2200); },
    // step back while someone is talking
    under(u) { if (u === low) return; low = u; if (C) duck.gain.setTargetAtTime(u ? .3 : 1, C.currentTime, u ? .25 : .9); },
    volume(v) { vol = v; if (on) master.gain.setTargetAtTime(v, C.currentTime, .2); },
    // a new action: change harmony and mark it with a short run of bells (dir 1 rises, -1 falls)
    go(m, dir = 0) { if (m === mood && !dir) return; mood = m; if (m !== 'dive') { shift = 0; open = 0; } if (live()) { enter(); if (dir) run(dir); } },
    // deeper: a new key every six powers of ten, moving round the circle of fifths, slowly opening up
    depth(e) { if (mood !== 'dive') return; const k = Math.floor(e / 6), s = ((k * 7) % 12 + 12) % 12, v = s > 6 ? s - 12 : s; open = (Math.sin(e / 9) + 1) * .7; if (v !== shift) { shift = v; if (live()) { run(1, 4); enter(); } } },
    // loudness from 0 to 1 against its own recent average, so visuals can breathe with the music
    level() {
      if (!on || C.state !== 'running') return 0; wave ??= new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(wave); let s = 0; for (const v of wave) s += v * v; s = Math.sqrt(s / wave.length);
      avg += (s - avg) * .01; return Math.min(1, Math.max(0, (s / Math.max(avg, .004) - .7) * .8));
    },
    sleep(h) { if (C && on) (h ? C.suspend() : C.resume()).then(kick, () => {}); },
  };
})();
