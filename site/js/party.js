// ================= QWILFISH PARTY (hot potato) =================
// ---- Maelstrom sounds (synthesized, no files) ----
const PSFX = (() => {
  let ctx = null; const on = () => SET.sound !== false;
  const ac = () => { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; };
  function noise(d, f1, f2, vol, type = 'bandpass', when = 0) {
    const c = ac(); if (!c || !on()) return; const t = c.currentTime + when, n = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, n, c.sampleRate), x = buf.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); src.buffer = buf; fl.type = type; fl.Q.value = 1.2;
    fl.frequency.setValueAtTime(f1, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    src.connect(fl).connect(g).connect(c.destination); src.start(t); src.stop(t + d + .05);
  }
  function tone(f, d, type, vol, f2, when = 0) {
    const c = ac(); if (!c || !on()) return; const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .05);
  }
  return {
    whoosh() { noise(.45, 400, 2600, .22); noise(.35, 2400, 500, .1, 'bandpass', .12); },
    boom() { tone(90, .9, 'sine', .35, 30); noise(1.1, 900, 60, .5, 'lowpass'); noise(.25, 5000, 1200, .2, 'highpass'); },
    suck() { noise(1.2, 3000, 120, .18); tone(500, 1.2, 'sine', .07, 60); },
    alarm() { tone(880, .12, 'square', .035); tone(660, .12, 'square', .035, 0, .13); },
    count(n) { tone(n ? 520 : 1040, n ? .18 : .5, 'square', .05); if (!n) tone(1560, .5, 'triangle', .04, 0, .05); },
    surge() { noise(1.4, 200, 1600, .16); tone(55, 1.4, 'sawtooth', .05, 110); },
    saved() { [0, 7, 12].forEach((k, i) => tone(660 * Math.pow(2, k / 12), .35, 'triangle', .07, 0, i * .07)); },
    rumble(t) { noise(.5, 120 + t * 200, 60, .06 + t * .12, 'lowpass'); },
  };
})();

