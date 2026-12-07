var INTRO_ON = false; // true while the opening dive plays (set by main.js)
const $ = s => document.querySelector(s);
const SET = Object.assign({ music: true, sound: true, haptics: true, ac: matchMedia('(pointer: coarse)').matches, rm: false, intro: true }, (() => { try { return JSON.parse(localStorage.getItem('pokrillion:v1')).set || {}; } catch (e) { return {}; } })());
let RM = matchMedia('(prefers-reduced-motion: reduce)').matches || SET.rm;
const SPEEDS = { chill: 1.6, normal: 1.3, snappy: 1 };
let SLOW = SPEEDS[SET.speed] || 1.3;
document.documentElement.style.setProperty('--slow', SLOW);
{ const raw = Element.prototype.animate; Element.prototype.animate = function (k, o) { if (typeof o === 'number') o = o * SLOW; else if (o && typeof o === 'object') { o = { ...o }; if (o.duration) o.duration *= SLOW; if (o.delay) o.delay *= SLOW; } return raw.call(this, k, o); }; }
const buzz = p => { if (SET.haptics && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
const sleep = ms => new Promise(r => setTimeout(r, RM ? Math.min(ms, 30) : ms * SLOW));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(n).toLocaleString('en-US');

// ---------- tiers ----------
const TIERS = [
  { n: 'Magikarp', p: 10, mon: 129, e: '🫧', c: 'var(--t0)', d: 'The answer everyone splashes out first.' },
  { n: 'Psyduck', p: 15, mon: 54, e: '🦆', c: 'var(--t1)', d: 'The "obscure" pick that half the ocean also picked.' },
  { n: 'Goldeen', p: 30, mon: 118, e: '🐠', c: 'var(--t2)', d: 'A solid catch. Plenty of others swam here too.' },
  { n: 'Lanturn', p: 60, mon: 171, e: '💡', c: 'var(--t3)', d: 'Rare light in dark water.' },
  { n: 'Huntail', p: 85, mon: 367, e: '🦑', c: 'var(--t4)', d: 'A true deep cut.' },
  { n: 'One in a Pokrillion', p: 100, mon: 0, e: '🌟', c: 'var(--t5)', d: 'The hidden gem. Master Ball energy.' },
];
const ZONES = [
  [0, 'THE SUNLIT ZONE', 'Magikarp splash about. Light everywhere.'], [200, 'THE TWILIGHT ZONE', 'Gyarados and Sharpedo hunt here.'],
  [1000, 'THE MIDNIGHT ZONE', "No sunlight. Only Lanturn's glow."], [3800, 'THE WRECK', 'Dhelmise keeps its anchor here.'],
  [4000, 'THE ABYSSAL ZONE', 'Relicanth: unchanged for 100 million years.'], [6000, 'THE HADAL ZONE', 'Something enormous is sleeping below.'],
  [7000, 'THE TRENCH FLOOR', 'Kyogre stirs. A perfect dive.'],
];
const LANDMARKS = [
  [0, 'sea level', 'Wingull overhead'], [60, '', 'Magikarp splash zone'], [150, '', 'Corsola reefs end'], [200, 'twilight zone', 'sunlight fades out'],
  [332, '', 'deepest scuba dive (332 m)'], [500, '', 'Gyarados hunting grounds'], [800, '', 'Sharpedo patrol'], [1000, 'midnight zone', 'total darkness'],
  [1500, '', "Lanturn: 'the deep-sea star'"], [2000, '', 'Chinchou drift in swarms'], [2500, '', 'Huntail & Gorebyss waters'], [3000, '', 'Relicanth sighting'],
  [3800, 'the wreck', 'Dhelmise keeps watch'], [4000, 'abyssal zone', 'water near 2°C'], [5000, '', 'pressure ≈ 500× surface'], [6000, 'hadal zone', 'deepest trenches begin'],
  [6700, '', 'something is sleeping…'], [7000, 'trench floor', 'a perfect dive'],
];

// ---------- storage ----------
const KEY = 'pokrillion:v1';
function saveSet() { const st = store.get(); st.set = SET; store.set(st); RM = matchMedia('(prefers-reduced-motion: reduce)').matches || SET.rm; SLOW = SPEEDS[SET.speed] || 1.3; document.documentElement.style.setProperty('--slow', SLOW); }
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} } };

// ---------- audio ----------
const SFX = (() => {
  let ctx = null, on = SET.sound !== false;
  const ensure = () => { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { on = false; } } if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); };
  function tone(f, d = .12, type = 'sine', vol = .08, f2 = 0, when = 0) {
    if (!on || !ctx) return;
    const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + .05);
  }
  return {
    ensure, toggle() { on = !on; SET.sound = on; saveSet(); return on; }, setOn(v) { on = v; },
    blip() { tone(500 + Math.random() * 500, .06, 'sine', .03, 900 + Math.random() * 400); },
    ping() { tone(1320, .5, 'sine', .07, 1180); tone(660, .4, 'triangle', .03, 0, .02); },
    go() { tone(880, .12, 'square', .04); tone(1320, .2, 'square', .04, 0, .1); },
    wrong() { tone(180, .22, 'sawtooth', .05, 110); },
    throw() { tone(300, .35, 'triangle', .05, 900); },
    pop() { tone(160, .18, 'square', .06, 60); tone(1400, .08, 'sine', .05, 2400, .05); },
    tier(t) { const base = [392, 440, 523, 587, 698, 784][t]; [0, 4, 7, 12].slice(0, 2 + Math.min(2, t)).forEach((s, i) => tone(base * Math.pow(2, s / 12), .4, 'triangle', .06, 0, i * .08)); },
    gem() { [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(523 * Math.pow(2, s / 12), .7, 'sine', .06, 0, i * .07)); tone(130, 1.2, 'sawtooth', .03, 65); },
    splash() { for (let i = 0; i < 6; i++) tone(200 + Math.random() * 600, .25, 'sine', .03, 80, i * .03); },
    miss() { tone(330, .3, 'triangle', .05, 220); tone(247, .4, 'triangle', .05, 165, .2); },
    tick() { tone(1000, .03, 'square', .02); },
    heart(t = 0) { tone(70 + t * 40, .12, 'sine', .07 + t * .05); tone(55 + t * 30, .12, 'sine', .05, 0, .14); },
    zone() { tone(110, 1.4, 'sine', .08, 82); tone(165, 1.2, 'triangle', .03, 0, .1); },
    boom() { tone(90, .5, 'sawtooth', .09, 35); tone(60, .7, 'sine', .1, 30, .02); },
    whoosh() { for (let i = 0; i < 5; i++) tone(300 + i * 160, .5, 'sine', .025, 1400 + i * 200, i * .05); },
    roar(p = 1) { tone(140 * p, .8, 'sawtooth', .06, 70 * p); tone(210 * p, .7, 'square', .03, 90 * p, .05); },
    chime() { [0, 7, 12, 16, 19, 24, 28].forEach((s, i) => tone(392 * Math.pow(2, s / 12), 1.2, 'sine', .035, 0, i * .11)); },
    type() { tone(700 + Math.random() * 120, .025, 'square', .012); },
    note(s) { tone(392 * Math.pow(2, s / 12), .7, 'triangle', .05); tone(392 * Math.pow(2, s / 12) * 2, .5, 'sine', .015); },
  };
})();

// ---------- sprite atlas ----------
const atlas = new Image();
const SP = 96, COLS = 32;
const sxy = id => { const k = id > 2000 ? 1024 + id - 2000 : id - 1; return [(k % COLS) * SP, Math.floor(k / COLS) * SP]; }; // forms (2001+) sit after #1025
function sprHTML(id, size) {
  const [x, y] = sxy(id), k = size / SP;
  return `<i class="spr" style="width:${size}px;height:${size}px;background-image:url(sprites.png);background-size:${COLS * SP * k}px auto;background-position:${-x * k}px ${-y * k}px"></i>`;
}
const tierIcon = (t, size = 44) => t === 5 ? `<i class="ball master" style="width:${size * .7}px;height:${size * .7}px;margin:${size * .15}px"></i>` : sprHTML(TIERS[t].mon, size);

