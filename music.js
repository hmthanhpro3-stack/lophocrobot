/* Nhạc đệm cho phần hát: tổng hợp bằng WebAudio (trống, bass, hợp âm, giai điệu), không cần tải file. */
window.Music = (function () {
  const MOODS = {
    vui:      { bpm: 112, prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']] },
    ru:       { bpm: 76,  prog: [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']] },
    hanhkhuc: { bpm: 120, prog: [[0, 'M'], [5, 'M'], [7, 'M'], [0, 'M']] },
    nhay:     { bpm: 124, prog: [[9, 'm'], [5, 'M'], [0, 'M'], [7, 'M']] }
  };
  const TRI = { M: [0, 4, 7], m: [0, 3, 7] };
  const PENTA = [0, 2, 4, 7, 9];
  const MOTIFS = [[2, 3, 4, 3], [4, 3, 2, 1], [2, 4, 3, 2], [1, 2, 3, 4]];
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  let noiseBuf = null;

  function noise(ac) {
    if (noiseBuf && noiseBuf.sampleRate === ac.sampleRate) return noiseBuf;
    const n = ac.sampleRate; noiseBuf = ac.createBuffer(1, n, ac.sampleRate); const d = noiseBuf.getChannelData(0);
    let s = 12345; for (let i = 0; i < n; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = (s / 4294967296) * 2 - 1; }
    return noiseBuf;
  }
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }

  /* ---------- nhạc cụ ---------- */
  function kick(ac, out, t, v) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    env(g, t, 0.003, v, 0.26); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.32);
  }
  function snare(ac, out, t, v) {
    const s = ac.createBufferSource(); s.buffer = noise(ac); const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.8;
    const g = ac.createGain(); env(g, t, 0.002, v, 0.16); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + 0.2);
    const o = ac.createOscillator(), g2 = ac.createGain(); o.type = 'triangle'; o.frequency.value = 190; env(g2, t, 0.002, v * 0.5, 0.09); o.connect(g2); g2.connect(out); o.start(t); o.stop(t + 0.12);
  }
  function hat(ac, out, t, v, open) {
    const s = ac.createBufferSource(); s.buffer = noise(ac); const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500;
    const g = ac.createGain(); env(g, t, 0.001, v, open ? 0.12 : 0.04); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + 0.16);
  }
  function clap(ac, out, t, v) { [0, 0.012, 0.026].forEach(o => { const s = ac.createBufferSource(); s.buffer = noise(ac); const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 1.1;
    const g = ac.createGain(); env(g, t + o, 0.001, v, o === 0.026 ? 0.14 : 0.03); s.connect(f); f.connect(g); g.connect(out); s.start(t + o, Math.random() * 0.5); s.stop(t + o + 0.18); }); }
  function bass(ac, out, t, m, dur, v) {
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.value = 700;
    env(g, t, 0.01, v, dur); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.1);
  }
  function pluck(ac, out, t, m, dur, v) { // đàn uku-lê
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(m);
    f.type = 'lowpass'; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(500, t + dur);
    env(g, t, 0.004, v, dur); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.1);
  }
  function bell(ac, out, t, m, dur, v) { // chuông / hộp nhạc / kèn kim loại
    [[1, 1], [2.76, 0.28], [5.4, 0.1]].forEach(([r, a]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = hz(m) * r;
      env(g, t, 0.003, v * a, dur * (r === 1 ? 1 : 0.5)); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.1); });
  }
  function pad(ac, out, t, ms, dur, v) {
    ms.forEach(m => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = hz(m);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05); });
  }
  function lead(ac, out, t, m, dur, v) {
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'square'; o.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.value = 1900;
    env(g, t, 0.006, v, dur); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.08);
  }

  /* ---------- soạn một ô nhịp (4 phách) ---------- */
  function scheduleBar(ac, out, t0, bar, P) {
    const b = 60 / P.bpm, ch = P.prog[bar % 4], root = P.root + ch[0], tri = TRI[ch[1]].map(x => root + x);
    const mo = MOTIFS[bar % 4], mel = i => P.root + 12 + PENTA[mo[i] % 5] + (mo[i] >= 5 ? 12 : 0);
    const at = k => t0 + k * b;
    if (P.mood === 'ru') {
      bass(ac, out, at(0), root - 24, b * 3.6, 0.35);
      pad(ac, out, at(0), tri.map(x => x - 12), b * 4, 0.05);
      for (let i = 0; i < 8; i++) bell(ac, out, at(i * 0.5), tri[i % 3] + (i % 3 === 0 ? 12 : 24 - 12 * (i % 2)), b * 1.4, 0.2);
      bell(ac, out, at(3), mel(3) + 0, b * 1.6, 0.14);
    } else if (P.mood === 'hanhkhuc') {
      kick(ac, out, at(0), 0.7); kick(ac, out, at(2), 0.65); snare(ac, out, at(1), 0.3); snare(ac, out, at(3), 0.3); snare(ac, out, at(3.5), 0.18);
      bass(ac, out, at(0), root - 24, b * 0.9, 0.4); bass(ac, out, at(2), root - 17, b * 0.9, 0.36);
      [1, 3].forEach(k => tri.forEach(m => pluck(ac, out, at(k), m, b * 0.7, 0.07)));
      for (let i = 0; i < 4; i++) lead(ac, out, at(i), mel(i), b * 0.85, 0.07);
      for (let i = 0; i < 8; i++) hat(ac, out, at(i * 0.5), i % 2 ? 0.05 : 0.08, false);
    } else if (P.mood === 'nhay') {
      for (let i = 0; i < 4; i++) { kick(ac, out, at(i), 0.7); hat(ac, out, at(i + 0.5), 0.09, true); }
      clap(ac, out, at(1), 0.25); clap(ac, out, at(3), 0.25);
      [0, 0.5, 1.5, 2, 2.5, 3.5].forEach(k => bass(ac, out, at(k), root - 24 + (k === 2.5 ? 7 : 0), b * 0.45, 0.3));
      [0.5, 1.5, 2.5, 3.5].forEach(k => tri.forEach(m => pluck(ac, out, at(k), m, b * 0.4, 0.06)));
      for (let i = 0; i < 8; i++) if (i % 3 !== 2) bell(ac, out, at(i * 0.5), mel(Math.floor(i / 2)) + (i % 2 ? 12 : 0), b * 0.45, 0.11);
    } else { // vui
      kick(ac, out, at(0), 0.62); kick(ac, out, at(2), 0.55); if (bar % 2) kick(ac, out, at(2.5), 0.35);
      snare(ac, out, at(1), 0.2); snare(ac, out, at(3), 0.2);
      for (let i = 0; i < 8; i++) hat(ac, out, at(i * 0.5), i % 2 ? 0.045 : 0.07, false);
      bass(ac, out, at(0), root - 24, b * 0.9, 0.38); bass(ac, out, at(1.5), root - 17, b * 0.4, 0.28); bass(ac, out, at(2), root - 24, b * 0.9, 0.34); bass(ac, out, at(3.5), root - 19, b * 0.4, 0.26);
      [1.5, 3.5].forEach(k => tri.forEach(m => pluck(ac, out, at(k), m, b * 0.55, 0.07)));
      pad(ac, out, at(0), tri.slice(0, 2).map(x => x - 12), b * 4, 0.03);
      for (let i = 0; i < 4; i++) bell(ac, out, at(i), mel(i), b * 0.9, 0.16);
      if (bar % 4 === 3) bell(ac, out, at(3.5), mel(0) + 12, b * 0.5, 0.12);
    }
  }

  /* ---------- bộ phát ---------- */
  let ac = null, master = null, comp = null, timer = 0, nextT = 0, t0 = 0, bar = 0, P = null, playing = false, level = 0.5;
  function chain(a) { const c = a.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 4; const m = a.createGain(); m.gain.value = 0; c.connect(m); m.connect(a.destination); return { c, m }; }
  function start(o) {
    stop(0); o = o || {}; ac = window.Voice.ctx(); if (ac.state !== 'running') { try { ac.resume(); } catch (e) { /* */ } }
    const def = MOODS[o.mood] || MOODS.vui; const bpm = Math.max(70, Math.min(130, +o.bpm || def.bpm));
    P = { mood: MOODS[o.mood] ? o.mood : 'vui', bpm, prog: def.prog, root: 60 + [0, 2, 5, 7][Math.floor(Math.random() * 4)] };
    const ch = chain(ac); comp = ch.c; master = ch.m; master.gain.setValueAtTime(0.0001, ac.currentTime); master.gain.linearRampToValueAtTime(level, ac.currentTime + 0.4);
    t0 = nextT = ac.currentTime + 0.12; bar = 0; playing = true;
    const tick = () => { while (nextT < ac.currentTime + 0.6) { scheduleBar(ac, comp, nextT, bar, P); nextT += 4 * 60 / P.bpm; bar++; } };
    tick(); timer = setInterval(tick, 120);
    return P;
  }
  function stop(fade) {
    if (!playing) return; playing = false; clearInterval(timer); timer = 0;
    const m = master, c = comp, a = ac, f = fade == null ? 0.8 : fade;
    try { if (f > 0) { m.gain.cancelScheduledValues(a.currentTime); m.gain.setValueAtTime(m.gain.value, a.currentTime); m.gain.linearRampToValueAtTime(0.0001, a.currentTime + f); } else m.gain.value = 0; } catch (e) { /* */ }
    setTimeout(() => { try { c.disconnect(); m.disconnect(); } catch (e) { /* */ } }, (f + 2.5) * 1000);
  }
  function setLevel(v, sec) { level = v; if (playing && master) { master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(v, ac.currentTime, (sec || 0.25) / 3); } }
  function waitBar(maxMs) {
    return new Promise(res => {
      if (!playing) return res();
      const bd = 4 * 60 / P.bpm, now = ac.currentTime; let n = Math.ceil((now - t0) / bd); let t = t0 + n * bd; if (t - now < 0.3) t += bd;
      setTimeout(res, Math.min(maxMs || 2600, Math.max(0, (t - now - 0.05) * 1000)));
    });
  }
  function sfx(kind) {
    try {
      const a = window.Voice.ctx(); if (a.state !== 'running') return; const ch = chain(a); ch.m.gain.value = 0.35; const t = a.currentTime + 0.02;
      const seq = kind === 'no' ? [57, 52] : kind === 'ok' ? [72, 76, 79, 84] : [76, 83];
      seq.forEach((m, i) => bell(a, ch.c, t + i * 0.1, m, 0.5, 0.4)); setTimeout(() => { try { ch.c.disconnect(); ch.m.disconnect(); } catch (e) { /* */ } }, 2500);
    } catch (e) { /* */ }
  }
  /* dùng cho kiểm thử: soạn sẵn n ô nhịp vào một AudioContext (có thể là OfflineAudioContext) */
  function renderTest(octx, mood, bpm, bars) {
    const def = MOODS[mood] || MOODS.vui, p = { mood, bpm: bpm || def.bpm, prog: def.prog, root: 60 };
    const ch = chain(octx); ch.m.gain.value = 0.5; const bd = 4 * 60 / p.bpm;
    for (let i = 0; i < bars; i++) scheduleBar(octx, ch.c, 0.05 + i * bd, i, p);
    return bd * bars;
  }
  return { start, stop, setLevel, waitBar, sfx, renderTest, isPlaying: () => playing, MOODS: Object.keys(MOODS) };
})();