const BOT_POOL = [7, 393, 158, 258, 656, 728, 816, 912, 194, 183, 25, 133, 143, 131, 134, 94, 448, 778, 4, 152, 280, 359, 447, 570, 197, 230, 222, 226];
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const BOT_NAMES = ['Lass Pearl', 'Fisher Hal', 'Swimmer Ivy', 'Sailor Bo', 'Diver Juno', 'Tuber Pip', 'Ace Rhea'];
const Party = {
  eng: null, mode: null, ws: null, snap: null, seen: -1, botPlan: null, raf: 0, myId: null, code: '', host: false, skew: 0, lastTurn: null, bots: {},
  open() {
    if (typeof Flags !== 'undefined' && Flags.blocked('party')) return;
    const online = Net.online;
    openModal(`<button class="close">CLOSE ✕</button><h2>Qwilfish Party</h2>
      <div class="howto">
        <div>${PixSpr.img(211, 'hi')}<span><b>Pass the Qwilfish</b>Name a new Pokémon that fits to pass it on.</span></div>
        <div>${PixEmo.html('😱', 'hi2')}<span><b>Don't hold it when it pops</b>It swells the whole time. Pop on you = lose a heart.</span></div>
        <div>${PixEmo.html('star', 'hi2')}<span><b>Rare answers pay</b>Fill your meter for a spare heart.</span></div>
        <div>${PixEmo.html('crown', 'hi2')}<span><b>Last diver floating wins</b>Watch for the rare shiny Qwilfish: double pearls.</span></div>
      </div>
      <div class="duelgrid">
        <div class="dcard"><h3>Public match</h3><p>${online ? 'Jump into an open table with divers from anywhere.' : 'Online tables open once the site runs on its own server. Until then, play bots or pass-and-play.'}</p>
          ${online ? '<button class="big-btn" id="pQuick">Quick play</button>' : ''}
          <div class="row"><button class="ghost" id="pBots">Vs bots</button><button class="ghost" id="pLocal">Pass &amp; play</button></div></div>
        <div class="dcard"><h3>Private match</h3><p>${online ? 'Make a room, share the 4-letter code, start when everyone is in.' : 'Private rooms need the online server. Pass &amp; play works on one device right now.'}</p>
          ${online ? `<button class="ghost" id="pCreate">Create a room</button><form id="pJoin" class="joinrow"><input id="pCode" maxlength="4" placeholder="CODE" autocomplete="off" autocapitalize="characters"><button class="ghost">Join</button></form>` : ''}</div>
      </div>
      <h3 class="mh">House rules</h3>
      <div class="rules"><label>Starting hearts <select id="pHearts"><option value="1" selected>1 · pop and you're out</option><option value="2">2</option><option value="3">3</option></select></label>
      <label class="tg sm"><span><b>Fair fuse</b><small>Every turn gets exactly 12 s instead of a hidden random fuse.</small></span><input type="checkbox" id="pFair"><i></i></label></div>`);
    const opts = () => ({ startHearts: +$('#pHearts').value, fair: $('#pFair').checked });
    $('#pBots').onclick = () => this.setupLocal(true, opts());
    $('#pLocal').onclick = () => this.setupLocal(false, opts());
    if (online) {
      $('#pQuick').onclick = async () => { try { const { code } = await Net.api('quick', { mode: 'party', id: myId() }); this.joinOnline(code); } catch (e) { toast(e.message); } };
      $('#pCreate').onclick = async () => { try { const { code } = await Net.api('create', { mode: 'party', private: true, opts: opts() }); this.joinOnline(code); } catch (e) { toast(e.message); } };
      $('#pJoin').onsubmit = e => { e.preventDefault(); const c = cleanCode($('#pCode').value); if (c.length === 4) this.joinOnline(c); };
    }
  },
  setupLocal(bots, o) {
    const me = myName();
    openModal(`<button class="close">CLOSE ✕</button><h2>${bots ? 'Vs bots' : 'Pass & play'}</h2>
      <p class="msub">${bots ? 'You against computer divers. Bots get worse as answers run out.' : 'One device, everyone takes turns typing. Hand the phone over when the Qwilfish passes!'}</p>
      ${bots ? `<label class="field"><b>How many bots?</b><select id="lbN"><option>1</option><option selected>2</option><option>3</option><option>4</option><option>5</option></select></label>
        <label class="field"><b>Bot skill</b><select id="lbS"><option value="0">Easy</option><option value="1" selected>Normal</option><option value="2">Hard</option></select></label>`
      : `<label class="field"><b>Players (one name per line, 2–8)</b><textarea id="lpN" rows="4">${esc(me)}\nPlayer 2</textarea></label>`}
      <button class="big-btn" id="lGo">Wake the Qwilfish</button>`);
    $('#lGo').onclick = () => {
      let players;
      if (bots) { const n = +$('#lbN').value, sk = +$('#lbS').value; players = [{ id: 'me', name: me }, ...BOT_NAMES.slice().sort(() => Math.random() - .5).slice(0, n).map((b, i) => ({ id: 'bot' + i, name: b + ' (bot)', bot: true, sk }))]; }
      else { const names = $('#lpN').value.split('\n').map(x => x.trim().slice(0, 16)).filter(Boolean).slice(0, 8); if (names.length < 2) return toast('Add at least 2 players.'); players = names.map((n, i) => ({ id: 'p' + i, name: n })); }
      this.startLocal(players, o, bots);
    };
  },
  startLocal(players, o, vsBots) {
    closeModal(); this.cleanup(); SFX.ensure();
    this.mode = vsBots ? 'bots' : 'local'; this.myId = vsBots ? 'me' : null; this.code = '';
    this.eng = new PKS.PartyEngine({ cats: CATS, match: (c, v, u) => matchAnswer(c, v, u), label: (c, h) => c.x ? c.a[h][0][0] : MON[c.a[h][0]].n, opts: o });
    this.bots = {}; players.forEach(p => { this.eng.addPlayer(p.id, p.name, !!p.bot); if (p.bot) this.bots[p.id] = p.sk; });
    this.skew = 0; this.enter(); this.countIn(() => this.eng && this.eng.start(performance.now()));
  },
  joinOnline(code) {
    closeModal(); this.cleanup(); SFX.ensure();
    this.mode = 'online'; this.myId = myId(); this.code = code; this.eng = null; this.snap = null;
    this.ws = Net.socket(code, 'party', m => this.onMsg(m), () => { toast('Disconnected from the party.'); this.leave(); });
    this.enter();
  },
  onMsg(m) {
    if (m.t === 'emote') { this.bubble(m.id, PixEmo.html(m.e), 'emo'); return; }
    if (m.t === 'typing') { if (this.snap && m.id === this.snap.turn) this.setTyping(m.id, String(m.text || '')); return; }
    if (m.t === 'state') { if (m.avs) this.avs = m.avs; this.skew = performance.now() - m.now; this.snap = m.snap; this.host = m.host === myId(); (m.ev || []).forEach(e => this.onEvent(e)); this.render(); }
    if (m.t === 'error') toast(m.msg);
  },
  countIn(go) {
    if (this.counting) return; this.counting = true; const el = $('#qCount'), steps = ['3', '2', '1', 'PASS!']; let i = 0;
    const next = () => {
      if (!this.counting || !el) return;
      if (i >= steps.length) { el.textContent = ''; this.counting = false; go(); return; }
      el.textContent = steps[i]; PSFX.count(i < 3 ? 1 : 0); if (i === 3) { Vortex.surge = 1; PSFX.surge(); }
      el.animate([{ transform: 'scale(2.4)', opacity: 0, }, { transform: 'scale(1)', opacity: 1, offset: .25 }, { transform: 'scale(.9)', opacity: 1, offset: .8 }, { transform: 'scale(.6)', opacity: 0 }], { duration: i === 3 ? 700 : 620, easing: 'cubic-bezier(.2,1,.3,1)', fill: 'forwards' });
      i++; setTimeout(next, i === 4 ? 520 : 600);
    };
    const f = $('#qFishHD'); if (f) f.animate([{ transform: 'translateY(-260px)', opacity: 0 }, { transform: 'translateY(12px)', opacity: 1, offset: .75 }, { transform: 'none' }], { duration: 1500, easing: 'steps(14)' }); setTimeout(() => { Vortex.ring(50, 48, '#ffffff', 30, 1.2); Vortex.bubbles(50, 50, 14); }, 1150);
    next();
  },
  enter() {
    show('party'); this.setFish(false); this.awards = {}; this.gameOn = false; $('#hudStat').style.visibility = 'hidden'; $('#dots').innerHTML = '';
    $('#qCode').textContent = this.code ? `Room ${this.code}` : this.mode === 'bots' ? 'Vs bots' : 'Pass & play';
    $('#qOver').innerHTML = ''; $('#qUsed').innerHTML = ''; $('#qFb').textContent = ''; $('#qFeed').innerHTML = ''; $('#qFinale').className = ''; $('#qFinale').innerHTML = ''; this.shownQ = ''; this.prevTurn = null;
    Scene.setTarget(150); Vortex.init(); this.fx = null; this.ram = null; this.ang = {}; this.angT = null; this.layoutKey = ''; this.sinking = null; this.typing = null; this.lastFrame = performance.now(); this.showdown = false; this.counting = false; this.aliveN = 0;
    const loop = () => { this.frame(); this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop);
  },
  cleanup() { this.counting = false; cancelAnimationFrame(this.raf); if (this.ws) this.ws.close(); this.ws = null; this.eng = null; this.snap = null; this.seen = -1; this.botPlan = null; this.lastTurn = null; this.seatKey = ''; this.lastTurnFaced = null; this.popping = false; this.ram = null; this.typing = null; this.sinking = null; this.avs = null; const q = $('#qSeats'); if (q) q.innerHTML = ''; },
  leave() { this.cleanup(); this.mode = null; goHome(); },
  frame() {
    const now = performance.now();
    if (this.eng) {
      this.eng.tick(now);
      this.botStep(now);
      while (this.eng.events.length) this.onEvent(this.eng.events.shift());
      this.snap = this.eng.snapshot();
    }
    if (!this.snap) return;
    if (this.snap.seq !== this.seen) this.render();
    // the Qwilfish IS the timer: it swells with time since the fuse was lit (never shows the exact moment)
    const ar = $('#qArena'); if (!ar) return;
    const fair = this.snap.opts && this.snap.opts.fair;
    const el = (now - this.skew) - this.snap.fuseStart, t = this.snap.phase === 'play' && !this.popping ? Math.min(1, Math.max(0, el / (fair ? 12000 : 26000))) : 0;
    ar.style.setProperty('--t', t.toFixed(3));
    const dt = Math.min(.05, (now - (this.lastFrame || now)) / 1000); this.lastFrame = now; Vortex.draw(dt, t, this.snap.phase === 'over');
    const crit = t > .82 && this.snap.phase === 'play' && !this.popping; if (crit !== this.crit) { this.crit = crit; ar.classList.toggle('critical', crit); }
    const W = ar.clientWidth; if (W !== this.lastW) { this.lastW = W; ar.style.setProperty('--A', W + 'px'); const dpr = devicePixelRatio || 1; this.pixK = Math.max(1, Math.round(W / 240 * dpr)) / dpr; ar.style.setProperty('--k', this.pixK + 'px'); this.sizeSprites(); }
    this.beat = Math.max(0, (this.beat || 0) - dt * 5); this.lastT = t;
    this.placeSeats(dt); this.fishStep(dt, t, now); this.showTyping();
    const pm = (this.snap.opts && this.snap.opts.promptMax) || 60000, rp = this.snap.phase === 'play' ? Math.min(1, Math.max(0, ((now - this.skew) - this.snap.promptStart) / pm)) : 0;
    $('#qRotFill').style.width = (rp * 100).toFixed(1) + '%';
    // heartbeat that speeds up as it swells
    if (this.snap.phase === 'play' && !this.popping) { const gap = 1100 - 820 * t; if (now - (this.lastBeat || 0) > gap) { this.lastBeat = now; SFX.heart(t); if (t > .75) buzz(8); if (crit) PSFX.alarm(); if (t > .35) PSFX.rumble(t); if (!reduceMotion()) { ar.classList.remove('beat'); void ar.offsetWidth; ar.classList.add('beat'); } ar.style.setProperty('--beat', 1); this.beat = 1; setTimeout(() => ar.style.setProperty('--beat', 0), 140); } }
  },
  botStep(now) {
    const s = this.eng.st; if (s.phase !== 'play' || this.popping) return;
    const p = s.players[s.turn]; if (!p || !p.bot) { this.botPlan = null; return; }
    if (!this.botPlan || this.botPlan.id !== p.id || this.botPlan.ts !== s.turnStart || this.botPlan.q !== s.prompt) {
      const sk = this.bots[p.id] ?? 1, c = CATS[s.prompt], usedFrac = s.used.length / c.a.length;
      const fail = [.18, .1, .05][sk] + usedFrac * [.9, .7, .5][sk];
      const used = new Set(s.used), cand = c.a.map((a, i) => [i, a]).filter(([i]) => !used.has(i));
      let text = '';
      if (cand.length) { const w = cand.map(([, a]) => Math.pow(a[2] + 1, sk === 2 ? .35 : .8)); let x = Math.random() * w.reduce((a, b) => a + b, 0), pick = cand[0]; for (let j = 0; j < cand.length; j++) { x -= w[j]; if (x <= 0) { pick = cand[j]; break; } } text = c.x ? pick[1][0][0] : MON[pick[1][0]].n; }
      // a fumble: a real Pokémon that doesn't fit (or one already used), typed and rejected first
      let wrong = null; if (!c.x && Math.random() < [.35, .22, .12][sk]) { const ok = new Set(c.a.map(a => a[0])); for (let k = 0; k < 20 && !wrong; k++) { const id = MONLIST[Math.floor(Math.random() * MONLIST.length)]; if (!ok.has(id) && MON[id].fp > 55) wrong = MON[id].n; } }
      const give = Math.random() > fail && !!text;
      this.botPlan = { id: p.id, ts: s.turnStart, q: s.prompt, start: now + 900 + Math.random() * [3800, 2600, 1600][sk], cps: [150, 120, 95][sk] * (.8 + Math.random() * .5), queue: give ? (wrong ? [wrong, text] : [text]) : (wrong ? [wrong] : []), k: 0, sent: -1, give };
    }
    const b = this.botPlan; if (!b.queue.length) { this.setTyping(p.id, '', true); return; }
    if (b.k >= b.queue.length) { if (now > b.start) this.setTyping(p.id, '', true); return; }
    const word = b.queue[b.k], el = now - b.start;
    if (el < 0) { this.setTyping(p.id, '', true); return; }
    const n = Math.min(word.length, Math.floor(el / b.cps)); this.setTyping(p.id, word.slice(0, n));
    if (n >= word.length && el > word.length * b.cps + 350 && b.sent !== b.k) { b.sent = b.k; this.eng.answer(p.id, word, now); b.k++; b.start = now + 700 + Math.random() * 700; }
  },
  awardsHTML(s) {
    const A = this.awards || {}, most = s.players.slice().sort((a, b) => b.answers - a.answers)[0], out = [];
    if (A.rare) out.push(`<div class="aw"><i>💎</i><span>Rarest answer</span><b>${esc(A.rare.label)}</b><small>${esc(A.rare.name)} · ${esc(TIERS[A.rare.tier].n)}</small></div>`);
    if (A.close) out.push(`<div class="aw"><i>😱</i><span>Closest call</span><b>${esc(A.close.label)}</b><small>${esc(A.close.name)} · ${Math.round(A.close.t * 100)}% swollen</small></div>`);
    if (most && most.answers) out.push(`<div class="aw"><i>🗣️</i><span>Most answers</span><b>${most.answers}</b><small>${esc(most.name.replace(' (bot)', ''))}</small></div>`);
    return out.length ? `<div class="awards">${out.join('')}</div>` : '';
  },
  setFish(shiny) {
    const fi = $('#qFishImg'), s = PixSpr.get(211, shiny); if (!fi) return; this.shiny = shiny;
    fi.src = s.url; fi.dataset.w = s.w; fi.dataset.h = s.h; $('#qFishHD').classList.toggle('shiny', !!shiny); this.sizeSprites();
  },
  emote(e) {
    const s = this.snap; if (!s || !this.mode) return; const id = this.mode === 'local' ? s.turn : this.myId; if (!id) return;
    const now = performance.now(); if (now - (this.emoAt || 0) < 900) return; this.emoAt = now;
    this.bubble(id, PixEmo.html(e), 'emo'); SFX.ping && SFX.ping();
    if (this.mode === 'online' && this.ws) this.ws.send({ t: 'emote', e });
  },
  botEmote(id, e) {
    const s = this.snap; if (!s) return; const bots = s.players.filter(p => p.bot && p.alive && p.id !== id); const b = id ? s.players.find(p => p.id === id) : bots[Math.floor(Math.random() * bots.length)];
    if (b && b.bot) this.bubble(b.id, PixEmo.html(e), 'emo');
  },
  seatEl(id) { return document.querySelector(`.pseat[data-id="${CSS.escape(String(id))}"]`); },
  monFor(p, i) {
    if (p.id === this.myId || (this.mode === 'local' && i === 0)) return (itemOf('partner', Shop.equipped('partner')) || { mon: 129 }).mon;
    const av = this.avs && this.avs[p.id]; if (av) return av;
    let h = 0; for (const c of String(p.id) + p.name) h = (h * 31 + c.charCodeAt(0)) >>> 0; return BOT_POOL[h % BOT_POOL.length];
  },
  bubble(id, html, cls = '') {
    const s = this.seatEl(id); if (!s) return;
    const b = document.createElement('div'); b.className = 'qbub ' + cls; b.innerHTML = html; s.appendChild(b);
    b.animate([{ opacity: 0, transform: 'translate(-50%,10px) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-6px) scale(1.05)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,-12px) scale(1)', offset: .75 }, { opacity: 0, transform: 'translate(-50%,-30px) scale(.95)' }], { duration: 1900, easing: 'steps(16)', fill: 'forwards' }).finished.then(() => b.remove());
  },
  popFx(id, out) {
    const ar = $('#qArena'); if (!ar) return;
    this.popping = true; ar.classList.remove('critical'); this.crit = false; this.setTyping(null, '');
    const [x, y] = this.seatPos(id); this.ram = { id, out, x, y: y - 6, t0: performance.now(), hit: false };
    SFX.pop(); PSFX.whoosh();
    setTimeout(() => { this.popping = false; this.lastTurnFaced = null; this.render(true); }, (out ? 2300 : 1300) * SLOW);
  },
  feed(ic, html, cls = '', em = '') {
    const f = $('#qFeed'); const d = document.createElement('div'); d.className = cls; d.innerHTML = `<span class="ic">${ic}</span><span>${html}</span>${em}`;
    f.prepend(d); while (f.children.length > 4) f.lastChild.remove();
  },
  seatXY(id) { return this.seatPos(id); },
  orb(fromXY, toXY, color) {
    const ar = $('#qArena'); if (!ar) return; const W = ar.clientWidth, o = document.createElement('i'); o.className = 'orb'; o.style.setProperty('--oc', color); ar.appendChild(o);
    const [x1, y1] = fromXY.map(v => v / 100 * W), [x2, y2] = toXY.map(v => v / 100 * W), mx = (x1 + x2) / 2 + (W / 2 - (x1 + x2) / 2) * .6, my = (y1 + y2) / 2 + (W / 2 - (y1 + y2) / 2) * .6;
    o.animate([{ transform: `translate(${x1}px,${y1}px) scale(.4)`, opacity: 0 }, { transform: `translate(${mx}px,${my}px) scale(1.3)`, opacity: 1, offset: .5 }, { transform: `translate(${x2}px,${y2}px) scale(.8)`, opacity: 1, offset: .9 }, { transform: `translate(${x2}px,${y2}px) scale(2.2)`, opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)' }).finished.then(() => o.remove());
    for (let k = 0; k < 6; k++) { const b = document.createElement('i'); b.className = 'orb'; b.style.cssText = `--oc:${color};width:8px;height:8px;margin:-4px`; ar.appendChild(b); const tt = .15 + k * .12; b.animate([{ transform: `translate(${x1 + (mx - x1) * tt * 2}px,${y1 + (my - y1) * tt * 2}px)`, opacity: .9 }, { transform: `translate(${x1 + (mx - x1) * tt * 2}px,${y1 + (my - y1) * tt * 2 - 20}px)`, opacity: 0 }], { duration: 700, delay: k * 45, fill: 'backwards' }).finished.then(() => b.remove()); }
  },
  banner(title, sub) {
    const b = $('#qBanner'); b.innerHTML = `<b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`;
    b.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.6)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .8 }, { opacity: 0, transform: 'translate(-50%,-60%) scale(.95)' }], { duration: 1800, easing: 'ease-out', fill: 'forwards' });
  },
  onEvent(e) {
    if (e.e === 'ok') {
      SFX.tier(e.tier); buzz(12);
      this.bubble(e.id, `${esc(e.label)}<em style="color:${['#5b7a96', '#a07a00', '#c4512a', '#118c92', '#7b3fd0', '#d0249b'][e.tier]}">${esc(TIERS[e.tier].n)} +${PKS.PTS[e.tier]}${e.heart ? ' · ♥' : ''}</em>`);
      const F = this.fx || { x: 50, y: 50 }, tc = ['#a7c4dc', '#f7d154', '#ff8a5c', '#5ce1e6', '#c38bff', '#ff5fd2'][e.tier]; Vortex.burst(F.x, F.y, [tc, '#ffffff'], 10 + e.tier * 6, 50 + e.tier * 10, 30); Vortex.ring(F.x, F.y, tc, 16 + e.tier * 4); Vortex.bubbles(F.x, F.y, 6);
      const A = this.awards || (this.awards = {}), nm0 = e.name.replace(' (bot)', '');
      if (!A.rare || e.tier > A.rare.tier) A.rare = { tier: e.tier, name: nm0, label: e.label };
      const tNow = this.lastT || 0; if (tNow > .8) { this.bubble(e.id, `<b class="cc">CLOSE CALL!</b>`, 'emo'); SFX.gem(); if (!A.close || tNow > A.close.t) A.close = { t: tNow, name: nm0, label: e.label }; }
      if (this.mode === 'bots' && Math.random() < (tNow > .8 ? .5 : .12)) this.botEmote(e.id === 'me' ? null : e.id, tNow > .8 ? '😱' : '👏');
      const col = ['#a7c4dc', '#f7d154', '#ff8a5c', '#5ce1e6', '#c38bff', '#ff5fd2'][e.tier]; this.lastCol = col;
      this.feed(tierIcon(e.tier, 22), `<b>${esc(e.name.replace(' (bot)', ''))}</b> said <b>${esc(e.label)}</b>${e.interp ? ' <small>(interpreted)</small>' : ''}`, 'good', `<em style="color:${col}">${esc(TIERS[e.tier].n)} +${PKS.PTS[e.tier]}</em>`);
      const se = this.seatEl(e.id); if (se) { se.style.setProperty('--fc', col); se.classList.remove('flash'); void se.offsetWidth; se.classList.add('flash'); }
      if (e.heart) { SFX.gem(); this.feed('♥', `<b>${esc(e.name.replace(' (bot)', ''))}</b> filled their meter and earned a spare heart!`, 'sys'); const ar = $('#qArena'), W = ar.clientWidth, [sx, sy] = this.seatXY(e.id), hh = document.createElement('i'); hh.className = 'flyheart'; hh.textContent = '❤️'; ar.appendChild(hh); hh.animate([{ transform: `translate(${W / 2}px,${W / 2}px) scale(.5)` }, { transform: `translate(${(W / 2 + sx / 100 * W) / 2}px,${(W / 2 + sy / 100 * W) / 2 - 40}px) scale(1.8)`, offset: .5 }, { transform: `translate(${sx / 100 * W}px,${sy / 100 * W}px) scale(1)`, opacity: 0 }], { duration: 900, easing: 'ease-in-out', fill: 'forwards' }).finished.then(() => hh.remove()); }
    }
    if (e.e === 'reject') { // everyone sees the holder's misses
      const who = this.snap && this.snap.players.find(p => p.id === e.id), nm = who ? who.name.replace(' (bot)', '') : '', mine = e.id === this.myId || (this.mode === 'local' && who && !who.bot);
      this.feed('✗', `<b>${esc(nm)}</b> tried ${e.text ? `<b>${esc(e.text)}</b>: ` : ''}${esc(e.msg.replace(/ Try again!/, ''))}`, 'bad'); SFX.wrong();
      const T = this.typing || (this.typing = {}); T.id = e.id; T.text = e.text || '?'; T.no = true; T.dirty = true; clearTimeout(this.noT); this.noT = setTimeout(() => { if (T.no) { T.no = false; T.text = mine ? $('#qAns').value : ''; T.dirty = true; } }, 900);
      if (mine) { const fm = $('#qForm'); fm.classList.remove('shakeX'); void fm.offsetWidth; fm.classList.add('shakeX'); $('#qAns').select(); }
    }
    if (e.e === 'ok') { this.setTyping(null, ''); if (e.id === this.myId || this.mode === 'local') $('#qAns').value = ''; }
    if (e.e === 'pop') { const nm = e.name.replace(' (bot)', ''); if (this.mode === 'bots') setTimeout(() => this.botEmote(null, ['😂', '😱', '🔥', '🫧'][Math.floor(Math.random() * 4)]), 900 * SLOW); if (e.out) this.sinking = e.id; this.popFx(e.id, e.out); this.prevTurn = null; this.feed('💥', e.out ? `The Qwilfish stung <b>${esc(nm)}</b> one last time. Swept away!` : `The Qwilfish stung <b>${esc(nm)}</b>. One heart lost!`, 'bad');
      if (e.out) { setTimeout(() => { this.stamp('SWEPT AWAY!', `${nm} got pulled into the abyss`); this.suckIn(e.id); }, 650 * SLOW); setTimeout(() => { if (this.sinking === e.id) this.sinking = null; this.layoutKey = 'x'; this.render(true); }, 1900 * SLOW); }
      else setTimeout(() => { this.stamp('STUNG!', `${nm} lost a heart`, 'saved'); PSFX.saved(); }, 450 * SLOW);
      setTimeout(() => { const s = this.snap; if (!s || s.phase !== 'play') return; const alive = s.players.filter(p => p.alive).length; if (alive === 2 && !this.showdown && s.players.length > 2) { this.showdown = true; this.banner('FINAL SHOWDOWN', 'Two divers left. One Qwilfish.'); PSFX.surge(); Vortex.surge = 1.4; } }, 2000 * SLOW); }
    if (e.e === 'prompt' && e.why !== 'start') {
      const why = { pops: '2 pops on this one!', time: 'This one ran its course.', used: 'Most answers are gone!' }[e.why] || '';
      const go = () => { const pc = $('#qPCard'); pc.classList.remove('flip'); void pc.offsetWidth; pc.classList.add('flip'); this.banner('NEW QUESTION', why); SFX.zone(); PSFX.surge(); Vortex.surge = 1.3; this.feed('🔄', `New question: <b>${esc(e.q)}</b>`, 'sys'); setTimeout(() => this.render(true), 380 * SLOW); };
      this.flipping = true; setTimeout(() => { this.flipping = false; go(); }, e.why === 'pops' ? (this.sinking ? 2600 : 1500) * SLOW : 0);
    }
    if (e.e === 'over') {
      SFX.gem();
      setTimeout(() => {
        const s = this.snap, wp = s && s.players.find(p => p.id === s.winner), fin = $('#qFinale');
        if (wp) { const i = s.players.indexOf(wp); fin.innerHTML = `<div class="champ">${PixEmo.html('crown', 'pcrown')}${PixSpr.img(this.monFor(wp, i), 'champhd')}<div class="cplate"><b>${esc(wp.name.replace(' (bot)', ''))}</b><small>LAST FISH FLOATING</small></div></div>`; Vortex.burst(50, 46, ['#ffd84d', '#fff6c8', '#5ce1e6', '#ff5fa2'], 60, 110, 70); Vortex.ring(50, 46, '#ffd84d', 46, .8); fin.className = 'on'; fin.querySelector('.champ').animate([{ transform: 'scale(0) rotate(-20deg)' }, { transform: 'scale(1.15) rotate(4deg)', offset: .7 }, { transform: 'scale(1)' }], { duration: 700, easing: 'ease-out' }); const [x, y] = Scene.toCanvas(fin); Scene.burst(x, y, '#ffd84d', 90, 'conf'); Scene.burst(x, y, '#ff5fd2', 50, 'conf'); Scene.gemRays(x, y); }
        this.feed('🏆', wp ? `<b>${esc(wp.name.replace(' (bot)', ''))}</b> wins the party!` : 'The Qwilfish wins this time.', 'sys');
      }, 900 * SLOW);
    }
  },
  buildSeats(s) {
    const box = $('#qSeats'), key = s.players.map(p => p.id).join('|');
    if (this.seatKey !== key) {
      this.seatKey = key; this.ang = this.ang || {};
      box.innerHTML = s.players.map((p, i) => `<div class="pseat${p.id === this.myId ? ' me' : ''}" data-id="${esc(p.id)}" style="--i:${i}"><div class="plat">${PixSpr.img(this.monFor(p, i), 'pk')}</div><div class="tag"><b>${esc(p.name.replace(' (bot)', ''))}</b><span class="hearts"></span><i class="meter"><i></i></i>${p.bot ? '<span class="bot">BOT</span>' : ''}</div></div>`).join('');
      box.querySelectorAll('.pseat').forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(30px) scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: i * 90, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' }));
      this.layoutKey = ''; this.sizeSprites();
    }
    // target spots: everyone still floating, evenly spaced, you at the bottom (near your keyboard)
    const alive = s.players.filter(p => s.phase === 'lobby' || p.alive || this.sinking === p.id), lk = alive.map(p => p.id).join('|');
    if (lk !== this.layoutKey) {
      const first = !this.layoutKey; this.layoutKey = lk;
      let k0 = this.mode === 'local' ? 0 : Math.max(0, alive.findIndex(p => p.id === this.myId)); const n = alive.length; this.angT = {};
      alive.forEach((p, k) => { this.angT[p.id] = Math.PI / 2 + ((k - k0 + n) % n) / n * Math.PI * 2; if (first || this.ang[p.id] === undefined) this.ang[p.id] = this.angT[p.id]; });
      if (!first) { this.whirlAt = performance.now(); Vortex.surge = Math.max(Vortex.surge, 1.6); }
    }
  },
  seatPos(id) { const a = (this.ang || {})[id]; return a === undefined ? [50, 50] : [50 + Math.cos(a) * 39, 50 + Math.sin(a) * 39]; },
  placeSeats(dt) {
    if (!this.angT) return;
    for (const id in this.angT) {
      const cur = this.ang[id] ?? this.angT[id], d = ((this.angT[id] - cur) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
      // after a sweep the survivors glide round the whirlpool to their new spots
      this.ang[id] = Math.abs(d) < .002 ? this.angT[id] : cur + d * Math.min(1, dt * 2.6);
      const el = this.seatEl(id); if (!el) continue; const [x, y] = this.seatPos(id);
      el.style.left = x.toFixed(2) + '%'; el.style.top = y.toFixed(2) + '%'; el.style.zIndex = Math.round(y);
    }
  },
  // every sprite is drawn at a whole number of screen pixels per art pixel, matching the reef
  sizeSprites() {
    const k = this.pixK || 2, A = this.lastW || 480, dpr = devicePixelRatio || 1;
    document.querySelectorAll('#qSeats .pk').forEach(im => { const w = +im.dataset.w, h = +im.dataset.h, cap = A * .23; let s = k; if (Math.max(w, h) * s > cap) s = Math.max(1, Math.floor(cap / Math.max(w, h) * dpr)) / dpr; im.style.width = (w * s) + 'px'; im.style.height = (h * s) + 'px'; });
    const fi = $('#qFishImg'); if (fi && fi.dataset.w) { this.fishMul = 2; fi.style.width = (+fi.dataset.w * k * 2) + 'px'; fi.style.height = (+fi.dataset.h * k * 2) + 'px'; }
  },
  // the Qwilfish swells with the fuse and creeps toward whoever is holding it (moves in whole art pixels)
  fishStep(dt, t, now) {
    const box = $('#qFishHD'), img = $('#qFishImg'), s = this.snap, ar = $('#qArena'); if (!box || !img || !s || !ar) return;
    const F = this.fx || (this.fx = { x: 50, y: 50, sc: .5, face: 1 });
    let tx = 50, ty = 48, sc = .75, follow = 2.4;
    if (s.phase === 'play' && s.turn && !this.counting) { const [hx, hy] = this.seatPos(s.turn), d = .08 + .3 * t; tx = 50 + (hx - 50) * d; ty = 48 + (hy - 50) * d; sc = .7 + .55 * t; }
    if (s.phase === 'over') { sc = .6; }
    if (this.puffAt && now - this.puffAt < 260) sc += .12; // a quick warning puff at each danger stage
    const r = this.ram;
    if (r) { // sting: charge the victim, then limp back deflated
      const e = (now - r.t0) / (430 * SLOW);
      if (e < .55) { const q = Math.pow(e / .55, 2); tx = F.x + (r.x - F.x) * q; ty = F.y + (r.y - F.y) * q; sc = Math.max(F.sc, 1.2); follow = 60; if (!r.lined) { r.lined = true; Vortex.lines(F.x, F.y, r.x, r.y); } }
      else if (e < 3) { sc = .5; follow = 3; } else this.ram = null;
      if (e >= .55 && !r.hit) { r.hit = true; this.impact(r); }
    }
    const k = Math.min(1, dt * follow), ox = F.x, oy = F.y; F.x += (tx - F.x) * k; F.y += (ty - F.y) * k;
    if (Math.hypot(F.x - ox, F.y - oy) > 18 * dt && Math.random() < .5) Vortex.bubbles(F.x - (F.x - ox) * 3, F.y - (F.y - oy) * 3, 1); // wake of bubbles when it swims F.sc += (sc - F.sc) * Math.min(1, dt * (r ? 12 : 3));
    const hx = (s.turn && s.phase === 'play') ? this.seatPos(s.turn)[0] : 50;
    if (hx > F.x + 3) F.face = -1; else if (hx < F.x - 3) F.face = 1;
    const tt = now / 1000, rate = 1.6 + t * 7, breath = 1 + (Math.sin(tt * rate) > 0 ? 1 : 0) * (.03 + t * .05), bob = Math.sin(tt * 1.9) * 1.2;
    const A = ar.clientWidth, px = this.pixK || 2, snap = v => Math.round(v / px) * px;
    const jit = this.crit && !reduceMotion() ? (Math.random() < .5 ? -px : px) : 0;
    box.style.left = snap(F.x / 100 * A + jit) + 'px'; box.style.top = snap((F.y + bob) / 100 * A) + 'px';
    const q = v => Math.round(v * 8) / 8; // swell in chunky steps
    img.style.transform = `scale(${(q(F.sc * breath) * F.face).toFixed(3)},${q(F.sc / (breath > 1 ? 1.02 : 1)).toFixed(3)})`;
    ar.classList.toggle('stage2', t > .5 && t <= .82); 
    const stage = t > .82 ? 2 : t > .5 ? 1 : 0; if (s.phase === 'play' && stage > (this.stage || 0)) { this.puffAt = now; PSFX.surge(); Vortex.ring(F.x, F.y, stage > 1 ? '#ff5577' : '#ffd84d', 28, 1.4); } this.stage = s.phase === 'play' ? stage : 0;
    if (s.phase === 'play' && Math.random() < dt * (2 + t * 6)) Vortex.bubbles(F.x - 6 * F.face, F.y - 2, 1);
  },
  impact(r) {
    const ar = $('#qArena'), seat = this.seatEl(r.id); if (!ar) return;
    if (!reduceMotion()) { ar.classList.add('hitstop'); setTimeout(() => ar.classList.remove('hitstop'), 130); }
    this.flash(); PSFX.boom(); Scene.shake(r.out ? 22 : 15); buzz(r.out ? [80, 40, 120] : [60, 40, 90]);
    Vortex.ring(r.x, r.y, '#ffffff', 22, 1.8); Vortex.ring(r.x, r.y, '#ff5577', 34, 1.2);
    Vortex.burst(r.x, r.y, ['#ffffff', '#ffe9a8', '#ff5577'], 26, 90, 60);
    Vortex.burst(r.x, r.y + 3, ['#8b4fc9', '#b37cf0', '#5b2a8f'], 22, 30, -20, 2); // poison puff
    Vortex.burst(r.x, r.y + 4, ['#9fbcb2', '#c8d8cc'], 14, 40, 50); // sand kicked up
    if (seat) {
      seat.classList.remove('stung'); void seat.offsetWidth; seat.classList.add('stung'); setTimeout(() => seat.classList.remove('stung'), 1100);
      const hp = document.createElement('i'); hp.className = 'heartpop'; hp.innerHTML = '-1 <i class="ph"></i>'; seat.appendChild(hp); hp.animate([{ transform: 'translate(-50%,0)', opacity: 1 }, { transform: 'translate(-50%,-24px)', opacity: 1, offset: .5 }, { transform: 'translate(-50%,-48px)', opacity: 0 }], { duration: 1100, easing: 'steps(8)' }).finished.then(() => hp.remove());
    }
  },
  setTyping(id, text, dots) {
    const T = this.typing || (this.typing = {}); if (T.id === id && T.text === text && !!T.dots === !!dots && !T.no) return;
    T.id = id; T.text = text; T.dots = !!dots; T.no = false; T.dirty = true;
  },
  showTyping() {
    const el = $('#qType'), s = this.snap, T = this.typing; if (!el || !s) return;
    const on = s.phase === 'play' && !this.popping && !this.counting && T && T.id === s.turn && (T.text || T.dots);
    if (!on) { el.classList.remove('on'); return; }
    if (T.dirty) { T.dirty = false; el.classList.toggle('dots', !T.text && T.dots); el.classList.toggle('no', !!T.no); el.innerHTML = T.text ? `${T.no ? '✗ ' : ''}${esc(T.text)}<i class="car"></i>` : '• • •'; }
    const seat = this.seatEl(s.turn), ar = $('#qArena'); if (!seat || !ar) return;
    const a = ar.getBoundingClientRect(), r = seat.querySelector('.pk').getBoundingClientRect();
    const right = (r.left + r.width / 2 - a.left) < a.width * .55; el.classList.toggle('lft', !right);
    el.style.left = (right ? r.right - a.left - r.width * .12 : r.left - a.left + r.width * .12) + 'px'; el.style.top = (r.top - a.top + r.height * .18) + 'px'; el.classList.add('on');
  },
  sendTyping(v) {
    const s = this.snap; if (!s || s.phase !== 'play') return; const me = this.mode === 'online' ? this.myId : s.turn;
    if (s.turn !== me) return; this.setTyping(me, v);
    if (this.mode === 'online' && this.ws) { clearTimeout(this.tyT); const go = () => { this.tySent = performance.now(); this.ws.send({ t: 'typing', text: v.slice(0, 30) }); }; if (performance.now() - (this.tySent || 0) > 110) go(); else this.tyT = setTimeout(go, 120); }
  },
  pass() { PSFX.whoosh(); Vortex.surge = Math.max(Vortex.surge, .4); },
  stamp(big, small, cls) {
    const st = $('#qStamp'); if (!st) return; st.className = cls || ''; st.innerHTML = `<b>${esc(big)}</b>${small ? `<span>${esc(small)}</span>` : ''}`;
    st.animate([{ transform: 'translate(-50%,-50%) scale(3) rotate(-8deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(.92) rotate(-4deg)', opacity: 1, offset: .18 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-4deg)', opacity: 1, offset: .8 }, { transform: 'translate(-50%,-56%) scale(1.05) rotate(-4deg)', opacity: 0 }], { duration: 1700 * SLOW, easing: 'cubic-bezier(.2,1,.3,1)', fill: 'forwards' });
  },
  flash() { if (reduceMotion()) return; const f = $('#qFlash'); if (f) f.animate([{ opacity: .6 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' }); },
  shockwaves() { const ar = $('#qArena'); for (let k = 0; k < 3; k++) { const w = document.createElement('i'); w.className = 'qshock'; ar.appendChild(w); w.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(4.2)', opacity: 0 }], { duration: 900, delay: k * 140, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'backwards' }).finished.then(() => w.remove()); } },
  suckIn(id) {
    const ar = $('#qArena'), seat = this.seatEl(id); if (!ar || !seat) return; const pk = seat.querySelector('.pk'); if (!pk) return;
    const a = ar.getBoundingClientRect(), r = pk.getBoundingClientRect(), c = pk.cloneNode(true); c.className = 'qsuck';
    c.style.cssText = `left:${r.left - a.left}px;top:${r.top - a.top}px;width:${r.width}px;height:${r.height}px`; ar.appendChild(c); seat.classList.add('out');
    const dx = a.width / 2 - (r.left - a.left + r.width / 2), dy = a.height / 2 - (r.top - a.top + r.height / 2);
    PSFX.suck(); Vortex.surge = 2.6; this.whirlAt = performance.now(); setTimeout(() => { Vortex.ring(50, 50, '#5ce1e6', 40, 1); Vortex.ring(50, 50, '#ffffff', 26, 1.4); Vortex.bubbles(50, 50, 16); }, 1500 * SLOW);
    // spiral in: a few turns around the drain, shrinking and darkening
    const steps = 14, kf = []; for (let i = 0; i <= steps; i++) { const q = i / steps, ang = q * Math.PI * 3.2, rad = 1 - q, ox = dx + (-dx * Math.cos(ang) + dy * Math.sin(ang)) * rad, oy = dy + (-dy * Math.cos(ang) - dx * Math.sin(ang)) * rad; kf.push({ transform: `translate(${ox}px,${oy}px) rotate(${q * 900}deg) scale(${1 - q * .95})`, opacity: q < .85 ? 1 : 1 - (q - .85) / .15, filter: `brightness(${1 - q * .7})` }); }
    c.animate(kf, { duration: 1700 * SLOW, easing: 'cubic-bezier(.45,0,.75,1)', fill: 'forwards' }).finished.then(() => c.remove());
  },
  render(force) {
    const s = this.snap; if (!s) return; this.seen = s.seq;
    const lobby = s.phase === 'lobby';
    if (!this.flipping) { const q = lobby ? (this.counting ? 'Get ready…' : 'Waiting for divers…') : s.q; if (q !== this.shownQ) { this.shownQ = q; $('#qPrompt').textContent = q; const c = CATS.find(c => c.q === s.q); $('#qHint').textContent = c && c.h ? 'ⓘ ' + c.h : ''; } }
    $('#qMeta').textContent = lobby ? 'QWILFISH PARTY' : `THE CATEGORY · ${s.used} used of ${s.n}`;
    document.querySelectorAll('#qPips i').forEach((p, i) => p.classList.toggle('on', i < (s.pops || 0)));
    if (s.phase !== 'over') { $('#qFinale').className = ''; }
    this.buildSeats(s);
    if (s.phase === 'play' && !this.gameOn) { this.gameOn = true; this.awards = {}; let h = 0; for (const c of String(s.fuseStart) + s.q) h = (h * 31 + c.charCodeAt(0)) >>> 0; const sh = this.forceShiny || h % 10 === 3; this.forceShiny = false; this.setFish(sh); if (sh) setTimeout(() => { this.banner('✨ SHINY QWILFISH ✨', 'The winner gets double pearls'); SFX.gem(); }, 400); }
    if (s.phase === 'lobby') this.gameOn = false;
    const ar = $('#qArena'); ar.classList.toggle('idle', s.phase !== 'play'); ar.classList.toggle('over', s.phase === 'over');
    s.players.forEach(p => {
      const el = this.seatEl(p.id); if (!el) return;
      el.classList.toggle('turn', s.phase === 'play' && p.id === s.turn && !this.popping); if (!p.alive && s.phase !== 'lobby' && this.sinking !== p.id) el.classList.add('out'); if (s.phase === 'lobby') el.classList.remove('out'); el.classList.toggle('win', s.phase === 'over' && s.winner === p.id);
      el.querySelector('.hearts').innerHTML = s.phase === 'lobby' ? '' : '<i class="ph"></i>'.repeat(Math.max(0, p.hearts)) + '<i class="ph e"></i>'.repeat(Math.max(0, Math.min(s.opts.maxHearts, Math.max(p.hearts, 1) + 1) - p.hearts));
      el.querySelector('.meter i').style.width = (Math.min(1, p.meter / s.opts.meter) * 100).toFixed(0) + '%';
    });
    if (s.phase === 'play' && !this.popping && s.turn !== this.lastTurnFaced) { if (this.prevTurn && this.prevTurn !== s.turn && !force) this.pass(); this.lastTurnFaced = s.turn; }
    if (s.phase === 'play' && !this.popping) this.prevTurn = s.turn;
    const cur = s.players.find(p => p.id === s.turn), mine = this.mode === 'online' ? s.turn === this.myId : cur && !cur.bot;
    const turnTxt = s.phase !== 'play' ? '' : (this.mode !== 'local' && mine) ? '🫵 Your turn! Name one and pass it' : `${cur ? cur.name.replace(' (bot)', '') : ''} has the Qwilfish${this.mode !== 'local' ? ' · type yours ready' : ''}`;
    if (performance.now() > (this.nudgeUntil || 0)) $('#qTurn').textContent = turnTxt; $('#qTurn').classList.toggle('mine', !!mine);
    // you can type any time; only the holder can send, and only the holder's typing is shown to the table
    const meP = s.players.find(p => p.id === this.myId), alive = this.mode === 'local' || (meP && meP.alive);
    const inp = $('#qAns'), canType = s.phase === 'play' && !this.counting && alive, canSend = canType && mine && !this.popping;
    if (s.turn !== this.lastTurn) { this.lastTurn = s.turn; if (this.mode === 'local') inp.value = ''; if (canSend) { inp.focus({ preventScroll: true }); SFX.ping(); if (inp.value.trim()) { this.sendTyping(inp.value); $('#qTurn').textContent = '🫵 Your turn! Press Enter to pass it'; } } }
    inp.disabled = !canType; $('#qGo').disabled = false; $('#qGo').classList.toggle('off', !canSend); $('#qGo').setAttribute('aria-disabled', String(!canSend)); // stays enabled so Enter always reaches the form (and the 'not yet' nudge) inp.placeholder = canSend ? (s.x ? 'Type an answer…' : 'Type a Pokémon…') : canType ? 'Get your answer ready…' : 'Watching…';
    $('#qForm').style.display = s.phase === 'play' ? '' : 'none'; $('#qEmo').style.display = s.phase === 'play' || s.phase === 'over' ? '' : 'none';
    $('#qUsed').innerHTML = s.usedList.map(u => `<span style="--dc:${TIERS[u.t].c}" title="${esc(u.by)}"><i></i>${esc(u.l)}</span>`).join('');
    let lob = '';
    if (lobby && !this.counting && this.mode === 'online') lob = `<div class="duelbox"><div class="bigcode">${esc(this.code)}</div><p>${s.players.length} diver${s.players.length === 1 ? '' : 's'} around the Qwilfish.${this.host ? ' Start when everyone is here (2+ divers).' : ' The host will start soon.'}</p><button class="ghost" data-copy="${esc(location.href.split('#')[0] + '#party-' + this.code)}">Copy invite link</button>${this.host ? '<button class="big-btn" id="qStart">Wake the Qwilfish</button>' : ''}</div>`;
    if (s.phase === 'over') {
      const order = s.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99));
      const iWon = this.mode === 'local' ? true : s.winner === this.myId;
      if (!this.paid && s.winner && iWon) { this.paid = true; if (s.players.length > 1) { Stats.unlock('party'); const g = Shop.grant(this.shiny ? 4 : 2, this.shiny ? 'won a shiny Qwilfish Party' : 'won a Qwilfish Party'); if (g.n) toast(`+${g.n} pearls`); } }
      lob = `<div class="duelbox"><h3>${s.winner ? `🏆 ${esc(((s.players.find(p => p.id === s.winner) || {}).name || '').replace(' (bot)', ''))} is the last fish floating!` : 'The Qwilfish wins this time.'}</h3>
        ${this.awardsHTML(s)}<div class="lb">${order.map(p => `<div><em>${p.place || '—'}</em><span>${esc(p.name)}</span><b>${p.answers} answers</b></div>`).join('')}</div>
        <div class="row">${this.mode !== 'online' || this.host ? '<button class="big-btn" id="qAgain">Play again</button>' : '<p class="msub">Waiting for the host…</p>'}<button class="ghost" id="qHome">Leave</button></div></div>`;
    } else this.paid = false;
    $('#qOver').innerHTML = lob;
    const st = $('#qStart'); if (st) st.onclick = () => this.ws.send({ t: 'start' });
    const ag = $('#qAgain'); if (ag) ag.onclick = () => { if (this.mode === 'online') this.ws.send({ t: 'again' }); else { this.showdown = false; this.ringNow = null; this.countIn(() => this.eng && this.eng.start(performance.now())); } };
    const hm = $('#qHome'); if (hm) hm.onclick = () => this.leave();
  },
};
$('#qForm').addEventListener('submit', e => {
  e.preventDefault(); const v = $('#qAns').value.trim(); if (!v || !Party.snap) return;
  $('#qSug').innerHTML = ''; $('#qSug').classList.remove('on');
  const sn = Party.snap, mine = Party.mode === 'online' ? sn.turn === Party.myId : true;
  if (!mine || sn.phase !== 'play' || Party.popping) { Party.nudgeUntil = performance.now() + 2000; setTimeout(() => Party.render(), 2050); const t = $('#qTurn'); t.textContent = '⏳ Not yet! Keep it ready, Enter sends it when the Qwilfish reaches you'; t.classList.remove('nudge'); void t.offsetWidth; t.classList.add('nudge'); return; }
  if (Party.mode === 'online') { Party.ws.send({ t: 'ans', text: v }); return; }
  const s = Party.eng.st, p = s.players[s.turn]; if (p.bot) return; Party.eng.answer(p.id, v, performance.now());
});
attachSuggest($('#qAns'), $('#qSug'), () => $('#qForm').requestSubmit(), () => Party.snap && Party.snap.phase === 'play' && !Party.snap.x);
$('#qLeave').addEventListener('click', () => Party.leave());
$('#qAns').addEventListener('input', e => Party.sendTyping(e.target.value));
document.querySelectorAll('#qEmo button').forEach(b => { b.innerHTML = PixEmo.html(b.dataset.e); b.addEventListener('click', () => Party.emote(b.dataset.e)); });
{ // menu icons are real pixel Pokémon, not emoji
  const ICONS = { unlBtn: 131, packBtn: 225, battleBtn: 107, partyBtn: 211, dexOpen: 479, shopBtn: 366, statsBtn: 369, moreBtn: 201 };
  const set = () => { for (const id in ICONS) { const mi = document.querySelector('#' + id + ' .mi'); if (mi) mi.innerHTML = PixSpr.img(ICONS[id], 'mihd'); } };
  if (atlas.complete && atlas.naturalWidth) set(); else atlas.addEventListener('load', set);
}