// ================= SKINS =================
const SKY = [[-420, [70, 150, 220]], [-1, [196, 236, 252]]];
const SKINS = {
  classic: { n: 'Kanto Classic', stops: [...SKY, [0, [58, 190, 232]], [60, [24, 150, 207]], [200, [12, 96, 158]], [600, [10, 58, 110]], [1000, [9, 36, 78]], [2000, [8, 22, 52]], [4000, [6, 14, 34]], [7200, [3, 6, 13]]] },
  alola: { n: 'Alola Reef', stops: [[-420, [40, 160, 230]], [-1, [170, 235, 255]], [0, [40, 220, 210]], [60, [20, 190, 200]], [200, [10, 130, 170]], [600, [8, 80, 130]], [1000, [8, 50, 95]], [2000, [7, 30, 62]], [4000, [5, 16, 38]], [7200, [3, 7, 14]]], sun: ['rgba(255,240,170,.4)', '#fff2b8'] },
  sunset: { n: 'Sunset Surface', stops: [[-420, [70, 50, 140]], [-120, [230, 110, 120]], [-1, [255, 190, 120]], [0, [70, 140, 190]], [60, [40, 110, 170]], [200, [24, 72, 130]], [600, [16, 46, 96]], [1000, [12, 30, 70]], [2000, [9, 20, 48]], [4000, [6, 12, 30]], [7200, [3, 5, 12]]], sun: ['rgba(255,140,80,.45)', '#ffcf7a'], sunR: 34, cloud: 'rgba(255,200,190,.8)' },
  storm: { n: 'Galar Storm Sea', stops: [[-420, [40, 48, 62]], [-1, [120, 132, 148]], [0, [50, 92, 110]], [60, [36, 74, 96]], [200, [22, 52, 76]], [600, [14, 36, 58]], [1000, [10, 26, 46]], [2000, [8, 18, 34]], [4000, [6, 11, 24]], [7200, [3, 5, 10]]], sun: ['rgba(200,210,220,.15)', 'rgba(220,230,240,.4)'], cloud: 'rgba(70,78,92,.95)', extras: ['rain', 'lightning'] },
  aurora: { n: 'Aurora Night', stops: [[-420, [6, 10, 30]], [-1, [20, 40, 80]], [0, [16, 60, 100]], [60, [12, 48, 88]], [200, [9, 34, 70]], [600, [7, 24, 54]], [1000, [6, 18, 44]], [2000, [5, 13, 34]], [4000, [4, 9, 24]], [7200, [2, 4, 10]]], sun: ['rgba(220,230,255,.18)', '#e8eeff'], sunR: 16, cloud: 'rgba(40,50,90,.7)', extras: ['stars', 'aurora'] },
  ghost: { n: 'Ghost-Ship Abyss', stops: [[-420, [30, 26, 50]], [-1, [90, 90, 110]], [0, [40, 80, 80]], [60, [30, 66, 70]], [200, [20, 50, 56]], [600, [14, 36, 44]], [1000, [10, 28, 34]], [2000, [7, 20, 26]], [4000, [5, 13, 18]], [7200, [2, 6, 8]]], sun: ['rgba(180,255,210,.15)', '#d8ffe8'], cloud: 'rgba(90,96,110,.8)', extras: ['ghosts', 'stars'] },
  crystal: { n: 'Crystal Depths', stops: [[-420, [60, 40, 120]], [-1, [200, 170, 240]], [0, [90, 120, 220]], [60, [70, 90, 200]], [200, [60, 60, 170]], [600, [48, 36, 130]], [1000, [36, 24, 100]], [2000, [26, 16, 70]], [4000, [16, 10, 44]], [7200, [8, 4, 20]]], sun: ['rgba(255,200,255,.3)', '#ffe6ff'], extras: ['crystals', 'stars'] },
  primordial: { n: 'Primordial Sea', extras: ['rain', 'lightning'], stops: [[-420, [10, 12, 30]], [-1, [40, 46, 70]], [0, [20, 70, 120]], [60, [14, 56, 104]], [200, [10, 40, 84]], [600, [30, 20, 70]], [1000, [50, 12, 50]], [2000, [36, 8, 36]], [4000, [20, 4, 22]], [7200, [8, 2, 10]]], sun: ['rgba(255,80,110,.25)', '#ff8aa0'], cloud: 'rgba(60,66,90,.9)', sunR: 18 },
  desolate: { n: 'Desolate Land', stops: [[-420, [120, 30, 10]], [-1, [255, 170, 80]], [0, [200, 90, 40]], [60, [170, 60, 30]], [200, [130, 40, 24]], [600, [90, 26, 18]], [1000, [64, 18, 14]], [2000, [40, 12, 10]], [4000, [24, 8, 6]], [7200, [10, 3, 2]]], sun: ['rgba(255,240,160,.5)', '#fffbe0'], cloud: 'rgba(255,200,150,.5)', sunR: 40 },
  skypillar: { n: 'Sky Pillar', stops: [[-420, [6, 14, 40]], [-1, [60, 170, 120]], [0, [30, 120, 130]], [60, [20, 96, 120]], [200, [16, 70, 100]], [600, [12, 50, 80]], [1000, [10, 36, 64]], [2000, [8, 26, 48]], [4000, [6, 16, 32]], [7200, [2, 6, 14]]], sun: ['rgba(140,255,170,.3)', '#d8ffe0'], cloud: 'rgba(200,255,220,.7)' },
  whirl: { n: 'Whirl Islands', stops: [[-420, [8, 12, 30]], [-1, [44, 60, 92]], [0, [30, 76, 120]], [60, [22, 62, 106]], [200, [16, 48, 90]], [600, [12, 36, 72]], [1000, [10, 28, 60]], [2000, [8, 20, 46]], [4000, [5, 12, 30]], [7200, [2, 5, 14]]], sun: ['rgba(200,220,255,.18)', 'rgba(230,240,255,.95)'], sunR: 14, cloud: 'rgba(70,86,120,.8)', extras: ['stars', 'whirl'] },
  starfall: { n: 'Starfall Sea', stops: [[-420, [10, 8, 40]], [-1, [40, 40, 110]], [0, [26, 40, 110]], [60, [20, 32, 96]], [200, [16, 26, 80]], [600, [12, 20, 64]], [1000, [10, 16, 52]], [2000, [8, 12, 40]], [4000, [5, 8, 26]], [7200, [2, 3, 12]]], sun: ['rgba(255,240,170,.2)', 'rgba(255,245,200,.95)'], sunR: 12, cloud: 'rgba(60,60,120,.6)', extras: ['stars', 'falling'] },
  newmoon: { n: 'New Moon', stops: [[-420, [4, 2, 10]], [-1, [26, 14, 44]], [0, [24, 20, 60]], [60, [18, 14, 50]], [200, [14, 10, 40]], [600, [12, 6, 32]], [1000, [10, 4, 26]], [2000, [8, 3, 20]], [4000, [5, 2, 12]], [7200, [2, 1, 6]]], sun: ['rgba(120,60,200,.12)', 'rgba(40,20,60,.9)'], sunR: 18, cloud: 'rgba(30,16,50,.85)', extras: ['stars', 'eyes'] },
  shiny: { n: 'Shiny Sea', stops: [[-420, [120, 90, 30]], [-1, [255, 230, 150]], [0, [255, 196, 60]], [60, [230, 150, 40]], [200, [190, 100, 40]], [600, [140, 60, 40]], [1000, [100, 36, 40]], [2000, [60, 20, 34]], [4000, [34, 10, 24]], [7200, [12, 4, 10]]], sun: ['rgba(255,255,255,.5)', '#ffffff'], extras: ['crystals'] },
};
// ================= SCENE =================
const Scene = (() => {
  const cv = $('#sea'), cx = cv.getContext('2d');
  let W = 0, H = 0, S = 2, PPM = .6, anchor = .26, cam = -70, camV = 0, target = -70, t = 0, sprK = 1;
  const tint = new Map(), swimmers = [], bubbles = [], snow = [], fx = [], school = [];
  let rays = 0, raysX = 0, raysY = 0, shakeA = 0, avatar = { id: 129, evo: -1, x: 0, y: 0 }, kyogreWake = 0, onCross = null, lastCam = cam;
  let rng = 1; const rnd = () => (rng = (rng * 16807) % 2147483647) / 2147483647;
  let skin = SKINS.classic, STOPS = skin.stops, trail = 'classic', avatarBase = 129, gold = false;
  function colorAt(m) {
    if (m <= STOPS[0][0]) return STOPS[0][1];
    for (let i = 1; i < STOPS.length; i++) if (m <= STOPS[i][0]) { const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], k = (m - a) / (b - a); return ca.map((v, j) => Math.round(lerp(v, cb[j], k))); }
    return STOPS[STOPS.length - 1][1];
  }
  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const yOf = (m, p = 1) => H * anchor + (m - cam) * PPM * p;

  function resize() {
    const cw = innerWidth, ch = innerHeight;
    S = cw < 700 ? 2 : 2.5; W = Math.ceil(cw / S); H = Math.ceil(ch / S);
    cv.width = W; cv.height = H; cx.imageSmoothingEnabled = false;
    sprK = clamp(cw / 1300, .5, 1);
    PPM = clamp(H / 700, .5, .9);
    avatar.x = W - (cw < 700 ? 64 : 150) / S - 70 * sprK;
  }
  function tinted(id, c, amt, flip) {
    const key = id + '|' + c.join(',') + '|' + amt.toFixed(2) + (flip ? 'f' : '');
    let o = tint.get(key); if (o) return o;
    o = document.createElement('canvas'); o.width = o.height = SP; const g = o.getContext('2d');
    g.imageSmoothingEnabled = false;
    const [x, y] = sxy(id);
    if (flip) { g.translate(SP, 0); g.scale(-1, 1); }
    g.drawImage(atlas, x, y, SP, SP, 0, 0, SP, SP);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (amt > 0) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgb(c, amt); g.fillRect(0, 0, SP, SP); }
    tint.set(key, o); return o;
  }
  // populate the ocean
  const POP = [
    // [ids, fromM, toM, count, speed, scales, opts]
    [[278, 279, 278], -95, -40, 4, 26, [.7, .55], { fly: 1 }],
    [[131], -6, -6, 1, 6, [1], { surf: 1 }], [[54], -3, -3, 1, 5, [.7], { surf: 1 }], [[320], -4, -4, 1, 4, [.9], { surf: 1, spout: 1 }],
    [[129, 129, 129, 118, 119, 120, 222, 370, 223, 211, 963, 116, 779, 594, 978, 746, 746, 7], 12, 190, 26, 14, [.6, .8, .5], {}],
    [[130, 130, 319, 319, 318, 318, 73, 72, 226, 321, 593, 592, 230, 350, 550, 847, 977], 200, 980, 22, 20, [.7, .9, .55], {}],
    [[170, 170, 171, 171, 456, 457, 367, 368, 692, 693, 691, 690, 369, 771, 224, 864, 768, 767, 592], 1000, 3900, 34, 12, [.6, .8, .5], { glowIds: [170, 171, 456, 457] }],
    [[369, 171, 457, 368, 367, 593, 490, 489, 771, 691], 4000, 6500, 18, 8, [.55, .75], { glowIds: [171, 457, 490] }],
  ];
  function populate() {
    snow.length = 0;
    rng = 7; swimmers.length = 0;
    for (const [list, a, b, n, sp, scales, o] of POP) for (let i = 0; i < n; i++) {
      const id = list[Math.floor(rnd() * list.length)], d = lerp(a, b, rnd()), far = rnd() < .35 && !o.surf && !o.fly;
      const dir = rnd() < .5 ? -1 : 1, sc = (far ? .5 : scales[Math.floor(rnd() * scales.length)]);
      const c = colorAt(Math.max(d, 0)), amt = o.fly || o.surf ? 0 : far ? .55 : clamp(d / 9000, 0, .45);
      const big = id === 321 || id === 977 || id === 130;
      swimmers.push({ id, d, x: rnd() * 1400, vx: dir * sp * (.6 + rnd() * .8) * (far ? .5 : 1), sc: big && !far ? sc * 1.4 : sc, p: far ? .72 : 1, ph: rnd() * 9, c, amt, glow: (o.glowIds || []).includes(id), fly: !!o.fly, surf: !!o.surf, spout: !!o.spout, dash: id === 319 || id === 318 });
    }
    swimmers.push({ id: 781, d: 3790, x: 0, fixX: .2, vx: 0, sc: .9, p: 1, ph: 0, c: colorAt(3800), amt: .3, glow: 0 });
    for (let i = 0; i < 150; i++) snow.push({ x: rnd() * 2000, y: rnd() * 1200, v: 3 + rnd() * 6, s: rnd() < .2 ? 2 : 1, w: rnd() * 9 });
  }
  // fx
  function burst(x, y, color, n = 40, kind = 'pix') {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 150;
      fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 1, decay: .5 + Math.random() * .7, c: color, s: kind === 'conf' ? 2 + Math.random() * 2 : 1 + Math.random() * 2, kind, r: Math.random() * 6 });
    }
  }
  function ring(x, y, color, max = 120) { fx.push({ kind: 'ring', x, y, r0: 4, max, life: 1, decay: 1.4, c: color }); }
  function bubbleAt(x, y, n = 6, spread = 8, own = false) { for (let i = 0; i < n && bubbles.length < 110; i++) bubbles.push({ own, x: x + (Math.random() - .5) * spread, y: y + (Math.random() - .5) * spread, v: 18 + Math.random() * 30, r: Math.random() < .3 ? 2 : 1, w: Math.random() * 9 }); }
  function launchSchool() {
    const ids = [129, 746, 456, 370, 118, 129, 746, 223];
    for (let i = 0; i < 34; i++) school.push({ id: ids[i % ids.length], x: W + 20 + i * 9 + Math.random() * 30, y: H * (.3 + .45 * Math.random()), ph: Math.random() * 6, v: 300 + Math.random() * 120, sc: .35 + Math.random() * .35 });
  }
  // draw pieces
  function drawBackground() {
    const g = cx.createLinearGradient(0, 0, 0, H), y0 = yOf(0);
    const N = 10;
    for (let i = 0; i <= N; i++) {
      const y = H * i / N, m = cam + (y - H * anchor) / PPM;
      if (y0 > 0 && y0 < H && Math.abs(y - y0) < H / N) continue;
      g.addColorStop(i / N, rgb(colorAt(m < 0 ? m : Math.max(m, 0))));
    }
    if (y0 > 0 && y0 < H) { g.addColorStop(clamp((y0 - .5) / H, 0, 1), rgb(colorAt(-1))); g.addColorStop(clamp((y0 + .5) / H, 0, 1), rgb(colorAt(0))); }
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  }
  function drawSkyExtras(y0) {
    const ex = skin.extras || [];
    if (ex.includes('stars')) for (let i = 0; i < 70; i++) { const x = (i * 97.3) % W, y = y0 - 20 - ((i * 53.1) % Math.max(10, y0 - 20)); if (y < y0 - 12) { cx.fillStyle = `rgba(255,255,255,${.4 + .5 * Math.abs(Math.sin(t * 1.3 + i))})`; cx.fillRect(Math.round(x), Math.round(y), 1, 1); } }
    if (ex.includes('aurora')) { cx.save(); cx.globalCompositeOperation = 'lighter'; for (let b = 0; b < 3; b++) { cx.beginPath(); for (let x = 0; x <= W; x += 8) { const y = y0 - 70 - b * 14 + Math.sin(x * .02 + t * .5 + b) * 12; x ? cx.lineTo(x, y) : cx.moveTo(x, y); } cx.strokeStyle = ['rgba(80,255,170,.22)', 'rgba(120,200,255,.18)', 'rgba(200,120,255,.14)'][b]; cx.lineWidth = 10; cx.stroke(); } cx.restore(); }
    if (ex.includes('rain')) { cx.fillStyle = 'rgba(200,220,240,.45)'; for (let i = 0; i < 90; i++) { const x = (i * 37.7 + t * 260) % (W + 40) - 20, y = ((i * 71.3 + t * 520) % Math.max(20, y0)); cx.fillRect(Math.round(x - y * .2), Math.round(y), 1, 4); } }
    if (ex.includes('falling')) for (let i = 0; i < 3; i++) { const ph = (t * .35 + i * .33) % 1; if (ph > .3) continue; const q = ph / .3, x = (hash(i * 13 + Math.floor(t * .35 + i * .33)) * .9 + .2) * W - q * W * .25, y = y0 * (.05 + q * .4); for (let j = 0; j < 10; j++) { cx.fillStyle = `rgba(255,250,210,${((1 - j / 10) * (1 - q)).toFixed(2)})`; cx.fillRect(Math.round(x + j * 3), Math.round(y - j * 1.2), 2, 1); } }
    if (ex.includes('whirl')) { const wy = y0 + 6, wx = W * .7; for (let k = 0; k < 60; k++) { const r = 3 + k * .8, an = t * 1.2 + k * .2; cx.fillStyle = 'rgba(200,230,255,.35)'; cx.fillRect(Math.round(wx + Math.cos(an) * r * 2), Math.round(wy + Math.sin(an) * r * .35), 2, 1); } }
    if (ex.includes('eyes')) for (let i = 0; i < 4; i++) { const ph = (t * .23 + i * .37) % 1; if (ph > .55) continue; const x = (hash(i * 7 + Math.floor(t * .23 + i * .37)) * .8 + .1) * W, y = Math.max(8, y0 * (.25 + (i % 3) * .2)), blink = ph > .5 || (ph * 40 % 7 < .25) ? 1 : 2, a = Math.sin(ph / .55 * Math.PI); cx.fillStyle = `rgba(255,40,70,${(a * .85).toFixed(2)})`; cx.fillRect(Math.round(x), Math.round(y), 3, blink); cx.fillRect(Math.round(x + 7), Math.round(y), 3, blink); }
    if (ex.includes('lightning') && Math.sin(t * .9) > .985) { cx.fillStyle = 'rgba(255,255,255,.35)'; cx.fillRect(0, 0, W, Math.max(0, y0)); }
  }
  function drawDeepExtras() {
    const ex = skin.extras || [];
    if (ex.includes('crystals')) { const mTop = cam - H * anchor / PPM; for (let k = Math.floor(Math.max(mTop, 600) / 160); k < Math.floor(mTop / 160) + Math.ceil(H / PPM / 160) + 2; k++) { const m = k * 160, y = yOf(m), x = (hash(k) * W), pul = .5 + .5 * Math.sin(t * 1.4 + k); cx.save(); cx.globalCompositeOperation = 'lighter'; cx.fillStyle = `rgba(255,120,230,${.25 * pul})`; cx.beginPath(); cx.moveTo(x, y - 9); cx.lineTo(x + 4, y); cx.lineTo(x, y + 9); cx.lineTo(x - 4, y); cx.fill(); cx.restore(); } }
    if (ex.includes('ghosts') && cam > 300) { cx.save(); cx.globalCompositeOperation = 'lighter'; const g = cx.createRadialGradient(W * .5, H * .6, 0, W * .5, H * .6, W * .7); g.addColorStop(0, `rgba(90,255,170,${.05 + .03 * Math.sin(t)})`); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H); cx.restore(); }
  }
  function drawSky(y0) {
    if (y0 <= 0) return;
    // sun
    const sx = W * .72, sy = y0 - 70 * PPM * 1.6, sun = skin.sun || ['rgba(255,245,200,.35)', '#fff6cf'];
    cx.fillStyle = sun[0]; cx.beginPath(); cx.arc(sx, sy, skin.sunR || 26, 0, 7); cx.fill();
    cx.fillStyle = sun[1]; cx.beginPath(); cx.arc(sx, sy, (skin.sunR || 26) * .58, 0, 7); cx.fill();
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + t * .15; cx.fillStyle = 'rgba(255,240,180,.5)'; cx.fillRect(Math.round(sx + Math.cos(a) * 22), Math.round(sy + Math.sin(a) * 22), 2, 2); }
    // clouds
    cx.fillStyle = skin.cloud || 'rgba(255,255,255,.85)';
    for (let i = 0; i < 5; i++) {
      const cxp = ((i * 173 + t * (4 + i)) % (W + 120)) - 60, cy = y0 - (40 + i * 13) * PPM * 1.4;
      cx.fillRect(cxp, cy, 34, 6); cx.fillRect(cxp + 6, cy - 4, 18, 4); cx.fillRect(cxp + 20, cy - 7, 10, 4);
    }
    // island + lighthouse
    const ix = W * .16;
    drawSkyExtras(y0);
    cx.fillStyle = '#e8cf8f'; cx.beginPath(); cx.moveTo(ix - 60, y0 + 2); cx.quadraticCurveTo(ix, y0 - 26, ix + 64, y0 + 2); cx.fill();
    cx.fillStyle = '#5bb85a'; cx.beginPath(); cx.moveTo(ix - 36, y0 - 9); cx.quadraticCurveTo(ix, y0 - 27, ix + 38, y0 - 9); cx.lineTo(ix + 30, y0 - 7); cx.quadraticCurveTo(ix, y0 - 22, ix - 30, y0 - 7); cx.fill();
    const lx = ix + 6, ly = y0 - 20;
    for (let i = 0; i < 6; i++) { cx.fillStyle = i % 2 ? '#f4f7fb' : '#ff4d5e'; cx.fillRect(lx - 5 + i * .3, ly - (i + 1) * 8, 10 - i * .6, 8); }
    cx.fillStyle = '#2c3a4d'; cx.fillRect(lx - 6, ly - 52, 12, 4);
    const lampY = ly - 56, a = t * 1.1;
    cx.fillStyle = '#fff2a8'; cx.fillRect(lx - 3, lampY - 3, 6, 6); cx.fillStyle = '#2c3a4d'; cx.fillRect(lx - 5, lampY - 7, 10, 3);
    const k = Math.cos(a);
    if (k > -0.2) {
      cx.save(); cx.globalCompositeOperation = 'lighter';
      const dir = Math.sign(Math.sin(a)) || 1, len = 150 * (0.4 + Math.abs(Math.sin(a)) * .6);
      const gb = cx.createLinearGradient(lx, lampY, lx + dir * len, lampY); gb.addColorStop(0, `rgba(255,240,170,${.5 * (k + .2)})`); gb.addColorStop(1, 'rgba(255,240,170,0)');
      cx.fillStyle = gb; cx.beginPath(); cx.moveTo(lx, lampY - 1); cx.lineTo(lx + dir * len, lampY - 16); cx.lineTo(lx + dir * len, lampY + 14); cx.closePath(); cx.fill(); cx.restore();
    }
    // palm
    cx.fillStyle = '#8a5a2b'; for (let i = 0; i < 9; i++) cx.fillRect(ix - 28 + Math.sin(i * .4) * 3, y0 - 14 - i * 3, 3, 3);
    cx.fillStyle = '#3f9a45'; const px0 = ix - 27, py0 = y0 - 42;
    for (let f = 0; f < 5; f++) { const ang = -2.6 + f * .55 + Math.sin(t * 1.3 + f) * .06; for (let s = 0; s < 7; s++) cx.fillRect(px0 + Math.cos(ang) * s * 3, py0 + Math.sin(ang) * s * 3 + s * s * .25, 3, 2); }
  }
  function drawWaves(y0) {
    if (y0 < -10 || y0 > H + 10) return;
    cx.beginPath(); cx.moveTo(0, H);
    for (let x = 0; x <= W; x += 2) cx.lineTo(x, Math.round(y0 + Math.sin(x * .05 + t * 1.6) * 2 + Math.sin(x * .13 - t * 2.1) * 1));
    cx.lineTo(W, H); cx.closePath();
    const g = cx.createLinearGradient(0, y0 - 4, 0, y0 + 60); g.addColorStop(0, 'rgba(110,222,250,.95)'); g.addColorStop(.25, 'rgba(80,200,240,.35)'); g.addColorStop(1, 'rgba(60,180,230,0)');
    cx.fillStyle = 'rgba(0,0,0,0)';
    cx.save(); cx.clip(); cx.fillStyle = rgb(colorAt(0)); cx.fillRect(0, y0 - 6, W, 7); cx.fillStyle = g; cx.fillRect(0, y0 - 6, W, 70); cx.restore();
  }
  function drawFoam(y0) {
    if (y0 < -10 || y0 > H + 10) return;
    cx.fillStyle = 'rgba(255,255,255,.9)';
    for (let x = 0; x < W; x += 3) { const yy = y0 + Math.sin(x * .05 + t * 1.6) * 2 + Math.sin(x * .13 - t * 2.1); if (Math.sin(x * .21 + t * 3) > .55) cx.fillRect(x, Math.round(yy) - 1, 2, 1); }
    // caustics
    cx.fillStyle = 'rgba(220,250,255,.16)';
    for (let j = 0; j < 7; j++) for (let x = 0; x < W; x += 5) {
      const b = Math.sin(x * .09 + t * 1.7 + j) * Math.sin(x * .047 - t * 1.1 + j * 2.1);
      if (b > .55) cx.fillRect(x, Math.round(y0 + 8 + j * 10 + Math.sin(x * .03 + t + j) * 3), 4, 1);
    }
  }
  function drawUnderIsland(y0) {
    const top = y0, ix = W * .16;
    if (top > H || yOf(170) < 0) return;
    const sg = cx.createLinearGradient(0, top, 0, yOf(190)); sg.addColorStop(0, 'rgba(10,70,100,.5)'); sg.addColorStop(1, 'rgba(10,50,90,0)'); cx.fillStyle = sg;
    cx.beginPath(); cx.moveTo(-10, top); cx.lineTo(ix + 66, top);
    for (let k = 0; k <= 12; k++) { const m = k * 16, xx = ix + 66 + Math.sin(k * 1.7) * 8 + k * 9 - (k > 6 ? (k - 6) * 30 : 0); cx.lineTo(xx, yOf(m)); }
    cx.lineTo(-10, yOf(200)); cx.fill();
    for (let k = 0; k < 9; k++) {
      const bx = ix - 40 + k * 22, by = yOf(70 + (k % 3) * 25);
      cx.fillStyle = k % 2 ? 'rgba(60,170,110,.8)' : 'rgba(40,140,90,.8)';
      for (let s = 0; s < 14; s++) cx.fillRect(Math.round(bx + Math.sin(t * 1.4 + s * .35 + k) * s * .5), Math.round(by - s * 4), 2, 4);
    }
  }
  function drawRays(y0) {
    const a = clamp(1 - cam / 900, 0, 1); if (a <= 0) return;
    cx.save(); cx.globalCompositeOperation = 'lighter';
    const top = Math.max(y0, 0);
    for (let i = 0; i < 7; i++) {
      const bx = W * (i + .5) / 7 + Math.sin(t * .35 + i * 1.7) * 18, w0 = 4, w1 = 34 + (i % 3) * 14, len = H * .95;
      const g = cx.createLinearGradient(0, top, 0, top + len); g.addColorStop(0, `rgba(210,245,255,${.13 * a})`); g.addColorStop(1, 'rgba(210,245,255,0)');
      cx.fillStyle = g; cx.beginPath(); cx.moveTo(bx - w0, top); cx.lineTo(bx + w0, top); cx.lineTo(bx + w1 + 30, top + len); cx.lineTo(bx - w1 + 30, top + len); cx.fill();
    }
    cx.restore();
  }
  const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  function wallW(m, side) {
    if (m < 2400) return -20;
    const base = Math.pow((m - 2400) / 4600, 1.6) * W * (side ? .3 : .1), j = hash(Math.floor(m / 30) + side * 99) * 14 + hash(Math.floor(m / 90) + side * 7) * 22;
    return base + j - 10;
  }
  function drawWalls() {
    const mTop = cam - H * anchor / PPM, mBot = cam + H * (1 - anchor) / PPM;
    if (mBot < 2400) return;
    for (const side of [0, 1]) {
      cx.fillStyle = side ? 'rgba(10,20,40,.95)' : 'rgba(12,24,46,.95)';
      cx.beginPath();
      const xs = side ? W : 0; cx.moveTo(xs, yOf(Math.max(mTop, 2400)));
      for (let m = Math.max(mTop, 2400) - 30; m <= Math.min(mBot + 30, 7100); m += 15) { const w = wallW(m, side); cx.lineTo(side ? W - w : w, yOf(m)); }
      cx.lineTo(xs, yOf(Math.min(mBot + 30, 7100))); cx.fill();
      // glowing tube worms
      for (let m = Math.ceil(Math.max(mTop, 4000) / 120) * 120; m < Math.min(mBot, 7000); m += 120) {
        const w = wallW(m, side), x = side ? W - w + 2 : w - 3, pul = .4 + .6 * Math.abs(Math.sin(t * 1.5 + m));
        cx.fillStyle = `rgba(92,225,230,${.55 * pul})`; cx.fillRect(x, yOf(m), 2, 2);
      }
    }
    // floor
    const fy = yOf(7040);
    if (fy < H) { cx.fillStyle = '#03060d'; cx.fillRect(0, fy, W, H - fy); cx.fillStyle = 'rgba(92,225,230,.12)'; for (let x = 0; x < W; x += 7) cx.fillRect(x, fy + hash(x) * 6, 2, 1); }
    // shipwreck at ~3800 m on left wall
    const wy = yOf(3800);
    if (wy > -80 && wy < H + 80) {
      const wx = wallW(3800, 0) + 10;
      cx.save(); cx.translate(wx + 40, wy); cx.rotate(-.18);
      cx.fillStyle = '#3a2a22'; cx.beginPath(); cx.moveTo(-50, -10); cx.lineTo(50, -16); cx.lineTo(40, 12); cx.lineTo(-40, 14); cx.fill();
      cx.fillStyle = '#4c372c'; cx.fillRect(-46, -14, 92, 4);
      cx.fillStyle = '#2a1f19'; cx.fillRect(-4, -60, 4, 48); cx.fillRect(-20, -44, 30, 3);
      cx.fillStyle = 'rgba(92,225,230,.35)'; for (let i = 0; i < 4; i++) cx.fillRect(-30 + i * 18, -2, 4, 4);
      cx.restore();
    }
  }
  function drawSwimmer(s, dt) {
    if (!s.fixX) {
      let v = s.vx; if (s.dash) v *= 1 + Math.max(0, Math.sin(t * 1.3 + s.ph)) * 3;
      s.x += v * dt; const span = W + 200; if (s.x > span) s.x -= span + 200; if (s.x < -200) s.x += span + 200;
    }
    let y = yOf(s.d, s.p) + Math.sin(t * (s.fly ? 6 : 1.4) + s.ph) * (s.fly ? 3 : 4);
    if (s.surf) y = yOf(0) - 22 * s.sc * sprK + Math.sin(t * 2 + s.ph) * 1.5;
    const size = SP * s.sc * sprK;
    if (y < -size || y > H + size) return;
    const x = s.fixX ? wallW(3800, 0) + 70 : s.x - 100;
    if (s.glow) {
      const pul = .55 + .45 * Math.sin(t * 2.2 + s.ph);
      cx.save(); cx.globalCompositeOperation = 'lighter';
      const gg = cx.createRadialGradient(x + size * .5, y + size * .42, 0, x + size * .5, y + size * .42, size * .9);
      gg.addColorStop(0, `rgba(255,240,150,${.35 * pul})`); gg.addColorStop(.4, `rgba(92,225,230,${.12 * pul})`); gg.addColorStop(1, 'rgba(0,0,0,0)');
      cx.fillStyle = gg; cx.fillRect(x - size * .4, y - size * .5, size * 1.8, size * 1.8); cx.restore();
    }
    const flip = s.vx > 0;
    cx.drawImage(tinted(s.id, s.c, s.glow ? s.amt * .2 : s.amt, flip), Math.round(x), Math.round(y), Math.round(size), Math.round(size));
    if (s.spout && Math.sin(t * .8 + s.ph) > .92) for (let i = 0; i < 2; i++) fx.push({ kind: 'drop', x: x + size * .5, y: y + size * .2, vx: (Math.random() - .5) * 30, vy: -60 - Math.random() * 40, life: 1, decay: 1.2, c: '#dff8ff', s: 1 });
  }
  function drawKyogre() {
    const y = yOf(6720); const size = SP * 3.2 * sprK;
    if (y < -size || y > H + size) return;
    const x = W * .16 - size / 2 + Math.sin(t * .2) * 10, bob = Math.sin(t * .6) * 4;
    const dark = 1 - kyogreWake;
    cx.drawImage(tinted(382, [4, 8, 20], .88, false), Math.round(x), Math.round(y + bob), Math.round(size), Math.round(size));
    if (kyogreWake > 0) { cx.globalAlpha = kyogreWake; cx.drawImage(tinted(382, [0, 0, 0], 0, false), Math.round(x), Math.round(y + bob), Math.round(size), Math.round(size)); cx.globalAlpha = 1; }
    const pul = .5 + .5 * Math.sin(t * 1.6);
    cx.save(); cx.globalCompositeOperation = 'lighter';
    cx.fillStyle = `rgba(255,60,80,${(.35 + .5 * pul) * dark + .1})`;
    cx.fillRect(Math.round(x + size * .32), Math.round(y + bob + size * .43), 3, 2);
    const gg = cx.createRadialGradient(x + size * .5, y + size * .5, 0, x + size * .5, y + size * .5, size * .7);
    gg.addColorStop(0, `rgba(255,70,90,${.08 * pul})`); gg.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = gg; cx.fillRect(x - size * .2, y - size * .2, size * 1.4, size * 1.4);
    cx.restore();
  }
  function drawAvatar(dt) {
    const size = SP * .62 * sprK, y = Math.max(H * anchor, yOf(0) + size * .1), x = avatar.x;
    avatar.y = y; if (avatar.hide) return;
    const tilt = -clamp(camV * .0028, -.5, .85);
    cx.save(); cx.translate(Math.round(x + size / 2), Math.round(y + Math.sin(t * 3) * 2)); cx.rotate(tilt + Math.sin(t * 5) * .04);
    let id = avatar.id, white = false;
    if (avatar.evo < 0 && avatar.id === 129) id = avatarBase;
    if (avatar.evo >= 0) {
      avatar.evo += dt; const e = avatar.evo, per = Math.max(.06, .45 - e * .1);
      white = true; id = Math.floor(e / per) % 2 ? 130 : 129;
      if (e > 3.2) { avatar.evo = -1; avatar.id = 130; white = false; id = 130; burst(x + size / 2, y, '#ffffff', 90, 'conf'); ring(x + size / 2, y, '#fff', 180); }
    }
    const img = white ? tinted(id, [255, 255, 255], 1, false) : gold && id === avatarBase ? tinted(id, [255, 200, 40], .42, false) : tinted(id, [0, 0, 0], 0, false);
    if (gold && !white && Math.random() < dt * 8) fx.push({ kind: 'pix', x: x + Math.random() * size, y: y - size / 2 + Math.random() * size, vx: 0, vy: -20, life: 1, decay: 1.5, c: '#fff6a0', s: 1, r: 0 });
    const sz = id === 130 && !white ? size * 1.35 : size;
    cx.drawImage(img, Math.round(-sz / 2), Math.round(-sz / 2), Math.round(sz), Math.round(sz));
    cx.restore();
    if (bubbles.length < 70 && Math.random() < dt * (2 + Math.min(6, Math.abs(camV) * .006))) bubbleAt(x + size * .1, y - size * .1, 1, 2, true);
  }
  function drawTrail(x, y, b) {
    const c = { hearts: '#ff7aa8', sparks: '#ffe36e', pearls: '#f4f2ea', snow: '#ffffff', ink: '#2a1640' }[trail] || '#fff';
    cx.fillStyle = c;
    if (trail === 'hearts') { cx.fillRect(x - 2, y - 1, 2, 2); cx.fillRect(x + 1, y - 1, 2, 2); cx.fillRect(x - 1, y + 1, 3, 1); cx.fillRect(x, y + 2, 1, 1); }
    else if (trail === 'sparks') { cx.save(); cx.globalCompositeOperation = 'lighter'; cx.fillRect(x, y - 2, 1, 5); cx.fillRect(x - 2, y, 5, 1); cx.restore(); }
    else if (trail === 'pearls') { cx.fillRect(x - 1, y - 1, 3, 3); cx.fillStyle = '#fff'; cx.fillRect(x - 1, y - 1, 1, 1); }
    else if (trail === 'ink') { cx.globalAlpha = .7; cx.fillRect(x - 2, y - 2, 4 + (b.w % 2), 4); cx.globalAlpha = 1; }
    else { cx.fillRect(x, y, 2, 2); }
  }
  function drawParticles(dt) {
    const dy = (cam - lastCam) * PPM;
    // marine snow
    const sa = clamp((cam - 120) / 500, 0, 1) * .8;
    if (sa > 0) for (const s of snow) {
      s.y += s.v * dt - dy * 1.1; s.x += Math.sin(t * .7 + s.w) * 3 * dt;
      if (s.y > H + 4) s.y -= H + 8; if (s.y < -4) s.y += H + 8; const xx = s.x % (W + 4);
      const streak = clamp(Math.abs(dy) * 1.2, 1, 14);
      cx.fillStyle = `rgba(210,230,255,${sa * (s.s > 1 ? .9 : .55)})`; cx.fillRect(xx, s.y, s.s, Math.max(s.s, streak));
    }
    // bubbles
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i]; b.y -= b.v * dt + Math.max(0, dy) * 1.2; b.x += Math.sin(t * 4 + b.w) * 8 * dt;
      if (b.y < Math.max(-6, yOf(0))) { bubbles.splice(i, 1); continue; }
      const bx = Math.round(b.x), by = Math.round(b.y);
      if (b.own && trail !== 'classic') { drawTrail(bx, by, b); continue; }
      cx.fillStyle = 'rgba(220,250,255,.75)';
      if (b.r > 1) { cx.fillRect(bx - 1, by - 2, 2, 1); cx.fillRect(bx - 1, by + 1, 2, 1); cx.fillRect(bx - 2, by - 1, 1, 2); cx.fillRect(bx + 1, by - 1, 1, 2); cx.fillStyle = 'rgba(255,255,255,.9)'; cx.fillRect(bx - 1, by - 1, 1, 1); } else cx.fillRect(bx, by, 1, 1);
    }
    if (bubbles.length < 40 && cam > -20 && Math.random() < dt * 2.2) bubbleAt(Math.random() * W, H + 4, 1, 1);
    // school (sweep)
    for (let i = school.length - 1; i >= 0; i--) {
      const f = school[i]; f.x -= f.v * dt; const size = SP * f.sc * sprK * 1.6;
      const y = f.y + Math.sin(f.x * .03 + f.ph) * 14;
      if (f.x < -size - 10) { school.splice(i, 1); continue; }
      cx.drawImage(tinted(f.id, [0, 0, 0], 0, false), Math.round(f.x), Math.round(y), Math.round(size), Math.round(size));
      if (Math.random() < .15) bubbleAt(f.x + size, y + size / 2, 1, 2);
    }
    // god rays burst (gem)
    if (rays > 0) {
      rays = Math.max(0, rays - dt * .45);
      cx.save(); cx.globalCompositeOperation = 'lighter'; cx.translate(raysX, raysY);
      const cols = ['255,95,210', '139,92,255', '92,225,230', '255,216,77'];
      for (let i = 0; i < 18; i++) { cx.rotate(Math.PI * 2 / 18); cx.fillStyle = `rgba(${cols[i % 4]},${.22 * rays})`; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(-12, -W); cx.lineTo(12, -W); cx.fill(); }
      cx.restore();
    }
    // fx
    for (let i = fx.length - 1; i >= 0; i--) {
      const p = fx[i]; p.life -= p.decay * dt; if (p.life <= 0) { fx.splice(i, 1); continue; }
      if (p.kind === 'ring') { const r = p.r0 + (1 - p.life) * p.max; cx.strokeStyle = p.c; cx.globalAlpha = p.life; cx.lineWidth = 2; cx.beginPath(); cx.arc(p.x, p.y, r, 0, 7); cx.stroke(); cx.globalAlpha = 1; continue; }
      p.vy += (p.kind === 'bub' ? -60 : 160) * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 8;
      cx.globalAlpha = Math.min(1, p.life * 1.6); cx.fillStyle = p.c;
      if (p.kind === 'conf') { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillRect(-p.s, -p.s / 2, p.s * 2, p.s); cx.restore(); }
      else cx.fillRect(Math.round(p.x), Math.round(p.y), Math.ceil(p.s), Math.ceil(p.s));
      cx.globalAlpha = 1;
    }
  }
  // ----- shiny swimmers: a rare, sparkling, hue-shifted Pokémon you can tap -----
  let shiny = null; const shinyImgs = new Map(), shinyBtn = $('#shinyBtn');
  function shinyImg(id, flip) {
    const key = id + (flip ? 'f' : ''); let o = shinyImgs.get(key); if (o) return o;
    o = document.createElement('canvas'); o.width = o.height = SP; const g = o.getContext('2d'); g.imageSmoothingEnabled = false;
    const [x, y] = sxy(id); if (flip) { g.translate(SP, 0); g.scale(-1, 1); } g.drawImage(atlas, x, y, SP, SP, 0, 0, SP, SP); g.setTransform(1, 0, 0, 1, 0, 0);
    try {
      const im = g.getImageData(0, 0, SP, SP), d = im.data, rot = (60 + (id * 53) % 240) / 360;
      for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue; let r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255; const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 2; let h = 0, sat = 0;
        if (mx !== mn) { const dd = mx - mn; sat = l > .5 ? dd / (2 - mx - mn) : dd / (mx + mn); h = mx === r ? (gg - b) / dd + (gg < b ? 6 : 0) : mx === gg ? (b - r) / dd + 2 : (r - gg) / dd + 4; h /= 6; }
        if (sat < .12) continue; h = (h + rot) % 1; sat = Math.min(1, sat * 1.15);
        const q = l < .5 ? l * (1 + sat) : l + sat - l * sat, p = 2 * l - q, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
        d[i] = f(h + 1 / 3) * 255; d[i + 1] = f(h) * 255; d[i + 2] = f(h - 1 / 3) * 255;
      }
      g.putImageData(im, 0, 0);
    } catch (e) {}
    shinyImgs.set(key, o); return o;
  }
  function drawShiny(dt) {
    if (!shiny) { if (shinyBtn && !shinyBtn.hidden) shinyBtn.hidden = true; return; }
    const s = shiny; s.x += s.vx * dt; s.age += dt;
    const size = SP * s.sc * sprK, y = H * s.yf + Math.sin(t * 1.6 + s.ph) * 5;
    if (s.x < -size - 40 || s.x > W + 40 || s.age > 30) { shiny = null; return; }
    const pul = .5 + .5 * Math.sin(t * 5);
    cx.save(); cx.globalCompositeOperation = 'lighter';
    const gg = cx.createRadialGradient(s.x + size / 2, y + size / 2, 0, s.x + size / 2, y + size / 2, size * .8);
    gg.addColorStop(0, `rgba(255,250,200,${.28 + .18 * pul})`); gg.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = gg; cx.fillRect(s.x - size * .3, y - size * .3, size * 1.6, size * 1.6); cx.restore();
    cx.drawImage(shinyImg(s.id, s.vx > 0), Math.round(s.x), Math.round(y), Math.round(size), Math.round(size));
    s.sp -= dt; if (s.sp <= 0) { s.sp = .12; const a = Math.random() * 6.28, r = size * (.3 + Math.random() * .4); fx.push({ kind: 'pix', x: s.x + size / 2 + Math.cos(a) * r, y: y + size / 2 + Math.sin(a) * r, vx: 0, vy: -12, life: 1, decay: 1.6, c: Math.random() < .5 ? '#fff6b0' : '#ffffff', s: 1 + Math.random() * 1.5, r: 0 }); }
    if (shinyBtn) { if (shinyBtn.hidden) shinyBtn.hidden = false; const pad = 14; shinyBtn.style.width = shinyBtn.style.height = (size * S + pad * 2) + 'px'; shinyBtn.style.transform = `translate(${s.x * S - pad}px,${y * S - pad}px)`; }
  }
  let last = 0, running = true, script = null, scriptT = 0, held = false;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; t += dt;
    // spring camera
    const k = 7 / (SLOW * SLOW), c = 2 * Math.sqrt(k) * .92;
    camV += ((target - cam) * k - camV * c) * dt * 1.0; const prev = cam; cam += camV * dt;
    if (RM) { cam = target; camV = 0; }
    if (script) { if (!held) scriptT += dt; const v = script(scriptT); if (v === null) { script = null; cam = target; camV = 0; } else { camV = (v - cam) / Math.max(dt, .001); cam = v; } }
    if (onCross) for (const z of ZONES) if ((prev < z[0] && cam >= z[0]) && z[0] > 0) onCross(z);
    if (cam > 6200) kyogreWake = Math.max(kyogreWake, 0);
    const y0 = yOf(0);
    drawBackground(); drawSky(y0); drawWaves(y0); drawRays(y0); drawUnderIsland(y0);
    for (const s of swimmers) if (s.p < 1) drawSwimmer(s, dt);
    drawWalls(); drawDeepExtras(); drawKyogre();
    for (const s of swimmers) if (s.p >= 1) drawSwimmer(s, dt);
    drawFoam(y0); drawAvatar(dt); drawShiny(dt); drawParticles(dt);
    lastCam = cam;
    if (shakeA > .2) { const sh = $('#shake'); sh.style.transform = `translate(${(Math.random() - .5) * shakeA}px,${(Math.random() - .5) * shakeA}px)`; shakeA *= Math.pow(.02, dt); if (shakeA <= .2) sh.style.transform = ''; }
    Ruler.update(cam);
    if (running) rafId = requestAnimationFrame(frame);
  }
  let rafId = 0;
  document.addEventListener('visibilitychange', () => { if (document.hidden) { running = false; cancelAnimationFrame(rafId); } else if (!running) { running = true; last = performance.now(); cancelAnimationFrame(rafId); rafId = requestAnimationFrame(frame); } });
  return {
    init() { resize(); populate(); addEventListener('resize', resize); rafId = requestAnimationFrame(t0 => { last = t0; frame(t0); }); },
    setTarget(m) { target = m; }, get cam() { return cam; }, get target() { return target; },
    jump(m) { cam = target = m; camV = 0; },
    toCanvas(el) { const r = el.getBoundingClientRect(); return [(r.left + r.width / 2) / S, (r.top + r.height / 2) / S]; },
    burst, ring, bubbleAt, launchSchool, colorAt,
    shake(a) { if (!RM) shakeA = a; }, gemRays(x, y) { rays = 1; raysX = x; raysY = y; },
    get cssPerM() { return PPM * S; },
    // positions for the easter eggs, in CSS px
    sunPos() { return { x: W * .72 * S, y: (yOf(0) - 70 * PPM * 1.6) * S, r: (skin.sunR || 26) * S }; },
    islandPos() { return { x: W * .16 * S, y: (yOf(0) - 12) * S, w: 124 * S, h: 30 * S }; },
    waterY() { return yOf(0) * S; },
    avatarPos() { const size = SP * .62 * sprK; return { x: (avatar.x + size / 2) * S, y: avatar.y * S, r: size * .55 * S, id: avatar.id }; },
    kyogrePos() { const y = yOf(6720), size = SP * 3.2 * sprK; return { x: (W * .16 + Math.sin(t * .2) * 10) * S, y: (y + size * .5) * S, r: size * .42 * S, vis: y > -size && y < H }; },
    surfIds() { return swimmers.filter(s => s.surf).map(s => s.id); },
    swimAt(i) { const s = swimmers[i]; if (!s || s.fixX || s.p < 1 || s.fly) return null; const size = SP * s.sc * sprK; let y = yOf(s.d, s.p) + Math.sin(t * 1.4 + s.ph) * 4; if (s.surf) y = yOf(0) - 22 * s.sc * sprK + Math.sin(t * 2 + s.ph) * 1.5; if (y < -size || y > H + size) return null; return { id: s.id, x: (s.x - 100 + size / 2) * S, y: (y + size / 2) * S, r: size * .45 * S }; },
    swimCount() { return swimmers.length; },
    swimmerPos(id) { const s = swimmers.find(q => q.id === id && q.surf); if (!s) return null; const size = SP * s.sc * sprK, y = yOf(0) - 22 * s.sc * sprK; return { x: (s.x - 100 + size / 2) * S, y: (y + size / 2) * S, r: size * .45 * S }; },
    get S() { return S; },
    lamp() { return { x: (W * .16 + 6) * S, y: (yOf(0) - 76) * S, s: S, base: (yOf(0) - 20) * S }; }, // the lighthouse light, in CSS px (the Hall of Origin easter egg)
    splash() { const y = yOf(0), x = avatar.x + 30; for (let i = 0; i < 40; i++) fx.push({ kind: 'drop', x: x + (Math.random() - .5) * 20, y, vx: (Math.random() - .5) * 120, vy: -60 - Math.random() * 140, life: 1, decay: .8, c: '#e9fbff', s: 1 + Math.random() }); bubbleAt(x, y + 20, 30, 30); },
    evolve() { if (avatarBase === 129) avatar.evo = 0; }, resetAvatar() { avatar.id = 129; avatar.evo = -1; avatar.hide = false; }, hideAvatar(v) { avatar.hide = !!v; }, wake(v) { kyogreWake = v; },
    setSkin(k) { skin = SKINS[k] || SKINS.classic; STOPS = skin.stops; if (W) populate(); },
    setLook(o) { if (o.avatar) avatarBase = o.avatar; if (o.trail) trail = o.trail; if ('gold' in o) gold = o.gold; },
    play(fn) { script = fn; scriptT = 0; }, set hold(v) { held = !!v; }, stopScript() { script = null; }, get scripted() { return !!script; },
    set onCross(f) { onCross = f; },
    spawnShiny(id) { if (shiny || !W) return false; const dir = Math.random() < .5 ? 1 : -1, sc = .8; shiny = { id, sc, x: dir > 0 ? -SP * sc * sprK - 10 : W + 10, vx: dir * (W / 11), yf: .3 + Math.random() * .45, ph: Math.random() * 6, age: 0, sp: 0 }; return true; },
    catchShiny() { if (!shiny) return null; const s = shiny, size = SP * s.sc * sprK, x = s.x + size / 2, y = H * s.yf + size / 2; shiny = null; burst(x, y, '#fff6b0', 50, 'conf'); ring(x, y, '#ffffff', 90); return { id: s.id }; },
    get shinyActive() { return !!shiny; },
    debugJump(m) { cam = target = m; camV = 0; lastCam = m; },
  };
})();
// ================= RULER =================
const Ruler = (() => {
  const inner = $('#rulerIn'), youM = $('#youM'), hD = $('#hDepth'); let px = 1.2, built = false, lastH = 0;
  function build() {
    px = Scene.cssPerM;
    let h = '';
    for (let m = 0; m <= 7000; m += 100) h += `<i class="tick${m % 500 === 0 ? ' big' : ''}" style="top:${m * px}px;width:${m % 500 === 0 ? 16 : 8}px"></i>` + (m % 500 === 0 && !LANDMARKS.some(l => l[0] === m) ? `<span class="mtr" style="top:${m * px}px;right:22px">${m}</span>` : '');
    for (const [m, z, label] of LANDMARKS) h += `<div class="lm${z ? ' zone' : ''}" style="top:${m * px}px">${z ? `<b>${esc(z.toUpperCase())}</b>` : ''}${esc(label)} <span style="color:var(--dim)">${m} m</span></div>`;
    inner.innerHTML = h; built = true; lastH = innerHeight;
  }
  return {
    update(cam) {
      if (!built || lastH !== innerHeight) build();
      const anchorPx = innerHeight * .26;
      inner.style.transform = `translateY(${anchorPx - Math.max(cam, -200) * px}px)`;
      youM.textContent = fmt(Math.max(0, cam)) + ' m'; hD.textContent = fmt(Math.max(0, cam));
      if (Math.abs(px - Scene.cssPerM) > .001) built = false;
    },
    set ppm(v) { px = v; built = false; },
  };
})();

