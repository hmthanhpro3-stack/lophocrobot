/* Giọng nói: đọc (TTS), nghe (STT) và nhạc nền đơn giản bằng WebAudio */
window.Speech = (function () {
  const synth = window.speechSynthesis || null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  let voices = [];
  let token = 0;
  let voiceURI = '';
  let rateScale = 1;

  function loadVoices() { if (synth) voices = synth.getVoices() || []; }
  if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }

  function pick(lang) {
    if (!voices.length) loadVoices();
    const base = lang.slice(0, 2).toLowerCase();
    if (voiceURI) {
      const v = voices.find(x => x.voiceURI === voiceURI);
      if (v && v.lang.toLowerCase().startsWith(base)) return v;
    }
    const exact = voices.filter(v => v.lang.toLowerCase().replace('_', '-') === lang.toLowerCase());
    const loose = voices.filter(v => v.lang.toLowerCase().startsWith(base));
    const list = exact.length ? exact : loose;
    return list.find(v => v.localService) || list[0] || null;
  }

  function speak(text, o) {
    o = o || {};
    return new Promise(resolve => {
      if (!synth || !text) { setTimeout(resolve, Math.min(2500, 300 + (text || '').length * 55)); return; }
      const my = token;
      const u = new SpeechSynthesisUtterance(text);
      const lang = o.lang || 'vi-VN';
      u.lang = lang;
      const v = pick(lang);
      if (v) u.voice = v;
      u.pitch = Math.max(0, Math.min(2, o.pitch || 1));
      u.rate = Math.max(.5, Math.min(1.6, (o.rate || 1) * rateScale));
      u.volume = 1;
      let done = false;
      const finish = () => { if (done) return; done = true; clearTimeout(guard); resolve(); };
      const guard = setTimeout(finish, 2500 + text.length * 140 / (u.rate || 1));
      u.onend = finish; u.onerror = finish;
      if (my !== token) { finish(); return; }
      try { synth.speak(u); } catch (e) { finish(); }
    });
  }

  function cancel() { token++; if (synth) { try { synth.cancel(); } catch (e) {} } }

  /* ---------- Nghe ---------- */
  const mic = {
    supported: !!SR, rec: null, want: false, running: false, lang: 'vi-VN', paused: false,
    onFinal: null, onInterim: null, onState: null, onError: null
  };
  function micStart() {
    if (!SR) return false;
    mic.want = true;
    if (mic.running || mic.paused) return true;
    try {
      const r = new SR();
      r.lang = mic.lang; r.interimResults = true; r.continuous = false; r.maxAlternatives = 3;
      r.onstart = () => { mic.running = true; mic.onState && mic.onState('listening'); };
      r.onresult = ev => {
        let interim = '', final = '', alts = [];
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const res = ev.results[i];
          if (res.isFinal) { final += res[0].transcript; for (let j = 0; j < res.length; j++) alts.push(res[j].transcript); }
          else interim += res[0].transcript;
        }
        if (interim && mic.onInterim) mic.onInterim(interim);
        if (final && mic.onFinal) mic.onFinal(final.trim(), alts);
      };
      r.onerror = ev => {
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { mic.want = false; mic.onError && mic.onError('denied'); }
        else if (ev.error === 'network') { mic.onError && mic.onError('network'); }
        else if (ev.error === 'language-not-supported') { mic.want = false; mic.onError && mic.onError('lang'); }
      };
      r.onend = () => {
        mic.running = false; mic.rec = null;
        if (mic.want && !mic.paused) setTimeout(() => { if (mic.want && !mic.running && !mic.paused) micStart(); }, 250);
        else mic.onState && mic.onState(mic.want ? 'paused' : 'off');
      };
      mic.rec = r; r.start();
      return true;
    } catch (e) { mic.running = false; return false; }
  }
  function micStop() {
    mic.want = false;
    if (mic.rec) { try { mic.rec.abort(); } catch (e) {} }
    mic.running = false; mic.onState && mic.onState('off');
  }
  function micPause() { mic.paused = true; if (mic.rec) { try { mic.rec.abort(); } catch (e) {} } }
  function micResume() { mic.paused = false; if (mic.want && !mic.running) setTimeout(micStart, 200); }
  function micRestartWithLang(lang) {
    mic.lang = lang;
    if (mic.rec) { try { mic.rec.abort(); } catch (e) {} }
  }

  /* ---------- Nhạc nền ---------- */
  let ac = null, timer = 0, step = 0, master = null;
  const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25]; // C D E G A (pentatonic)
  const PENTA = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
  function ensureAC() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return ac; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ac = new C(); master = ac.createGain(); master.gain.value = .07; master.connect(ac.destination);
    return ac;
  }
  function tone(freq, dur, type, vol) {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'triangle'; o.frequency.value = freq;
    const t = ac.currentTime;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || 1, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .05);
  }
  function musicStart(song) {
    musicStop();
    if (!ensureAC()) return;
    const pat = song.notes; const beat = 60 / song.tempo; step = 0;
    timer = setInterval(() => {
      const n = pat[step % pat.length];
      tone(PENTA[n % PENTA.length], beat * .9, 'triangle', .9);
      if (step % 2 === 0) tone(PENTA[n % PENTA.length] / 2, beat * 1.6, 'sine', .8);
      if (step % 4 === 0) tone(SCALE[0] / 2, beat * 1.8, 'sine', .6);
      step++;
    }, beat * 1000 / 1);
  }
  function musicStop() { if (timer) { clearInterval(timer); timer = 0; } }
  function sfx(kind) {
    if (!ensureAC()) return;
    if (kind === 'ok') { [523.25, 659.25, 783.99].forEach((f, i) => setTimeout(() => tone(f, .25, 'triangle', 1.2), i * 110)); }
    else if (kind === 'no') { tone(220, .25, 'sine', 1); setTimeout(() => tone(185, .3, 'sine', 1), 140); }
    else if (kind === 'pop') { tone(660, .12, 'triangle', 1); setTimeout(() => tone(990, .15, 'triangle', 1), 80); }
  }

  return {
    speak, cancel, mic, micStart, micStop, micPause, micResume, micRestartWithLang, musicStart, musicStop, sfx, ensureAC,
    hasTTS: !!synth, hasSTT: !!SR,
    getVoices() { if (!voices.length) loadVoices(); return voices; },
    setVoice(uri) { voiceURI = uri || ''; },
    setRate(r) { rateScale = r; }
  };
})();
