// Shared between the browser and the Cloudflare server (no DOM here).
(function (root) {
  const nrm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/♀/g, 'f').replace(/♂/g, 'm').toLowerCase().replace(/pok[eé]mon/g, '').replace(/[^a-z0-9]/g, '');
  const MODS = new Set(['mega', 'primal', 'gigantamax', 'gmax', 'alolan', 'alola', 'galarian', 'galar', 'hisuian', 'hisui', 'paldean', 'paldea', 'shadow', 'shiny', 'origin', 'therian', 'incarnate', 'baby', 'a', 'an', 'the']);
  function dl(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    const d = []; for (let i = 0; i <= a.length; i++) d[i] = [i]; for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) { let rm = 99; for (let j = 1; j <= b.length; j++) { const c = a[i - 1] === b[j - 1] ? 0 : 1; d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); rm = Math.min(rm, d[i][j]); } if (rm > max) return max + 1; }
    return d[a.length][b.length];
  }
  const tol = k => k.length <= 4 ? 0 : k.length <= 7 ? 1 : 2;
  function fuzzy(key, keys, val = k => k) { let best = null, bd = 99, tie = false; for (const k of keys) { const m = Math.min(tol(key), tol(k)); if (m === 0) continue; const d = dl(key, k, m); if (d > m) continue; if (d < bd) { bd = d; best = k; tie = false; } else if (d === bd && val(k) !== val(best)) tie = true; } return tie ? null : best; }
  function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const codeSeed = code => { let h = 2166136261; for (const c of code) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const FAM_W = { type: 2, color: 1.2, gen: 1, combo: 3, shape: 1, dex: 1.4, legend: 1.6, group: 1.6, forms: 2, go: 2, anime: 2, evo: 1.1, stats: 1, size: .8, ability: 1, name: 1.5, real: 1.3, world: 1, people: 1, games: .6, moves: 1.2 };
  const n0 = c => c.n0 || c.a.length;
  function pick7(CATS, r, filter, skipNew) {
    let pool = CATS.map((c, i) => i).filter(i => (!filter || filter(CATS[i])) && n0(CATS[i]) >= 6 && !(skipNew && (typeof skipNew === 'function' ? skipNew(CATS[i], i) : CATS[i].v2)));
    const out = [], usedF = {};
    for (let n = 0; n < 7 && pool.length; n++) {
      const fams = {}; pool.forEach(i => { const f = CATS[i].f; if ((usedF[f] || 0) < (filter ? 3 : 1)) fams[f] = 1; });
      let fl = Object.keys(fams); if (!fl.length) fl = [...new Set(pool.map(i => CATS[i].f))];
      const tot = fl.reduce((s, f) => s + (FAM_W[f] || 1), 0); let x = r() * tot, fam = fl[0];
      for (const f of fl) { x -= FAM_W[f] || 1; if (x <= 0) { fam = f; break; } }
      const opts = pool.filter(i => CATS[i].f === fam && (filter || n0(CATS[i]) >= 8));
      const ch = (opts.length ? opts : pool.filter(i => CATS[i].f === fam))[Math.floor(r() * (opts.length || 1))] ?? pool[0];
      out.push(ch); usedF[fam] = (usedF[fam] || 0) + 1; pool = pool.filter(i => i !== ch);
    }
    return out;
  }
  // ----- Pokémon forms -----
  // A form (Alolan Ninetales, Mega Charizard X…) is its own answer when it fits a prompt its normal version doesn't.
  // c.fl marks form-level prompts (type, color, stats, size, ability); c.fo lists forms that fit there but count as
  // their normal version. On every other prompt, a form simply counts as its normal species.
  function pickHit(c, ids, FI, name) {
    for (const id of ids) { const h = c.a.findIndex(x => x[0] === id); if (h >= 0) return { hit: h, interp: '' }; }
    for (const id of ids) { const b = FI.base[id]; if (b && (!c.fl || (c.fo && c.fo.includes(id)))) { const h = c.a.findIndex(x => x[0] === b); if (h >= 0) return { hit: h, interp: name(b), why: 'fold' }; } }
    for (const id of ids) { const fs = FI.forms[id]; if (fs) { const h = c.a.findIndex(x => fs.includes(x[0])); if (h >= 0) return { hit: h, interp: name(c.a[h][0]), why: 'form' }; } }
    return null;
  }
  // Matcher used by the server (the browser has an identical one in core.js)
  function createMatcher(data) {
    const MON = {}, IDX = new Map(), FI = { base: {}, forms: {} };
    const add = (k, id) => { if (!k) return; const a = IDX.get(k) || []; if (!a.includes(id)) a.push(id); IDX.set(k, a); };
    data.mons.forEach(([i, n, , , , , , b, , al]) => { MON[i] = n; add(nrm(n), i); if (b) { FI.base[i] = b; (FI.forms[b] = FI.forms[b] || []).push(i); (al || []).forEach(x => add(nrm(x), i)); } });
    [['nidoran', 29], ['nidoran', 32], ['nidoranfemale', 29], ['nidoranmale', 32], ['farfetched', 83], ['sirfetched', 865]].forEach(([k, i]) => add(k, i));
    function keysOf(input) { const raw = input.toLowerCase().replace(/[-_]/g, ' ').split(/\s+/).filter(Boolean); const keys = [nrm(input)]; const tk = raw.filter(w => !MODS.has(w)); keys.push(nrm(tk.join(' '))); if (tk.length > 1 && /^[xyz]$/.test(tk[tk.length - 1])) keys.push(nrm(tk.slice(0, -1).join(' '))); return keys.filter(Boolean); }
    function label(c, hit) { return c.x ? c.a[hit][0][0] : MON[c.a[hit][0]]; }
    function match(c, v, used) {
      const U = i => used && used.has(i);
      if (c.x) {
        const k = nrm(v); let hit = c.a.findIndex(([al]) => al.some(x => nrm(x) === k)), interp = '';
        if (hit < 0) { const keys = new Map(); c.a.forEach(([al], i) => al.forEach(x => keys.set(nrm(x), i))); const f = fuzzy(k, keys.keys(), x => keys.get(x)); if (f) { hit = keys.get(f); interp = label(c, hit); } }
        if (hit < 0) return { err: `"${v}" isn't on our list.`, cls: 'bad' };
        if (U(hit)) return { err: `${label(c, hit)} was already used!`, cls: 'meh' };
        return { hit, interp };
      }
      const keys = keysOf(v);
      if (!keys.length) return { err: 'Type a Pokémon name (letters, not just symbols).', cls: 'bad' };
      for (const k of keys) if (IDX.has(k)) { const ids = IDX.get(k), r = pickHit(c, ids, FI, i => MON[i]); if (!r) return { err: `${MON[ids[0]]} doesn't fit.`, cls: 'meh' }; if (U(r.hit)) return { err: `${MON[c.a[r.hit][0]]} was already used!`, cls: 'meh' }; return r; }
      const last = keys[keys.length - 1], ck = new Map(); c.a.forEach(([id], i) => ck.set(nrm(MON[id]), i));
      const f = fuzzy(last, ck.keys(), x => ck.get(x)); if (f) { const hit = ck.get(f); if (U(hit)) return { err: `${MON[c.a[hit][0]]} was already used!`, cls: 'meh' }; return { hit, interp: MON[c.a[hit][0]] }; }
      return { err: `We don't know "${v}".`, cls: 'bad' };
    }
    // find a Pokémon id from typed text (used by the answer-review page)
    function find(v) { for (const k of keysOf(v)) if (IDX.has(k)) return IDX.get(k)[0]; const f = fuzzy(nrm(v), IDX.keys(), x => IDX.get(x)[0]); return f ? IDX.get(f)[0] : null; }
    return { match, label, MON, find };
  }
  const PTS = [10, 15, 30, 60, 85, 100];
  // ---------- Daily plan: normal days, Sunday Abyss Dive, Wednesday theme day ----------
  const SPECIAL_FROM = '2026-12-06';
  const THEMES = [
    ['Pokémon GO Day', 'Raids, items, events and everything GO.', ['go']],
    ['Anime Day', 'Ash, Team Rocket and the trainers of the show.', ['anime', 'people']],
    ['Legends & Forms Day', 'Legendaries, regional forms, Megas and more.', ['legend', 'forms', 'group']],
    ['Battle Day', 'Moves, abilities and stats.', ['moves', 'ability', 'stats']],
    ['Name Game Day', 'Letters, lengths and what names hide.', ['name']],
    ['Looks Day', 'Colors, shapes, sizes and real-world lookalikes.', ['color', 'shape', 'size', 'real']],
    ['Pokédex Day', 'Generations, Dex numbers and evolutions.', ['dex', 'gen', 'evo']],
    ['Type Day', 'Types and type combos only.', ['type', 'combo']],
  ];
  const HARD_NO = new Set(['type', 'color', 'gen', 'world', 'games']);
  const daySeed = day => +day.replace(/-/g, '') * 2654435761 % 4294967296;
  const V3_FROM = '2026-12-06'; // the big prompt pack (letters, regional forms, stage/size/stat mixes) joins the Daily from this day
  const FORMS_FROM = '2026-12-03'; // prompts added with Pokémon forms join the Daily Dive from this day (older dives never change)
  function dailyPlan(CATS, day) {
    const r = mulberry(daySeed(day)), old = c => (day < FORMS_FROM && c.v2) || (day < V3_FROM && c.v3);
    if (day >= SPECIAL_FROM) {
      const dt = Date.parse(day + 'T12:00:00Z'), wd = new Date(dt).getUTCDay();
      if (wd === 0) return { list: pick7(CATS, r, c => !HARD_NO.has(c.f) && n0(c) <= 30, old), kind: 'abyss', title: 'Abyss Dive', blurb: 'Sunday special: only the hardest prompts. Bring your deepest cuts.' };
      if (wd === 3) { const wk = Math.floor((dt - Date.parse('2026-12-09T12:00:00Z')) / 6048e5), th = THEMES[((wk % THEMES.length) + THEMES.length) % THEMES.length]; return { list: pick7(CATS, r, c => th[2].includes(c.f), old), kind: 'theme', title: th[0], blurb: 'Wednesday theme: ' + th[1] }; }
    }
    return { list: pick7(CATS, r, null, old), kind: 'daily', title: 'Daily Dive' };
  }
  // ---------- Live overlay: answers added by review + rarity learned from real divers ----------
  // live = { v, add: [[catIndex, value, tier]], tiers: { catIndex: [total, [[answerIndex, tier, sharePerMille], ...]] } }
  function baseOf(CATS) { return CATS.map(c => { if (!c.n0) c.n0 = c.n || c.a.length; return c.a.map(x => x.slice()); }); }
  function applyLive(CATS, BASE, live) {
    CATS.forEach((c, i) => { c.a = BASE[i].map(x => x.slice()); delete c.real; });
    if (!live) return;
    for (const [ci, val, tier] of live.add || []) {
      const c = CATS[ci]; if (!c) continue;
      if (c.x) { const al = [].concat(val).map(String); if (!c.a.some(([v]) => v.some(x => al.some(y => nrm(x) === nrm(y))))) c.a.push([al, tier, 0]); }
      else if (!c.a.some(([id]) => id === +val)) c.a.push([+val, tier, 0]);
    }
    for (const [ci, [total, rows]] of Object.entries(live.tiers || {})) { const c = CATS[ci]; if (!c) continue; c.real = total; for (const [ai, t, sh] of rows) if (c.a[ai]) { c.a[ai][1] = t; c.a[ai][2] = sh; } }
  }
  // ---------- Qwilfish Party engine (hot potato) ----------
  class PartyEngine {
    constructor({ cats, match, label, rnd, opts, state }) {
      this.cats = cats; this.match = match; this.label = label; this.rnd = rnd || Math.random;
      this.o = Object.assign({ startHearts: 1, maxHearts: 4, minTurn: 8000, fuseMin: 12000, fuseMax: 30000, meter: 200, fair: false, promptMax: 60000, popsPerPrompt: 2 }, opts || {});
      this.s = state || { phase: 'lobby', players: [], prompt: -1, used: [], usedList: [], turn: 0, fuseStart: 0, fuseEnd: 0, pops: 0, seenPrompts: [], seq: 0, log: [], winner: null };
      this.events = [];
      if (!this.pool) this.pool = cats.map((c, i) => i).filter(i => cats[i].a.length >= 25);
    }
    get st() { return this.s; }
    player(id) { return this.s.players.find(p => p.id === id); }
    addPlayer(id, name, bot = false) { if (this.player(id)) { this.player(id).gone = false; return; } if (this.s.phase !== 'lobby' || this.s.players.length >= 10) return false; this.s.players.push({ id, name, bot, hearts: this.o.startHearts, meter: 0, alive: true, place: 0, answers: 0, best: -1, gone: false }); this.bump(); return true; }
    removePlayer(id, now) { const p = this.player(id); if (!p) return; if (this.s.phase === 'lobby') { this.s.players = this.s.players.filter(x => x.id !== id); } else { p.gone = true; if (p.alive) { p.alive = false; p.hearts = 0; this.place(p); if (this.cur() === p) this.next(now, true); this.checkOver(); } } this.bump(); }
    alive() { return this.s.players.filter(p => p.alive); }
    cur() { return this.s.players[this.s.turn]; }
    newPrompt(now, why) {
      const avail = this.pool.filter(i => !this.s.seenPrompts.includes(i));
      const pick = (avail.length ? avail : this.pool)[Math.floor(this.rnd() * (avail.length || this.pool.length))];
      this.s.prompt = pick; this.s.seenPrompts.push(pick); this.s.used = []; this.s.usedList = []; this.s.pops = 0; this.s.promptStart = now || 0;
      this.events.push({ e: 'prompt', q: this.cats[pick].q, why: why || 'start' });
    }
    fuse(now) { this.s.fuseStart = now; this.s.fuseEnd = now + (this.o.fair ? 12000 : this.o.fuseMin + this.rnd() * (this.o.fuseMax - this.o.fuseMin)); }
    start(now) {
      if (this.s.players.length < 1) return false;
      this.s.players.forEach(p => { p.hearts = this.o.startHearts; p.meter = 0; p.alive = !p.gone; p.place = 0; p.answers = 0; p.best = -1; });
      this.s.players = this.s.players.filter(p => !p.gone);
      this.s.phase = 'play'; this.s.seenPrompts = []; this.s.winner = null; this.s.turn = Math.floor(this.rnd() * this.s.players.length);
      this.newPrompt(now, 'start'); this.fuse(now); this.s.turnStart = now; this.events.push({ e: 'start' }); this.bump(); return true;
    }
    next(now, skipFuseCheck) {
      const n = this.s.players.length; if (!this.alive().length) return;
      let t = this.s.turn; for (let k = 0; k < n; k++) { t = (t + 1) % n; if (this.s.players[t].alive) break; }
      this.s.turn = t; this.s.turnStart = now;
      if (!skipFuseCheck && this.s.fuseEnd - now < this.o.minTurn) this.s.fuseEnd = now + this.o.minTurn;
      if (this.o.fair) this.s.fuseEnd = now + 12000;
    }
    answer(id, text, now) {
      if (this.s.phase !== 'play') return { err: 'Not playing.' };
      const p = this.cur(); if (!p || p.id !== id) return { err: 'Not your turn!' };
      const c = this.cats[this.s.prompt], m = this.match(c, text, new Set(this.s.used));
      if (m.err) { this.events.push({ e: 'reject', id, msg: m.err, text: String(text).slice(0, 30) }); return m; }
      const tier = c.a[m.hit][1], pts = PTS[tier], lab = this.label(c, m.hit);
      this.s.used.push(m.hit); this.s.usedList.unshift({ l: lab, t: tier, by: p.name }); if (this.s.usedList.length > 40) this.s.usedList.pop();
      p.answers++; p.best = Math.max(p.best, tier); p.meter += pts;
      let heart = false; if (p.meter >= this.o.meter) { if (p.hearts < this.o.maxHearts) { p.hearts++; heart = true; } p.meter = p.hearts >= this.o.maxHearts ? Math.min(p.meter - this.o.meter, this.o.meter - 1) : p.meter - this.o.meter; }
      this.events.push({ e: 'ok', id, name: p.name, label: lab, tier, heart, interp: m.interp });
      if (this.s.used.length >= c.a.length * .7) this.newPrompt(now, 'used');
      else if (now - (this.s.promptStart || 0) >= this.o.promptMax) this.newPrompt(now, 'time');
      this.next(now); this.bump();
      return { ok: true, tier, label: lab, heart, interp: m.interp };
    }
    place(p) { p.place = this.alive().length + 1; }
    checkOver() {
      const al = this.alive(), solo = this.s.players.length === 1;
      if ((solo && !al.length) || (!solo && al.length <= 1)) { this.s.phase = 'over'; if (al[0]) { al[0].place = 1; this.s.winner = al[0].id; } this.events.push({ e: 'over', winner: al[0] ? al[0].name : null }); this.bump(); return true; }
      return false;
    }
    tick(now) {
      if (this.s.phase !== 'play' || now < this.s.fuseEnd) return false;
      const p = this.cur(); p.hearts--; this.s.pops++;
      const out = p.hearts <= 0; if (out) { p.alive = false; this.place(p); }
      this.events.push({ e: 'pop', id: p.id, name: p.name, out });
      if (this.checkOver()) return true;
      if (this.s.pops >= this.o.popsPerPrompt) this.newPrompt(now, 'pops');
      else if (now - (this.s.promptStart || 0) >= this.o.promptMax) this.newPrompt(now, 'time');
      this.next(now, true); this.fuse(now); this.bump(); return true;
    }
    bump() { this.s.seq++; }
    snapshot() { const s = this.s, c = this.cats[s.prompt]; return { phase: s.phase, q: c ? c.q : '', n: c ? c.a.length : 0, x: c ? !!c.x : false, used: s.used.length, usedList: s.usedList.slice(0, 24), players: s.players.map(p => ({ id: p.id, name: p.name, bot: p.bot, hearts: p.hearts, meter: p.meter, alive: p.alive, place: p.place, answers: p.answers, gone: p.gone })), turn: s.players[s.turn] ? s.players[s.turn].id : null, fuseStart: s.fuseStart, seq: s.seq, winner: s.winner, promptStart: s.promptStart || 0, pops: s.pops, opts: { meter: this.o.meter, maxHearts: this.o.maxHearts, fair: this.o.fair, promptMax: this.o.promptMax, popsPerPrompt: this.o.popsPerPrompt } }; }
  }
  root.PKS = { nrm, dl, fuzzy, mulberry, codeSeed, pick7, createMatcher, PartyEngine, PTS, pickHit, dailyPlan, applyLive, baseOf, THEMES };
})(typeof globalThis !== 'undefined' ? globalThis : window);