// ================= DATA =================
let MON = {}, CATS = [], NAMEIDX = new Map(), MONLIST = [], NAMELIST = [], FORMLIST = [];
const FI = { base: {}, forms: {} };
const nrm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/♀/g, 'f').replace(/♂/g, 'm').toLowerCase().replace(/pok[eé]mon/g, '').replace(/[^a-z0-9]/g, '');
const MODS = new Set(['mega', 'primal', 'gigantamax', 'gmax', 'alolan', 'alola', 'galarian', 'galar', 'hisuian', 'hisui', 'paldean', 'paldea', 'shadow', 'shiny', 'origin', 'therian', 'incarnate', 'baby', 'a', 'an', 'the']);
function addName(k, id) { if (!k) return; const a = NAMEIDX.get(k) || []; if (!a.includes(id)) a.push(id); NAMEIDX.set(k, a); }
function dl(a, b, max) { // damerau-levenshtein with cutoff
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = []; for (let i = 0; i <= a.length; i++) { d[i] = [i]; }
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) { let rowMin = 99; for (let j = 1; j <= b.length; j++) {
    const c = a[i - 1] === b[j - 1] ? 0 : 1; d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    rowMin = Math.min(rowMin, d[i][j]); } if (rowMin > max) return max + 1; }
  return d[a.length][b.length];
}
const tol = k => k.length <= 4 ? 0 : k.length <= 7 ? 1 : 2;
function fuzzy(key, keys, val = k => k) { // unique-best rule: ties between different targets return null
  let best = null, bd = 99, tie = false;
  for (const k of keys) { const m = Math.min(tol(key), tol(k)); if (m === 0) continue; const d = dl(key, k, m); if (d > m) continue; if (d < bd) { bd = d; best = k; tie = false; } else if (d === bd && val(k) !== val(best)) tie = true; }
  return tie ? null : best;
}
function keysOf(input) {
  const raw = input.toLowerCase().replace(/[-_]/g, ' ').split(/\s+/).filter(Boolean);
  const keys = [nrm(input)]; const tk = raw.filter(w => !MODS.has(w)); keys.push(nrm(tk.join(' ')));
  if (tk.length > 1 && /^[xyz]$/.test(tk[tk.length - 1])) keys.push(nrm(tk.slice(0, -1).join(' ')));
  return keys.filter(Boolean);
}
// Returns {hit, interp} | {err, cls}
function matchAnswer(c, v, used) {
  const isUsed = i => used && used.has(i);
  if (c.x) {
    const k = nrm(v); let hit = c.a.findIndex(([al]) => al.some(x => nrm(x) === k)), interp = '';
    if (hit < 0) { const keys = new Map(); c.a.forEach(([al], i) => al.forEach(x => keys.set(nrm(x), i))); const f = fuzzy(k, keys.keys(), x => keys.get(x)); if (f) { hit = keys.get(f); interp = c.a[hit][0][0]; } }
    if (hit < 0) return { err: `"${v}" isn't on our list. Try another!`, cls: 'bad' };
    if (isUsed(hit)) return { err: `${c.a[hit][0][0]} was already used!`, cls: 'meh' };
    return { hit, interp };
  }
  const keys = keysOf(v);
  if (!keys.length) return { err: 'Type a Pokémon name (letters, not just symbols).', cls: 'bad' };
  for (const k of keys) if (NAMEIDX.has(k)) {
    const ids = NAMEIDX.get(k), r = PKS.pickHit(c, ids, FI, i => MON[i].n);
    if (!r) return { err: `${MON[ids[0]].n} doesn't fit this one. Try again!`, cls: 'meh' };
    if (isUsed(r.hit)) return { err: `${MON[c.a[r.hit][0]].n} was already used!`, cls: 'meh' };
    return r;
  }
  const last = keys[keys.length - 1];
  // typo? prefer a unique valid answer in this category
  const ck = new Map(); c.a.forEach(([id], i) => ck.set(nrm(MON[id].n), i));
  const f = fuzzy(last, ck.keys(), x => ck.get(x));
  if (f) { const hit = ck.get(f); if (isUsed(hit)) return { err: `${MON[c.a[hit][0]].n} was already used!`, cls: 'meh' }; return { hit, interp: MON[c.a[hit][0]].n }; }
  const g = fuzzy(last, NAMEIDX.keys(), x => NAMEIDX.get(x)[0]);
  if (g) return { err: `${MON[NAMEIDX.get(g)[0]].n} doesn't fit this one. Try again!`, cls: 'meh' };
  return { err: `We don't know a Pokémon called "${v}".`, cls: 'bad' };
}
function resolveMon(input) {
  const raw = input.toLowerCase().replace(/[-_]/g, ' ').split(/\s+/).filter(Boolean);
  const keys = [nrm(input)];
  let tk = raw.filter(w => !MODS.has(w)); keys.push(nrm(tk.join(' ')));
  if (tk.length > 1 && /^[xyz]$/.test(tk[tk.length - 1])) keys.push(nrm(tk.slice(0, -1).join(' ')));
  for (const k of keys) if (NAMEIDX.has(k)) return NAMEIDX.get(k);
  const f = fuzzy(keys[keys.length - 1], NAMEIDX.keys());
  return f ? NAMEIDX.get(f) : null;
}

