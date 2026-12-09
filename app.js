/* Lớp học Robot (chỉ online): gọi tên → robot xuất hiện → trò chuyện rảnh tay bằng giọng nói, hát có nhạc đệm */
(function () {
  const D = window.DATA, $ = s => document.querySelector(s);
  const KEY = 'rl_settings_v3';
  const DEF_VOICES = { sutin: 'Charon', nho: 'Puck' };
  const DEF_PITCH = { sutin: 1.04, nho: 1.2 };
  const NAMES = { sutin: 'Sutin', nho: 'Nho' };
  const VDESC = { Zephyr: 'nữ · tươi sáng', Puck: 'nam · vui tươi', Charon: 'nam · rõ ràng', Kore: 'nữ · chắc', Fenrir: 'nam · hào hứng', Leda: 'nữ · trẻ trung', Orus: 'nam · chắc', Aoede: 'nữ · nhẹ nhàng',
    Callirrhoe: 'nữ · dễ chịu', Autonoe: 'nữ · tươi sáng', Enceladus: 'nam · thì thầm', Iapetus: 'nam · rõ', Umbriel: 'nam · dễ chịu', Algieba: 'nam · mượt', Despina: 'nữ · mượt', Erinome: 'nữ · rõ',
    Algenib: 'nam · khàn', Rasalgethi: 'nam · thông tin', Laomedeia: 'nữ · vui tươi', Achernar: 'nữ · mềm', Alnilam: 'nam · chắc', Schedar: 'nam · đều', Gacrux: 'nữ · trưởng thành',
    Pulcherrima: 'nữ · thẳng', Achird: 'nam · thân thiện', Zubenelgenubi: 'nam · thoải mái', Vindemiatrix: 'nữ · dịu', Sadachbia: 'nam · sôi nổi', Sadaltager: 'nam · hiểu biết', Sulafat: 'nữ · ấm' };
  const load = k => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) { return {}; } };
  const old = load('rl_settings_v2'); // giữ lại khóa và sao thưởng của bản trước
  const cfg = Object.assign({ key: '', chatModel: '', ttsModel: '', voices: {}, pitch: {}, sens: 1, sleep: true, stars: 0, memory: '', intro: {}, progress: {}, lastChar: 'sutin' },
    { key: old.key, stars: old.stars, memory: old.memory, intro: old.intro }, load(KEY));
  cfg.key = cfg.key || ''; cfg.stars = cfg.stars || 0; cfg.intro = cfg.intro || {}; cfg.progress = cfg.progress || {};
  cfg.voices = Object.assign({}, DEF_VOICES, cfg.voices || {}); cfg.pitch = Object.assign({}, DEF_PITCH, cfg.pitch || {}); cfg.ai = true;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* bộ nhớ bị chặn */ } };

  const wrap = $('#robotWrap'), robotEl = $('#robot'), boardEl = $('#boardInner'), heardEl = $('#heard'), capEl = $('#caption'), orb = $('#orb');
  let robot = null, charKey = null, runId = 0, started = false, busy = false, thinking = false, hearing = false;
  let lastAct = Date.now(), nudged = false, toastT = 0, capT = 0, deferredInstall = null, lastErrSpeak = 0, aiBackoffUntil = 0, wakeLog = [], lastHint = 0, lastTtsToast = 0;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const online = () => navigator.onLine !== false;
  const ready = () => AI.mode() !== 'none';
  const canTalk = () => ready() && online() && Date.now() >= aiBackoffUntil;
  let curMode = '', localP = null, noViToast = 0, songs = [], songsP = null;
  /* chế độ thiết bị (Brain + giọng/mic của thiết bị) chỉ nạp khi cần, để khởi động nhanh */
  function loadLocal() {
    if (window.Brain && window.Speech) return Promise.resolve(true);
    if (!localP) localP = ['offline-data.js', 'brain.js', 'speech.js'].reduce((p, src) => p.then(() => new Promise((res, rej) => { const e = document.createElement('script'); e.src = src; e.onload = res; e.onerror = rej; document.head.appendChild(e); })), Promise.resolve())
      .then(() => { wireSpeechMic(); return true; }).catch(() => { localP = null; return false; });
    return localP;
  }
  const micIsOn = () => curMode === 'local' ? !!(window.Speech && Speech.mic.want) : Voice.micOn();
  function wireSpeechMic() {
    Speech.mic.onState = st => { if (curMode === 'local') { refreshOrb(); } };
    Speech.mic.onInterim = t => setHeard(t);
    Speech.mic.onFinal = (t, alts) => {
      if (!started || busy || thinking) return;
      let best = t; if (alts && alts.length > 1) { const k = alts.find(a => detectName(a)); if (k) best = k; }
      onUser(best);
    };
    Speech.mic.onError = e => { if (e === 'denied') { document.body.classList.add('kb'); toast('Chưa được phép dùng micro. Hãy bấm ⌨️ để gõ chữ.', 5000); } else if (e === 'network') { document.body.classList.add('kb'); } };
  }
  async function syncMode() {
    if (!started) return;
    const m = canTalk() ? 'cloud' : 'local'; if (m === curMode) return; curMode = m;
    if (m === 'local') {
      Voice.micStop(); const ok = await loadLocal();
      if (ok && Speech.hasSTT) Speech.micStart(); else document.body.classList.add('kb');
      if (charKey) toast('Đang dùng chế độ thiết bị (không cần Internet).', 3500);
    } else { if (window.Speech) Speech.micStop(); await openMic(); }
    updateNet(); refreshOrb(); if (!charKey) showIdle();
  }

  /* ---------- giao diện ---------- */
  function toast(msg, ms) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms || 3400); }
  const EMO_RX = /^[\p{Extended_Pictographic}\s‍️⃣➕➖]+$/u;
  function esc(s) { return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
  function showBoard(text, emoji) {
    const parts = String(text || '').split('\n').map(s => s.trim()).filter(Boolean);
    let html = '', total = parts.join(' ').length;
    if (emoji && !parts.some(p => EMO_RX.test(p))) html += `<div class="em">${esc(emoji)}</div>`;
    parts.forEach((p, i) => {
      if (EMO_RX.test(p) && p.length <= 40) html += `<div class="em">${esc(p)}</div>`;
      else html += `<div class="tx${parts.length > 1 && p.length <= 16 && i <= 1 ? ' main' : ''}">${esc(p)}</div>`;
    });
    if (!html) html = `<div class="em">${emoji || '🙂'}</div>`;
    boardEl.className = total > 150 ? 'xs' : total > 80 ? 'sm' : '';
    boardEl.innerHTML = html;
  }
  function setCaption(t, keep) { clearTimeout(capT); capEl.textContent = t || ''; capEl.classList.toggle('on', !!t); if (t && !keep) capT = setTimeout(() => capEl.classList.remove('on'), 9000); }
  function setHeard(t) { heardEl.textContent = t ? '🗣️ ' + t : ''; heardEl.classList.toggle('on', !!t); }
  function showIdle() {
    if (!canTalk()) showBoard('📴\nĐang dùng giọng thiết bị\nGọi tên bạn robot nhé!\nSutin ơi · Nho ơi');
    else showBoard('👂\nGọi tên bạn robot nhé!\nSutin ơi · Nho ơi');
    $('#bench').classList.toggle('off', !!charKey); if (!charKey) setCaption('');
  }
  function updateNet() {
    const el = $('#net'), m = AI.mode();
    el.textContent = !online() ? '📴 Thiết bị' : m === 'none' ? '📴 Thiết bị (chưa có khóa)' : Date.now() < aiBackoffUntil ? '📴 Thiết bị (nghỉ lượt AI)' : m === 'proxy' ? '☁️ Gemini' : '🔑 Gemini';
    el.className = 'pill ' + (canTalk() ? 'on' : 'off');
  }
  function refreshOrb() {
    let cls = 'off', txt = '';
    if (!started) txt = 'Đang chuẩn bị micro…';
    else if (!micIsOn()) txt = 'Micro đang tắt – chạm vào nút xanh để bật, hoặc bấm ⌨️ để gõ';
    else if (busy) { cls = 'speak'; txt = (NAMES[charKey] || 'Robot') + ' đang nói…'; }
    else if (thinking) { cls = 'think'; txt = 'Mình đang suy nghĩ…'; }
    else if (hearing) { cls = 'hear'; txt = 'Mình đang nghe…'; }
    else { cls = 'listen'; txt = charKey ? 'Bạn cứ nói, mình đang nghe 👂' : 'Hãy gọi: Sutin ơi · Nho ơi'; }
    orb.className = cls; $('#orbTxt').textContent = txt;
  }
  function addStars(n) { cfg.stars += n; save(); $('#starN').textContent = cfg.stars; const p = $('#stars'); p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
  function buildQuick() {
    const q = $('#quick'); q.innerHTML = ''; if (!charKey) return;
    [['⏭ Tiếp tục', 'tiếp tục nhé'], ['💡 Gợi ý', 'cho mình gợi ý'], ['🔁 Nói lại', 'bạn nói lại nhé'], ['⏹ Dừng', 'dừng lại']].forEach(([label, cmd]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', () => onUser(cmd)); q.appendChild(b);
    });
  }

  /* ---------- robot ---------- */
  function mountRobot(key) {
    if (robot) robot.destroy();
    robot = Robot.create(robotEl, key);
    wrap.classList.remove('gone', 'out'); wrap.style.setProperty('--sc', robot.scale); void wrap.offsetWidth; wrap.classList.add('in');
    charKey = key; AI.resetHistory(); cfg.lastChar = key; if (window.Brain) Brain.setChar(key);
    document.querySelectorAll('#chars button').forEach(b => b.classList.toggle('on', b.dataset.k === key));
    document.title = NAMES[key] + ' – Lớp học Robot'; buildQuick();
  }
  function stopAll() {
    runId++; Voice.stopPlayback(); Music.stop(0.3); if (window.Speech) { Speech.cancel(); Speech.musicStop(); } Voice.gate(false); busy = false;
    if (robot) { robot.setTalking(false); robot.setMouth(null); robot.setSinging(false); }
  }
  async function summon(key, thenText) {
    stopAll(); const my = runId;
    if (robot && charKey && charKey !== key) { wrap.classList.remove('in'); wrap.classList.add('out'); await sleep(330); if (my !== runId) return; }
    $('#bench').classList.add('off'); mountRobot(key); Music.sfx('pop');
    const c = D.chars[key], first = !cfg.intro[key]; cfg.intro[key] = 1; save();
    lastAct = Date.now(); nudged = false; setHeard('');
    await play({ lines: [{ t: first ? c.intro : rnd(c.hello), e: 'excited', a: 'wave', b: `${NAMES[key]}\n${c.tag}`, em: '👋' }] }, my);
    if (thenText && my === runId) await ask(thenText);
  }
  async function leave(lineText) {
    if (!charKey) return; stopAll(); const my = runId;
    await play({ lines: [{ t: lineText || rnd(D.byes), e: 'happy', a: 'wave', b: '👋 Tạm biệt!' }] }, my);
    if (my !== runId) return;
    wrap.classList.remove('in'); wrap.classList.add('out'); await sleep(360); if (my !== runId) return;
    wrap.classList.add('gone'); if (robot) { robot.destroy(); robot = null; }
    charKey = null; AI.resetHistory(); if (window.Brain) { Brain.clearQuiz(); Brain.state.mode = null; }
    document.querySelectorAll('#chars button').forEach(b => b.classList.remove('on')); document.title = 'Lớp học Robot – Sutin, Nho';
    buildQuick(); showIdle(); setHeard(''); refreshOrb();
  }

  /* ---------- nói và hát ---------- */
  function cleanText(t) { return String(t || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ' ').replace(/[*_#`>~|]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function chunk(t, max) {
    const parts = t.match(/[^.!?…;]+[.!?…;]*/g) || [t]; const out = []; let cur = '';
    for (const p of parts) { if ((cur + p).length > max && cur) { out.push(cur.trim()); cur = p; } else cur += p; }
    if (cur.trim()) out.push(cur.trim()); return out;
  }
  /* tách câu dài; ghép từng cặp câu hát liền nhau để giảm số lượt gọi giọng */
  function expand(lines) {
    const out = [];
    lines.forEach(ln => {
      const t = cleanText(ln.t); if (!t) return;
      const prev = out[out.length - 1];
      if (ln.song && prev && prev.song && prev.pair === 1 && (prev.t + ' ' + t).length <= 150) { prev.t += '\n' + t; prev.pair = 2; return; }
      chunk(t, 120).forEach((c, i) => out.push(Object.assign({}, ln, { t: c, b: i ? undefined : ln.b, em: i ? undefined : ln.em, first: i === 0, pair: ln.song ? 1 : 0 })));
    });
    return out;
  }
  const ttsOpts = ln => ({ voice: cfg.voices[charKey] || DEF_VOICES[charKey], style: AI.styleFor(ln.e, ln.song, ln.lang, charKey) });
  const hasVoice = lang => !!(window.Speech && Speech.getVoices().some(v => v.lang.toLowerCase().startsWith(String(lang || 'vi-VN').slice(0, 2))));
  async function deviceSpeak(ln, text, my) {
    await loadLocal(); if (my !== runId) return;
    const c = (window.DATA_OFF && DATA_OFF.chars[charKey]) || { pitch: 1.2, rate: 1 };
    if (window.Speech && Speech.hasTTS && hasVoice(ln.lang)) await Speech.speak(text, { lang: ln.lang || 'vi-VN', pitch: c.pitch + (ln.pitchAdd || 0), rate: (ln.rate || 1) * c.rate });
    else {
      if (Date.now() - noViToast > 60000) { noViToast = Date.now(); toast('Thiết bị chưa có giọng tiếng Việt. Vào Cài đặt điện thoại → Văn bản thành giọng nói → tải tiếng Việt. Tạm thời robot hiện chữ.', 8000); }
      await sleep(Math.min(7000, 700 + text.length * 55));
    }
  }
  async function speakLine(ln, my) {
    const text = cleanText(ln.t); if (!text) return;
    let ok = false;
    if (canTalk()) {
      const buf = await Voice.getAudio(ln.t, ttsOpts(ln)); if (my !== runId) return;
      if (buf) { ok = true; await Voice.playBuffer(buf, cfg.pitch[charKey] || 1, v => robot && robot.setMouth(v)); }
    }
    if (!ok && my === runId) { robot && robot.setMouth(null); await deviceSpeak(ln, text, my); }
  }
  async function play(plan, myRun) {
    if (!plan || !plan.lines || !robot) return;
    const my = myRun || (stopAll(), runId); if (my !== runId) return;
    const lines = expand(plan.lines); if (!lines.length) return;
    busy = true; Voice.gate(true); robot.setListening(false); if (window.Speech && curMode === 'local') Speech.micPause(); refreshOrb();
    if (plan.stars) addStars(plan.stars);
    const song = plan.music || '';
    const pf = i => { if (canTalk() && lines[i]) Voice.getAudio(lines[i].t, ttsOpts(lines[i])); };
    pf(0); pf(1);
    if (song) { Music.start({ mood: song, bpm: plan.bpm }); Music.setLevel(0.5); robot.setSinging(true); await sleep(1500); }
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i]; if (my !== runId) return;
      pf(i + 2);
      if (song) { Music.setLevel(ln.song ? 0.3 : 0.16, 0.3); if (ln.song) { await Music.waitBar(2600); if (my !== runId) return; } }
      robot.setEmotion(ln.e || 'happy'); robot.setAction(ln.song && (!ln.a || ln.a === 'idle') ? 'sing' : (ln.a || 'idle'));
      if (plan.legacy || ln.b || ln.em) { if (ln.first !== false || plan.legacy) showBoard(ln.b || (plan.legacy ? ln.t : ''), ln.em); }
      if (ln.sfx && window.Speech) try { Speech.sfx(ln.sfx); } catch (e) { /* bỏ qua */ }
      if (ln.music === 'stop' && window.Speech) { Speech.musicStop(); robot.setSinging(false); } else if (ln.music && typeof ln.music === 'object' && window.Speech) { try { Speech.musicStart(ln.music); } catch (e) { /* bỏ qua */ } robot.setSinging(true); }
      setCaption(ln.t.replace(/\n/g, ' · '), true);
      robot.setTalking(true);
      await speakLine(ln, my); if (my !== runId) return;
      robot.setTalking(false); robot.setMouth(null);
      await sleep(ln.song ? 40 : 140);
    }
    if (my !== runId) return;
    if (song) { Music.setLevel(0.45, 0.4); await sleep(2200); if (my !== runId) return; Music.stop(1.4); robot.setSinging(false); }
    if (window.Speech) Speech.musicStop();
    robot.setTalking(false); robot.setMouth(null); robot.setSinging(false); robot.setAction('idle'); robot.setEmotion(window.Brain && Brain.state.quiz ? 'thinking' : 'happy');
    busy = false; Voice.gate(false); if (window.Speech && curMode === 'local') Speech.micResume(); lastAct = Date.now(); nudged = false;
    clearTimeout(capT); capT = setTimeout(() => capEl.classList.remove('on'), 4000);
    robot.setListening(micIsOn()); buildQuick(); refreshOrb();
    if (plan.after) plan.after();
  }

  /* ---------- hiểu và trả lời ---------- */
  function toPlan(r) {
    const lines = r.L.map((l, i) => ({ t: l.t, lang: l.l === 'en' ? 'en-US' : 'vi-VN', e: l.s ? 'singing' : l.e, a: l.a, song: l.s, b: i === 0 ? r.b : undefined, em: i === 0 ? r.em : undefined }));
    const sings = lines.some(l => l.song);
    return { lines, stars: r.st ? 1 : 0, music: sings ? (r.mu || 'vui') : '', bpm: r.bpm, after: r.bye ? () => leave() : null };
  }
  function markFail(e) {
    const now = Date.now();
    if (e && e.status === 429) { aiBackoffUntil = Math.max(aiBackoffUntil, AI.st.cool.chat, now + 30000); toast('Đã hết lượt miễn phí tạm thời của Google. Robot chuyển sang giọng thiết bị.', 5000); }
    else if (e && (e.status === 401 || e.status === 403)) { aiBackoffUntil = now + 60000; toast('Khóa API không hợp lệ hoặc chưa được phép. Bấm ⚙️ → “Kiểm tra AI và giọng”.', 7000); }
    else if (e && e.name === 'AbortError') { aiBackoffUntil = now + 25000; toast('Mạng yếu, robot tạm dùng chế độ thiết bị.', 4000); }
    else aiBackoffUntil = now + 10000;
    updateNet(); syncMode();
  }
  async function localAnswer(text) {
    if (!charKey || !text) return false;
    if (!(await loadLocal())) { toast('Chưa nạp được dữ liệu thiết bị. Hãy mở app một lần khi có Internet.', 5000); return false; }
    Brain.setChar(charKey); let plan = null;
    try { plan = await Brain.handle(text); } catch (e) { console.error(e); }
    if (plan) { play(Object.assign(plan, { legacy: true })); return true; }
    return false;
  }
  function explainError(e) {
    const now = Date.now(); markFail(e);
    if (charKey && now - lastErrSpeak > 25000) { lastErrSpeak = now; play({ lines: [{ t: 'Mình chưa nghe rõ, bạn nói lại giúp mình nhé!', e: 'sad', a: 'idle' }] }); }
  }
  function applyResult(r) {
    if (!r || !r.ok) return;
    if (r.h) setHeard(r.h);
    lastAct = Date.now(); nudged = false;
    if (r.call && r.call !== charKey) { summon(r.call, r.req && r.req.length >= 3 ? r.req : null); return; }
    if (!charKey) { if (Date.now() - lastHint > 8000 && r.h) { lastHint = Date.now(); toast('Hãy gọi tên bạn robot trước nhé: “Sutin ơi” hoặc “Nho ơi”', 3800); } return; }
    if (r.mem) { cfg.memory = r.mem; }
    if (r.les) { const k = r.tp || 'chat'; cfg.progress[k] = (cfg.progress[k] || []).filter(x => x !== r.les).concat(r.les).slice(-5); }
    if (r.mem || r.les) save();
    if (!r.L.length) { if (r.bye) leave(); return; }
    play(toPlan(r));
  }
  async function askAI(payload) {
    if (!canTalk()) { if (payload.text) { syncMode(); await localAnswer(payload.text); } return; }
    thinking = true; refreshOrb(); if (robot && charKey) { robot.setEmotion('thinking'); robot.setAction('think'); }
    try { applyResult(await AI.converse(Object.assign({ char: charKey, memory: cfg.memory, progress: cfg.progress, wake: !charKey }, payload))); }
    catch (e) {
      console.warn('AI lỗi', e); if (robot && charKey) robot.setAction('idle');
      markFail(e); thinking = false;
      if (payload.text && charKey) await localAnswer(payload.text); else if (payload.audio && charKey) toast('Mình chưa nghe rõ, bạn nói lại nhé!', 3000);
    }
    finally { thinking = false; refreshOrb(); }
  }
  const ask = text => askAI({ text });
  function onUtter(u) {
    if (!started || busy || thinking || u.ms < 450) return;
    if (!charKey) { // chưa có robot: giới hạn số lần hỏi Google khi lớp ồn
      const now = Date.now(); wakeLog = wakeLog.filter(t => now - t < 60000);
      if (u.voicedMs < 420 || wakeLog.length >= 14 || (wakeLog.length && now - wakeLog[wakeLog.length - 1] < 1800)) return;
      wakeLog.push(now);
    }
    askAI({ audio: AI.bytesToB64(new Uint8Array(u.wav)) });
  }
  function detectName(text) {
    const n = String(text).toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (/\b(sutin|su tin|xu tin|su ting|sut tin|so tin)\b/.test(n)) return 'sutin';
    if (/^nho$|^nho\s+(oi|a|nay|giup|hat|ke|day|do|cho)\b|\bnho\s+(oi|a|nay|dau|co o day)\b|\b(ban|robot|be|em)\s+nho\b/.test(n)) return 'nho';
    return null;
  }
  async function onUser(text) {
    text = String(text || '').trim(); if (!text || !started) return;
    setHeard(text); lastAct = Date.now();
    const ch = detectName(text);
    if (ch && ch !== charKey) { const rest = text.replace(/\b(sutin|nho)\b\s*(ơi|à)?/i, '').trim(); summon(ch, rest.length > 2 ? text : null); return; }
    if (thinking) return;
    const sg = await findSong(text); if (sg) { playSong(sg); return; }
    stopAll(); ask(text);
  }
  function runMode(id) {
    const m = D.modes.find(x => x.id === id); if (!m) return;
    if (!charKey) { summon(cfg.lastChar || 'sutin', m.say); return; }
    if (id === 'hat') { findSong('hát', true).then(sg => { if (sg) playSong(sg); else { stopAll(); setHeard(m.say); ask(m.say); } }); return; }
    stopAll(); setHeard(m.say); ask(m.say);
  }

  /* ---------- bài hát có sẵn: phát file nhạc, robot nhép miệng theo âm thanh ---------- */
  const norm = t => String(t).toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  function loadSongs() {
    if (!songsP) songsP = fetch('songs/list.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).then(a => { songs = Array.isArray(a) ? a.filter(x => x && x.file && x.title) : []; return songs; }).catch(() => { songs = []; return songs; });
    return songsP;
  }
  async function findSong(text, any) {
    const list = await loadSongs(); if (!list.length) return null;
    const n = norm(text); if (!any && !/\b(hat|ca|nghe|mo|bat)\b/.test(n)) return null;
    const hit = list.find(s => [s.title].concat(s.keys || []).some(k => k && n.includes(norm(k))));
    if (hit) return hit;
    return any || /\b(mot bai|bai khac|bai nao|bai bat ky)\b/.test(n) ? list[Math.floor(Math.random() * list.length)] : null;
  }
  async function playSong(sg) {
    if (!charKey || !robot) return; stopAll(); const my = runId;
    busy = true; Voice.gate(true); robot.setListening(false); if (window.Speech && curMode === 'local') Speech.micPause(); refreshOrb();
    showBoard('🎵\n' + sg.title, '🎤'); setCaption('Đang tải bài hát…', true); robot.setEmotion('happy'); robot.setAction('sing');
    let buf = null;
    try { const r = await fetch('songs/' + encodeURI(sg.file)); if (r.ok) buf = await Voice.decode(await r.arrayBuffer()); } catch (e) { /* bỏ qua */ }
    if (my !== runId) return;
    if (!buf) { toast('Chưa tải được bài hát. Cần có Internet ở lần đầu tiên.', 4500); busy = false; Voice.gate(false); robot.setAction('idle'); setCaption(''); refreshOrb(); return; }
    robot.setSinging(true); robot.setTalking(true); const t0 = performance.now(), ly = sg.lyrics || []; let li = -1;
    const tm = setInterval(() => { const sec = (performance.now() - t0) / 1000; let k = -1; for (let i = 0; i < ly.length; i++) if (ly[i][0] <= sec) k = i; if (k !== li) { li = k; setCaption(k >= 0 ? ly[k][1] : '🎵 ' + sg.title, true); } }, 200);
    if (!ly.length) setCaption('🎵 ' + sg.title, true);
    await Voice.playBuffer(buf, 1, v => robot && robot.setMouth(Math.min(1, v * 1.15)));
    clearInterval(tm); if (my !== runId) return;
    robot.setTalking(false); robot.setMouth(null); robot.setSinging(false); robot.setAction('wave'); addStars(1);
    busy = false; Voice.gate(false); lastAct = Date.now(); nudged = false; if (window.Speech && curMode === 'local') Speech.micResume();
    robot.setListening(micIsOn()); setCaption('Bạn thấy bài hát hay không? 😊'); refreshOrb();
  }

  /* ---------- micro ---------- */
  async function openMic() {
    try { await Voice.micStart(); return true; }
    catch (e) {
      console.warn('micro', e); document.body.classList.add('kb');
      toast(e && e.name === 'NotAllowedError' ? 'Chưa được phép dùng micro. Hãy cho phép micro cho trang này, hoặc bấm ⌨️ để gõ chữ.' : 'Không mở được micro. Bạn có thể gõ chữ bằng nút ⌨️.', 6000);
      return false;
    }
  }
  Voice.on({ state: s => { hearing = s === 'hearing'; refreshOrb(); }, level: v => orb.style.setProperty('--lv', v.toFixed(2)), utter: onUtter });

  /* ---------- ảnh nền lớp học: ảnh mặc định bg.jpg hoặc ảnh riêng lưu trên máy ---------- */
  const room = $('.room'), bgEl = $('#bgPhoto');
  function setBg(url) { if (url) { bgEl.style.backgroundImage = `url("${url}")`; room.classList.add('has-bg'); } else { room.classList.remove('has-bg'); bgEl.style.backgroundImage = ''; } }
  function applyBg() {
    let mode = cfg.bg || 'default';
    if (mode === 'none') return setBg('');
    if (mode === 'custom') { let d = ''; try { d = localStorage.getItem('rl_bg_img') || ''; } catch (e) { /* bỏ qua */ } if (d) return setBg(d); mode = 'default'; }
    const im = new Image(); im.onload = () => setBg('bg.jpg'); im.onerror = () => setBg(''); im.src = 'bg.jpg';
  }
  function pickBg(file) {
    if (!file) return; const fr = new FileReader();
    fr.onload = () => { const im = new Image(); im.onload = () => {
      const k = Math.min(1, 1100 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const url = c.toDataURL('image/jpeg', .8);
      try { localStorage.setItem('rl_bg_img', url); cfg.bg = 'custom'; save(); applyBg(); toast('Đã đặt ảnh nền.', 2500); } catch (e) { toast('Ảnh quá lớn để lưu trên máy này. Hãy chọn ảnh nhỏ hơn.', 4500); }
    }; im.onerror = () => toast('Không đọc được ảnh này.', 3500); im.src = fr.result; };
    fr.readAsDataURL(file);
  }
  /* ---------- khởi động ---------- */
  function showSplash(msg) { if (msg) $('#startSub').textContent = msg; $('#start').classList.remove('hidden'); }
  let beginP = null;
  function begin(gesture) {
    if (started) return Promise.resolve();
    if (!beginP) beginP = beginOnce(gesture).finally(() => { beginP = null; });
    else if (gesture) beginP = beginP.then(() => (started ? null : beginOnce(true))).finally(() => { beginP = null; });
    return beginP;
  }
  async function beginOnce(gesture) {
    if (started) return;
    if (gesture) await Voice.unlock();
    const micOk = await openMic();
    if (!micOk && !gesture) { showSplash('Chạm vào màn hình để bật micro và loa.'); return; }
    if (!Voice.isRunning() && micOk && !gesture) { showSplash('Chạm vào màn hình một lần để mở loa. Sau đó chỉ cần gọi tên robot.'); return; }
    started = true; $('#start').classList.add('hidden'); curMode = 'cloud'; syncMode(); refreshOrb(); showIdle(); loadSongs();
  }
  function bindFirstTap() {
    const h = e => { if (started) { window.removeEventListener('pointerdown', h, true); window.removeEventListener('keydown', h, true); return; } if (e.target.closest && e.target.closest('#settings,#btnSet,#btnKb')) return; begin(true); };
    window.addEventListener('pointerdown', h, true); window.addEventListener('keydown', h, true);
  }

  function fillSettings() {
    const opts = AI.VOICES.map(v => `<option value="${v}">${v} (${VDESC[v] || ''})</option>`).join('');
    ['sutin', 'nho'].forEach(k => {
      const n = NAMES[k], s = $('#v' + n); s.innerHTML = opts; s.value = cfg.voices[k];
      $('#p' + n).value = cfg.pitch[k]; $('#p' + n + 'V').textContent = Number(cfg.pitch[k]).toFixed(2);
    });
    $('#sKey').value = cfg.key; $('#sChat').value = cfg.chatModel; $('#sTts').value = cfg.ttsModel;
    $('#sSens').value = cfg.sens; $('#sSensV').textContent = Number(cfg.sens).toFixed(1); $('#sSleep').checked = cfg.sleep;
    const m = AI.mode();
    $('#aiStatus').textContent = (m === 'proxy' ? '☁️ Đang dùng Google Gemini qua máy chủ Netlify của bạn (khóa được giấu an toàn).' : m === 'key' ? '🔑 Đang dùng Google Gemini bằng khóa cá nhân trên máy này.' : '⚠️ Chưa có khóa API: robot đang dùng chế độ thiết bị. Cài GEMINI_API_KEY trên Netlify (rồi Deploy lại) hoặc dán khóa bên dưới.') + (AI.st.lastError ? '  ⚠️ ' + AI.st.lastError : '');
  }
  async function reDetect() { await AI.detect(cfg); updateNet(); fillSettings(); refreshOrb(); if (!charKey) showIdle(); if (!started) begin(false); syncMode(); }
  function bindSettings() {
    $('#btnSet').addEventListener('click', () => { fillSettings(); $('#settings').classList.remove('hidden'); });
    $('#btnClose').addEventListener('click', () => $('#settings').classList.add('hidden'));
    $('#settings').addEventListener('click', e => { if (e.target.id === 'settings') $('#settings').classList.add('hidden'); });
    $('#btnKb').addEventListener('click', () => document.body.classList.toggle('kb'));
    const bind = (id, k, kind, after) => $(id).addEventListener('change', e => { cfg[k] = kind === 'bool' ? e.target.checked : e.target.value.trim(); save(); after && after(); });
    bind('#sKey', 'key', null, reDetect); bind('#sChat', 'chatModel', null, reDetect); bind('#sTts', 'ttsModel', null, reDetect); bind('#sSleep', 'sleep', 'bool');
    $('#sSens').addEventListener('input', e => { cfg.sens = parseFloat(e.target.value); Voice.V.sens = cfg.sens; $('#sSensV').textContent = cfg.sens.toFixed(1); save(); });
    ['sutin', 'nho'].forEach(k => {
      const n = NAMES[k];
      $('#v' + n).addEventListener('change', e => { cfg.voices[k] = e.target.value; save(); });
      $('#p' + n).addEventListener('input', e => { cfg.pitch[k] = parseFloat(e.target.value); $('#p' + n + 'V').textContent = cfg.pitch[k].toFixed(2); save(); });
    });
    document.querySelectorAll('.vrow button').forEach(b => b.addEventListener('click', async () => {
      const k = b.dataset.t; await Voice.unlock(); Voice.stopPlayback(); b.disabled = true;
      try {
        const txt = { sutin: 'Xin chào, mình là Sutin, học sinh lớp sáu. Hôm nay mình cùng học nhé!', nho: 'Chào bạn ơi, mình là Nho. Mình thích hát và đố vui lắm!' }[k];
        const buf = await Voice.getAudio(txt, { voice: cfg.voices[k], style: AI.styleFor('happy', false, 'vi-VN', k) });
        if (buf) await Voice.playBuffer(buf, cfg.pitch[k] || 1); else toast(AI.st.lastError || 'Chưa có giọng Gemini. Bấm “Kiểm tra AI và giọng” để biết lý do.', 5000);
      } finally { b.disabled = false; fillSettings(); }
    }));
    $('#btnDiag').addEventListener('click', async () => {
      const box = $('#diag'), btn = $('#btnDiag'); box.classList.remove('hidden'); box.textContent = 'Đang kiểm tra…'; btn.disabled = true; await Voice.unlock();
      try {
        await AI.detect(cfg); const r = await AI.diagnose();
        box.textContent = r.rows.map(x => (x.ok ? '✅ ' : '❌ ') + x.n + '\n    ' + x.d).join('\n');
        if (r.wav) { box.textContent += '\n🔊 Đang phát thử giọng…'; const buf = await Voice.decode(r.wav); await Voice.playBuffer(buf, cfg.pitch.nho || 1); }
      } catch (e) { box.textContent += '\n❌ ' + (e.message || e); } finally { btn.disabled = false; updateNet(); fillSettings(); }
    });
    $('#bgPick').addEventListener('click', () => $('#bgFile').click());
    $('#bgFile').addEventListener('change', e => { pickBg(e.target.files[0]); e.target.value = ''; });
    $('#bgDef').addEventListener('click', () => { cfg.bg = 'default'; save(); applyBg(); });
    $('#bgOff').addEventListener('click', () => { cfg.bg = 'none'; save(); applyBg(); });
    $('#btnInstall').addEventListener('click', async () => { if (deferredInstall) { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; $('#btnInstall').classList.add('hidden'); } });
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; $('#btnInstall').classList.remove('hidden'); });
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    $('#iosHint').textContent = ios ? 'iPhone/iPad: bấm Chia sẻ trong Safari rồi chọn “Thêm vào Màn hình chính”.' : 'Cài app: menu của Chrome/Edge → “Cài đặt ứng dụng”.';
    window.addEventListener('online', () => { aiBackoffUntil = 0; reDetect(); }); window.addEventListener('offline', () => { updateNet(); refreshOrb(); if (!charKey) showIdle(); });
  }
  function bindParallax() {
    let tx = 0, ty = 0, cx = 0, cy = 0;
    window.addEventListener('pointermove', e => {
      const r = wrap.getBoundingClientRect(); if (!r.width) return;
      const nx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2), ny = (e.clientY - (r.top + r.height * .3)) / (window.innerHeight / 2);
      tx = Math.max(-1, Math.min(1, nx)); ty = Math.max(-1, Math.min(1, ny)); robot && robot.look(nx, ny);
    }, { passive: true });
    window.addEventListener('deviceorientation', e => { if (e.gamma == null) return; tx = Math.max(-1, Math.min(1, e.gamma / 30)); ty = Math.max(-1, Math.min(1, (e.beta - 50) / 40)); }, { passive: true });
    (function loop() { cx += (tx - cx) * .08; cy += (ty - cy) * .08; wrap.style.setProperty('--ry', (cx * 11).toFixed(2) + 'deg'); wrap.style.setProperty('--rx', (-cy * 5).toFixed(2) + 'deg'); requestAnimationFrame(loop); })();
  }
  function build() {
    const pick = $('#pick'), chars = $('#chars'), modes = $('#modes'), bench = $('#bench');
    ['sutin', 'nho'].forEach(k => {
      const c = D.chars[k];
      const b = document.createElement('button'); b.type = 'button'; b.innerHTML = Robot.thumb(k) + `<b>${c.name}</b><small>${c.gender} · ${c.age} tuổi</small>`;
      b.addEventListener('click', async e => { e.stopPropagation(); await begin(true); if (started) summon(k); }); pick.appendChild(b);
      const t = document.createElement('button'); t.type = 'button'; t.dataset.k = k; t.textContent = c.name; t.addEventListener('click', () => { if (started && k !== charKey) summon(k); }); chars.appendChild(t);
      const s = document.createElement('div'); s.className = 'seat'; s.innerHTML = Robot.thumb(k).replace(/id="t-/g, 'id="b-').replace(/url\(#t-/g, 'url(#b-').replace(/(href|clip-path)="?#t-/g, '$1="#b-');
      s.addEventListener('click', () => { if (started) summon(k); }); bench.appendChild(s);
    });
    D.modes.forEach(m => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = m.id; b.setAttribute('role', 'listitem'); b.innerHTML = `<span>${m.icon}</span>${m.label}`; b.addEventListener('click', () => runMode(m.id)); modes.appendChild(b); });
    $('#starN').textContent = cfg.stars;
  }

  $('#form').addEventListener('submit', e => { e.preventDefault(); const v = $('#txt').value; $('#txt').value = ''; onUser(v); });
  $('#mic').addEventListener('click', async () => { if (micIsOn()) { Voice.micStop(); if (window.Speech) Speech.micStop(); refreshOrb(); } else { await Voice.unlock(); await begin(true); if (curMode === 'local' && window.Speech && Speech.hasSTT) Speech.micStart(); else await openMic(); refreshOrb(); } });
  orb.addEventListener('click', async () => { if (curMode === 'local') return; if (!Voice.micOn()) { await Voice.unlock(); await openMic(); refreshOrb(); } });
  $('#btnGo').addEventListener('click', () => begin(true));
  wrap.addEventListener('click', () => { if (busy) { stopAll(); robot && robot.setEmotion('happy'); refreshOrb(); } });
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) { stopAll(); Voice.micStop(); if (window.Speech) Speech.micStop(); refreshOrb(); }
    else if (started) { if (curMode === 'local') { if (window.Speech && Speech.hasSTT) Speech.micStart(); } else { try { await Voice.unlock(); await Voice.micStart(); } catch (e) { /* chờ người dùng chạm */ } } refreshOrb(); }
  });
  setInterval(() => {
    syncMode();
    if (!started || !charKey || busy || thinking || !cfg.sleep) return;
    const idle = Date.now() - lastAct;
    if (idle > 150000) leave();
    else if (idle > 55000 && !nudged && canTalk()) { nudged = true; play({ lines: [{ t: rnd(D.nudges), e: 'happy', a: 'wave' }] }); }
  }, 5000);

  async function boot() {
    Voice.V.sens = cfg.sens; build(); applyBg(); bindSettings(); bindParallax(); showIdle(); refreshOrb(); bindFirstTap();
    await AI.detect(cfg); updateNet(); showIdle(); refreshOrb();
    if (!ready()) toast('Chưa có khóa Google: robot dùng giọng thiết bị. Bấm ⚙️ để thêm khóa.', 6000);
    begin(false);
  }
  boot();
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});

  window.__app = { onUser, summon, begin, leave, stopAll, play, state: () => ({ charKey, started, busy, thinking, mode: AI.mode(), stars: cfg.stars, caption: capEl.textContent, orb: orb.className, mic: micIsOn(), local: curMode === 'local', audio: Voice.isRunning(), music: Music.isPlaying() }), get robot() { return robot; }, cfg };
})();
