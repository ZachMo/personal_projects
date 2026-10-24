// Zachbox Games: synthesised sound effects, spooky music and a narrator.
// No audio files. Browsers only allow sound after a click, so call
// SFX.unlock() from one.

(function () {
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem('zb:muted') === '1'; } catch {}

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    return ctx;
  }

  function tone(freq, start, dur, { type = 'sine', gain = 0.15, slide = 0 } = {}) {
    const a = ac();
    if (!a || muted) return;
    const t = a.currentTime + start;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function noise(start, dur, { gain = 0.12, filter = 800 } = {}) {
    const a = ac();
    if (!a || muted) return;
    const t = a.currentTime + start;
    const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource();
    src.buffer = buf;
    const f = a.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filter;
    const g = a.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(a.destination);
    src.start(t);
  }

  // ---------- music: a creepy music box over an organ drone, in D minor ----------

  const MUSIC_VOL = 0.5;
  const STEP = 0.36; // seconds per note
  const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
  // Dm, Bb, Gm, A: the chord tones, low to high.
  const CHORDS = [[62, 65, 69], [58, 62, 65], [55, 58, 62], [57, 61, 64]];
  // Which chord tone the music box plays on each of 16 steps (3+ = an octave up). null = rest.
  const ARP = [0, 1, 2, 3, 2, 1, 0, null, 1, 2, 3, 4, 3, 2, 1, null];
  let music = null;

  function makeReverb(a) {
    const len = Math.floor(a.sampleRate * 3.2);
    const buf = a.createBuffer(2, len, a.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6;
    }
    const c = a.createConvolver();
    c.buffer = buf;
    return c;
  }

  function musicNote(m, freq, t, { type = 'sine', gain = 0.05, attack = 0.005, dur = 1.6, dest = m.box } = {}) {
    const a = m.a;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.value = freq;
    // A slow, sour wobble, like a music box left in the attic.
    o.detune.value = Math.sin(t * 0.7) * 14 + (Math.random() - 0.5) * 8;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function heartbeat(m, t) {
    for (const [dt, g] of [[0, 0.5], [0.22, 0.35]]) {
      const o = m.a.createOscillator();
      const gn = m.a.createGain();
      o.frequency.setValueAtTime(70, t + dt);
      o.frequency.exponentialRampToValueAtTime(38, t + dt + 0.18);
      gn.gain.setValueAtTime(0.0001, t + dt);
      gn.gain.exponentialRampToValueAtTime(g, t + dt + 0.02);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.25);
      o.connect(gn).connect(m.dry);
      o.start(t + dt);
      o.stop(t + dt + 0.3);
    }
  }

  function startMusic() {
    const a = ac();
    if (!a || music) return;
    const m = { a, step: 0, next: a.currentTime + 0.2, mood: 'calm', duck: 1 };
    m.master = a.createGain();
    m.master.gain.value = 0.0001;
    m.master.connect(a.destination);
    m.dry = a.createGain();
    m.dry.connect(m.master);
    const rev = makeReverb(a);
    const wet = a.createGain();
    wet.gain.value = 0.9;
    rev.connect(wet).connect(m.master);
    m.box = a.createGain();
    m.box.gain.value = 0.7;
    m.box.connect(rev);
    m.box.connect(m.dry);

    // The drone: two low, slightly out-of-tune saws behind a slowly breathing filter.
    const f = a.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 260;
    const lfo = a.createOscillator();
    const lfoGain = a.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 120;
    lfo.connect(lfoGain).connect(f.frequency);
    const droneGain = a.createGain();
    droneGain.gain.value = 0.05;
    m.drones = [36.7, 36.9, 73.4].map((fr) => {
      const o = a.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = fr;
      o.connect(f);
      o.start();
      return o;
    });
    f.connect(droneGain).connect(rev);
    droneGain.connect(m.dry);
    lfo.start();
    m.drones.push(lfo);

    m.timer = setInterval(() => {
      while (m.next < a.currentTime + 0.4) {
        const bar = Math.floor(m.step / 16) % CHORDS.length;
        const i = m.step % 16;
        const chord = CHORDS[bar];
        if (i === 0) {
          // The organ: the chord held under the bar.
          for (const n of chord) musicNote(m, hz(n - 12), m.next, { type: 'triangle', gain: 0.022, attack: 1.2, dur: STEP * 16 + 1.5 });
        }
        const k = ARP[i];
        if (k != null && Math.random() > 0.12) {
          const n = chord[k % 3] + 12 * (1 + Math.floor(k / 3));
          musicNote(m, hz(n), m.next, { gain: 0.045 });
          musicNote(m, hz(n) * 4.01, m.next, { gain: 0.006, dur: 0.5 }); // the tine's ping
        }
        if (m.mood === 'tense' && i % 8 === 0) heartbeat(m, m.next);
        m.step++;
        m.next += STEP;
      }
    }, 100);
    music = m;
    musicLevel();
  }

  function musicLevel() {
    if (!music) return;
    const t = music.a.currentTime;
    const target = muted ? 0.0001 : MUSIC_VOL * music.duck;
    music.master.gain.cancelScheduledValues(t);
    music.master.gain.setTargetAtTime(target, t, 0.6);
  }

  // ---------- the narrator: the browser's own voice ----------

  const VOICE_NAMES = ['Daniel', 'Google UK English Male', 'Arthur', 'Oliver', 'Malcolm', 'Fred', 'Google UK English Female', 'Serena'];
  let voice = null;
  function pickVoice() {
    if (!window.speechSynthesis) return null;
    const all = speechSynthesis.getVoices();
    for (const name of VOICE_NAMES) {
      const v = all.find((x) => x.name.startsWith(name));
      if (v) return v;
    }
    return all.find((x) => /^en-GB/i.test(x.lang)) || all.find((x) => /^en/i.test(x.lang)) || null;
  }
  if (window.speechSynthesis) {
    voice = pickVoice();
    speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', () => { voice = pickVoice(); });
  }

  // Read lines aloud, one after another. Calls done() when finished, or at
  // once if speech is off, muted or blocked. Returns false if it can't speak.
  let sayId = 0;
  function say(lines, done = () => {}) {
    const id = ++sayId;
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (muted || !window.speechSynthesis) { done(false); return false; }
    const list = (Array.isArray(lines) ? lines : [lines]).filter(Boolean);
    let i = 0;
    let finished = false;
    const finish = (ok) => {
      if (finished || id !== sayId) return;
      finished = true;
      if (music) { music.duck = 1; musicLevel(); }
      done(ok);
    };
    if (music) { music.duck = 0.35; musicLevel(); }
    const next = () => {
      if (id !== sayId) return;
      if (i >= list.length) return finish(true);
      const text = list[i++];
      const u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.rate = 0.92;
      u.pitch = 0.8;
      let started = false;
      // If the browser never speaks (no click yet, or no voices), move on anyway.
      const guard = setTimeout(() => { if (!started) { speechSynthesis.cancel(); finish(false); } }, 2500);
      const safety = setTimeout(() => { if (id === sayId) next(); }, 2500 + text.split(/\s+/).length * 600);
      u.onstart = () => { started = true; clearTimeout(guard); };
      u.onend = () => { clearTimeout(guard); clearTimeout(safety); setTimeout(next, 450); };
      u.onerror = () => { clearTimeout(guard); clearTimeout(safety); finish(false); };
      speechSynthesis.speak(u);
    };
    next();
    return true;
  }

  const SFX = {
    unlock() {
      const a = ac();
      if (a && a.state === 'suspended') a.resume();
    },
    get unlocked() { return !!ctx && ctx.state === 'running'; },
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem('zb:muted', muted ? '1' : '0'); } catch {}
      if (muted && window.speechSynthesis) speechSynthesis.cancel();
      musicLevel();
      return muted;
    },
    music: {
      start: startMusic,
      mood(m) { if (music) music.mood = m; },
    },
    say,
    hush() { sayId++; if (window.speechSynthesis) speechSynthesis.cancel(); if (music) { music.duck = 1; musicLevel(); } },
    join() { tone(660, 0, 0.18, { type: 'triangle' }); tone(990, 0.08, 0.25, { type: 'triangle', gain: 0.1 }); },
    submit() { tone(1180, 0, 0.12, { type: 'sine', gain: 0.08 }); },
    tick() { tone(1500, 0, 0.05, { type: 'square', gain: 0.03 }); },
    gong() {
      tone(110, 0, 2.4, { type: 'sine', gain: 0.22 });
      tone(165, 0, 2.0, { type: 'sine', gain: 0.1 });
      tone(277, 0, 1.4, { type: 'triangle', gain: 0.05 });
    },
    thunder() { noise(0, 2.2, { gain: 0.25, filter: 300 }); tone(55, 0, 1.8, { gain: 0.2 }); },
    drumroll(seconds = 3) {
      for (let i = 0; i < seconds * 18; i++) noise(i / 18, 0.07, { gain: 0.05 + (i / (seconds * 18)) * 0.12, filter: 1400 });
    },
    sting() {
      tone(146.8, 0, 2.2, { type: 'sawtooth', gain: 0.07 });
      tone(174.6, 0, 2.2, { type: 'sawtooth', gain: 0.06 });
      tone(207.7, 0, 2.2, { type: 'sawtooth', gain: 0.05 });
      noise(0, 0.6, { gain: 0.2, filter: 600 });
    },
    good() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.4, { type: 'triangle', gain: 0.1 })); },
    bad() { tone(300, 0, 0.5, { type: 'sawtooth', gain: 0.06, slide: -140 }); tone(220, 0.25, 0.7, { type: 'sawtooth', gain: 0.06, slide: -100 }); },
  };

  window.SFX = SFX;
})();
