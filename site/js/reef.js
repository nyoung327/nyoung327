// ================= THE REEF: Qwilfish Party's pixel-art arena =================
// Everything is drawn on a small canvas (about 240 px across) and scaled up with
// nearest-neighbour, so the arena, the rocks and the Pokémon share one pixel size.

// ---- trimmed sprite crops from the atlas (pixel art, any Pokémon) ----
const PixSpr = {
  cache: new Map(),
  get(id, shiny) {
    const key = id + (shiny ? 's' : ''); let o = this.cache.get(key); if (o) return o;
    const [sx, sy] = sxy(id), c = document.createElement('canvas'); c.width = c.height = SP;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(atlas, sx, sy, SP, SP, 0, 0, SP, SP);
    let x0 = SP, y0 = SP, x1 = -1, y1 = -1, im = null;
    try { im = g.getImageData(0, 0, SP, SP); const d = im.data; for (let y = 0; y < SP; y++) for (let x = 0; x < SP; x++) if (d[(y * SP + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } catch (e) {}
    if (x1 < 0) { x0 = y0 = 0; x1 = y1 = SP - 1; }
    if (shiny && im) { // golden sparkle palette
      const d = im.data; for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const l = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; if (l < .12) continue; d[i] = Math.min(255, 70 + l * 230); d[i + 1] = Math.min(255, 40 + l * 200); d[i + 2] = Math.min(255, l * 90); }
      g.putImageData(im, 0, 0);
    }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, out = document.createElement('canvas'); out.width = w; out.height = h;
    out.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, w, h);
    o = { url: out.toDataURL(), w, h, cv: out }; this.cache.set(key, o); return o;
  },
  img(id, cls = '', shiny) { const s = this.get(id, shiny); return `<img class="${cls}" src="${s.url}" data-w="${s.w}" data-h="${s.h}" alt="" draggable="false">`; },
};

const PP = () => (typeof Party !== 'undefined' ? Party : null);
const Vortex = (() => {
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const bay = (x, y) => BAY[(y & 3) * 4 + (x & 3)];
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const C = {
    water: ['#2a7bb0', '#226d9f', '#1b5f8e', '#15527e', '#11466f'].map(hex),
    ridge: '#0d3658', ridgeHi: '#174a70',
    sand: ['#335f73', '#3e6d7e', '#4a7b88', '#578991', '#62949a'].map(hex),
    ripL: '#79aaa4', ripD: '#2c5568',
    rock: ['#11192a', '#2b3a4f', '#41546c', '#5d7390', '#88a3bd'],
    kelp: ['#1f5b33', '#2f7a43', '#47a05a', '#7ccf72'],
  };
  let caus = null, shade = null, cv = null, g = null, L = 0, LW = 0, LH = 0, OX = 0, OY = 0, stat = null, mask = null, T = 0;
  const st = { surge: 0, calm: 0, rot: 0, motes: [], bubbles: [], fx: [], critters: [], nextCritter: 4, rng: 1 };
  const rnd = () => { st.rng = (st.rng * 16807) % 2147483647; return (st.rng - 1) / 2147483646; };

  function spanEllipse(c, cx, cy, rx, ry, col) { // crisp pixel ellipse, row by row
    c.fillStyle = col; const r2 = Math.max(.5, ry);
    for (let y = Math.ceil(-r2); y <= Math.floor(r2); y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (r2 * r2)))); c.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); }
  }
  function ringPix(c, cx, cy, rx, ry, col, step) {
    c.fillStyle = col; const n = Math.max(12, Math.round((rx + ry) * 3)); for (let i = 0; i < n; i++) { if (step && i % step) continue; const a = i / n * Math.PI * 2; c.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), 1, 1); }
  }
  const MX = x => OX + x / 100 * L, MY = y => OY + y / 100 * L; // arena % -> canvas px (the canvas bleeds past the arena)
  const px = (c, x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };

  // ---------- static layer: water, far reef, sand, coral, shells ----------
  function buildStatic() {
    stat = document.createElement('canvas'); stat.width = LW; stat.height = LH; const c = stat.getContext('2d');
    const im = c.createImageData(LW, LH), d = im.data; st.rng = 7;
    const hz = x => Math.round(MY(4) + Math.sin(x * .09) * 2 + Math.sin(x * .023 + 1) * 3);
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
      const h = hz(x); let col;
      if (y < h) { const f = y / h * (C.water.length - 1), i = Math.floor(f); col = C.water[Math.min(C.water.length - 1, i + (f - i > bay(x, y) ? 1 : 0))]; }
      else {
        const f = (y - h) / (LH - h) * (C.sand.length - 1), i = Math.floor(f); col = C.sand[Math.min(C.sand.length - 1, i + (f - i > bay(x, y) ? 1 : 0))];
        const rp = Math.sin(y * .42 + Math.sin(x * .045 + y * .02) * 2.6 + Math.sin(x * .013) * 3), brk = ((x >> 2) * 7 + (y >> 1) * 13) % 5;
        if (rp > .965 && brk) col = hex(C.ripL); else if (rp < -.985 && brk > 1) col = hex(C.ripD);
      }
      const k = (y * LW + x) * 4; d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    // far reef ridge (silhouette rocks, coral heads and kelp in the haze)
    for (let x = 0; x < LW; x++) {
      const h = hz(x), top = h - Math.round(3 + Math.abs(Math.sin(x * .05)) * 7 + Math.abs(Math.sin(x * .17 + 2)) * 3);
      px(c, x, top, C.ridge, 1, h - top + 2); if ((x * 7) % 5 === 0) px(c, x, top, C.ridgeHi);
    }
    for (let k = 0; k < 13; k++) { const x = Math.round(LW * (.02 + k * .078 + rnd() * .04)), h = hz(x) - 6, n = 6 + Math.floor(rnd() * 10); for (let i = 0; i < n; i++) px(c, x + Math.round(Math.sin(i * .7 + k) * 1.2), h - i, C.ridge, 1, 1); }
    // pebbles and grit
    for (let i = 0; i < LW * 2.4; i++) { const x = rnd() * LW, y = MY(8) + rnd() * (LH - MY(8)); px(c, x, y, rnd() < .5 ? '#2a4f5e' : '#86b5ad'); }
    // decorations kept clear of the seat ring and the abyss
    const free = (x, y) => { const dx = (x - MX(50)) / L, dy = (y - MY(50)) / L, r = Math.hypot(dx, dy); return r > .55 || (r > .23 && r < .27); };
    const coral = (x, y, col, sh, n) => { for (let b = 0; b < n; b++) { let bx = x + (b - n / 2) * 3, by = y; const len = 5 + Math.floor(rnd() * 8); for (let i = 0; i < len; i++) { px(c, bx - 1, by, '#142233', 3, 1); px(c, bx, by, i < 2 ? sh : col); by--; if (rnd() < .35) bx += rnd() < .5 ? -1 : 1; } px(c, bx, by, '#ffd1e0'); } };
    const brain = (x, y, r, col, sh) => { spanEllipse(c, x, y + 1, r + 1, r * .7 + 1, '#142233'); spanEllipse(c, x, y, r, r * .7, col); for (let i = -r + 1; i < r; i += 2) px(c, x + i, y - Math.round(Math.sqrt(Math.max(0, r * r - i * i)) * .3), sh); px(c, x - r * .4, y - r * .4, '#ffffff'); };
    const star = (x, y) => { const s = '#f08a3a', h = '#ffc070'; px(c, x, y - 2, s); px(c, x - 2, y, s); px(c, x + 2, y, s); px(c, x - 1, y + 2, s); px(c, x + 1, y + 2, s); px(c, x - 1, y - 1, s, 3, 3); px(c, x, y, h); };
    const shell = (x, y) => { px(c, x - 1, y, '#e9d9c2', 3, 1); px(c, x, y - 1, '#fff2df'); px(c, x - 1, y + 1, '#a38a74', 3, 1); };
    const urchin = (x, y) => { px(c, x - 1, y - 1, '#3a1d52', 3, 3); for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2], [0, -3], [0, 3], [-3, 0], [3, 0]]) px(c, x + a, y + b, '#6b3c8f'); };
    // corners: big coral gardens
    coral(LW * .05, LH * .97, '#e8699a', '#a33a66', 4); brain(LW * .13, LH * .95, 5, '#d98f3d', '#9c5b1e'); coral(LW * .2, LH * .995, '#f39a52', '#b45a2a', 2); brain(LW * .07, LH * .62, 4, '#5ad1c4', '#2b8c84'); coral(LW * .1, LH * .45, '#f39a52', '#b45a2a', 3);
    coral(LW * .95, LH * .97, '#a06ce0', '#663a9e', 4); brain(LW * .86, LH * .955, 4, '#e8699a', '#a33a66'); coral(LW * .8, LH * .995, '#5ad1c4', '#2b8c84', 2); brain(LW * .93, LH * .6, 5, '#d98f3d', '#9c5b1e'); coral(LW * .9, LH * .42, '#e8699a', '#a33a66', 3);
    for (let i = 0; i < 70; i++) { const a = rnd() * Math.PI * 2, r = .22 + rnd() * .45, x = MX(50) + Math.cos(a) * r * L, y = MY(50) + Math.sin(a) * r * L; if (y < MY(12) || !free(x, y)) continue; const k = rnd(); if (k < .3) shell(x, y); else if (k < .5) star(x, y); else if (k < .62) urchin(x, y); else px(c, x, y, '#9cc3bb'); }
    // dithered vignette mask: the arena fades into the sea at its edges
    mask = document.createElement('canvas'); mask.width = LW; mask.height = LH; const mc = mask.getContext('2d'), mi = mc.createImageData(LW, LH), md = mi.data, cxm = LW / 2, cym = LH * .5;
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const dx = Math.abs(x - cxm) / cxm, dy = Math.abs(y - cym) / cym, d = Math.pow(dx, 3.2) + Math.pow(dy, 3.2), e = (1 - d) / .38; if (e > bay(x, y)) md[(y * LW + x) * 4 + 3] = 255; }
    // caustics: a rippling net of light on the sand, two layers drifting against each other
    caus = document.createElement('canvas'); caus.width = LW; caus.height = LH; const cc = caus.getContext('2d'), ci = cc.createImageData(LW, LH), cd = ci.data;
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { if (y < hz(x) + 3) continue; const v = Math.abs(Math.sin(x * .19 + Math.sin(y * .23) * 1.8) + Math.sin(y * .21 + Math.sin(x * .15) * 1.6)); if (v < .16) { const k = (y * LW + x) * 4; cd[k] = 190; cd[k + 1] = 245; cd[k + 2] = 255; cd[k + 3] = 255 - v * 900; } }
    cc.putImageData(ci, 0, 0);
    // depth shading: darker toward the edges so the clearing feels lit from above
    shade = document.createElement('canvas'); shade.width = LW; shade.height = LH; const sc = shade.getContext('2d'), si = sc.createImageData(LW, LH), sd = si.data;
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const dx = (x - cxm) / cxm, dy = (y - cym * 1.05) / cym, d = dx * dx + dy * dy; if (d > .45 + bay(x, y) * .5) { const k = (y * LW + x) * 4; sd[k] = 2; sd[k + 1] = 12; sd[k + 2] = 26; sd[k + 3] = Math.min(150, (d - .45) * 170); } }
    sc.putImageData(si, 0, 0);
    mc.putImageData(mi, 0, 0);
    st.motes = Array.from({ length: 70 }, () => mote(Math.random()));
  }
  const mote = r => ({ r, a: Math.random() * Math.PI * 2, s: .5 + Math.random() * 1.2, c: Math.random() < .7 ? 0 : 1 });

  // ---------- dynamic pieces ----------
  function drawRays(t) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const x0 = ((i * .31 + T * .012) % 1.3 - .15) * LW, w = 4 + i % 2 * 3, a = (.05 + .025 * Math.sin(T * .7 + i)) * (1 - t * .6);
      g.fillStyle = `rgba(170,230,255,${a})`; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + w, 0); g.lineTo(x0 - LW * .22 + w * 3, LH * .85); g.lineTo(x0 - LW * .22, LH * .85); g.fill();
    }
    g.restore();
  }
  function drawCritters(dt) {
    st.nextCritter -= dt;
    if (st.nextCritter <= 0) {
      st.nextCritter = 6 + Math.random() * 10; const dir = Math.random() < .5 ? 1 : -1;
      if (Math.random() < .3) { const id = [321, 130, 171, 226, 319, 365][Math.floor(Math.random() * 6)]; st.critters.push({ big: id, x: dir > 0 ? -60 : LW + 60, y: MY(-12) + Math.random() * L * .1, v: dir * (5 + Math.random() * 4) }); }
      else { const n = 3 + Math.floor(Math.random() * 5), y = MY(-12) + Math.random() * L * .14; for (let i = 0; i < n; i++) st.critters.push({ x: (dir > 0 ? -8 : LW + 8) - dir * i * (5 + Math.random() * 4), y: y + (Math.random() - .5) * 8, v: dir * (14 + Math.random() * 4), ph: Math.random() * 6, col: Math.random() < .5 ? '#ffd27a' : '#8fe3ff' }); }
    }
    for (let i = st.critters.length - 1; i >= 0; i--) {
      const f = st.critters[i]; f.x += f.v * dt; if (f.x < -90 || f.x > LW + 90) { st.critters.splice(i, 1); continue; }
      if (f.big) { const s = PixSpr.get(f.big); if (!f.sil) { const o = document.createElement('canvas'); o.width = s.w; o.height = s.h; const oc = o.getContext('2d'); oc.drawImage(s.cv, 0, 0); oc.globalCompositeOperation = 'source-in'; oc.fillStyle = '#0b3a5e'; oc.fillRect(0, 0, s.w, s.h); f.sil = o; }
        const k = .55, w = Math.round(s.w * k), h = Math.round(s.h * k); g.save(); g.globalAlpha = .55; if (f.v > 0) { g.translate(Math.round(f.x) + w, 0); g.scale(-1, 1); g.drawImage(f.sil, 0, Math.round(f.y + Math.sin(T + f.x * .02) * 2), w, h); } else g.drawImage(f.sil, Math.round(f.x), Math.round(f.y + Math.sin(T + f.x * .02) * 2), w, h); g.restore(); continue; }
      const y = Math.round(f.y + Math.sin(T * 3 + f.ph) * 1.5), x = Math.round(f.x), d = f.v > 0 ? 1 : -1;
      px(g, x - 1, y, f.col, 3, 1); px(g, x - 2 * d, y - 1, f.col); px(g, x - 2 * d, y + 1, f.col); px(g, x + d, y, '#0b2238');
    }
  }
  function drawPit(t, dt, over) {
    const cx = MX(50), cy = MY(50) + 1, R = L * .135 * (1 + t * .3 + st.surge * .12) * (1 - st.calm * .55), ry = .74;
    const red = Math.min(1, t * 1.2 + st.surge * .25), mix = (a, b) => Math.round(a + (b - a) * red), rgb = (a, b, c2) => `rgb(${a},${b},${c2})`;
    // the slope down into the trench, then the rocky lip, then the dark
    spanEllipse(g, cx, cy + 1, R * 1.5, R * 1.5 * ry, 'rgba(20,45,60,.35)');
    spanEllipse(g, cx, cy, R + 2, (R + 2) * ry, C.rock[0]);
    spanEllipse(g, cx, cy, R + 1, (R + 1) * ry, C.rock[1]);
    spanEllipse(g, cx, cy, R, R * ry, rgb(mix(6, 40), mix(20, 6), mix(36, 18)));
    spanEllipse(g, cx, cy + R * .08, R * .78, R * .78 * ry, rgb(mix(4, 26), mix(12, 3), mix(24, 10)));
    // the whirlpool: pixel spiral arms that turn faster as the Qwilfish swells
    const speed = (.5 + t * 3 + st.surge * 4) * (1 - st.calm * .85) * (reduceMotion() ? .3 : 1); st.rot += dt * speed;
    for (let k = 0; k < 5; k++) for (let i = 0; i < 26; i++) {
      const f = i / 26, a = st.rot + k / 5 * Math.PI * 2 + Math.log(1 + f * 5) * 2.6, r = R * (.12 + f * .82);
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * ry; if ((i + k) % 2 && f < .3) continue;
      px(g, x, y, f > .55 ? rgb(mix(90, 255), mix(210, 80), mix(230, 100)) : rgb(mix(40, 190), mix(130, 40), mix(160, 60)));
    }
    spanEllipse(g, cx, cy + R * .1, R * .28, R * .28 * ry, '#01050b');
    // lip highlight + red danger rim
    for (let i = 0; i < 40; i++) { const a = Math.PI + i / 40 * Math.PI; px(g, cx + Math.cos(a) * (R + 1), cy + Math.sin(a) * (R + 1) * ry, i % 3 ? C.rock[2] : C.rock[3]); }
    if (t > .45) { g.globalAlpha = Math.min(1, (t - .45) * 2) * (.6 + .4 * Math.sin(T * (6 + t * 10))); ringPix(g, cx, cy, R + 1, (R + 1) * ry, '#ff3d5e', 2); g.globalAlpha = 1; }
    // grit pulled in
    for (const m of st.motes) {
      m.a += dt * speed * (.9 / (m.r + .2)) * m.s; m.r -= dt * (.02 + t * .1 + st.surge * .25) * m.s; if (m.r < .05) Object.assign(m, mote(1));
      const rr = R * (.2 + m.r * 2.2); px(g, cx + Math.cos(m.a) * rr, cy + Math.sin(m.a) * rr * ry, m.c ? (red > .5 ? '#ff8a8a' : '#9ff0ff') : '#b9d3c8');
    }
    if (Math.random() < dt * (1.5 + t * 4)) st.bubbles.push({ x: cx + (Math.random() - .5) * R, y: cy, v: 10 + Math.random() * 14, w: Math.random() * 6 });
    return R;
  }
  function drawRock(x, y, turn, tt) {
    const rx = L * .085, ry = L * .03, top = y - ry * .4;
    spanEllipse(g, x + 1, y + ry * 1.4, rx + 1, ry * .9, 'rgba(5,18,30,.45)');
    spanEllipse(g, x, y + 1, rx + 1, ry * 1.25 + 1, C.rock[0]);
    spanEllipse(g, x, y + 1, rx, ry * 1.25, C.rock[1]);
    spanEllipse(g, x, top, rx, ry, C.rock[2]);
    spanEllipse(g, x - rx * .15, top - ry * .15, rx * .7, ry * .6, C.rock[3]);
    px(g, x - rx * .55, top - ry * .5, C.rock[4], 2, 1); px(g, x - rx * .2, top - ry * .7, C.rock[4]);
    for (let i = 0; i < 5; i++) px(g, x - rx + 2 + i * rx * .45, y + ry * .9, '#2f6b4a'); // a little moss
    if (turn) { g.globalAlpha = .65 + .35 * Math.sin(T * (5 + tt * 9)); ringPix(g, x, top, rx + 1, ry + 1, tt > .6 ? '#ff5a3c' : '#ffd84d'); g.globalAlpha = 1; }
  }
  function drawKelp() {
    for (const [fx, hh, ph] of [[.015, .5, 0], [.05, .36, 1.3], [.95, .46, 2.1], [.985, .58, .7]]) {
      const bx = Math.round(LW * fx), h = Math.round(LH * hh);
      for (let i = 0; i < h; i++) {
        const f = i / h, x = bx + Math.round(Math.sin(T * 1.3 + ph + f * 3) * f * 4 + st.surge * f * 2), y = LH - i;
        px(g, x, y, i % 9 < 2 ? C.kelp[0] : C.kelp[1], 2, 1); if (i % 7 === 3) { const s = (i % 14 < 7 ? 1 : -1); px(g, x + (s > 0 ? 2 : -2), y, C.kelp[2], 2, 1); px(g, x + (s > 0 ? 4 : -3), y - 1, C.kelp[3]); }
      }
    }
  }
  function drawSpikes(t) {
    const P = PP(), F = P && P.fx, s = P && P.snap; if (!F || !s || s.phase !== 'play' || P.popping || t < .3) return;
    const cx = MX(F.x), cy = MY(F.y), r0 = 17 * F.sc * (P.fishMul || 2) / 2, len = Math.round(1 + (t - .3) * 9), n = 14;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + T * .4; for (let j = 0; j < len; j++) px(g, cx + Math.cos(a) * (r0 + j), cy + Math.sin(a) * (r0 + j) * .9, j === len - 1 ? '#f5f7d2' : t > .82 ? '#ff5577' : '#a9c46a'); }
  }
  function drawCone(t) {
    const P = PP(), s = P && P.snap; if (!s || s.phase !== 'play' || P.popping || !s.turn || !P.ang || P.ang[s.turn] === undefined) return;
    const [x, y] = P.seatPos(s.turn), X = MX(x), Y = MY(y);
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,230,150,${.07 + .05 * Math.sin(T * 4)})`;
    g.beginPath(); g.moveTo(X - 3, 0); g.lineTo(X + 3, 0); g.lineTo(X + L * .09, Y); g.lineTo(X - L * .09, Y); g.fill(); g.restore();
  }
  function drawFx(dt) {
    for (let i = st.bubbles.length - 1; i >= 0; i--) { const b = st.bubbles[i]; b.y -= b.v * dt; b.x += Math.sin(T * 4 + b.w) * dt * 6; if (b.y < -3) { st.bubbles.splice(i, 1); continue; } px(g, b.x, b.y, 'rgba(220,250,255,.8)'); if (b.w > 4) { px(g, b.x + 1, b.y - 1, 'rgba(220,250,255,.5)'); } }
    for (let i = st.fx.length - 1; i >= 0; i--) {
      const p = st.fx[i]; p.life -= dt * p.decay; if (p.life <= 0) { st.fx.splice(i, 1); continue; }
      if (p.k === 'ring') { const r = p.r0 + (1 - p.life) * p.max; g.globalAlpha = Math.min(1, p.life * 1.5); ringPix(g, p.x, p.y, r, r * .8, p.c); g.globalAlpha = 1; continue; }
      if (p.k === 'line') { g.globalAlpha = p.life; const n = Math.round(p.len * p.life); for (let j = 0; j < n; j++) px(g, p.x + p.dx * j, p.y + p.dy * j, p.c); g.globalAlpha = 1; continue; }
      p.vy += (p.g || 0) * dt; p.vx *= .96; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = Math.min(1, p.life * 2); px(g, p.x, p.y, p.c, p.s || 1, p.s || 1); g.globalAlpha = 1;
    }
  }

  return {
    get surge() { return st.surge; }, set surge(v) { st.surge = v; },
    init() { cv = $('#qVortex'); if (!cv) return; g = cv.getContext('2d'); st.fx = []; st.critters = []; st.bubbles = []; st.calm = 0; },
    // effects (positions in arena %)
    ring(x, y, c = '#ffffff', max = 30, decay = 1.6) { if (L) st.fx.push({ k: 'ring', x: MX(x), y: MY(y), r0: 2, max: max / 100 * L, c, life: 1, decay }); },
    burst(x, y, cols, n = 20, spd = 60, grav = 40, s = 1) { if (!L) return; for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = spd * (.3 + Math.random()); st.fx.push({ k: 'pix', x: MX(x), y: MY(y), vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8 - spd * .2, g: grav, c: cols[i % cols.length], life: 1, decay: .9 + Math.random() * .8, s: Math.random() < .3 ? s + 1 : s }); } },
    lines(x, y, tx, ty, c = '#dff8ff') { if (!L) return; const X = MX(x), Y = MY(y), dx = (tx - x), dy = (ty - y), d = Math.hypot(dx, dy) || 1; for (let i = 0; i < 6; i++) st.fx.push({ k: 'line', x: X + (Math.random() - .5) * 10, y: Y + (Math.random() - .5) * 10, dx: -dx / d, dy: -dy / d, len: 6 + Math.random() * 8, c, life: 1, decay: 2.6 }); },
    bubbles(x, y, n = 6) { if (!L) return; for (let i = 0; i < n; i++) st.bubbles.push({ x: MX(x) + (Math.random() - .5) * 8, y: MY(y), v: 14 + Math.random() * 20, w: Math.random() * 6 }); },
    draw(dt, t, over) {
      if (!cv || !g) return; const W = cv.clientWidth; if (!W) return;
      const k = (PP() && PP().pixK) || 2, H = cv.clientHeight, nw = Math.round(W / k), nh = Math.round(H / k);
      if (nw !== LW || nh !== LH || !stat) { LW = nw; LH = nh; L = LW / 1.5; OX = L * .25; OY = L * .16; cv.width = LW; cv.height = LH; g.imageSmoothingEnabled = false; buildStatic(); }
      T += dt; st.surge *= Math.pow(.25, dt); st.calm += ((over ? 1 : 0) - st.calm) * Math.min(1, dt * 1.5);
      g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, LW, LH); g.drawImage(stat, 0, 0);
      if (caus) { g.save(); g.globalCompositeOperation = 'lighter'; const a = .16 * (1 - t * .5); g.globalAlpha = a; const o1 = Math.round(Math.sin(T * .23) * 6), o2 = Math.round(Math.cos(T * .19) * 6); g.drawImage(caus, o1, Math.round(T * 1.5) % 4 - 2); g.globalAlpha = a * .7; g.drawImage(caus, -o2 - 3, o1 + 2); g.restore(); }
      if (shade) g.drawImage(shade, 0, 0);
      drawCritters(dt); drawRays(t); drawPit(t, dt, over); drawCone(t);
      const P = PP();
      if (P && P.angT) for (const id in P.angT) { const [x, y] = P.seatPos(id), s = P.snap; drawRock(MX(x), MY(y + 1.6), s && s.phase === 'play' && s.turn === id && !P.popping, t); }
      if (P && P.sinking && P.ang[P.sinking] !== undefined && !(P.angT && P.sinking in P.angT)) { const [x, y] = P.seatPos(P.sinking); drawRock(MX(x), MY(y + 1.6), false, 0); }
      if (P && P.fx && P.snap && P.snap.phase !== 'lobby') { const F = P.fx; spanEllipse(g, MX(F.x), MY(F.y + 7 + F.sc * 3), L * .05 * (.6 + F.sc), L * .012 * (.6 + F.sc), 'rgba(3,15,28,.35)'); }
      drawSpikes(t); drawKelp(); drawFx(dt);
      // the whole reef reddens and throbs as the Qwilfish nears bursting
      if (t > .55) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(255,30,60,${((t - .55) * .32 * (.6 + .4 * ((P && P.beat) || 0))).toFixed(3)})`; g.fillRect(0, 0, LW, LH); }
      g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0); g.globalCompositeOperation = 'source-over';
    },
  };
})();

