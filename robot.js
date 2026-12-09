/* Robot 3D phong cách Pixar – vẽ bằng SVG + hoạt hình bằng JS, chạy offline */
window.Robot = (function () {
  const THEMES = {
    sutin: { m1: '#8fd4ff', m2: '#2a7df0', dk: '#123f9c', ac: '#ffb02e', i1: '#59e8cf', i2: '#0a7f8f', cheek: '#ff9aa8', scale: 1.0,  headRx: 86 },
    nho:   { m1: '#c9f7a8', m2: '#35c46a', dk: '#15703a', ac: '#ffd23f', i1: '#8fdcff', i2: '#1b5fa8', cheek: '#ff9a7a', scale: 0.86, headRx: 108 }
  };

  const EMO = {
    neutral:   { smile: .45, brow: 0,  lift: 0,   lidT: .04, lidB: 0,   cheek: .4,  tilt: 0,  open: 0,   lx: 0,   ly: 0 },
    happy:     { smile: 1,   brow: 0,  lift: -3,  lidT: .02, lidB: .22, cheek: .85, tilt: 3,  open: 0,   lx: 0,   ly: 0 },
    excited:   { smile: 1,   brow: 0,  lift: -9,  lidT: 0,   lidB: .16, cheek: .95, tilt: 0,  open: .32, lx: 0,   ly: 0 },
    sad:       { smile: -.8, brow: 16, lift: 2,   lidT: .28, lidB: 0,   cheek: .2,  tilt: -5, open: 0,   lx: 0,   ly: .5 },
    surprised: { smile: 0,   brow: 0,  lift: -14, lidT: 0,   lidB: 0,   cheek: .5,  tilt: 0,  open: .7,  lx: 0,   ly: 0 },
    thinking:  { smile: .1,  brow: 4,  lift: -2,  lidT: .12, lidB: 0,   cheek: .35, tilt: 6,  open: 0,   lx: .6,  ly: -.7, rb: -9 },
    proud:     { smile: .85, brow: 0,  lift: -4,  lidT: .12, lidB: .1,  cheek: .8,  tilt: -2, open: 0,   lx: 0,   ly: 0 },
    singing:   { smile: 1,   brow: 0,  lift: -5,  lidT: .02, lidB: .2,  cheek: .95, tilt: 0,  open: .3,  lx: 0,   ly: 0 }
  };

  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function eyeMarkup(p, side, cx, lashes) {
    const sgn = side === 'L' ? -1 : 1;
    const lash = lashes ? `<path d="M${sgn * 33},-14 L${sgn * 45},-21 M${sgn * 29},-25 L${sgn * 38},-35 M${sgn * 20},-33 L${sgn * 25},-44" stroke="#2a2347" stroke-width="4.5" stroke-linecap="round" fill="none"/>` : '';
    return `
    <g transform="translate(${cx},192)">
      <clipPath id="${p}-clip${side}"><ellipse rx="36" ry="41"/></clipPath>
      <ellipse rx="36" ry="41" fill="#fff"/>
      <g clip-path="url(#${p}-clip${side})">
        <g data-r="iris${side}">
          <circle r="26" fill="url(#${p}-iris)"/>
          <circle r="26" fill="none" stroke="#14101f" stroke-opacity=".35" stroke-width="2"/>
          <circle r="12.5" fill="#14101f"/>
          <circle cx="-9" cy="-11" r="8.5" fill="#fff"/>
          <circle cx="9" cy="10" r="4.2" fill="#fff" opacity=".85"/>
        </g>
        <rect data-r="lidT${side}" x="-42" y="-46" width="84" height="0" fill="#f2f4ff"/>
        <rect data-r="lidB${side}" x="-42" y="46" width="84" height="0" fill="#f2f4ff"/>
      </g>
      <ellipse rx="36" ry="41" fill="none" stroke="#2a2347" stroke-width="3.5"/>
      ${lash}
    </g>`;
  }

  function emblem(key) {
    if (key === 'sutin') return '<path d="M-8,-22 L11,-22 L1,-4 L13,-4 L-10,25 L-2,3 L-13,3 Z" fill="#fff"/>';
    if (key === 'nho') return '<path d="M0,-25 L7,-8 L25,-7 L11,4 L16,22 L0,12 L-16,22 L-11,4 L-25,-7 L-7,-8 Z" fill="#fff"/>';
    return '<path d="M0,19 C-32,-2 -19,-25 0,-10 C19,-25 32,-2 0,19 Z" fill="#fff"/>';
  }

  function extras(key, th, p) {
    if (key === 'sutin') {
      return `
      <g data-r="ant"><line x1="200" y1="84" x2="200" y2="44" stroke="${th.dk}" stroke-width="7" stroke-linecap="round"/>
        <circle cx="200" cy="36" r="14" fill="url(#${p}-ac)"/><circle cx="195" cy="31" r="4.5" fill="#fff" opacity=".85"/></g>
      <path d="M118,98 Q200,60 282,98" stroke="${th.ac}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".95"/>`;
    }
    return `
      <g data-r="ant"><path d="M200,84 Q196,56 200,46" stroke="${th.dk}" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M200,52 C176,36 184,14 200,26 C216,14 224,36 200,52 Z" fill="${th.ac}" stroke="#2fb592" stroke-width="2.5"/>
        <ellipse cx="193" cy="26" rx="4" ry="3" fill="#fff" opacity=".8"/></g>
      <circle cx="104" cy="110" r="15" fill="${th.ac}" stroke="#2fb592" stroke-width="2.5"/>
      <circle cx="296" cy="110" r="15" fill="${th.ac}" stroke="#2fb592" stroke-width="2.5"/>`;
  }

  function build(key, pfx) {
    const th = THEMES[key], p = pfx || key;
    const lashes = false;
    const nameLabel = key === 'sutin' ? 'Sutin' : 'Nho';
    return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 620" class="robot-svg" role="img" aria-label="Robot ${nameLabel}">
  <defs>
    <radialGradient id="${p}-body" cx=".32" cy=".28" r=".95"><stop offset="0" stop-color="${th.m1}"/><stop offset=".55" stop-color="${th.m2}"/><stop offset="1" stop-color="${th.dk}"/></radialGradient>
    <radialGradient id="${p}-head" cx=".3" cy=".22" r="1"><stop offset="0" stop-color="${th.m1}"/><stop offset=".5" stop-color="${th.m2}"/><stop offset="1" stop-color="${th.dk}"/></radialGradient>
    <radialGradient id="${p}-ac" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff6c4"/><stop offset=".5" stop-color="${th.ac}"/><stop offset="1" stop-color="#e08a00"/></radialGradient>
    <radialGradient id="${p}-iris" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="${th.i1}"/><stop offset="1" stop-color="${th.i2}"/></radialGradient>
    <linearGradient id="${p}-plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe6ff"/></linearGradient>
    <radialGradient id="${p}-hand" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9c4e8"/></radialGradient>
    <filter id="${p}-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>

  <ellipse data-r="shadow" cx="200" cy="598" rx="120" ry="15" fill="#2b1a05" opacity=".28"/>

  <g data-r="rig">
    <g data-r="legs">
      <g data-r="footL"><rect x="152" y="484" width="40" height="84" rx="20" fill="url(#${p}-hand)"/><ellipse cx="168" cy="576" rx="40" ry="19" fill="url(#${p}-body)"/><ellipse cx="156" cy="570" rx="12" ry="5" fill="#fff" opacity=".45"/></g>
      <g data-r="footR"><rect x="208" y="484" width="40" height="84" rx="20" fill="url(#${p}-hand)"/><ellipse cx="232" cy="576" rx="40" ry="19" fill="url(#${p}-body)"/><ellipse cx="220" cy="570" rx="12" ry="5" fill="#fff" opacity=".45"/></g>
    </g>

    <g data-r="torso">
      <rect x="176" y="296" width="48" height="44" rx="14" fill="${th.dk}"/>
      <path d="M128,372 C128,326 160,318 200,318 C240,318 272,326 272,372 L272,452 C272,492 240,506 200,506 C160,506 128,492 128,452 Z" fill="url(#${p}-body)"/>
      <path d="M142,350 C150,332 172,326 190,326" stroke="#fff" stroke-opacity=".6" stroke-width="7" fill="none" stroke-linecap="round"/>
      <rect x="152" y="470" width="96" height="9" rx="4.5" fill="${th.dk}" opacity=".35"/>
      <g transform="translate(200,396)">
        <circle data-r="glow" r="36" fill="#ffffff" filter="url(#${p}-glow)" opacity=".3"/>
        <circle r="35" fill="${th.dk}" opacity=".55"/><circle r="31" fill="${th.m2}" stroke="#fff" stroke-opacity=".7" stroke-width="2.5"/>
        <g data-r="emblem">${emblem(key)}</g>
      </g>
      <rect x="168" y="446" width="64" height="22" rx="11" fill="#fff" opacity=".92"/>
      <text x="200" y="462" text-anchor="middle" font-family="'Trebuchet MS',system-ui,sans-serif" font-weight="800" font-size="15" fill="${th.dk}">${nameLabel}</text>

      <g data-r="armL" transform="translate(128 364)">
        <rect x="-15" y="-10" width="30" height="66" rx="15" fill="url(#${p}-body)"/>
        <g data-r="armLf" transform="translate(0 52)">
          <rect x="-13" y="-8" width="26" height="54" rx="13" fill="url(#${p}-hand)"/>
          <circle cx="0" cy="50" r="20" fill="url(#${p}-hand)"/><circle cx="-6" cy="43" r="6" fill="#fff" opacity=".7"/>
        </g>
      </g>
      <g data-r="armR" transform="translate(272 364)">
        <rect x="-15" y="-10" width="30" height="66" rx="15" fill="url(#${p}-body)"/>
        <g data-r="armRf" transform="translate(0 52)">
          <rect x="-13" y="-8" width="26" height="54" rx="13" fill="url(#${p}-hand)"/>
          <circle cx="0" cy="50" r="20" fill="url(#${p}-hand)"/><circle cx="-6" cy="43" r="6" fill="#fff" opacity=".7"/>
        </g>
      </g>
    </g>

    <g data-r="head">
      ${extras(key, th, p)}
      <circle cx="64" cy="200" r="31" fill="${th.dk}"/><circle cx="64" cy="200" r="25" fill="url(#${p}-body)"/><circle cx="58" cy="192" r="7" fill="#fff" opacity=".5"/>
      <circle cx="336" cy="200" r="31" fill="${th.dk}"/><circle cx="336" cy="200" r="25" fill="url(#${p}-body)"/><circle cx="330" cy="192" r="7" fill="#fff" opacity=".5"/>
      <rect x="72" y="82" width="256" height="226" rx="${th.headRx}" fill="url(#${p}-head)"/>
      <path d="M100,150 C100,110 130,94 170,92" stroke="#fff" stroke-opacity=".65" stroke-width="9" fill="none" stroke-linecap="round"/>
      <rect x="94" y="118" width="212" height="158" rx="${Math.min(78, th.headRx - 20)}" fill="url(#${p}-plate)" stroke="${th.dk}" stroke-opacity=".5" stroke-width="3"/>
      ${eyeMarkup(p, 'L', 152, lashes)}
      ${eyeMarkup(p, 'R', 248, lashes)}
      <path data-r="browL" transform="translate(152 138)" d="M-22,0 Q0,-9 22,0" stroke="#3a2a4a" stroke-width="7.5" fill="none" stroke-linecap="round"/>
      <path data-r="browR" transform="translate(248 138)" d="M-22,0 Q0,-9 22,0" stroke="#3a2a4a" stroke-width="7.5" fill="none" stroke-linecap="round"/>
      <ellipse data-r="cheekL" cx="116" cy="244" rx="17" ry="10" fill="${th.cheek}" opacity=".5"/>
      <ellipse data-r="cheekR" cx="284" cy="244" rx="17" ry="10" fill="${th.cheek}" opacity=".5"/>
      <g transform="translate(200,246)">
        <path data-r="mouth" d="M-20,0 Q0,8 20,0 Z" fill="#6a1f35" stroke="#2a2347" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>
        <ellipse data-r="tongue" cx="0" cy="8" rx="9" ry="4" fill="#ff7a8f" opacity="0"/>
      </g>
    </g>
  </g>
</svg>`;
  }

  function create(container, key, opts) {
    opts = opts || {};
    container.innerHTML = build(key);
    const svg = container.firstElementChild;
    const th = THEMES[key];
    const R = {};
    svg.querySelectorAll('[data-r]').forEach(n => { R[n.getAttribute('data-r')] = n; });

    const S = { smile: .45, open: 0, brow: 0, lift: 0, rb: 0, lidT: .04, lidB: 0, cheek: .4, lx: 0, ly: 0, tilt: 0, nod: 0, sway: 0, bob: 0,
                aLs: 10, aLe: -8, aRs: -10, aRe: 8, ant: 0, glow: .25, stepL: 0, stepR: 0, sc: 1 };
    let emotion = 'neutral', action = 'idle', talking = false, listening = false, singing = false, mouthLevel = null;
    let ptr = null; // pointer look
    let t0 = performance.now(), last = t0, raf = 0, alive = true;
    let blinkAt = t0 + 1500, blinkStart = 0;
    let sacAt = t0 + 2000, sacX = 0, sacY = 0;
    let talkSeed = Math.random() * 10;

    function frame(now) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      const t = (now - t0) / 1000;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const k = 1 - Math.exp(-dt * 9);
      const E = EMO[emotion] || EMO.neutral;
      const T = { smile: E.smile, brow: E.brow, lift: E.lift, rb: E.rb || 0, lidT: E.lidT, lidB: E.lidB, cheek: E.cheek, tilt: E.tilt, open: E.open,
                  lx: E.lx, ly: E.ly, nod: 0, sway: 0, bob: Math.sin(t * 2.1) * 3, ant: Math.sin(t * 2.6) * 6, glow: .25,
                  aLs: 10 + Math.sin(t * 1.6) * 3, aLe: -8, aRs: -10 - Math.sin(t * 1.6 + 1) * 3, aRe: 8, stepL: 0, stepR: 0 };
      T.tilt += Math.sin(t * 1.1) * 1.5;

      let act = action;
      if (act === 'idle' && listening) act = 'listen';
      if (act === 'idle' && singing) act = 'sing';

      switch (act) {
        case 'wave':
          T.aRs = -148 + Math.sin(t * 7) * 6; T.aRe = Math.sin(t * 10) * 28; T.tilt += 4; break;
        case 'dance': {
          const w = Math.sin(t * 6), w2 = Math.sin(t * 6 + 1.6);
          T.aLs = 80 + w * 35; T.aLe = -35; T.aRs = -80 - w2 * 35; T.aRe = 35;
          T.sway = Math.sin(t * 3) * 6; T.bob = -Math.abs(w) * 12; T.tilt += Math.sin(t * 3) * 8;
          T.stepL = Math.max(0, w) * -12; T.stepR = Math.max(0, -w) * -12; break; }
        case 'sing': {
          const w = Math.sin(t * 3.4);
          T.aLs = 40 + w * 25; T.aLe = -25; T.aRs = -40 + w * 25; T.aRe = 25;
          T.sway = Math.sin(t * 1.7) * 4; T.bob = -Math.abs(Math.sin(t * 3.4)) * 6; T.tilt += Math.sin(t * 1.7) * 6;
          T.stepL = Math.max(0, w) * -6; T.stepR = Math.max(0, -w) * -6; break; }
        case 'clap': {
          const c = (Math.sin(t * 13) + 1) * 7;
          T.aLs = -50; T.aLe = -15 - c; T.aRs = 50; T.aRe = 15 + c; T.bob = -Math.abs(Math.sin(t * 6.5)) * 5; break; }
        case 'cheer':
          T.aLs = 150 + Math.sin(t * 8) * 6; T.aLe = 8; T.aRs = -150 - Math.sin(t * 8) * 6; T.aRe = -8;
          T.bob = -Math.abs(Math.sin(t * 6)) * 16; T.stepL = T.stepR = -Math.abs(Math.sin(t * 6)) * 10; break;
        case 'think':
          T.aRs = 70; T.aRe = 100; T.tilt += 4; T.ly = -.6; T.lx = .6; break;
        case 'listen':
          T.aRs = -112; T.aRe = -62; T.tilt = 8; T.glow = .9 + Math.sin(t * 5) * .1; T.lidT = 0; T.lift = -6; break;
        case 'point':
          T.aRs = -100; T.aRe = -8; T.aLs = 12; break;
        case 'bow':
          T.nod = 18; T.tilt = 0; T.lidT = .3; break;
        case 'nod':
          T.nod = Math.max(0, Math.sin(t * 7)) * 10; break;
        case 'shake':
          T.tilt += Math.sin(t * 10) * 9; break;
        case 'sad':
          T.aLs = 4; T.aRs = -4; T.nod = 8; break;
        default: break;
      }

      if (talking) {
        const syl = Math.abs(Math.sin(t * 13 + talkSeed)) * (.55 + .45 * Math.sin(t * 3.3 + talkSeed));
        T.open = clamp(.1 + syl * .75, 0, 1);
        T.nod += Math.sin(t * 4) * 2.2;
        if (act === 'idle') T.aRs += Math.sin(t * 3.2) * 6;
        if (mouthLevel != null) T.open = clamp(mouthLevel * 1.35, 0, 1);
      }

      // ánh mắt
      if (now > sacAt) { sacX = (Math.random() - .5) * .5; sacY = (Math.random() - .5) * .35; sacAt = now + 1500 + Math.random() * 2500; }
      if (ptr) { T.lx += ptr.x * .9; T.ly += ptr.y * .7; } else { T.lx += sacX; T.ly += sacY; }

      // mượt hóa
      for (const key2 in T) { if (key2 in S) S[key2] = lerp(S[key2], T[key2], key2 === 'open' ? 1 - Math.exp(-dt * 22) : k); }

      // chớp mắt
      let blink = 0;
      if (now > blinkAt && !blinkStart) blinkStart = now;
      if (blinkStart) {
        const x = (now - blinkStart) / 170;
        if (x >= 1) { blinkStart = 0; blinkAt = now + 1800 + Math.random() * 3500; }
        else blink = Math.sin(Math.PI * x);
      }

      render(blink, t);
    }

    function render(blink, t) {
      R.rig.setAttribute('transform', `translate(0 ${S.bob.toFixed(2)}) rotate(${S.sway.toFixed(2)} 200 560)`);
      R.head.setAttribute('transform', `translate(0 ${S.nod.toFixed(2)}) rotate(${S.tilt.toFixed(2)} 200 318)`);
      R.ant.setAttribute('transform', `rotate(${S.ant.toFixed(2)} 200 88)`);
      R.armL.setAttribute('transform', `translate(128 364) rotate(${S.aLs.toFixed(2)})`);
      R.armLf.setAttribute('transform', `translate(0 52) rotate(${S.aLe.toFixed(2)})`);
      R.armR.setAttribute('transform', `translate(272 364) rotate(${S.aRs.toFixed(2)})`);
      R.armRf.setAttribute('transform', `translate(0 52) rotate(${S.aRe.toFixed(2)})`);
      R.footL.setAttribute('transform', `translate(0 ${S.stepL.toFixed(2)})`);
      R.footR.setAttribute('transform', `translate(0 ${S.stepR.toFixed(2)})`);
      R.shadow.setAttribute('rx', (120 - Math.abs(S.bob) * .8).toFixed(1));

      const ix = clamp(S.lx, -1, 1) * 9, iy = clamp(S.ly, -1, 1) * 8;
      ['L', 'R'].forEach(side => {
        R['iris' + side].setAttribute('transform', `translate(${ix.toFixed(2)} ${iy.toFixed(2)})`);
        const lt = clamp(Math.max(S.lidT, blink), 0, 1) * 88;
        R['lidT' + side].setAttribute('height', lt.toFixed(2));
        const lb = clamp(S.lidB, 0, .6) * 88;
        R['lidB' + side].setAttribute('y', (46 - lb).toFixed(2));
        R['lidB' + side].setAttribute('height', lb.toFixed(2));
      });

      const lift = S.lift;
      R.browL.setAttribute('transform', `translate(152 ${(138 + lift).toFixed(2)}) rotate(${(-S.brow).toFixed(2)})`);
      R.browR.setAttribute('transform', `translate(248 ${(138 + lift + S.rb).toFixed(2)}) rotate(${S.brow.toFixed(2)})`);
      R.cheekL.setAttribute('opacity', clamp(S.cheek, 0, 1).toFixed(2));
      R.cheekR.setAttribute('opacity', clamp(S.cheek, 0, 1).toFixed(2));

      const s = clamp(S.smile, -1, 1), o = clamp(S.open, 0, 1);
      const w = 22 - o * 7;
      const cY = -s * 5;
      const topCtl = cY + 6 + s * (s < 0 ? 14 : 10);
      const botCtl = topCtl + o * 46;
      R.mouth.setAttribute('d', `M${-w},${cY.toFixed(2)} Q0,${topCtl.toFixed(2)} ${w},${cY.toFixed(2)} Q0,${botCtl.toFixed(2)} ${-w},${cY.toFixed(2)} Z`);
      const bc = .5 * cY + .5 * botCtl;
      R.tongue.setAttribute('cy', (bc - 5).toFixed(2));
      R.tongue.setAttribute('ry', (3 + o * 4).toFixed(2));
      R.tongue.setAttribute('opacity', o > .25 ? '1' : '0');

      R.glow.setAttribute('opacity', clamp(S.glow, 0, 1).toFixed(2));
      R.emblem.setAttribute('transform', `scale(${(1 + (S.glow - .25) * .25 + Math.sin(t * 3) * .02).toFixed(3)})`);
    }

    function applyTheme() {
      const wrap = svg;
      wrap.style.setProperty('--sc', th.scale);
    }
    applyTheme();
    raf = requestAnimationFrame(frame);

    return {
      key,
      setEmotion(e) { emotion = EMO[e] ? e : 'neutral'; },
      setAction(a) { action = a || 'idle'; },
      setTalking(b) { talking = !!b; },
      setListening(b) { listening = !!b; },
      setSinging(b) { singing = !!b; },
      setMouth(v) { mouthLevel = (v == null) ? null : clamp(v, 0, 1); },
      look(x, y) { ptr = (x == null) ? null : { x: clamp(x, -1, 1), y: clamp(y, -1, 1) }; },
      scale: th.scale,
      destroy() { alive = false; cancelAnimationFrame(raf); }
    };
  }

  function thumb(key) { return build(key, 't-' + key); }
  return { create, thumb, THEMES };
})();
