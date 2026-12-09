/* Micro rảnh tay (tự phát hiện lúc bé nói) và phát giọng robot với nhép miệng theo âm thanh. */
window.Voice = (function () {
  let ac = null, stream = null, node = null, src = null, running = false, workletReady = false;
  let gated = false, gateUntil = 0, lastLevelAt = 0;
  const H = { utter: null, level: null, state: null };
  const V = { sens: 1 };

  function ctx() { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; ac = new C({ latencyHint: 'interactive' }); } return ac; }
  async function unlock() {
    const a = ctx(); try { if (a.state !== 'running') await a.resume(); } catch (e) { /* chưa được phép */ }
    try { const b = a.createBuffer(1, 1, 22050), s = a.createBufferSource(); s.buffer = b; s.connect(a.destination); s.start(0); } catch (e) { /* bỏ qua */ }
    return a.state === 'running';
  }
  const isRunning = () => !!ac && ac.state === 'running';

  /* ---------- thu âm + phát hiện lời nói (VAD) ---------- */
  const WORKLET = `class P extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(1024);this.n=0;}process(i){const c=i[0]&&i[0][0];if(!c)return true;for(let k=0;k<c.length;k++){this.b[this.n++]=c[k];if(this.n===1024){this.port.postMessage(this.b.slice(0));this.n=0;}}return true;}}registerProcessor('cap',P);`;
  let noise = 0.006, speaking = false, voicedMs = 0, speechMs = 0, silenceMs = 0, speechVoiced = 0, pre = [], preMs = 0, buf = [];
  function resetVAD() { speaking = false; voicedMs = 0; speechMs = 0; silenceMs = 0; speechVoiced = 0; pre = []; preMs = 0; buf = []; }

  function downsample(f, from, to) {
    if (from === to) return f;
    const ratio = from / to, n = Math.floor(f.length / ratio), out = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = Math.floor(i * ratio), b = Math.min(f.length, Math.floor((i + 1) * ratio)); let s = 0; for (let k = a; k < b; k++) s += f[k]; out[i] = s / Math.max(1, b - a); }
    return out;
  }
  function finish() {
    const sr = ac.sampleRate, vms = speechVoiced, total = buf; resetVAD();
    if (vms < 320) return;
    let len = 0; total.forEach(b => len += b.length);
    const all = new Float32Array(len); let o = 0; total.forEach(b => { all.set(b, o); o += b.length; });
    const ds = downsample(all, sr, 16000), pcm = new Int16Array(ds.length);
    let peak = 0; for (let i = 0; i < ds.length; i++) peak = Math.max(peak, Math.abs(ds[i]));
    const g = peak > 0 && peak < 0.25 ? Math.min(4, 0.5 / peak) : 1; // nâng âm lượng cho bé nói nhỏ
    for (let i = 0; i < ds.length; i++) { const v = Math.max(-1, Math.min(1, ds[i] * g)); pcm[i] = v < 0 ? v * 32768 : v * 32767; }
    const wav = window.AI.wavFromPcm16(pcm, 16000);
    H.utter && H.utter({ wav, ms: len / sr * 1000, voicedMs: vms });
  }
  function onBlock(f) {
    const sr = ac.sampleRate, ms = f.length / sr * 1000;
    if (gated || performance.now() < gateUntil) { if (speaking || pre.length) resetVAD(); emitLevel(0); return; }
    let s = 0; for (let i = 0; i < f.length; i++) s += f[i] * f[i];
    const rms = Math.sqrt(s / f.length);
    const thr = Math.max(0.0065, (noise * 3.0 + 0.004) / V.sens);
    emitLevel(Math.min(1, rms / (thr * 4)));
    if (!speaking) {
      noise = noise * 0.97 + Math.min(rms, 0.04) * 0.03;
      pre.push(f); preMs += ms; while (preMs > 380 && pre.length > 1) { preMs -= pre[0].length / sr * 1000; pre.shift(); }
      if (rms > thr) { voicedMs += ms; if (voicedMs >= 110) { speaking = true; buf = pre.slice(); pre = []; preMs = 0; speechMs = voicedMs; silenceMs = 0; speechVoiced = voicedMs; H.state && H.state('hearing'); } }
      else voicedMs = Math.max(0, voicedMs - ms);
    } else {
      buf.push(f); speechMs += ms;
      if (rms > thr * 0.65) { silenceMs = 0; speechVoiced += ms; } else silenceMs += ms;
      if (silenceMs >= 900 || speechMs >= 13000) { finish(); H.state && H.state('listening'); }
    }
  }
  function emitLevel(v) { const t = performance.now(); if (t - lastLevelAt > 50) { lastLevelAt = t; H.level && H.level(v); } }

  async function micStart() {
    if (running && stream && stream.getTracks().every(t => t.readyState === 'live')) return true;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error('unsupported'), { name: 'NotSupportedError' });
    const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    const a = ctx(); try { if (a.state !== 'running') await a.resume(); } catch (e) { /* chờ cử chỉ chạm */ }
    cleanup(); stream = s; src = a.createMediaStreamSource(s);
    try {
      if (!a.audioWorklet) throw new Error('no worklet');
      if (!workletReady) { const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' })); await a.audioWorklet.addModule(url); workletReady = true; }
      node = new AudioWorkletNode(a, 'cap'); node.port.onmessage = e => onBlock(e.data);
    } catch (e) {
      node = a.createScriptProcessor(2048, 1, 1); node.onaudioprocess = ev => onBlock(new Float32Array(ev.inputBuffer.getChannelData(0)));
    }
    const mute = a.createGain(); mute.gain.value = 0; src.connect(node); node.connect(mute); mute.connect(a.destination);
    s.getTracks().forEach(t => { t.onended = () => { running = false; H.state && H.state('off'); }; });
    resetVAD(); running = true; H.state && H.state('listening'); return true;
  }
  function cleanup() {
    try { src && src.disconnect(); } catch (e) { /* */ } try { node && node.disconnect(); } catch (e) { /* */ }
    if (stream) stream.getTracks().forEach(t => { try { t.onended = null; t.stop(); } catch (e) { /* */ } });
    stream = null; src = null; node = null; running = false;
  }
  function micStop() { cleanup(); resetVAD(); H.state && H.state('off'); }
  function gate(on) { gated = !!on; if (!on) gateUntil = performance.now() + 450; if (on) resetVAD(); }

  /* ---------- phát giọng ---------- */
  let cur = null;
  function decode(ab) {
    const a = ctx(), copy = ab.slice(0);
    return new Promise((res, rej) => { const p = a.decodeAudioData(copy, res, rej); if (p && p.then) p.then(res, rej); });
  }
  function playBuffer(audioBuf, rate, onLevel) {
    return new Promise(resolve => {
      const a = ctx(); const s = a.createBufferSource(); s.buffer = audioBuf; s.playbackRate.value = rate || 1;
      const an = a.createAnalyser(); an.fftSize = 512; const arr = new Uint8Array(an.fftSize);
      s.connect(an); an.connect(a.destination);
      let raf = 0, done = false;
      const tick = () => {
        if (done) return; an.getByteTimeDomainData(arr);
        let sum = 0; for (let i = 0; i < arr.length; i++) { const v = (arr[i] - 128) / 128; sum += v * v; }
        onLevel && onLevel(Math.min(1, Math.sqrt(sum / arr.length) * 3.4)); raf = requestAnimationFrame(tick);
      };
      const end = () => { if (done) return; done = true; cancelAnimationFrame(raf); onLevel && onLevel(null); if (cur && cur.s === s) cur = null; resolve(true); };
      s.onended = end; cur = { s, end };
      try { s.start(); raf = requestAnimationFrame(tick); } catch (e) { end(); }
      // dự phòng nếu onended không được gọi (tab bị ẩn)
      setTimeout(end, audioBuf.duration / (rate || 1) * 1000 + 1500);
    });
  }
  function stopPlayback() { if (cur) { try { cur.s.stop(); } catch (e) { /* */ } cur.end(); } }

  /* lấy âm thanh giọng Gemini cho một câu; chuẩn bị trước (prefetch) bằng cùng một hàm */
  const pend = new Map();
  function getAudio(text, o) {
    const k = [o.voice, o.style, text].join('|');
    if (pend.has(k)) return pend.get(k);
    const p = (async () => {
      const ab = await window.AI.tts(text, o); if (!ab) return null;
      try { return await decode(ab); } catch (e) { return null; }
    })();
    pend.set(k, p); setTimeout(() => pend.delete(k), 60000);
    return p;
  }

  return { ctx, unlock, isRunning, micStart, micStop, gate, getAudio, playBuffer, stopPlayback, decode, V,
    on(h) { Object.assign(H, h); }, micOn: () => running };
})();