// ================= GAME =================
const FAM_W_OLD = { type: 2, color: 1.2, gen: 1, combo: 3, shape: 1, dex: 1.4, legend: 1.6, group: 1.6, forms: 2, go: 2, anime: 2, evo: 1.1, stats: 1, size: .8, ability: 1, name: 1.5, real: 1.3, world: 1, people: 1, games: .6, moves: 1.2 };
const PACKS = [
  { id: 'go', n: 'Pokémon GO', d: 'Shadows, buddies, evolution items, regionals', mon: 25, f: ['go'], extra: q => /GO/.test(q) },
  { id: 'anime', n: 'Anime & trainers', d: "Ash's crew, Team Rocket, Gym Leaders, Champions", mon: 52, f: ['anime', 'people'] },
  { id: 'forms', n: 'Megas, forms & DLC', d: 'Z-A Megas, Gigantamax, regional forms, DLC', mon: 6, f: ['forms'], extra: q => /DLC|Teal|Hisui|regional/.test(q) },
  { id: 'legend', n: 'Legends & lore', d: 'Box art, Ultra Beasts, Paradox, pseudos, starters', mon: 150, f: ['legend', 'group'] },
  { id: 'colors', n: 'Types & colors', d: 'Every type, color, shape and combo', mon: 133, f: ['type', 'color', 'combo', 'shape'] },
  { id: 'battle', n: 'Battle nerd', d: 'Stats, abilities, moves, evolution methods', mon: 448, f: ['stats', 'ability', 'moves', 'evo'] },
  { id: 'names', n: 'Name game', d: 'Starts with, ends with, hidden names', mon: 201, f: ['name'] },
  { id: 'world', n: 'The wider world', d: 'Regions, items, games, real animals, sizes', mon: 143, f: ['world', 'games', 'real', 'size', 'gen', 'dex'] },
];
const mulberry = PKS.mulberry;
// Unlimited/packs skip the prompts you've seen in your last ~150 dives' worth of prompts, so repeats are rare
function pick7(r, filter) {
  let rq = []; try { rq = JSON.parse(localStorage.getItem('pkr_recentQ')) || []; } catch (e) {}
  const seen = new Set(rq);
  let out = PKS.pick7(CATS, r, filter, (c, i) => seen.has(i));
  if (out.length < 7) out = PKS.pick7(CATS, r, filter);
  try { localStorage.setItem('pkr_recentQ', JSON.stringify(rq.concat(out).slice(-300))); } catch (e) {}
  return out;
}
let BASE = null;
const planFor = day => PKS.dailyPlan(CATS, day);
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const diveNo = () => { const d = new Date(); const a = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()), b = Date.UTC(2026, 11, 1); return Math.floor((a - b) / 864e5) + 1; };

