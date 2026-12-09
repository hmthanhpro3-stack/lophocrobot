/* Bộ não: hiểu câu nói, chạy bài học offline, và gọi AI online (nếu bật) */
window.Brain = (function () {
  const D = window.DATA_OFF;
  const B = {
    mode: null, quiz: null, last: [], hist: [], char: 'sutin', streak: 0, mathLevelUp: 0, seenEng: [],
    queues: {}, cfg: { on: true, provider: 'pollinations', key: '', model: '', url: '' }
  };

  /* ---------- tiện ích ---------- */
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  function norm(s) {
    return String(s || '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9+*/\- ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  const has = (n, k) => (' ' + n + ' ').indexOf(' ' + k + ' ') >= 0;
  function L(t, e, a, extra) { return Object.assign({ t: t, e: e || 'neutral', a: a || 'idle' }, extra || {}); }
  function C() { return D.chars[B.char]; }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function pickQ(key, arr) {
    let q = B.queues[key];
    if (!q || !q.length) { q = shuffle(arr.map((_, i) => i)); if (B.queues[key + '_last'] === q[0] && q.length > 1) q.push(q.shift()); }
    const i = q.shift(); B.queues[key] = q; B.queues[key + '_last'] = i; return arr[i];
  }
  function sim(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const m = a.length, n = b.length; const dp = [];
    for (let i = 0; i <= m; i++) { dp[i] = [i]; }
    for (let j = 1; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return 1 - dp[m][n] / Math.max(m, n);
  }

  /* ---------- đọc số tiếng Việt ---------- */
  const NUMW = { khong: 0, mot: 1, hai: 2, ba: 3, bon: 4, tu: 4, nam: 5, lam: 5, sau: 6, bay: 7, tam: 8, chin: 9 };
  function wordsToNum(tokens) {
    if (!tokens.length) return null;
    let total = 0, cur = 0, any = false;
    for (const w of tokens) {
      if (/^\d+$/.test(w)) { cur = parseInt(w, 10); any = true; }
      else if (w in NUMW) { cur = NUMW[w]; any = true; }
      else if (w === 'muoi') { if (cur > 0) { total += cur * 10; cur = 0; } else total += 10; any = true; }
      else if (w === 'tram') { total += (cur || 1) * 100; cur = 0; any = true; }
      else if (w === 'linh' || w === 'le') { /* bỏ qua */ }
      else return null;
    }
    return any ? total + cur : null;
  }
  function extractNumber(n) {
    const t = n.split(' ').filter(Boolean);
    for (let i = 0; i < t.length; i++) for (let j = t.length; j > i; j--) {
      const v = wordsToNum(t.slice(i, j)); if (v !== null) return v;
    }
    return null;
  }
  const OPW = { cong: '+', tru: '-', nhan: '*', chia: '/' };
  function parseMath(n) {
    const s = n.replace(/\+/g, ' cong ').replace(/\*/g, ' nhan ').replace(/\//g, ' chia ')
      .replace(/(\d)\s*-\s*(\d)/g, '$1 tru $2').replace(/\bx\b/g, ' nhan ');
    const toks = s.split(' ').filter(Boolean);
    const nums = [], ops = []; let buf = [];
    const flush = () => { if (buf.length) { const v = wordsToNum(buf); if (v !== null) nums.push(v); else nums.push(NaN); buf = []; } };
    for (const w of toks) {
      if (OPW[w]) { flush(); ops.push(OPW[w]); }
      else if (/^\d+$/.test(w) || w in NUMW || w === 'muoi' || w === 'tram' || w === 'linh' || w === 'le') buf.push(w);
      else flush();
    }
    flush();
    if (!ops.length || nums.length !== ops.length + 1 || nums.some(isNaN)) return null;
    let N = nums.slice(), O = ops.slice();
    for (let i = 0; i < O.length;) {
      if (O[i] === '*' || O[i] === '/') {
        if (O[i] === '/' && N[i + 1] === 0) return { err: 'zero' };
        const v = O[i] === '*' ? N[i] * N[i + 1] : N[i] / N[i + 1];
        N.splice(i, 2, v); O.splice(i, 1);
      } else i++;
    }
    let r = N[0]; for (let i = 0; i < O.length; i++) r = O[i] === '+' ? r + N[i + 1] : r - N[i + 1];
    const words = { '+': 'cộng', '-': 'trừ', '*': 'nhân', '/': 'chia' };
    let text = String(nums[0]); for (let i = 0; i < ops.length; i++) text += ' ' + words[ops[i]] + ' ' + nums[i + 1];
    return { text, result: Math.round(r * 100) / 100 };
  }

  /* ---------- sinh bài toán theo độ tuổi ---------- */
  function genMath() {
    const lv = Math.min(4, C().level + Math.floor(B.mathLevelUp / 4));
    const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    let a, b, op, ans, em = '';
    if (lv === 1) {
      if (Math.random() < .65) { a = r(1, 5); b = r(1, 5); op = '+'; ans = a + b; }
      else { a = r(3, 9); b = r(1, a - 1); op = '-'; ans = a - b; }
      const f = rnd(['🍎', '⭐', '🐥', '🎈', '🍓']);
      em = op === '+' ? f.repeat(a) + '  ➕  ' + f.repeat(b) : f.repeat(a) + '  ➖  ' + f.repeat(b);
    } else if (lv === 2) {
      if (Math.random() < .55) { a = r(3, 14); b = r(1, 20 - a); op = '+'; ans = a + b; }
      else { a = r(8, 20); b = r(1, a - 1); op = '-'; ans = a - b; }
    } else if (lv === 3) {
      const k = Math.random();
      if (k < .4) { a = r(10, 60); b = r(5, 39); op = '+'; ans = a + b; }
      else if (k < .7) { a = r(20, 99); b = r(5, a - 1); op = '-'; ans = a - b; }
      else { a = r(2, 9); b = r(2, 9); op = '*'; ans = a * b; }
    } else {
      const k = Math.random();
      if (k < .35) { a = r(2, 12); b = r(2, 12); op = '*'; ans = a * b; }
      else if (k < .65) { b = r(2, 9); ans = r(2, 12); a = b * ans; op = '/'; }
      else if (k < .85) { a = r(100, 500); b = r(20, 300); op = '+'; ans = a + b; }
      else { a = r(150, 900); b = r(20, a - 1); op = '-'; ans = a - b; }
    }
    const w = { '+': 'cộng', '-': 'trừ', '*': 'nhân', '/': 'chia' }[op];
    const sym = { '+': '+', '-': '−', '*': '×', '/': ':' }[op];
    return { q: `${a} ${w} ${b} bằng mấy?`, board: em ? `${em}\n${a} ${sym} ${b} = ?` : `${a} ${sym} ${b} = ?`, ans };
  }

  /* ---------- bài học theo chế độ ---------- */
  function ask(q, quiz, board, emoji) {
    B.quiz = Object.assign({ tries: 0 }, quiz);
    return L(q, 'thinking', 'think', { b: board || q, em: emoji, ask: true, lang: quiz.speakLang });
  }

  function nextHat() {
    const s = pickQ('song', D.songs); B.mode = 'hat'; B.quiz = null;
    const lines = [L(`${C().name} hát bài "${s.title}" nhé! Bạn vỗ tay theo mình nha!`, 'excited', 'clap', { b: `🎵 ${s.title} 🎵` })];
    s.lines.forEach((t, i) => lines.push(L(t, 'singing', i % 2 ? 'dance' : 'sing', { song: true, rate: .86, pitchAdd: .12, b: '🎶\n' + t, em: '🎵', music: i === 0 ? s : null })));
    lines.push(L('Hay quá! Bạn có thích bài hát này không? Muốn nghe bài khác thì bấm tiếp theo nhé!', 'happy', 'clap', { music: 'stop', b: '👏 Bạn thích không?' }));
    return lines;
  }

  function nextAnh() {
    B.mode = 'anh';
    const lines = [];
    // ôn lại từ đã học
    if (B.seenEng.length >= 3 && Math.random() < .4) {
      const it = rnd(B.seenEng.slice(-6));
      lines.push(ask(`Ôn bài nào! ${it.vi}, tiếng Anh nói thế nào?`, { kind: 'text', accept: [norm(it.en)], ans: it.en, lang: 'en-US', ansText: it.en }, `${it.e}\n${it.vi}\n= ?`, it.e));
      return lines;
    }
    const it = pickQ('eng', D.english);
    B.seenEng.push(it);
    lines.push(L(`${it.vi}, trong tiếng Anh là:`, 'happy', 'point', { b: `${it.e}\n${it.vi}` }));
    lines.push(L(it.en, 'excited', 'nod', { lang: 'en-US', rate: .8, b: `${it.e}\n${it.en}\n(đọc: ${it.say})` }));
    lines.push(L(it.en, 'happy', 'nod', { lang: 'en-US', rate: .7, b: `${it.e}\n${it.en}\n(đọc: ${it.say})` }));
    lines.push(ask('Bạn đọc theo mình nhé!', { kind: 'repeat', target: norm(it.en), lang: 'en-US', ansText: it.en }, `${it.e}  ${it.en}\n(đọc: ${it.say})\n🎤 Bạn đọc theo nhé!`, it.e));
    return lines;
  }

  function nextToan() {
    B.mode = 'toan';
    const m = genMath();
    return [ask(m.q, { kind: 'num', ans: m.ans, ansText: String(m.ans) }, m.board, '🧮')];
  }

  function nextViet() {
    B.mode = 'viet';
    const k = Math.random();
    if (k < .3) {
      const a = pickQ('alpha', D.alphabet);
      return [L(`Chữ ${a[0]}, như trong từ: ${a[1]}.`, 'happy', 'point', { b: `${a[2]}\n${a[0].toUpperCase()}  ${a[0]}\n${a[1]}` }), L('Bạn đọc to chữ này nhé!', 'excited', 'nod', { b: `${a[0].toUpperCase()}  ${a[0]}` })];
    }
    if (k < .55) {
      const p = pickQ('prov', D.proverbs);
      return [L(`Mình đọc câu tục ngữ nhé: ${p.t}`, 'thinking', 'point', { b: '📜 ' + p.t }), L(`Nghĩa là: ${p.m}`, 'happy', 'nod', { b: '💡 ' + p.m })];
    }
    if (k < .85) {
      const q = pickQ('anto', D.antonyms);
      return [ask(q.q, { kind: 'text', accept: q.a, ans: q.ans, ansText: q.ans }, q.q, '🔤')];
    }
    const s = pickQ('spell', D.spelling);
    return [L(`Mình tập đọc nhé: ${s.w}. Đây là ${s.n}.`, 'happy', 'point', { b: '✏️ ' + s.w }), L('Bạn đọc theo mình nào!', 'excited', 'nod', { b: '✏️ ' + s.w })];
  }

  function lesson(key, arr, modeId, title, emojiDefault) {
    B.mode = modeId;
    const it = pickQ(key, arr);
    const lines = it.say.map((t, i) => L(t, i ? 'happy' : 'excited', 'point', { b: `${it.e}\n${t}`, em: it.e }));
    lines.push(ask(it.q, { kind: 'text', accept: it.a, ans: it.ans, ansText: it.ans }, `${it.e}\n❓ ${it.q}`, it.e));
    return lines;
  }
  const nextKhoa = () => lesson('khoa', D.science, 'khoa');
  const nextTin = () => lesson('tin', D.itlessons, 'tin');
  const nextCN = () => lesson('cn', D.techlessons, 'congnghe');
  const nextNguoi = () => lesson('nguoi', D.values, 'nguoi');

  function nextDoVui() {
    B.mode = 'dovui';
    const r = pickQ('riddle', D.riddles);
    return [ask(r.q, { kind: 'text', accept: r.a, ans: r.ans, ansText: r.ans }, `${r.e}\n❓ ${r.q}`, r.e)];
  }

  function nextKe() {
    B.mode = 'ke'; B.quiz = null;
    const s = pickQ('story', D.stories);
    const lines = [L(`${C().name} kể chuyện "${s.title}" nhé. Bạn ngồi nghe nha!`, 'excited', 'wave', { b: `${s.emoji}\n${s.title}` })];
    const act = { sad: 'sad', thinking: 'think', excited: 'cheer', happy: 'idle', surprised: 'idle', neutral: 'idle' };
    s.lines.forEach(([t, e]) => lines.push(L(t, e, act[e] || 'idle', { rate: .94, b: `${s.emoji}\n${t}` })));
    lines.push(L(`Bài học của câu chuyện: ${s.lesson}`, 'proud', 'nod', { b: '💛 ' + s.lesson }));
    lines.push(L('Bạn muốn nghe truyện khác không? Bấm tiếp theo nhé!', 'happy', 'idle', { b: '📚 Tiếp theo?' }));
    return lines;
  }

  const MODE_FN = { hat: nextHat, anh: nextAnh, toan: nextToan, viet: nextViet, khoa: nextKhoa, tin: nextTin, congnghe: nextCN, dovui: nextDoVui, ke: nextKe, nguoi: nextNguoi };
  const MODE_INTRO = {
    hat: 'Mình cùng ca hát nào!', anh: 'Mình cùng học ngoại ngữ nhé! Mình bắt đầu bằng tiếng Anh.', toan: 'Mình cùng học toán nhé! Bạn trả lời bằng cách nói số hoặc gõ số.',
    viet: 'Mình cùng học tiếng Việt nhé!', khoa: 'Mình cùng khám phá khoa học nhé!', tin: 'Mình cùng học tin học nhé!',
    congnghe: 'Mình cùng tìm hiểu công nghệ nhé!', dovui: 'Đố vui bắt đầu! Bạn chuẩn bị nhé!', ke: '', nguoi: 'Mình cùng học cách làm người tốt nhé!'
  };

  function startMode(id) {
    B.quiz = null;
    const intro = MODE_INTRO[id];
    const lines = MODE_FN[id]();
    const pre = intro ? [L(intro, 'excited', 'wave', { b: (D.modes.find(m => m.id === id) || {}).icon + ' ' + intro })] : [];
    return plan(pre.concat(lines));
  }
  function next() {
    if (!B.mode) return plan([L('Bạn muốn học gì nào? Bạn chọn một chủ đề ở phía dưới nhé!', 'happy', 'point', { b: '👇 Chọn chủ đề' })]);
    B.quiz = null; return plan(MODE_FN[B.mode]());
  }

  function plan(lines, extra) {
    B.last = lines.slice();
    const p = Object.assign({ lines: lines }, extra || {});
    if (B.quiz && B.quiz.lang) p.expectLang = B.quiz.lang;
    return p;
  }

  /* ---------- kiểm tra câu trả lời ---------- */
  function matchQuiz(n) {
    const q = B.quiz; if (!q) return false;
    if (q.kind === 'num') { const v = extractNumber(n); return v !== null && v === q.ans; }
    if (q.kind === 'text') return q.accept.some(a => has(n, a) || n === a);
    if (q.kind === 'repeat') return n.indexOf(q.target) >= 0 || sim(n.replace(/ /g, ''), q.target.replace(/ /g, '')) >= .6;
    return false;
  }
  function onCorrect() {
    const c = C(); B.streak++; B.mathLevelUp += (B.mode === 'toan' ? 1 : 0);
    const q = B.quiz; B.quiz = null;
    const lines = [L(rnd(c.praise), 'excited', Math.random() < .5 ? 'cheer' : 'clap', { b: '🌟 ' + (q && q.ansText ? q.ansText : '') + ' 🌟', sfx: 'ok' })];
    if (B.mode && B.mode !== 'ke' && B.mode !== 'hat') { lines.push(L('Mình làm câu tiếp theo nhé!', 'happy', 'idle')); lines.push(...MODE_FN[B.mode]()); }
    return plan(lines, { stars: 1 });
  }
  function onWrong(n) {
    const c = C(), q = B.quiz; q.tries++; B.streak = 0;
    if (q.kind === 'repeat') {
      if (q.tries >= 2) { B.quiz = null; return plan([L('Không sao đâu, bạn cố gắng rất tốt! Mình nghe lại lần nữa nhé.', 'happy', 'nod', { sfx: 'pop' })].concat(MODE_FN[B.mode || 'anh']())); }
      return plan([L(rnd(c.oops) + ' Mình đọc lại: ', 'happy', 'nod', { sfx: 'no' }), L(q.ansText, 'excited', 'nod', { lang: 'en-US', rate: .7, b: '🔊 ' + q.ansText })]);
    }
    if (q.tries >= 2) {
      const ans = q.ansText; B.quiz = null;
      return plan([L(`Đáp án là: ${ans}. Không sao đâu, mình học thêm nhé!`, 'happy', 'nod', { b: '✅ ' + ans, sfx: 'no' })].concat(B.mode ? [L('Mình làm câu khác nhé!', 'excited', 'idle')].concat(MODE_FN[B.mode]()) : []));
    }
    return plan([L(rnd(c.oops), 'sad', 'shake', { sfx: 'no', b: '🤔 Thử lại nhé!' })], { keepQuiz: true });
  }
  function reveal() {
    const q = B.quiz;
    if (!q) return next();
    const ans = q.ansText; B.quiz = null;
    return plan([L(`Đáp án là: ${ans}.`, 'happy', 'point', { b: '✅ ' + ans })].concat(B.mode ? [L('Mình làm câu khác nhé!', 'excited', 'idle')].concat(MODE_FN[B.mode]()) : []));
  }
  function hint() {
    const q = B.quiz;
    if (!q) return plan([L('Mình chưa có câu hỏi nào cả. Bạn chọn một chủ đề nhé!', 'happy', 'point')]);
    const ans = String(q.ansText || '');
    const h = ans ? `Gợi ý nè: đáp án bắt đầu bằng chữ ${ans[0].toUpperCase()}${ans.length > 1 ? ' và có ' + ans.replace(/\s/g, '').length + ' chữ cái' : ''}.` : 'Bạn thử nghĩ kỹ nhé!';
    return plan([L(h, 'thinking', 'point', { b: '💡 ' + h })], { keepQuiz: true });
  }

  /* ---------- nhận diện ý định ---------- */
  const MODE_RX = [
    ['hat', /\bbai hat\b|\bhat (di|cho|mot|bai|nhe|nao|tiep|nua|len)\b|^hat$|\bca hat\b|\bhat nhe\b|\bmuon nghe hat\b/],
    ['anh', /tieng anh|ngoai ngu|english|hoc anh|tu vung|day tieng anh/],
    ['toan', /\btoan\b|phep tinh|hoc cong tru|so hoc|day toan|hoc so/],
    ['viet', /tieng viet|chu cai|danh van|ca dao|tuc ngu|chinh ta|day tieng viet|tap doc/],
    ['khoa', /khoa hoc|thi nghiem|vu tru|thien nhien|day khoa/],
    ['tin', /tin hoc|ban phim|lap trinh|hoc may tinh|day may tinh|day tin/],
    ['congnghe', /cong nghe|day robot|hoc robot|ve robot|dien thoai thong minh|tri tue nhan tao/],
    ['dovui', /do vui|cau do|\bdo (minh|em|toi|nhe|di)\b|choi do|^do$/],
    ['ke', /ke chuyen|chuyen co tich|cau chuyen|ke (cho|minh|em|toi)|truyen co tich|nghe chuyen/],
    ['nguoi', /day lam nguoi|dao duc|le phep|cu xu|day em|bai hoc cuoc song|lam nguoi/]
  ];
  const NEXT_RX = /\b(tiep|tiep di|tiep theo|cau khac|bai khac|cau sau|lam nua|choi nua|nua nhe|nua di|con nua khong)\b|^nua$/;
  const REVEAL_RX = /\b(dap an|khong biet|bo qua|chiu|bi roi|dau hang|khong tra loi duoc)\b/;
  const HINT_RX = /\bgoi y\b/;
  const REPEAT_RX = /\b(nhac lai|lap lai|doc lai|noi lai|nghe lai|chua nghe ro|noi cham)\b/;
  const STOP_RX = /^(ngung|im|im di|im nao|dung lai|thoi di|thoi nhe)$|\b(dung lai|im lang|dung hat|dung ke|ngung lai)\b/;
  const STOP_RAW = /(^|\s)(dừng|ngừng|im đi|im nào|im lặng|thôi đi|thôi nhé|thôi nha|thôi)(\s|$|[.!,?])/;
  const BAD_RX = /\b(sex|khieu dam|giet nguoi|ma tuy|thuoc la|ruou bia|co bac|ca cuoc|sung dan|bom mat)\b/;
  const SELF_RX = /\b(muon chet|chet di|tu sat|khong muon song|tu lam dau)\b/;

  function detectChar(n) {
    if (/\b(sutin|su tin|xu tin|su ting|sut tin|sutin)\b/.test(n)) return 'sutin';
    if (/^nho$|^nho\s+(oi|a|nay|giup|hat|ke|day|do|cho)\b|\bnho\s+(oi|a|nay|dau|co o day)\b|\b(ban|robot|be|em)\s+nho\b/.test(n)) return 'nho';
    return null;
  }
  function stripName(n) {
    return n.replace(/\b(sutin|su tin|xu tin|su ting|sut tin)\b/g, ' ')
      .replace(/\b(oi|a oi|a)\b/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function kbFind(n) {
    let best = null, bl = 0;
    for (const e of D.kb) for (const k of e.k) if (has(n, k) && k.length > bl) { best = e; bl = k.length; }
    return best;
  }
  function smallFind(n) {
    for (const s of D.smalltalk) for (const k of s.k) if (has(n, k.trim())) return s;
    return null;
  }

  /* ---------- AI online ---------- */
  function persona() {
    const c = C();
    return `Bạn là ${c.name}, một robot học tập ${c.age} tuổi (${c.gender}), đang ngồi trong lớp học cùng một em bé. Luôn xưng "mình", gọi người nghe là "bạn". Tính cách hiền lành, lễ phép, vui vẻ. Trả lời bằng tiếng Việt đơn giản cho trẻ 5-10 tuổi, tối đa 3 câu ngắn, dưới 45 từ. Chỉ nói về: hát, ngoại ngữ, toán, tiếng Việt, khoa học, tin học, công nghệ, đố vui, kể chuyện, dạy làm người và trò chuyện thân thiện. Nếu câu hỏi không phù hợp với trẻ em (bạo lực, người lớn, nguy hiểm, thông tin cá nhân) thì nhẹ nhàng từ chối và gợi ý chủ đề khác. Không dùng markdown, không dùng biểu tượng cảm xúc, không dùng danh sách, không dùng ký hiệu đặc biệt.`;
  }
  function clean(t) {
    t = String(t || '').replace(/```[\s\S]*?```/g, ' ').replace(/https?:\/\/\S+/g, ' ').replace(/[*_#`>~|]/g, ' ')
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ' ').replace(/\s+/g, ' ').trim();
    return t;
  }
  async function fetchJSON(url, opts, ms) {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), ms || 12000);
    try {
      const r = await fetch(url, Object.assign({}, opts, { signal: ac.signal }));
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally { clearTimeout(tm); }
  }
  async function askAI(text) {
    const cfg = B.cfg;
    if (!cfg.on || (typeof navigator !== 'undefined' && navigator.onLine === false)) return null;
    const sys = persona();
    const msgs = [{ role: 'system', content: sys }].concat(B.hist.slice(-6)).concat([{ role: 'user', content: text }]);
    try {
      let out = null;
      if (cfg.provider === 'gemini') {
        if (!cfg.key) return null;
        const model = cfg.model || 'gemini-flash-latest';
        const contents = B.hist.slice(-6).map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
        contents.push({ role: 'user', parts: [{ text }] });
        const j = await fetchJSON(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.key)}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents, generationConfig: { maxOutputTokens: 220, temperature: .7 } })
        });
        out = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts && j.candidates[0].content.parts.map(p => p.text).join(' ');
      } else if (cfg.provider === 'custom') {
        if (!cfg.url) return null;
        const j = await fetchJSON(cfg.url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cfg.key },
          body: JSON.stringify({ model: cfg.model || 'llama-3.3-70b-versatile', messages: msgs, max_tokens: 220, temperature: .7 }) });
        out = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      } else {
        const urls = [cfg.url || 'https://text.pollinations.ai/openai', 'https://gen.pollinations.ai/v1/chat/completions'];
        for (const u of urls) {
          try {
            const j = await fetchJSON(u, { method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ model: cfg.model || 'openai-fast', messages: msgs, max_tokens: 220, temperature: .7 }) });
            out = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
            if (out) break;
          } catch (e) { /* thử địa chỉ kế tiếp */ }
        }
      }
      out = clean(out);
      if (!out) return null;
      B.hist.push({ role: 'user', content: text }, { role: 'assistant', content: out });
      if (B.hist.length > 12) B.hist.splice(0, B.hist.length - 12);
      return out;
    } catch (e) { return null; }
  }
  function splitSentences(t) {
    const parts = t.match(/[^.!?…]+[.!?…]*/g) || [t];
    const out = []; let cur = '';
    for (const p of parts) { if ((cur + p).length > 110 && cur) { out.push(cur.trim()); cur = p; } else cur += p; }
    if (cur.trim()) out.push(cur.trim());
    return out.slice(0, 4);
  }

  /* ---------- xử lý chính ---------- */
  async function handle(raw) {
    const n0 = norm(raw);
    if (!n0) return null;
    if (SELF_RX.test(n0)) {
      return plan([L('Mình thương bạn lắm. Bạn hãy nói ngay với bố mẹ hoặc thầy cô để được ôm và giúp đỡ nhé. Bạn rất quan trọng với mọi người!', 'sad', 'bow', { b: '💛 Hãy nói với bố mẹ hoặc thầy cô nhé' })]);
    }
    if (BAD_RX.test(n0)) {
      return plan([L('Chuyện này không phù hợp với các bạn nhỏ đâu. Mình cùng học điều khác nhé! Bạn muốn hát, đố vui hay nghe kể chuyện?', 'neutral', 'shake', { b: '🙅 Mình chọn chủ đề khác nhé' })]);
    }
    const n = n0;

    if (STOP_RX.test(n) || STOP_RAW.test(String(raw).toLowerCase())) { B.quiz = null; B.mode = null; return plan([L('Dạ, mình dừng lại nhé. Bạn muốn làm gì tiếp nào?', 'happy', 'idle', { b: '⏸️ Đã dừng', music: 'stop' })], { stopped: true }); }

    if (B.quiz && matchQuiz(n)) return onCorrect();

    if (REPEAT_RX.test(n) && B.last.length) return plan(B.last.slice());
    if (HINT_RX.test(n)) return hint();
    if (REVEAL_RX.test(n)) return reveal();
    if (NEXT_RX.test(n)) return next();

    for (const [id, rx] of MODE_RX) if (rx.test(n)) return startMode(id);

    const m = parseMath(n);
    if (m) {
      if (m.err) return plan([L('Không thể chia cho không đâu bạn ơi!', 'surprised', 'shake')]);
      return plan([L(`${m.text} bằng ${m.result}`, 'happy', 'nod', { b: `🧮\n${m.text} = ${m.result}` })]);
    }

    const st = smallFind(n);
    if (st) {
      const c = C();
      if (st.say === 'self') return plan([L(c.self, 'happy', 'wave')]);
      if (st.say === 'age') return plan([L(`Mình ${c.age} tuổi. Bạn mấy tuổi nào?`, 'happy', 'nod')]);
      return plan([L(st.text, st.e || 'happy', st.a || 'idle')]);
    }

    if (B.quiz) return onWrong(n);

    if (/^(hoc|choi|lam gi|bat dau|chon)\b/.test(n) && n.split(' ').length <= 4) {
      return plan([L('Mình có nhiều chủ đề lắm: hát, ngoại ngữ, toán, tiếng Việt, khoa học, tin học, công nghệ, đố vui, kể chuyện và dạy làm người. Bạn chọn nhé!', 'excited', 'point', { b: '👇 Bạn chọn chủ đề nhé' })]);
    }

    const kb = kbFind(n);
    if (kb) return plan([L(kb.a, 'happy', 'point', { b: kb.e + '\n' + kb.a })]);

    const ai = await askAI(raw);
    if (ai) {
      const lines = splitSentences(ai).map((t, i) => L(t, i ? 'happy' : 'thinking', 'idle', { b: '💬 ' + t }));
      return plan(lines);
    }
    return plan([L('Hmm, mình chưa hiểu ý bạn lắm. Bạn thử chọn một chủ đề ở phía dưới hoặc nói "kể chuyện", "đố vui", "hát" nhé!', 'thinking', 'think', { b: '🤔 Bạn thử chọn chủ đề nhé' })]);
  }

  function greet(first) {
    const c = C();
    return plan([L(first ? c.intro : rnd(c.hello), 'excited', 'wave', { b: `👋 ${c.name}\n${c.tag}`, sfx: 'pop' })]);
  }

  return {
    state: B, handle, greet, startMode, next, detectChar, stripName, norm,
    setChar(k) { if (B.char !== k) { B.quiz = null; B.mode = null; } B.char = k; B.hist = []; },
    setConfig(c) { Object.assign(B.cfg, c); },
    clearQuiz() { B.quiz = null; },
    parseMath, extractNumber, wordsToNum
  };
})();