// ---- pixel emotion bubbles (Pokémon-style), replacing emoji reactions. Wire ids stay the old emoji. ----
const PixEmo = (() => {
  const G = {
    '😱': [['...RR...', '...RR...', '...RR...', '...RR...', '...RR...', '........', '...RR...', '...RR...'], { R: '#ff4d5e' }],
    '🔥': [['....O...', '...OO...', '..OYO.O.', '..OYYOO.', '.OYYWYO.', '.OYWWYO.', '.OYYYYO.', '..OOOO..'], { O: '#ff7a2a', Y: '#ffd84d', W: '#fff6c8' }],
    '😂': [['....CCC.', '....C.CC', '....C...', '....C...', '..CCC...', '.CCCC...', '.CCC....', '........'], { C: '#5ce1e6' }],
    '👏': [['.HH.HH..', 'HWHHHHH.', 'HHHHHHH.', 'HHHHHHH.', '.HHHHH..', '..HHH...', '...H....', '........'], { H: '#ff5fa2', W: '#ffd0e0' }],
    '🫧': [['.....BB.', '....B..B', '....B..B', '.....BB.', '.BBB....', 'B...B...', 'B..WB...', '.BBB....'], { B: '#9ff0ff', W: '#ffffff' }],
    crown: [['Y...Y...Y', 'YY.YYY.YY', 'YYYYYYYYY', 'YRYYBYYRY', 'YWYYYYYWY', 'YYYYYYYYY'], { Y: '#ffd84d', R: '#ff4d5e', B: '#5ce1e6', W: '#fff6c8' }],
    star: [['...W...', '...Y...', '.YYYYY.', 'WYYWYYW', '.YYYYY.', '...Y...', '...W...'], { Y: '#ffd84d', W: '#ffffff' }],
    '😤': [['.RR..RR.', 'R.R..R.R', 'RR....RR', '........', '........', 'RR....RR', 'R.R..R.R', '.RR..RR.'], { R: '#ff3b4f' }],
  };
  const cache = {};
  function url(e) {
    if (cache[e]) return cache[e]; const g = G[e]; if (!g) return '';
    const [rows, pal] = g, w = rows[0].length, h = rows.length, W = w + 2, H = h + 2, on = (x, y) => y >= 0 && y < h && x >= 0 && x < w && rows[y][x] !== '.';
    let r = '';
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) { // dark outline around every lit pixel
      if (on(x, y)) continue; let n = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (on(x + dx, y + dy)) n = true;
      if (n) r += `<rect x='${x + 1}' y='${y + 1}' width='1' height='1' fill='%23081420'/>`;
    }
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') r += `<rect x='${x + 1}' y='${y + 1}' width='1' height='1' fill='${pal[ch].replace('#', '%23')}'/>`; }));
    return cache[e] = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}' shape-rendering='crispEdges'%3E${r}%3C/svg%3E")`.replace(/'/g, '%27');
  }
  return { url, html: (e, cls = 'pemo') => G[e] ? `<i class="${cls}" style='background-image:${url(e)}'></i>` : esc(e) };
})();