let G = null; // game state
const screens = ['home', 'play', 'results', 'party'];
function show(id) { const prev = document.body.dataset.screen; if (prev && prev !== id && typeof Wipe !== 'undefined') Wipe.reveal(id === 'play' && typeof Duel !== 'undefined' && Duel.opp ? 'duel' : id); document.body.dataset.screen = id; screens.forEach(s => $('#' + s).classList.toggle('show', s === id)); $('#hudStat').style.visibility = id === 'home' ? 'hidden' : 'visible'; }
function setHud() {
  $('#hScore').textContent = fmt(G ? G.shown : 0); $('#hDepth').textContent = fmt(Math.max(0, Scene.cam));
  if (!G) { $('#dots').innerHTML = ''; return; }
  $('#dots').innerHTML = G.list.map((_, i) => { const r = G.res[i]; return `<i class="${i === G.idx && !G.done ? 'on' : ''} ${r ? (r.t < 0 ? 'miss' : 't' + r.t) : ''}"></i>`; }).join('');
}
function tickTo(el, from, to, ms, suffix = '') {
  const t0 = performance.now();
  return new Promise(res => { const f = now => { const k = clamp((now - t0) / (RM ? 1 : ms * SLOW), 0, 1), e = 1 - Math.pow(2, -10 * k); el.textContent = fmt(lerp(from, to, k >= 1 ? 1 : e)) + suffix; if (k < 1) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
}

// ---- sweep transition (wave curtain + fish school) ----
function wavePath(ph) {
  let d = 'M 100 0 L 18 0 '; for (let y = 0; y <= 100; y += 4) d += `L ${10 + Math.sin(y * .16 + ph) * 5 + Math.sin(y * .05 + ph * .7) * 4} ${y} `;
  return d + 'L 18 100 L 100 100 Z';
}
function foamPath(ph) { let d = ''; for (let y = 0; y <= 100; y += 4) d += `${y ? 'L' : 'M'} ${10 + Math.sin(y * .16 + ph) * 5 + Math.sin(y * .05 + ph * .7) * 4} ${y} `; return d; }
async function sweep(mid) {
  if (RM) { await mid(); return; }
  const el = $('#sweep'), p = $('#swp'), f = $('#swf'); let ph = 0, run = true;
  const anim = () => { ph += .12; p.setAttribute('d', wavePath(ph)); f.setAttribute('d', foamPath(ph)); if (run) requestAnimationFrame(anim); }; anim();
  Scene.launchSchool(); SFX.splash();
  await el.animate([{ transform: 'translateX(110%)' }, { transform: 'translateX(-12%)' }], { duration: 520, easing: 'cubic-bezier(.55,0,.35,1)', fill: 'forwards' }).finished;
  await mid();
  await el.animate([{ transform: 'translateX(-12%)' }, { transform: 'translateX(-125%)' }], { duration: 560, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished;
  el.style.transform = 'translateX(110%)'; el.getAnimations().forEach(a => a.cancel()); run = false;
}
// ---- zone banners ----
let bannerQ = Promise.resolve();
Scene.onCross = z => {
  if (typeof INTRO_ON !== 'undefined' && INTRO_ON) return;
  bannerQ = bannerQ.then(async () => {
    $('#bTitle').textContent = z[1]; $('#bSub').textContent = z[2]; SFX.zone();
    const b = $('#banner');
    await b.animate([{ opacity: 0, filter: 'blur(12px)', transform: 'scale(1.15)', letterSpacing: '.6em' }, { opacity: 1, filter: 'blur(0)', transform: 'scale(1)' }], { duration: RM ? 1 : 700, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }).finished;
    await sleep(1000);
    await b.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-14px)' }], { duration: RM ? 1 : 600, fill: 'forwards' }).finished;
  });
};

// ---- dive flow ----
// The Daily Dive can't be paused or replayed: progress is saved after every prompt, and each prompt's
// clock is fixed to real time the moment it appears. Leaving and coming back resumes where you were.
const DailyRun = {
  get() { const r = store.get().dailyRun; return r && r.day === todayKey() ? r : null; },
  save(dl) { if (!G || G.mode !== 'daily') return; const st = store.get(), prev = st.dailyRun && st.dailyRun.day === todayKey() ? st.dailyRun : {};
    st.dailyRun = { day: todayKey(), idx: G.idx, res: G.res.map(r => r ? { t: r.t, label: r.label, q: r.q, ci: r.ci, id: r.id } : null), dl: dl !== undefined ? dl : prev.idx === G.idx ? prev.dl : null }; store.set(st); },
  clear() { const st = store.get(); if (st.dailyRun) { delete st.dailyRun; store.set(st); } },
};
function startDive(mode, idxs, meta = {}) {
  if (typeof Flags !== 'undefined' && !meta.resume && Flags.blocked(mode === 'daily' ? 'daily' : mode === 'unlimited' || mode === 'pack' ? 'unlimited' : '_')) return;
  SFX.ensure(); Scene.resetAvatar(); Scene.wake(0); closeModal();
  G = { mode, list: idxs, idx: 0, score: 0, shown: 0, res: [], meta, done: false, relaxed: !!meta.relaxed, hook: meta.hook || null, onFinish: meta.onFinish || null };
  Shop.applyLook();
  if (!Shop.equipped('avatar').startsWith('gold') && Math.random() < 1 / 512) { Scene.setLook({ gold: true }); G.shiny = true; setTimeout(() => toast('✨ A shiny diver! (1 in 512)'), 1600); }
  if (meta.resume) { const r = meta.resume; G.res = r.res.slice(); G.idx = r.res.filter(Boolean).length; G.score = G.shown = r.res.reduce((s, x) => s + (x && x.t >= 0 ? TIERS[x.t].p : 0), 0); G.resumeDl = r.idx === G.idx ? r.dl : null; }
  const fromAbove = Scene.cam < 0;
  show('play'); setHud();
  if (meta.resume) { Scene.setTarget(G.score * 10); if (G.idx >= 7) { finish(); return; } }
  Scene.setTarget(0);
  if (fromAbove) setTimeout(() => { Scene.splash(); SFX.splash(); }, RM ? 0 : 450);
  showPrompt(true);
}
function promptHTML(q) { return q.split(' ').map((w, i) => `<span class="w" style="--i:${i}">${esc(w)}</span>`).join(' '); }
async function showPrompt(first) {
  const c = CATS[G.list[G.idx]];
  const swap = async () => {
    if (!G) return; // the diver left during the transition
    $('#pMeta').textContent = `${G.idx + 1}/7` + (G.meta.label ? ` · ${G.meta.label}` : '');
    $('#pCount').textContent = `${c.a.length} answers`;
    $('#prompt').innerHTML = promptHTML(c.q);
    $('#pHint').textContent = c.h ? 'ⓘ ' + c.h : ''; $('#pHint').style.display = c.h ? '' : 'none';
    $('#rv').querySelectorAll('*').forEach(el => el.getAnimations().forEach(a => a.cancel()));
    $('#askArea').style.display = ''; $('#rv').className = ''; $('#sheet').className = ''; $('#sheet').innerHTML = ''; $('#next').style.display = 'none';
    const a = $('#ans'); a.value = ''; a.disabled = true; a.placeholder = 'Read the prompt…'; $('#catch').disabled = true;
    $('#fb').className = ''; $('#fb').textContent = c.x ? 'Not a Pokémon this time. Read carefully!' : 'One answer. Make it a rare one.';
    setTimer(1, 25); setHud();
  };
  if (first) { await swap(); $('#play').animate([{ opacity: 0, transform: 'translateY(30px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: RM ? 1 : 600, easing: 'cubic-bezier(.2,1.2,.3,1)' }); }
  else await sweep(swap);
  if (G && G.mode === 'daily') {
    if (G.resumeDl) { const dl = G.resumeDl; G.resumeDl = null; const left = dl - Date.now(); G.phase = 'answer';
      if (left <= 600) { toast('⏱ Time ran out on this prompt while you were away.', 3200); return lockMiss('time'); }
      return beginAnswer(Math.min(25000, left)); }
    DailyRun.save(Date.now() + 3000 * SLOW + 25000 + 1800);
  }
  // preview: 3 sonar pings
  if (!G) return; const myG = G; G.phase = 'preview';
  const rings = document.querySelectorAll('#timer .ring');
  for (let n = 3; n >= 1; n--) {
    if (G !== myG || G.phase !== 'preview') return;
    $('#tnum').textContent = n; SFX.ping(); rings.forEach((r, i) => { r.classList.remove('go'); void r.offsetWidth; setTimeout(() => r.classList.add('go'), i * 180); });
    setTimer(1 - (3 - n) / 3 * 0, 25);
    await sleep(900);
  }
  if (G !== myG || G.phase !== 'preview') return;
  beginAnswer();
}
function setTimer(frac, secs) {
  $('#tfg').style.strokeDashoffset = 188.5 * (1 - frac);
  const col = frac > .5 ? 'var(--t3)' : frac > .22 ? 'var(--gold)' : 'var(--red)';
  $('#timer').style.setProperty('--tc', col);
  $('#timer').classList.toggle('hurry', frac < .22 && frac > 0);
  if (secs !== undefined && G && G.phase === 'answer') $('#tnum').textContent = Math.ceil(secs);
}
function beginAnswer(ms) {
  G.phase = 'answer'; SFX.go();
  const a = $('#ans'); a.disabled = false; $('#catch').disabled = false; a.placeholder = CATS[G.list[G.idx]].x ? 'Type your answer…' : 'Type a Pokémon…'; a.focus({ preventScroll: true });
  G.t0 = performance.now(); G.dur = ms || 25000; G.lastSec = Math.ceil(G.dur / 1000); G.wallDl = Date.now() + G.dur;
  if (G.mode === 'daily') DailyRun.save(G.wallDl);
  if (G.relaxed) { $('#tnum').textContent = '∞'; setTimer(1); return; }
  const loop = () => {
    if (!G || G.phase !== 'answer') return;
    const left = G.mode === 'daily' ? G.wallDl - Date.now() : G.dur - (performance.now() - G.t0), s = Math.ceil(left / 1000);
    setTimer(clamp(left / 25000, 0, 1), Math.max(0, left / 1000));
    if (s !== G.lastSec && s <= 5 && s > 0) { SFX.tick(); }
    G.lastSec = s;
    if (left <= 0) { lockMiss('time'); return; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
function feedback(msg, cls) { const f = $('#fb'); f.textContent = msg; f.className = cls || ''; }
function bad(msg, cls = 'bad') { feedback(msg, cls); SFX.wrong(); const fm = $('#form'); fm.classList.remove('shakeX'); void fm.offsetWidth; fm.classList.add('shakeX'); }
$('#ans').addEventListener('input', () => { SFX.blip(); const r = $('#ans').getBoundingClientRect(); if (!RM) { const [x, y] = Scene.toCanvas($('#ans')); Scene.bubbleAt(x + (Math.random() - .3) * r.width / 5, y, 1, 4); } });
$('#form').addEventListener('submit', e => {
  e.preventDefault(); if (!G || G.phase !== 'answer') return;
  const v = $('#ans').value.trim(); if (!v) return;
  const c = CATS[G.list[G.idx]], m = matchAnswer(c, v);
  if (m.err) return bad(m.err, m.cls);
  hideSuggest(); lockIn(m.hit, m.interp, m.why);
});
$('#pass').addEventListener('click', () => { if (G && (G.phase === 'answer' || G.phase === 'preview')) lockMiss('pass'); });

async function lockIn(hit, interp, why) {
  if (!G) return;
  const c = CATS[G.list[G.idx]], [val, t, share] = c.a[hit];
  buzz(t >= 4 ? [30, 40, 30] : 15);
  G.interp = interp || ''; G.why = why || '';
  G.phase = 'reveal'; $('#ans').disabled = true; $('#catch').disabled = true; $('#timer').classList.remove('hurry');
  const label = c.x ? val[0] : MON[val].n;
  G.res[G.idx] = { t, label, q: c.q, ci: G.list[G.idx], hit, sh: share, id: typeof val === 'number' ? val : null };
  if (G.mode === 'daily') DailyRun.save(null);
  if (G.hook) G.hook('answer', G.idx, G.res[G.idx], $('#ans').value.trim());
  Crowd.send(G.idx, $('#ans').value.trim(), false);
  await revealAnim(c, val, t, label, share);
  if (!G) return;
  G.score += TIERS[t].p;
  Scene.setTarget(G.score * 10);
  const from = G.shown; G.shown = G.score;
  tickTo($('#hScore'), from, G.score, 900);
  if (G.score >= 600) Scene.wake(clamp((G.score - 600) / 100, 0, 1));
  afterReveal(c, hit);
}
async function revealAnim(c, val, t, label, share) {
  $('#askArea').style.display = 'none'; const rv = $('#rv'); rv.className = 'show';
  const mon = $('#rvMon'), ball = $('#rvBall'), flash = $('#rvFlash'), stamp = $('#stamp'), pts = $('#pts');
  mon.innerHTML = c.x ? `<div style="font:700 44px/1 var(--px);color:${TIERS[t].c}">★</div>` : sprHTML(val, 150);
  mon.style.transform = 'scale(0)'; $('#rvLabel').textContent = ''; stamp.style.opacity = 0; pts.textContent = ''; $('#why').textContent = '';
  ball.className = 'ball' + (t === 5 ? ' master' : ' ' + (Shop.equipped('ball') || '')); ball.style.opacity = 1;
  SFX.throw();
  await ball.animate([{ transform: 'translate(-140px,140px) rotate(0) scale(.6)' }, { transform: 'translate(-60px,-60px) rotate(400deg) scale(1)', offset: .55 }, { transform: 'translate(0,0) rotate(720deg) scale(1)' }], { duration: 560, easing: 'cubic-bezier(.3,.7,.4,1)' }).finished;
  for (let i = 0; i < (t >= 3 ? 3 : 1); i++) { await ball.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-22deg)' }, { transform: 'rotate(18deg)' }, { transform: 'rotate(0)' }], { duration: 300, easing: 'ease-in-out' }).finished; await sleep(90); }
  SFX.pop();
  ball.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 260, fill: 'forwards' });
  flash.animate([{ transform: 'translate(-50%,-50%) scale(0)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(18)', opacity: 0 }], { duration: 520, easing: 'ease-out' });
  const [bx, by] = Scene.toCanvas(flash);
  Scene.ring(bx, by, '#ffffff', 90);
  mon.classList.add('silo'); setTimeout(() => { mon.classList.remove('silo'); const [mx, my] = Scene.toCanvas(mon); Scene.burst(mx, my, '#ffffff', 16, 'pix'); }, 330 * (typeof SLOW === 'number' ? SLOW : 1));
  await mon.animate([{ transform: 'scale(0) translateY(20px)' }, { transform: 'scale(1.18) translateY(-6px)', offset: .6 }, { transform: 'scale(.94)', offset: .8 }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out', fill: 'forwards' }).finished;
  mon.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(0)' }], { duration: 1800, iterations: Infinity, easing: 'ease-in-out' });
  if (!G) return;
  $('#rvLabel').innerHTML = esc(label) + (G.interp ? ` <small class="interp">${G.why === 'fold' ? `“${esc($('#ans').value.trim())}” counts as the normal form here` : G.why === 'form' ? `only this form fits, from “${esc($('#ans').value.trim())}”` : `interpreted from “${esc($('#ans').value.trim())}”`}</small>` : '');
  await sleep(160);
  stamp.style.color = TIERS[t].c;
  stamp.innerHTML = `${tierIcon(t, 34)}<span>${esc(TIERS[t].n.toUpperCase())}</span>`;
  SFX.tier(t); if (t === 5) SFX.gem();
  stamp.animate([{ transform: 'rotate(-14deg) scale(2.6)', opacity: 0 }, { transform: 'rotate(-4deg) scale(.92)', opacity: 1, offset: .7 }, { transform: 'rotate(-5deg) scale(1)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1.3)', fill: 'forwards' });
  await sleep(260);
  Scene.shake([3, 4, 6, 9, 13, 20][t]);
  const [sx, sy] = Scene.toCanvas(stamp), col = getComputedStyle(document.documentElement).getPropertyValue(['--t0', '--t1', '--t2', '--t3', '--t4', '--t5'][t]).trim();
  Scene.burst(sx, sy, col, 18 + t * 14, t >= 3 ? 'conf' : 'pix'); Scene.ring(sx, sy, col, 70 + t * 30);
  if (t === 5) { Scene.gemRays(sx, sy); Scene.burst(sx, sy, '#8b5cff', 70, 'conf'); Scene.burst(sx, sy, '#ffd84d', 50, 'conf'); }
  pts.style.color = TIERS[t].c;
  await tickTo(pts, 0, TIERS[t].p, 650, '');
  pts.textContent = '+' + TIERS[t].p;
  $('#why').textContent = whyLine(c, t, share);
  if (G) Crowd.decorate(G.idx);
}
function whyLine(c, t, share) {
  const pct = share >= 10 ? Math.round(share / 10) + '%' : share >= 1 ? (share / 10).toFixed(1) + '%' : 'under 0.1%';
  if (c.real) { // real data from divers
    if (t === 5) return `Hidden gem! Only ${share >= 1 ? pct : 'a handful'} of ${fmt(c.real)} divers have found this one.`;
    return `${share >= 1 ? pct : 'Under 0.1%'} of ${fmt(c.real)} divers named this. ${['Everyone splashes this one out.', 'Clever, but lots of others thought of it too.', 'Solid, not rare.', 'Not many divers think of this.', 'Very few divers ever name this.'][t]}`;
  }
  if (t === 5) return `Hidden gem: a gettable deep cut (est. ${pct} of divers) chosen for this prompt.`;
  return `Est. ${pct} of divers would name this. ${['Everyone splashes this one out.', 'Clever, but lots of others thought of it too.', 'Solid, not rare.', 'Not many divers think of this.', 'Very few divers ever name this.'][t]}`;
}
async function lockMiss(why) {
  if (!G || (G.phase !== 'answer' && G.phase !== 'preview')) return;
  G.phase = 'reveal'; $('#ans').disabled = true; $('#catch').disabled = true; $('#timer').classList.remove('hurry');
  const c = CATS[G.list[G.idx]];
  G.res[G.idx] = { t: -1, label: why === 'pass' ? 'Passed' : 'Time ran out', q: c.q, ci: G.list[G.idx] };
  if (G.mode === 'daily') DailyRun.save(null);
  hideSuggest(); $('#why').textContent = '';
  if (G.hook) G.hook('answer', G.idx, G.res[G.idx], '');
  Crowd.send(G.idx, '', true); setTimeout(() => G && Crowd.decorate(G.idx), 400);
  SFX.miss(); $('#askArea').style.display = 'none'; $('#rv').className = 'show';
  $('#rvBall').style.opacity = 0; $('#rvMon').innerHTML = sprHTML(129, 130); $('#rvMon').style.transform = 'scale(1)';
  $('#rvMon').animate([{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-26px) rotate(-20deg)' }, { transform: 'translateY(0) rotate(10deg)' }, { transform: 'translateY(-12px) rotate(-8deg)' }, { transform: 'translateY(0)' }], { duration: 900, iterations: 2 });
  $('#rvLabel').textContent = why === 'pass' ? 'You passed.' : "Time's up!";
  $('#stamp').style.opacity = 1; $('#stamp').style.color = 'var(--dim)'; $('#stamp').style.transform = 'rotate(-5deg)'; $('#stamp').innerHTML = 'MAGIKARP USED SPLASH… NOTHING HAPPENED';
  $('#pts').textContent = '+0'; $('#pts').style.color = 'var(--dim)';
  afterReveal(c, -1);
}
const $$sheetMore = html => html.includes('class="moreans"');
function afterReveal(c, hit) {
  setHud();
  const by = [[], [], [], [], [], []]; c.a.forEach(([v, t], i) => by[t].push([c.x ? v[0] : MON[v].n, i === hit]));
  const rows = [5, 4, 3, 2, 1, 0].map((t, k) => {
    const L = by[t]; if (!L.length) return '';
    const max = t === 5 ? 4 : 7, mine = L.find(x => x[1]);
    let show = L.length <= max + 1 ? L.slice() : L.slice(0, max); if (mine && !show.includes(mine)) show = [mine, ...show.slice(0, max - 1)]; // never a lonely "+1 more"
    const all = [...(mine ? [mine] : []), ...L.filter(x => x !== mine)], fmtL = arr => arr.map(([n, me]) => me ? `<mark>${esc(n)}</mark>` : esc(n)).join(', ');
    return `<div class="tr" style="--i:${k}"><div class="tn" style="color:${TIERS[t].c}">${tierIcon(t, 26)}${esc(TIERS[t].n)} · ${TIERS[t].p}</div><div class="ex">${fmtL(show)}${L.length > show.length ? ` <button type="button" class="moreans" data-all="${esc(fmtL(all))}">+${L.length - show.length} more</button>` : ''}</div></div>`;
  }).join('');
  const hidden = $$sheetMore(rows);
  $('#sheet').innerHTML = `<h3><span>THE ANSWER SHEET</span><span>${c.a.length} answers${hidden ? '<span id="allAns"> · <button type="button" class="moreans">show all</button></span>' : ''}</span></h3>${rows}<div class="report"><button type="button" class="linkbtn" id="repBtn">Missing an answer?</button><form id="repForm" hidden><input id="repIn" maxlength="40" placeholder="What should count?" autocomplete="off"><button class="ghost">Send</button></form></div>`;
  // "+N more" opens that tier's full list; "show all" opens every tier
  const open = btn => { btn.parentNode.innerHTML = btn.dataset.all; };
  $('#sheet').querySelectorAll('.tr .moreans').forEach(btn => btn.onclick = () => open(btn));
  if ($('#allAns')) $('#allAns').querySelector('button').onclick = () => { $('#sheet').querySelectorAll('.tr .moreans').forEach(open); $('#allAns').remove(); };
  $('#repBtn').onclick = () => { $('#repForm').hidden = false; $('#repIn').focus(); };
  $('#repForm').onsubmit = async e => { e.preventDefault(); const v = $('#repIn').value.trim(); if (!v) return; if (await Net.detect()) { try { await Net.api('report', { prompt: c.q, ci: CATS.indexOf(c), answer: v }); toast('Thanks! Reported for review.'); } catch (er) { toast('Could not send the report.'); } } else toast('Reports go live once the site runs on its server.'); $('#repForm').hidden = true; };
  setTimeout(() => { if (!G) return; $('#sheet').className = 'show'; const n = $('#next'); n.style.display = 'flex'; n.textContent = G.idx === 6 ? 'Surface the dive log ↓' : 'Dive deeper ↓'; n.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 350 }); n.focus({ preventScroll: true }); }, RM ? 0 : 450 * SLOW);
}
$('#next').addEventListener('click', () => {
  if (!G || G.phase !== 'reveal') return; G.phase = 'moving';
  if (G.idx < 6) { G.idx++; showPrompt(false); } else finish();
});

// ---- results ----
const VERDICTS = [[0, 'Splash Zone', "Magikarp is still flopping near the surface."], [151, 'Reef Rookie', 'You made it past the Corsola reefs.'], [251, 'Twilight Diver', "Gyarados noticed you. That's a compliment."], [351, 'Midnight Hunter', 'Lanturn would like to recruit you.'], [450, 'Abyssal Ace', 'Relicanth-level deep knowledge.'], [600, 'One in a Pokrillion', 'You woke Kyogre. Respect.']];
// Wordle-style card: one row per prompt, the deeper the answer the longer the bar (🌟 = hidden gem, ❌ = missed)
function shareText(res, score, label) {
  const BAR = ['🟦', '🟩', '🟨', '🟧', '🟥'], row = r => r.t < 0 ? '❌' : r.t === 5 ? BAR.join('') + '🌟' : BAR.slice(0, r.t + 1).join('');
  const gems = res.filter(r => r.t === 5).length, streak = /^#/.test(label) ? Stats.streak() : 0, extra = [streak > 1 ? `🔥 ${streak}-day streak` : '', gems ? `🌟 ${gems} gem${gems > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
  return `Pokrillion ${label} · ${fmt(score * 10)} m 🌊\n${res.map(row).join('\n')}\n${score} pts${extra ? ' · ' + extra : ''}`;
}
async function finish() {
  G.done = true;
  const st = store.get();
  if (G.mode === 'daily') {
    st.daily = st.daily || {}; st.daily[todayKey()] = { score: G.score, res: G.res.map(r => ({ t: r.t, label: r.label, q: r.q, id: r.id })) };
    delete st.dailyRun; st.best = Math.max(st.best || 0, G.score); store.set(st);
  } else if (G.mode !== 'relaxed') { st.plays = (st.plays || 0) + 1; st.best = Math.max(st.best || 0, G.score); store.set(st); }
  const extra = { pearls: Shop.award(G), ach: Stats.record(G) };
  if (G.onFinish) extra.duel = G.onFinish(G);
  if (G.mode === 'daily') { const bd = await Crowd.finish(); if (bd) extra.board = Crowd.panel(bd); }
  if (!G) return;
  const g = G;
  await sweep(async () => renderResults(g.res, g.score, g.mode === 'daily' ? `#${g.meta.no}` : (g.meta.label || '∞'), extra));
  if (g.score >= 700) setTimeout(() => { Scene.evolve(); SFX.gem(); }, 900);
  try { if (typeof Eggs !== 'undefined') Eggs.afterDive(g); } catch (e) {}
}
async function renderResults(res, score, label, extra = {}) {
  show('results'); setHud();
  let ex = '';
  if (extra.pearls) ex += `<div class="pearlrow"><i class="pearl"></i><b>+${extra.pearls.n}</b> pearls<small>${esc(extra.pearls.note)}</small></div>`;
  if (extra.ach && extra.ach.length) ex += extra.ach.map(a => `<div class="achrow">🏅 <b>${esc(a.n)}</b><small>${esc(a.d)}</small></div>`).join('');
  if (extra.board) ex = extra.board + ex;
  if (extra.duel) ex += extra.duel;
  try { ex += NameNudge.results(); } catch (e) {}
  $('#rExtra').innerHTML = ex;
  $('#challengeBtn').style.display = G && G.list && G.list.length === 7 && typeof G.list[0] === 'number' && !G.relaxed ? '' : 'none';
  const v = [...VERDICTS].reverse().find(x => score >= x[0]);
  $('#rTitle').textContent = v[1]; $('#rSub').textContent = v[2];
  try { let h = $('#shareHint'); if (!h) { h = document.createElement('p'); h.id = 'shareHint'; h.className = 'sharehint'; $('#copyBtn').parentNode.after(h); } h.innerHTML = ShareReward.done() ? '' : `Share your result and get <b>+${ShareReward.AMOUNT} pearls</b> (once a day)`; } catch (e) {}
  try { let t = $('#rTrainer'); if (!t) { t = document.createElement('div'); t.id = 'rTrainer'; t.className = 'rtrainer'; $('#rTitle').before(t); } const tr = myTrainer(); t.innerHTML = tr ? trHTML(tr.ti, 72) : ''; } catch (e) {}
  $('#rList').innerHTML = res.map((r, i) => `<div class="${r.t < 0 ? 'miss' : ''}" style="--i:${i}"><em style="color:${r.t < 0 ? 'var(--dim)' : TIERS[r.t].c}">${r.id ? sprHTML(r.id, 40) : i + 1}</em><span>${esc(r.label)}<small>${esc(r.q)}</small></span><em style="color:${r.t < 0 ? 'var(--dim)' : TIERS[r.t].c}">${r.t < 0 ? '0' : '+' + TIERS[r.t].p}</em></div>`).join('');
  $('#share').value = shareText(res, score, label);
  drawLog(res);
  tickTo($('#rScore'), 0, score, 1400); tickTo($('#rDepth'), 0, score * 10, 1600);
  $('#results').animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: RM ? 1 : 500, easing: 'ease-out' });
}
function drawLog(res) {
  const s = $('#log'), W = s.clientWidth || 500, H = 190, pad = 26;
  let cum = 0; const pts = [[pad, pad]];
  res.forEach((r, i) => { cum += r.t < 0 ? 0 : TIERS[r.t].p * 10; pts.push([pad + (i + 1) * (W - pad * 2) / 7, pad + cum / 7000 * (H - pad * 2)]); });
  let d = `M ${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length; i++) d += ` L ${pts[i][0]} ${pts[i - 1][1]} L ${pts[i][0]} ${pts[i][1]}`;
  const zl = [[200, 'twilight'], [1000, 'midnight'], [4000, 'abyss'], [6000, 'hadal']].map(([m, n]) => { const y = pad + m / 7000 * (H - pad * 2); return `<line x1="${pad}" x2="${W - pad}" y1="${y}" y2="${y}" stroke="rgba(160,200,240,.15)" stroke-dasharray="3 4"/><text x="${W - pad}" y="${y - 4}" fill="rgba(160,200,240,.5)" font-size="9" text-anchor="end" font-family="Silkscreen">${n}</text>`; }).join('');
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.innerHTML = `<defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ce1e6"/><stop offset="1" stop-color="#c38bff"/></linearGradient></defs>${zl}<line x1="${pad}" x2="${W - pad}" y1="${H - pad}" y2="${H - pad}" stroke="rgba(255,95,210,.35)"/><text x="${pad}" y="${H - pad + 14}" fill="rgba(255,95,210,.7)" font-size="9" font-family="Silkscreen">trench floor 7000 m</text><path id="lp" d="${d}" fill="none" stroke="url(#lg)" stroke-width="3" stroke-linejoin="round"/>` +
    pts.slice(1).map((p, i) => { const r = res[i]; const c = r.t < 0 ? '#3a4a60' : ['#a7c4dc', '#f7d154', '#ff8a5c', '#5ce1e6', '#c38bff', '#ff5fd2'][r.t]; return `<g class="nd" style="opacity:0"><circle cx="${p[0]}" cy="${p[1]}" r="7" fill="${c}" stroke="#050a14" stroke-width="2"/><text x="${p[0]}" y="${p[1] - 11}" font-size="11" text-anchor="middle">${r.t < 0 ? '⬛' : TIERS[r.t].e}</text></g>`; }).join('');
  const lp = $('#lp'), L = lp.getTotalLength();
  lp.style.strokeDasharray = L; lp.style.strokeDashoffset = L;
  lp.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: RM ? 1 : 1800, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
  s.querySelectorAll('.nd').forEach((n, i) => n.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: RM ? 0 : 250 + i * 230, fill: 'forwards' }));
}
$('#copyBtn').addEventListener('click', async () => {
  let txt = $('#share').value; if (Net.online) txt += '\n' + location.origin;
  try { ShareReward.arm('result'); } catch (e) {}
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text: txt }); try { ShareReward.give(); } catch (er) {} return; } catch (e) { if (e && e.name === 'AbortError') { try { ShareReward.armed = 0; } catch (er) {} return; } } }
  try { await navigator.clipboard.writeText(txt); $('#copyBtn').textContent = 'Copied!'; } catch (e) { $('#share').select(); $('#copyBtn').textContent = 'Press Ctrl/Cmd+C'; }
  setTimeout(() => $('#copyBtn').textContent = 'Copy result', 1800);
});

// ---- home & modes ----
function renderHome() {
  const st = store.get(), d = st.daily || {}, tk = todayKey();
  let streak = 0; const day = new Date();
  for (let i = 0; i < 400; i++) { const x = new Date(day); x.setDate(day.getDate() - i); const k = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; if (d[k]) streak++; else if (i > 0 || !d[tk]) { if (i > 0) break; } }
  const pl = planFor(tk), nm = pl.kind === 'abyss' ? 'Abyss Dive' : pl.kind === 'theme' ? pl.title : 'Daily Dive';
  $('#dailyBtn').innerHTML = d[tk] ? `Today's dive: ${d[tk].score} pts · view` : DailyRun.get() ? `⏱ Resume ${nm} #${diveNo()}` : `${nm} #${diveNo()}`;
  const nDives = Object.keys(d).length + (st.plays || 0);
  $('#homeStats').hidden = !nDives && !streak;
  $('#homeStats').innerHTML = `<div><b>${streak}</b>day streak</div><div><b>${fmt(st.best || 0)}</b>best score</div><div><b>${Object.keys(d).length + (st.plays || 0)}</b>dives</div>`;
}
function goHome() {
  leaveArm = 0;
  if (typeof Party !== 'undefined' && Party.mode) { Party.cleanup(); Party.mode = null; }
  G = null; if (typeof Duel !== 'undefined') { Duel.opp = null; Duel.strip(); } show('home'); setHud(); Shop.hud(); Scene.setTarget(-70); Scene.resetAvatar(); Scene.wake(0); renderHome();
  $('#home').animate([{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: RM ? 1 : 500, easing: 'ease-out' });
}
$('#dailyBtn').addEventListener('click', () => {
  const st = store.get(), rec = (st.daily || {})[todayKey()];
  if (rec) { G = { res: rec.res, list: rec.res, done: true, idx: 7, shown: rec.score }; Scene.setTarget(rec.score * 10); renderResults(rec.res, rec.score, `#${diveNo()}`); Crowd.finish().then(bd => { const p = bd && Crowd.panel(bd); if (p && $('#rExtra')) $('#rExtra').insertAdjacentHTML('afterbegin', p); }); return; }
  const plan = planFor(todayKey()), run = DailyRun.get();
  if (run) toast(`⏱ Picking up today's dive at prompt ${Math.min(7, run.res.filter(Boolean).length + 1)}. The clock never stops!`, 3600);
  startDive('daily', plan.list, { no: diveNo(), label: `${plan.kind === 'daily' ? 'Daily' : plan.title} #${diveNo()}`, plan, resume: run || undefined });
  if (plan.kind !== 'daily') setTimeout(() => toast(`${plan.kind === 'abyss' ? '🌑' : '🎨'} ${plan.title}: ${plan.blurb.replace(/^[^:]*: /, '')}`), 600 * SLOW);
});
$('#unlBtn').addEventListener('click', () => startDive('unlimited', pick7(mulberry(Date.now() % 1e9)), { label: 'Unlimited' }));
$('#againBtn').addEventListener('click', () => { const pk = G && G.meta && G.meta.pack; if (pk) startPack(pk); else startDive('unlimited', pick7(mulberry(Date.now() % 1e9)), { label: 'Unlimited' }); });
function startPack(id) {
  const p = PACKS.find(x => x.id === id); closeModal();
  startDive('pack', pick7(mulberry(Date.now() % 1e9), c => p.f.includes(c.f) || (p.extra && p.extra(c.q))), { label: p.n, pack: id });
}
function openModal(html, cls) { const old = $('#mBody'), nb = old.cloneNode(false); old.replaceWith(nb); nb.className = 'card' + (cls ? ' ' + cls : ''); nb.innerHTML = html; $('#modal').classList.add('show'); const b = nb.querySelector('.close'); if (b) b.focus({ preventScroll: true }); }
function closeModal() { $('#modal').classList.remove('show'); }
// in-game confirm box (browser confirm()/prompt() are blocked inside the artifact viewer, so never use them)
function ask(msg, o = {}) {
  return new Promise(res => {
    document.querySelector('.askv')?.remove();
    const v = document.createElement('div'); v.className = 'askv'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true');
    v.innerHTML = `<div class="askb card${o.danger ? ' danger' : ''}"><p>${esc(msg)}</p>${o.type ? `<input class="askin" autocomplete="off" spellcheck="false" placeholder="Type ${esc(o.type)}">` : o.prompt ? `<input class="askin" autocomplete="off" maxlength="${o.max || 120}" placeholder="${esc(o.prompt)}" value="${esc(o.value || '')}">` : ''}<div class="row"><button class="ghost askno">${esc(o.no || 'Cancel')}</button><button class="big-btn askyes${o.danger ? ' red' : ''}">${esc(o.ok || 'OK')}</button></div></div>`;
    document.body.appendChild(v);
    const inp = v.querySelector('.askin'), yes = v.querySelector('.askyes');
    const ok = () => o.prompt ? (!o.need || !!inp.value.trim()) : !o.type || inp.value.trim().toUpperCase() === o.type.toUpperCase();
    const upd = () => { yes.disabled = !ok(); }; upd();
    const done = r => { if (r && o.prompt) r = inp.value.trim() || true; v.remove(); removeEventListener('keydown', key, true); res(r); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } else if (e.key === 'Enter' && ok()) { e.preventDefault(); done(true); } };
    addEventListener('keydown', key, true);
    if (inp) inp.addEventListener('input', upd);
    v.querySelector('.askno').onclick = () => done(false);
    yes.onclick = () => { if (ok()) done(true); };
    v.addEventListener('pointerdown', e => { if (e.target === v) done(false); });
    setTimeout(() => (inp || yes).focus(), 30);
  });
}
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.closest('.close')) closeModal(); const pb = e.target.closest('[data-pack]'); if (pb) startPack(pb.dataset.pack); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
function packsModal() {
  openModal(`<button class="close">CLOSE ✕</button><h2>Themed packs</h2><p style="color:var(--sub);margin:0">Unlimited dives built from one corner of the Pokémon world.</p><div class="packs">${PACKS.map(p => { const n = CATS.filter(c => p.f.includes(c.f) || (p.extra && p.extra(c.q))).length; return `<button class="ghost" data-pack="${p.id}">${sprHTML(p.mon, 48)}<span>${esc(p.n)}<small>${esc(p.d)} · ${n} prompts</small></span></button>`; }).join('')}</div>`);
}
$('#packBtn').addEventListener('click', packsModal); $('#rPacks').addEventListener('click', packsModal);
$('#rHome').addEventListener('click', goHome); $('#homeBtn').addEventListener('click', () => { if (!G || G.done || confirmLeave()) goHome(); });
$('#quitBtn').addEventListener('click', () => { if (typeof Party !== 'undefined' && Party.mode) return Party.leave(); if (!G || G.done || confirmLeave()) goHome(); });
let leaveArm = 0; function confirmLeave() { if (Date.now() - leaveArm < 2500) return true; leaveArm = Date.now(); toast(G && G.mode === 'daily' ? "Tap again to leave. The Daily Dive clock keeps running while you're gone!" : 'Tap again to leave this dive.', 3200); return false; }
function howModal() { openModal(`<button class="close">CLOSE ✕</button><h2>How to dive</h2>
<p style="color:var(--sub);margin:0 0 6px">7 prompts. 25 seconds each, after a 3-second look. Name <b>one</b> thing that fits. If it doesn't fit, keep trying until time runs out.</p>
<p style="color:var(--sub);margin:0">Obvious answers barely sink. Rare ones send your Magikarp plunging. Every point is 10 metres; 700 points reaches Kyogre's trench at 7,000 m.</p>
<div class="ladder">${TIERS.map((t, i) => `<div>${tierIcon(i, 48)}<span><b style="color:${t.c}">${esc(t.n)}</b><small>${esc(t.d)}</small></span><em style="color:${t.c}">${t.p}</em></div>`).slice().reverse().join('')}</div>
<p style="color:var(--dim);font-size:14px;margin:10px 0 0">Spelling is forgiving: "Mega Charizard X", "farfetchd" and "nidoran" all count. Rarity is ranked by how well-known each Pokémon is, so Gen 1 icons float and forgotten middle evolutions sink.</p>`); }
function insideModal() {
  const fams = {}; CATS.forEach(c => fams[c.f] = (fams[c.f] || 0) + 1);
  const nice = { type: 'Types', combo: 'Type/color/region combos', color: 'Pokédex colors', gen: 'Generations', shape: 'Body shapes', dex: 'Pokédex data', legend: 'Legends & lore', group: 'Groups & DLC', forms: 'Megas & forms', go: 'Pokémon GO', anime: 'Anime & trainers', evo: 'Evolution', stats: 'Base stats', size: 'Size & weight', ability: 'Abilities', name: 'Name game', real: 'Real-world inspirations', world: 'World & items', people: 'People', games: 'Games', moves: 'Moves' };
  openModal(`<button class="close">CLOSE ✕</button><h2>What's in the ocean</h2><p style="color:var(--sub);margin:0 0 10px">All ${MONLIST.length.toLocaleString()} Pokémon, every Mega through Legends: Z-A and its DLC, Gigantamax, regional forms, Paradox, Ultra Beasts, anime teams and GO data. <b style="color:#fff">${CATS.length} prompts</b> in total.</p><div class="ladder">${Object.entries(fams).sort((a, b) => b[1] - a[1]).map(([f, n]) => `<div style="grid-template-columns:1fr auto"><b>${esc(nice[f] || f)}</b><em style="color:var(--gold)">${n}</em></div>`).join('')}</div><p style="color:var(--dim);font-size:14px">GO data is current as of Dec 2026.</p>`);
}
$('#mute').addEventListener('click', () => { SFX.ensure(); const on = SFX.toggle(); $('#mute').textContent = on ? '♪' : '✕'; $('#mute').style.opacity = on ? 1 : .55; });
addEventListener('keydown', e => { if (e.key === 'Enter' && G && G.phase === 'reveal' && $('#next').style.display === 'flex' && document.activeElement !== $('#ans')) { e.preventDefault(); $('#next').click(); } });


// ---- autocomplete (names only, never filtered by category, so it can't leak answers) ----
function attachSuggest(input, box, submit, enabled) {
  const upd = () => {
    if (!SET.ac || !enabled()) { box.innerHTML = ''; box.classList.remove('on'); return; }
    const k = nrm(input.value); if (k.length < 3) { box.innerHTML = ''; box.classList.remove('on'); return; }
    const out = []; for (const [n, label] of NAMELIST) { if (n.startsWith(k)) { out.push(label); if (out.length >= 4) break; } }
    // forms of the matching Pokémon too (same list on every prompt, so it never hints at an answer)
    if (out.length < 5) for (const [, label, i] of NAMELIST) { const b = MON[i].b; if (b && nrm(MON[b].n).startsWith(k) && !out.includes(label)) { out.push(label); if (out.length >= 5) break; } }
    box.innerHTML = out.map(l => `<button type="button" data-v="${esc(l)}">${esc(l)}</button>`).join(''); box.classList.toggle('on', out.length > 0);
  };
  input.addEventListener('input', upd);
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; input.value = b.dataset.v; box.innerHTML = ''; box.classList.remove('on'); submit(); });
  return upd;
}
function hideSuggest() { const b = $('#sug'); if (b) { b.innerHTML = ''; b.classList.remove('on'); } }
attachSuggest($('#ans'), $('#sug'), () => $('#form').requestSubmit(), () => G && G.phase === 'answer' && !CATS[G.list[G.idx]].x);
$('#ans').addEventListener('focus', () => { if (innerWidth < 700) setTimeout(() => $('#ans').scrollIntoView({ block: 'center', behavior: RM ? 'auto' : 'smooth' }), 250); });
function toast(msg, ms = 2600) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; t.style.setProperty('--n', document.querySelectorAll('.toast').length); document.body.appendChild(t);
  t.animate([{ opacity: 0, transform: 'translate(-50%,16px)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 260, fill: 'forwards', easing: 'steps(5)' });
  setTimeout(() => t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.then(() => t.remove()), ms);
}
const dailySeed = key => +key.replace(/-/g, '') * 2654435761 % 4294967296;
// ---- data load (called by main.js) ----
async function loadData() {
  const imgOk = new Promise((res, rej) => { atlas.onload = res; atlas.onerror = rej; atlas.src = 'sprites.png'; });
  const r = await fetch('data.json'); const D = await r.json();
  D.mons.forEach(([i, n, t, c, g, ge, fp, b, k, al]) => {
    MON[i] = { n, t, c, g, ge, fp, b, k }; addName(nrm(n), i);
    if (b) { FORMLIST.push(i); FI.base[i] = b; (FI.forms[b] = FI.forms[b] || []).push(i); (al || []).forEach(x => addName(nrm(x), i)); } else MONLIST.push(i);
  });
  addName('nidoran', 29); addName('nidoran', 32); addName('nidoranfemale', 29); addName('nidoranmale', 32);
  addName('farfetched', 83); addName('sirfetched', 865); addName('flabebe', 669);
  CATS = D.cats; BASE = PKS.baseOf(CATS);
  await Live.load();
  NAMELIST = MONLIST.concat(FORMLIST).map(i => [nrm(MON[i].n), MON[i].n, i]).sort((a, b) => MON[b[2]].fp - MON[a[2]].fp);
  await imgOk;
}
