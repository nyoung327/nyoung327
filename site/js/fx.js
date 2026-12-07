// ================= PIXEL TRANSITIONS =================
// A low-res canvas over everything. When the screen changes, the new screen is revealed through a dithered
// pattern, in the style of old Pokémon battle and map transitions. Styles pick a pattern + colour per screen.
const Wipe = (() => {
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  let cv, g, raf = 0, busy = 0;
  const STY = {
    play: { pat: 'curtain', a: [6, 34, 66], b: [40, 120, 190], ms: 520 },      // a wall of water drops away
    party: { pat: 'swirl', a: [36, 12, 64], b: [255, 90, 140], ms: 620 },      // battle-start spiral
    results: { pat: 'iris', a: [6, 22, 44], b: [255, 216, 77], ms: 560 },      // closes on the catch
    home: { pat: 'dither', a: [5, 18, 38], b: [70, 150, 210], ms: 460 },
    duel: { pat: 'bars', a: [40, 10, 20], b: [255, 120, 60], ms: 560 },
  };
  function ensure() { if (cv) return; cv = document.createElement('canvas'); cv.id = 'wipe'; document.body.appendChild(cv); g = cv.getContext('2d'); }
  function pattern(p, x, y, W, H, t) { // returns a 0..1 threshold for each cell
    const b = BAY[(y & 3) * 4 + (x & 3)], cx = x - W / 2, cy = y - H / 2, d = Math.hypot(cx / W, cy / H) / .71;
    if (p === 'curtain') return Math.min(1, (1 - y / H) * .78 + b * .22 + Math.sin(x * .7) * .03);
    if (p === 'iris') return Math.min(1, d * .8 + b * .2);
    if (p === 'swirl') { const a = (Math.atan2(cy, cx) / (Math.PI * 2) + .5 + d * 1.2) % 1; return Math.min(1, a * .72 + d * .1 + b * .18); }
    if (p === 'bars') return Math.min(1, ((y % 6 < 3 ? x / W : 1 - x / W)) * .82 + b * .18);
    return Math.min(1, b * .7 + ((x * 7 + y * 13) % 11) / 11 * .3);
  }
  // reveal the new screen: the pattern eats away a solid cover
  function reveal(name) {
    const s = STY[name]; if (!s || RM || (typeof INTRO_ON !== 'undefined' && INTRO_ON) || busy) return; ensure();
    const k = 10, W = Math.ceil(innerWidth / k), H = Math.ceil(innerHeight / k); cv.width = W; cv.height = H; busy = 1;
    const th = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) th[y * W + x] = pattern(s.pat, x, y, W, H);
    const im = g.createImageData(W, H), d = im.data, t0 = performance.now(), dur = s.ms * (typeof SLOW === 'number' ? Math.min(1.4, Math.max(.6, SLOW)) : 1);
    cv.className = 'on'; cancelAnimationFrame(raf);
    const step = now => {
      const p = Math.min(1, (now - t0) / dur), e = p * p * (3 - 2 * p);
      for (let i = 0; i < th.length; i++) {
        const v = th[i] - e, j = i * 4; // still covered when v > 0; a bright leading edge just before it opens
        if (v <= 0) { d[j + 3] = 0; continue; }
        const edge = v < .07, c = edge ? s.b : s.a; d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255;
      }
      g.putImageData(im, 0, 0);
      if (p < 1) raf = requestAnimationFrame(step); else { cv.className = ''; busy = 0; }
    };
    step(t0);
  }
  return { reveal };
})();
