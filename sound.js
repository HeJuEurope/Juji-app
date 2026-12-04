/* Juji Klänge: alles wird live im Browser erzeugt (WebAudio), keine Dateien, funktioniert offline. */
window.Sound = (() => {
  let ctx = null, master = null, nodes = [], timers = [], current = null, vol = 0.6;
  const KINDS = {klang: 'Warmer Klangteppich', schale: 'Klangschalen', regen: 'Sanfter Regen', meer: 'Meeresrauschen', feuer: 'Kaminfeuer', wald: 'Abendwald'};
  function init() {
    if (!ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function noise(color = 'pink', secs = 4) {
    const len = ctx.sampleRate * secs, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (color === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11; }
    }
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; return s;
  }
  function lfo(target, rate, depth, base) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = rate; g.gain.value = depth;
    o.connect(g); g.connect(target); target.value = base; o.start(); nodes.push(o, g);
  }
  function add(...n) { nodes.push(...n); }
  function pad(freqs, level = 0.05) {
    const out = ctx.createGain(); out.gain.value = level;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 0.3;
    lfo(f.frequency, 0.03, 300, 900);
    freqs.forEach((fr, i) => {
      ['sine', 'triangle'].forEach((t, j) => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = t; o.frequency.value = fr * (j ? 1.003 : 1);
        g.gain.value = j ? 0.35 : 0.6; lfo(g.gain, 0.05 + i * 0.013, 0.25, j ? 0.35 : 0.6);
        o.connect(g); g.connect(f); o.start(); add(o, g);
      });
    });
    f.connect(out); out.connect(master); add(f, out);
  }
  function bowl(freq = 220, when = 0, level = 0.25) {
    init();
    const t = ctx.currentTime + when;
    [[1, 1], [2.76, 0.45], [5.4, 0.2], [8.9, 0.08]].forEach(([m, a]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = freq * m;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level * a, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 7 / Math.sqrt(m));
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 8);
    });
  }
  function filtered(src, type, freq, level) {
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = level; src.connect(f); f.connect(g); g.connect(master); src.start(); add(src, f, g); return {f, g};
  }
  const BUILD = {
    klang() { pad([110, 164.81, 220, 277.18, 329.63], 0.045); },
    schale() { pad([98, 146.83, 196], 0.03); const ring = () => { bowl([196, 220, 261.63, 293.66][Math.floor(Math.random() * 4)], 0, 0.12); timers.push(setTimeout(ring, 9000 + Math.random() * 7000)); }; ring(); },
    regen() { const a = filtered(noise('pink'), 'lowpass', 2500, 0.5); lfo(a.g.gain, 0.08, 0.08, 0.5); filtered(noise('brown'), 'lowpass', 400, 0.25); },
    meer() { const a = filtered(noise('pink'), 'lowpass', 700, 0.5); lfo(a.g.gain, 0.09, 0.42, 0.45); lfo(a.f.frequency, 0.09, 350, 750); },
    feuer() {
      filtered(noise('brown'), 'lowpass', 300, 0.5);
      const crackle = () => {
        const t = ctx.currentTime, s = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * 0.03, ctx.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
        s.buffer = b; const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1500 + Math.random() * 2500;
        const g = ctx.createGain(); g.gain.value = 0.15 + Math.random() * 0.35; s.connect(f); f.connect(g); g.connect(master); s.start(t);
        timers.push(setTimeout(crackle, 60 + Math.random() * (Math.random() < 0.2 ? 900 : 250)));
      }; crackle();
    },
    wald() {
      filtered(noise('pink'), 'bandpass', 600, 0.12); pad([130.81, 196], 0.02);
      const bird = () => {
        const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), base = 2200 + Math.random() * 1600;
        o.type = 'sine'; o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * (Math.random() < 0.5 ? 1.4 : 0.7), t + 0.12);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.035, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.2);
        timers.push(setTimeout(bird, Math.random() < 0.6 ? 180 : 3000 + Math.random() * 6000));
      }; timers.push(setTimeout(bird, 2000));
    }
  };
  function stopNow() { timers.forEach(clearTimeout); timers = []; nodes.forEach(n => { try { n.stop && n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} }); nodes = []; }
  function play(kind) {
    init(); if (current === kind) return;
    stopNow(); current = kind;
    master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(0, ctx.currentTime); master.gain.linearRampToValueAtTime(vol, ctx.currentTime + 3);
    BUILD[kind] && BUILD[kind]();
    document.dispatchEvent(new Event('soundchange'));
  }
  function stop() {
    if (!ctx || !current) return; current = null;
    master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(master.gain.value, ctx.currentTime); master.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5);
    timers.push(setTimeout(stopNow, 1600));
    document.dispatchEvent(new Event('soundchange'));
  }
  function setVol(v) { vol = v; if (ctx && current) master.gain.setTargetAtTime(v, ctx.currentTime, 0.3); }
  return {KINDS, play, stop, bowl, setVol, get current() { return current; }, get vol() { return vol; }};
})();
