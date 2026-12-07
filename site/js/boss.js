// ================= LEGENDARY BOSS BATTLES =================
// Kyogre (Primordial Sea), Groudon (Desolate Land), Rayquaza (Sky Pillar).
// A Pokrillion match against a legend: each prompt comes from the legend's theme and you get 5 seconds.
// A fitting answer = your partner attacks (rarer answers hit harder). Time runs out = the legend attacks you.
// At half HP the legend undergoes Primal Reversion (or Mega Evolution). 3 tries a week; rematches each week.

const Boss = (() => {
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16), bay = (x, y) => BAY[(y & 3) * 4 + (x & 3)];
  const eout = t => 1 - Math.pow(1 - t, 3);
  const weekKey = () => Math.floor((Date.now() / 864e5 + 3) / 7);
  const dayKey = () => { const d = new Date(); return d.getFullYear() * 1000 + Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); };
  const perKey = k => (DEFS[k] && DEFS[k].period === 'day' ? dayKey() : weekKey());
  const DEFS = {
    kyogre: {
      id: 382, primal: 2099, secs: 10, name: 'KYOGRE', primalName: 'PRIMAL KYOGRE', lvl: 70, arena: 'sea', type: 'Water',
      pool: /water|ice|fish|sea|ocean|swim|misty|rain|surf|whale|beach|lake|river/i,
      partner: 'p382', skin: 'primordial', themeName: 'Primordial Sea',
      intro: ['The sea itself rises to meet you!', 'Wild KYOGRE appeared!'],
      reversion: "KYOGRE's Primal Reversion! The Primordial Sea floods everything!",
      moves: [['ORIGIN PULSE', 'pulse', '#5ce1ff'], ['THUNDER', 'bolt', '#fff27a'], ['WATER SPOUT', 'spout', '#9fe8ff']],
      mine: ['TACKLE', 'QUICK ATTACK', 'THUNDERBOLT', 'LEAF STORM', 'GIGA DRAIN', 'BOLT STRIKE'], mineCol: ['#ffffff', '#ffffff', '#ffe95c', '#7dff6e', '#5cff9a', '#fff27a'],
      faint: 'KYOGRE sank back into the deep… KYOGRE was defeated!', lose: 'You were swept away by the Primordial Sea…',
      colors: { hp: '#5ce1ff', plate: '#0d3a66' },
    },
    groudon: {
      id: 383, primal: 2100, secs: 10, name: 'GROUDON', primalName: 'PRIMAL GROUDON', lvl: 70, arena: 'land', type: 'Ground',
      pool: /ground|rock|fire|desert|volcan|magma|lava|sand|steel|fossil|drought|cave/i,
      partner: 'p383', skin: 'desolate', themeName: 'Desolate Land',
      intro: ['The ground splits open beneath you!', 'Wild GROUDON appeared!'],
      reversion: "GROUDON's Primal Reversion! The sun blazes over the Desolate Land!",
      moves: [['PRECIPICE BLADES', 'spikes', '#ff8a3c'], ['ERUPTION', 'erupt', '#ff5a2a'], ['SOLAR BEAM', 'beam', '#fff6a0']],
      mine: ['TACKLE', 'QUICK ATTACK', 'SURF', 'HYDRO PUMP', 'ENERGY BALL', 'ORIGIN PULSE'], mineCol: ['#ffffff', '#ffffff', '#5ce1ff', '#9fe8ff', '#7dff6e', '#3c8cff'],
      faint: 'GROUDON crumbled back into the earth… GROUDON was defeated!', lose: 'You were scorched by the Desolate Land…',
      colors: { hp: '#ff8a3c', plate: '#5a1e0c' },
    },
    rayquaza: {
      id: 384, primal: 2101, secs: 10, name: 'RAYQUAZA', primalName: 'MEGA RAYQUAZA', lvl: 75, arena: 'sky', type: 'Dragon',
      pool: /dragon|flying|bird|sky|meteor|space|weather|wing|cloud/i,
      partner: 'p384', skin: 'skypillar', themeName: 'Sky Pillar',
      intro: ['A roar shakes the top of the Sky Pillar!', 'Wild RAYQUAZA appeared!'],
      reversion: 'RAYQUAZA Mega Evolved! The Delta Stream tears across the sky!',
      moves: [['DRAGON ASCENT', 'dive', '#7dff6e'], ['OUTRAGE', 'rage', '#ff5a6e'], ['HYPER BEAM', 'beam', '#fff6a0']],
      mine: ['TACKLE', 'QUICK ATTACK', 'ICE BEAM', 'DRAGON PULSE', 'MOONBLAST', 'DRACO METEOR'], mineCol: ['#ffffff', '#ffffff', '#9ae6ff', '#7a6aff', '#ffaadc', '#ff7a3c'],
      faint: 'RAYQUAZA soared away into the ozone… RAYQUAZA was defeated!', lose: 'You were blown off the Sky Pillar…',
      colors: { hp: '#7dff6e', plate: '#0c3a2a' },
    },
    lugia: {
      id: 249, primal: 249, secs: 10, hardSecs: 8, scale: .72, name: 'LUGIA', primalName: 'LUGIA', lvl: 70, arena: 'whirl', type: 'Psychic',
      pool: /psychic|flying/i,
      partner: 'p249', skin: 'whirl', themeName: 'Whirl Islands',
      intro: ['The sea spins into a giant whirlpool!', 'A silver shape rises out of the eye of the storm…', 'Wild LUGIA appeared!'],
      reversion: "LUGIA is charging AEROBLAST! The wind is screaming. Only 8 seconds now…",
      moves: [['AEROBLAST', 'aero', '#c8e6ff'], ['PSYCHIC', 'psy', '#ff7ae0'], ['HYDRO PUMP', 'hydro', '#4aa8ff']],
      mine: ['TACKLE', 'QUICK ATTACK', 'CRUNCH', 'THUNDERBOLT', 'ICE BEAM', 'DARK PULSE'], mineCol: ['#ffffff', '#ffffff', '#ffe38a', '#ffe14a', '#a8f0ff', '#b05aff'],
      faint: 'LUGIA sank back into the whirlpool… LUGIA was defeated!', lose: 'The whirlpool pulled you under…',
      colors: { hp: '#9ad0ff', plate: '#0e1a33' },
    },
    wishiwashi: {
      id: 2210, primal: 746, secs: 18, name: 'WISHIWASHI', primalName: 'WISHIWASHI', lvl: 40, arena: 'reef', type: 'Water', period: 'day', regen: 3, primalAt: 25, school: true,
      pool: /\bwater\b|fish|habitat is the sea|swift swim/i,
      partner: 'p746', themeName: '', loseNext: 'The school swam off. You can try again today if you have tries left (3 a day).',
      intro: ['Hundreds of tiny fish are swimming together…', "It's a Wishiwashi SCHOOL!", 'Careful: the school heals while you think!'],
      reversion: "You broke up the school! WISHIWASHI is back in its SOLO form. No more healing!",
      moves: [['HYDRO PUMP', 'hydro', '#4aa8ff'], ['BRINE', 'wave', '#7ad0ff'], ['ENDEAVOR', 'pulse', '#ffd24a']],
      mine: ['TACKLE', 'QUICK ATTACK', 'THUNDER SHOCK', 'RAZOR LEAF', 'THUNDERBOLT', 'LEAF STORM'], mineCol: ['#ffffff', '#ffffff', '#ffe14a', '#7dff6e', '#ffe14a', '#7dff6e'],
      faint: 'The last Wishiwashi swam away in tears… WISHIWASHI was defeated!', lose: 'The school swallowed you up…',
      colors: { hp: '#5ab8ff', plate: '#0a2a44' },
    },
    hoopa: {
      id: 720, primal: 2172, secs: 10, name: 'HOOPA', primalName: 'HOOPA UNBOUND', lvl: 60, type: 'Psychic', hp: 100, hearts: 1, rings: 5, period: 'day', primalAt: 20,
      arena: 'sea', arenas: ['sea', 'land', 'sky', 'whirl', 'night'], pools: [/\bwater\b/i, /ground|rock/i, /flying|dragon/i, /psychic|fairy/i, /dark|ghost/i], pool: /./,
      ringNames: ['the Primordial Sea', 'the Desolate Land', 'the Sky Pillar', 'the Whirl Islands', 'the New Moon'],
      partner: 'p720', themeName: '',
      intro: ['HOOPA dove into a golden ring with your partner!', 'Five rings, five worlds. One question each.', 'Miss a single ring and HOOPA gets away!'],
      reversion: 'HOOPA burst out of its bottle! It\'s HOOPA UNBOUND! One last ring!',
      moves: [['HYPERSPACE HOLE', 'pulse', '#ffd84a'], ['SHADOW BALL', 'pulse', '#8a5aff'], ['PSYCHIC', 'psy', '#ff7ae0']],
      mine: ['TACKLE', 'QUICK ATTACK', 'CRUNCH', 'SHADOW BALL', 'DARK PULSE', 'HYPER BEAM'], mineCol: ['#ffffff', '#ffffff', '#ffe38a', '#8a5aff', '#b05aff', '#ffd24a'],
      loseNext: 'It tossed your partner back to you on the way out. HOOPA will be back tomorrow…', faint: 'You caught HOOPA in the last ring! It handed your partner back… and stayed.', lose: 'HOOPA giggled and zipped through its ring…',
      colors: { hp: '#ffd84a', plate: '#2a1440' },
    },
    deoxys: {
      id: 386, primal: 386, secs: 30, name: 'DEOXYS', primalName: 'DEOXYS', lvl: 75, arena: 'space', type: 'Psychic', period: 'day', blitz: 12,
      pool: /./, partner: 'p386', themeName: '',
      intro: ['A meteor split open in the sea…', 'DEOXYS is scanning your brain!', 'Name as many PSYCHIC-type Pokémon as you can in 30 seconds. Get 12 to win!'],
      reversion: '', moves: [['PSYCHO BOOST', 'psy', '#ff7ae0']],
      mine: ['TACKLE'], mineCol: ['#ffffff'],
      loseNext: 'Watch the sky. Another meteor might fall tomorrow.', faint: 'DEOXYS\'s crystal stopped glowing… DEOXYS was defeated!', lose: 'DEOXYS shot back into space…',
      colors: { hp: '#ff6a4a', plate: '#2a0c14' },
    },
    darkrai: {
      id: 491, primal: 491, name: 'DARKRAI', primalName: 'DARKRAI', lvl: 80, arena: 'night', type: 'Dark', hp: 120, secs: 10, hardSecs: 7, nightly: true,
      pool: /dark|black|shadow/i,
      partner: 'p491', skin: 'newmoon', themeName: 'New Moon',
      intro: ['The moon goes out. The sea turns black.', 'You are trapped inside a nightmare!', 'DARKRAI appeared!'],
      reversion: "DARKRAI's Bad Dreams deepen! The nightmare closes in. Only 7 seconds now…",
      moves: [['DARK VOID', 'void', '#8a3aff'], ['DARK PULSE', 'pulse', '#b05aff'], ['NIGHTMARE', 'nightmare', '#ff2a4a']],
      mine: ['TACKLE', 'QUICK ATTACK', 'X-SCISSOR', 'DAZZLING GLEAM', 'AURA SPHERE', 'MOONBLAST'], mineCol: ['#ffffff', '#ffffff', '#b8ff5a', '#ffd6f0', '#6ab8ff', '#ffaadc'],
      faint: 'DARKRAI dissolved into the shadows… DARKRAI was defeated!', lose: 'You sank into an endless nightmare…',
      colors: { hp: '#b05aff', plate: '#1a0a2e' },
    },
  };
  const ST = k => { const s = store.get(); s.eggs = s.eggs || {}; s.eggs[k] = s.eggs[k] || { called: 0, wins: 0, week: 0, tries: 0, paid: 0 }; return s; };
  function triesLeft(k) { const s = ST(k), e = s.eggs[k]; return e.week === perKey(k) ? Math.max(0, 3 - (e.tries || 0)) : 3; }

  // ---------- state ----------
  let root, cv, g, raf = 0, last = 0, T = 0, k = 3, LW = 0, LH = 0, B = null;
  const fx = [], drops = [];
  const px = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  function ellipse(cx, cy, rx, ry, c) { g.fillStyle = c; for (let y = Math.ceil(-ry); y <= Math.floor(ry); y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - y * y / (ry * ry)))); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } }
  function blit(id, x, y, flip, sc = 1, alpha = 1, tintC) {
    const s = PixSpr.get(id), w = Math.round(s.w * sc), h = Math.round(s.h * sc); let src = s.cv;
    if (tintC) { // tint only the sprite's own pixels, on a scratch canvas
      const tc = blit.tc || (blit.tc = document.createElement('canvas')); tc.width = s.cv.width; tc.height = s.cv.height; const t = tc.getContext('2d');
      t.clearRect(0, 0, tc.width, tc.height); t.drawImage(s.cv, 0, 0); t.globalCompositeOperation = 'source-atop'; t.fillStyle = tintC; t.fillRect(0, 0, tc.width, tc.height); t.globalCompositeOperation = 'source-over'; src = tc;
    }
    g.save(); g.globalAlpha = alpha;
    if (flip) { g.translate(Math.round(x), 0); g.scale(-1, 1); g.drawImage(src, -Math.round(w / 2), Math.round(y - h), w, h); } else g.drawImage(src, Math.round(x - w / 2), Math.round(y - h), w, h);
    g.restore(); return { w, h };
  }
  const burst = (x, y, cols, n, sp = 60, gr = 40, s = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (.3 + Math.random()); fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .3, c: cols[i % cols.length], life: 1, d: .8 + Math.random(), gr, s: Math.random() < .3 ? s + 1 : s }); } };

  // ---------- arenas ----------
  function size() { const W = innerWidth, H = innerHeight; k = Math.max(2, Math.round(Math.min(W, H * 1.2) / 260)); LW = Math.ceil(W / k); LH = Math.ceil(H / k); cv.width = LW; cv.height = LH; g.imageSmoothingEnabled = false; }
  const geo = () => { const port = LH > LW; return { bx: LW * (port ? .64 : .68), by: LH * (port ? .36 : .5), px: LW * (port ? .26 : .2), py: LH * (port ? .52 : .62), horizon: LH * (port ? .34 : .44) }; };
  function sky(top, bot, hz) { for (let y = 0; y < hz; y++) { const f = y / hz, i = Math.min(top.length - 2, Math.floor(f * (top.length - 1))), t = f * (top.length - 1) - i; for (let x = 0; x < LW; x += 4) { const c = t > bay(x >> 2, y) ? top[i + 1] : top[i]; g.fillStyle = c; g.fillRect(x, y, 4, 1); } } }
  function arenaSea(dt, G2) {
    const P = B.primal, hz = G2.horizon;
    sky(P ? ['#05070f', '#14102a', '#3a0f22', '#5a1a2a'] : ['#070d1c', '#122440', '#1f3a5a', '#2f5878'], 0, hz);
    if (Math.random() < dt * (P ? .9 : .4)) { B.bolt = { t: .25, x: Math.random() * LW, segs: Array.from({ length: 8 }, () => (Math.random() - .5) * 18) }; SFX.boom(); }
    if (B.bolt) { B.bolt.t -= dt; const b = B.bolt; let x = b.x; g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 8; i++) { const y0 = i * hz / 8, x2 = x + b.segs[i]; for (let j = 0; j < 8; j++) g.fillRect(Math.round(x + (x2 - x) * j / 8), Math.round(y0 + j * hz / 64), 2, 2); x = x2; } if (b.t > .15) { g.fillStyle = 'rgba(220,235,255,.25)'; g.fillRect(0, 0, LW, LH); } if (b.t <= 0) B.bolt = null; }
    // clouds
    for (let i = 0; i < 14; i++) { const x = ((i * 53 + T * (6 + i % 3 * 4)) % (LW + 80)) - 40, y = 4 + (i % 5) * hz * .1, w = 30 + (i * 17) % 40; g.fillStyle = P ? '#1a0d1e' : '#1c2c44'; g.fillRect(Math.round(x), Math.round(y), w, 6); g.fillRect(Math.round(x + w * .2), Math.round(y - 4), Math.round(w * .5), 4); }
    // the sea: rolling bands of waves with foam
    for (let y = Math.floor(hz); y < LH; y++) {
      const f = (y - hz) / (LH - hz), base = P ? [10 + f * 20, 30 + f * 30, 70 + f * 40] : [14 + f * 10, 60 + f * 40, 110 + f * 50];
      g.fillStyle = `rgb(${base.map(Math.round).join(',')})`; g.fillRect(0, y, LW, 1);
      const bh = Math.round(3 + f * 8), band = Math.floor((y - hz) / bh), r = (y - Math.floor(hz)) % bh;
      if (r === 0) for (let x = 0; x < LW; x += 2) { const v = Math.sin(x * (.09 - f * .05) + T * (1.3 + f * 2.2) * (band % 2 ? 1 : -1) + band * 1.7) + Math.sin(x * .017 + band) * .5; if (v > 1.05) px(x, y, P ? '#ff8a9a' : '#e8fbff', 2, 1 + (f > .5 ? 1 : 0)); else if (v > .55) px(x, y, P ? '#5a3a7a' : '#6ab8e0', 2, 1); }
      else if (r === 1) for (let x = (band * 7) % 5; x < LW; x += 5) if (Math.sin(x * .2 + band * 3 + T * 2) > .7) px(x, y, P ? 'rgba(255,120,150,.35)' : 'rgba(200,240,255,.35)', 2, 1);
    }
    // rain
    if (drops.length < (P ? 260 : 160)) for (let i = 0; i < 8; i++) drops.push({ x: Math.random() * (LW + 60), y: -10, v: 160 + Math.random() * 120 });
    g.fillStyle = P ? 'rgba(255,170,190,.55)' : 'rgba(190,225,255,.55)';
    for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.y += d.v * dt; d.x -= d.v * dt * .35; if (d.y > LH) { drops.splice(i, 1); continue; } g.fillRect(Math.round(d.x), Math.round(d.y), 1, 4); }
    if (P) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,40,80,${(.05 + .04 * Math.sin(T * 3)).toFixed(3)})`; g.fillRect(0, 0, LW, LH); g.restore(); }
  }
  function arenaLand(dt, G2) {
    const P = B.primal, hz = G2.horizon;
    sky(P ? ['#3a0802', '#a02a08', '#ff6a1a', '#ffb040'] : ['#2a0c10', '#6a1e14', '#c2481c', '#f08a3a'], 0, hz);
    const sx = LW * .2, sy = hz * .32, sr = 16 + (P ? 8 : 0) + Math.sin(T * 2) * 2; ellipse(sx, sy, sr + 6, sr + 6, 'rgba(255,220,120,.25)'); ellipse(sx, sy, sr, sr, '#fff0b0'); ellipse(sx, sy, sr * .7, sr * .7, '#ffffff');
    for (let i = 0; i < 6; i++) { const x = LW * (i / 6) + 10, h = 18 + (i * 13) % 26; g.fillStyle = '#3a120c'; g.beginPath(); g.moveTo(x - 30, hz); g.lineTo(x, hz - h); g.lineTo(x + 30, hz); g.fill(); if (i % 2) { px(x - 2, hz - h, '#ff7a2a', 4, 2); } }
    // heat shimmer + lava sea with a cracked shore
    for (let y = Math.floor(hz); y < LH; y++) {
      const f = (y - hz) / (LH - hz), off = Math.round(Math.sin(y * .5 + T * 6) * (P ? 2 : 1));
      g.fillStyle = `rgb(${Math.round(120 + f * 60)},${Math.round(30 + f * 20)},${Math.round(10)})`; g.fillRect(off, y, LW, 1);
      const bh = Math.round(4 + f * 9), band = Math.floor((y - hz) / bh), r = (y - Math.floor(hz)) % bh;
      if (r === 0) for (let x = 0; x < LW; x += 2) { const v = Math.sin(x * (.07 - f * .03) + T * (.8 + f) * (band % 2 ? 1 : -1) + band * 2.3) + Math.sin(x * .02 + band) * .6; if (v > 1.1) px(x + off, y, '#ffe27a', 2, 1); else if (v > .5) px(x + off, y, '#ff8a2a', 2, 1); else if (v < -1.2) px(x + off, y, '#3a120c', 2, 2); }
    }
    if (Math.random() < dt * 3) burst(Math.random() * LW, hz + Math.random() * (LH - hz), ['#ffd24a', '#ff7a2a'], 2, 25, -10);
    for (let i = 0; i < 30; i++) { const x = (i * 37 + T * 8 * (1 + i % 3)) % LW, y = LH - ((T * 12 * (1 + i % 4) + i * 41) % LH); px(x, y, i % 3 ? 'rgba(80,60,60,.7)' : 'rgba(255,140,60,.8)'); } // ash and embers
    if (P) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,120,40,${(.06 + .04 * Math.sin(T * 4)).toFixed(3)})`; g.fillRect(0, 0, LW, LH); g.restore(); }
  }
  function arenaSky(dt, G2) {
    const P = B.primal, hz = G2.horizon;
    sky(P ? ['#020812', '#06243a', '#0c4a3a', '#2a7a4a'] : ['#030716', '#0a1a3a', '#1a2e5c', '#3a4a7a'], 0, LH);
    for (let i = 0; i < 70; i++) { const x = (i * 97) % LW, y = (i * 53) % (LH * .7); px(x, y, `rgba(255,255,255,${(.3 + .5 * Math.abs(Math.sin(T * 1.5 + i))).toFixed(2)})`); }
    // the ozone layer / Delta Stream: green and violet ribbons
    for (let r = 0; r < 3; r++) for (let x = 0; x < LW; x += 2) { const y = LH * (.18 + r * .08) + Math.sin(x * .03 + T * (.8 + r * .3) + r) * 10; px(x, y, r === 1 ? 'rgba(120,255,150,.45)' : 'rgba(170,120,255,.35)', 2, 2 + (P ? 2 : 0)); }
    // wind streaks
    for (let i = 0; i < (P ? 40 : 20); i++) { const x = ((i * 61 + T * (140 + i * 7)) % (LW + 60)) - 30, y = (i * 37) % LH; px(x, y, 'rgba(220,255,240,.35)', 10 + (i % 4) * 4, 1); }
    // clouds far below + the top of the Sky Pillar (brick floor seen in perspective)
    for (let y = Math.floor(hz + 20); y < LH; y++) { const f = (y - hz) / (LH - hz); if ((y + Math.round(T * 4)) % 9 < 2) px(0, y, 'rgba(200,210,240,.08)', LW, 1); }
    const top = LH * .72, w0 = LW * .9; g.fillStyle = '#4a4560'; g.beginPath(); g.moveTo(LW / 2 - w0 * .35, top); g.lineTo(LW / 2 + w0 * .35, top); g.lineTo(LW / 2 + w0 * .55, LH); g.lineTo(LW / 2 - w0 * .55, LH); g.fill();
    for (let r = 0; r < 8; r++) { const y = top + r * (LH - top) / 8, ww = w0 * (.35 + .2 * r / 8); g.fillStyle = r % 2 ? '#5a5574' : '#3a3550'; g.fillRect(Math.round(LW / 2 - ww), Math.round(y), Math.round(ww * 2), 1); for (let x = -ww; x < ww; x += 10 + r) px(LW / 2 + x + (r % 2) * 5, y + 1, '#2a2640', 1, Math.max(1, (LH - top) / 8 - 1)); }
    for (const s of [-1, 1]) { const x = LW / 2 + s * w0 * .45; px(x - 4, top - 30, '#6a6584', 8, 32); px(x - 6, top - 34, '#8a85a4', 12, 4); px(x - 2, top - 26, '#2a2640', 2, 20); }
    if (P) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(80,255,150,${(.04 + .03 * Math.sin(T * 3)).toFixed(3)})`; g.fillRect(0, 0, LW, LH); g.restore(); }
  }

  function arenaSpace(dt, G2) {
    const hz = G2.horizon, k = B.form;
    sky(k === 2 ? ['#000004', '#0a0418', '#1a0830', '#2a0c24'] : ['#01010a', '#060620', '#120c34', '#24123a'], 0, hz);
    for (let i = 0; i < 140; i++) { const x = (i * 97 + (k === 2 ? T * 60 * (1 + i % 3) : 0)) % LW, y = (i * 61) % (hz * .95); px(x, y, `rgba(255,255,255,${(.2 + .6 * Math.abs(Math.sin(T * (1 + i % 4) + i))).toFixed(2)})`, k === 2 ? 3 : 1, 1); }
    // DNA helix drifting across the sky
    for (let j = 0; j < 60; j++) { const x = (j * 9 + T * 20) % (LW + 40) - 20, ph = j * .35 + T * 2, y1 = hz * .3 + Math.sin(ph) * 14, y2 = hz * .3 - Math.sin(ph) * 14; px(x, y1, 'rgba(255,120,90,.7)', 2, 2); px(x, y2, 'rgba(90,200,255,.7)', 2, 2); if (j % 3 === 0) for (let q = Math.min(y1, y2); q < Math.max(y1, y2); q += 3) px(x, q, 'rgba(255,255,255,.18)', 1, 1); }
    for (let y = Math.floor(hz); y < LH; y++) { const f = (y - hz) / (LH - hz); g.fillStyle = `rgb(${Math.round(8 + f * 8)},${Math.round(10 + f * 12)},${Math.round(34 + f * 20)})`; g.fillRect(0, y, LW, 1); if (y % 3 === 0) for (let x = (y * 11) % 17; x < LW; x += 17) if (Math.sin(x * .1 + T * 2 + y) > .7) px(x, y, 'rgba(160,180,255,.25)', 6, 1); }
    // the glowing crater where the meteor hit
    const cx = G2.bx, cy = hz + (LH - hz) * .4; for (let r = 5; r > 0; r--) ellipse(cx, cy, r * 16, r * 3.5, `rgba(255,${120 + r * 20},60,${(.06 + (5 - r) * .05).toFixed(2)})`);
    if (Math.random() < dt * 10) fx.push({ x: cx + (Math.random() - .5) * 60, y: cy, vx: (Math.random() - .5) * 20, vy: -40 - Math.random() * 40, c: Math.random() < .5 ? '#ff7a4a' : '#ffd24a', life: 1, d: .7, gr: 0, s: 2 });
    if (k >= 1) { g.fillStyle = `rgba(255,60,60,${(.05 + .04 * Math.sin(T * 8)).toFixed(2)})`; g.fillRect(0, 0, LW, LH); }
  }
  function arenaWhirl(dt, G2) {
    const P = B.primal, hz = G2.horizon;
    sky(['#060a18', '#0e1830', '#1a2a48', '#2a3c5c'], 0, hz);
    for (let i = 0; i < 7; i++) { const cx = ((i * 140 - T * (P ? 40 : 14)) % (LW + 200) + LW + 200) % (LW + 200) - 100, cy = 10 + (i % 3) * hz * .18; g.fillStyle = 'rgba(70,86,120,.55)'; g.fillRect(Math.round(cx), Math.round(cy), 120, 8); g.fillRect(Math.round(cx + 16), Math.round(cy - 5), 80, 5); }
    if (Math.sin(T * 1.3) > .985 || (P && Math.sin(T * 2.1) > .97)) { g.fillStyle = 'rgba(220,235,255,.5)'; g.fillRect(0, 0, LW, hz); }
    for (let y = Math.floor(hz); y < LH; y++) { const f = (y - hz) / (LH - hz); g.fillStyle = `rgb(${Math.round(10 + f * 8)},${Math.round(36 + f * 20)},${Math.round(70 + f * 30)})`; g.fillRect(0, y, LW, 1); }
    // the whirlpool: a spinning spiral centred under Lugia
    const cx = G2.bx, cy = hz + (LH - hz) * .45, spin = T * (P ? 2.6 : 1.5);
    for (let arm = 0; arm < 4; arm++) for (let k = 0; k < 140; k++) { const r = 4 + k * 1.6, an = spin + arm * Math.PI / 2 + k * .09, x = cx + Math.cos(an) * r * 1.9, y = cy + Math.sin(an) * r * .42; if (y < hz + 2 || y > LH) continue; px(x, y, k % 6 < 3 ? 'rgba(200,230,255,.55)' : 'rgba(70,130,190,.5)', 3, 1); }
    ellipse(cx, cy, 16, 4, '#04101e');
    for (let i = 0; i < 4; i++) { const y = hz + 3 + i * 9; for (let x = (i * 7 + Math.floor(T * 30)) % 14; x < LW; x += 14) px(x, y, 'rgba(180,210,255,.25)', 6, 1); }
    // silver feathers on the wind
    if (Math.random() < dt * (P ? 12 : 5)) fx.push({ x: LW + 4, y: Math.random() * LH * .8, vx: -(P ? 260 : 110) - Math.random() * 60, vy: 10 + Math.random() * 20, c: Math.random() < .5 ? '#e8f2ff' : '#9ad0ff', life: 1, d: .25, gr: 0, s: 2 });
    if (P) for (let i = 0; i < 10; i++) { const y = (i * 53 + T * 400) % LH, x = (i * 131 + T * -900) % LW; px((x + LW) % LW, y, 'rgba(255,255,255,.35)', 40, 1); }
  }
  function arenaReef(dt, G2) {
    const hz = G2.horizon;
    sky(['#5ab4ff', '#8fd0ff', '#c4ecff', '#e8f8ff'], 0, hz);
    g.fillStyle = 'rgba(255,240,170,.5)'; g.beginPath(); g.arc(LW * .15, hz * .3, 22, 0, 7); g.fill(); g.fillStyle = '#fff4b0'; g.beginPath(); g.arc(LW * .15, hz * .3, 14, 0, 7); g.fill();
    for (let i = 0; i < 4; i++) { const cx = ((i * 190 + T * 8) % (LW + 160)) - 80, cy = 12 + (i % 2) * 16; g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(Math.round(cx), Math.round(cy), 46, 7); g.fillRect(Math.round(cx + 8), Math.round(cy - 5), 26, 5); }
    for (let y = Math.floor(hz); y < LH; y++) { const f = (y - hz) / (LH - hz); g.fillStyle = `rgb(${Math.round(40 + f * 20)},${Math.round(200 - f * 50)},${Math.round(220 - f * 40)})`; g.fillRect(0, y, LW, 1); if (y % 4 === 0) for (let x = (y * 7 + Math.floor(T * 20)) % 13; x < LW; x += 13) if (Math.sin(x * .2 + y + T * 2) > .5) px(x, y, 'rgba(255,255,255,.35)', 5, 1); }
    // sand, coral and light rays on the floor
    const fl = LH - (LH - hz) * .22; for (let x = 0; x < LW; x += 2) { const h = 2 + Math.sin(x * .05) * 2; px(x, fl - h, '#f0d898', 2, LH - fl + h); }
    for (let i = 0; i < 9; i++) { const x = (i * 97) % LW, h = 10 + (i * 13) % 18; for (let j = 0; j < h; j += 3) px(x + Math.sin(j * .5 + i) * 3, fl - j, i % 3 ? '#ff7a9a' : '#ffb04a', 3, 3); }
    for (let i = 0; i < 5; i++) { const x = (i * 150 + Math.sin(T * .4 + i) * 20) % LW; g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(x, hz); g.lineTo(x + 30, hz); g.lineTo(x + 70, fl); g.lineTo(x + 20, fl); g.fill(); }
  }
  function drawSchool(cx, cy, sc, alpha, hurt) {
    const W = 74 * sc, Hh = 34 * sc;
    for (let y = -Hh; y <= Hh; y += 3) for (let x = -W; x <= W * 1.35; x += 3) {
      const nx = x / W, ny = y / Hh, body = nx * nx + ny * ny * (1 + Math.max(0, nx) * .3) < 1, tail = nx > .85 && Math.abs(ny) < (nx - .85) * 1.9 + .12 && nx < 1.35, fin = nx > -.2 && nx < .25 && ny < -.75 && ny > -1.25 - Math.sin((nx + .2) * 7) * .1;
      if (!body && !tail && !fin) continue;
      const sh = Math.sin(x * .25 + y * .3 + T * 6), c = hurt ? '#ffffff' : sh > .5 ? '#bfe6ff' : sh > -.2 ? '#5ab8ff' : '#2f7fd0';
      g.globalAlpha = alpha; px(cx + x + Math.sin(T * 3 + y * .2) * 1.5, cy + y + Math.sin(T * 2 + x * .1) * 1.2, c, 2, 2);
    }
    g.globalAlpha = alpha; ellipse(cx - W * .62, cy - Hh * .15, 7 * sc, 7 * sc, '#ffffff'); ellipse(cx - W * .66, cy - Hh * .15, 3.4 * sc, 4 * sc, '#0a1a2a'); px(cx - W * .7, cy - Hh * .3, '#ffffff', 2, 2);
    for (let i = 0; i < 6; i++) px(cx - W * .95 + i * 2, cy + Hh * .2 + Math.abs(i - 2.5) * .8, '#0a2a44', 2, 2);
    g.globalAlpha = 1;
  }

  function arenaNight(dt, G2) {
    const P = B.primal, hz = G2.horizon;
    sky(P ? ['#000000', '#07000c', '#140018', '#240626'] : ['#010006', '#05020f', '#0c0620', '#160c30'], 0, hz);
    for (let i = 0; i < 60; i++) { const x = (i * 97) % LW, y = (i * 53) % (hz * .9); if (P && i % 3) continue; px(x, y, `rgba(220,200,255,${(.15 + .4 * Math.abs(Math.sin(T * 1.1 + i))).toFixed(2)})`); }
    // the new moon: a black disc with a thin violet rim
    const mx = LW * .78, my = hz * .3, mr = 14; ellipse(mx, my, mr + 2, mr + 2, P ? 'rgba(255,40,80,.35)' : 'rgba(160,110,255,.3)'); ellipse(mx, my, mr, mr, '#020006');
    // watching eyes in the dark
    for (let i = 0; i < (P ? 9 : 5); i++) { const ph = (T * .3 + i * .41) % 1; if (ph > .6) continue; const x = ((i * 61 + Math.floor(T * .3 + i * .41) * 37) % (LW - 20)) + 10, y = 6 + ((i * 29) % Math.max(8, hz - 14)), op = Math.sin(ph / .6 * Math.PI); if ((ph * 50) % 9 < .35) continue; px(x, y, `rgba(255,40,70,${(op * .9).toFixed(2)})`, 3, 2); px(x + 7, y, `rgba(255,40,70,${(op * .9).toFixed(2)})`, 3, 2); }
    // black sea with drifting violet fog bands
    for (let y = Math.floor(hz); y < LH; y++) {
      const f = (y - hz) / (LH - hz), off = P ? Math.round(Math.sin(y * .35 + T * 5) * 2) : 0;
      g.fillStyle = `rgb(${Math.round(8 + f * 10)},${Math.round(4 + f * 6)},${Math.round(18 + f * 22)})`; g.fillRect(off, y, LW, 1);
      const bh = Math.round(3 + f * 8), band = Math.floor((y - hz) / bh), r = (y - Math.floor(hz)) % bh;
      if (r === 0) for (let x = 0; x < LW; x += 2) { const v = Math.sin(x * (.08 - f * .04) + T * (.9 + f * 1.5) * (band % 2 ? 1 : -1) + band * 1.9) + Math.sin(x * .02 + band) * .5; if (v > 1.1) px(x + off, y, P ? '#ff4a6a' : '#7a5aff', 2, 1); else if (v > .6) px(x + off, y, P ? '#3a0a2a' : '#24184a', 2, 1); }
    }
    for (let i = 0; i < 6; i++) { const x = ((i * 90 + T * (8 + i * 3)) % (LW + 160)) - 80, y = hz + 4 + (i % 3) * (LH - hz) * .28; g.fillStyle = P ? 'rgba(80,10,40,.22)' : 'rgba(60,30,110,.2)'; g.fillRect(Math.round(x), Math.round(y), 120, 5); g.fillRect(Math.round(x + 20), Math.round(y - 3), 70, 3); }
    // shadow wisps rising
    if (Math.random() < dt * (P ? 30 : 14)) fx.push({ x: Math.random() * LW, y: LH, vx: (Math.random() - .5) * 8, vy: -20 - Math.random() * 30, c: Math.random() < .3 ? 'rgba(170,90,255,.5)' : 'rgba(10,0,20,.7)', life: 1, d: .4, gr: 0, s: 2 });
    // nightmare vignette: the edges of the screen close in
    const vg = P ? .55 + .1 * Math.sin(T * 3) : .35; for (let i = 0; i < 6; i++) { const w = Math.round((LW * .06) * (1 - i / 6)); g.fillStyle = `rgba(0,0,0,${(vg * (1 - i / 6)).toFixed(2)})`; g.fillRect(i * w * 0, 0, w + i * 4, LH); g.fillRect(LW - w - i * 4, 0, w + i * 4, LH); }
    if (B.dark > 0) { B.dark -= dt; g.fillStyle = `rgba(0,0,0,${Math.min(.92, B.dark * 1.6).toFixed(2)})`; g.fillRect(0, 0, LW, LH); if (Math.sin(T * 30) > 0) { px(LW * .4, LH * .4, '#ff2a4a', 4, 2); px(LW * .4 + 10, LH * .4, '#ff2a4a', 4, 2); } }
  }

  // ---------- battle rendering ----------
  function drawBattle(dt) {
    const G2 = geo(), D = B.def, AR = D.arenas ? D.arenas[Math.min(B.ring, D.arenas.length - 1)] : D.arena;
    ({ sea: arenaSea, land: arenaLand, sky: arenaSky, night: arenaNight, whirl: arenaWhirl, reef: arenaReef, space: arenaSpace })[AR](dt, G2);
    // the legend
    const id = D.blitz ? [386, 2102, 2104][B.form] : B.primal ? D.primal : D.id, enter = eout(Math.min(1, B.enter)), hurt = B.hurtT > 0;
    let bx = G2.bx + (B.lunge || 0) * (G2.px - G2.bx) * .6, by = G2.by + Math.sin(T * 1.4) * 3 + (1 - enter) * LH * .6 + (B.lunge || 0) * (G2.py - G2.by) * .3;
    if (B.faint) by += B.faint * LH * .5;
    const sc = Math.min(1.6, (LH * .5) / 90) * (B.primal ? 1.08 : 1) * (D.scale || 1);
    if (AR === 'sea') { ellipse(bx, G2.by + 2, 46 * sc, 6, 'rgba(220,245,255,.35)'); }
    if (AR === 'land') { ellipse(bx, G2.by + 2, 42 * sc, 7, 'rgba(40,10,5,.6)'); }
    if (D.rings && !B.faint) { const rr = 46 * sc * (1 + Math.sin(T * 2) * .03), cy = by - 34 * sc; g.save(); g.globalAlpha = .9; ellipse(bx, cy, rr + 4, rr * 1.05 + 4, 'rgba(255,216,74,.25)'); g.globalAlpha = 1; for (let i = 0; i < 48; i++) { const an = i / 48 * 6.283; px(bx + Math.cos(an) * rr, cy + Math.sin(an) * rr * 1.05, i % 4 ? '#ffd84a' : '#fff3b0', 4, 4); } ellipse(bx, cy, rr - 6, rr * 1.05 - 6, `rgba(${B.primal ? '120,30,160' : '60,20,110'},.55)`); g.restore(); }
    const hurtTint = hurt && Math.floor(T * 20) % 2 ? 'rgba(255,255,255,.9)' : null;
    const alpha = B.faint ? Math.max(0, 1 - B.faint * 1.2) : 1;
    if (D.school) { if (!B.primal) { blit(id, bx, by + 4, false, Math.min(sc * .95, (G2.by - 6) / 80), alpha, hurtTint); if (B.phase === 'ask' && B.hp < B.max && Math.random() < .3) fx.push({ x: bx + (Math.random() - .5) * 120 * sc, y: by - 30 * sc + (Math.random() - .5) * 50 * sc, vx: 0, vy: -30, c: '#7dff6e', life: 1, d: 1.4, gr: 0, s: 2 }); } else blit(id, bx, by - 6, false, sc * .55, alpha, hurtTint); }
    else     if (AR === 'sea' && !D.arenas && !B.faint) { g.save(); g.beginPath(); g.rect(0, 0, LW, G2.by + 8); g.clip(); blit(id, bx, G2.by + 8 + Math.sin(T * 1.4) * 3 - (1 - enter) * -LH * .6, false, sc, alpha, hurtTint); g.restore(); }
    else blit(id, bx, by + 2, false, sc, alpha, hurtTint);
    if (AR === 'night' && !B.faint) { for (let i = 0; i < 14; i++) { const an = T * 1.2 + i * .45, rr = 30 * sc + Math.sin(T * 2 + i) * 5; px(bx + Math.cos(an) * rr, by - 34 * sc + Math.sin(an) * rr * .7, B.primal ? 'rgba(255,40,80,.55)' : 'rgba(20,0,30,.75)', 3, 3); } if (Math.sin(T * 2.6) > .3) { px(bx - 6 * sc, by - 58 * sc, '#4dd2ff', 3, 1); } }
    if (B.primal && Math.random() < dt * 12) fx.push({ x: bx + (Math.random() - .5) * 60 * sc, y: by - Math.random() * 60 * sc, vx: 0, vy: -20, c: AR === 'sea' ? '#ff5a7a' : AR === 'land' ? '#ffd24a' : AR === 'night' ? '#ff2a4a' : '#7dff6e', life: 1, d: 1.5, s: 1 });
    // you: your partner on a rock/pillar in the foreground
    const me = B.meId, msc = Math.min(1.4, (LH * .3) / 70);
    ellipse(G2.px, G2.py + 2, 26 * msc, 6, D.arena === 'land' ? '#3a120c' : D.arena === 'sky' ? '#2a2640' : D.arena === 'night' ? '#120a22' : '#26323e');
    const mHurt = B.meHurt > 0 && Math.floor(T * 20) % 2 ? 'rgba(255,80,80,.7)' : null;
    blit(me, G2.px + (B.myLunge || 0) * 14 + (B.meHurt > 0 ? Math.sin(T * 60) * 2 : 0), G2.py + Math.sin(T * 2.4) * 1.5, true, msc, 1, mHurt);
    // projectiles / move effects
    for (let i = B.anims.length - 1; i >= 0; i--) { const a = B.anims[i]; a.t += dt; if (a.draw(a, G2, bx, by, sc) === false || a.t > a.dur) B.anims.splice(i, 1); }
    for (let i = fx.length - 1; i >= 0; i--) { const p = fx[i]; p.life -= dt * p.d; if (p.life <= 0) { fx.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.gr || 0) * dt; px(p.x, p.y, p.c, p.s, p.s); }
    if (B.flash > 0) { g.fillStyle = `rgba(${B.flashC},${Math.min(1, B.flash).toFixed(2)})`; g.fillRect(0, 0, LW, LH); B.flash -= dt * 2; }
  }
  // my attack: a beam/orb from me to the legend, coloured by the move
  function myAttack(tier) {
    const D = B.def, col = D.mineCol[tier], name = D.mine[tier];
    B.anims.push({ t: 0, dur: .9, draw(a, G2, bx, by, sc) {
      const p = Math.min(1, a.t / .45), x = G2.px + (bx - G2.px) * p, y = G2.py - 20 + (by - 30 * sc - G2.py + 20) * p;
      if (a.t < .45) { for (let j = 0; j < 6; j++) px(x - (bx - G2.px) * j * .012, y - (by - G2.py) * j * .012, col, 3 + tier, 3 + tier); }
      else if (!a.hit) { a.hit = 1; burst(bx, by - 30 * sc, [col, '#ffffff'], 30 + tier * 10, 90 + tier * 10, 30, 2); B.flash = .35 + tier * .06; B.flashC = '255,255,255'; Scene.shake(4 + tier * 2); SFX.tier(Math.min(5, tier)); }
    } });
    B.myLunge = 1; setTimeout(() => B && (B.myLunge = 0), 180);
    return name;
  }
  // the legend's attack on a miss
  function bossAttack() {
    const D = B.def, [name, kind0, col] = D.moves[Math.floor(Math.random() * D.moves.length)], kind = ({ aero: 'beam', hydro: 'beam', psy: 'pulse', wave: 'spout' })[kind0] || kind0;
    B.lunge = 1; setTimeout(() => B && (B.lunge = 0), 260);
    B.anims.push({ t: 0, dur: 1.1, draw(a, G2, bx, by, sc) {
      const p = Math.min(1, a.t / .6);
      if (kind === 'pulse') for (let r = 0; r < 4; r++) { const rr = ((p + r * .25) % 1) * Math.hypot(LW, LH) * .6; for (let i = 0; i < 40; i++) { const an = i / 40 * 6.283; px(bx + Math.cos(an) * rr, by - 20 + Math.sin(an) * rr * .6, col, 2, 2); } }
      if (kind === 'bolt' || kind === 'beam') { const w = kind === 'beam' ? 10 : 3; g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = col; g.lineWidth = w * (1 - Math.abs(p - .5)); g.beginPath(); g.moveTo(kind === 'bolt' ? G2.px : bx, kind === 'bolt' ? 0 : by - 30 * sc); for (let i = 1; i <= 6; i++) g.lineTo(G2.px + (kind === 'bolt' ? (Math.random() - .5) * 14 : (bx - G2.px) * (1 - i / 6)), (kind === 'bolt' ? 0 : by - 30 * sc) + (G2.py - 20 - (kind === 'bolt' ? 0 : by - 30 * sc)) * i / 6); g.stroke(); g.restore(); }
      if (kind === 'spout' || kind === 'erupt') for (let i = 0; i < 4; i++) { if (Math.random() < .6) burst(G2.px + (Math.random() - .5) * 60, G2.py, [col, '#ffffff'], 3, 120, 160, 2); }
      if (kind === 'spikes') for (let i = 0; i < 7; i++) { const x = bx + (G2.px - bx) * (i / 7), h = 20 * Math.max(0, Math.min(1, p * 7 - i)); g.fillStyle = col; g.beginPath(); g.moveTo(x - 6, G2.py + 4 - (G2.py - G2.by) * (1 - i / 7) * .3); g.lineTo(x, G2.py + 4 - h - (G2.py - G2.by) * (1 - i / 7) * .3); g.lineTo(x + 6, G2.py + 4 - (G2.py - G2.by) * (1 - i / 7) * .3); g.fill(); }
      if (kind === 'dive' || kind === 'rage') { const x = bx + (G2.px - bx) * p, y = by + (G2.py - by) * p; for (let j = 0; j < 10; j++) px(x - (G2.px - bx) * j * .02, y - (G2.py - by) * j * .02, col, 4, 4); }
      if (kind0 === 'aero' && p < 1) for (let j = 0; j < 10; j++) { const q = (p + j / 10) % 1, x = bx + (G2.px - bx) * q, y = by - 30 * sc + (G2.py - 20 - by + 30 * sc) * q, an = q * 18 + T * 10; px(x + Math.cos(an) * 10, y + Math.sin(an) * 10, '#ffffff', 2, 2); }
      if (kind0 === 'psy') { g.fillStyle = `rgba(255,120,220,${(.18 * Math.sin(p * Math.PI)).toFixed(2)})`; g.fillRect(0, 0, LW, LH); }
      if (kind === 'void') { const x = bx + (G2.px - bx) * p, y = by - 30 * sc + (G2.py - 20 - by + 30 * sc) * p, r = 4 + p * 10; ellipse(x, y, r + 2, r + 2, col); ellipse(x, y, r, r, '#05000a'); for (let j = 0; j < 8; j++) { const an = j / 8 * 6.283 + T * 6; px(x + Math.cos(an) * (r + 4), y + Math.sin(an) * (r + 4), '#d0a0ff', 2, 2); } if (p >= 1) { const q = Math.min(1, (a.t - .6) / .5); ellipse(G2.px, G2.py - 20, 10 + q * 40, 10 + q * 30, `rgba(10,0,20,${(.9 - q * .6).toFixed(2)})`); } }
      if (kind === 'nightmare') { if (p < 1) { for (let j = 0; j < 5; j++) { const x = G2.px + Math.cos(j * 1.3 + T * 4) * (60 * (1 - p) + 8), y = G2.py - 24 + Math.sin(j * 1.3 + T * 4) * (40 * (1 - p) + 6); px(x, y, col, 3, 2); px(x + 6, y, col, 3, 2); } g.fillStyle = `rgba(0,0,0,${(p * .6).toFixed(2)})`; g.fillRect(0, 0, LW, LH); } }
      if (p >= 1 && !a.hit) { a.hit = 1; if (kind === 'void') { B.asleep = 1; B.flashC = '40,0,60'; } if (kind === 'nightmare') B.dark = .9; B.meHurt = .6; B.flash = .5; B.flashC = kind === 'void' ? '40,0,60' : '255,60,60'; Scene.shake(14); SFX.boom(); burst(G2.px, G2.py - 20, [col, '#ffffff', '#ff5a5a'], 40, 100, 40, 2); }
    } });
    return name;
  }

  // ---------- UI ----------
  function build() {
    root = document.createElement('div'); root.id = 'boss';
    root.innerHTML = `<canvas></canvas>
      <div class="bplate them"><b class="bnm"></b><small class="blv"></small><div class="bhp"><span>HP</span><i><em></em></i></div></div>
      <div class="bplate me"><b class="mnm"></b><div class="mhearts"></div></div>
      <button class="ghost brun">Run</button>
      <div class="bpanel">
        <div class="btext" aria-live="polite"></div>
        <div class="bq"><div class="bqt"></div><div class="btimer"><i></i></div>
          <form class="bform" autocomplete="off"><input id="bAns" maxlength="40" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="Name one, fast!"><button class="big-btn">Attack</button></form>
          <div class="sug" id="bSug"></div><p class="bmsg"></p></div>
      </div>`;
    document.body.appendChild(root); cv = root.querySelector('canvas'); g = cv.getContext('2d');
    root.querySelector('.brun').onclick = async () => { if (B && !B.over && await ask(B.practice ? 'Leave this practice battle?' : 'Run away? This counts as one of your 3 tries this week.', { ok: 'Run', no: 'Keep fighting' }) && B && !B.over) finish(false, true); };
    root.querySelector('.bform').onsubmit = e => { e.preventDefault(); submit(); };
    attachSuggest(root.querySelector('#bAns'), root.querySelector('#bSug'), submit, () => B && B.phase === 'ask');
    addEventListener('resize', () => { if (B) size(); });
  }
  function say(t, ms = 1400) { const el = root.querySelector('.btext'); el.textContent = ''; let i = 0; clearInterval(say.iv); say.iv = setInterval(() => { el.textContent = t.slice(0, ++i); if (i % 2) SFX.type(); if (i >= t.length) clearInterval(say.iv); }, 18); return new Promise(r => setTimeout(r, Math.max(ms, t.length * 18 + 500) * Math.min(1.3, SLOW))); }
  function hud() {
    const D = B.def; root.querySelector('.bnm').textContent = B.primal ? D.primalName : D.name; root.querySelector('.blv').textContent = 'Lv' + D.lvl;
    const pc = Math.max(0, B.hp) / B.max, bar = root.querySelector('.bhp em'); bar.style.width = (pc * 100) + '%'; bar.style.background = pc > .5 ? '#5cdc6a' : pc > .2 ? '#ffd23c' : '#ff4d5e';
    root.querySelector('.mnm').textContent = (B.meName || 'YOU').toUpperCase();
    root.querySelector('.mhearts').innerHTML = '<i class="ph"></i>'.repeat(B.hearts) + '<i class="ph e"></i>'.repeat(3 - B.hearts);
  }

  // ---------- flow ----------
  async function start(key, o = {}) {
    if (!o.practice && typeof Flags !== 'undefined' && Flags.blocked('boss')) return;
    if (!root) build(); const D = DEFS[key]; if (!D) return;
    const s = ST(key), e = s.eggs[key]; if (!o.practice) { if (e.week !== perKey(key)) { e.week = perKey(key); e.tries = 0; e.paid = 0; } e.tries = (e.tries || 0) + 1; store.set(s); }
    const meItem = itemOf('partner', Shop.equipped('partner')) || { mon: 129, n: 'Magikarp' };
    B = { key, def: D, hp: D.hp || 100, max: D.hp || 100, hearts: D.hearts || 3, ring: 0, count: 0, form: 0, primal: false, anims: [], enter: 0, used: new Set(), qs: new Set(), phase: 'intro', meId: meItem.mon, meName: meItem.n, flash: 1, flashC: '255,255,255', meHurt: 0, hurtT: 0, over: false, practice: !!o.practice };
    drops.length = 0; fx.length = 0; root.className = 'on ' + D.arena; size(); hud(); root.querySelector('.bq').hidden = true;
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    SFX.roar(D.arena === 'sea' ? .8 : D.arena === 'land' ? .6 : 1.2);
    const me = B; const gone = () => B !== me || me.over; // the player can Run during the intro
    if (B.practice) await say('PRACTICE BATTLE · no tries used, nothing saved.', 1300);
    for (const line of D.intro) { if (gone()) return; await say(line, 1500); }
    if (gone()) return; await say(D.blitz ? `Ready, ${me.meName}? 30 seconds. GO!` : `Go, ${me.meName}! Name a fitting Pokémon in ${D.secs || 5} seconds to attack!`, D.blitz ? 1100 : 1700);
    if (gone()) return; nextQ();
  }
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; T += dt;
    if (!B) return; B.enter += dt * .8; if (B.hurtT > 0) B.hurtT -= dt; if (B.meHurt > 0) B.meHurt -= dt; if (B.faint && B.faint < 1) B.faint += dt * .7;
    g.setTransform(1, 0, 0, 1, 0, 0); drawBattle(dt);
    if (B.def.blitz && B.phase === 'ask' && B.speedK > 1) B.deadline -= dt * 1000 * (B.speedK - 1);
    if (B.portal > 0) { B.portal -= dt * 1.1; const k = 1 - B.portal, R = k * Math.hypot(LW, LH); for (let i = 0; i < 64; i++) { const an = i / 64 * 6.283; px(LW / 2 + Math.cos(an) * R, LH / 2 + Math.sin(an) * R, '#ffd84a', 6, 6); } g.fillStyle = `rgba(255,240,190,${Math.max(0, B.portal * .7).toFixed(2)})`; g.fillRect(0, 0, LW, LH); }
    if (B.phase === 'ask' && B.def.regen && !B.primal && B.hp < B.max) { B.hp = Math.min(B.max, B.hp + B.def.regen * dt); B.regT = (B.regT || 0) + dt; if (B.regT > .2) { B.regT = 0; hud(); } }
    if (B.phase === 'ask') { const left = Math.max(0, B.deadline - performance.now()), f = left / B.dur; const bar = root.querySelector('.btimer i'); bar.style.width = (f * 100) + '%'; bar.style.background = f > .5 ? '#5ce1e6' : f > .25 ? '#ffd23c' : '#ff4d5e'; if (left <= 0) miss(); else if (f < .3 && Math.floor(left / 250) !== B.tk) { B.tk = Math.floor(left / 250); SFX.tick(); } }
  }
  function pickQ() {
    const re = B.def.pools ? B.def.pools[Math.min(B.ring, B.def.pools.length - 1)] : B.def.pool, pool = CATS.map((c, i) => [c, i]).filter(([c, i]) => re.test(c.q) && c.a.length >= 10 && !B.qs.has(i));
    const [c, i] = pool[Math.floor(Math.random() * pool.length)] || [CATS[0], 0]; B.qs.add(i); return [c, i];
  }
  function nextQ() {
    if (!B || B.over) return;
    if (B.def.blitz) { if (!B.blitzOn) { B.blitzOn = 1; B.c = { q: 'Name as many PSYCHIC-type Pokémon as you can!', a: Object.keys(MON).filter(i => +i <= 1025 && /Psychic/.test(MON[i].t)).map(i => [+i, 0]) }; B.used = new Set(); B.dur = B.def.secs * 1000; B.deadline = performance.now() + B.dur; B.speedK = 1; }
      const q = root.querySelector('.bq'), inp = root.querySelector('#bAns'); q.hidden = false; root.querySelector('.bqt').textContent = `${B.c.q}  (${B.count}/${B.def.blitz})`; inp.value = ''; inp.disabled = false; B.phase = 'ask'; setTimeout(() => inp.focus(), 30); return; }
    const [c, ci] = pickQ(); B.c = c; B.ci = ci; B.used = new Set();
    const q = root.querySelector('.bq'), inp = root.querySelector('#bAns'); q.hidden = false; root.querySelector('.bqt').textContent = c.q; root.querySelector('.bmsg').textContent = ''; inp.value = ''; inp.disabled = false;
    q.animate([{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'steps(5)' });
    B.dur = ((B.primal && B.def.hardSecs) || B.def.secs || 5) * 1000; B.deadline = performance.now() + B.dur; B.phase = 'ask'; B.tk = -1; setTimeout(() => inp.focus(), 30);
    if (B.def.rings) root.querySelector('.bmsg').textContent = `Ring ${B.ring + 1} of ${B.def.rings} · ${B.def.ringNames[B.ring]}`;
    const qt = root.querySelector('.bqt'); qt.classList.remove('sleep'); if (B.asleep) { B.asleep = 0; void qt.offsetWidth; qt.classList.add('sleep'); root.querySelector('.bmsg').textContent = "You're fast asleep… the question is slowly coming into focus!"; }
  }
  async function submit() {
    if (!B || B.phase !== 'ask') return; const inp = root.querySelector('#bAns'), v = inp.value.trim(); if (!v) return;
    const r = matchAnswer(B.c, v, B.used);
    if (r.err) { const m = root.querySelector('.bmsg'); m.textContent = r.err; inp.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 160, easing: 'steps(3)' }); SFX.wrong(); inp.select(); return; }
    if (B.def.blitz) {
      B.used.add(r.hit); B.count++; const D = B.def; B.hp = Math.max(0, B.max * (1 - B.count / D.blitz)); B.hurtT = .35; hud(); SFX.gem && SFX.gem(); inp.value = ''; hideBossSug();
      const nm = MON[B.c.a[r.hit][0]].n; root.querySelector('.bqt').textContent = `${B.c.q}  (${B.count}/${D.blitz})`; root.querySelector('.bmsg').textContent = `✓ ${nm}!`;
      const G2 = geo(); for (let i = 0; i < 14; i++) fx.push({ x: G2.bx + (Math.random() - .5) * 40, y: G2.by - 40 + (Math.random() - .5) * 40, vx: (Math.random() - .5) * 160, vy: (Math.random() - .5) * 160, c: '#ff7ae0', life: 1, d: 2, gr: 0, s: 2 });
      if (B.count === 5) { B.form = 1; B.speedK = 1.4; B.flash = .6; B.flashC = '255,80,60'; root.querySelector('.bmsg').textContent = 'DEOXYS changed to ATTACK FORME! The clock is speeding up!'; SFX.roar && SFX.roar(.5); }
      if (B.count === 10) { B.form = 2; B.speedK = 1.8; B.flash = .6; B.flashC = '90,200,255'; root.querySelector('.bmsg').textContent = 'DEOXYS changed to SPEED FORME! Hurry!!'; SFX.roar && SFX.roar(.7); }
      if (B.count >= D.blitz) { B.phase = 'anim'; inp.disabled = true; return win(); }
      return;
    }
    B.phase = 'anim'; inp.disabled = true; hideBossSug();
    const tier = B.c.a[r.hit][1], left = Math.max(0, B.deadline - performance.now()), dmg = Math.round([12, 15, 20, 26, 34, 45][tier] + left / B.dur * 7.5);
    const label = B.c.x ? B.c.a[r.hit][0][0] : MON[B.c.a[r.hit][0]].n;
    const me = B, move = myAttack(tier); await say(`${B.meName} used ${move}! (${label})`, 650);
    if (B !== me || me.over) return; B.hp -= B.def.rings ? B.max / B.def.rings : dmg; B.hurtT = .5; hud();
    await say(tier >= 3 ? "It's super effective!" : tier >= 1 ? 'A solid hit!' : "It's not very effective…", 700);
    if (B !== me || me.over) return; if (B.hp <= .5) return win();
    if (B.def.rings) { B.ring++; B.portal = 1; SFX.whoosh && SFX.whoosh(); await say(`HOOPA zipped through a ring into ${B.def.ringNames[B.ring]}!`, 1300); if (B !== me || me.over) return; }
    if (!B.primal && B.hp <= (B.def.primalAt || 50) + .5) await reversion();
    if (B !== me || me.over) return; nextQ();
  }
  async function miss() {
    if (B && B.def.blitz && B.phase === 'ask') { B.phase = 'anim'; root.querySelector('#bAns').disabled = true; hideBossSug(); const me = B; await say(`Time's up! You named ${B.count} of ${B.def.blitz}.`, 1400); if (B !== me || me.over) return; return lose(); }
    if (!B || B.phase !== 'ask') return; B.phase = 'anim'; const inp = root.querySelector('#bAns'); inp.disabled = true; hideBossSug();
    const me = B; await say(`Time's up!`, 400); if (B !== me || me.over) return;
    const move = bossAttack(); await say(`${B.primal ? B.def.primalName : B.def.name} used ${move}!`, 900);
    if (B !== me || me.over) return; B.hearts--; hud();
    if (B.hearts <= 0) return lose();
    nextQ();
  }
  const hideBossSug = () => { const b = root.querySelector('#bSug'); b.innerHTML = ''; b.classList.remove('on'); };
  async function reversion() {
    root.querySelector('.bq').hidden = true; B.flash = 1.2; B.flashC = '255,255,255'; Scene.shake(18); SFX.gem(); SFX.roar(.5);
    const G2 = geo(); for (let i = 0; i < 3; i++) setTimeout(() => B && burst(G2.bx, G2.by - 40, ['#ffffff', '#ffd84d', B.def.colors.hp], 60, 140, 0, 2), i * 200);
    const me = B; B.primal = true; hud(); await say(me.def.reversion, 1800);
  }
  async function win() {
    B.over = true; B.phase = 'end'; root.querySelector('.bq').hidden = true; B.faint = .01; SFX.roar(.4);
    await say(B.def.faint, 1600);
    const s = ST(B.key), e = s.eggs[B.key], first = !e.wins; let msg = '';
    if (B.practice) msg = 'Practice win! Nothing was saved.';
    else if ((e.wins = (e.wins || 0) + 1), first) { store.set(s); Shop.unlockSecret('partner', B.def.partner); unlockSkin(B.def.skin); msg = `${B.def.name.charAt(0) + B.def.name.slice(1).toLowerCase()} joined you as a secret partner, and the ${B.def.themeName} ocean theme is yours!`; }
    else if (!e.paid) { e.paid = 1; s.pearls = (s.pearls || 0) + 40; store.set(s); Shop.hud(); msg = 'Rematch won! +40 pearls.'; } else { store.set(s); msg = 'Victory! Come back next week for another rematch.'; }
    SFX.gem(); burst(LW / 2, LH / 2, ['#ffd84d', '#ffffff', B.def.colors.hp], 120, 160, 40, 2);
    await say(msg, 2600); finish(true);
  }
  async function lose() { B.over = true; B.phase = 'end'; root.querySelector('.bq').hidden = true; await say(B.def.lose, 1800); const left = triesLeft(B.key); if (B.practice) await say('Practice over. No tries were used.', 1400); else if (B.def.loseNext) await say(B.def.loseNext, 2400); else if (B.def.nightly) await say(`${B.def.name} melted back into the night. Find it again another night, between midnight and 3 am.`, 2200); else await say(left ? `You have ${left} ${left === 1 ? 'try' : 'tries'} left this week.` : `No tries left this week. ${B.def.name} will be back next week.`, 1800); finish(false); }
  function finish(won, ran) {
    const key = B && B.key; cancelAnimationFrame(raf); root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'steps(6)' }).finished.then(() => { root.className = ''; root.style.opacity = ''; });
    const pr = B && B.practice; B = null; if (typeof Eggs !== 'undefined') Eggs.afterBattle(key, won && !pr, ran);
  }
  function unlockSkin(id) { const s = store.get(); s.shop = s.shop || { owned: [], eq: {} }; const key = 'skin:' + id; if (!s.shop.owned.includes(key)) { s.shop.owned.push(key); store.set(s); } }
  return { start, DEFS, triesLeft, weekKey, get active() { return !!B; }, ST };
})();
