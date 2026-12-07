// ================= EASTER EGGS =================
// Legendary trio:  Kyogre (click it at the bottom of the intro, then tap the sun 5x) → Groudon (after Kyogre:
// tap the island 5x) → Rayquaza (after Groudon: it sometimes flies over the sea; click it).
// Small eggs: Magikarp rage (tap your Magikarp 10x), MissingNo. (Pokédex search), Mew sightings (daily),
// Darkrai (midnight to 3 am), Lapras ride (tap the Lapras by the island).

const Eggs = (() => {
  const $c = sel => document.querySelector(sel);
  const ST = () => { const s = store.get(); s.eggs = s.eggs || {}; return s; };
  const E = k => (ST().eggs[k] || {});
  const setE = (k, patch) => { const s = ST(); s.eggs[k] = Object.assign(s.eggs[k] || {}, patch); store.set(s); };
  const today = () => todayKey();
  const addPearls = (n, why) => { const s = store.get(); s.pearls = (s.pearls || 0) + n; store.set(s); Shop.hud(); try { homeButtons(); } catch (e) {} toast(`+${n} pearls · ${why}`, 3600); };
  const eout = t => 1 - Math.pow(1 - t, 3), ein = t => t * t * t, eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  // ---------- two overlay canvases: ambient (behind the UI) and cinematic (over everything) ----------
  const amb = document.createElement('canvas'), cine = document.createElement('canvas'); amb.id = 'eggAmb'; cine.id = 'eggCine';
  document.body.appendChild(amb); document.body.appendChild(cine);
  const ga = amb.getContext('2d'), gc = cine.getContext('2d');
  let S = 2, LW = 0, LH = 0, T = 0, last = performance.now();
  function size() { S = Scene.S || 2; LW = Math.ceil(innerWidth / S); LH = Math.ceil(innerHeight / S); for (const c of [amb, cine]) { c.width = LW; c.height = LH; c.getContext('2d').imageSmoothingEnabled = false; } }
  addEventListener('resize', size);
  const P = (g, x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  function blit(g, id, x, y, sc = 1, flip = false, alpha = 1, tint) { // x,y = centre (canvas px)
    const s = PixSpr.get(id), w = Math.round(s.w * sc), h = Math.round(s.h * sc); let src = s.cv;
    if (tint) { const tc = blit.tc || (blit.tc = document.createElement('canvas')); tc.width = s.cv.width; tc.height = s.cv.height; const t = tc.getContext('2d'); t.clearRect(0, 0, tc.width, tc.height); t.drawImage(s.cv, 0, 0); t.globalCompositeOperation = 'source-atop'; t.fillStyle = tint; t.fillRect(0, 0, tc.width, tc.height); t.globalCompositeOperation = 'source-over'; src = tc; }
    g.save(); g.globalAlpha = alpha;
    if (flip) { g.translate(Math.round(x), 0); g.scale(-1, 1); g.drawImage(src, -Math.round(w / 2), Math.round(y - h / 2), w, h); } else g.drawImage(src, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
    g.restore(); return { w, h };
  }
  const parts = []; // cinematic particles
  const burst = (x, y, cols, n, sp = 60, gr = 60, s = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .4, c: cols[i % cols.length], life: 1, d: .6 + Math.random() * .8, gr, s: Math.random() < .3 ? s + 1 : s }); } };
  function drawParts(g, dt) { for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life -= dt * p.d; if (p.life <= 0) { parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gr * dt; P(g, p.x, p.y, p.c, p.s, p.s); } }
  const cssToC = (x, y) => [x / S, y / S];

  // ---------- the egg dialogue box ----------
  const veil = document.createElement('div'); veil.id = 'eggVeil'; veil.hidden = true; const box = document.createElement('div'); box.id = 'eggBox'; veil.appendChild(box); document.body.appendChild(veil);
  function talk(lines, who, theme = 'sea') { // tap to advance; resolves when done
    return new Promise(res => {
      let i = 0, iv = 0, full = '', typing = false; box.className = 'egg-' + theme; veil.hidden = false;
      const show = () => {
        full = lines[i]; typing = true; box.innerHTML = `${who ? `<b>${esc(who)}</b>` : ''}<p></p><small>${i < lines.length - 1 ? 'Tap ▼' : 'Tap to continue'}</small>`;
        const p = box.querySelector('p'); let j = 0; clearInterval(iv); iv = setInterval(() => { p.textContent = full.slice(0, ++j); if (j % 2) SFX.type(); if (j >= full.length) { clearInterval(iv); typing = false; } }, 22);
      };
      const next = e => { e.stopPropagation(); e.preventDefault(); if (typing) { clearInterval(iv); box.querySelector('p').textContent = full; typing = false; return; } i++; if (i >= lines.length) { veil.hidden = true; veil.removeEventListener('pointerdown', next); res(); } else show(); };
      veil.addEventListener('pointerdown', next); show();
    });
  }

  // ---------- frame loop for ambient hints + cinematics ----------
  let cineFn = null, cineT = 0, cineRes = null;
  function play(fn) { return new Promise(res => { cineFn = fn; cineT = 0; cineRes = res; cine.className = 'on'; }); }
  function endCine() { cineFn = null; gc.clearRect(0, 0, LW, LH); cine.className = ''; const r = cineRes; cineRes = null; r && r(); }
  const sunState = { taps: 0, at: 0 }, isle = { taps: 0, cracks: [] }, ray = { next: performance.now() + 30000, on: null }, karp = { taps: 0, at: 0 };
  let darkrai = null, mew = null;
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
    if (!LW) size();
    ga.clearRect(0, 0, LW, LH);
    const home = isHome();
    if (home) { ambient(dt, now); dittoAmbient(now); wishiAmbient(dt, now); deliAmbient(dt, now); deoAmbient(dt, now); if (hoopa.pending && !cineFn && veil.hidden && !$('#modal').classList.contains('show') && !Boss.active) hoopaCine(); } else { unownAmbient(dt); rayBtn.hidden = darkBtn.hidden = groBtn.hidden = true; }
    if (mew && !cineFn) { gc.clearRect(0, 0, LW, LH); if (Math.random() < dt * 14) parts.push({ x: mew.x / S + (Math.random() - .5) * 30, y: mew.y / S + (Math.random() - .5) * 30, vx: (Math.random() - .5) * 20, vy: -20 - Math.random() * 20, c: Math.random() < .5 ? '#ff9ad0' : '#ffffff', life: 1, d: .9, gr: 0, s: 1 }); drawParts(gc, dt); cine.className = 'on'; } else if (!cineFn && cine.className === 'on' && !mew) { gc.clearRect(0, 0, LW, LH); cine.className = ''; }
    if (cineFn) { gc.clearRect(0, 0, LW, LH); cineT += dt; if (cineFn(gc, cineT, dt) === false) endCine(); else drawParts(gc, dt); }
  }
  function isHome() { return !INTRO_ON && !G && !(typeof Party !== 'undefined' && Party.mode) && $('#home').classList.contains('show') && !(typeof Origin !== 'undefined' && Origin.phase !== 'off') && !Boss.active && !cineFn; }

  // ambient hints drawn behind the UI
  function ambient(dt, now) {
    const kyo = E('kyogre'), gro = E('groudon');
    // the sun gathering storm clouds as you tap it
    if (sunState.taps && now - sunState.at < 9000) { const s = Scene.sunPos(), [x, y] = cssToC(s.x, s.y), n = sunState.taps;
      for (let i = 0; i < n * 3; i++) { const a = i * 2.4 + T * .2, r = 30 - n * 3 + (i % 3) * 6; ga.fillStyle = `rgba(50,60,80,${(.35 + n * .1).toFixed(2)})`; ga.fillRect(Math.round(x + Math.cos(a) * r - 10), Math.round(y + Math.sin(a) * r * .5 - 3), 20, 6); }
      if (n >= 3) for (let i = 0; i < 30; i++) P(ga, (i * 37 + T * 80) % LW, (i * 53 + T * 160) % (Scene.waterY() / S), 'rgba(190,220,255,.5)', 1, 3);
    } else if (sunState.taps && now - sunState.at >= 9000) sunState.taps = 0;
    // Groudon stirs under the island once Kyogre has been beaten
    if (kyo.wins && Boss.triesLeft('groudon') > 0 && (groSpot.m = groSpot.m && now - groSpot.at < 500 ? groSpot.m : (groSpot.at = now, groSpot())).mode === 'head') {
      const sp = groSpot.m, rise = (Math.sin(T * .7) + 1) / 2, hx = sp.x, hy = sp.y + 8 - rise * 8, n = isle.taps;
      for (let i = 0; i < 3; i++) { const rr = 14 + ((T * 14 + i * 9) % 26); ga.strokeStyle = `rgba(255,${120 + n * 20},60,${(.5 - rr / 60).toFixed(2)})`; ga.lineWidth = 1; ga.beginPath(); ga.ellipse(hx, sp.y + 10, rr, rr * .3, 0, 0, 7); ga.stroke(); }
      ga.save(); ga.beginPath(); ga.rect(0, 0, LW, sp.y + 10); ga.clip(); blit(ga, 383, hx, hy + 16, .6, false, .95, `rgba(40,10,6,${(.5 - n * .08).toFixed(2)})`); ga.restore();
      if (Math.sin(T * 2.2) > -.2 || n) { P(ga, hx - 12, hy - 6, '#ffd24a', 2, 1); P(ga, hx - 4, hy - 6, '#ffd24a', 2, 1); }
      if (Math.random() < dt * (3 + n * 3)) parts.push({ x: hx + (Math.random() - .5) * 30, y: sp.y + 8, vx: 0, vy: -14 - Math.random() * 10, c: Math.random() < .5 ? 'rgba(255,140,60,.8)' : 'rgba(200,200,200,.5)', life: 1, d: 1.2, gr: 0, s: 2 });
      placeBtn(groBtn, hx * S, (hy + 4) * S, 34); groBtn.hidden = false;
    } else groBtn.hidden = true;
    if (kyo.wins && Boss.triesLeft('groudon') > 0 && groSpot.m && groSpot.m.mode === 'isle') {
      const I = Scene.islandPos(), [ix, iy] = cssToC(I.x, I.y), wy = Scene.waterY() / S;
      const peek = (Math.sin(T * .35) + 1) / 2, hx = ix - 52, hy = wy + 6 - peek * 10;
      ga.save(); ga.beginPath(); ga.rect(0, 0, LW, wy + 1); ga.clip(); blit(ga, 383, hx, hy + 18, .55, true, .95, 'rgba(40,10,6,.45)'); ga.restore();
      if (Math.sin(T * 2.2) > .2) { P(ga, hx - 6, hy - 2, '#ffd24a', 2, 1); }
      for (const c of isle.cracks) { ga.fillStyle = `rgba(255,${120 + Math.round(60 * Math.sin(T * 4))},40,.9)`; for (let j = 0; j < c.len; j++) ga.fillRect(Math.round(ix + c.x + j * c.dx), Math.round(wy - 6 - j * .6 + c.y), 1, 1); }
      if (Math.random() < dt / 22) { Scene.shake(3); for (let i = 0; i < 6; i++) parts.push({ x: ix + (Math.random() - .5) * 60, y: wy - 8, vx: 0, vy: -10, c: 'rgba(140,110,80,.8)', life: 1, d: 1, gr: 0, s: 1 }); }
    }
    // Rayquaza sometimes flies over the sea once Groudon has been beaten
    if ((gro.wins && Boss.triesLeft('rayquaza') > 0) || dbg.ray) {
      if (!ray.on && (now > ray.next || dbg.ray === 'now')) { if (dbg.ray === 'now') dbg.ray = 1; const dir = Math.random() < .5 ? 1 : -1; ray.on = { x: dir > 0 ? -60 : LW + 60, y: LH * (.08 + Math.random() * .1), dir, t: 0 }; showRayBtn(true); }
      if (ray.on) { const r = ray.on; r.t += dt; r.x += r.dir * LW / 5.5 * dt; const y = r.y + Math.sin(r.t * 3) * 6;
        for (let i = 1; i < 14; i++) P(ga, r.x - r.dir * i * 5, y + Math.sin(r.t * 3 - i * .4) * 6, `rgba(120,255,160,${(.6 - i * .04).toFixed(2)})`, 3, 2);
        blit(ga, 384, r.x, y, .7, r.dir > 0); placeBtn(rayBtn, r.x * S, y * S, 60);
        if (r.x < -80 || r.x > LW + 80) { ray.on = null; dbg.ray = 0; ray.next = now + 45000 + Math.random() * 60000; showRayBtn(false); } }
    } else showRayBtn(false);
    // Darkrai drifts through the night sea (midnight to 3 am, local time)
    const h = new Date().getHours();
    if ((h < 3 || dbg.night) && (E('darkrai').night !== today() || dbg.night === 'force')) {
      ga.fillStyle = 'rgba(20,0,30,.18)'; ga.fillRect(0, 0, LW, LH);
      if (!darkrai) { const card = $('#home'), r = card && card.getBoundingClientRect(), below = r ? innerHeight - r.bottom : 0, wide = r && r.width > innerWidth * .7; darkrai = { x: LW * (.05 + Math.random() * .2), y: wide && below > 90 ? (r.bottom + below * .55) / S : LH * (.55 + Math.random() * .25) }; }
      darkrai.x += dt * 9; if (darkrai.x > LW + 60) darkrai.x = -60;
      const y = darkrai.y + Math.sin(T * .8) * 6;
      for (let i = 0; i < 18; i++) { const a = T + i, r = 18 + Math.sin(T * 2 + i) * 4; P(ga, darkrai.x + Math.cos(a) * r, y + Math.sin(a) * r * .7, 'rgba(10,0,16,.6)', 3, 3); }
      blit(ga, 491, darkrai.x, y, .6, true, .85); if (Math.sin(T * 3) > .6) P(ga, darkrai.x + 3, y - 8, '#4dd2ff', 2, 1);
      placeBtn(darkBtn, darkrai.x * S, y * S, 50); darkBtn.hidden = false;
    } else darkBtn.hidden = true;
    drawParts(ga, dt);
  }

  // clickable invisible buttons that follow sprites drawn on the canvas
  const mkBtn = (id, label) => { const b = document.createElement('button'); b.className = 'eggbtn'; b.id = id; b.setAttribute('aria-label', label); b.hidden = true; document.body.appendChild(b); return b; };
  const rayBtn = mkBtn('rayBtn', 'Rayquaza'), darkBtn = mkBtn('darkBtn', 'Darkrai'), mewBtn = mkBtn('mewBtn', 'Mew');
  const groBtn = mkBtn('groBtn', 'Groudon'); groBtn.addEventListener('click', e => { e.stopPropagation(); islandTap(e); });
  // where Groudon can be poked: the island, or (when a menu covers the island, e.g. phones) its head rising from open water
  function groSpot() {
    const I = Scene.islandPos(), hit = document.elementFromPoint(Math.max(1, I.x), Math.max(1, I.y - 8));
    const covered = !hit || !!hit.closest('.card, #hud, #home .wrap, #home > div');
    if (!covered) return { mode: 'isle', x: I.x / S, y: Scene.waterY() / S };
    const card = $('#home'), r = card.getBoundingClientRect(), below = innerHeight - r.bottom;
    const cx = below > 90 ? innerWidth * .74 : innerWidth - 40, cy = below > 90 ? r.bottom + below * .62 : innerHeight * .5;
    return { mode: 'head', x: cx / S, y: cy / S };
  }
  function placeBtn(b, x, y, r) { b.style.width = b.style.height = r * 2 + 'px'; b.style.transform = `translate(${x - r}px,${y - r}px)`; }
  function showRayBtn(v) { rayBtn.hidden = !v; }

  // ---------- taps on the scene ----------
  function controlUnder(e) { const t = e.target.closest('button,input,a,select,label,textarea,.card,#eggBox'); return t && !t.closest('#hud') && t.id !== 'homeBtn' && !t.classList.contains('eggbtn'); }
  addEventListener('pointerdown', e => {
    if (cineFn || Boss.active) return;
    const x = e.clientX, y = e.clientY;
    // Kyogre, at the bottom of the intro
    if (INTRO_ON && Scene.cam > 5600) { const k = Scene.kyogrePos(); if (k.vis && Math.hypot(x - k.x, y - k.y) < k.r + 20) { e.preventDefault(); e.stopPropagation(); swallowClick = true; kyogreCall(); } return; }
    if (!isHome() || controlUnder(e)) return;
    try { const L = Scene.lamp(); if (Math.hypot(x - L.x, y - L.y) < 30) return; } catch (er) {}
    if (extraTap(e, x, y)) return;
    const s = Scene.sunPos(); if (Math.hypot(x - s.x, y - s.y) < s.r + 14) return sunTap(e);
    const a = Scene.avatarPos(); if (Math.hypot(x - a.x, y - a.y) < a.r + 10) return karpTap(e);
    const l = Scene.swimmerPos(131); if (l && Math.hypot(x - l.x, y - l.y) < l.r + 10) return laprasRideWrapped(e);
    const I = Scene.islandPos(); if (Math.abs(x - I.x) < I.w * .5 && y > I.y - 30 && y < I.y + 14) return islandTap(e);
  }, true);
  let swallowClick = false; addEventListener('click', e => { if (swallowClick) { swallowClick = false; e.stopPropagation(); e.preventDefault(); } }, true);

  // =============== KYOGRE ===============
  async function kyogreCall() {
    Scene.hold = true; Scene.wake(1); Scene.shake(26); SFX.roar(.55); SFX.boom(); size();
    const k = Scene.kyogrePos(), [kx, ky] = cssToC(k.x, k.y);
    play((g, t) => { // red eyes flare + rings of pressure
      const a = Math.max(0, 1 - t / 1.4); g.fillStyle = `rgba(255,40,70,${(a * .35).toFixed(2)})`; g.fillRect(0, 0, LW, LH);
      for (let r = 0; r < 3; r++) { const rr = ((t * .8 + r / 3) % 1) * LW * .7; g.fillStyle = 'rgba(255,90,120,.6)'; for (let i = 0; i < 60; i++) { const an = i / 60 * 6.283; g.fillRect(Math.round(kx + Math.cos(an) * rr), Math.round(ky + Math.sin(an) * rr * .6), 2, 2); } }
      if (t < 2.2) return true; return false;
    });
    await talk(['…KRRRAAAAOOOOOO!!', 'Who dares disturb me at the bottom of the world?', 'A tiny diver… You want a real battle? Then call the storm.', 'Darken the sun above the waves, and I will rise to face you in the Primordial Sea.'], 'KYOGRE', 'sea');
    setE('kyogre', { called: 1 }); Scene.hold = false; Scene.wake(0);
    setTimeout(() => toast('☁️ Kyogre\'s challenge: tap the sun 5 times to call the storm.', 6000), 2500);
  }
  function sunTap(e) {
    e.preventDefault(); const kyo = E('kyogre'), s = Scene.sunPos();
    if (!kyo.called) { Scene.burst(s.x / S, s.y / S, '#fff6cf', 8, 'pix'); return; } // nothing happens yet: Kyogre has not called you
    if (Boss.triesLeft('kyogre') <= 0) { toast('The sea is calm. Kyogre will answer again next week.'); return; }
    sunState.taps++; sunState.at = performance.now(); Scene.shake(2 + sunState.taps * 2); SFX.boom();
    if (sunState.taps >= 5) { sunState.taps = 0; stormCine(); }
  }
  function hideUI(v) { $('#stage').style.visibility = v ? 'hidden' : ''; $('#hud').style.visibility = v ? 'hidden' : ''; $('#ruler') && ($('#ruler').style.visibility = v ? 'hidden' : ''); }
  async function stormCine(o) {
    size(); hideUI(true); const wy = Scene.waterY() / S, k = PixSpr.get(382), drops = [];
    let bolt = null;
    await play((g, t, dt) => {
      const dark = Math.min(.72, t * .5); g.fillStyle = `rgba(6,10,24,${dark.toFixed(2)})`; g.fillRect(0, 0, LW, LH);
      const roll = Math.min(1, t / 1.4);
      for (let l = 0; l < 3; l++) for (let i = 0; i < 14; i++) { const w = 46 + (i * 23 + l * 11) % 60, cx = ((i * 83 + l * 37 + t * (10 + l * 8)) % (LW + 120)) - 60, cy = -30 + roll * (14 + l * 16 + (i % 3) * 8); const col = ['#121a28', '#1c2638', '#28344a'][l];
        g.fillStyle = col; g.fillRect(Math.round(cx), Math.round(cy), w, 14); g.fillRect(Math.round(cx + w * .15), Math.round(cy - 8), Math.round(w * .5), 8); g.fillRect(Math.round(cx + w * .45), Math.round(cy - 13), Math.round(w * .3), 6); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(Math.round(cx + w * .15), Math.round(cy - 8), Math.round(w * .5), 1); }
      if (t > .6) { for (let i = 0; i < 10; i++) drops.push({ x: Math.random() * (LW + 80), y: -6, v: 200 + Math.random() * 100 }); g.fillStyle = 'rgba(190,220,255,.6)'; for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.y += d.v * dt; d.x -= d.v * dt * .3; if (d.y > LH) { drops.splice(i, 1); continue; } g.fillRect(Math.round(d.x), Math.round(d.y), 1, 4); } }
      if ((t > .9 && !bolt && Math.random() < dt * 3) || (t > 1.9 && t < 1.95)) { bolt = { t: .3, x: LW * (.3 + Math.random() * .5), segs: Array.from({ length: 9 }, () => (Math.random() - .5) * 20) }; SFX.boom(); Scene.shake(10); }
      if (bolt) { bolt.t -= dt; let x = bolt.x; g.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) { const y0 = i * wy / 9, x2 = x + bolt.segs[i]; for (let j = 0; j < 8; j++) g.fillRect(Math.round(x + (x2 - x) * j / 8), Math.round(y0 + j * wy / 72), 2, 2); x = x2; } if (bolt.t > .2) { g.fillStyle = 'rgba(230,240,255,.35)'; g.fillRect(0, 0, LW, LH); } if (bolt.t <= 0) bolt = null; }
      // the breach
      if (t > 2.1) {
        const p = Math.min(1, (t - 2.1) / 1.1), bx = LW * .42, by = wy + k.h * 1.1 - eout(p) * k.h * 1.25;
        if (t < 2.2) { SFX.roar(.55); Scene.shake(22); }
        g.save(); g.beginPath(); g.rect(0, 0, LW, wy + 2); g.clip(); blit(g, 382, bx, by, 1.6); g.restore();
        if (Math.random() < .9) burst(bx + (Math.random() - .5) * k.w * 1.6, wy, ['#ffffff', '#cdefff', '#7ac8ff'], 6, 120, 160, 2);
        for (let i = 0; i < 5; i++) { const cxp = bx + (i - 2) * k.w * .4, hgt = Math.max(0, Math.sin(Math.min(1, p * 1.2) * Math.PI) * (30 + i % 2 * 20)); g.fillStyle = 'rgba(230,248,255,.85)'; g.fillRect(Math.round(cxp - 3), Math.round(wy - hgt), 6, Math.round(hgt)); }
        if (p > .6 && Math.sin(t * 20) > 0) { P(g, bx - k.w * .45, by - k.h * .2, '#ff3d5e', 3, 2); }
      }
      // the flood: water rises over everything
      if (t > 3.6) { const f = eout(Math.min(1, (t - 3.6) / .8)), top = LH - f * (LH + 20); for (let x = 0; x < LW; x += 2) { const yy = top + Math.sin(x * .08 + t * 8) * 4; g.fillStyle = '#1a4a8a'; g.fillRect(x, Math.round(yy), 2, LH); P(g, x, yy, '#cdefff', 2, 2); } }
      return t < 4.5;
    });
    hideUI(false); await Boss.start('kyogre', o);
  }

  // =============== GROUDON ===============
  function islandTap(e) {
    const kyo = E('kyogre'); if (!kyo.wins) return; if (Boss.triesLeft('groudon') <= 0) { toast('The island is quiet. Groudon will stir again next week.'); return; }
    e.preventDefault(); isle.taps++; Scene.shake(4 + isle.taps * 3); SFX.boom(); isle.cracks.push({ x: (Math.random() - .5) * 60, y: Math.random() * 4, dx: Math.random() < .5 ? 1 : -1, len: 8 + isle.taps * 4 });
    const sp = groSpot(); for (let i = 0; i < 10; i++) parts.push({ x: sp.x + (Math.random() - .5) * 50, y: sp.y - 8, vx: (Math.random() - .5) * 40, vy: -40 - Math.random() * 50, c: Math.random() < .5 ? '#ff7a2a' : '#8a6a4a', life: 1, d: 1, gr: 120, s: 1 });
    if (isle.taps >= 5) { isle.taps = 0; isle.cracks = []; eruptCine(); }
  }
  async function eruptCine(o) {
    size(); hideUI(true); const wy = Scene.waterY() / S, I = Scene.islandPos(), gd = PixSpr.get(383), gs = Math.min(1.6, LW * .78 / gd.w), gx = Math.max(gd.w * gs / 2 + 4, Math.min(LW - gd.w * gs / 2 - 4, I.x / S + 30)), ix = gx - 30, gTop = gd.h * gs / 2 + 8;
    await play((g, t, dt) => {
      const heat = Math.min(1, t / 1.4); g.fillStyle = `rgba(${Math.round(120 + heat * 100)},${Math.round(40 + heat * 20)},10,${(heat * .55).toFixed(2)})`; g.fillRect(0, 0, LW, LH);
      const s = Scene.sunPos(), [sx, sy] = [s.x / S, s.y / S], sr = 14 + heat * 26; g.fillStyle = 'rgba(255,240,170,.35)'; g.beginPath(); g.arc(sx, sy, sr * 1.6, 0, 7); g.fill(); g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill();
      for (let i = 0; i < 40; i++) { const x = (i * 29) % LW, y = wy - ((t * 40 + i * 13) % 60); P(g, x + Math.sin(t * 3 + i) * 3, y, 'rgba(255,255,255,.25)', 2, 2); } // steam: the sea boils away
      if (t > 1.2) { if (Math.random() < .8) burst(ix + (Math.random() - .5) * 30, wy - 18, ['#ffd24a', '#ff7a2a', '#ff3a1a', '#3a1a10'], 5, 140, 120, 2); if (t < 1.3) { SFX.boom(); Scene.shake(16); } }
      if (t > 1.9) { const p = Math.min(1, (t - 1.9) / 1.2), by = Math.max(gTop, wy + 40 - eout(p) * (gd.h * gs + 30)); if (t < 2) { SFX.roar(.45); Scene.shake(24); }
        blit(g, 383, ix + 30, by, gs); if (Math.sin(t * 12) > 0) for (let i = 0; i < 8; i++) P(g, ix + 30 + (Math.random() - .5) * gd.w * gs * .9, by + (Math.random() - .5) * gd.h * gs * .9, '#ffb03a', 2, 1); }
      if (t > 3.5) { const f = Math.min(1, (t - 3.5) / .8); for (let y = 0; y < LH; y += 2) { const off = Math.round(Math.sin(y * .3 + t * 20) * f * 14); g.fillStyle = `rgba(255,${Math.round(180 - f * 80)},${Math.round(80 - f * 60)},${(f * .9).toFixed(2)})`; g.fillRect(off, y, LW, 2); } }
      return t < 4.4;
    });
    hideUI(false); await Boss.start('groudon', o);
  }

  // =============== RAYQUAZA ===============
  rayBtn.addEventListener('click', e => { e.stopPropagation(); if (!ray.on) return; const r = ray.on; ray.on = null; dbg.ray = 0; showRayBtn(false); skyPillarCine(r); });
  async function skyPillarCine(r, o) {
    size(); hideUI(true); SFX.roar(1.3); const clouds = Array.from({ length: 30 }, () => ({ x: Math.random() * LW, y: Math.random() * LH, w: 20 + Math.random() * 40 }));
    await play((g, t, dt) => {
      if (t < .9) { const p = t / .9, sc = .7 + p * 3; g.fillStyle = `rgba(255,255,255,${(p * .2).toFixed(2)})`; g.fillRect(0, 0, LW, LH); blit(g, 384, r.x + (LW / 2 - r.x) * p, r.y + (LH / 2 - r.y) * p, sc, r.dir > 0); for (let i = 0; i < 6; i++) burst(LW / 2, LH / 2, ['#7dff6e', '#d8ffe0'], 1, 200, 0, 2); return true; }
      const p = Math.min(1, (t - .9) / 2.4), top = [Math.round(120 - p * 115), Math.round(200 - p * 190), Math.round(255 - p * 215)];
      g.fillStyle = `rgb(${top.join(',')})`; g.fillRect(0, 0, LW, LH);
      if (p > .5) for (let i = 0; i < 80; i++) P(g, (i * 97) % LW, (i * 53) % LH, `rgba(255,255,255,${((p - .5) * 2).toFixed(2)})`);
      for (const c of clouds) { c.y += dt * (260 - p * 200); if (c.y > LH + 10) { c.y = -10; c.x = Math.random() * LW; } g.fillStyle = `rgba(255,255,255,${(.8 - p * .6).toFixed(2)})`; g.fillRect(Math.round(c.x), Math.round(c.y), Math.round(c.w), 6); }
      if (p > .55) { const q = eout((p - .55) / .45), tx = LW / 2, ty = LH * (1.2 - q * .55), w = 70; g.fillStyle = '#4a4560'; g.fillRect(Math.round(tx - w / 2), Math.round(ty), w, LH); g.fillStyle = '#6a6584'; g.fillRect(Math.round(tx - w / 2 - 6), Math.round(ty), w + 12, 6); for (let y = ty + 10; y < LH; y += 8) for (let x = -w / 2; x < w / 2; x += 10) P(g, tx + x + ((y / 8) % 2) * 5, y, '#3a3550', 1, 6); }
      for (let i = 0; i < 24; i++) { const x = (i * 53) % LW, y = (t * (300 + i * 9) + i * 37) % LH; P(g, x, y, 'rgba(230,255,240,.35)', 1, 10); }
      if (p < .7) { const ry = LH * (.35 - p * .5) + Math.sin(t * 4) * 4; for (let i = 1; i < 18; i++) P(g, LW / 2 + Math.sin(t * 4 - i * .4) * 10, ry + i * 5, `rgba(120,255,160,${(.7 - i * .035).toFixed(2)})`, 4, 4); blit(g, 384, LW / 2 + Math.sin(t * 4) * 10, ry, 1.1, false); }
      const me = (itemOf('partner', Shop.equipped('partner')) || { mon: 129 }).mon; blit(g, me, LW / 2, LH * .78 + Math.sin(t * 6) * 2, .7, false); P(g, LW / 2 - 1, LH * .78 + 14, 'rgba(255,255,255,.6)', 2, 20);
      return t < 3.6;
    });
    hideUI(false); await Boss.start('rayquaza', o);
  }

  function afterBattle(key, won) {
    if (won) try { Stats.unlock('legend1'); } catch (e) {}
    Wipe.reveal('home');
    const w = E(key).wins || 0;
    if (won && key === 'kyogre' && w === 1) setTimeout(() => toast(groSpot().mode === 'head' ? '🌋 Something huge is rising from the sea… (tap it 5 times)' : '🌋 The island near the lighthouse is trembling… (tap it 5 times)', 6500), 1800);
    if (won && key === 'groudon' && w === 1) setTimeout(() => toast('🐉 A green shadow streaks across the sky now and then… catch it.', 6500), 1800);
    if (won && key === 'rayquaza' && w === 1) setTimeout(() => toast('🌌 Sea, land and sky are at peace. You conquered the weather trio!', 6500), 1800);
    if (key === 'rayquaza') ray.next = performance.now() + 60000;
    if (key === 'hoopa') { Scene.hideAvatar(false); setTimeout(() => toast(won ? (w === 1 ? '💍 You got your partner back AND caught Hoopa!' : '💍 You beat Hoopa through all five rings again.') : '💍 Hoopa tossed your partner back. It\'ll be back tomorrow…', 6000), 1800); }
    if (key === 'deoxys') setTimeout(() => toast(won ? (w === 1 ? '☄️ Deoxys joined you as a partner!' : '☄️ You out-named Deoxys again.') : '☄️ Deoxys flew back into space. Watch the sky tomorrow.', 6000), 1800);
    if (key === 'darkrai' && won) setTimeout(() => toast(w === 1 ? '🌑 You woke up. Darkrai and the New Moon ocean are yours.' : '🌑 You beat the nightmare again.', 6000), 1800);
    if (key === 'darkrai' && !won) setTimeout(() => toast('🌑 You woke up in a cold sweat. Darkrai will drift by again another night.', 6000), 1800);
  }

  // =============== MAGIKARP → GYARADOS ===============
  function karpTap(e) {
    const a = Scene.avatarPos(); if (a.id !== 129) return; e.preventDefault();
    const now = performance.now(); if (now - karp.at > 3000) karp.taps = 0; karp.at = now; karp.taps++;
    Scene.splash(); SFX.splash(); Scene.burst(a.x / S, a.y / S, '#cdefff', 6, 'pix');
    if (karp.taps === 5) toast('Magikarp is getting… agitated?', 1800);
    if (karp.taps >= 10) { karp.taps = 0; gyaradosRampage(); }
  }
  async function gyaradosRampage() {
    Scene.evolve(); SFX.gem(); await new Promise(r => setTimeout(r, 3500));
    size(); hideUI(true); SFX.roar(.7); Scene.hideAvatar(true);
    const wy = Scene.waterY() / S, a = Scene.avatarPos(), sx = a.x / S, sy = a.y / S;
    const fx = LW * .5, fy = Math.min(wy - 30, Math.max(PixSpr.get(130).h * .7 + 4, wy * .45));                     // where it hovers to fire
    const hit = [LW * .3, wy + 8];                              // where the beam slams the sea
    let roared = false, boomed = false, flashed = false, dove = false;
    await play((g, t, dt) => {
      let x, y, flip = true, id = 130, sc = 1.35;
      if (t < .9) { const u = eout(t / .9); x = sx; y = sy - u * (sy - (wy - 40)); if (!roared && t > .1) { roared = true; Scene.splash(); burst(sx, wy, ['#ffffff', '#cdefff'], 30, 160, 260, 2); } }
      else if (t < 1.9) { const u = eio((t - .9) / 1); x = sx + (fx - sx) * u; y = wy - 40 + (fy - (wy - 40)) * u - Math.sin(u * Math.PI) * 30; flip = fx < sx ? false : true; }
      else if (t < 3.3) { x = fx + Math.sin(t * 9) * 2; y = fy + Math.sin(t * 6) * 3; flip = false;
        const k = t - 1.9, charge = Math.min(1, k / .45);
        if (k < .45) { for (let i = 0; i < 6; i++) { const an = Math.random() * 6.28, rr = 40 * (1 - charge) + 6; P(g, x - 22 + Math.cos(an) * rr, y + 4 + Math.sin(an) * rr, '#ffe38a', 2, 2); } }
        else { if (!boomed) { boomed = true; SFX.boom(); Scene.shake(14); }
          const mx = x - 22, my = y + 4, w = 7 + Math.sin(t * 40) * 2; g.save(); g.globalCompositeOperation = 'lighter';
          const ang = Math.atan2(hit[1] - my, hit[0] - mx), len = Math.hypot(hit[0] - mx, hit[1] - my); g.translate(mx, my); g.rotate(ang);
          g.fillStyle = 'rgba(255,170,60,.55)'; g.fillRect(0, -w, len, w * 2); g.fillStyle = 'rgba(255,235,150,.9)'; g.fillRect(0, -w * .55, len, w * 1.1); g.fillStyle = '#ffffff'; g.fillRect(0, -1, len, 2); g.restore();
          g.fillStyle = 'rgba(255,240,200,.9)'; g.beginPath(); g.arc(hit[0], hit[1], 10 + Math.random() * 6, 0, 7); g.fill();
          if (Math.random() < .7) burst(hit[0] + (Math.random() - .5) * 20, hit[1], ['#ffffff', '#cdefff', '#ffd24a'], 10, 120, 260, 2);
          if (Math.random() < .25) Scene.shake(6);
          g.fillStyle = `rgba(255,220,140,${(.12 + Math.random() * .06).toFixed(2)})`; g.fillRect(0, 0, LW, LH); }
      }
      else if (t < 4.1) { x = fx; y = fy; flip = false; const k = (t - 3.3) / .8;
        if (!flashed) { flashed = true; SFX.roar(.6); Scene.shake(18); burst(x, y, ['#ffffff', '#ff6a8a', '#7ad0ff'], 60, 220, 0, 2); }
        id = k < .25 ? 130 : 2050; sc = 1.35 + Math.sin(k * Math.PI) * .25;
        g.strokeStyle = `rgba(255,255,255,${(1 - k).toFixed(2)})`; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 20 + k * 120, 0, 7); g.stroke();
        if (k < .2) { g.fillStyle = `rgba(255,255,255,${(.8 - k * 4).toFixed(2)})`; g.fillRect(0, 0, LW, LH); } }
      else { const k = Math.min(1, (t - 4.1) / .9); id = 2050; flip = false; x = fx - k * LW * .25; y = fy + ein(k) * (wy + 40 - fy);
        if (!dove && y > wy) { dove = true; SFX.splash(); Scene.shake(10); burst(x, wy, ['#ffffff', '#cdefff'], 50, 200, 320, 2); } }
      if (t > .9 && t < 1.9) for (let i = 1; i < 8; i++) P(g, x + (flip ? -1 : 1) * i * 6, y + Math.sin(t * 8 + i) * 3, 'rgba(255,255,255,.35)', 3, 3);
      if (t < 5) blit(g, id, x, y, sc, flip);
      return t < 5.4;
    });
    hideUI(false); Scene.resetAvatar();
    const k = E('karp'); if (!k.paid) { setE('karp', { paid: today() }); addPearls(50, 'Gyarados calmed down and left a gift'); } else if (k.paid !== today()) { setE('karp', { paid: today() }); addPearls(10, 'Gyarados left a little something'); } else toast('Gyarados splashed back into the sea.', 2400);
  }

  // =============== LAPRAS RIDE ===============
  async function laprasRide(e) {
    e.preventDefault(); size(); hideUI(true); SFX.chime();
    const me = (itemOf('partner', Shop.equipped('partner')) || { mon: 129 }).mon, song = [0, 4, 7, 12, 11, 7, 4, 5, 9, 12, 16, 14, 12];
    let note = 0, nextNote = .6, nextStar = 0, wishes = 0, lugiaCry = false, mantSplash = 0, lug = null, gold = null, lugHit = false, jiraHit = false, hitAt = null; const wishOpen = E('jirachi').week !== Boss.weekKey(); const notes = [], stars = [], glints = []; dbg.rideStars = stars; dbg.lug = dbg.gold = null;
    const D = 22, HZ = () => LH * .62;
    // tap a shooting star to make a wish (+1 pearl each, up to 5 a ride)
    const onTap = ev => { if (ev.target === rideBtn || hitAt != null) return; const x = ev.clientX / S, y = ev.clientY / S;
      if (gold && !gold.dead && Math.hypot(x - gold.x, y - gold.y) < 30) { gold.dead = 1; jiraHit = true; SFX.gem(); SFX.chime(); burst(gold.x, gold.y, ['#ffe14a', '#ffffff', '#fff6b0'], 60, 160, 0, 2); return; }
      if (lug && Math.hypot(x - lug.x, y - lug.y) < 38) { lugHit = true; SFX.roar(.5); Scene.shake(10); burst(lug.x, lug.y, ['#e8f2ff', '#9ad0ff'], 40, 140, 0, 2); return; }
      for (const st of stars) if (!st.got && Math.hypot(x - st.x, y - st.y) < 22) { st.got = 1; if (wishes < 5) { wishes++; SFX.gem(); burst(st.x, st.y, ['#ffffff', '#fff2a0', '#a0e8ff'], 24, 90, 30, 2); } else { SFX.chime(); burst(st.x, st.y, ['#ffffff'], 10, 60, 30); } return; } };
    addEventListener('pointerdown', onTap, true);
    await play((g, t, dt) => {
      const p = Math.min(1, t / D), hz = HZ();
      const night = Math.max(0, Math.min(1, (p - .3) / .22)) * (1 - Math.max(0, (p - .86) / .14)), dawn = Math.max(0, (p - .86) / .14), dusk = Math.max(0, Math.min(1, p / .3));
      // sky: golden sunset -> violet dusk -> night -> pink dawn
      const top = [Math.round(60 - night * 52 + dawn * 70 + (1 - dusk) * 40), Math.round(60 - night * 50 + dawn * 60 + (1 - dusk) * 50), Math.round(120 - night * 90 + dawn * 80)];
      const bot = [Math.round(255 - night * 225 + dawn * 0), Math.round(150 - dusk * 30 - night * 110 + dawn * 60), Math.round(90 + dusk * 30 - night * 70 + dawn * 70)];
      for (let y = 0; y < hz; y++) { const f = y / hz; g.fillStyle = `rgb(${top.map((c, i) => Math.round(c + (bot[i] - c) * f)).join(',')})`; g.fillRect(0, y, LW, 1); }
      const sunY = hz * (.35 + p * 2.2); if (sunY < hz) { g.fillStyle = 'rgba(255,200,120,.35)'; g.beginPath(); g.arc(LW * .72, sunY, 26, 0, 7); g.fill(); g.fillStyle = '#ffdb8a'; g.beginPath(); g.arc(LW * .72, sunY, 16, 0, 7); g.fill(); }
      if (dawn > 0) { const dy = hz - dawn * hz * .3; g.fillStyle = `rgba(255,210,150,${(dawn * .5).toFixed(2)})`; g.beginPath(); g.arc(LW * .3, dy, 30, 0, 7); g.fill(); g.fillStyle = '#ffe6a8'; g.beginPath(); g.arc(LW * .3, dy, 16, 0, 7); g.fill(); }
      if (night > 0) {
        for (let i = 0; i < 110; i++) P(g, (i * 97) % LW, (i * 41) % (hz * .9), `rgba(255,255,255,${(night * (.3 + .7 * Math.abs(Math.sin(t * .8 + i)))).toFixed(2)})`);
        for (let r = 0; r < 3; r++) for (let x = 0; x < LW; x += 2) P(g, x, hz * (.14 + r * .07) + Math.sin(x * .035 + t * .5 + r) * 10, `rgba(${r === 1 ? '120,255,170' : '160,120,255'},${(night * .4).toFixed(2)})`, 2, 3 + r);
        const mx = LW * .2, my = hz * .25; g.fillStyle = `rgba(245,240,220,${night.toFixed(2)})`; g.beginPath(); g.arc(mx, my, 12, 0, 7); g.fill();
        // Lugia glides across the moon, once
        lug = null; if (p > .58 && p < .74) { const q = (p - .58) / .16, lx = LW * (1.1 - q * 1.3), ly = my - 6 + Math.sin(q * 6) * 4; lug = { x: lx, y: ly }; blit(g, 249, lx, ly, .8, false, night * .9, 'rgba(8,10,30,.92)'); if (!lugiaCry && q > .3) { lugiaCry = true; SFX.roar(.25); } }
        // shooting stars to wish on
        if (p > .4 && p < .86 && t > nextStar) { nextStar = t + 1.2 + Math.random() * 1.4; stars.push({ x: LW * (.25 + Math.random() * .65), y: hz * (.18 + Math.random() * .25), vx: -150 - Math.random() * 80, vy: 50 + Math.random() * 30, life: 1.1 }); }
      }
      // Jirachi's golden star (once a week)
      if (wishOpen && !gold && p > .5 && p < .7) gold = { x: LW * .9, y: hz * .32, vx: -LW / 7.5, vy: hz * .035 };
      if (gold && !gold.dead) { gold.x += gold.vx * dt; gold.y += gold.vy * dt; if (gold.x < -20) gold.dead = 1;
        for (let j = 0; j < 26; j++) P(g, gold.x - gold.vx * j * .012, gold.y - gold.vy * j * .012, `rgba(255,${210 + (j % 3) * 15},80,${(1 - j / 26).toFixed(2)})`, j < 3 ? 4 : 2, j < 3 ? 4 : 2);
        g.fillStyle = 'rgba(255,220,90,.3)'; g.beginPath(); g.arc(gold.x, gold.y, 12 + Math.sin(t * 14) * 2, 0, 7); g.fill();
        g.fillStyle = '#ffe14a'; g.beginPath(); for (let k = 0; k < 10; k++) { const an = -Math.PI / 2 + k * Math.PI / 5 + t * 2, rr = k % 2 ? 3 : 7.5; g.lineTo(gold.x + Math.cos(an) * rr, gold.y + Math.sin(an) * rr); } g.fill(); P(g, gold.x - 1, gold.y - 1, '#ffffff', 2, 2); }
      for (let i = stars.length - 1; i >= 0; i--) { const st = stars[i]; st.life -= dt; st.x += st.vx * dt; st.y += st.vy * dt; if (st.life <= 0 || st.got) { stars.splice(i, 1); continue; } g.fillStyle = 'rgba(255,250,200,.25)'; g.beginPath(); g.arc(st.x, st.y, 7 + Math.sin(t * 20) * 1.5, 0, 7); g.fill(); for (let j = 0; j < 18; j++) P(g, st.x - st.vx * j * .01, st.y - st.vy * j * .01, `rgba(255,255,230,${(1 - j / 18).toFixed(2)})`, j < 2 ? 4 : j < 8 ? 3 : 2, j < 2 ? 4 : j < 8 ? 2 : 1); P(g, st.x - 6, st.y, '#ffffff', 13, 1); P(g, st.x, st.y - 6, '#ffffff', 1, 13); }
      // the home island with its lighthouse drifts away behind you
      if (p < .4) { const ix = LW * (.86 + p * 1.1), a = 1 - p / .4; g.fillStyle = `rgba(30,24,40,${(.85 * a).toFixed(2)})`; g.beginPath(); g.ellipse(ix, hz, 40, 7, 0, Math.PI, 0); g.fill(); g.fillRect(Math.round(ix - 4), Math.round(hz - 30), 6, 24); if (Math.sin(t * 3) > 0) { g.fillStyle = `rgba(255,240,170,${(a * .9).toFixed(2)})`; g.fillRect(Math.round(ix - 30), Math.round(hz - 31), 26, 3); } }
      for (let i = 0; i < 4; i++) { const x = ((i * 160 - t * 6) % (LW + 200)) + LW - 100, h = 14 + (i * 9) % 18; g.fillStyle = `rgba(${Math.round(40 - night * 25)},${Math.round(36 - night * 20)},${Math.round(60 - night * 25)},.8)`; g.beginPath(); g.moveTo(x - 50, hz); g.lineTo(x, hz - h); g.lineTo(x + 60, hz); g.fill(); }
      // Wingull flock in a V
      if (p < .34) for (let i = 0; i < 5; i++) { const wx = LW * 1.1 - ((t * 34) % (LW * 1.4)) + Math.abs(i - 2) * 14, wy = hz * .28 + Math.abs(i - 2) * 7 + Math.sin(t * 5 + i) * 2; blit(g, 278, wx, wy, .4, false, 1 - night); }
      // the sea
      for (let y = Math.round(hz); y < LH; y++) { const f = (y - hz) / (LH - hz); g.fillStyle = `rgb(${Math.round(30 + 70 * (1 - night) * (1 - f) * (1 - dawn * .3) + dawn * 30)},${Math.round(60 + 50 * (1 - night) - f * 10)},${Math.round(110 + 40 * (1 - night) - f * 30)})`; g.fillRect(0, y, LW, 1); for (let x = (y * 13) % 11; x < LW; x += 11) if (Math.sin(x * .1 + t * (2 + f * 3) + y) > .8) P(g, x, y, night > .5 ? 'rgba(170,200,255,.45)' : 'rgba(255,220,160,.6)', 4, 1); }
      // moon / sun path shimmer
      if (night > .2) for (let y = Math.round(hz) + 2; y < LH; y += 3) P(g, LW * .2 + Math.sin(y * .7 + t * 3) * (y - hz) * .15 - 6, y, `rgba(240,235,210,${(night * .35).toFixed(2)})`, 12, 1);
      // glowing Chinchou and Lanturn under the surface at dusk and night
      if (night > .1) for (let i = 0; i < 5; i++) { const gx = ((i * 113 - t * 14) % (LW + 60) + LW + 60) % (LW + 60) - 30, gy = hz + 18 + (i % 3) * 16 + Math.sin(t * 1.3 + i) * 3, glow = .5 + .5 * Math.sin(t * 3 + i * 2);
        g.fillStyle = `rgba(255,240,140,${(night * glow * .25).toFixed(2)})`; g.beginPath(); g.arc(gx, gy - 6, 10, 0, 7); g.fill(); blit(g, i % 2 ? 170 : 171, gx, gy, .45, i % 2 === 0, night * .75); P(g, gx - 4, gy - 9, `rgba(255,250,180,${(night * glow).toFixed(2)})`, 2, 2); }
      // Staryu glinting on the water like fallen stars
      if (night > .4 && Math.random() < dt * 2) glints.push({ x: Math.random() * LW, y: hz + 4 + Math.random() * (LH - hz) * .5, t: 0 });
      for (let i = glints.length - 1; i >= 0; i--) { const gl = glints[i]; gl.t += dt; if (gl.t > 1.2) { glints.splice(i, 1); continue; } const a = Math.sin(gl.t / 1.2 * Math.PI); P(g, gl.x - 3, gl.y, `rgba(255,230,140,${a.toFixed(2)})`, 7, 1); P(g, gl.x, gl.y - 3, `rgba(255,230,140,${a.toFixed(2)})`, 1, 7); }
      // Lapras, you, wake and reflection
      const lx = LW * .38 + Math.sin(t * .5) * 10, ly = LH * .66 + Math.sin(t * 1.6) * 2;
      for (let i = 0; i < 4; i++) P(g, lx - 30 - i * 8 - ((t * 40) % 8), ly + 6, 'rgba(255,255,255,.6)', 6, 1);
      g.save(); g.translate(0, (ly + 4) * 2); g.scale(1, -1); blit(g, 131, lx, ly - 10, 1.1, true, .18); g.restore();
      blit(g, 131, lx, ly - 10, 1.1, true); blit(g, me, lx - 12, ly - 26 + Math.sin(t * 1.6 + .6) * 1.5, .5, true);
      // Mantine leaps right over Lapras
      if (p > .1 && p < .2) { const q = (p - .1) / .1, mx2 = LW * .75 - q * LW * .6, my2 = hz + 6 - Math.sin(q * Math.PI) * 60; blit(g, 226, mx2, my2, .7, false, 1, null); if (q < .08 && mantSplash < 1) { mantSplash = 1; burst(mx2, hz + 6, ['#ffffff', '#cdefff'], 18, 90, 160); SFX.splash(); } if (q > .92 && mantSplash < 2) { mantSplash = 2; burst(mx2, hz + 6, ['#ffffff', '#cdefff'], 18, 90, 160); SFX.splash(); } }
      // Wailmer spout
      if (p > .22 && p < .32) blit(g, 320, LW * .8 - (p - .22) * 200, hz + 4, .8, false);
      if (p > .25 && p < .27 && Math.random() < .5) burst(LW * .8 - (p - .22) * 200, hz - 2, ['#dff8ff'], 6, 80, 140);
      if (night > .5 && Math.random() < dt * .3) parts.push({ x: Math.random() * LW, y: 0, vx: -120, vy: 60, c: '#ffffff', life: 1, d: 1.5, gr: 0, s: 1 });
      // Lapras' song
      if (t > nextNote && p < .95) { nextNote = t + .55; SFX.note(song[note % song.length]); note++; notes.push({ x: lx + 10, y: ly - 40, t: 0, c: ['#ff9ad0', '#9ae6ff', '#ffe38a'][note % 3] }); }
      for (let i = notes.length - 1; i >= 0; i--) { const n = notes[i]; n.t += dt; n.y -= dt * 18; n.x += Math.sin(n.t * 4) * .4; if (n.t > 2.5) { notes.splice(i, 1); continue; } P(g, n.x, n.y, n.c, 2, 2); P(g, n.x + 2, n.y - 5, n.c, 1, 6); P(g, n.x + 2, n.y - 5, n.c, 3, 1); }
      // wish counter
      if (p > .4 && p < .9) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(6, LH - 16, 58, 11); for (let i = 0; i < 5; i++) P(g, 10 + i * 10, LH - 12, i < wishes ? '#fff2a0' : 'rgba(255,255,255,.25)', 5, 4); if (p < .5 && !wishes) { g.fillStyle = `rgba(255,255,255,${(.6 + .4 * Math.sin(t * 4)).toFixed(2)})`; g.font = '8px "Pixelify Sans", monospace'; g.fillText('tap shooting stars to wish', 68, LH - 7); } }
      if (t > D - .6) { g.fillStyle = `rgba(255,255,255,${((t - (D - .6)) / .6).toFixed(2)})`; g.fillRect(0, 0, LW, LH); }
      dbg.lug = lug; dbg.gold = gold && !gold.dead ? gold : null;
      if ((lugHit || jiraHit) && hitAt == null) hitAt = t;
      if (hitAt != null) { const k = Math.min(1, (t - hitAt) / .7); g.fillStyle = lugHit ? `rgba(8,14,30,${k.toFixed(2)})` : `rgba(255,246,200,${k.toFixed(2)})`; g.fillRect(0, 0, LW, LH); return k < 1; }
      return t < D && !rideSkip;
    });
    removeEventListener('pointerdown', onTap, true);
    rideSkip = false; rideBtn.hidden = true; if (!lugHit && !jiraHit) { hideUI(false); Wipe.reveal('home'); }
    const l = E('lapras'); let base = 0, why = '';
    if (!l.first) { setE('lapras', { first: 1, day: today() }); base = 30; why = 'Lapras sang you across the sea'; } else if (l.day !== today()) { setE('lapras', { day: today() }); base = 5; why = 'A peaceful ride with Lapras'; }
    if (wishes) { if (E('lapras').wishDay === today()) wishes = 0; else setE('lapras', { wishDay: today() }); }
    const tot = base + wishes; if (tot) addPearls(tot, wishes ? `${why || 'Your wishes came true'}${why ? ` · ${wishes} wish${wishes > 1 ? 'es' : ''}` : ''}` : why);
    if (lugHit) await whirlCine(); else if (jiraHit) await jirachiWish();
  }
  let rideSkip = false; const rideBtn = document.createElement('button'); rideBtn.className = 'ghost eggskip'; rideBtn.textContent = 'End ride'; rideBtn.hidden = true; document.body.appendChild(rideBtn);
  rideBtn.onclick = () => { rideSkip = true; };
  const _ride = laprasRide; // show the skip button during the ride
  async function laprasRideWrapped(e) { rideBtn.hidden = false; await _ride(e); }

  // =============== MISSINGNO. ===============
  document.addEventListener('input', e => { if (e.target && e.target.id === 'dexQ' && e.target.value.toUpperCase().replace(/[^A-Z]/g, '') === 'MISSINGNO') missingNo(e.target); });
  async function missingNo(inp) {
    inp.blur(); size(); document.body.classList.add('glitch'); SFX.wrong(); const cols = ['#ff00ff', '#00ffff', '#ffff00', '#000000', '#ffffff', '#ff3a3a'];
    await play((g, t) => {
      for (let i = 0; i < 40; i++) { g.fillStyle = cols[(i + Math.floor(t * 30)) % cols.length]; g.globalAlpha = .35; g.fillRect(Math.random() * LW, Math.random() * LH, Math.random() * 40, Math.random() * 6 + 1); } g.globalAlpha = 1;
      if (t > .8) { // MissingNo. itself: a backwards L of scrambled tiles
        const cx = LW / 2, cy = LH / 2, s = 6;
        for (let y = 0; y < 9; y++) for (let x = 0; x < 6; x++) { if (x > 2 && y < 5) continue; const r = Math.sin(x * 12.9 + y * 78.2 + Math.floor(t * 8)) * 43758.5; g.fillStyle = ['#3a3a3a', '#cfcfcf', '#7a7a7a', '#ffffff', '#1a1a1a'][Math.abs(Math.floor(r)) % 5]; g.fillRect(Math.round(cx - 18 + x * s), Math.round(cy - 27 + y * s), s, s); }
      }
      if (Math.random() < .2) { Scene.shake(6); SFX.tick(); }
      return t < 2.6;
    });
    document.body.classList.remove('glitch');
    await talk(['Wild MISSINGNO. appeared!', 'MISSINGNO. used ?????!', 'Your pearl count went haywire! ×255'], '', 'glitch');
    const m = E('missingno'); if (!m.paid) { setE('missingno', { paid: 1 }); addPearls(255, 'MISSINGNO. duplicated your pearls'); } else toast('MISSINGNO. glitched back into the void.', 2400);
    try { Dex.open(); } catch (e) {}
  }

  // =============== MEW: a few surprise sightings a day ===============
  const dbg = { night: false };
  function maybeMew(force) {
    const m = E('mew'), n = m.day === today() ? m.n || 0 : 0; if ((n >= 3 && force !== 'admin') || mew || (!force && Math.random() > .22)) return;
    const x = innerWidth * (Math.random() < .5 ? .06 + Math.random() * .12 : .82 + Math.random() * .1), y = innerHeight * (.25 + Math.random() * .5);
    mewBtn.innerHTML = PixSpr.img(151, 'mewimg'); mewBtn.hidden = false; mew = { x, y, t: performance.now() }; placeBtn(mewBtn, x, y, 34); mewBtn.classList.remove('caught'); mewBtn.classList.add('in');
    clearTimeout(maybeMew.t); maybeMew.t = setTimeout(() => { mewBtn.hidden = true; mew = null; }, 4600);
  }
  mewBtn.addEventListener('click', e => {
    e.stopPropagation(); if (!mew) return; clearTimeout(maybeMew.t); mew = null; mewBtn.classList.add('caught'); SFX.gem();
    Scene.burst(e.clientX / Scene.S, e.clientY / Scene.S, '#ff9ad0', 40, 'conf'); setTimeout(() => { mewBtn.hidden = true; }, 600);
    const m = E('mew'), n = (m.day === today() ? m.n || 0 : 0) + 1; setE('mew', { day: today(), n, total: (m.total || 0) + 1 }); addPearls(10, `You found Mew! (${n}/3 today)`);
  });
  // hook: each new dive prompt is a chance for Mew to peek in
  let lastIdx = -1;
  setInterval(() => { if (G && G.phase === 'answer' && G.idx !== lastIdx) { lastIdx = G.idx; maybeMew(); } if (!G) lastIdx = -1; }, 700);

  // =============== DARKRAI ===============
  darkBtn.addEventListener('click', async e => {
    e.stopPropagation(); if (!darkrai) return; darkBtn.hidden = true; if (dbg.night === 'force') dbg.night = false;
    const dx = darkrai.x, dy = darkrai.y; darkrai = null; setE('darkrai', { night: today() });
    darkraiCine(dx, dy);
  });
  async function darkraiCine(dx, dy, o) {
    size(); hideUI(true); SFX.roar(.4); if (dx == null) { dx = LW * .3; dy = LH * .6; }
    let talking = true;
    const done = play((g, t) => {
      const r = eout(Math.min(1, t / 1.6)) * Math.hypot(LW, LH);
      for (let i = 0; i < 80; i++) { const a = i / 80 * 6.283 + t, rr = r * (.7 + .3 * Math.sin(i * 3 + t * 4)); g.fillStyle = '#05000a'; g.beginPath(); g.arc(dx + Math.cos(a) * rr * .5, dy + Math.sin(a) * rr * .5, 12 + rr * .2, 0, 7); g.fill(); }
      if (t > 1.6) { g.fillStyle = '#05000a'; g.fillRect(0, 0, LW, LH);
        for (let i = 0; i < 7; i++) { const ex = LW * (.08 + i * .14) + Math.sin(t * 2 + i) * 6, ey = LH * (.2 + (i % 3) * .25); if (Math.sin(t * 5 + i * 2) > .3) { P(g, ex, ey, '#ff2a4a', 3, 2); P(g, ex + 8, ey, '#ff2a4a', 3, 2); } }
        if (t > 2.4) { const a2 = Math.min(1, (t - 2.4) / .6), sc = Math.min(1.6, 1.2 + (t - 2.4) * .3); blit(g, 491, LW / 2, LH * .45 + Math.sin(t * 1.5) * 4, sc, false, a2 * .95);
          for (let i = 0; i < 16; i++) { const an = t * 1.3 + i * .4, rr = 46 + Math.sin(t * 2 + i) * 6; P(g, LW / 2 + Math.cos(an) * rr, LH * .45 + Math.sin(an) * rr * .7, 'rgba(120,60,200,.6)', 3, 3); }
          if (Math.sin(t * 2.6) > .3) P(g, LW / 2 - 8, LH * .45 - 36, '#4dd2ff', 3, 1); }
        if (Math.random() < .08) SFX.tick(); }
      if (!talking) { const k = Math.min(1, (t - (done.endAt || (done.endAt = t))) / .5); g.fillStyle = `rgba(0,0,0,${k.toFixed(2)})`; g.fillRect(0, 0, LW, LH); return k < 1; }
      return true;
    });
    await new Promise(r => setTimeout(r, 2900));
    await talk(['…You can\'t wake up.', 'You drifted into my nightmare, little diver.', 'Only someone who can face pure darkness gets to wake up.', 'Name the dark. Quickly. Or sleep here forever.'], 'DARKRAI', 'night');
    talking = false; await done; hideUI(false); await Boss.start('darkrai', o);
  }

  // =============== LUGIA (tap it crossing the moon during the Lapras ride) ===============
  async function whirlCine(o) {
    size(); hideUI(true); SFX.whoosh(); let roared = false, rose = false;
    await play((g, t, dt) => {
      const hz = LH * .55, cx = LW / 2, cy = hz + (LH - hz) * .45, spin = t * (1.2 + t * .5);
      for (let y = 0; y < hz; y++) { const f = y / hz; g.fillStyle = `rgb(${Math.round(6 + f * 20)},${Math.round(10 + f * 26)},${Math.round(24 + f * 40)})`; g.fillRect(0, y, LW, 1); }
      for (let i = 0; i < 60; i++) P(g, (i * 97) % LW, (i * 41) % (hz * .8), `rgba(255,255,255,${(.2 + .5 * Math.abs(Math.sin(t + i))).toFixed(2)})`);
      if (Math.sin(t * 3.3) > .96) { g.fillStyle = 'rgba(220,235,255,.45)'; g.fillRect(0, 0, LW, hz); }
      for (let y = Math.round(hz); y < LH; y++) { const f = (y - hz) / (LH - hz); g.fillStyle = `rgb(${Math.round(10 + f * 6)},${Math.round(34 + f * 18)},${Math.round(66 + f * 26)})`; g.fillRect(0, y, LW, 1); }
      const grow = Math.min(1, t / 1.6);
      for (let arm = 0; arm < 5; arm++) for (let k = 0; k < 160 * grow; k++) { const r = 3 + k * 1.7, an = spin * 2 + arm * 1.2566 + k * .085, x = cx + Math.cos(an) * r * 2, y = cy + Math.sin(an) * r * .45; if (y < hz) continue; P(g, x, y, k % 7 < 3 ? 'rgba(210,235,255,.7)' : 'rgba(70,130,190,.6)', 3, 1); }
      g.fillStyle = '#02080f'; g.beginPath(); g.ellipse(cx, cy, 10 + grow * 18, 3 + grow * 4, 0, 0, 7); g.fill();
      if (t > 1.6 && !roared) { roared = true; SFX.roar(.6); Scene.shake(16); }
      if (t > 1.6) { const k = eout(Math.min(1, (t - 1.6) / 1.6)), y = cy - k * (cy - hz * .55); g.save(); g.beginPath(); g.rect(0, 0, LW, cy + 2); g.clip(); blit(g, 249, cx, y, 1.3 + k * .3, false); g.restore();
        if (!rose && k > .9) { rose = true; burst(cx, cy, ['#ffffff', '#cdefff', '#9ad0ff'], 80, 220, 260, 2); SFX.splash(); }
        for (let i = 0; i < 4; i++) P(g, cx - 40 + i * 26 + Math.sin(t * 9 + i) * 3, cy - (t - 1.6) * 60 * (1 + i % 2), 'rgba(220,240,255,.6)', 3, 8); }
      if (t > 3.9) { g.fillStyle = `rgba(230,240,255,${Math.min(1, (t - 3.9) / .5).toFixed(2)})`; g.fillRect(0, 0, LW, LH); }
      return t < 4.4;
    });
    hideUI(false); await Boss.start('lugia', o);
  }

  // =============== JIRACHI (tap the golden shooting star during the Lapras ride) ===============
  function choose(title, opts, who = 'JIRACHI', theme = 'wish') {
    return new Promise(res => {
      box.className = 'egg-' + theme; veil.hidden = false;
      box.innerHTML = `<b>${esc(who)}</b><p>${esc(title)}</p><div class="eggopts">${opts.map((o, i) => `<button class="eggopt" data-i="${i}">${o.icon ? PixEmo.html ? PixEmo.html(o.icon) : '' : ''}<span>${esc(o.label)}</span><small>${esc(o.sub || '')}</small></button>`).join('')}</div>`;
      const stop = ev => ev.stopPropagation(); veil.addEventListener('pointerdown', stop, true);
      box.querySelectorAll('.eggopt').forEach(b => b.onclick = ev => { ev.stopPropagation(); veil.removeEventListener('pointerdown', stop, true); veil.hidden = true; res(+b.dataset.i); });
    });
  }
  async function jirachiWish() {
    size(); hideUI(true); SFX.chime(); let landed = false, granted = false, wishT = 0;
    const own = (k, id) => Shop.owned(k, id);
    const done = play((g, t) => {
      for (let y = 0; y < LH; y++) { const f = y / LH; g.fillStyle = `rgb(${Math.round(8 + f * 20)},${Math.round(8 + f * 14)},${Math.round(34 + f * 40)})`; g.fillRect(0, y, LW, 1); }
      for (let i = 0; i < 120; i++) P(g, (i * 97) % LW, (i * 53) % LH, `rgba(255,250,220,${(.2 + .6 * Math.abs(Math.sin(t * .9 + i))).toFixed(2)})`);
      const cx = LW / 2, k = eout(Math.min(1, t / 1.8)), cy = -20 + k * (LH * .42 + 20);
      if (t < 1.8) { for (let j = 0; j < 30; j++) P(g, cx + j * 2, cy - j * 3, `rgba(255,225,90,${(1 - j / 30).toFixed(2)})`, 3, 3); }
      else { if (!landed) { landed = true; SFX.gem(); burst(cx, cy, ['#ffe14a', '#ffffff', '#fff6b0'], 90, 200, 0, 2); Scene.shake(6); }
        const pul = 1 + Math.sin(t * 3) * .05; g.fillStyle = 'rgba(255,230,120,.18)'; g.beginPath(); g.arc(cx, cy, 40 * pul, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,170,.18)'; g.beginPath(); g.arc(cx, cy, 26 * pul, 0, 7); g.fill();
        blit(g, 385, cx, cy + Math.sin(t * 1.6) * 3, 1.5, false, Math.min(1, (t - 1.8) * 2));
        for (let i = 0; i < 3; i++) { const an = t * .8 + i * 2.09, x = cx + Math.cos(an) * 46, y = cy + 10 + Math.sin(an) * 14; P(g, x - 2, y, '#ffe14a', 5, 9); P(g, x - 1, y - 3, '#ffffff', 3, 3); } }
      if (granted) { wishT += 1 / 60; for (let i = 0; i < 6; i++) parts.push({ x: Math.random() * LW, y: -4, vx: (Math.random() - .5) * 20, vy: 60 + Math.random() * 60, c: Math.random() < .5 ? '#ffe14a' : '#ffffff', life: 1, d: .6, gr: 0, s: 2 }); if (wishT > 2.2) { g.fillStyle = `rgba(255,250,220,${Math.min(1, (wishT - 2.2) / .5).toFixed(2)})`; g.fillRect(0, 0, LW, LH); return wishT < 2.7; } }
      return true;
    });
    await new Promise(r => setTimeout(r, 2600));
    await talk(['The golden star stopped falling… and opened its eyes.', 'You found my star! I can grant you one wish.', "Choose carefully. Then I'll sleep for another week."], 'JIRACHI', 'wish');
    const opts = [];
    if (!own('partner', 'p385')) opts.push({ k: 'partner', label: 'Jirachi as your partner', sub: 'It stays with you forever.' });
    if (!own('skin', 'starfall')) opts.push({ k: 'skin', label: 'The Starfall Sea', sub: 'A night ocean where wishes fall like snow.' });
    opts.push({ k: 'pearls', label: '150 pearls', sub: 'A pile of pearls, right now.' });
    const pick = opts[await choose('What do you wish for?', opts)];
    setE('jirachi', { week: Boss.weekKey(), wishes: (E('jirachi').wishes || 0) + 1 });
    granted = true; SFX.gem(); await done; hideUI(false); Wipe.reveal('home');
    if (pick.k === 'partner') { Shop.unlockSecret('partner', 'p385'); toast('🌟 Your wish came true! Jirachi is now your partner.', 5000); }
    else if (pick.k === 'skin') { Shop.unlockSecret('skin', 'starfall'); toast('🌟 Your wish came true! The Starfall Sea is yours.', 5000); }
    else addPearls(150, 'Jirachi granted your wish');
  }

  // ---------- where the sea is visible on the home screen (not under the menu) ----------
  function openZones() {
    const card = $c('#home'), r = card ? card.getBoundingClientRect() : { left: innerWidth, right: innerWidth, bottom: innerHeight }, wy = Scene.waterY(), z = [];
    if (r.left > 100) z.push({ x0: 24, x1: r.left - 34, y0: wy + 30, y1: innerHeight - 50 });
    if (innerWidth - r.right > 100) z.push({ x0: r.right + 34, x1: innerWidth - 30, y0: wy + 30, y1: innerHeight - 50 });
    if (innerHeight - r.bottom > 80) z.push({ x0: 34, x1: innerWidth - 34, y0: Math.max(wy + 20, r.bottom + 26), y1: innerHeight - 26 });
    return z.filter(q => q.x1 - q.x0 > 40 && q.y1 - q.y0 > 24);
  }
  function openSpot(zone) { const z = zone ? [zone] : openZones(); if (!z.length) return null; const q = z[Math.floor(Math.random() * z.length)]; return { x: q.x0 + Math.random() * (q.x1 - q.x0), y: q.y0 + Math.random() * (q.y1 - q.y0), zone: q }; }
  const visible = (x, y) => { const h = document.elementFromPoint(x, y); return !h || !h.closest('.card, #hud, button, .wrap > *:not(canvas)'); };

  // =============== DITTO (a swimmer with Ditto's face) ===============
  const ditto = { next: performance.now() + 45000 + Math.random() * 60000, on: null };
  function dittoAmbient(now) {
    if (!ditto.on && (now > ditto.next || dbg.ditto === 'now')) {
      const cand = []; for (let i = 0; i < Scene.swimCount(); i++) { const p = Scene.swimAt(i); if (p && p.id !== 131 && p.id !== 132 && p.r > 10 && p.x > 30 && p.x < innerWidth - 30 && p.y > 30 && p.y < innerHeight - 30 && visible(p.x, p.y)) cand.push([i, p]); }
      if (cand.length) { const [i, p] = cand[Math.floor(Math.random() * cand.length)]; ditto.on = { i, id: p.id, until: now + (dbg.ditto === 'now' ? 30000 : 14000) }; dbg.ditto = 0; }
      else ditto.next = now + 8000;
    }
    if (!ditto.on) return;
    if (now > ditto.on.until) { ditto.on = null; ditto.next = now + 70000 + Math.random() * 90000; return; }
    const p = Scene.swimAt(ditto.on.i); if (!p || !visible(p.x, p.y)) { if (!p || now > ditto.on.until - 2000) ditto.on = null; return; }
    const x = p.x / S, y = p.y / S, r = p.r / S;
    // Ditto's dot eyes and little smile pasted on top of the disguise
    const blink = Math.floor(T * 2.2) % 9 === 0;
    P(ga, x - r * .35, y - r * .15, '#000000', 2, blink ? 1 : 2); P(ga, x + r * .2, y - r * .15, '#000000', 2, blink ? 1 : 2);
    P(ga, x - r * .25, y + r * .22, '#000000', Math.max(3, r * .55), 1); P(ga, x - r * .3, y + r * .17, '#000000', 1, 1); P(ga, x + r * .28, y + r * .17, '#000000', 1, 1);
    if (Math.sin(T * 5) > .6) P(ga, x - r * .6 + Math.sin(T * 3) * r * .3, y - r * .55, 'rgba(190,140,255,.8)', 2, 2);
  }
  async function dittoReveal(id, p) {
    p = p || { x: innerWidth / 2, y: innerHeight * .6 }; ditto.on = null; ditto.next = performance.now() + 120000;
    size(); hideUI(true); const x = p.x / S, y = p.y / S, name = (MON[id] || { n: '???' }).n; let poof = false;
    const done = play((g, t) => {
      g.fillStyle = `rgba(0,0,0,${Math.min(.5, t).toFixed(2)})`; g.fillRect(0, 0, LW, LH);
      if (t < .9) { blit(g, id, x, y, 1 + Math.sin(t * 30) * .05, false, 1, Math.floor(t * 12) % 2 ? 'rgba(200,150,255,.7)' : null); }
      else { if (!poof) { poof = true; SFX.gem(); burst(x, y, ['#ffffff', '#d0a8ff', '#b080ff'], 50, 120, 0, 3); Scene.shake(6); }
        const k = Math.min(1, (t - .9) / .4), sq = 1 + Math.sin(t * 8) * .08 * (1 - k * .5); blit(g, 132, x, y - Math.abs(Math.sin(t * 5)) * 6, 1.1 * k + .2, false, 1); }
      return true;
    });
    await new Promise(r => setTimeout(r, 1500));
    await talk([`Wait… that ${name} has a weird face.`, `It was DITTO the whole time!`, 'Ditto is impressed you noticed.'], 'DITTO', 'sea');
    cineFn = null; endCine(); hideUI(false);
    const d = E('ditto'); if (!d.got) { setE('ditto', { got: 1, day: today() }); Shop.unlockSecret('partner', 'p132'); toast('🟣 Ditto joined you as a partner!', 4500); }
    else if (d.day !== today()) { setE('ditto', { day: today() }); addPearls(5, 'Ditto paid you to keep its secret'); } else toast('Ditto giggled and transformed back.', 2400);
  }

  // =============== WISHIWASHI (tap the tiny fish 10 times) ===============
  const wishi = { taps: 0, at: 0, x: 0, y: 0, tx: 0, ty: 0, zone: null, re: 0, flip: false };
  function wishiAmbient(dt, now) {
    if (Boss.triesLeft('wishiwashi') <= 0 && !dbg.wishi) { wishi.zone = null; return; }
    if (!wishi.zone || now > wishi.re) { const s = openSpot(); if (!s) { wishi.zone = null; return; } if (!wishi.zone || now > wishi.re + 1) { wishi.x = s.x; wishi.y = s.y; } wishi.zone = s.zone; wishi.tx = s.x; wishi.ty = s.y; wishi.re = now + 25000; }
    if (Math.hypot(wishi.tx - wishi.x, wishi.ty - wishi.y) < 6 || Math.random() < dt * .3) { const s = openSpot(wishi.zone); if (s) { wishi.tx = s.x; wishi.ty = s.y; } }
    const dx = wishi.tx - wishi.x, dy = wishi.ty - wishi.y, d = Math.hypot(dx, dy) || 1, sp = 26 + wishi.taps * 6; wishi.x += dx / d * Math.min(d, sp * dt); wishi.y += dy / d * Math.min(d, sp * dt); if (Math.abs(dx) > 2) wishi.flip = dx > 0;
    if (wishi.taps && now - wishi.at > 7000) wishi.taps = 0;
    const x = wishi.x / S, y = wishi.y / S + Math.sin(T * 3) * 1.5;
    for (let i = 0; i < wishi.taps; i++) { const an = T * 2 + i * .63, rr = 8 + i * 1.2; blit(ga, 746, x + Math.cos(an) * rr, y + Math.sin(an) * rr * .6, .16, Math.cos(an + 1.57) > 0, .85); }
    if (wishi.taps > 5) { ga.fillStyle = `rgba(120,200,255,${(.1 + wishi.taps * .02).toFixed(2)})`; ga.beginPath(); ga.arc(x, y, 12 + wishi.taps, 0, 7); ga.fill(); }
    blit(ga, 746, x, y, .26, wishi.flip, .95);
  }
  function wishiTap(e) {
    e.preventDefault(); wishi.taps++; wishi.at = performance.now(); SFX.splash(); burst(wishi.x / S, wishi.y / S, ['#ffffff', '#9fe8ff'], 6, 50, 30);
    const s = openSpot(wishi.zone); if (s) { wishi.tx = s.x; wishi.ty = s.y; }
    if (wishi.taps === 3) toast('🐟 The tiny fish looks really annoyed…', 2200);
    if (wishi.taps === 7) toast('🐟 Its eyes are watering. Friends are gathering!', 2400);
    if (wishi.taps >= 10) { wishi.taps = 0; schoolCine(); }
  }
  async function schoolCine(o) {
    size(); hideUI(true); SFX.roar(.3); const cx = LW / 2, cy = LH * .5, fish = [];
    for (let i = 0; i < 160; i++) { const a = Math.random() * 6.283, ex = Math.random() < .5 ? -20 : LW + 20; let tx, ty; do { tx = (Math.random() * 2 - 1); ty = (Math.random() * 2 - 1); } while (tx * tx + ty * ty > 1); fish.push({ x: ex, y: Math.random() * LH, tx: cx + tx * LW * .28, ty: cy + ty * LH * .16, d: Math.random() * .8 }); }
    let roared = false;
    await play((g, t) => {
      for (let y = 0; y < LH; y++) { const f = y / LH; g.fillStyle = `rgb(${Math.round(20 + f * 10)},${Math.round(120 - f * 60)},${Math.round(170 - f * 60)})`; g.fillRect(0, y, LW, 1); }
      for (const f of fish) { const k = ease(Math.max(0, Math.min(1, (t - f.d) / 1.6))); const x = f.x + (f.tx - f.x) * k + Math.sin(t * 6 + f.d * 20) * 2 * (1 - k * .6), y = f.y + (f.ty - f.y) * k + Math.cos(t * 5 + f.d * 30) * 2; blit(g, 746, x, y, .2, f.tx > f.x, 1); }
      if (t > 2.4) { const k = Math.min(1, (t - 2.4) / .5); blit(g, 2210, cx, cy, Math.min(2.6, LH / 70) * (.6 + k * .4), false, k); if (!roared) { roared = true; SFX.roar(.55); Scene.shake(16); burst(cx, cy, ['#ffffff', '#9fe8ff'], 60, 200, 0, 2); } }
      if (t > 3.4) { g.fillStyle = `rgba(255,255,255,${Math.min(1, (t - 3.4) / .4).toFixed(2)})`; g.fillRect(0, 0, LW, LH); }
      return t < 3.8;
    });
    hideUI(false); await Boss.start('wishiwashi', o);
  }

  // =============== MANAPHY (an egg in the hadal zone, hatched by 3 Daily Dives) ===============
  function drawEgg(g, x, y, s, t, crack = 0) {
    const gl = .5 + .5 * Math.sin(t * 3); g.fillStyle = `rgba(120,220,255,${(.15 + gl * .15).toFixed(2)})`; g.beginPath(); g.arc(x, y, 26 * s, 0, 7); g.fill();
    for (let yy = -16; yy <= 16; yy++) for (let xx = -13; xx <= 13; xx++) { const nx = xx / 13, ny = (yy + (yy < 0 ? 0 : 0)) / (yy < 0 ? 17 : 15); if (nx * nx + ny * ny > 1) continue; const core = xx * xx + (yy - 2) * (yy - 2) < 30, spot = (Math.abs(xx - 7) < 2 && Math.abs(yy + 6) < 2) || (Math.abs(xx + 6) < 2 && Math.abs(yy - 7) < 2) || (Math.abs(xx - 4) < 1.5 && Math.abs(yy - 10) < 1.5);
      P(g, x + xx * s, y + yy * s, core ? `rgb(${Math.round(220 + gl * 35)},${Math.round(40 + gl * 30)},60)` : spot ? '#ffd84a' : (nx < -.4 && ny < -.2 ? '#d8f6ff' : '#5ac8f0'), Math.ceil(s), Math.ceil(s)); }
    if (crack) { g.strokeStyle = '#08202e'; g.lineWidth = 1; g.beginPath(); let cxp = x - 10 * s, cyp = y - 2 * s; g.moveTo(cxp, cyp); for (let i = 0; i < 6 * crack; i++) { cxp += 3.5 * s; cyp += (i % 2 ? -3 : 3) * s; g.lineTo(cxp, cyp); } g.stroke(); }
  }
  function afterDive(g) {
    if (typeof Flags !== 'undefined' && Flags.off('eggs')) return;
    if (!g || g.mode === 'relaxed') return; try { hoopaCheck(g); } catch (er) {} const m = E('manaphy');
    if (m.hatched) return;
    if (!m.found && g.score * 10 >= 6000) { setTimeout(() => eggFound(g.mode === 'daily'), 2400); return; }
    if (m.found && g.mode === 'daily') { const days = m.days || []; if (days.includes(today())) return; days.push(today()); setE('manaphy', { days });
      if (days.length >= 3) setTimeout(hatch, 2400); else setTimeout(() => toast(`🥚 The Mysterious Egg is getting warmer… (${days.length}/3 Daily Dives)`, 5000), 2000); }
  }
  async function eggFound(fromDaily) {
    size(); hideUI(true); SFX.chime();
    const done = play((g, t) => {
      for (let y = 0; y < LH; y++) { const f = y / LH; g.fillStyle = `rgb(${Math.round(2 + f * 4)},${Math.round(6 + f * 8)},${Math.round(16 + f * 10)})`; g.fillRect(0, y, LW, 1); }
      for (let x = 0; x < LW; x += 2) P(g, x, LH * .78 + Math.sin(x * .04) * 3, '#1a1a24', 2, LH);
      for (let i = 0; i < 18; i++) { const bx = (i * 61) % LW, by = LH - ((t * 30 + i * 47) % LH); P(g, bx + Math.sin(t + i) * 3, by, 'rgba(150,220,255,.35)', 2, 2); }
      const k = eout(Math.min(1, t / 1.4)); drawEgg(g, LW / 2, LH * .7 - k * LH * .18 + Math.sin(t * 2) * 2, 1.5, t);
      return true;
    });
    await new Promise(r => setTimeout(r, 1500));
    await talk(['Something is glowing on the floor of the hadal zone…', 'You found a Mysterious Egg! It feels cold from the deep.', 'Warm it up with 3 Daily Dives on 3 different days and see what hatches.'], '', 'sea');
    cineFn = null; endCine(); hideUI(false);
    const days = fromDaily ? [today()] : []; setE('manaphy', { found: today(), days });
    toast(`🥚 You're carrying a Mysterious Egg (${days.length}/3 Daily Dives).`, 5000);
  }
  async function hatch() {
    size(); hideUI(true); let pop = false;
    const done = play((g, t) => {
      for (let y = 0; y < LH; y++) { const f = y / LH; g.fillStyle = `rgb(${Math.round(20 + f * 10)},${Math.round(70 + f * 30)},${Math.round(120 + f * 40)})`; g.fillRect(0, y, LW, 1); }
      const cx = LW / 2, cy = LH * .5;
      if (t < 2.6) { const wob = Math.sin(t * (t < 1.3 ? 8 : 18)) * (t < .6 ? 0 : .25); g.save(); g.translate(cx, cy); g.rotate(wob); drawEgg(g, 0, 0, 1.8, t, Math.min(3, Math.floor(t / .8))); g.restore(); if (Math.random() < .05) SFX.tick(); }
      else { if (!pop) { pop = true; SFX.gem(); Scene.shake(8); burst(cx, cy, ['#ffffff', '#9fe8ff', '#ffd84a'], 90, 200, 0, 2); }
        const k = Math.min(1, (t - 2.6) * 2); if (t < 3) { g.fillStyle = `rgba(255,255,255,${(1 - (t - 2.6) / .4).toFixed(2)})`; g.fillRect(0, 0, LW, LH); }
        blit(g, 490, cx, cy + Math.sin(t * 2) * 3, 1.6 * k, false); for (let i = 0; i < 3; i++) { const hy = cy - 40 - ((t * 20 + i * 14) % 40), hx = cx + (i - 1) * 22; P(g, hx, hy, '#ff7aa8', 2, 2); P(g, hx + 3, hy, '#ff7aa8', 2, 2); P(g, hx, hy + 2, '#ff7aa8', 5, 2); P(g, hx + 1, hy + 4, '#ff7aa8', 3, 1); } }
      return true;
    });
    await new Promise(r => setTimeout(r, 3600));
    await talk(['Oh? The Mysterious Egg is moving!', 'MANAPHY hatched from the Egg!', "It's staring right at you. It thinks you're family."], '', 'sea');
    cineFn = null; endCine(); hideUI(false);
    setE('manaphy', { hatched: today() }); Shop.unlockSecret('partner', 'p490'); toast('💙 Manaphy is now your partner!', 5000);
  }

  // =============== DELIBIRD (Christmas presents on the sea) ===============
  const xmas = () => { const d = new Date(), m = d.getMonth(), dd = d.getDate(), f = typeof Flags !== 'undefined' ? Flags.delibird : 'auto'; if (dbg.xmas) return true; if (f === 'on') return true; if (f === 'off' || (typeof Flags !== 'undefined' && Flags.off('eggs'))) return false; return m === 11 || (m === 0 && dd <= 1); }; // all of December + New Year's Day
  const deli = { next: performance.now() + 12000, fly: null, gifts: [] };
  function deliAmbient(dt, now) {
    if (!xmas()) return;
    if (!deli.fly && !deli.gifts.length && now > deli.next) { const tg = []; for (let i = 0; i < 4; i++) { const s = openSpot(); if (s) tg.push(s); } if (tg.length) { tg.sort((a, b) => a.x - b.x); deli.fly = { x: -30, y: Math.max(14, Scene.waterY() / S * .25), tg, dropped: 0 }; SFX.chime(); } else deli.next = now + 10000; }
    const f = deli.fly;
    if (f) { f.x += dt * 70; const y = f.y + Math.sin(T * 4) * 4;
      blit(ga, 225, f.x, y, .7, true); if (Math.random() < dt * 14) parts.push({ x: f.x - 10, y: y + 4, vx: -20, vy: 10, c: '#ffffff', life: 1, d: 1, gr: 0, s: 1 });
      while (f.dropped < f.tg.length && f.x * S >= f.tg[f.dropped].x) { const t2 = f.tg[f.dropped++]; const sy = Scene.waterY(); deli.gifts.push({ x: t2.x, y: f.y * S, ty: t2.zone.y0 <= sy + 40 ? sy + 10 + Math.random() * 10 : t2.y, vy: 0, float: 0, life: 16, bomb: Math.random() < .25, c: ['#e8394d', '#2fae5a', '#3a7aff', '#ffb02e'][Math.floor(Math.random() * 4)] }); SFX.tick(); }
      if (f.x > LW + 40) { deli.fly = null; } }
    for (let i = deli.gifts.length - 1; i >= 0; i--) { const gft = deli.gifts[i];
      if (gft.y < gft.ty) { gft.vy += 600 * dt; gft.y = Math.min(gft.ty, gft.y + gft.vy * dt); if (gft.y >= gft.ty) { burst(gft.x / S, gft.ty / S, ['#ffffff', '#cdefff'], 8, 50, 60); } }
      else { gft.life -= dt; gft.float += dt; }
      if (gft.life <= 0) { deli.gifts.splice(i, 1); continue; }
      const x = gft.x / S, y = gft.y / S + (gft.y >= gft.ty ? Math.sin(T * 2.5 + i) * 1.5 : 0), a = gft.life < 2 ? gft.life / 2 : 1;
      ga.globalAlpha = a; ga.fillStyle = 'rgba(255,240,160,.22)'; ga.beginPath(); ga.arc(x, y - 2, 13 + Math.sin(T * 4 + i) * 1.5, 0, 7); ga.fill();
      P(ga, x - 7, y - 7, gft.c, 14, 12); P(ga, x - 7, y - 7, 'rgba(0,0,0,.25)', 14, 1); P(ga, x - 1, y - 7, '#ffe14a', 3, 12); P(ga, x - 7, y - 2, '#ffe14a', 14, 2); P(ga, x - 6, y - 11, '#ffe14a', 4, 4); P(ga, x + 2, y - 11, '#ffe14a', 4, 4); P(ga, x - 6, y - 6, 'rgba(255,255,255,.35)', 4, 2);
      if (Math.sin(T * 3 + i * 2) > .85) { P(ga, x + 8, y - 12, '#ffffff', 1, 5); P(ga, x + 6, y - 10, '#ffffff', 5, 1); } ga.globalAlpha = 1; }
    if (!deli.fly && !deli.gifts.length && deli.next < now) deli.next = now + 50000 + Math.random() * 60000;
  }
  function giftTap(e, gft) {
    e.preventDefault(); e.stopPropagation(); deli.gifts.splice(deli.gifts.indexOf(gft), 1); const x = gft.x / S, y = gft.y / S;
    if (gft.bomb) { SFX.boom(); Scene.shake(14); burst(x, y, ['#ff5a2a', '#ffd24a', '#333333'], 40, 160, 80, 2); toast("💥 Delibird used PRESENT! It exploded…", 2600); return; }
    SFX.gem(); burst(x, y, ['#ffe14a', '#ffffff', gft.c], 30, 120, 60, 2);
    const d = E('delibird'), got = d.day === today() ? d.got || 0 : 0, opened = (d.opened || 0) + 1, n = Math.min(1 + Math.floor(Math.random() * 8), Math.max(0, 30 - got));
    setE('delibird', { day: today(), got: got + n, opened });
    if (opened >= 10 && !d.partner) { setE('delibird', { partner: 1 }); Shop.unlockSecret('partner', 'p225'); toast('🎁 Present #10 was… DELIBIRD itself! It joined you as a partner.', 5500); }
    else if (n) addPearls(n, `Delibird's present (${got + n}/30 today)`); else toast("🎁 It was a lump of coal. You've had all of today's presents!", 2600);
  }
  function extraTap(e, x, y) {
    if (ditto.on) { const p = Scene.swimAt(ditto.on.i); if (p && Math.hypot(x - p.x, y - p.y) < p.r + 12) { e.preventDefault(); dittoReveal(ditto.on.id, p); return true; } }
    // presents: generous hit box (falling ones count too), and a near miss is swallowed so it never starts the Lapras ride or another surprise underneath
    { let best = null, bd = 1e9; for (const gft of deli.gifts) { const d = Math.hypot(x - gft.x, y - (gft.y - 4)); if (d < bd) { bd = d; best = gft; } }
      if (best && bd < 40) { giftTap(e, best); swallowClick = true; return true; }
      if (best && bd < 80) { e.preventDefault(); e.stopPropagation(); swallowClick = true; return true; } }
    if (wishi.zone && Math.hypot(x - wishi.x, y - wishi.y) < 26) { wishiTap(e); return true; }
    if (deo.m && deo.m.x != null && Math.hypot(x - deo.m.x, y - deo.m.y) < 36) { e.preventDefault(); deoxysCine(undefined, { x: deo.m.x, y: deo.m.y }); return true; }
    return false;
  }

  // =============== UNOWN clues: some dives, Unown spell a hidden Pokémon's name ===============
  const FONT = { A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110', D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000', G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110', J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111', M: '10001110111010110101100011000110001', N: '10001110011010110011100011000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', W: '10001100011000110101101011010101010', X: '10001100010101000100010101000110001', Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111', '.': '00000000000000000000000000110001100' };
  const CLUES = [['KYOGRE', 'partner', 'p382'], ['GROUDON', 'partner', 'p383'], ['RAYQUAZA', 'partner', 'p384'], ['DARKRAI', 'partner', 'p491'], ['LUGIA', 'partner', 'p249'], ['JIRACHI', 'partner', 'p385'], ['MANAPHY', 'partner', 'p490'], ['DEOXYS', 'partner', 'p386'], ['HOOPA', 'partner', 'p720'], ['MEW', '', '']];
  const unown = { g: null, word: null, t: 0, show: false, letters: [] };
  function unownAmbient(dt) {
    if (!G || G.done) { unown.show = false; return; }
    if (unown.g !== G) { unown.g = G; unown.word = null; unown.t = 0; unown.show = false;
      if (G.mode !== 'relaxed' && (dbg.unown || Math.random() < .3)) { dbg.unown = 0; const left = CLUES.filter(([, k, id]) => !k || !Shop.owned(k, id)), pool = left.length ? left : CLUES; unown.word = pool[Math.floor(Math.random() * pool.length)][0]; unown.at = 1 + Math.floor(Math.random() * 3); } }
    if (!unown.word || G.idx < unown.at) return;
    if (!unown.show) { unown.show = true; unown.t = 0; SFX.chime(); unown.letters = [...unown.word].map(() => ({ x: Math.random() * innerWidth, y: innerHeight * (.6 + Math.random() * .4) })); }
    unown.t += dt; const t = unown.t; if (t > 14) return;
    const play = $('#play'), r = play ? play.getBoundingClientRect() : { bottom: innerHeight * .6 }, n = unown.word.length;
    const cell = Math.max(3, Math.min(8, (innerWidth * .86) / (n * 6.4))), gw = cell * 6.4, x0 = innerWidth / 2 - (n * gw) / 2, y0 = Math.min(innerHeight - cell * 9, r.bottom + Math.max(16, (innerHeight - r.bottom) * .4 - cell * 3.5));
    const form = t < 2.2 ? eout(t / 2.2) : t > 12 ? 1 - ein((t - 12) / 2) : 1, a = t < .6 ? t / .6 : t > 12.5 ? Math.max(0, 1 - (t - 12.5) / 1.5) : 1;
    [...unown.word].forEach((ch, i) => {
      const L = unown.letters[i], tx = x0 + i * gw, ty = y0 + Math.sin(T * 2 + i * .7) * cell * .6, x = (L.x + (tx - L.x) * form) / S, y = (L.y + (ty - L.y) * form) / S, c = cell / S, bm = FONT[ch] || FONT['.'];
      ga.globalAlpha = a * .92;
      const glow = .18 + .1 * Math.sin(T * 3 + i);
      for (let k = 0; k < 35; k++) if (bm[k] === '1') { const qx = x + (k % 5) * c, qy = y + Math.floor(k / 5) * c; ga.fillStyle = `rgba(170,200,255,${glow.toFixed(2)})`; ga.fillRect(qx - c * .4, qy - c * .4, c * 1.8, c * 1.8); }
      for (let k = 0; k < 35; k++) if (bm[k] === '1') { ga.fillStyle = '#0c111a'; ga.fillRect(x + (k % 5) * c - c * .2, y + Math.floor(k / 5) * c - c * .2, c * 1.4, c * 1.4); }
      for (let k = 0; k < 35; k++) if (bm[k] === '1') { ga.fillStyle = '#e8edf7'; ga.fillRect(x + (k % 5) * c, y + Math.floor(k / 5) * c, c + .3, c + .3); }
      // each Unown's single eye
      const ex = x + 2.5 * c, ey = y + 3.5 * c, blink = (Math.floor(T * 1.3 + i * .9) % 7 === 0); ga.fillStyle = '#0c111a'; ga.beginPath(); ga.arc(ex, ey, c * 1.45, 0, 7); ga.fill(); ga.fillStyle = '#ffffff'; ga.beginPath(); ga.arc(ex, ey, c * 1.1, 0, 7); ga.fill();
      ga.fillStyle = '#0c111a'; if (blink) ga.fillRect(ex - c, ey - c * .15, c * 2, c * .3); else { ga.beginPath(); ga.arc(ex + Math.sin(T + i) * c * .3, ey, c * .6, 0, 7); ga.fill(); }
      ga.globalAlpha = 1;
    });
  }

  // =============== HOOPA: once a day it steals your partner when you get back from a dive ===============
  const hoopa = { pending: false };
  function hoopaCheck(g) { const h = E('hoopa'), dives = (h.dives || 0) + 1; setE('hoopa', { dives }); if (h.day !== today() && dives >= 3) hoopa.pending = true; }
  async function hoopaCine(o = {}) {
    hoopa.pending = false; const h = E('hoopa'), first = !h.seen; setE('hoopa', { day: today(), seen: (h.seen || 0) + 1 });
    size(); hideUI(true); const a = Scene.avatarPos(), ax = a.x / S, ay = a.y / S, me = (itemOf('partner', Shop.equipped('partner')) || { mon: 129 }).mon;
    const rx = Math.min(LW - 50, Math.max(50, ax + (ax > LW / 2 ? -70 : 70))), ry = Math.max(40, ay - 30);
    let grabbed = false, popped = false, hold = true, gone = 0;
    const done = play((g, t, dt) => {
      const open = eout(Math.min(1, t / .8)), R = 30 * open;
      g.fillStyle = 'rgba(40,10,70,.6)'; g.beginPath(); g.ellipse(rx, ry, R, R * 1.05, 0, 0, 7); g.fill();
      for (let i = 0; i < 6; i++) { const an = t * 3 + i; P(g, rx + Math.cos(an) * R * .5, ry + Math.sin(an) * R * .5, 'rgba(180,120,255,.7)', 2, 2); }
      for (let i = 0; i < 40; i++) { const an = i / 40 * 6.283; P(g, rx + Math.cos(an) * R, ry + Math.sin(an) * R * 1.05, i % 4 ? '#ffd84a' : '#fff3b0', 3, 3); }
      if (t > .9 && t < 2.4) { const k = t < 1.5 ? eout((t - .9) / .6) : 1, hx = rx + (ax - rx) * k, hy = ry + (ay - 10 - ry) * k;
        g.strokeStyle = '#7a3ac0'; g.lineWidth = 6; g.beginPath(); g.moveTo(rx, ry); g.quadraticCurveTo((rx + hx) / 2, Math.min(ry, hy) - 20, hx, hy); g.stroke(); P(g, hx - 6, hy - 6, '#9a5ae0', 12, 12); P(g, hx - 7, hy - 2, '#ffd84a', 14, 3);
        if (t > 1.5 && !grabbed) { grabbed = true; Scene.hideAvatar(true); SFX.whoosh && SFX.whoosh(); } }
      if (grabbed && t < 2.4) { const k = Math.min(1, (t - 1.5) / .9), px2 = ax + (rx - ax) * ein(k), py2 = ay + (ry - ay) * ein(k); blit(g, me, px2, py2, 1 - k * .8, false, 1 - k * .5); }
      if (t > 2.4) { if (!popped) { popped = true; SFX.gem(); burst(rx, ry, ['#ffd84a', '#ffffff', '#b080ff'], 40, 140, 0, 2); }
        const bob = Math.abs(Math.sin(t * 5)) * 6; blit(g, 720, rx, ry - 6 - bob, 1.05, rx < ax, 1);
        if (Math.sin(t * 7) > .4) { P(g, rx + 18, ry - 34 - bob, '#ffffff', 2, 2); P(g, rx + 22, ry - 40 - bob, '#ffffff', 2, 2); } }
      if (!hold) { gone += dt; g.fillStyle = `rgba(255,236,170,${Math.min(1, gone / .5).toFixed(2)})`; g.fillRect(0, 0, LW, LH); return gone < .5; }
      return true;
    });
    await new Promise(r => setTimeout(r, 3000));
    await talk(['A golden ring opened right next to you…', `Hoopa, hoopa! Your partner is MINE now!`, 'Catch me if you can! Five rings, five worlds, one question each. Miss ONE and I\'m gone!'], 'HOOPA', 'hoopa');
    const opts = [{ k: 'chase', label: 'Chase Hoopa through the rings!', sub: 'Get your partner back, and maybe catch Hoopa.' }];
    if (!first) opts.push({ k: 'skip', label: 'Let it go', sub: 'Hoopa gets bored and gives your partner back.' });
    const pick = opts[await choose(first ? 'There\'s no way you\'re letting it get away with that.' : 'What do you do?', opts, 'HOOPA', 'hoopa')];
    if (pick.k === 'skip') { cineFn = null; endCine(); Scene.hideAvatar(false); hideUI(false); toast('Hoopa giggled and tossed your partner back. See you tomorrow!', 4000); return; }
    hold = false; await done; hideUI(false); await Boss.start('hoopa', o);
  }

  // =============== DEOXYS: tap a falling meteor before it hits the sea ===============
  const deo = { next: performance.now() + 45000 + Math.random() * 120000, m: null };
  function deoAmbient(dt, now) {
    const d = E('deoxys'); if (d.day === today() && !dbg.deo) { deo.m = null; return; }
    if (!deo.m && (now > deo.next || dbg.deo === 'now')) { if (dbg.deo === 'now') dbg.deo = 1; const s = openSpot(); if (!s) { deo.next = now + 15000; return; } deo.m = { t: 0, sx: innerWidth * (.65 + Math.random() * .3), sy: -20, tx: s.x, ty: Scene.waterY() > s.zone.y0 - 40 ? s.y : Scene.waterY() + 6, dur: 5 + Math.random() }; SFX.whoosh && SFX.whoosh(); }
    const m = deo.m; if (!m) return; m.t += dt; const k = m.t / m.dur;
    if (k >= 1) { burst(m.tx / S, m.ty / S, ['#ffffff', '#cdefff', '#ffb04a'], 30, 140, 200, 2); SFX.splash(); deo.m = null; deo.next = now + 90000 + Math.random() * 120000; toast('☄️ A meteor splashed into the sea… if only you\'d caught it.', 3500); return; }
    m.x = m.sx + (m.tx - m.sx) * k; m.y = m.sy + (m.ty - m.sy) * k * k;
    const x = m.x / S, y = m.y / S, vx = (m.tx - m.sx) / m.dur / S, vy = (m.ty - m.sy) * 2 * k / m.dur / S;
    ga.fillStyle = 'rgba(255,160,80,.25)'; ga.beginPath(); ga.arc(x, y, 12 + Math.sin(T * 30) * 2, 0, 7); ga.fill();
    for (let j = 0; j < 22; j++) P(ga, x - vx * j * .012, y - vy * j * .012, j < 3 ? '#ffffff' : j < 9 ? '#ffd24a' : `rgba(255,90,40,${(1 - j / 22).toFixed(2)})`, j < 3 ? 5 : 3, j < 3 ? 5 : 3);
    if (Math.random() < .5) parts.push({ x: x + (Math.random() - .5) * 6, y: y + (Math.random() - .5) * 6, vx: -vx * .1, vy: -vy * .1, c: '#ff8a3a', life: 1, d: 1.5, gr: 0, s: 2 });
  }
  async function deoxysCine(o, at) {
    deo.m = null; setE('deoxys', { day: today() }); dbg.deo = 0; size(); hideUI(true);
    const tx = at ? at.x / S : LW * .5, ty = at ? Math.max(at.y / S, Scene.waterY() / S + 6) : Scene.waterY() / S + 8; let hit = false, rose = false;
    await play((g, t, dt) => {
      if (t < .5) { const k = t / .5, x = tx + (1 - k) * 40, y = ty - (1 - k) * 60; for (let j = 0; j < 16; j++) P(g, x + j * 3, y - j * 4, j < 3 ? '#ffffff' : '#ffb04a', 4, 4); }
      else { if (!hit) { hit = true; SFX.boom(); Scene.shake(22); burst(tx, ty, ['#ffffff', '#ffd24a', '#ff6a3a', '#cdefff'], 120, 260, 220, 3); }
        const k = Math.min(1, (t - .5) / .6); g.fillStyle = `rgba(255,240,220,${(1 - k).toFixed(2)})`; g.fillRect(0, 0, LW, LH);
        g.strokeStyle = `rgba(255,220,160,${(1 - k).toFixed(2)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(tx, ty, k * LW * .6, k * LW * .12, 0, 0, 7); g.stroke();
        if (t > 1.2) { g.fillStyle = `rgba(4,2,16,${Math.min(.85, (t - 1.2) * .8).toFixed(2)})`; g.fillRect(0, 0, LW, LH);
          const r2 = Math.min(1, (t - 1.6) / 1.2); if (r2 > 0) { if (!rose) { rose = true; SFX.roar(.6); } const cy = LH * .55 - eout(r2) * LH * .15; blit(g, 386, LW / 2, cy, 1.5, false, r2);
            for (let j = 0; j < 40; j++) { const ph = j * .4 + t * 3, yy = cy - 60 + j * 3; P(g, LW / 2 + Math.sin(ph) * 30, yy, 'rgba(255,120,90,.7)', 2, 2); P(g, LW / 2 - Math.sin(ph) * 30, yy, 'rgba(90,200,255,.7)', 2, 2); }
            P(g, LW / 2 - 2, cy - 10, Math.sin(t * 8) > 0 ? '#c084ff' : '#ffffff', 4, 4); } } }
      return t < 3.6;
    });
    hideUI(true);
    await talk(['A meteor crashed into the sea!', 'DEOXYS rose out of the crater. Its crystal is glowing at you…', 'Name as many Psychic-type Pokémon as you can in 30 seconds. Get 12 to win!'], 'DEOXYS', 'night');
    hideUI(false); await Boss.start('deoxys', o);
  }
  rideBtn.hidden = true;
  requestAnimationFrame(t => { last = t; size(); frame(t); });
  return { dbg, _deli: deli, get isle() { return isle; }, spawnRay() { ray.next = 0; }, afterBattle, darkraiCine: o => darkraiCine(null, null, o), kyogreCall, stormCine, eruptCine, skyPillarCine: o => skyPillarCine({ x: LW / 2, y: LH * .2, dir: 1 }, o), gyaradosRampage, laprasRide: () => laprasRideWrapped({ preventDefault() {} }), missingNo: () => missingNo({ blur() {} }), maybeMew, whirlCine, jirachiWish, dittoNow() { dbg.ditto = 'now'; ditto.next = 0; }, schoolCine, eggFound: () => eggFound(false), hatch, afterDive, delibirdNow() { dbg.xmas = true; deli.next = 0; }, wishiNow() { dbg.wishi = 1; wishi.zone = null; }, hoopaCine, deoxysCine, meteorNow() { dbg.deo = 'now'; }, unownNext() { dbg.unown = 1; }, get unown() { return unown; }, get deo() { return deo; }, get wishi() { return wishi; }, get deli() { return deli; }, get ditto() { return ditto; }, dittoPos() { return ditto.on && Scene.swimAt(ditto.on.i); }, get state() { return ST().eggs; } };
})();
