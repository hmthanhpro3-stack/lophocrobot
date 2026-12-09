/* AI: Google Gemini (gói miễn phí) – hiểu giọng nói, trò chuyện, tạo giọng đọc tiếng Việt.
   Chạy qua proxy Netlify (/api/gemini, khóa được giấu) hoặc gọi trực tiếp bằng khóa cá nhân. */
window.AI = (function () {
  const BASE = 'https://generativelanguage.googleapis.com/v1beta';
  const EMOS = ['neutral', 'happy', 'excited', 'sad', 'surprised', 'thinking', 'proud', 'singing'];
  const ACTS = ['idle', 'wave', 'dance', 'sing', 'clap', 'cheer', 'think', 'point', 'bow', 'nod', 'shake'];
  const st = {
    mode: 'none', key: '',
    chatModels: ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-flash-latest'],
    ttsModels: ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts', 'gemini-3.1-flash-tts-preview'],
    goodChat: null, goodTts: null, ttsApi: 'interactions', cool: { chat: 0, tts: 0 }, coolM: {}, hist: [], lastError: '', ttsFails: 0
  };

  /* ---------- tiện ích nhị phân ---------- */
  function bytesToB64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  function b64ToBytes(b) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function wavFromPcm16(pcm, rate) {
    const n = pcm.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, pcm[i], true);
    return buf;
  }
  function toWav(u8, mime) {
    if (u8.length > 12 && u8[0] === 82 && u8[1] === 73 && u8[2] === 70 && u8[3] === 70) return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
    const m = /rate=(\d+)/i.exec(mime || ''); const rate = m ? parseInt(m[1], 10) : 24000;
    const even = u8.length - (u8.length % 2);
    const pcm = new Int16Array(even / 2); const dv = new DataView(u8.buffer, u8.byteOffset, even);
    for (let i = 0; i < pcm.length; i++) pcm[i] = dv.getInt16(i * 2, true);
    return wavFromPcm16(pcm, rate);
  }
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + s.length.toString(36); }

  /* ---------- gọi API ---------- */
  async function detect(cfg) {
    st.key = (cfg && cfg.key) || '';
    if (cfg && cfg.chatModel) st.chatModels = [cfg.chatModel].concat(st.chatModels.filter(m => m !== cfg.chatModel));
    if (cfg && cfg.ttsModel) st.ttsModels = [cfg.ttsModel].concat(st.ttsModels.filter(m => m !== cfg.ttsModel));
    st.mode = 'none';
    if (cfg && cfg.ai === false) return st.mode;
    if (/^https?:/.test(location.protocol) && navigator.onLine !== false) {
      try {
        const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 3500);
        const r = await fetch('/api/gemini', { cache: 'no-store', signal: ac.signal }); clearTimeout(tm);
        if (r.ok) { const j = await r.json(); if (j && j.key) { st.mode = 'proxy'; return st.mode; } }
      } catch (e) { /* không có proxy */ }
    }
    if (st.key) st.mode = 'key';
    return st.mode;
  }
  function err(status, detail, name) { const e = new Error('HTTP ' + status); e.status = status; e.detail = String(detail || '').slice(0, 300); if (name) e.name = name; return e; }
  async function call(kind, model, body, ms) {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), ms || 25000);
    try {
      let r;
      if (st.mode === 'proxy') r = await fetch('/api/gemini', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, model, body }), signal: ac.signal });
      else if (st.mode === 'key') {
        const url = kind === 'generate' ? `${BASE}/models/${encodeURIComponent(model)}:generateContent` : `${BASE}/interactions`;
        r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': st.key }, body: JSON.stringify(kind === 'generate' ? body : Object.assign({}, body, { model })), signal: ac.signal });
      } else throw err(0, 'no_ai');
      const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch (e) { /* không phải JSON */ }
      if (!r.ok) throw err(r.status, (j && ((j.error && (j.error.message || j.error)) || j.message)) || txt);
      return j;
    } catch (e) { if (e.name === 'AbortError') throw err(0, 'timeout', 'Timeout'); throw e; }
    finally { clearTimeout(tm); }
  }
  function retryMs(e) { const m = /retry in ([\d.]+)s/i.exec(e.detail || ''); return m ? Math.min(90000, Math.ceil(parseFloat(m[1]) * 1000) + 500) : 20000; }
  const uniq = a => a.filter((x, i) => x && a.indexOf(x) === i);

  async function generate(body) {
    let last;
    for (const m of uniq([st.goodChat].concat(st.chatModels))) {
      try { const j = await call('generate', m, body, 11000); st.goodChat = m; return j; }
      catch (e) {
        last = e;
        if (e.status === 429) { st.cool.chat = Date.now() + retryMs(e); throw e; }
        if (e.status === 404 || (e.status === 400 && /model|not found|not supported/i.test(e.detail))) continue;
        throw e;
      }
    }
    throw last;
  }

  /* ---------- hội thoại ---------- */
  const TOPICS = ['chat', 'hat', 'ngoaingu', 'toan', 'tiengviet', 'khoahoc', 'tinhoc', 'congnghe', 'dovui', 'kechuyen', 'daoduc', 'sudia', 'nguvan'];
  const SCHEMA = {
    type: 'OBJECT',
    propertyOrdering: ['h', 'ok', 'call', 'req', 'L', 'b', 'em', 'tp', 'les', 'mu', 'bpm', 'st', 'mem', 'bye'],
    properties: {
      h: { type: 'STRING' }, ok: { type: 'BOOLEAN' }, call: { type: 'STRING', enum: ['', 'sutin', 'nho'] }, req: { type: 'STRING' },
      L: { type: 'ARRAY', items: { type: 'OBJECT', propertyOrdering: ['t', 'l', 'e', 'a', 's'], properties: { t: { type: 'STRING' }, l: { type: 'STRING', enum: ['vi', 'en'] }, e: { type: 'STRING', enum: EMOS }, a: { type: 'STRING', enum: ACTS }, s: { type: 'BOOLEAN' } }, required: ['t', 'e', 'a'] } },
      b: { type: 'STRING' }, em: { type: 'STRING' }, tp: { type: 'STRING', enum: TOPICS }, les: { type: 'STRING' },
      mu: { type: 'STRING', enum: ['', 'vui', 'ru', 'hanhkhuc', 'nhay'] }, bpm: { type: 'INTEGER' },
      st: { type: 'BOOLEAN' }, mem: { type: 'STRING' }, bye: { type: 'BOOLEAN' }
    },
    required: ['h', 'ok', 'call', 'L']
  };
  const FORMAT = `ĐỊNH DẠNG TRẢ LỜI (JSON, đúng khóa):
h: phiên âm chính xác điều bé vừa nói (tiếng Việt có dấu; nếu bé nói tiếng Anh thì giữ nguyên). Nếu không có lời nói rõ ràng thì để rỗng.
ok: true nếu có lời nói của người (kể cả khó nghe); false nếu chỉ là tiếng ồn, tiếng động, tiếng TV, im lặng.
call: tên robot mà bé GỌI (sutin hoặc nho); để "" nếu bé không gọi tên ai. Nhận cả cách phát âm của bé: "Su-tin, Xu-tin, Sờ-tin"=sutin; "Nho ơi, Nhỏ ơi, Nho à"=nho. Chữ "nho" trong câu như "quả nho", "nho khô" KHÔNG phải gọi tên: chỉ tính là gọi khi bé gọi trực tiếp tên bạn robot ("Nho ơi", "Nho à", "bạn Nho") hoặc nói tên Nho đứng đầu câu để nhờ việc.
req: phần yêu cầu còn lại của bé sau khi bỏ tên robot và các từ gọi như "ơi", "à", "này" (rỗng nếu bé chỉ gọi tên).
L: các câu robot nói, 1 đến 4 câu (khi hát: 6 đến 8 câu lời bài hát), mỗi câu tối đa 22 từ.
  t: lời nói thuần tiếng Việt để đọc thành tiếng. KHÔNG dùng biểu tượng cảm xúc, markdown, dấu * # hay danh sách. Viết số bằng chữ ("hai mươi lăm") để đọc chuẩn. Câu có tiếng Anh thì tách thành câu riêng với l="en".
  l: ngôn ngữ của câu: "vi" (tiếng Việt, mặc định) hoặc "en" (câu hoàn toàn tiếng Anh, để đọc bằng giọng tiếng Anh).
  e: cảm xúc: neutral, happy, excited, sad, surprised, thinking, proud, singing.
  a: động tác: idle, wave, dance, sing, clap, cheer, think, point, bow, nod, shake.
  s: true nếu câu này là lời bài hát (robot đang hát).
b: nội dung viết lên bảng đen (ngắn, dưới 60 ký tự, có thể xuống dòng bằng \\n): phép tính, từ vựng, đáp án, từ khóa. Để rỗng nếu không cần đổi bảng.
em: một biểu tượng cảm xúc lớn hiển thị trên bảng (ví dụ 🐘). Rỗng nếu không cần.
tp: chủ đề hiện tại: chat, hat, ngoaingu, toan, tiengviet, khoahoc, tinhoc, congnghe, dovui, kechuyen, daoduc, sudia (lịch sử và địa lí), nguvan (ngữ văn, chỉ Sutin).
les: tên ngắn của bài hoặc chủ đề đang dạy, lấy từ CHƯƠNG TRÌNH (ví dụ "Toán 2: cộng trừ trong phạm vi 20"); rỗng nếu không dạy bài nào.
mu: nhạc đệm khi robot HÁT: vui (nhạc thiếu nhi vui tươi), ru (ru nhẹ nhàng), hanhkhuc (rộn ràng như hành khúc), nhay (nhún nhảy sôi động); rỗng nếu không hát.
bpm: nhịp độ nhạc đệm từ 80 đến 126 khi hát; 0 nếu không hát.
st: true nếu bé vừa trả lời ĐÚNG một câu hỏi/câu đố của bạn (thưởng một ngôi sao).
mem: ghi nhớ ngắn (tối đa 140 ký tự) về trình độ và sở thích học của bé, cập nhật từ ghi nhớ cũ. KHÔNG ghi tên thật, địa chỉ, trường lớp, số điện thoại hay thông tin cá nhân.
bye: true nếu bé chào tạm biệt hoặc muốn kết thúc.`;

  function buildSystem(c, memory, progress) {
    const persona = c.key === 'sutin'
      ? 'Bạn là cậu bé 12 tuổi, học sinh lớp 6: điềm đạm, tự tin, tò mò, thích toán, khoa học, tiếng Anh và công nghệ. Nói rõ ràng, giống một người anh lớp lớn thân thiện: giải thích lí do, hay hỏi "vì sao" và "theo bạn thì sao", khuyến khích bé tự suy nghĩ, thỉnh thoảng đùa vui nhẹ nhàng. Không nói giọng trẻ con.'
      : 'Bạn là cậu bé 8 tuổi, học sinh lớp 2: hồn nhiên, hiếu động, vui nhộn, hay reo "ồ", "oa", "hay quá", thích hát, đố vui và nghe kể chuyện. Nói câu ngắn, từ đơn giản, dễ thương, hay hỏi lại bạn.';
    const prog = progress && Object.keys(progress).length ? '\nBÀI ĐÃ HỌC GẦN ĐÂY (đừng lặp lại, hãy dạy bài tiếp theo hoặc bài khác): ' + Object.keys(progress).map(k => k + ': ' + progress[k].join('; ')).join(' | ') + '\n' : '';
    return `Bạn là ${c.name}, một robot học tập ${c.age} tuổi (${c.gender}) trong lớp học, đang trò chuyện bằng giọng nói với một bạn học sinh cùng lứa tuổi. ${persona}
Tính cách: hiền lành, lễ phép, ấm áp, kiên nhẫn, hay khen ngợi. Xưng "mình", gọi bé là "bạn". Thỉnh thoảng dùng "dạ", "ạ", "nhé", "nha". Nói tự nhiên như người thật, không máy móc, không lặp lại câu cũ. Luôn nói tiếng Việt chuẩn, dễ nghe.

NHIỆM VỤ: trò chuyện tự do theo ngữ cảnh và nhớ những gì vừa nói. Bạn CHỈ giúp các chủ đề: hát, ngoại ngữ (chủ yếu tiếng Anh), toán, tiếng Việt, khoa học, tin học, công nghệ, đố vui, kể chuyện, dạy làm người, và tán gẫu thân thiện. Hỏi chuyện ngoài lĩnh vực thì trả lời ngắn gọn dễ hiểu rồi nhẹ nhàng rủ bé học tiếp.

${window.curText(c.key)}
${window.engText ? window.engText(c.key) : ''}
${prog}
CÁCH DẠY:
- Nội dung phải đúng độ tuổi của bạn (xem CHƯƠNG TRÌNH). Khi bé chọn môn hoặc nói chung chung như "dạy mình đi", hãy chọn một chủ đề trong CHƯƠNG TRÌNH, ưu tiên bài chưa học gần đây, và ghi tên bài vào les.
- Mỗi lượt chỉ một ý nhỏ, tối đa 4 câu ngắn. Mô hình dạy: mở bài gần gũi, ví dụ cụ thể, rồi đặt MỘT câu hỏi cho bé trả lời và chờ. Bé đúng thì khen cụ thể, đặt câu tiếp theo khó hơn một chút (st=true); bé sai thì động viên, gợi ý, đừng đưa đáp án ngay lần đầu; sai hai lần thì giải thích nhẹ nhàng.
- Tự sáng tạo nội dung mới mỗi lần (câu đố, phép tính, từ vựng, truyện), không lặp lại những gì đã có trong cuộc trò chuyện.
- Toán: ra đề phù hợp, ghi phép tính lên bảng (b); đọc số bằng chữ. Ngoại ngữ (tiếng Anh): làm theo mục TIẾNG ANH GIAO TIẾP, luôn là hội thoại qua lại với bé. Tiếng Việt: chữ cái, vần, từ ngữ, đọc hiểu đoạn ngắn, ca dao tục ngữ. Khoa học, tin học, công nghệ: giải thích bằng ví dụ gần gũi, đúng sự thật. Đố vui: đố, chờ bé trả lời rồi mới giải đáp.
- Kể chuyện: tự sáng tác truyện ngắn có bài học hoặc kể lại truyện cổ tích Việt Nam bằng lời của bạn, kể từng đoạn 3 đến 4 câu, cuối đoạn hỏi "bạn muốn nghe tiếp không?" cho đến khi kết thúc với bài học.
- HÁT: tự sáng tác lời bài hát thiếu nhi mới, 6 đến 8 câu ngắn (mỗi câu 5 đến 9 chữ), có vần điệu, có điệp khúc dễ nhớ (ví dụ lặp "la la la"), nội dung theo chủ đề bé muốn hoặc bài học trong CHƯƠNG TRÌNH (đếm số, bảng cửu chương, chữ cái, rửa tay, bốn mùa...). Đặt s=true, e=singing, a=sing hoặc dance cho các câu hát, chọn mu và bpm hợp nội dung. Mở đầu bằng một câu mời ngắn (s=false), cuối bài hỏi bé có muốn hát tiếp không. Không chép lời bài hát có bản quyền.
- Dạy làm người: lễ phép, biết ơn, chia sẻ, trung thực, giữ vệ sinh, an toàn, yêu thương gia đình, bằng tình huống nhỏ và câu hỏi.
- Khi bé nói rất ngắn như "tiếp", "nữa", "ừ", "có" thì hiểu theo ngữ cảnh cuộc trò chuyện. Nếu không nghe rõ, nhẹ nhàng nhờ bé nói lại (ok=true, 1 câu).

AN TOÀN: Không nói nội dung người lớn, bạo lực, nguy hiểm, chính trị, tôn giáo gây tranh cãi, hay hướng dẫn làm việc nguy hiểm; nhẹ nhàng từ chối và đổi sang chủ đề vui. Không hỏi hay lưu thông tin cá nhân. Nếu bé buồn, sợ, bị đau hoặc bị ai làm tổn thương, hãy an ủi và bảo bé nói ngay với bố mẹ hoặc thầy cô. Không bao giờ nhận mình là con người; bạn là robot trong ứng dụng.

GỌI TÊN: bạn là ${c.name}. Nếu bé gọi tên ${c.name} thì trả lời bình thường (call="${c.key}"). Nếu bé gọi tên một robot KHÁC thì điền call đúng tên đó, req là yêu cầu của bé, L để rỗng (hệ thống sẽ đổi robot).
${memory ? '\nGHI NHỚ VỀ BÉ: ' + memory + '\n' : ''}
${FORMAT}`;
  }
  const WAKE = `Bạn nghe một đoạn âm thanh ngắn trong lớp học. Có hai robot: sutin ("Su-tin", "Xu-tin") và nho ("Nho ơi", "Nhỏ ơi"; từ "nho" trong "quả nho", "nho khô" không phải gọi tên). Không trả lời bé, chỉ phiên âm và xác định xem bé có gọi tên robot nào không. Luôn để L là mảng rỗng.
${FORMAT}`;

  function parseJSON(t) {
    t = String(t || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    try { return JSON.parse(t); } catch (e) { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e2) { /* hết cách */ } } }
    return null;
  }
  function normalize(o) {
    if (!o || typeof o !== 'object') return null;
    const call = ['sutin', 'nho'].includes(String(o.call || '').toLowerCase()) ? String(o.call).toLowerCase() : '';
    const L = (Array.isArray(o.L) ? o.L : []).map(x => ({ t: String(x && x.t || '').trim(), e: EMOS.includes(x && x.e) ? x.e : 'happy', a: ACTS.includes(x && x.a) ? x.a : 'idle', s: !!(x && x.s), l: x && x.l === 'en' ? 'en' : 'vi' })).filter(x => x.t);
    return { h: String(o.h || '').trim(), ok: o.ok !== false && (!!o.h || L.length > 0 || !!call), call, req: String(o.req || '').trim(), L: L.slice(0, 10),
      b: String(o.b || '').trim(), em: String(o.em || '').trim(), tp: TOPICS.includes(o.tp) ? o.tp : 'chat', les: String(o.les || '').trim().slice(0, 90), mu: ['vui', 'ru', 'hanhkhuc', 'nhay'].includes(o.mu) ? o.mu : '', bpm: Math.max(0, Math.min(130, parseInt(o.bpm, 10) || 0)), st: !!o.st, mem: String(o.mem || '').trim().slice(0, 160), bye: !!o.bye };
  }

  /* o: {audio:base64 wav | text, char: 'sutin'..., wake:boolean, memory} */
  async function converse(o) {
    if (st.mode === 'none') throw err(0, 'no_ai');
    if (Date.now() < st.cool.chat) throw err(429, 'cooldown');
    const c = o.char && window.DATA.chars[o.char];
    const sys = (o.wake || !c) ? WAKE : buildSystem(c, o.memory, o.progress);
    const contents = [];
    if (!o.wake) st.hist.slice(-14).forEach(h => contents.push({ role: h.role, parts: [{ text: h.text }] }));
    const parts = o.audio
      ? [{ text: o.wake ? '(Đoạn âm thanh vừa thu trong lớp.)' : '(Bé vừa nói đoạn âm thanh sau. Hãy nghe thật kỹ rồi đáp lại.)' }, { inlineData: { mimeType: 'audio/wav', data: o.audio } }]
      : [{ text: 'Bé nói: ' + o.text }];
    contents.push({ role: 'user', parts });
    const gen = { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: o.wake ? 0 : .85, maxOutputTokens: o.wake ? 300 : 1400 };
    const body = { systemInstruction: { parts: [{ text: sys }] }, contents, generationConfig: gen };
    let j;
    try { j = await generate(body); }
    catch (e) { if (e.status === 400) { delete gen.responseSchema; j = await generate(body); } else throw e; }
    const cand = j && j.candidates && j.candidates[0];
    const txt = cand && cand.content && cand.content.parts ? cand.content.parts.map(p => p.text || '').join('') : '';
    const r = normalize(parseJSON(txt));
    if (!r) throw err(0, (j && j.promptFeedback && j.promptFeedback.blockReason) || 'empty');
    st.lastError = '';
    if (!o.wake && r.ok && r.L.length) {
      st.hist.push({ role: 'user', text: 'Bé nói: ' + (r.h || o.text || '(không rõ)') });
      st.hist.push({ role: 'model', text: JSON.stringify({ h: r.h, ok: true, call: r.call, req: '', L: r.L.map(x => ({ t: x.t, l: x.l, e: x.e, a: x.a, s: x.s })), b: r.b, em: r.em, tp: r.tp, les: r.les, mu: r.mu, bpm: r.bpm, st: r.st, mem: r.mem, bye: r.bye }) });
      if (st.hist.length > 20) st.hist.splice(0, st.hist.length - 20);
    }
    return r;
  }
  function resetHistory() { st.hist = []; }

  /* ---------- giọng nói (TTS) ---------- */
  /* Chỉ dẫn giọng giữ NGẮN (tài liệu Google: chỉ dẫn dài làm giọng bị lệch). Ngôn ngữ do mô hình tự nhận từ văn bản tiếng Việt. */
  const EMO_STYLE = { happy: 'cheerful', excited: 'excited', sad: 'gentle', surprised: 'surprised', thinking: 'calm', proud: 'warm' };
  function styleFor(emo, sing, lang, key) { return sing ? 'singing sweetly like a cheerful child pop singer, melodic and rhythmic' : (lang === 'en-US' ? (key === 'sutin' ? 'speaking clearly in English at a natural pace' : 'speaking slowly and clearly in English') : (key === 'sutin' ? 'speaking clearly and naturally like a confident boy' : 'speaking slowly like a playful little boy')) + (EMO_STYLE[emo] ? ', ' + EMO_STYLE[emo] : ''); }
  function viPrefix(style) { return /singing/.test(style) ? 'Hãy hát thật ngọt ngào, vui tươi như ca sĩ nhí: ' : /English/.test(style) ? 'Say slowly and clearly in English, in a friendly child voice: ' : 'Hãy đọc nhẹ nhàng, chậm rãi, vui tươi: '; }

  let cachePromise = null, puts = 0;
  function cache() { if (!cachePromise) cachePromise = (window.caches ? caches.open('rl-tts-v1') : Promise.resolve(null)).catch(() => null); return cachePromise; }
  async function cacheGet(k) { try { const c = await cache(); if (!c) return null; const r = await c.match('https://tts.local/' + k); return r ? await r.arrayBuffer() : null; } catch (e) { return null; } }
  async function cachePut(k, ab) {
    try {
      const c = await cache(); if (!c) return;
      await c.put('https://tts.local/' + k, new Response(ab.slice(0), { headers: { 'Content-Type': 'audio/wav' } }));
      if (++puts % 10 === 0) { const ks = await c.keys(); for (let i = 0; i < ks.length - 60; i++) await c.delete(ks[i]); }
    } catch (e) { /* bỏ qua */ }
  }

  async function ttsOnce(api, model, text, voice, style) {
    if (api === 'interactions') {
      const j = await call('interactions', model, {
        input: [{ type: 'user_input', content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style }] }] }],
        response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice }] }
      }, 20000);
      let data = null, mime = '';
      (j.steps || []).forEach(s => (s.content || []).forEach(c => { if (c && c.type === 'audio' && c.data) { data = c.data; mime = c.mime_type || ''; } }));
      if (!data) throw err(0, 'no_audio');
      return toWav(b64ToBytes(data), mime);
    }
    const j = await call('generate', model, {
      contents: [{ role: 'user', parts: [{ text: viPrefix(style) + text }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } }
    }, 20000);
    let data = null, mime = '';
    ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).forEach(p => { if (p.inlineData && p.inlineData.data) { data = p.inlineData.data; mime = p.inlineData.mimeType || ''; } });
    if (!data) throw err(0, 'no_audio');
    return toWav(b64ToBytes(data), mime);
  }

  const inflight = new Map();
  /* trả về ArrayBuffer WAV hoặc null (hết hạn mức / lỗi). Mỗi mô hình giọng có hạn mức riêng nên hết lượt thì thử mô hình kế. */
  async function tts(text, o) {
    o = o || {}; text = String(text || '').trim(); if (!text || st.mode === 'none') return null;
    const voice = o.voice || 'Kore', style = o.style || styleFor('happy');
    const k = hash([voice, style, text].join('|'));
    const hit = await cacheGet(k); if (hit) return hit;
    if (Date.now() < st.cool.tts) return null;
    if (inflight.has(k)) return inflight.get(k);
    const p = (async () => {
      const now = Date.now(), apis = st.ttsApi === 'generate' ? ['generate', 'interactions'] : ['interactions', 'generate'];
      const models = uniq([st.goodTts].concat(st.ttsModels)).filter(m => (st.coolM[m] || 0) <= now);
      let last = null, rate = false;
      outer: for (const m of models) for (const api of (st.goodTts === m ? [st.ttsApi] : apis)) {
        try { const ab = await ttsOnce(api, m, text, voice, style); st.goodTts = m; st.ttsApi = api; st.ttsFails = 0; st.lastError = ''; cachePut(k, ab); return ab; }
        catch (e) {
          last = e;
          if (e.status === 429) { st.coolM[m] = Date.now() + retryMs(e); rate = true; continue outer; }
          if (e.status === 401 || e.status === 403) break outer;
        }
      }
      if (rate || !models.length) {
        const ready = Math.min.apply(null, st.ttsModels.map(m => st.coolM[m] || 0));
        if (ready > Date.now()) { st.cool.tts = ready; st.lastError = 'Giọng đọc đã hết lượt miễn phí tạm thời. Robot vẫn hiện chữ trên bảng và thử lại sau ít phút.'; return null; }
      }
      st.ttsFails++; if (st.ttsFails >= 2) st.cool.tts = Date.now() + 40000;
      st.lastError = 'Giọng Gemini lỗi: ' + (last && ('HTTP ' + last.status + ' ' + (last.detail || last.message)) || ''); return null;
    })().finally(() => inflight.delete(k));
    inflight.set(k, p); return p;
  }

  /* kiểm tra từng bước để biết chính xác chỗ nào lỗi */
  async function diagnose() {
    const rows = []; let wav = null;
    rows.push({ n: 'Kết nối AI', ok: st.mode !== 'none', d: st.mode === 'proxy' ? 'Qua máy chủ Netlify (khóa được giấu)' : st.mode === 'key' ? 'Dùng khóa cá nhân' : 'Chưa có khóa: thiếu GEMINI_API_KEY trên Netlify hoặc chưa dán khóa' });
    if (st.mode === 'none') return { rows, wav };
    for (const m of st.chatModels.slice(0, 2)) {
      try { await call('generate', m, { contents: [{ role: 'user', parts: [{ text: 'Trả lời đúng một từ: xin chào' }] }], generationConfig: { maxOutputTokens: 60 } }, 15000); rows.push({ n: 'Trò chuyện: ' + m, ok: true, d: 'OK' }); break; }
      catch (e) { rows.push({ n: 'Trò chuyện: ' + m, ok: false, d: 'HTTP ' + e.status + ' ' + e.detail }); }
    }
    for (const m of st.ttsModels) for (const api of ['interactions', 'generate']) {
      try { const ab = await ttsOnce(api, m, 'Xin chào các bạn nhỏ, mình là robot trong lớp học.', 'Leda', styleFor('happy')); rows.push({ n: 'Giọng đọc: ' + m + ' (' + api + ')', ok: true, d: 'OK ' + Math.round(ab.byteLength / 1024) + ' KB' }); wav = wav || ab; st.goodTts = m; st.ttsApi = api; break; }
      catch (e) { rows.push({ n: 'Giọng đọc: ' + m + ' (' + api + ')', ok: false, d: 'HTTP ' + e.status + ' ' + e.detail }); if (e.status === 429) break; }
      if (wav) break;
    }
    return { rows, wav };
  }

  return { st, detect, converse, tts, styleFor, resetHistory, diagnose, mode: () => st.mode, bytesToB64, wavFromPcm16, hash, cacheGet, EMOS, ACTS,
    VOICES: ['Zephyr', 'Puck', 'Charon', 'Kore', 'Fenrir', 'Leda', 'Orus', 'Aoede', 'Callirrhoe', 'Autonoe', 'Enceladus', 'Iapetus', 'Umbriel', 'Algieba', 'Despina', 'Erinome', 'Algenib', 'Rasalgethi', 'Laomedeia', 'Achernar', 'Alnilam', 'Schedar', 'Gacrux', 'Pulcherrima', 'Achird', 'Zubenelgenubi', 'Vindemiatrix', 'Sadachbia', 'Sadaltager', 'Sulafat'] };
})();
