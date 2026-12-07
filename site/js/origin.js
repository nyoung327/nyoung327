// ================= THE HALL OF ORIGIN (hidden admin) =================
// Click the lighthouse light on the home screen. You rise through the sky, Dialga, Palkia and Giratina
// ambush you and drag you through a rift into the Hall of Origin. Tap Arceus and speak the passcode.
// Right: the gate opens onto the admin console. Wrong: Judgment, and you fall back into the sea.
// On the live site the server checks the passcode and hands back a 12-hour admin token. In an offline
// preview only a local check exists, and it only unlocks local tools for this device.

const Origin = (() => {
  // No passcode (or hash of one) ships in this file: it's public, so anyone could read it. The live site checks the passcode on the server.
  // Offline Hall (no server) only opens in the private Claude preview or on your own computer; the first code typed there becomes that device's code.
  const previewHost = () => /(^|\.)(claude\.ai|claudeusercontent\.com|anthropic\.com)$|^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16), bay = (x, y) => BAY[(y & 3) * 4 + (x & 3)];
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, eout = t => 1 - Math.pow(1 - t, 3);
  let root, cv, g, k = 3, LW = 0, LH = 0, raf = 0, last = 0, T = 0, PT = 0, phase = 'off', busy = false, lampAt = null, mode = 'local';
  let stars = [], clouds = [], motes = [], fx = [], shake = 0, flash = 0, flashCol = '255,255,255', avatarId = 129, typed = '', judgeT = 0;
  const A = { x: 0, y: 0, glow: 0, aside: 0, rear: 0, land: 0 }, GATE = { open: 0 }, AMB = [], par = { x: 0, y: 0, tx: 0, ty: 0 };
  const half = new Map();
  const spr = id => PixSpr.get(id);
  function small(id) { // a half-size copy for far-away flyers
    if (half.has(id)) return half.get(id); const s = spr(id), c = document.createElement('canvas'); c.width = Math.ceil(s.w / 2); c.height = Math.ceil(s.h / 2);
    const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(s.cv, 0, 0, c.width, c.height); const o = { cv: c, w: c.width, h: c.height }; half.set(id, o); return o;
  }
  function blit(s, x, y, flip, alpha = 1, scale = 1) {
    const w = Math.round(s.w * scale), h = Math.round(s.h * scale); g.save(); g.globalAlpha = alpha;
    if (flip) { g.translate(Math.round(x + w / 2), 0); g.scale(-1, 1); g.drawImage(s.cv, -Math.round(w / 2), Math.round(y - h / 2), w, h); } else g.drawImage(s.cv, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
    g.restore();
  }
  const px = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  function ellipse(cx, cy, rx, ry, c) { g.fillStyle = c; for (let y = Math.ceil(-ry); y <= Math.floor(ry); y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - y * y / (ry * ry)))); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } }
  function ring(cx, cy, r, c, ry = r) { g.fillStyle = c; const n = Math.max(16, Math.round(r * 5)); for (let i = 0; i < n; i++) { const a = i / n * 6.283; g.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * ry), 1, 1); } }

  // ---------- sizing ----------
  function size() {
    const W = innerWidth, H = innerHeight; k = Math.max(2, Math.round(Math.min(W, H * 1.15) / 250));
    LW = Math.ceil(W / k); LH = Math.ceil(H / k); cv.width = LW; cv.height = LH; g.imageSmoothingEnabled = false;
    stars = Array.from({ length: Math.round(LW * LH / 260) }, () => ({ x: Math.random() * LW, y: Math.random() * LH, p: Math.random() * 6, b: Math.random() }));
    clouds = Array.from({ length: 26 }, () => newCloud(Math.random() * LH * 1.4 - LH * .2));
  }
  const newCloud = y => ({ x: Math.random() * LW, y, w: 14 + Math.random() * 40, z: .5 + Math.random() * 1.2 });

  // ---------- the sky you rise through ----------
  const SKY = [[118, 205, 255], [64, 140, 230], [38, 70, 170], [30, 24, 92], [12, 6, 40]];
  function skyAt(p) { const f = Math.min(.999, Math.max(0, p)) * (SKY.length - 1), i = Math.floor(f); return [SKY[i], SKY[i + 1], f - i]; }
  function drawSky(p, speed, up) {
    const [a, b, f] = skyAt(p); // dithered blend of two bands, darker toward the top
    for (let y = 0; y < LH; y += 1) { const t = Math.min(1, f + (1 - y / LH) * .18); g.fillStyle = css(mix(a, b, t)); g.fillRect(0, y, LW, 1); }
    if (p > .45) for (const s of stars) { const al = (p - .45) * 2 * (.4 + .6 * Math.abs(Math.sin(T * 2 + s.p))); px(s.x, s.y, `rgba(255,255,255,${al.toFixed(2)})`); }
    for (const c of clouds) { // clouds rush past (down when rising, up when falling)
      c.y += speed * c.z * (up ? 1 : -1); if (up && c.y > LH + 20) Object.assign(c, newCloud(-20 - Math.random() * 40)); if (!up && c.y < -30) Object.assign(c, newCloud(LH + 10 + Math.random() * 40));
      const al = Math.max(0, .9 - p * .9); if (al <= 0) continue; const sh = Math.min(1, speed / 6);
      g.fillStyle = `rgba(255,255,255,${al.toFixed(2)})`; g.fillRect(Math.round(c.x), Math.round(c.y), Math.round(c.w), Math.round(5 + sh * 14)); g.fillRect(Math.round(c.x + c.w * .2), Math.round(c.y - 3), Math.round(c.w * .5), 3);
    }
    for (let i = 0; i < speed * 2; i++) { const x = Math.random() * LW, y = Math.random() * LH, l = 4 + speed * 3; g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(Math.round(x), Math.round(y), 1, Math.round(l)); }
  }

  // ---------- the Hall of Origin ----------
  const HALL = { top: [9, 5, 34], mid: [40, 26, 96], low: [126, 82, 176], hor: [246, 196, 226] };
  let hallBg = null;
  function buildHall() {
    hallBg = document.createElement('canvas'); hallBg.width = LW; hallBg.height = LH; const c = hallBg.getContext('2d'), im = c.createImageData(LW, LH), d = im.data, hz = LH * .6;
    const stops = [HALL.top, HALL.mid, HALL.low, HALL.hor];
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
      const f = Math.min(1, y / hz) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(f)), t = f - i;
      let col = (t > bay(x, y)) ? stops[i + 1] : stops[i];
      const nx = x / LW - .3, ny = y / LH - .25, neb = Math.exp(-(nx * nx * 9 + ny * ny * 22)) * .5 + Math.exp(-((x / LW - .78) ** 2 * 14 + (y / LH - .18) ** 2 * 30)) * .4; // nebulae
      if (neb > bay(x + 1, y + 2) * .9 + .12 && y < hz) col = mix(col, [190, 120, 230], .35);
      const k4 = (y * LW + x) * 4; d[k4] = col[0]; d[k4 + 1] = col[1]; d[k4 + 2] = col[2]; d[k4 + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    const P = (x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
    // floating ruins on the horizon
    for (const [fx, w, h] of [[.08, 10, 26], [.16, 7, 18], [.84, 9, 24], [.93, 6, 15]]) { const x = LW * fx, y = hz - 6; P(x, y - h, '#7a5aa8', w, h); P(x - 2, y - h - 3, '#9d7cc6', w + 4, 3); P(x - 4, y, '#6b4b98', w + 8, 4); P(x - 2, y + 4, '#5a3d86', w + 4, 3); }
    // the cloud sea
    for (let x = 0; x < LW; x++) { const top = hz + 6 + Math.round(Math.sin(x * .09) * 3 + Math.sin(x * .031 + 1) * 4); P(x, top, '#fbe9f4', 1, 2); P(x, top + 2, '#efd6ea', 1, LH - top); if ((x * 13) % 7 < 2) P(x, top + 6 + (x % 5), '#e2c4de'); }
  }
  // geometry of the platform, gate and Arceus (logical px)
  function hallGeo() {
    const cx = LW / 2, portrait = LH > LW * 1.1, floorY = LH * (portrait ? .74 : .78), pw = Math.min(LW * .9, 300);
    const gw = Math.min(LW * (portrait ? .62 : .34), 140), gh = Math.min(LH * .5, gw * 1.15), gy = floorY - pw * .07;
    return { cx, floorY, pw, gw, gh, gy: floorY - 7, ax: cx, ay: floorY + 6 };
  }
  function drawHall(dt) {
    const G = hallGeo(); g.drawImage(hallBg, 0, 0);
    for (const s of stars) if (s.y < LH * .45) { const al = .3 + .7 * Math.abs(Math.sin(T * 1.6 + s.p)); px(s.x, s.y, `rgba(255,255,255,${al.toFixed(2)})`); if (s.b > .93) { px(s.x - 1, s.y, 'rgba(255,255,255,.4)'); px(s.x + 1, s.y, 'rgba(255,255,255,.4)'); } }
    // the great golden wheel of Arceus turning slowly in the sky (moves a little with your pointer)
    { const wx = G.cx + par.x * 6, wy = G.gy - G.gh * .7 + par.y * 4, R = Math.min(LW, LH) * .46, rot = T * .04;
      g.save(); g.globalAlpha = .28; for (let i = 0; i < 160; i++) { const a = i / 160 * 6.283 + rot; px(wx + Math.cos(a) * R, wy + Math.sin(a) * R * .9, '#ffe9a8', 2, 2); px(wx + Math.cos(a) * R * .82, wy + Math.sin(a) * R * .82 * .9, '#f0c96a'); }
      for (let s = 0; s < 4; s++) { const a = rot + s * Math.PI / 2 + Math.PI / 4; for (let j = R * .82; j < R; j += 2) px(wx + Math.cos(a) * j, wy + Math.sin(a) * j * .9, '#ffe9a8', 2, 2); ellipse(wx + Math.cos(a) * R, wy + Math.sin(a) * R * .9, 4, 4, ['#ff6b6b', '#5ce1e6', '#8dff6e', '#ffd84d'][s]); }
      g.restore(); }
    drawFlyers(dt, 'far');
    // the gate: light behind it first, then pillars, arch and doors
    const gx = G.cx, top = G.gy - G.gh, dw = G.gw * .36, open = GATE.open;
    if (open > 0) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .22 + Math.sin(T + i) * .03, L = LH * (.5 + open); g.fillStyle = `rgba(255,236,180,${(.08 * open).toFixed(3)})`; g.beginPath(); g.moveTo(gx, G.gy - G.gh * .45); g.lineTo(gx + Math.cos(a - .06) * L, G.gy - G.gh * .45 + Math.sin(a - .06) * L); g.lineTo(gx + Math.cos(a + .06) * L, G.gy - G.gh * .45 + Math.sin(a + .06) * L); g.fill(); } g.restore(); }
    // platform
    ellipse(G.cx, G.floorY + 6, G.pw / 2 + 3, 13, '#6a4d92'); ellipse(G.cx, G.floorY + 3, G.pw / 2 + 2, 12, '#c9a23a'); ellipse(G.cx, G.floorY, G.pw / 2, 11, '#f1ecfa');
    ellipse(G.cx, G.floorY - 1, G.pw / 2 - 8, 8, '#e2daf2');
    for (let r = 1; r <= 4; r++) { const rx = (G.pw / 2 - 10) * r / 4, n = Math.round(rx * .9); for (let i = 0; i < n; i++) { const a = i / n * 6.283; if ((i + r) % 2) px(G.cx + Math.cos(a) * rx, G.floorY - 1 + Math.sin(a) * 7.2 * r / 4, r % 2 ? '#d6caee' : '#f7f3ff', 2, 1); } }
    ring(G.cx, G.floorY - 1, G.pw / 2 - 12, 'rgba(201,162,58,.8)', 7.4); ring(G.cx, G.floorY - 1, G.pw * .18, 'rgba(201,162,58,.9)', 2.4);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (let j = 2; j < G.pw * .16; j += 2) px(G.cx + dx * j, G.floorY - 1 + dy * j * .15, '#e8c45a');
    for (let i = -3; i <= 3; i++) px(G.cx + i * G.pw / 8, G.floorY + 9 + Math.abs(i) * -1, '#a383c9', 1, 3);
    // side pillars
    for (const s of [-1, 1]) for (const [o, h] of [[.42, .55], [.3, .45]]) { const x = G.cx + s * G.pw * o, ht = G.gh * h, y = G.floorY - 4; px(x - 4, y - ht, '#f4f0fb', 8, ht); px(x + 2, y - ht, '#cfc4e6', 2, ht); px(x - 6, y - ht - 4, '#e8c45a', 12, 4); px(x - 6, y - 3, '#c9a23a', 12, 3); }
    // arch
    px(gx - G.gw / 2, top + G.gh * .25, '#f4f0fb', 10, G.gh * .75); px(gx + G.gw / 2 - 10, top + G.gh * .25, '#f4f0fb', 10, G.gh * .75);
    px(gx - G.gw / 2 + 7, top + G.gh * .25, '#cfc4e6', 3, G.gh * .75); px(gx + G.gw / 2 - 3, top + G.gh * .25, '#cfc4e6', 3, G.gh * .75);
    for (let i = 0; i <= 40; i++) { const a = Math.PI + i / 40 * Math.PI, x = gx + Math.cos(a) * G.gw / 2, y = top + G.gh * .25 + Math.sin(a) * G.gh * .25; px(x - 2, y - 2, '#e8c45a', 5, 5); px(x - 1, y - 1, '#fff1b0', 2, 2); }
    // Arceus' golden ring crest on the arch
    const ry = top + 2; ring(gx, ry + 6, 9, '#ffd84d'); ring(gx, ry + 6, 8, '#c9a23a'); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + T * .5; px(gx + Math.cos(a) * 9 - 1, ry + 6 + Math.sin(a) * 9 - 1, ['#ff4d5e', '#5ce1e6', '#9dff6e', '#ffd84d'][i], 3, 3); }
    // the doors, sliding apart as the gate opens
    const dTop = top + G.gh * .3, dH = G.floorY - 4 - dTop, slide = dw * open;
    if (open > 0) { g.fillStyle = `rgba(255,248,220,${Math.min(1, open * 1.4)})`; g.fillRect(Math.round(gx - dw), Math.round(dTop), Math.round(dw * 2), Math.round(dH)); }
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? gx - dw - slide : gx + slide, w = dw;
      px(x0, dTop, '#e9c868', w, dH); px(x0 + (s < 0 ? w - 2 : 0), dTop, '#fff1b0', 2, dH);
      for (let r = 0; r < 4; r++) { const yy = dTop + 6 + r * (dH - 12) / 3; px(x0 + 4, yy, '#c49a2c', w - 8, 2); }
      ring(x0 + w / 2, dTop + dH * .45, Math.max(4, w * .22), '#b98b20');
    }
    if (open === 0) { g.save(); g.globalCompositeOperation = 'lighter'; px(gx - 1, dTop, `rgba(255,240,190,${(.5 + .3 * Math.sin(T * 3)).toFixed(2)})`, 2, dH); g.restore(); }
    // stairs
    for (let i = 0; i < 3; i++) px(gx - dw - 4 - i * 4, G.floorY - 4 + i * 2, i % 2 ? '#ddd3ee' : '#f4f0fb', dw * 2 + 8 + i * 8, 2);
    // cloud puffs drifting past the platform, and the odd shooting star
    for (let i = 0; i < 7; i++) { const w = 18 + (i * 13) % 26, x = ((i * 97 + T * (5 + i % 3 * 3)) % (LW + 80)) - 40, y = G.floorY + 10 + (i % 4) * 7; g.fillStyle = 'rgba(255,240,250,.85)'; g.fillRect(Math.round(x), Math.round(y), w, 4); g.fillRect(Math.round(x + w * .2), Math.round(y - 3), Math.round(w * .5), 3); g.fillStyle = 'rgba(226,196,222,.9)'; g.fillRect(Math.round(x), Math.round(y + 4), w, 2); }
    if (Math.random() < dt * .35) fx.push({ x: Math.random() * LW, y: Math.random() * LH * .25, vx: -90 - Math.random() * 60, vy: 40, c: '#ffffff', life: 1, d: 2.2, s: 1, star: 1 });
    if (GATE.open > 0 && GATE.open < 1) for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283, r = 60 + Math.random() * 60; fx.push({ x: gx + Math.cos(a) * r, y: G.gy - G.gh * .45 + Math.sin(a) * r * .6, vx: -Math.cos(a) * r * 1.6, vy: -Math.sin(a) * r * 1, c: Math.random() < .5 ? '#fff6c8' : '#ffd84d', life: .6, d: 1.6 }); }
    drawFlyers(dt, 'near');
    // Arceus
    const s = spr(493), land = eout(Math.min(1, A.land)), bob = Math.sin(T * 1.6) * 1.5 * land, ax = G.ax - A.aside * G.gw * .75, ay = G.ay - s.h / 2 + bob - A.aside * 10 - A.rear * 4 - (1 - land) * LH * .75;
    if (A.land < 1.2) { const al = Math.max(0, Math.min(1, 1.25 - A.land)); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,240,190,${(.35 * al).toFixed(2)})`; g.fillRect(Math.round(ax - s.w * .45), 0, Math.round(s.w * .9), Math.round(G.ay + 4)); g.fillStyle = `rgba(255,255,255,${(.4 * al).toFixed(2)})`; g.fillRect(Math.round(ax - s.w * .15), 0, Math.round(s.w * .3), Math.round(G.ay + 4)); g.restore(); }
    if (A.land < 1 && A.land + dt * .7 >= 1) { shake = 5; burst(ax, G.ay, ['#fff6c8', '#ffd84d', '#ffffff'], 40, 70, 30); SFX.chime(); }
    const PL = ['#ff5a3c', '#3c8cff', '#ffd23c', '#5ad25a', '#9ae6ff', '#b4643c', '#a050c8', '#d2b46e', '#8cc8ff', '#ff6eb4', '#a0d23c', '#b4a064', '#6450a0', '#6464ff', '#46323c', '#b4b4c8', '#ffaadc'];
    const plates = (front) => { const n = PL.length, conv = phase === 'open' ? Math.min(1, PT / .9) : 0; for (let i = 0; i < n; i++) { const a = T * .7 + i / n * 6.283, sn = Math.sin(a); if ((sn >= 0) !== front) continue; let x = ax + Math.cos(a) * s.w * .78, y = ay + 6 + sn * s.h * .22 - Math.sin(T * 2 + i) * 2; if (conv) { const tx = G.cx, ty = G.gy - G.gh * .45; x += (tx - x) * conv * conv; y += (ty - y) * conv * conv; } if (land < .9) continue; px(x - 2, y - 3, '#1a1030', 5, 7); px(x - 1, y - 2, PL[i], 3, 5); px(x - 1, y - 2, 'rgba(255,255,255,.6)', 1, 2); } };
    plates(false);
    A.x = ax; A.y = ay;
    const gl = .35 + .25 * Math.sin(T * 2) + A.glow;
    g.save(); g.globalCompositeOperation = 'lighter'; for (let r = 0; r < 4; r++) ring(ax, ay, s.w * .55 + r * 3 + Math.sin(T * 3 + r) * 1.5, `rgba(255,224,140,${(gl * (.5 - r * .1)).toFixed(2)})`, s.h * .5 + r * 3); g.restore();
    ellipse(ax, G.ay + 2, s.w * .35, 3, 'rgba(70,40,110,.45)');
    g.save(); if (A.rear) { g.translate(ax, ay + s.h / 2); g.rotate(-A.rear * .18); g.translate(-ax, -(ay + s.h / 2)); } blit(s, ax, ay, false); g.restore();
    plates(true);
    if (phase === 'hall' && !talk.open) { const by = ay - s.h / 2 - 8 + Math.round(Math.sin(T * 5) * 2); px(ax - 3, by, '#fff6c8', 7, 2); px(ax - 2, by + 2, '#fff6c8', 5, 1); px(ax - 1, by + 3, '#fff6c8', 3, 1); px(ax, by + 4, '#fff6c8', 1, 1); }
    for (let i = motes.length - 1; i >= 0; i--) { const m = motes[i]; m.y -= m.v * dt; m.x += Math.sin(T + m.p) * dt * 4; if (m.y < -2) { m.y = LH + 2; m.x = Math.random() * LW; } px(m.x, m.y, `rgba(255,232,160,${(.4 + .4 * Math.sin(T * 3 + m.p)).toFixed(2)})`); }
  }
  // legendaries frolicking around the hall
  const FLY = [
    { id: 384, layer: 'far', f: (t, W, H) => [((t * 26) % (W + 160)) - 80, H * .16 + Math.sin(t * 1.3) * H * .05], dir: 1 },
    { id: 249, layer: 'far', f: (t, W, H) => [W + 80 - ((t * 15 + 200) % (W + 160)), H * .3 + Math.sin(t * .8) * H * .04], dir: -1 },
    { id: 250, layer: 'far', f: (t, W, H) => [((t * 19 + 120) % (W + 160)) - 80, H * .08 + Math.cos(t * .9) * H * .04], dir: 1, trail: 1 },
    { id: 483, layer: 'far', f: (t, W, H) => [W * .1, H * .58 - 6 + Math.sin(t * .7) * 1.5], dir: -1, still: 1 },
    { id: 484, layer: 'far', f: (t, W, H) => [W * .9, H * .58 - 6 + Math.sin(t * .7 + 1) * 1.5], dir: 1, still: 1 },
    { id: 487, layer: 'far', f: (t, W, H) => { const c = (t * .25) % 2; return [W * (.2 + .6 * ((t * .07) % 1)), H * .64 + (c < 1 ? (1 - Math.sin(c * Math.PI)) * 30 : 30) ]; }, dir: 1, giratina: 1 },
    { id: 380, layer: 'near', f: (t, W, H) => [W * .5 + Math.cos(t * .9) * W * .46, H * .2 + Math.sin(t * 1.8) * H * .06], spin: .9 },
    { id: 381, layer: 'near', f: (t, W, H) => [W * .5 + Math.cos(t * .9 + Math.PI) * W * .46, H * .26 + Math.sin(t * 1.8 + 1) * H * .06], spin: .9, ph: Math.PI },
    { id: 151, layer: 'near', f: (t, W, H) => [W * (W > H ? .16 : .14) + Math.sin(t * .9) * 10, H * .52 + Math.sin(t * 2.3) * 6], dir: 1, bubble: 1 },
    { id: 385, layer: 'near', f: (t, W, H) => [W * (W > H ? .84 : .86) + Math.cos(t * .7) * 8, H * .48 + Math.sin(t * 1.7) * 5], dir: -1, twinkle: 1 },
    { id: 251, layer: 'near', f: (t, W, H) => [W * .9 + Math.sin(t * 1.1) * 8, H * .12 + Math.cos(t * 1.4) * 6], dir: -1 },
  ];
  function drawFlyers(dt, layer) {
    for (const f of FLY) {
      if (f.layer !== layer) continue; const [x, y] = f.f(T, LW, LH);
      let flip = f.dir > 0; if (f.spin) flip = -Math.sin(T * f.spin + (f.ph || 0)) > 0;
      const s = layer === 'far' ? small(f.id) : spr(f.id), sc = layer === 'near' && LW < 260 ? .5 : 1, ss = sc < 1 ? small(f.id) : s;
      if (f.giratina) { g.save(); g.beginPath(); g.rect(0, 0, LW, LH * .6 + 7); g.clip(); blit(ss, x, y, flip, .85); g.restore(); continue; }
      blit(ss, x, y, flip, layer === 'far' ? .8 : 1);
      if (f.trail && Math.random() < .6) fx.length < 300 && fx.push({ x: x - 10, y: y + 4, vx: -6, vy: 4, c: ['#ff5f5f', '#ffd84d', '#5cff9a', '#5ce1e6'][Math.floor(Math.random() * 4)], life: 1 });
      if (f.twinkle && Math.random() < .08) fx.push({ x: x + (Math.random() - .5) * 20, y: y - 10, vx: 0, vy: -4, c: '#fff6c8', life: 1 });
    }
  }
  function drawFx(dt) { for (let i = fx.length - 1; i >= 0; i--) { const p = fx[i]; p.life -= dt * (p.d || 1.2); if (p.life <= 0) { fx.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.gr || 0) * dt; px(p.x, p.y, p.c, p.s || 1, p.s || 1); if (p.star) for (let j = 1; j < 7; j++) px(p.x + j * 2, p.y - j * .9, `rgba(255,255,255,${(p.life * (1 - j / 7)).toFixed(2)})`); } }
  const burst = (x, y, cols, n, sp = 60, gr = 0, s = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (.3 + Math.random()); fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: cols[i % cols.length], life: 1, d: .7 + Math.random(), gr, s: Math.random() < .3 ? s + 1 : s }); } };

  // ---------- the ambush: each of the creation trio uses its signature move ----------
  const AMB_T = 4.6;
  function moveText(t) { // battle text, one line per move
    const lines = [[.35, 'DIALGA used ROAR OF TIME!'], [1.55, 'PALKIA used SPACIAL REND!'], [2.75, 'GIRATINA used SHADOW FORCE!'], [3.75, 'You were dragged into the Distortion World…']];
    for (let i = lines.length - 1; i >= 0; i--) if (t >= lines[i][0]) { if (UI.line !== i) { UI.line = i; say(lines[i][1], 9); } break; }
  }
  function drawAmbush(t) {
    const cx = LW / 2, cy = LH * .46, frozen = t > .5 && t < 1.5;
    drawSky(1, frozen ? 0 : 1.5, true); moveText(t);
    const you = spr(avatarId), sink = Math.max(0, t - 3.7) / .9, yy = LH * .78 - sink * LH * .32, ysc = Math.max(.15, 1 - sink);
    // Dialga: Roar of Time. The world turns blue and stops; a clock spins backwards.
    const dA = eout(Math.min(1, t / .45)), dX = -LW * .4 + (LW * .18 + LW * .4) * dA;
    if (t > .45 && t < 1.55) {
      const p = (t - .45) / 1.1; g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(60,110,255,${(.38 * Math.sin(Math.min(1, p * 2) * Math.PI / 2) * (1 - Math.max(0, p - .8) * 5)).toFixed(2)})`; g.fillRect(0, 0, LW, LH); g.restore();
      const R = Math.min(LW, LH) * .32; ring(cx, cy, R, 'rgba(160,200,255,.8)'); ring(cx, cy, R - 2, 'rgba(90,140,255,.6)');
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; px(cx + Math.cos(a) * (R - 5) - 1, cy + Math.sin(a) * (R - 5) - 1, '#cfe0ff', 3, 3); }
      const hand = -p * 18; for (let j = 0; j < R * .8; j++) px(cx + Math.cos(hand) * j, cy + Math.sin(hand) * j, '#e8f0ff', 2, 2); for (let j = 0; j < R * .5; j++) px(cx + Math.cos(hand / 12) * j, cy + Math.sin(hand / 12) * j, '#9fc0ff', 2, 2);
      for (let k = 0; k < 3; k++) { const r = ((p * 1.6 + k / 3) % 1) * Math.max(LW, LH) * .7; ring(cx, cy, r, `rgba(140,190,255,${(.6 * (1 - r / (Math.max(LW, LH) * .7))).toFixed(2)})`); }
      if (!AMB[0]) { AMB[0] = 1; flash = .5; flashCol = '120,170,255'; shake = 6; SFX.roar(1); }
    }
    // Palkia: Spacial Rend. Two pink slashes split the picture and shove the halves apart.
    const pA = eout(Math.min(1, Math.max(0, (t - 1.2) / .45))), pX = LW * 1.4 - (LW * 1.4 - LW * .82) * pA;
    if (t > 1.65 && t < 2.75) {
      const p = (t - 1.65) / 1.1, off = Math.round(Math.sin(Math.min(1, p * 1.5) * Math.PI) * 10);
      for (const [y0, sl] of [[LH * .32, .45], [LH * .62, -.35]]) {
        g.save(); g.beginPath(); g.moveTo(0, y0 - LW * sl * .5); g.lineTo(LW, y0 + LW * sl * .5); g.lineTo(LW, LH); g.lineTo(0, LH); g.clip(); g.drawImage(cv, off, 0); g.restore();
        if (p < .7) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(255,120,200,${(.9 - p).toFixed(2)})`; g.lineWidth = 3; g.beginPath(); g.moveTo(-5, y0 - LW * sl * .5); g.lineTo(LW + 5, y0 + LW * sl * .5); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1; g.stroke(); g.restore(); }
      }
      if (!AMB[1]) { AMB[1] = 1; flash = .45; flashCol = '255,120,200'; shake = 8; SFX.roar(1.35); burst(cx, LH * .32, ['#ff7ac8', '#ffffff'], 30, 120); }
    }
    // Giratina: Shadow Force. Shadows creep in from the edges, then the rift tears open.
    const gA = eout(Math.min(1, Math.max(0, (t - 2.4) / .5))), gY = -LH * .3 + (LH * .17 + LH * .3) * gA;
    if (t > 2.75) {
      const p = Math.min(1, (t - 2.75) / 1.2);
      for (let y = 0; y < LH; y += 2) for (let x = 0; x < LW; x += 2) { const e = Math.min(x, y, LW - x, LH - y) / (Math.min(LW, LH) * .5); if (e < p * .55 + Math.sin(x * .3 + y * .2 + T * 3) * .04 - BAY[((y >> 1) & 3) * 4 + ((x >> 1) & 3)] * .25) { g.fillStyle = 'rgba(10,2,20,.85)'; g.fillRect(x, y, 2, 2); } }
      if (!AMB[2]) { AMB[2] = 1; flash = .6; flashCol = '150,70,230'; shake = 10; SFX.roar(.7); }
      const r = Math.min(LW, LH) * .3 * eout(Math.min(1, (t - 3) / .7));
      if (r > 1) {
        ellipse(cx, cy, r + 4, r * .62 + 4, '#3a1460'); ellipse(cx, cy, r + 2, r * .62 + 2, '#7a2cc0'); ellipse(cx, cy, r, r * .62, '#07020e');
        for (let a = 0; a < 6; a++) for (let i = 0; i < 34; i++) { const f = i / 34, ang = T * 5 + a * 1.047 + f * 5.5, rr = r * f; px(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr * .62, f > .7 ? '#c06cff' : f > .4 ? '#ff4d9a' : '#5cffb0'); }
        for (let i = 0; i < 6; i++) { const a = T * 2 + i * 1.05, len = r * (.6 + .3 * Math.sin(T * 3 + i)); for (let j = 0; j < len; j += 2) px(cx + Math.cos(a + j * .02) * (r + j), cy + Math.sin(a + j * .02) * (r + j) * .62, 'rgba(20,4,36,.9)', 2, 2); }
      }
    }
    // the trio themselves (they circle the rift at the end)
    const circ = t > 3.5 ? (t - 3.5) * 4 : -1, rr = Math.max(8, Math.min(LW, LH) * .38 * (1 - Math.max(0, t - 3.5) / 1.4));
    const at = (i, x, y) => circ < 0 ? [x, y] : [cx + Math.cos(circ + i * 2.09) * rr, cy + Math.sin(circ + i * 2.09) * rr * .6];
    if (t > 0) { const [x, y] = at(0, dX, cy - LH * .05); blit(spr(483), x, y + Math.sin(T * 2) * 2, true); }
    if (t > 1.2) { const [x, y] = at(1, pX, cy - LH * .02); blit(spr(484), x, y + Math.sin(T * 2 + 1) * 2, false); }
    if (t > 2.4) { const [x, y] = at(2, cx, gY); g.save(); g.globalAlpha = Math.min(1, (t - 2.4) * 2); blit(spr(487), x, y, Math.sin(T * 2) > 0); g.restore(); }
    // you, pulled in
    if (ysc > .16) { g.save(); g.globalCompositeOperation = 'lighter'; ring(cx, yy, you.w * .5 * ysc + 2, 'rgba(255,240,200,.6)'); g.restore(); g.save(); if (sink > 0) { g.translate(cx, yy); g.rotate(sink * 9); g.translate(-cx, -yy); } blit(you, cx, yy, false, 1, ysc); g.restore(); }
  }
  // ---------- the Distortion World: floating islands rush past, then light at the end ----------
  let isles = [];
  function drawWarp(t) { // 0..1.7 s
    const cx = LW / 2, cy = LH / 2;
    for (let y = 0; y < LH; y++) { const f = Math.abs(y - cy) / cy; g.fillStyle = css(mix([40, 14, 70], [24, 86, 74], f)); g.fillRect(0, y, LW, 1); }
    for (let i = 0; i < 5; i++) { const a = T * .4 + i * 1.256; g.save(); g.globalAlpha = .22; for (let j = 0; j < 90; j++) { const f = j / 90, rr = f * Math.max(LW, LH) * .7, aa = a + f * 4; px(cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr * .7, i % 2 ? '#c06cff' : '#5cffb0', 3, 2); } g.restore(); }
    { const s = small(487), gx2 = ((t * .5 + .1) % 1.4 - .2) * LW; g.save(); g.globalAlpha = .45; g.filter = 'brightness(0.15)'; blit(s, gx2, LH * .28 + Math.sin(T * 2) * 4, true, .5, 2); g.filter = 'none'; g.restore(); }
    if (!isles.length) isles = Array.from({ length: 64 }, () => ({ a: Math.random() * 6.283, z: Math.random(), w: 10 + Math.random() * 22, tree: Math.random() < .5, up: Math.random() < .5, fall: Math.random() < .2 }));
    for (const s of isles) { // depth sort by z: far first
      s.z += .016 * (1 + t * 2); if (s.z > 1) { s.z = 0; s.a = Math.random() * 6.283; }
    }
    for (const s of [...isles].sort((a, b) => a.z - b.z)) {
      const d = Math.pow(s.z, 2.2), r = d * Math.max(LW, LH) * .8, x = cx + Math.cos(s.a) * r, y = cy + Math.sin(s.a) * r * .8, w = Math.max(1, s.w * (.2 + d * 2.2)), h = Math.max(1, w * .35);
      g.fillStyle = '#7a6a96'; g.fillRect(Math.round(x - w / 2), Math.round(y), Math.round(w), Math.round(h)); g.fillStyle = '#9a8ab6'; g.fillRect(Math.round(x - w / 2), Math.round(y), Math.round(w), 1); if (s.fall && w > 8) { g.fillStyle = 'rgba(140,220,255,.7)'; g.fillRect(Math.round(x + w * .2), Math.round(y - h * 3), 2, Math.round(h * 3)); } g.fillStyle = '#3fa36a'; g.fillRect(Math.round(x - w / 2), Math.round(y - (s.up ? -h : 1)), Math.round(w), 1);
      g.fillStyle = '#4a3a66'; g.fillRect(Math.round(x - w * .3), Math.round(y + h), Math.round(w * .6), Math.round(h * .8)); g.fillRect(Math.round(x - w * .12), Math.round(y + h * 1.8), Math.round(w * .24), Math.round(h * .6));
      if (s.tree && w > 6) { g.fillStyle = '#8a5d3a'; g.fillRect(Math.round(x), Math.round(y + (s.up ? h : -h * 1.4)), 1, Math.round(h * 1.4)); g.fillStyle = '#4fc07a'; g.fillRect(Math.round(x - 3), Math.round(y + (s.up ? h * 2.2 : -h * 2.1)), 7, 4); }
    }
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + T, r = ((t * 1.3 + i / 18) % 1) * Math.max(LW, LH) * .7; px(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .8, i % 3 ? '#c06cff' : '#5cffb0', 2, 2); }
    const L = Math.max(0, t - .8) / .9; if (L > 0) { ellipse(cx, cy, L * L * Math.max(LW, LH), L * L * Math.max(LW, LH) * .8, `rgba(255,244,214,${Math.min(1, L * 1.3).toFixed(2)})`); }
    flash = Math.max(flash, (t - 1.45) * 4); flashCol = '255,250,235';
  }
  // ---------- frame loop ----------
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; T += dt; PT += dt;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
    if (shake > 0) { g.setTransform(1, 0, 0, 1, Math.round((Math.random() - .5) * shake), Math.round((Math.random() - .5) * shake)); shake = Math.max(0, shake - dt * 20); }
    if (phase === 'flare') {
      g.clearRect(0, 0, LW, LH); const p = Math.min(1, PT / .7), lx = lampAt.x / k, ly = lampAt.y / k, r = 4 + p * p * p * Math.hypot(LW, LH);
      for (let q = 3; q >= 1; q--) ellipse(lx, ly, r * q / 3, r * q / 3, `rgba(255,246,200,${(.15 + p * .3 * (4 - q) / 3).toFixed(2)})`); ellipse(lx, ly, 3 + p * 6, 3 + p * 6, '#ffffff'); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + T; g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(Math.round(lx + Math.cos(a) * r * .6), Math.round(ly + Math.sin(a) * r * .6), 2, 2); }
      if (PT >= .7) go('rise');
    } else if (phase === 'rise') {
      const p = Math.min(1, PT / 2.3), sp = 2 + Math.sin(p * Math.PI) * 9; drawSky(ease(p), sp, true);
      const you = spr(avatarId), y = LH * .78 + Math.sin(T * 8) * 1.5; g.save(); g.globalCompositeOperation = 'lighter'; ring(LW / 2, y, you.w * .5 + 3, 'rgba(255,240,200,.5)'); g.restore(); blit(you, LW / 2, y, false);
      for (let i = 0; i < 2; i++) fx.push({ x: LW / 2 + (Math.random() - .5) * you.w * .6, y: y + you.h * .4, vx: 0, vy: 30 + Math.random() * 40, c: 'rgba(255,240,200,.8)', life: .8 });
      if (PT > 1.3 && !UI.said) { UI.said = 1; say('A wild DIALGA, PALKIA and GIRATINA appeared!', 2.5); }
      if (PT >= 2.3) go('ambush');
    } else if (phase === 'ambush') { drawAmbush(PT); if (PT >= AMB_T) { go('warp'); root.querySelector('.obox').hidden = true; } }
    else if (phase === 'warp') { drawWarp(PT); if (PT >= 1.7) { go('hall'); flash = 1; flashCol = '255,250,235'; } }
    else if (phase === 'hall' || phase === 'speak' || phase === 'open' || phase === 'judge' || phase === 'console') {
      if (phase === 'console') { GATE.open = 1; A.aside = 1; A.glow = .2; }
      if (A.land < 1.3) { const was = A.land; A.land += dt * .7; if (was < 1.05 && A.land >= 1.05 && phase === 'hall') UI.hall(); }
      par.x += (par.tx - par.x) * Math.min(1, dt * 3); par.y += (par.ty - par.y) * Math.min(1, dt * 3);
      if (!hallBg || hallBg.width !== LW || hallBg.height !== LH) buildHall();
      if (phase === 'open') { const p = Math.min(1, PT / 2.6); A.aside = ease(Math.min(1, PT / 1)); GATE.open = ease(Math.max(0, Math.min(1, (PT - .6) / 1.2))); A.glow = .3;
        if (PT > 1.8) { const z = 1 + ease((PT - 1.8) / .8) * 5, G = hallGeo(); g.setTransform(z, 0, 0, z, G.cx * (1 - z), (G.gy - G.gh * .45) * (1 - z)); flash = Math.max(flash, (PT - 2.1) * 2.2); flashCol = '255,248,225'; }
        if (PT >= 2.7) return enterConsole(); }
      if (phase === 'judge') judgeStep();
      drawHall(dt);
      if (phase === 'judge') drawJudgment();
    } else if (phase === 'fall') {
      const p = Math.min(1, PT / 1.7); drawSky(1 - ease(p), 3 + p * 12, false);
      const you = spr(avatarId), x = LW / 2 + Math.sin(T * 9) * 3, y = LH * .3; g.save(); g.translate(x, y); g.rotate(T * 9); g.translate(-x, -y); blit(you, x, y, false); g.restore();
      if (PT >= 1.7) return finishFall();
    }
    drawFx(dt);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (flash > 0) { g.fillStyle = `rgba(${flashCol},${Math.min(1, flash).toFixed(2)})`; g.fillRect(0, 0, LW, LH); flash = Math.max(0, flash - dt * 1.6); }
  }
  function go(p) { phase = p; PT = 0; if (p === 'hall') { motes = Array.from({ length: 40 }, () => ({ x: Math.random() * LW, y: Math.random() * LH, v: 3 + Math.random() * 6, p: Math.random() * 6 })); A.land = 0; root.querySelector('.oback').hidden = false; root.querySelector('.oskip').hidden = true; const s = store.get(); if (!s.originSeen) { s.originSeen = 1; store.set(s); } } }

  // ---------- Judgment ----------
  function judgeStep() { A.rear = Math.min(1, PT / .5) * (PT < 2 ? 1 : 0); A.glow = Math.min(1.2, PT); if (PT > 1 && PT < 1.05) { shake = 10; flash = .8; flashCol = '255,236,170'; SFX.boom && SFX.boom(); } if (PT >= 2.1) go('fall'); }
  function drawJudgment() {
    if (PT < .5) return; const ax = A.x, ay = A.y;
    for (let i = 0; i < 6; i++) { const a = T * 4 + i * 1.047, r = 30 + (PT - .5) * 30; px(ax + Math.cos(a) * r - 2, ay + Math.sin(a) * r * .6 - 2, '#ffd84d', 4, 4); }
    if (PT > .95) { // the beam, straight at you
      const w = Math.min(1, (PT - .95) * 3), bw = LW * (.2 + w * 1.1); g.save(); g.globalCompositeOperation = 'lighter';
      g.fillStyle = 'rgba(255,240,180,.55)'; g.beginPath(); g.moveTo(ax - 6, ay); g.lineTo(ax + 6, ay); g.lineTo(LW / 2 + bw, LH + 10); g.lineTo(LW / 2 - bw, LH + 10); g.fill();
      g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.moveTo(ax - 2, ay); g.lineTo(ax + 2, ay); g.lineTo(LW / 2 + bw * .4, LH + 10); g.lineTo(LW / 2 - bw * .4, LH + 10); g.fill(); g.restore();
      if (Math.random() < .5) burst(LW / 2, LH * .9, ['#fff6c8', '#ffd84d'], 4, 90);
    }
  }
  async function finishFall() {
    close(); toast('Arceus cast you out of the Hall of Origin.', 2400);
    await Intro.play(true, { fall: true });
  }

  // ---------- dialogue + UI ----------
  const talk = { open: false };
  const UI = {
    said: 0,
    hall() {
      UI.box(`<b class="onm">ARCEUS</b><p>…A diver, this far above the waves. Approach, if you dare.</p><small>Tap Arceus to speak.</small>`);
      root.querySelector('.oback').hidden = false;
    },
    box(html) {
      const b = root.querySelector('.obox'), wasHidden = b.hidden; b.innerHTML = html; b.hidden = false;
      if (wasHidden) b.animate([{ transform: 'translate(-50%,12px)', opacity: 0 }, { transform: 'translate(-50%,0)', opacity: 1 }], { duration: 220, easing: 'steps(4)' });
      const p = b.querySelector('p:not(.dots)'); if (!p || RM) return; const full = p.textContent; p.textContent = ''; let i = 0; clearInterval(UI.tw);
      UI.tw = setInterval(() => { i += 1; p.textContent = full.slice(0, i); if (i % 2) SFX.type(); if (i >= full.length) clearInterval(UI.tw); }, 24);
    },
  };
  function say(text, secs = 2) { UI.box(`<p>${esc(text)}</p>`); clearTimeout(say.t); say.t = setTimeout(() => { if (phase === 'rise' || phase === 'ambush' || phase === 'warp') root.querySelector('.obox').hidden = true; }, secs * 1000); }
  function speak() {
    if (phase !== 'hall' || talk.open) return; talk.open = true; phase = 'speak';
    UI.box(`<b class="onm">ARCEUS</b><p>Speak the word of origin, and the gate shall answer.</p>
      <form class="opass" autocomplete="off"><input id="oCode" type="password" autocapitalize="off" maxlength="40" autocomplete="off" spellcheck="false" aria-label="Passcode" placeholder="• • • • •"><button class="big-btn">Speak</button></form><button class="onvm" type="button">Never mind</button>`);
    root.querySelector('.onvm').onclick = () => { talk.open = false; phase = 'hall'; UI.hall(); };
    const f = root.querySelector('.opass'), inp = root.querySelector('#oCode'); setTimeout(() => inp.focus(), 60);
    f.onsubmit = async e => { e.preventDefault(); const code = inp.value.trim(); if (!code) return; f.querySelector('button').disabled = true; UI.box(`<b class="onm">ARCEUS</b><p class="dots">…</p>`); await new Promise(r => setTimeout(r, 700)); const r = await check(code); verdict(r); };
  }
  async function check(code) {
    if (await Net.detect(true)) {
      try {
        const r = await fetch('/api/admin/unlock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) }), j = await r.json().catch(() => ({}));
        if (r.ok && j.token) { sessionStorage.setItem('origin-token', j.token); sessionStorage.setItem('origin-role', j.role || 'owner'); sessionStorage.setItem('origin-who', j.name || 'owner'); mode = 'server'; return { ok: true }; }
        if (r.status === 429) return { ok: false, rest: j.error }; if (r.status === 403) return { ok: false };
      } catch (e) {} // server unreachable: fall back to the local gate
    }
    if (!previewHost()) return { ok: false, offline: true, blocked: true }; // live site but the server isn't answering: no local backdoor
    const h = await sha('pokrillion-gate:' + code), s = store.get(); mode = 'local';
    if (!s.gateHash) { if (String(code).length < 4) return { ok: false, offline: true }; s.gateHash = h; store.set(s); return { ok: true, offline: true, first: true }; }
    return { ok: h === s.gateHash, offline: true };
  }
  function verdict(r) {
    talk.open = false;
    if (r.ok) { UI.box(`<b class="onm">ARCEUS</b><p>…So be it. The gate yields to you.</p>`); SFX.chime(); if (mode !== 'server' || (sessionStorage.getItem('origin-role') || 'owner') === 'owner') Shop.unlockSecret('partner', 'p493'); go('open'); burst(A.x, A.y, ['#ffd84d', '#fff6c8', '#5ce1e6'], 50, 80); return; }
    if (r.rest) { UI.box(`<b class="onm">ARCEUS</b><p>${esc(r.rest)}</p>`); phase = 'hall'; setTimeout(() => leave(), 2200); return; }
    UI.box(`<b class="onm">ARCEUS</b><p>You are not worthy. JUDGMENT!</p>`); go('judge');
    if (r.blocked) setTimeout(() => toast(`The server isn't answering, so the Hall can't open right now. Why: ${Net.why || 'unknown'}. Try again in a minute.`, 7000), 1800);
    else if (r.offline) setTimeout(() => toast("Offline copy: that isn't this device's offline passcode.", 5000), 1800);
  }

  // ---------- open / close ----------
  function build() {
    root = document.createElement('div'); root.id = 'origin';
    root.innerHTML = `<canvas aria-hidden="true"></canvas><button class="oback ghost" hidden>↓ Return to the sea</button><button class="oskip ghost" hidden>Skip ›</button><div class="obox" hidden></div><div id="oConsole" hidden></div>`;
    document.body.appendChild(root); cv = root.querySelector('canvas'); g = cv.getContext('2d');
    cv.addEventListener('click', e => { if (phase !== 'hall' || A.land < 1) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k, s = spr(493); if (Math.abs(x - A.x) < s.w * .6 && Math.abs(y - A.y) < s.h * .6) speak(); });
    cv.addEventListener('pointermove', e => { par.tx = (e.clientX / innerWidth - .5) * 2; par.ty = (e.clientY / innerHeight - .5) * 2; if (phase !== 'hall' || A.land < 1) { cv.style.cursor = ''; return; } const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k, s = spr(493); cv.style.cursor = Math.abs(x - A.x) < s.w * .6 && Math.abs(y - A.y) < s.h * .6 ? 'pointer' : ''; });
    root.querySelector('.oback').onclick = () => leave();
    root.querySelector('.oskip').onclick = () => { if (phase === 'flare' || phase === 'rise' || phase === 'ambush' || phase === 'warp') { root.querySelector('.obox').hidden = true; go('hall'); flash = 1; flashCol = '255,250,235'; } };
    addEventListener('resize', () => { if (phase !== 'off') { size(); hallBg = null; } });
    addEventListener('keydown', e => { if (e.key === 'Escape' && phase === 'hall') leave(); });
  }
  function begin(lamp) {
    if (busy) return; busy = true; if (!root) build(); lampAt = lamp; T = 0; fx = []; UI.said = 0; A.aside = A.rear = A.glow = 0; GATE.open = 0; talk.open = false; flash = 0; AMB.length = 0; UI.line = -1; isles = []; A.land = 0;
    avatarId = (itemOf('avatar', Shop.equipped('avatar')) || { mon: 129 }).mon;
    root.className = 'on'; root.querySelector('.obox').hidden = true; root.querySelector('.oback').hidden = true; root.querySelector('.oskip').hidden = !store.get().originSeen; root.querySelector('#oConsole').hidden = true; cv.hidden = false;
    size(); hallBg = null; go('flare'); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    SFX.ensure && SFX.ensure(); SFX.whoosh();
  }
  function close() { cancelAnimationFrame(raf); phase = 'off'; busy = false; if (root) { root.className = ''; root.querySelector('#oConsole').hidden = true; } }
  function leave() { // a gentle exit: no judgment
    UI.box('<p>You drift back down to the sea…</p>'); phase = 'fallsoft';
    root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'steps(7)' }).finished.then(() => { close(); root.style.opacity = ''; });
  }
  function enterConsole() {
    phase = 'console'; PT = 0; flash = 1; flashCol = '255,248,225'; root.classList.add('console'); root.querySelector('.obox').hidden = true; root.querySelector('.oback').hidden = true;
    Console.open(root.querySelector('#oConsole'), mode);
  }

  // ---------- the secret door: the lighthouse lamp ----------
  function nearLamp(x, y) { // only the light itself, not the tower
    try { const L = Scene.lamp(); return Scene.cam < 40 && Math.hypot(x - L.x, y - L.y) < Math.max(16, 7 * L.s) ? L : null; } catch (e) { return null; }
  }
  function idle() { return !busy && !INTRO_ON && !G && !(typeof Party !== 'undefined' && Party.mode) && !$('#modal').classList.contains('show') && $('#home').classList.contains('show'); }
  addEventListener('pointerdown', e => {
    if (!idle()) return; const L = nearLamp(e.clientX, e.clientY); if (!L) return;
    // the lamp wins over the top bar and the corner wordmark; only real, visible controls and the home card block it
    const t = e.target.closest('button,input,a,select,label,textarea,.card');
    if (t && t.id !== 'homeBtn' && !t.closest('#hud') && getComputedStyle(t).visibility !== 'hidden' && +getComputedStyle(t).opacity > .05) return;
    e.preventDefault(); e.stopPropagation(); begin(L);
  }, true);
  // on small phones the lamp can sit behind the menu: 5 quick taps on the POKRILLION title open the same door
  { let taps = []; addEventListener('pointerdown', e => { if (!e.target.closest || !e.target.closest('#logo') || !idle()) return; const now = Date.now(); taps = taps.filter(t => now - t < 2500); taps.push(now);
      if (taps.length >= 5) { taps = []; try { begin(Scene.lamp()); } catch (er) {} } }, true); }

  // ---------- gifts + broadcasts from the Hall, delivered to every diver ----------
  async function inbox() {
    try {
      if (!(await Net.detect())) return;
      const r = await fetch('/api/gifts?id=' + encodeURIComponent(myId()), { cache: 'no-store' }), j = await r.json();
      let tot = 0; for (const gft of j.gifts || []) { const s = store.get(); s.pearls = (s.pearls || 0) + gft.amount; store.set(s); tot += gft.amount; setTimeout(() => toast(`🎁 +${fmt(gft.amount)} pearls · ${gft.note}`, 4200), 400); }
      if (tot) { Shop.hud(); homeButtons(); }
      const m = await (await fetch('/api/motd', { cache: 'no-store' })).json();
      if (m.text && store.get().motdSeen !== m.t) showMotd(m);
    } catch (e) {}
  }
  function showMotd(m) {
    const b = document.createElement('div'); b.className = 'motd'; b.innerHTML = `<i class="pemo" style='background-image:${PixEmo.url('crown')}'></i><span>${esc(m.text)}</span><button aria-label="Dismiss">✕</button>`;
    document.body.appendChild(b); b.querySelector('button').onclick = () => { const s = store.get(); s.motdSeen = m.t; store.set(s); b.remove(); };
  }
  setTimeout(inbox, 3000);

  return { begin, inbox, showMotd, get phase() { return phase; }, close, leave, sha, get mode() { return mode; } };
})();

// ================= THE CONSOLE (behind the gate) =================
const Console = (() => {
  let el, mode = 'local', tab = 'overview', fps = null;
  const SERVER_BUILD = 35;
  const tok = () => sessionStorage.getItem('origin-token') || '';
  const server = () => mode === 'server' && Net.online && !!tok();
  const role = () => server() ? sessionStorage.getItem('origin-role') || 'owner' : 'owner';
  const can = need => ({ helper: 1, mod: 2, owner: 3 })[role()] >= ({ helper: 1, mod: 2, owner: 3 })[need];
  const why = async (msg, o = {}) => { const r = await ask(msg, { prompt: o.ph || 'Reason (goes in the log)', need: true, ok: o.ok || 'Do it', danger: o.danger, value: o.value }); return typeof r === 'string' ? r : null; };
  async function api(path, body, reason) {
    const r = await fetch('/api/admin/' + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', 'x-admin-token': tok(), ...(reason ? { 'x-why': encodeURIComponent(reason) } : {}) }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
    const j = await r.json().catch(() => ({})); if (r.status === 403 && /gate is closed/i.test(j.error || '')) { sessionStorage.removeItem('origin-token'); mode = 'local'; }
    if (r.status === 404 && j.error === 'not found') throw new Error('The server code on Cloudflare is older than the website, so this tab has nothing to talk to. Upload the whole server folder to GitHub again (see the yellow note at the top of the Hall).');
    if (!r.ok) throw new Error(j.error || r.statusText); return j;
  }
  const lg = what => { const s = store.get(); s.originLog = [{ t: Date.now(), what }, ...(s.originLog || [])].slice(0, 60); store.set(s); };
  const ALL_TABS = [
    ['home', 'Home', 493, 'helper', 'Dashboard'],
    ['people', 'People', 483, 'helper', 'Players'], ['feedback', 'Feedback', 441, 'helper', 'Players'], ['review', 'Reports & bans', 448, 'helper', 'Players'],
    ['engage', 'Game stats', 386, 'helper', 'Insights'], ['economy', 'Pearl economy', 385, 'helper', 'Insights'],
    ['codes', 'Promo codes', 279, 'mod', 'Rewards'], ['pearls', 'Gifts & pearls', 350, 'mod', 'Rewards'],
    ['broadcast', 'Broadcast', 249, 'mod', 'Game'], ['flags', 'Flags', 351, 'owner', 'Game'], ['lab', 'Test Lab', 151, 'helper', 'Game'], ['update', 'Updates', 137, 'owner', 'Game'],
    ['team', 'Team', 68, 'owner', 'Admin'], ['gate', 'Passcode', 487, 'owner', 'Admin'], ['log', 'Log', 251, 'helper', 'Admin']];
  let TABS = ALL_TABS;
  const icon = id => PixSpr.img(id, 'cic');
  const ago = t => { if (!t) return '—'; const s = (Date.now() - t) / 1000; return s < 90 ? 'just now' : s < 5400 ? Math.round(s / 60) + ' min ago' : s < 129600 ? Math.round(s / 3600) + ' h ago' : Math.round(s / 86400) + ' d ago'; };
  const MODE = { daily: 'Daily Dive', unlimited: 'Unlimited', archive: 'Archive', duel: 'Score Battle', 'pack:week': 'Theme Week', shop: 'shop', streaksave: 'streak saver' }, mname = m => MODE[m] || (String(m).startsWith('pack:') ? 'Pack: ' + m.slice(5) : m);
  const tile = (n, label, sub = '') => `<div class="ctile"><b>${n}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const panel = (title, body, cls = '') => `<section class="cpanel ${cls}"><h3>${title}</h3>${body}</section>`;
  const serverOnly = what => `<div class="cnote">${icon(487)}<p><b>${what} lives on the server.</b> This is an offline copy, so the gate only unlocked tools for this device. Open the game on your live Cloudflare site and pass the gate there to use it.${Net.why ? `<br><small><b>Why it's offline:</b> ${esc(Net.why)}</small>` : ''}</p></div>`;
  const flashMsg = (msg, bad) => { const m = el.querySelector('.cmsg'); m.textContent = msg; m.className = 'cmsg show' + (bad ? ' bad' : ''); clearTimeout(flashMsg.t); flashMsg.t = setTimeout(() => m.className = 'cmsg', 2600); };

  function open(node, m) {
    el = node; mode = m; el.hidden = false; TABS = ALL_TABS.filter(t => can(t[3])); if (!TABS.some(t => t[0] === tab)) tab = 'home';
    el.innerHTML = `<header class="chead">${PixSpr.img(493, 'carc')}<div><h2>HALL OF ORIGIN</h2><p>Admin console · <em class="${server() ? 'on' : ''}">${server() ? 'linked to the server' : 'this device only'}</em>${server() ? ` · <a class="clink" href="/admin#t=${encodeURIComponent(tok())}" target="_blank" rel="noopener">Answer review ↗</a>` : ''}${server() ? ` · signed in as <b>${esc(sessionStorage.getItem('origin-who') || 'owner')}</b> (${role()})` : ''}</p></div><button class="ghost cx">Leave the Hall</button></header><p class="cold" hidden></p>
      <nav class="ctabs">${TABS.map(([id, n, ic, , g], i) => `${i === 0 || TABS[i - 1][4] !== g ? `<p class="cgrp">${g}</p>` : ''}<button data-t="${id}" class="${id === tab ? 'on' : ''}">${icon(ic)}<span>${n}</span></button>`).join('')}</nav>
      <main class="cmain"></main><div class="cmsg" role="status"></div>`;
    el.querySelector('.cx').onclick = () => { el.hidden = true; Origin.leave(); };
    el.querySelectorAll('.ctabs button').forEach(b => b.onclick = () => show(b.dataset.t));
    el.animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 400, easing: 'steps(6)' });
    show(tab);
    if (server()) fetch('/api/ping', { cache: 'no-store' }).then(r => r.json()).then(j => { if ((j.build || 0) >= SERVER_BUILD) return; const o = el.querySelector('.cold'); o.hidden = false; o.innerHTML = '<b>The server code is out of date.</b> The website updated, but Cloudflare is still running an older copy of the <b>server</b> folder, so some tabs (People, Dashboard) will say "not found". Upload the whole <b>server</b> folder from the newest zip to GitHub, wait a minute, then reopen the Hall.'; }).catch(() => {});
  }
  async function show(t) {
    tab = t; el.querySelectorAll('.ctabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    const main = el.querySelector('.cmain'); main.innerHTML = '<p class="cload">Consulting the Hall…</p>'; main.scrollTop = 0;
    try { await VIEWS[t](main); } catch (e) { main.innerHTML = panel('Something went wrong', `<p class="cerr">${esc(e.message)}</p>`); }
  }

  const VIEWS = {
    // ===== Home: what's happening right now, what needs you, how today compares =====
    async home(main) {
      if (!server()) { main.innerHTML = serverOnly('The live dashboard') + VIEWS._device(); return; }
      const none = { rows: [] }, [d, on, today] = await Promise.all([api('stats'), api('people?f=online').catch(() => none), api('people?f=today').catch(() => none)]);
      const T = d.dau[d.dau.length - 1] || { n: 0, fresh: 0 }, Y = d.dau[d.dau.length - 2] || { n: 0 }, mx = Math.max(1, ...d.dau.map(x => x.n));
      const todo = [[d.feedback, 'new feedback', 'feedback'], [d.review, 'suspicious saves or scores', 'review'], [d.nameReports, 'reported names', 'review'], [d.reports, 'answer reports', null]].filter(x => x[0]);
      main.innerHTML = panel(`Right now <span class="cpill ${on.rows.length ? 'ok' : ''}">● ${on.rows.length} online</span>`, on.rows.length
          ? `<ul class="cpeople">${on.rows.map(r => personChip(r)).join('')}</ul>` : `<p class="csub">Nobody has the game open right now.${today.rows.length ? ` Last seen: ${today.rows.slice(0, 3).map(r => `<a href="#" data-pid="${r.id}" data-pname="${esc(r.name || '')}">${esc(r.name || 'Guest ' + r.id.slice(0, 4))}</a> ${ago(r.last)}`).join(', ')}.` : ''}</p>`)
        + panel('Needs you', todo.length ? `<div class="ctodo">${todo.map(([n, label, t]) => t ? `<button class="ghost" data-go="${t}"><b>${n}</b> ${label} →</button>` : `<a class="ghost btnlike" href="/admin#t=${encodeURIComponent(tok())}" target="_blank" rel="noopener"><b>${n}</b> ${label} ↗</a>`).join('')}</div>` : '<p class="csub">All clear. Nothing waiting for you. 🎉</p>')
        + panel('Today', `<div class="ctiles">${tile(T.n, 'people played', `${T.n >= Y.n ? '▲' : '▼'} ${Y.n} yesterday`)}${tile(T.fresh, 'brand new')}${tile(d.today.n || 0, 'finished the Daily', d.today.n ? 'avg ' + Math.round(d.today.avg) + ' pts' : '')}${tile(d.accounts, 'named players', '+' + d.newAccounts + ' this week')}</div>
          <div class="cchart">${d.dau.map(x => `<div title="${x.day}: ${x.n} people, ${x.fresh} new"><i style="height:${Math.max(3, x.n / mx * 100)}%"></i><b>${x.n}</b><span>${x.day.slice(8)}</span></div>`).join('')}</div>
          <p class="csub">People per day, last 14 days. This week: <b>${d.wau}</b> people · <b>${d.d1 == null ? '—' : d.d1 + '%'}</b> come back the next day · <b>${d.d7 == null ? '—' : d.d7 + '%'}</b> a week later. More in <a href="#" data-go="engage">Game stats</a>.</p>`)
        + `<div class="cgrid2">${panel("Today's deepest divers", d.top.length ? `<ol class="clist">${d.top.map(r => `<li><span>${esc(r.name)}</span><b>${r.score}</b></li>`).join('')}</ol>` : '<p class="csub">No finished dives today.</p>')}
          ${panel('Most-said answers today', d.answers.length ? `<ol class="clist">${d.answers.map(r => `<li><span>${r.label === '__miss' ? '<em>missed</em>' : esc(r.label)}</span><b>${r.n}</b></li>`).join('')}</ol>` : '<p class="csub">Nothing yet.</p>')}</div>`;
      wirePeople(main); main.querySelectorAll('[data-go]').forEach(b2 => b2.onclick = e => { e.preventDefault(); show(b2.dataset.go); });
    },
    _device() { const s = store.get(), st = Stats.st(); return panel('This device', `<div class="ctiles">${tile(fmt(s.pearls || 0), 'pearls')}${tile(fmt(st.dives || 0), 'dives played')}${tile(Object.keys(s.daily || {}).length, 'daily dives')}${tile(Stats.streak(), 'day streak')}</div><p class="csub">Diver <b>${esc(myName())}</b> · device id <code>${myId().slice(0, 6)}…</code></p>`); },
    // ===== People: everyone who has opened the game, named or not, in one list =====
    async people(main, f, q, sort) {
      if (!server()) { main.innerHTML = serverOnly('People'); return; }
      peopleState = { f: f || peopleState.f || 'today', q: q ?? peopleState.q ?? '', sort: sort || peopleState.sort || 'last' };
      const P = peopleState, r = await api(`people?f=${P.f}&sort=${P.sort}${P.q ? '&q=' + encodeURIComponent(P.q) : ''}`);
      const CH = [['online', '● Online now'], ['today', 'Today'], ['week', 'This week'], ['all', 'Everyone'], ['named', 'Named'], ['guests', 'Guests'], ['banned', 'Banned']];
      const CH2 = ['new', 'regular', 'casual', 'slipping', 'gone'].filter(k => k !== 'casual').map(k => [k, LAB[k][0]]), chip = ([k, n]) => `<button class="chip ${P.f === k ? 'on' : ''}" data-f="${k}">${n} <b>${r.counts[k] ?? 0}</b></button>`;
      main.innerHTML = panel('People', `<div class="cchips">${CH.map(chip).join('')}</div><div class="cchips"><span class="clabel">Type of player:</span>${CH2.map(chip).join('')}</div>
          <div class="crow"><input id="ppQ" placeholder="Search a name or player id" value="${esc(P.q)}"><select id="ppS">${[['last', 'Last seen'], ['first', 'Newest'], ['time', 'Most time'], ['days', 'Most days'], ['dives', 'Most dives'], ['pearls', 'Most pearls']].map(([k, n]) => `<option value="${k}" ${P.sort === k ? 'selected' : ''}>Sort: ${n}</option>`).join('')}</select></div>
          ${r.rows.length ? `<table class="ctable cpeopletab"><tr><th>Who</th><th>Type</th><th>Last seen</th><th>Days</th><th>Time</th><th>Dives</th><th>Dailies</th><th>Pearls</th><th>Device</th></tr>${r.rows.map(p => `<tr class="click ${p.banned ? 'ban' : ''}" data-pid="${p.id}" data-pname="${esc(p.name || '')}">
            <td>${dot(p)} <b>${esc(p.name || 'Guest')}</b> <code>${p.id.slice(0, 6)}</code>${p.cc ? ` <span title="${esc(country(p.cc))}">${flag(p.cc)}</span>` : ''}${p.banned ? ' <span class="cpill bad">banned</span>' : ''}</td><td>${labPill(p.lab)}</td><td>${p.online ? `<span class="con">${esc(doing(p.doing))}</span>` : p.last ? ago(p.last) : '—'}</td>
            <td>${p.days || 0}</td><td>${mins(p.secs || 0)}</td><td>${p.dives || 0}</td><td>${p.dailies || 0}</td><td>${p.pearls == null ? '—' : fmt(p.pearls)}</td><td><small>${esc(p.dev || '')}${p.ref && p.ref !== 'direct' ? ' · ' + esc(p.ref) : ''}</small></td></tr>`).join('')}</table>`
            : '<p class="csub">Nobody here.</p>'}
          <p class="csub"><b>Type of player:</b> 🆕 new in the last 2 days · 🔥 played 3+ of the last 7 days · 🙂 comes back now and then · 😴 used to play, gone 3+ days · 👋 played one day and never came back.<br><b>Named</b> = picked a diver name (progress saved to the cloud). <b>Guest</b> = played without a name yet, only on that device. Click anyone to see everything about them.</p>`);
      main.querySelectorAll('[data-f]').forEach(b2 => b2.onclick = () => VIEWS.people(main, b2.dataset.f));
      const go = () => VIEWS.people(main, P.f, main.querySelector('#ppQ').value.trim(), main.querySelector('#ppS').value);
      main.querySelector('#ppS').onchange = go; main.querySelector('#ppQ').onkeydown = e => { if (e.key === 'Enter') go(); };
      wirePeople(main);
    },
    players(main) { return VIEWS.people(main); },
    // ===== Pearl economy (moved off the home page) =====
    async economy(main) {
      if (!server()) { main.innerHTML = serverOnly('The pearl economy'); return; }
      const d = await api('stats'), mx = Math.max(1, ...d.flow.map(x => Math.max(x.earned, x.spent)));
      main.innerHTML = panel('Pearl economy, last 14 days', `<div class="ctiles">${tile(fmt(d.bank), 'pearls in players’ saves')}${tile(fmt(d.flow.reduce((a, x) => a + x.earned, 0)), 'earned')}${tile(fmt(d.flow.reduce((a, x) => a + x.spent, 0)), 'spent')}${d.src.map(x => tile(fmt(x.n), 'from ' + (x.src === 'gift' ? 'gifts' : x.src === 'codes' ? 'promo codes' : 'admin edits'))).join('')}</div>
          <div class="cchart">${d.flow.map(x => `<div title="${x.day}: +${x.earned} earned, -${x.spent} spent"><i style="height:${Math.max(3, x.earned / mx * 100)}%"></i><b>${fmt(x.earned)}</b><span>${x.day.slice(8)}</span></div>`).join('')}</div>
          <p class="csub">Bars = pearls earned per day. If "earned" runs far ahead of "spent", pearls are too easy: lower the multiplier in Flags or add shop items.</p>`)
        + panel('Richest divers', d.rich.length ? `<ol class="clist">${d.rich.map(r => `<li><span><a href="#" data-pname="${esc(r.name)}" data-pid="">${esc(r.name)}</a></span><b>${fmt(r.pearls)}</b></li>`).join('')}</ol>` : '<p class="csub">Nobody yet.</p>');
      wirePeople(main);
    },
    async overview(main) {
      const s = store.get(), st = Stats.st(), owned = (s.shop && s.shop.owned || []).length, dailies = Object.keys(s.daily || {}).length;
      const local = panel('This device', `<div class="ctiles">${tile(fmt(s.pearls || 0), 'pearls')}${tile(fmt(st.dives || 0), 'dives played')}${tile(dailies, 'daily dives')}${tile(Stats.streak(), 'day streak')}${tile(fmt(st.gems || 0), 'gems found')}${tile(`${owned}/${ITEMS.filter(i => i.p > 0).length}`, 'shop items owned')}</div>
        <p class="csub">Diver <b>${esc(myName())}</b>${s.acct && s.acct.name ? ' · account claimed' : ' · no account yet'} · device id <code>${myId().slice(0, 6)}…</code></p>`);
      if (!server()) { main.innerHTML = local + serverOnly('Live analytics'); return; }
      const d = await api('stats'), max = Math.max(1, ...d.days.map(x => x.n));
      main.innerHTML = panel('Today across Pokrillion', `<div class="ctiles">${tile(fmt(d.today.n || 0), 'daily dives today', d.today.n ? `avg ${Math.round(d.today.avg)} · best ${d.today.best}` : 'nobody yet')}${tile(fmt(d.accounts), 'accounts', `+${d.newAccounts} this week`)}${tile(fmt(d.ranked), 'ranked this season')}${tile(d.leagues, 'friend leagues')}${tile(d.reports, 'answer reports', 'open')}${tile(fmt(d.giftsSent), 'pearls gifted')}</div>`)
        + panel('Who is playing', `<div class="ctiles">${tile(fmt(d.dau[d.dau.length - 1].n), 'players today', `${d.dau[d.dau.length - 1].fresh} brand new`)}${tile(fmt(d.wau), 'players this week')}${tile(d.d1 == null ? '—' : d.d1 + '%', 'come back next day', 'D1 retention')}${tile(d.d7 == null ? '—' : d.d7 + '%', 'come back a week later', 'D7 retention')}${tile(d.review, 'things to review', d.review ? 'see Review tab' : 'all clear')}${tile(d.feedback || 0, 'new feedback', d.feedback ? 'see Feedback tab' : 'inbox zero')}</div>
          <div class="cchart">${(mx => d.dau.map(x => `<div title="${x.day}: ${x.n} players, ${x.fresh} new"><i style="height:${Math.max(3, x.n / mx * 100)}%"></i><b>${x.n}</b><span>${x.day.slice(8)}</span></div>`).join(''))(Math.max(1, ...d.dau.map(x => x.n)))}</div><p class="csub">Counts every device that opened the game. D1 = share of new players (from the last week) who came back the next day; D7 = a week later.</p>`)
        + panel('Pearl economy', `<div class="ctiles">${tile(fmt(d.bank), 'pearls sitting in saves', 'all claimed accounts')}${tile(fmt(d.flow.reduce((a, x) => a + x.earned, 0)), 'earned, last 14 days', 'from cloud saves')}${tile(fmt(d.flow.reduce((a, x) => a + x.spent, 0)), 'spent, last 14 days', 'shop and other sinks')}${d.src.map(x => tile(fmt(x.n), 'from ' + (x.src === 'gift' ? 'gifts' : x.src === 'codes' ? 'promo codes' : 'admin edits'), 'server, 14 days')).join('')}</div>
          ${d.rich.length ? `<p class="csub">Richest divers: ${d.rich.map(r => `<b>${esc(r.name)}</b> ${fmt(r.pearls)}`).join(' · ')}</p>` : ''}<p class="csub">If "earned" runs far ahead of "spent", pearls are getting too easy: lower the multiplier in Flags or add shop items.</p>`)
        + panel('Daily dives, last 14 days', `<div class="cchart">${d.days.map(x => `<div title="${x.day}: ${x.n} dives, avg ${x.avg}"><i style="height:${Math.max(3, x.n / max * 100)}%"></i><b>${x.n}</b><span>${x.day.slice(8)}</span></div>`).join('')}</div>`)
        + `<div class="cgrid2">${panel("Today's deepest divers", d.top.length ? `<ol class="clist">${d.top.map(r => `<li><span>${esc(r.name)}</span><b>${r.score}</b></li>`).join('')}</ol>` : '<p class="csub">No finished dives today.</p>')}
        ${panel('Most-said answers today', d.answers.length ? `<ol class="clist">${d.answers.map(r => `<li><span>${r.label === '__miss' ? '<em>missed</em>' : esc(r.label)}</span><b>${r.n}</b></li>`).join('')}</ol>` : '<p class="csub">Nothing yet.</p>')}</div>` + local;
    },
    async pearls(main) {
      const s = store.get();
      main.innerHTML = panel('My pearls (this device)', `<div class="cbig">${fmt(s.pearls || 0)} <i class="pearl"></i></div>
        <div class="crow">${[10, 100, 1000, 10000].map(n => `<button class="ghost" data-add="${n}">+${fmt(n)}</button>`).join('')}</div>
        <div class="crow"><input id="cAmt" type="number" min="0" max="10000000" placeholder="Amount"><button class="ghost" id="cAdd">Add</button><button class="ghost" id="cSet">Set to</button><button class="ghost" id="cCap">Reset today's earn cap</button></div>
        <p class="csub">Instant, no server needed. Great for testing the shop.</p>`)
        + panel('Send pearls to divers', server() ? `<div class="cform"><label>To<input id="gTo" placeholder="account name, or everyone"></label><label>Pearls<input id="gAmt" type="number" min="1" max="100000" value="100"></label><label class="w">Note<input id="gNote" maxlength="80" placeholder="A gift from the Hall of Origin"></label></div>
          <div class="crow"><button class="big-btn" id="gSend">Send</button><button class="ghost" id="gMe">To me</button><button class="ghost" id="gAll">To everyone</button></div>
          <p class="csub">Gifts land the next time that diver opens the game. "Everyone" reaches every diver once, including new ones. Targets need a claimed account name.</p><div id="gList"></div>` : serverOnly('Gifting to other divers'));
      main.querySelectorAll('[data-add]').forEach(b => b.onclick = () => give(+b.dataset.add, main));
      main.querySelector('#cAdd').onclick = () => give(+main.querySelector('#cAmt').value || 0, main);
      main.querySelector('#cSet').onclick = () => { const v = Math.max(0, Math.min(1e7, Math.round(+main.querySelector('#cAmt').value || 0))); const s2 = store.get(); s2.pearls = v; store.set(s2); Shop.hud(); homeButtons(); lg('set pearls to ' + v); flashMsg('Pearls set to ' + fmt(v)); VIEWS.pearls(main); };
      main.querySelector('#cCap').onclick = () => { const s2 = store.get(); s2.earn = null; store.set(s2); lg('reset earn cap'); flashMsg("Today's earning cap is reset."); };
      if (!server()) return;
      const send = async to => { const b = { to: to ?? main.querySelector('#gTo').value.trim(), amount: +main.querySelector('#gAmt').value, note: main.querySelector('#gNote').value.trim() || undefined };
        if (!b.to) return flashMsg('Who should get them?', true); if (!(b.amount > 0)) return flashMsg('How many pearls?', true);
        try { const r = await api('gift', b); flashMsg(`Sent ${fmt(r.amount)} pearls to ${r.to}.`); if (to !== undefined || b.to.toLowerCase() === (myName() || '').toLowerCase()) setTimeout(async () => { await Origin.inbox(); const big = main.querySelector('.cbig'); if (big) big.firstChild.textContent = fmt(store.get().pearls || 0) + ' '; }, 400); loadGifts(main); } catch (e) { flashMsg(e.message, true); } };
      main.querySelector('#gSend').onclick = () => { const v = main.querySelector('#gTo').value.trim(); send(/^every(one)?$|^all$|^\*$/i.test(v) ? '*' : v); };
      main.querySelector('#gAll').onclick = async () => { if (await ask(`Send ${main.querySelector('#gAmt').value} pearls to EVERY diver?`, { ok: 'Send to all' })) send('*'); };
      main.querySelector('#gMe').onclick = () => { const a = store.get().acct; if (!a || !a.name) return flashMsg('Claim an account name first (More → Account), or use the +buttons above.', true); send(a.name); };
      loadGifts(main);
    },
    async lab(main) {
      const P = typeof Party !== 'undefined' ? Party : null;
      main.innerHTML = panel('Scenes', `<div class="cbtns">
          <button class="ghost" data-a="intro">Replay the intro</button><button class="ghost" data-a="fall">Fall from the sky</button><button class="ghost" data-a="motd">Preview a broadcast banner</button><button class="ghost" data-a="gift">Fake a gift arriving</button></div>`)
        + panel('Qwilfish Party', `<div class="cbtns"><button class="ghost" data-a="party5">Party vs 5 bots</button><button class="ghost" data-a="party1">1-heart sudden death</button><button class="ghost ${P && P.forceShiny ? 'on' : ''}" data-a="shiny">Shiny Qwilfish next game: ${P && P.forceShiny ? 'ON' : 'off'}</button></div>`)
        + panel('Dives', `<div class="cbtns"><button class="ghost" data-a="redaily">Let me replay today's Daily</button><button class="ghost" data-a="unl">Start an Unlimited dive</button><button class="ghost" data-a="tut">Show the tutorial again</button></div>`)
        + panel('Legendary battles', `<div class="cbtns"><button class="ghost ${realFight ? 'on' : ''}" data-a="real">${realFight ? 'REAL fights: uses tries + gives rewards' : 'Practice mode: no tries used, nothing saved'}</button></div>
          <div class="clegs">${[['kyogre', 'Kyogre', 'Storm scene'], ['groudon', 'Groudon', 'Eruption scene'], ['rayquaza', 'Rayquaza', 'Sky Pillar scene'], ['darkrai', 'Darkrai', 'Nightmare scene'], ['lugia', 'Lugia', 'Whirlpool scene'], ['wishiwashi', 'Wishiwashi', 'Schooling scene'], ['hoopa', 'Hoopa', 'Partner theft'], ['deoxys', 'Deoxys', 'Meteor crash']].map(([k, n, sc]) => `<div class="cleg">${sprHTML(Boss.DEFS[k].partner ? +Boss.DEFS[k].partner.slice(1) : 382, 40)}<b>${n}</b><small>${Boss.triesLeft(k)}/3 tries · ${(store.get().eggs || {})[k]?.wins ? 'beaten' : 'not beaten'}</small><button class="ghost" data-a="scene:${k}">${sc} + battle</button><button class="ghost" data-a="fight:${k}">Battle only</button></div>`).join('')}</div>
          <div class="cbtns"><button class="ghost" data-a="refill">Refill weekly tries</button><button class="ghost" data-a="chapters">Mark Kyogre + Groudon beaten</button><button class="ghost danger" data-a="legreset">Reset legendary progress</button></div><p class="csub">Practice is on by default so testing never burns your 3 weekly tries. "Mark beaten" opens the Groudon island and Rayquaza flybys without giving the rewards.</p>`)
        + panel('Easter eggs', `<div class="cbtns"><button class="ghost" data-a="egg:kyogre">Kyogre's call</button><button class="ghost" data-a="egg:karp">Magikarp → Gyarados rampage</button><button class="ghost" data-a="egg:lapras">Lapras ride</button><button class="ghost" data-a="egg:missingno">MissingNo. glitch</button><button class="ghost" data-a="egg:mew">Make Mew appear</button><button class="ghost" data-a="egg:darkrai">Darkrai tonight (now)</button><button class="ghost" data-a="egg:ray">Rayquaza flyby now</button><button class="ghost" data-a="egg:jirachi">Jirachi's wish</button><button class="ghost" data-a="egg:ditto">Ditto disguise now</button><button class="ghost" data-a="egg:wishi">Show Wishiwashi</button><button class="ghost" data-a="egg:manafind">Find Manaphy's egg</button><button class="ghost" data-a="egg:manahatch">Hatch Manaphy</button><button class="ghost" data-a="egg:deli">Delibird now</button><button class="ghost" data-a="egg:meteor">Deoxys meteor now</button><button class="ghost" data-a="egg:unown">Unown clue next dive</button></div>
          <div class="cbtns"><button class="ghost danger" data-a="eggpay">Reset easter egg payouts</button></div><p class="csub">Payouts reset lets Gyarados, Lapras, MissingNo., Mew, Ditto, Delibird and Jirachi reward you again, restarts Manaphy's egg, and lets Darkrai show up again tonight. Pearls you already got stay.</p>`)
        + panel('Shop', `<div class="cbtns"><button class="ghost" data-a="unlock">Unlock every item</button></div>`)
        + panel('Performance', `<div class="cbtns"><button class="ghost ${fps ? 'on' : ''}" data-a="fps">FPS meter: ${fps ? 'ON' : 'off'}</button></div>`)
        + panel('Danger zone', `<div class="cbtns"><button class="ghost danger" data-a="wipecos">Wipe cosmetics only…</button><button class="ghost danger" data-a="wipe">Wipe this device's save…</button></div><p class="csub"><b>Cosmetics only</b> removes every partner, ocean theme and diver you own (defaults come back) and keeps pearls, stats, streaks and easter-egg progress. <b>Wipe save</b> erases everything on this device.</p>`, 'danger');
      main.querySelectorAll('[data-a]').forEach(b => b.onclick = () => labAct(b.dataset.a, main));
    },
    async players(main) {
      if (!server()) { main.innerHTML = serverOnly('The player list'); return; }
      main.innerHTML = panel('Find a diver', `<div class="crow"><input id="pQ" placeholder="Search account names"><button class="ghost" id="pGo">Search</button></div><div id="pRes"><p class="cload">Loading…</p></div>`) + '<div id="pOne"></div>';
      const run = async () => { const r = await api('players?q=' + encodeURIComponent(main.querySelector('#pQ').value.trim())), box = main.querySelector('#pRes');
        box.innerHTML = r.rows.length ? `<table class="ctable"><tr><th>Name</th><th>Rating</th><th>Games</th><th>Last dive</th><th>Joined</th><th></th></tr>${r.rows.map(p => `<tr class="${p.banned ? 'ban' : ''}"><td><b>${esc(p.name)}</b> <code>${p.id}</code></td><td>${p.rating ?? '—'}</td><td>${p.games}</td><td>${p.last || '—'}</td><td>${ago(p.created)}</td><td class="cact"><button class="ghost sm" data-open="${esc(p.name)}">Open</button></td></tr>`).join('')}</table>` : '<p class="csub">No accounts match.</p>';
        box.querySelectorAll('[data-open]').forEach(b2 => b2.onclick = () => openPerson(null, b2.dataset.open)); };
      main.querySelector('#pGo').onclick = () => run().catch(e => flashMsg(e.message, true)); main.querySelector('#pQ').onkeydown = e => { if (e.key === 'Enter') run().catch(er => flashMsg(er.message, true)); };
      await run();
    },
    async codes(main) {
      if (!server()) { main.innerHTML = serverOnly('Promo codes'); return; }
      const r = await api('codes');
      main.innerHTML = panel('Make a Pelipper Post code', `<div class="cform"><label>Code<input id="kCode" maxlength="20" placeholder="leave empty for a random one" style="text-transform:uppercase"></label><label>Pearls<input id="kPearls" type="number" min="0" max="5000" value="50"></label>
          <label>Item (optional)<input id="kItem" placeholder="e.g. avatar:a25, skin:sunset, trainer:t_rocket"></label><label>Max uses<select id="kUses"><option value="0">Unlimited</option><option value="1">1 person</option><option value="10">10 people</option><option value="100">100 people</option><option value="1000">1,000 people</option></select></label>
          <label>Works for<select id="kDays"><option value="0">Forever</option><option value="1">1 day</option><option value="3">3 days</option><option value="7" selected>1 week</option><option value="30">30 days</option></select></label><label class="w">Message players see<input id="kNote" maxlength="80" placeholder="Thanks for diving with us!"></label></div>
          <div class="crow"><button class="big-btn" id="kMake">Create code</button></div>
          <p class="csub">Players type codes in <b>More → Mystery Gift</b>. The server checks the code and records who used it, so each diver can only open it once and nobody can fake one. A claimed diver name is required. Item keys are the same ones the Pearl Shop uses.</p>`)
        + panel('Codes', r.rows.length ? `<table class="ctable"><tr><th>Code</th><th>Gives</th><th>Used</th><th>Ends</th><th></th></tr>${r.rows.map(c => `<tr class="${c.active ? '' : 'ban'}"><td><b><code>${esc(c.code)}</code></b><br><small>${esc(c.note || '')}</small></td><td>${c.pearls ? fmt(c.pearls) + ' pearls' : ''}${c.item ? ' + ' + esc(c.item) : ''}</td><td>${c.uses}${c.max_uses ? ' / ' + c.max_uses : ''}</td><td>${c.expires ? (c.expires < Date.now() ? 'ended' : new Date(c.expires).toLocaleDateString()) : 'never'}</td><td class="cact"><button class="ghost sm" data-copy="${esc(c.code)}">Copy</button><button class="ghost sm ${c.active ? 'danger' : ''}" data-off="${esc(c.code)}" data-on="${c.active ? 0 : 1}">${c.active ? 'Turn off' : 'Turn on'}</button></td></tr>`).join('')}</table>` : '<p class="csub">No codes yet.</p>');
      main.querySelector('#kMake').onclick = async () => { const v = id => main.querySelector(id).value.trim();
        try { const x = await api('code', { code: v('#kCode'), pearls: +v('#kPearls'), item: v('#kItem'), uses: +v('#kUses'), days: +v('#kDays'), note: v('#kNote') }); flashMsg('Code ' + x.code + ' is live.'); try { navigator.clipboard.writeText(x.code); } catch (e) {} VIEWS.codes(main); } catch (e) { flashMsg(e.message, true); } };
      main.querySelectorAll('[data-copy]').forEach(b2 => b2.onclick = () => { try { navigator.clipboard.writeText(b2.dataset.copy); flashMsg('Copied ' + b2.dataset.copy); } catch (e) {} });
      main.querySelectorAll('[data-off]').forEach(b2 => b2.onclick = async () => { try { await api('code-off', { code: b2.dataset.off, on: b2.dataset.on === '1' }); VIEWS.codes(main); } catch (e) { flashMsg(e.message, true); } });
    },
    async review(main) {
      if (!server()) { main.innerHTML = serverOnly('The review list'); return; }
      const [r, nm] = await Promise.all([api('review'), api('names')]);
      const KIND = { pearls: 'Pearl jump', 'daily-time': 'Daily clock' };
      main.innerHTML = panel('Looks suspicious', `<p class="csub">The server flags saves whose pearls jump more than play can give, and Daily Dives whose answers came in after the clock should have run out. Nothing happens automatically: you decide.</p>` + (r.rows.length ? `<table class="ctable"><tr><th>When</th><th>Diver</th><th>What</th><th></th></tr>${r.rows.map(x => `<tr><td>${ago(x.t)}</td><td><b>${esc(x.name || '?')}</b></td><td><span class="cpill warn">${KIND[x.kind] || esc(x.kind)}</span> ${esc(x.detail)}</td><td class="cact">${x.name ? `<button class="ghost sm" data-pl="${esc(x.name)}">Open</button>` : ''}<button class="ghost sm" data-rv="${x.rid}" data-a="dismiss">Looks fine</button>${x.kind === 'daily-time' ? `<button class="ghost sm" data-rv="${x.rid}" data-a="unscore">Remove score</button>` : ''}${can('mod') ? `<button class="ghost sm danger" data-rv="${x.rid}" data-a="ban">Ban…</button>` : ''}</td></tr>`).join('')}</table>` : '<p class="csub">Nothing to review. 🎉</p>'))
        + panel('Reported names', nm.rows.length ? `<table class="ctable"><tr><th>Name</th><th>Reports</th><th></th></tr>${nm.rows.map(x => `<tr><td><b>${esc(x.name)}</b></td><td>${x.n}</td><td class="cact">${can('mod') ? `<button class="ghost sm" data-nm="${esc(x.name)}" data-a="reset">Reset name</button><button class="ghost sm danger" data-nm="${esc(x.name)}" data-a="ban">Ban…</button>` : ''}<button class="ghost sm" data-nm="${esc(x.name)}" data-a="dismiss">Dismiss</button></td></tr>`).join('')}</table>` : '<p class="csub">No name reports.</p>')
        + panel('Bans', nm.banned.length ? `<table class="ctable"><tr><th>Diver</th><th>Why</th><th>Until</th><th>By</th><th></th></tr>${nm.banned.map(x => `<tr><td><b>${esc(x.name || x.id)}</b></td><td>${esc(x.why || '')}</td><td>${x.until ? (x.until < Date.now() ? 'ended' : new Date(x.until).toLocaleString()) : 'forever'}</td><td>${esc(x.by || '')}</td><td class="cact">${can('mod') && x.name ? `<button class="ghost sm" data-unban="${esc(x.name)}">Unban</button>` : ''}</td></tr>`).join('')}</table>` : '<p class="csub">Nobody is banned.</p>');
      main.querySelectorAll('[data-pl]').forEach(b2 => b2.onclick = () => openPerson(null, b2.dataset.pl));
      main.querySelectorAll('[data-rv]').forEach(b2 => b2.onclick = async () => { const a = b2.dataset.a; let body = { rid: +b2.dataset.rv, action: a };
        if (a === 'ban') { const bn = await banDialog('this diver'); if (!bn) return; Object.assign(body, bn); }
        try { await api('review-act', body, body.why); flashMsg('Done.'); VIEWS.review(main); } catch (e) { flashMsg(e.message, true); } });
      main.querySelectorAll('[data-nm]').forEach(b2 => b2.onclick = async () => { const a = b2.dataset.a; let body = { name: b2.dataset.nm, action: a === 'dismiss' ? 'none' : a };
        if (a === 'ban') { const bn = await banDialog(b2.dataset.nm); if (!bn) return; Object.assign(body, bn); }
        try { await api('name-action', body, body.why); flashMsg('Done.'); VIEWS.review(main); } catch (e) { flashMsg(e.message, true); } });
      main.querySelectorAll('[data-unban]').forEach(b2 => b2.onclick = async () => { const w = await why(`Unban ${b2.dataset.unban}?`, { ok: 'Unban' }); if (!w) return; try { await api('ban', { name: b2.dataset.unban, ban: false }, w); flashMsg('Unbanned.'); VIEWS.review(main); } catch (e) { flashMsg(e.message, true); } });
    },
    async engage(main, day) {
      if (!server()) { main.innerHTML = serverOnly('Engagement stats'); return; }
      const e = await api('engage' + (day ? '?day=' + day : '')), pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '—', mx = Math.max(1, ...e.daily.map(x => x.started));
      const OTH = { party: 'Opened Qwilfish Party', battle: 'Opened Score Battles', boss: 'Legendary battles', shop: 'Opened the shop', dex: 'Opened the Pokédex', share: 'Shared a result', gift: 'Opened Mystery Gift', egg: 'Easter eggs' };
      const f = e.funnel;
      main.innerHTML = panel('Daily Dive completion (last 14 days)', `<div class="cchart">${e.daily.map(x => `<div title="${x.day}: ${x.started} started, ${x.finished} finished (${pct(x.finished, x.started)}), avg ${x.avg || 0} pts"><i style="height:${Math.max(3, x.started / mx * 100)}%;background:linear-gradient(to top, #ffd84d ${x.started ? x.finished / x.started * 100 : 0}%, rgba(255,216,77,.22) 0)"></i><b>${pct(x.finished, x.started)}</b><span>${x.day.slice(8)}</span></div>`).join('')}</div>
          <p class="csub">Faded bar = started, solid = finished all 7 (online players only). The % is how many who started also finished.</p>`)
        + panel(`Where people quit · ${e.day}`, `<div class="crow">${e.daily.slice(-7).reverse().map(x => `<button class="ghost sm ${x.day === e.day ? 'on' : ''}" data-day="${x.day}">${x.day.slice(5)}</button>`).join('')}</div>
          <table class="ctable"><tr><th>#</th><th>Prompt</th><th>Reached</th><th>Missed</th><th>Avg rarity</th><th>Top answers</th></tr>${e.prompts.map((p, i) => `<tr><td>${i + 1}</td><td>${esc(p.q)}</td><td>${p.reached}${i && e.prompts[0].reached ? ` <small>(${pct(p.reached, e.prompts[0].reached)})</small>` : ''}</td><td>${p.miss}${p.reached ? ` <small>(${pct(p.miss, p.reached)})</small>` : ''}</td><td>${p.avgTier}</td><td><small>${p.top.map(t => `${esc(t.label)} ×${t.n}`).join(', ')}</small></td></tr>`).join('')}</table>
          <p class="csub">"Reached" dropping between two prompts = people quit there. A high "missed" % = the prompt is too hard or confusing. Rarity: 0 = most common, 4 = deep cut.</p>`)
        + panel('New players, last 7 days', `<div class="ctiles">${tile(f.newV, 'new visitors')}${tile(f.named, 'picked a name', pct(f.named, f.newV))}${tile(f.firstDive, 'finished a dive', pct(f.firstDive, f.newV))}${tile(f.back, 'came back another day', pct(f.back, f.newV))}${tile(Math.round(e.avgVisitSecs / 60 * 10) / 10 + ' min', 'avg visit length')}</div>`)
        + `<div class="cgrid2">${panel('What people play (7 days)', e.modes.length ? `<ul class="clog">${e.modes.map(m => `<li><span>${esc(mname(m.a))}</span><small>${m.n} dives</small></li>`).join('')}${e.other.map(o => `<li><span>${OTH[o.k] || o.k}</span><small>${o.n}× · ${o.who} people</small></li>`).join('')}</ul>` : '<p class="csub">No data yet.</p>')}
          ${panel('Where visitors come from (30 days)', e.refs.length ? `<ul class="clog">${e.refs.map(r => `<li><span>${esc(r.ref)}</span><small>${r.n}</small></li>`).join('')}</ul>` : '<p class="csub">No data yet.</p>')}</div>`
        + panel('Do they come back? (by the day they first played)', e.cohorts.length ? `<table class="ctable"><tr><th>First day</th><th>Players</th><th>Day 1</th><th>Day 3</th><th>Day 7</th><th>Day 14</th></tr>${e.cohorts.map(c => `<tr><td>${c.day}</td><td>${c.size}</td>${['d1', 'd3', 'd7', 'd14'].map(k => `<td style="background:rgba(92,225,230,${c[k] == null ? 0 : c[k] / 100 * .8})">${c[k] == null ? '' : c[k] + '%'}</td>`).join('')}</tr>`).join('')}</table><p class="csub">Each row is everyone who first played that day; the % came back exactly that many days later. Brighter = better.</p>` : '<p class="csub">Fills in after a couple of days.</p>');
      main.querySelectorAll('[data-day]').forEach(b2 => b2.onclick = () => VIEWS.engage(main, b2.dataset.day));
    },
    async visitors(main, q, sort) {
      if (!server()) { main.innerHTML = serverOnly('Visitor stats'); return; }
      const r = await api('visitors?sort=' + (sort || 'last') + (q ? '&q=' + encodeURIComponent(q) : '')), mins = s => s < 60 ? s + 's' : Math.round(s / 60) + 'm';
      main.innerHTML = panel(`Visitors <small>(${fmt(r.total)} total)</small>`, `<div class="crow"><input id="vQ" placeholder="Search a name or player id" value="${esc(q || '')}"><button class="ghost" id="vGo">Search</button>
          <select id="vSort">${[['last', 'Most recent'], ['time', 'Most time'], ['visits', 'Most visits'], ['first', 'Newest']].map(([k, n]) => `<option value="${k}" ${k === (sort || 'last') ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <table class="ctable"><tr><th>Who</th><th>First seen</th><th>Last seen</th><th>Days</th><th>Visits</th><th>Time</th><th>Dives</th><th>Dailies</th><th>Shares</th><th>From</th><th></th></tr>${r.rows.map(v => `<tr><td><b>${esc(v.name || 'Guest')}</b> <code>${v.id}</code></td><td>${ago(v.first)}</td><td>${ago(v.last)}</td><td>${v.days}</td><td>${v.visits}</td><td>${mins(v.secs)}</td><td>${v.dives}</td><td>${v.dailies}/${v.dstarted}</td><td>${v.shares}</td><td><small>${esc(v.ref || '')} · ${esc(v.dev || '')}</small></td><td class="cact"><button class="ghost sm" data-v="${v.id}">Open</button></td></tr>`).join('')}</table>
        <p class="csub">Every device that opens the game, named or not. Dailies = finished / started. Time = total time with the game open on screen.</p>`) + '<div id="vOne"></div>';
      const go = () => VIEWS.visitors(main, main.querySelector('#vQ').value.trim(), main.querySelector('#vSort').value);
      main.querySelector('#vGo').onclick = go; main.querySelector('#vSort').onchange = go; main.querySelector('#vQ').onkeydown = ev => { if (ev.key === 'Enter') go(); };
      main.querySelectorAll('[data-v]').forEach(b2 => b2.onclick = async () => {
        const box = main.querySelector('#vOne'); box.innerHTML = '<p class="cload">Opening…</p>';
        try {
          const v = await api('visitor?id=' + b2.dataset.v), K = { visit: '👋 opened the game', dive: '🌊 started', done: '🏁 finished', quit: '🚪 quit', share: '📣 shared', party: '🎉 party', battle: '⚔️ battle', boss: '🐉 legendary', shop: '🛍️ shop', dex: '📖 Pokédex', gift: '🎁 Mystery Gift', egg: '🥚 easter egg' };
          box.innerHTML = panel(`${esc(v.name || 'Guest')} <code>${v.id}</code>${v.name ? ` <button class="ghost sm" id="vPl">Open in Players</button>` : ''}`, `<div class="ctiles">${tile(v.activeDays, 'days played')}${tile(v.visits, 'visits')}${tile(mins(v.secs), 'total time', 'avg ' + mins(Math.round(v.secs / Math.max(1, v.visits))) + ' per visit')}${tile(v.dailies.length, 'dailies finished', v.unfinished.length ? v.unfinished.length + ' left unfinished' : '')}${tile(`<span class="ctxt">${esc(v.ref || 'direct')}</span>`, 'came from')}${tile(`<span class="ctxt">${esc(v.dev || '?')}</span>`, 'device')}</div>`)
            + `<div class="cgrid2">${panel('Day by day', v.days.length ? `<table class="ctable"><tr><th>Day</th><th>Visits</th><th>Dives</th><th>Finished</th><th>Modes</th><th>Shares</th></tr>${v.days.map(d => `<tr><td>${d.day}</td><td>${d.visits}</td><td>${d.dives}</td><td>${d.done}</td><td><small>${esc((d.modes || '').split(',').filter(Boolean).map(mname).join(', '))}</small></td><td>${d.shares}</td></tr>`).join('')}</table>` : '<p class="csub">Nothing yet.</p>')}
              ${panel('Latest activity', `<ul class="clog">${v.recent.map(x => `<li><span>${K[x.k] || x.k} ${esc(x.a && x.k !== 'visit' ? mname(x.a) : '')}${x.k === 'done' ? ' · ' + x.n + ' pts' : ''}</span><small>${ago(x.t)}</small></li>`).join('')}</ul>`)}</div>`
            + (v.dailies.length ? panel('Daily Dive scores', `<p class="csub">${v.dailies.map(d => `<b>${d.day.slice(5)}</b> ${d.score}`).join(' · ')}</p>`) : '');
          const vp = box.querySelector('#vPl'); if (vp) vp.onclick = () => openPerson(null, v.name);
          box.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } catch (e) { box.innerHTML = ''; flashMsg(e.message, true); }
      });
    },
    async feedback(main, all) {
      if (!server()) { main.innerHTML = serverOnly('Player feedback'); return; }
      const r = await api('feedback' + (all ? '?all=1' : '')), K = { bug: ['🐛 Bug', 'bad'], idea: ['💡 Idea', 'ok'], other: ['💬 Other', ''] };
      const dev = m => { try { const x = JSON.parse(m || '{}'); return `${x.w}×${x.h} · ${/iPhone|iPad/.test(x.ua) ? 'iPhone/iPad' : /Android/.test(x.ua) ? 'Android' : /Mac/.test(x.ua) ? 'Mac' : /Windows/.test(x.ua) ? 'Windows' : 'other'} · ${/Edg\//.test(x.ua) ? 'Edge' : /CriOS|Chrome/.test(x.ua) ? 'Chrome' : /Firefox|FxiOS/.test(x.ua) ? 'Firefox' : /Safari/.test(x.ua) ? 'Safari' : '?'}${x.screen ? ' · on ' + x.screen : ''}${x.err ? ' · last error: ' + x.err : ''}`; } catch (e) { return ''; } };
      main.innerHTML = panel(`Player feedback${all ? ' (everything)' : ''}`, `<div class="crow"><button class="ghost sm" id="fbAll">${all ? 'Show only new' : 'Show handled too'}</button></div>` + (r.rows.length ? `<ul class="fblist">${r.rows.map(f => `<li class="${f.status !== 'open' ? 'done' : ''}"><div><span class="cpill ${K[f.kind][1]}">${K[f.kind][0]}</span> <b>${esc(f.name || 'guest')}</b> <small>${ago(f.t)}${f.status !== 'open' ? ' · ' + f.status : ''}</small></div><p>${esc(f.text)}</p><small class="csub">${esc(dev(f.meta))}</small>
          <div class="cact">${f.status === 'open' ? `<button class="ghost sm" data-fb="${f.fid}" data-a="done">✓ Fixed / handled</button><button class="ghost sm" data-fb="${f.fid}" data-a="dismiss">Dismiss</button>` : `<button class="ghost sm" data-fb="${f.fid}" data-a="reopen">Reopen</button>`}${f.name ? `<button class="ghost sm" data-pl="${esc(f.name)}">Open player</button>` : ''}</div></li>`).join('')}</ul>` : '<p class="csub">No new feedback. Players send it from More → Send feedback.</p>'));
      main.querySelector('#fbAll').onclick = () => VIEWS.feedback(main, !all);
      main.querySelectorAll('[data-fb]').forEach(b2 => b2.onclick = async () => { try { await api('feedback-act', { fid: +b2.dataset.fb, action: b2.dataset.a }); VIEWS.feedback(main, all); } catch (e) { flashMsg(e.message, true); } });
      main.querySelectorAll('[data-pl]').forEach(b2 => b2.onclick = () => openPerson(null, b2.dataset.pl));
    },
    async flags(main) {
      if (!server()) { main.innerHTML = serverOnly('Flags'); return; }
      const f = await api('flags'), M = [['daily', 'Daily Dive'], ['unlimited', 'Unlimited + packs'], ['battle', 'Score Battles'], ['party', 'Qwilfish Party'], ['boss', 'Legendary battles'], ['shop', 'Pearl Shop'], ['eggs', 'Easter eggs']];
      main.innerHTML = panel('Pearl multiplier', `<div class="crow">${[0.5, 1, 1.5, 2, 3].map(x => `<button class="ghost ${f.pearlMult === x ? 'on' : ''}" data-mult="${x}">${x}×</button>`).join('')}</div><p class="csub">Multiplies pearls from dives (the daily cap grows with it). Great for "double pearls weekend". Players pick it up within a few minutes, no update needed.</p>`)
        + panel('Turn things off', `<div class="cbtns">${M.map(([k, n]) => `<button class="ghost ${f.off[k] ? 'danger on' : ''}" data-off="${k}">${n}: ${f.off[k] ? 'OFF' : 'on'}</button>`).join('')}</div><p class="csub">A kill switch for anything that breaks. Turned-off modes show "Taking a short break" instead of starting.</p>`)
        + panel('Delibird', `<div class="crow">${[['auto', 'Automatic (all of December + Jan 1)'], ['on', 'Always on'], ['off', 'Off']].map(([k, n]) => `<button class="ghost ${f.delibird === k ? 'on' : ''}" data-deli="${k}">${n}</button>`).join('')}</div>`)
        + panel('Note on the home screen', `<div class="crow"><input id="fNote" maxlength="120" value="${esc(f.note || '')}" placeholder="e.g. Double pearls all weekend!"><button class="ghost" id="fNoteGo">Save</button></div><p class="csub">A small line under the title. Different from a broadcast: it can't be dismissed.</p>`);
      const set = async body => { const w = await why('Why are you changing this?', { ok: 'Change it' }); if (!w) return; try { await api('flags-set', body, w); flashMsg('Saved. Players see it within a few minutes.'); Flags.load(true); VIEWS.flags(main); } catch (e) { flashMsg(e.message, true); } };
      main.querySelectorAll('[data-mult]').forEach(b2 => b2.onclick = () => set({ pearlMult: +b2.dataset.mult }));
      main.querySelectorAll('[data-off]').forEach(b2 => b2.onclick = () => set({ off: { [b2.dataset.off]: !f.off[b2.dataset.off] } }));
      main.querySelectorAll('[data-deli]').forEach(b2 => b2.onclick = () => set({ delibird: b2.dataset.deli }));
      main.querySelector('#fNoteGo').onclick = () => set({ note: main.querySelector('#fNote').value.trim() });
    },
    async team(main) {
      if (!server()) { main.innerHTML = serverOnly('Your team'); return; }
      const r = await api('mods');
      main.innerHTML = panel('Add a teammate', `<div class="cform"><label>Name<input id="tName" maxlength="20" placeholder="e.g. Alex"></label><label>Role<select id="tRole"><option value="helper">Helper: review answers and reports, look up players</option><option value="mod">Mod: + bans, gifts, codes, broadcasts, fixing saves</option></select></label><label>Their passcode<input id="tCode" maxlength="20" autocomplete="off" placeholder="6–20 letters or numbers"></label></div>
          <div class="crow"><button class="big-btn" id="tAdd">Add</button></div><p class="csub">They pass the lighthouse gate with <b>their own</b> passcode, and every action they take shows their name in the log. Only you (the owner) can pause the game, make backups, rewind, change flags or manage the team.</p>`)
        + panel('Team', r.rows.length ? `<table class="ctable"><tr><th>Name</th><th>Role</th><th>Added</th><th></th></tr>${r.rows.map(m => `<tr><td><b>${esc(m.name)}</b></td><td>${m.role}</td><td>${ago(m.created)}</td><td class="cact"><button class="ghost sm danger" data-del="${esc(m.name)}">Remove</button></td></tr>`).join('')}</table>` : '<p class="csub">Just you for now.</p>');
      main.querySelector('#tAdd').onclick = async () => { const v = id => main.querySelector(id).value.trim(); try { await api('mod-add', { name: v('#tName'), role: v('#tRole'), code: v('#tCode') }); flashMsg('Added. Send them their passcode privately.'); VIEWS.team(main); } catch (e) { flashMsg(e.message, true); } };
      main.querySelectorAll('[data-del]').forEach(b2 => b2.onclick = async () => { if (!(await ask(`Remove ${b2.dataset.del}? They're signed out right away.`, { ok: 'Remove', danger: true }))) return; try { await api('mod-del', { name: b2.dataset.del }); VIEWS.team(main); } catch (e) { flashMsg(e.message, true); } });
    },
    async broadcast(main) {
      if (!server()) { main.innerHTML = serverOnly('Broadcasting') + panel('Preview', `<button class="ghost" id="bPrev">Preview a banner on this device</button>`); main.querySelector('#bPrev').onclick = () => Origin.showMotd({ text: 'Double pearls this weekend!', t: Date.now() }); return; }
      let cur = {}; try { cur = await (await fetch('/api/motd', { cache: 'no-store' })).json(); } catch (e) {}
      main.innerHTML = panel('Message to every diver', `<p class="csub">Shows as a banner the next time anyone opens the game, until it expires or they dismiss it.</p>
        <textarea id="bTxt" maxlength="140" rows="3" placeholder="e.g. Double pearls this weekend!">${esc(cur.text || '')}</textarea>
        <div class="crow"><label class="cin">Show for <select id="bHrs">${[[1, '1 hour'], [6, '6 hours'], [24, '1 day'], [72, '3 days'], [168, '1 week']].map(([h, n]) => `<option value="${h}" ${h === 24 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <button class="big-btn" id="bSend">Broadcast</button><button class="ghost" id="bPrev">Preview</button><button class="ghost" id="bClr">Clear</button></div>
        <p class="csub">${cur.text ? `Live now · expires ${new Date(cur.until).toLocaleString()}` : 'Nothing is broadcasting right now.'}</p>`);
      main.querySelector('#bPrev').onclick = () => Origin.showMotd({ text: main.querySelector('#bTxt').value || '…', t: Date.now() });
      main.querySelector('#bSend').onclick = async () => { const text = main.querySelector('#bTxt').value.trim(); if (!text) return flashMsg('Write something first.', true); try { await api('motd', { text, hours: +main.querySelector('#bHrs').value }); flashMsg('Broadcast is live.'); VIEWS.broadcast(main); } catch (e) { flashMsg(e.message, true); } };
      main.querySelector('#bClr').onclick = async () => { try { await api('motd', { text: '' }); flashMsg('Broadcast cleared.'); VIEWS.broadcast(main); } catch (e) { flashMsg(e.message, true); } };
    },
    async update(main) {
      const device = panel('This device', `<p class="csub">Your own pearls, partners and easter eggs live on this device. Download a copy before big changes.</p><div class="cbtns"><button class="ghost" id="uSaveDl">Download this device's save</button><button class="ghost" id="uSaveUp">Load a save…</button><input type="file" id="uSaveFile" accept=".json" hidden></div>`);
      const wire = () => { main.querySelector('#uSaveDl').onclick = () => SaveFile.download('admin'); main.querySelector('#uSaveUp').onclick = () => main.querySelector('#uSaveFile').click(); main.querySelector('#uSaveFile').onchange = e => { const f = e.target.files[0]; if (f) SaveFile.load(f); }; };
      if (!server()) { main.innerHTML = panel('Updating the game safely', `<p class="csub">Deploying a new version never erases anyone's progress: pearls, partners and streaks live on each player's device, and accounts and leaderboards live in the server's database, which a deploy doesn't touch. The pause and backup tools below make sure nobody's online match or score gets cut off mid-update.</p>`) + serverOnly('Maintenance mode and server backups') + device; wire(); return; }
      let st = {}, pts = { pitr: false, rows: [] };
      try { st = await (await fetch('/api/status', { cache: 'no-store' })).json(); } catch (e) {}
      try { pts = await api('points'); } catch (e) {}
      const m = st.maint, undo = localStorage.getItem('origin-undo');
      const status = !m ? '<span class="cpill ok">Game is running normally</span>' : m.state === 'soon' ? `<span class="cpill warn">Countdown running: ${m.mode === 'all' ? 'whole game' : 'online play'} pauses at ${new Date(m.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>` : `<span class="cpill bad">Paused: ${m.mode === 'all' ? 'the whole game' : 'online play only'} (since ${ago(m.at)})</span>`;
      main.innerHTML = panel('1 · Warn players and pause', `<p class="csub">${status}</p>
          <div class="cform"><label>What to pause<select id="mMode"><option value="all" selected>Everything (players see a "back soon" screen)</option><option value="online">Online play only (solo dives keep working)</option></select></label>
          <label>Warning countdown<select id="mMins"><option value="0" selected>Pause right now</option><option value="2">In 2 minutes</option><option value="5">In 5 minutes</option><option value="10">In 10 minutes</option><option value="15">In 15 minutes</option><option value="30">In 30 minutes</option></select></label>
          <label>How long it'll take<select id="mEta"><option value="15">About 15 min</option><option value="30" selected>About 30 min</option><option value="45">About 45 min</option><option value="60">About 1 hour</option><option value="90">About 1½ hours</option><option value="120">About 2 hours</option></select></label>
          <label>Message (optional)<input id="mMsg" maxlength="140" placeholder="e.g. New easter eggs incoming!"></label></div>
          <div class="crow"><button class="big-btn" id="mGo">${m ? 'Update the pause' : 'Pause the game'}</button>${m ? '<button class="ghost" id="mOff">▶ Resume the game</button>' : ''}</div>
          <p class="csub">Players get a countdown banner right away. When it hits zero, new online matches are refused and (if you chose Everything) players see the "back soon" screen as soon as they finish their dive. Nobody is kicked out mid-dive, and Daily Dive answers that fail to send are saved and re-sent automatically. A restore point is saved the moment you start.</p>`)
        + panel('2 · Back up', `<div class="cbtns"><button class="big-btn" id="bDl">⬇ Download full backup</button></div><p class="csub">One file with every account, leaderboard, friend league, season, gift, ban and the learned rarity. Keep it somewhere safe (Google Drive is fine). It doesn't include your passcode or login tokens.</p>`)
        + panel('3 · Deploy', `<p class="csub">Put the new files in your GitHub repository (upload them on github.com, or have Claude push them). Cloudflare sees the change and deploys it by itself in about a minute: watch it under Workers &amp; Pages → pokrillion → Deployments. No Node needed.</p><p class="csub">Make sure the version in <code>site/sw.js</code> was bumped so players get the new files.</p>`)
        + panel('4 · Resume', `<div class="crow"><button class="big-btn" id="mOff2" ${m ? '' : 'disabled'}>▶ Resume the game</button></div><p class="csub">Players see "The update is done" within a minute.</p>`)
        + panel('Undo a mistake', `<p class="csub">${pts.pitr ? 'Cloudflare keeps 30 days of history for the game database. Rewinding takes the whole server back to that moment (accounts, leaderboards, everything). Players\' own devices are not affected.' : 'Rewinding works on the live Cloudflare site only (Cloudflare keeps 30 days of history). This copy is a local test server.'}</p>
          <div class="cbtns"><button class="ghost" id="pSave" ${pts.pitr ? '' : 'disabled'}>Save a restore point now</button><select id="pHrs" ${pts.pitr ? '' : 'disabled'}><option value="1">1 hour ago</option><option value="6">6 hours ago</option><option value="24">1 day ago</option><option value="72">3 days ago</option><option value="168">1 week ago</option></select><button class="ghost danger" id="pRewind" ${pts.pitr ? '' : 'disabled'}>Rewind to then…</button>${undo ? '<button class="ghost" id="pUndo">Undo the last rewind</button>' : ''}</div>
          ${pts.rows.length ? `<div class="cpts">${pts.rows.map(p => `<div><span><b>${esc(p.label)}</b><small>${new Date(p.t).toLocaleString()} · ${ago(p.t)}</small></span><button class="ghost danger" data-pt="${p.i}" ${pts.pitr ? '' : 'disabled'}>Rewind here…</button></div>`).join('')}</div>` : '<p class="csub">No restore points saved yet.</p>'}
          <p class="csub">Restore from a backup file instead:</p><div class="cbtns"><button class="ghost danger" id="bUp">Restore from a backup file…</button><input type="file" id="bFile" accept=".json" hidden></div>`)
        + device;
      wire();
      main.querySelector('#mMins').onchange = e => { if (!m) main.querySelector('#mGo').textContent = +e.target.value ? 'Start the countdown' : 'Pause the game'; };
      const setM = async body => { try { const r = await api('maint', body); try { Maint.poll(true); } catch (er) {} flashMsg(body.mode === 'off' ? 'Game resumed.' : (body.minutes ? 'Countdown started.' : 'Game paused. Players see it within a minute.') + (r.point ? ' Restore point saved.' : '')); lg(body.mode === 'off' ? 'maintenance ended' : 'maintenance started'); Maint.poll(true); VIEWS.update(main); } catch (e) { flashMsg(e.message, true); } };
      main.querySelector('#mGo').onclick = () => setM({ mode: main.querySelector('#mMode').value, minutes: +main.querySelector('#mMins').value, eta: +main.querySelector('#mEta').value, msg: main.querySelector('#mMsg').value.trim() });
      const off = () => setM({ mode: 'off' }); if (main.querySelector('#mOff')) main.querySelector('#mOff').onclick = off; main.querySelector('#mOff2').onclick = off;
      if (m) { main.querySelector('#mMode').value = m.mode; main.querySelector('#mEta').value = String(m.eta); main.querySelector('#mMsg').value = m.msg || ''; }
      main.querySelector('#bDl').onclick = async () => {
        try { const r = await fetch('/api/admin/backup', { headers: { 'x-admin-token': tok() }, cache: 'no-store' }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.statusText);
          const blob = await r.blob(), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `pokrillion-backup-${new Date().toISOString().slice(0, 16).replace(':', '')}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); flashMsg('Backup downloaded.'); lg('server backup downloaded'); }
        catch (e) { flashMsg(e.message, true); }
      };
      main.querySelector('#bUp').onclick = () => main.querySelector('#bFile').click();
      main.querySelector('#bFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; let bk; try { bk = JSON.parse(await f.text()); } catch (er) { return flashMsg("That file isn't a backup.", true); }
        if (!bk || bk.pokrillion !== 'backup') return flashMsg("That file isn't a Pokrillion server backup.", true);
        const n = Object.values(bk.counts || {}).reduce((a, b) => a + b, 0);
        if (!(await ask(`Replace the live server's data with this backup from ${new Date(bk.t).toLocaleString()} (${fmt(n)} rows)? Everything newer than the backup is replaced. A restore point is saved first so you can undo it.`, { type: 'RESTORE', ok: 'Restore backup', danger: true }))) return;
        try { const r = await api('restore', { backup: bk, confirm: 'RESTORE' }); flashMsg(`Backup restored (${fmt(Object.values(r.counts).reduce((a, b) => a + b, 0))} rows).`); lg('server backup restored'); VIEWS.update(main); } catch (er) { flashMsg(er.message, true); } };
      const rewind = async (body, what) => {
        if (!(await ask(`Rewind the whole server to ${what}? Accounts, leaderboards and everything else go back to that moment. You can undo this right after.`, { type: 'REWIND', ok: 'Rewind', danger: true }))) return;
        try { const r = await api('rewind', { ...body, confirm: 'REWIND' }); if (r.undo) localStorage.setItem('origin-undo', r.undo); flashMsg('Rewinding… the server restarts in a moment.'); lg('server rewound to ' + what); setTimeout(() => VIEWS.update(main), 2500); } catch (er) { flashMsg(er.message, true); }
      };
      if (main.querySelector('#pSave')) main.querySelector('#pSave').onclick = async () => { try { await api('point', { label: 'Saved by hand' }); flashMsg('Restore point saved.'); VIEWS.update(main); } catch (e) { flashMsg(e.message, true); } };
      main.querySelector('#pRewind').onclick = () => { const h = +main.querySelector('#pHrs').value; rewind({ hours: h }, main.querySelector('#pHrs').selectedOptions[0].text); };
      main.querySelectorAll('[data-pt]').forEach(b => b.onclick = () => { const p = pts.rows[+b.dataset.pt]; rewind({ i: p.i }, `"${p.label}" (${new Date(p.t).toLocaleString()})`); });
      if (main.querySelector('#pUndo')) main.querySelector('#pUndo').onclick = async () => { if (!(await ask('Undo the last rewind and go back to how things were just before it?', { ok: 'Undo rewind' }))) return; try { await api('undo-rewind', { undo: localStorage.getItem('origin-undo') }); localStorage.removeItem('origin-undo'); flashMsg('Undoing the rewind… the server restarts in a moment.'); } catch (e) { flashMsg(e.message, true); } };
    },
    async gate(main) {
      main.innerHTML = panel('Change the passcode', `<div class="cform"><label>Current passcode<input id="gOld" type="password" autocomplete="off"></label><label>New passcode<input id="gNew" type="password" autocomplete="off" maxlength="16"></label><label>New, again<input id="gNew2" type="password" autocomplete="off" maxlength="16"></label></div>
        <div class="crow"><button class="big-btn" id="gChange">Change passcode</button></div>
        <p class="csub">4–16 letters or numbers. ${server() ? 'This changes it on the server (every device) and here.' : 'Offline copy: this changes it on this device only. Change it on the live site to update the server.'} Five wrong tries in a row lock the gate for 10 minutes on the server.</p>${server() ? '<p class="csub"><b>Good to know:</b> only you (the owner) can see this tab. Changing the passcode is optional; if you do, the new one works on every device right away and the old one stops working. Teammates never see or need your passcode: they each get their own in the Team tab.</p>' : ''}`)
        + panel('Close the gate', `<p class="csub">Forget this admin session now. Server sessions also expire on their own after 12 hours.</p><button class="ghost danger" id="gLock">Lock the gate and leave</button>`);
      main.querySelector('#gChange').onclick = async () => {
        const old = main.querySelector('#gOld').value, nx = main.querySelector('#gNew').value, n2 = main.querySelector('#gNew2').value;
        if (!/^[A-Za-z0-9]{4,16}$/.test(nx)) return flashMsg('Use 4–16 letters or numbers.', true); if (nx !== n2) return flashMsg("The new passcodes don't match.", true);
        try {
          if (server()) await api('passcode', { old, next: nx });
          else if (store.get().gateHash && await Origin.sha('pokrillion-gate:' + old) !== store.get().gateHash) throw new Error('The current passcode is wrong.');
          const s = store.get(); s.gateHash = await Origin.sha('pokrillion-gate:' + nx); store.set(s); lg('passcode changed'); flashMsg('Passcode changed. Arceus will remember.'); main.querySelectorAll('input').forEach(i => i.value = '');
        } catch (e) { flashMsg(e.message, true); }
      };
      main.querySelector('#gLock').onclick = () => { sessionStorage.removeItem('origin-token'); lg('gate locked'); el.hidden = true; Origin.leave(); };
    },
    async log(main) {
      const local = (store.get().originLog || []).map(r => `<li><span>${esc(r.what)}</span><small>${ago(r.t)} · this device</small></li>`).join('');
      let srv = ''; if (server()) { const r = await api('log'); srv = r.rows.map(x => `<li><span>${esc(x.what)}${x.why ? ` <em>“${esc(x.why)}”</em>` : ''}</span><small>${ago(x.t)} · ${esc(x.who || 'server')}</small></li>`).join(''); }
      main.innerHTML = (server() ? panel('Server log', srv ? `<ul class="clog">${srv}</ul>` : '<p class="csub">Nothing yet.</p>') : '') + panel('This device', local ? `<ul class="clog">${local}</ul>` : '<p class="csub">Nothing yet.</p>');
    },
  };
  async function banDialog(who) {
    const w = await why(`Ban ${who}? They drop off every leaderboard and see your reason.`, { ph: 'Reason the player will see', ok: 'Next', danger: true }); if (!w) return null;
    const len = await new Promise(res => { const v = document.createElement('div'); v.className = 'askv'; v.innerHTML = `<div class="askb card danger"><p>How long?</p><div class="cbtns">${[[24, '1 day'], [72, '3 days'], [168, '1 week'], [720, '30 days'], [0, 'Forever']].map(([h, n]) => `<button class="ghost" data-h="${h}">${n}</button>`).join('')}</div><div class="row"><button class="ghost askno">Cancel</button></div></div>`;
      document.body.appendChild(v); v.querySelectorAll('[data-h]').forEach(b2 => b2.onclick = () => { v.remove(); res(+b2.dataset.h); }); v.querySelector('.askno').onclick = () => { v.remove(); res(null); }; });
    return len == null ? null : { why: w, hours: len };
  }
  let peopleState = {};
  const mins = s => s < 60 ? Math.round(s) + 's' : s < 3600 ? Math.round(s / 60) + 'm' : (s / 3600).toFixed(1) + 'h';
  const DO = { visit: 'On the menu', dive: 'Diving', done: 'Just finished a dive', quit: 'Left a dive', share: 'Sharing a result', party: 'In Qwilfish Party', battle: 'In Score Battles', boss: 'Fighting a legendary', shop: 'In the shop', dex: 'Reading the Pokédex', gift: 'Opening a gift' };
  const doing = d => { if (!d) return 'Online'; const [k, a] = d.split('|'); return k === 'dive' ? 'Diving: ' + mname(a) : DO[k] || 'Online'; };
  const flag = cc => cc && /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map(c => 127397 + c.charCodeAt(0))) : '';
  const country = cc => { if (!cc) return ''; try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(cc); } catch (e) { return cc; } };
  const LAB = { new: ['🆕 New', 'ok', 'First showed up in the last 2 days'], regular: ['🔥 Regular', 'ok', 'Played 3 or more of the last 7 days'], casual: ['🙂 Casual', '', 'Comes back now and then'],
    slipping: ['😴 Slipping', 'warn', 'Played more than one day, but not in the last 3 days'], gone: ['👋 Gone', 'bad', 'Played one day and never came back'] };
  const labPill = l => LAB[l] ? `<span class="cpill ${LAB[l][1]}" title="${LAB[l][2]}">${LAB[l][0]}</span>` : '';
  const dot = p => `<i class="cdot ${p.online ? 'on' : (p.last && Date.now() - p.last < 864e5) ? 'day' : ''}" title="${p.online ? 'online now' : 'offline'}"></i>`;
  const personChip = p => `<li><a href="#" data-pid="${p.id}" data-pname="${esc(p.name || '')}">${dot(p)}<b>${esc(p.name || 'Guest ' + p.id.slice(0, 4))}</b><small>${esc(doing(p.doing))}</small></a></li>`;
  function wirePeople(root) { root.querySelectorAll('[data-pid]').forEach(x => x.onclick = e => { e.preventDefault(); openPerson(x.dataset.pid || null, x.dataset.pname || null); }); }
  // one page per person: who they are, what they did, and (if they picked a name) their account controls
  async function openPerson(id, name) {
    if (tab !== 'people') { tab = 'people'; el.querySelectorAll('.ctabs button').forEach(b => b.classList.toggle('on', b.dataset.t === 'people')); }
    const main = el.querySelector('.cmain'); main.innerHTML = '<p class="cload">Opening…</p>'; main.scrollTop = 0;
    if (!id && name) { try { const r = await api('people?f=all&q=' + encodeURIComponent(name)); const m = r.rows.find(x => (x.name || '').toLowerCase() === name.toLowerCase()); if (m) id = m.id; } catch (e) {} }
    let v = null; if (id) { try { v = await api('visitor?id=' + id); } catch (e) {} }
    name = name || (v && v.name) || null;
    const online = v && v.last && !v.gone && Date.now() - v.last < 100e3;
    const when = t => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    const facts = v ? [
      v.cc ? `${flag(v.cc)} ${esc(country(v.cc))}` : '',
      v.created ? `<b>Account made</b> ${when(v.created)}` : (name ? '' : 'No account (guest)'),
      v.first ? `<b>First visit</b> ${when(v.first)}` : '',
      v.last ? (online ? '<b class="con">Online now</b>' : `<b>Last seen</b> ${ago(v.last)}`) : '',
      v.dev ? esc(v.dev) : '', v.ref ? 'came from ' + esc(v.ref) : ''].filter(Boolean).join(' · ') : '';
    main.innerHTML = `<button class="ghost sm cback" id="pBack">← Back to People</button>`
      + panel(`${dot({ online, last: v && v.last })} ${esc(name || 'Guest')} ${id ? `<code>${esc(id.slice(0, 6))}</code>` : ''} ${name ? '<span class="cpill ok">named</span>' : '<span class="cpill">guest</span>'} ${v ? labPill(v.lab) : ''}`,
        v ? `<p class="csub">${facts}</p>
          <div class="ctiles">${tile(v.activeDays || 0, 'days played')}${tile(v.visits, 'visits')}${tile(mins(v.secs), 'time in game', 'avg ' + mins(Math.round(v.secs / Math.max(1, v.visits))) + ' a visit')}${tile(v.days.reduce((a, d) => a + d.done, 0), 'dives finished')}${tile(v.dailies.length, 'dailies finished', v.unfinished.length ? v.unfinished.length + ' left unfinished' : '')}${tile(v.days.reduce((a, d) => a + d.shares, 0), 'shares')}</div>`
          : '<p class="csub">No activity recorded for this player yet.</p>')
      + (v ? panel('Everything they\'ve done', `<div id="pFeed"></div>`) : '')
      + `<div id="pOne">${name ? '<p class="cload">Loading account…</p>' : panel('Account', '<p class="csub">This person is a guest: they haven\'t picked a diver name, so their progress lives only on their device. Account tools (pearls, items, rename, save history) appear once they pick a name.</p>')}</div>`
      + (v && v.days.length ? panel('Day by day', `<table class="ctable"><tr><th>Day</th><th>Visits</th><th>Dives</th><th>Finished</th><th>Played</th></tr>${v.days.map(d => `<tr><td>${d.day.slice(5)}</td><td>${d.visits}</td><td>${d.dives}</td><td>${d.done}</td><td><small>${esc((d.modes || '').split(',').filter(Boolean).map(mname).join(', '))}</small></td></tr>`).join('')}</table>`) : '');
    if (v) renderFeed(main.querySelector('#pFeed'), v, 60);
    main.querySelector('#pBack').onclick = () => show('people');
    if (name) await openPlayer(name, main);
  }
  function renderFeed(box, v, limit) {
    const K = { visit: '👋 Opened the game', dive: '🌊 Started a dive:', done: '🏁 Finished a dive:', quit: '🚪 Left a dive:', share: '📣 Shared a result', party: '🎉 Played Qwilfish Party', battle: '⚔️ Played a Score Battle', boss: '🐉 Fought a legendary', shop: '🛍️ Opened the shop', dex: '📖 Read the Pokédex', gift: '🎁 Opened Mystery Gift', egg: '🥚 Found an easter egg' };
    const SRC = s => s === 'gift' ? 'a gift from you' : s === 'admin' ? 'an admin edit' : String(s).startsWith('code:') ? 'promo code ' + s.slice(5) : s;
    const items = [];
    if (v.created) items.push({ t: v.created - 1, h: '🪪 <b>Made their account</b>' + (v.name ? ' as ' + esc(v.name) : '') });
    if (v.first) items.push({ t: v.first - 1, h: '✨ <b>First ever visit</b>' + (v.ref && v.ref !== 'direct' ? ' (came from ' + esc(v.ref) + ')' : '') });
    v.recent.forEach(x => { if (x.k === 'visit' && Math.abs(x.t - (v.first || 0)) < 5e3) return; items.push({ t: x.t, h: `${K[x.k] || x.k} ${x.a && !['visit', 'share'].includes(x.k) ? esc(mname(x.a)) : ''}${x.k === 'done' ? ` · <b>${fmt(x.n)}</b> pts` : ''}` }); });
    v.dailies.forEach(d => { if (d.t) items.push({ t: d.t, h: `📅 <b>Daily Dive ${d.day.slice(5)}</b> submitted · ${fmt(d.score)} pts` }); });
    (v.pearls || []).forEach(g => items.push({ t: g.t, h: `💎 ${g.amount >= 0 ? 'Got' : 'Lost'} <b>${fmt(Math.abs(g.amount))}</b> pearls from ${esc(SRC(g.src))}${g.note ? ' · “' + esc(g.note) + '”' : ''}` }));
    items.sort((a, b) => b.t - a.t);
    if (!items.length) { box.innerHTML = '<p class="csub">Nothing yet.</p>'; return; }
    const shown = items.slice(0, limit); let day = '', html = '';
    shown.forEach(x => { const d = new Date(x.t).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }); if (d !== day) { html += `${day ? '</ul>' : ''}<p class="cfday">${d}</p><ul class="clog">`; day = d; } html += `<li><span>${x.h}</span><small>${new Date(x.t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</small></li>`; });
    box.innerHTML = html + '</ul>' + (items.length > limit ? `<button class="ghost sm" id="pMore">Show more (${items.length - limit} older)</button>` : '') + (v.recent.length >= 400 ? '<p class="csub">Showing their latest 400 actions.</p>' : '');
    const m = box.querySelector('#pMore'); if (m) m.onclick = () => renderFeed(box, v, limit + 100);
  }
  async function openPlayer(name, main) {
    const box = main.querySelector('#pOne') || main; box.innerHTML = '<p class="cload">Opening…</p>';
    let p; try { p = await api('player?name=' + encodeURIComponent(name)); } catch (e) { box.innerHTML = ''; return flashMsg(e.message, true); }
    const sv = p.save;
    box.innerHTML = panel(`Account · ${esc(p.name)}`, `<div class="ctiles">${tile(sv ? fmt(sv.pearls) : '—', 'pearls')}${tile(sv ? sv.items : '—', 'shop items owned')}${tile(`<span class="ctxt">${sv ? ago(sv.t) : 'never'}</span>`, 'last cloud save')}${tile(`<span class="ctxt">${ago(p.created)}</span>`, 'name picked')}</div>
        ${p.ban ? `<p class="csub"><span class="cpill bad">Banned ${p.ban.until ? 'until ' + new Date(p.ban.until).toLocaleString() : 'forever'}</span> ${esc(p.ban.why || '')}</p>` : ''}
        ${can('mod') ? `<p class="clabel">Pearls</p><div class="crow"><input id="eP" type="number" placeholder="e.g. 100, or -50 to take"><button class="ghost" id="eAdd">Add/take pearls</button><button class="ghost" id="eSet">Set pearls to</button></div>
        <p class="clabel">Shop items</p><div class="crow"><input id="eItem" placeholder="item key, e.g. avatar:a25"><button class="ghost" id="eGive">Give item</button><button class="ghost" id="eTake">Take item</button></div>
        <p class="clabel">Player</p><div class="crow"><button class="ghost" id="eRen">Rename…</button><button class="ghost" id="eCode">New recovery code…</button>${p.ban ? '<button class="ghost" id="eUnban">Unban</button>' : '<button class="ghost danger" id="eBan">Ban…</button>'}<button class="ghost" id="eGift">Send a gift</button>${can('owner') ? '<button class="ghost danger" id="eDel">Remove player…</button>' : ''}</div>` : '<p class="csub">Helpers can look but not change. Ask a mod.</p>'}
        <p class="csub">Edits change their cloud save; their game picks it up the next time it syncs (opening the game or switching back to it). The version before every edit is kept below.</p>`)
      + panel('Save history', p.hist.length ? `<table class="ctable"><tr><th>Saved</th><th>Pearls</th><th>Items</th><th></th></tr>${p.hist.map(h => `<tr><td>${new Date(h.t).toLocaleString()}</td><td>${fmt(h.pearls)}</td><td>${h.items}</td><td class="cact">${can('owner') ? `<button class="ghost sm danger" data-rb="${h.t}">Roll back…</button>` : ''}</td></tr>`).join('')}</table>` : '<p class="csub">No older versions yet (one is kept every 20 minutes of play, up to 10).</p>')
      + `<div class="cgrid2">${panel('Pearls from the server', p.ledger.length ? `<ul class="clog">${p.ledger.map(l => `<li><span>${l.amount > 0 ? '+' : ''}${fmt(l.amount)} · ${esc(l.src)}${l.note ? ' · ' + esc(l.note) : ''}</span><small>${ago(l.t)}</small></li>`).join('')}</ul>` : '<p class="csub">None.</p>')}
        ${panel('Flags', p.flags.length ? `<ul class="clog">${p.flags.map(f => `<li><span>${esc(f.detail)}</span><small>${ago(f.t)} · ${f.status}</small></li>`).join('')}</ul>` : '<p class="csub">Clean.</p>')}</div>`;
    const $b = s => box.querySelector(s), reload = () => openPlayer(name, main);
    const edit = async (body, msg) => { const w = await why(msg, { ok: 'Save' }); if (!w) return; try { const r = await api('player-edit', { name: p.name, why: w, ...body }); flashMsg(r.what); reload(); } catch (e) { flashMsg(e.message, true); } };
    if ($b('#eAdd')) {
      $b('#eAdd').onclick = () => { const n = Math.round(+$b('#eP').value || 0); if (!n) return flashMsg('How many? Use a minus to take.', true); edit({ pearls: n }, `${n > 0 ? 'Give' : 'Take'} ${fmt(Math.abs(n))} pearls ${n > 0 ? 'to' : 'from'} ${p.name}?`); };
      $b('#eSet').onclick = () => { const n = Math.round(+$b('#eP').value); if (!(n >= 0)) return flashMsg('Set to how many?', true); edit({ pearls: n, mode: 'set' }, `Set ${p.name}'s pearls to ${fmt(n)}?`); };
      $b('#eGive').onclick = () => { const k = $b('#eItem').value.trim(); if (k) edit({ item: k }, `Give ${k} to ${p.name}?`); };
      $b('#eTake').onclick = () => { const k = $b('#eItem').value.trim(); if (k) edit({ item: k, take: true }, `Take ${k} from ${p.name}?`); };
      $b('#eGift').onclick = () => show('pearls').then(() => { const i = el.querySelector('#gTo'); if (i) i.value = p.name; });
      $b('#eCode').onclick = async () => {
        const w = await why(`Give ${p.name} a new 3-digit recovery code? Their old code stops working right away (use this when they lost it).`, { ok: 'Make new code' }); if (!w) return;
        try { const r = await api('player-code', { name: p.name, why: w }, w); await ask(`${p.name}'s new recovery code is ${r.code}. Send it to them privately. They log in with their name + ${r.code} in Settings → Account.`, { ok: 'Got it', no: 'Close' }); } catch (e) { flashMsg(e.message, true); }
      };
      $b('#eRen').onclick = async () => {
        const to = await ask(`New name for ${p.name}? 3–16 letters, numbers or _. ${can('owner') ? 'As the owner you can use reserved names like Admin.' : ''}`, { prompt: 'New name', need: true, ok: 'Next', value: p.name, max: 16 }); if (typeof to !== 'string') return;
        const w = await why(`Rename ${p.name} to ${to}?`, { ok: 'Rename' }); if (!w) return;
        try { await api('player-rename', { name: p.name, to, why: w }, w); flashMsg(`${p.name} is now ${to}. Their game updates within a few minutes.`); openPerson(null, to); } catch (e) { flashMsg(e.message, true); }
      };
      if ($b('#eDel')) $b('#eDel').onclick = async () => {
        const w = await why(`Remove ${p.name}? Their name, cloud save and save history are deleted and the name becomes free again. Their device keeps playing as a guest. This can't be undone from here.`, { ok: 'Next', danger: true }); if (!w) return;
        const sc = await ask(`Also wipe ${p.name}'s Daily Dive scores from the leaderboards?`, { ok: 'Yes, wipe scores', no: 'Keep scores' });
        if (!(await ask(`Last check: remove ${p.name} for good?`, { type: 'REMOVE', ok: 'Remove', danger: true }))) return;
        try { await api('player-remove', { name: p.name, why: w, scores: !!sc }, w); flashMsg(`${p.name} was removed.`); show('people'); } catch (e) { flashMsg(e.message, true); }
      };
      if ($b('#eBan')) $b('#eBan').onclick = async () => { const bn = await banDialog(p.name); if (!bn) return; try { await api('ban', { name: p.name, ban: true, ...bn }, bn.why); flashMsg('Banned.'); reload(); } catch (e) { flashMsg(e.message, true); } };
      if ($b('#eUnban')) $b('#eUnban').onclick = async () => { const w = await why(`Unban ${p.name}?`, { ok: 'Unban' }); if (!w) return; try { await api('ban', { name: p.name, ban: false }, w); flashMsg('Unbanned.'); reload(); } catch (e) { flashMsg(e.message, true); } };
    }
    box.querySelectorAll('[data-rb]').forEach(b2 => b2.onclick = async () => { const w = await why(`Roll ${p.name}'s save back to ${new Date(+b2.dataset.rb).toLocaleString()}? The current save is kept in the history too.`, { ok: 'Roll back', danger: true }); if (!w) return; try { const r = await api('player-restore', { name: p.name, t: +b2.dataset.rb, why: w }); flashMsg(r.what); reload(); } catch (e) { flashMsg(e.message, true); } });
  }
  function give(n, main) { n = Math.max(0, Math.min(1e7, Math.round(n))); if (!n) return flashMsg('Pick an amount.', true); const s = store.get(); s.pearls = (s.pearls || 0) + n; store.set(s); Shop.hud(); homeButtons(); lg('minted ' + n + ' pearls'); flashMsg(`+${fmt(n)} pearls`); SFX.gem(); VIEWS.pearls(main); }
  async function loadGifts(main) { const box = main.querySelector('#gList'); if (!box) return; try { const r = await api('gifts'); box.innerHTML = r.rows.length ? `<table class="ctable"><tr><th>When</th><th>To</th><th>Pearls</th><th>Note</th><th>Delivered</th></tr>${r.rows.slice(0, 15).map(g2 => `<tr><td>${ago(g2.t)}</td><td>${esc(g2.who || '?')}</td><td>${fmt(g2.amount)}</td><td>${esc(g2.note || '')}</td><td>${g2.who === 'everyone' ? g2.claims + ' divers' : g2.claimed ? 'yes' : 'waiting'}</td></tr>`).join('')}</table>` : ''; } catch (e) {} }
  function leaveTo(fn) { el.hidden = true; Origin.close(); setTimeout(fn, 60); }
  let realFight = false;
  function labAct(a, main) {
    const P = typeof Party !== 'undefined' ? Party : null, s = store.get(); lg('lab: ' + a);
    if (a === 'intro') return leaveTo(() => Intro.play(true));
    if (a === 'fall') return leaveTo(() => Intro.play(true, { fall: true }));
    if (a === 'motd') return Origin.showMotd({ text: 'This is how a broadcast looks to every diver.', t: Date.now() });
    if (a === 'gift') { s.pearls = (s.pearls || 0) + 25; store.set(s); Shop.hud(); homeButtons(); return toast('🎁 +25 pearls · A gift from the Hall of Origin', 4200); }
    if (a === 'shiny') { if (P) P.forceShiny = !P.forceShiny; return VIEWS.lab(main); }
    if (a === 'party5' || a === 'party1') { const names = ['Sailor Bo', 'Tuber Pip', 'Swimmer Ivy', 'Diver Juno', 'Ace Rhea']; return leaveTo(() => { if (!P) return; P.startLocal([{ id: 'me', name: myName() || 'You' }, ...names.map((n, i) => ({ id: 'bot' + i, name: n + ' (bot)', bot: true, sk: 1 }))], { startHearts: a === 'party1' ? 1 : 3, fair: false }, true); }); }
    if (a === 'redaily') { if (s.daily) delete s.daily[todayKey()]; store.set(s); flashMsg("Today's Daily is replayable on this device."); return; }
    if (a === 'unl') return leaveTo(() => $('#unlBtn').click());
    if (a === 'tut') { s.tut = 0; store.set(s); return leaveTo(() => Tutorial.maybe && Tutorial.maybe()); }
    if (a === 'unlock') { s.shop = s.shop || { owned: [], eq: {} }; s.shop.owned = ITEMS.map(i => i.k + ':' + i.id); store.set(s); flashMsg('Every item is yours on this device.'); return; }
    if (a === 'relock') { s.shop = s.shop || { owned: [], eq: {} }; s.shop.owned = []; s.shop.eq = {}; store.set(s); Shop.applyLook(); flashMsg('Items re-locked. Defaults equipped.'); return; }
    if (a === 'fps') { toggleFps(); return VIEWS.lab(main); }
    if (a === 'real') { realFight = !realFight; return VIEWS.lab(main); }
    const opt = () => ({ practice: !realFight });
    if (a.startsWith('scene:')) { const k = a.slice(6); if (realFight && Boss.triesLeft(k) <= 0) return flashMsg('No tries left this week. Refill them first.', true); return leaveTo(() => k === 'kyogre' ? Eggs.stormCine(opt()) : k === 'groudon' ? Eggs.eruptCine(opt()) : k === 'darkrai' ? Eggs.darkraiCine(opt()) : k === 'lugia' ? Eggs.whirlCine(opt()) : k === 'wishiwashi' ? Eggs.schoolCine(opt()) : k === 'hoopa' ? Eggs.hoopaCine(opt()) : k === 'deoxys' ? Eggs.deoxysCine(opt()) : Eggs.skyPillarCine(opt())); }
    if (a.startsWith('fight:')) { const k = a.slice(6); if (realFight && Boss.triesLeft(k) <= 0) return flashMsg('No tries left this week. Refill them first.', true); return leaveTo(() => Boss.start(k, opt())); }
    if (a === 'refill') { s.eggs = s.eggs || {}; for (const k of ['kyogre', 'groudon', 'rayquaza', 'darkrai', 'lugia', 'wishiwashi', 'hoopa', 'deoxys']) if (s.eggs[k]) { s.eggs[k].tries = 0; s.eggs[k].paid = 0; } store.set(s); flashMsg('All legendaries have 3 tries again.'); return VIEWS.lab(main); }
    if (a === 'chapters') { s.eggs = s.eggs || {}; for (const k of ['kyogre', 'groudon']) s.eggs[k] = Object.assign(s.eggs[k] || {}, { called: 1, wins: Math.max(1, (s.eggs[k] || {}).wins || 0) }); store.set(s); flashMsg('Groudon and Rayquaza are now awake on the home screen.'); return VIEWS.lab(main); }
    if (a === 'legreset') { ask('Reset every boss (Kyogre, Groudon, Rayquaza, Darkrai, Lugia, Wishiwashi, Hoopa, Deoxys)? Wins, tries and the intro call all start over. Cosmetics you already own stay.', { ok: 'Reset', danger: true }).then(y => { if (!y) return; const t = store.get(); t.eggs = t.eggs || {}; for (const k of ['kyogre', 'groudon', 'rayquaza', 'darkrai', 'lugia', 'wishiwashi', 'hoopa', 'deoxys']) delete t.eggs[k]; store.set(t); lg('legendary progress reset'); flashMsg('Legendary progress reset.'); VIEWS.lab(main); }); return; }
    if (a.startsWith('egg:')) { const k = a.slice(4);
      if (k === 'kyogre') return leaveTo(() => Eggs.kyogreCall());
      if (k === 'karp') return leaveTo(() => Eggs.gyaradosRampage());
      if (k === 'lapras') return leaveTo(() => Eggs.laprasRide());
      if (k === 'missingno') return leaveTo(() => Eggs.missingNo());
      if (k === 'mew') return leaveTo(() => setTimeout(() => Eggs.maybeMew('admin'), 600));
      if (k === 'darkrai') { Eggs.dbg.night = 'force'; return leaveTo(() => toast('🌙 Darkrai is drifting through the sea. Find it.', 4000)); }
      if (k === 'jirachi') return leaveTo(() => Eggs.jirachiWish());
      if (k === 'ditto') { Eggs.dittoNow(); return leaveTo(() => toast('🟣 One of the surface swimmers has a funny face now…', 3500)); }
      if (k === 'wishi') { Eggs.wishiNow(); return leaveTo(() => toast('🐟 A tiny Wishiwashi is swimming in the open water. Tap it 10 times.', 4000)); }
      if (k === 'manafind') return leaveTo(() => Eggs.eggFound());
      if (k === 'manahatch') return leaveTo(() => Eggs.hatch());
      if (k === 'deli') { Eggs.delibirdNow(); return leaveTo(() => toast('🎁 Delibird is on its way with presents!', 3500)); }
      if (k === 'meteor') { Eggs.meteorNow(); return leaveTo(() => toast('☄️ Look up! A meteor is falling. Tap it before it hits the sea.', 4000)); }
      if (k === 'unown') { Eggs.unownNext(); return leaveTo(() => toast('🔤 Start a dive. Watch the water below the question after a prompt or two.', 4500)); }
      if (k === 'ray') { Eggs.dbg.ray = 'now'; return leaveTo(() => toast('🐉 Rayquaza is coming. Watch the sky.', 3500)); } }
    if (a === 'eggpay') { s.eggs = s.eggs || {}; for (const k of ['karp', 'lapras', 'missingno', 'mew', 'ditto', 'jirachi', 'delibird', 'manaphy']) delete s.eggs[k]; if (s.eggs.darkrai) delete s.eggs.darkrai.night; store.set(s); lg('egg payouts reset'); flashMsg('Easter egg payouts reset.'); return; }
    if (a === 'wipecos') { ask('Wipe all cosmetics on this device? Every partner, ocean theme and diver goes back to the defaults. Pearls, stats and progress stay.', { ok: 'Wipe cosmetics', danger: true }).then(y => { if (!y) return; const t = store.get(); t.shop = { owned: [], eq: {} }; store.set(t); try { Shop.applyLook(); Shop.hud(); } catch (e) {} lg('cosmetics wiped'); flashMsg('Cosmetics wiped. Defaults equipped.'); }); return; }
    if (a === 'wipe') { ask('Erase everything saved on this device? Pearls, partners, oceans, dives, stats and easter eggs all reset. Your Hall passcode is kept.', { type: 'WIPE', ok: 'Erase all', danger: true }).then(y => { if (!y) return; const keep = s.gateHash ? { gateHash: s.gateHash } : {}; try { localStorage.removeItem(KEY); } catch (e) {} store.set(keep); try { sessionStorage.removeItem('origin-token'); } catch (e) {} lg('wiped device'); location.reload(); }); return; }
  }
  function toggleFps() {
    if (fps) { fps.el.remove(); cancelAnimationFrame(fps.raf); fps = null; return; }
    fps = { el: document.createElement('div'), n: 0, t: performance.now(), worst: 0, last: performance.now() }; fps.el.className = 'fpsm'; document.body.appendChild(fps.el);
    const loop = now => { fps.raf = requestAnimationFrame(loop); fps.n++; fps.worst = Math.max(fps.worst, now - fps.last); fps.last = now; if (now - fps.t > 500) { fps.el.textContent = `${Math.round(fps.n * 1000 / (now - fps.t))} fps · worst ${Math.round(fps.worst)} ms`; fps.n = 0; fps.t = now; fps.worst = 0; } };
    fps.raf = requestAnimationFrame(loop);
  }
  return { open, show };
})();
