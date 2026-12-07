// ================= EXTRAS: ambient music, tutorial, results replay, countdown, daily crowd stats =================

// ---------- Ambient music: a soft pad that darkens as you dive ----------
const Music = {
  ctx: null, g: null, f: null, oscs: [], on: SET.music !== false, started: false, whaleAt: 0,
  start() {
    if (this.started || !this.on || SET.sound === false) return;
    try {
      const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.g = C.createGain(); this.g.gain.value = 0; this.f = C.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 1200; this.f.Q.value = .7;
      this.f.connect(this.g).connect(C.destination);
      [[110, 'sine', .5], [164.8, 'triangle', .22], [246.9, 'sine', .18], [55, 'sine', .35], [329.6, 'sine', .07]].forEach(([fr, ty, v], i) => {
        const o = C.createOscillator(), og = C.createGain(); o.type = ty; o.frequency.value = fr; o.detune.value = (i % 2 ? 6 : -6); og.gain.value = v; o.connect(og).connect(this.f); o.start(); this.oscs.push(o);
      });
      const lfo = C.createOscillator(), lg = C.createGain(); lfo.frequency.value = .07; lg.gain.value = 180; lfo.connect(lg).connect(this.f.frequency); lfo.start();
      this.g.gain.linearRampToValueAtTime(.05, C.currentTime + 4);
      this.started = true;
    } catch (e) { this.on = false; }
  },
  set(on) { this.on = on; SET.music = on; saveSet(); if (!this.ctx) { if (on) this.start(); return; } const t = this.ctx.currentTime; this.g.gain.cancelScheduledValues(t); this.g.gain.linearRampToValueAtTime(on && SET.sound !== false ? .05 : 0, t + 1); },
  update() {
    if (!this.started || !this.ctx) return;
    const d = Math.max(0, Math.min(7000, Scene.cam)), t = this.ctx.currentTime, k = d / 7000;
    this.f.frequency.setTargetAtTime(1300 - 1050 * Math.sqrt(k), t, 1.5);
    this.oscs.forEach((o, i) => o.detune.setTargetAtTime((i % 2 ? 6 : -6) - k * 220, t, 3));
    const want = this.on && SET.sound !== false ? .05 : 0; if (Math.abs(this.g.gain.value - want) > .01) this.g.gain.setTargetAtTime(want, t, .8);
    // distant whale song below the sunlit zone
    if (want && d > 400 && performance.now() > this.whaleAt) {
      this.whaleAt = performance.now() + 18000 + Math.random() * 22000;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
      const b = 260 + Math.random() * 120; o.type = 'sine'; o.frequency.setValueAtTime(b, t); o.frequency.exponentialRampToValueAtTime(b * .62, t + 2.6); o.frequency.exponentialRampToValueAtTime(b * .8, t + 4);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.025, t + 1); g.gain.linearRampToValueAtTime(0, t + 4.2);
      o.connect(f).connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + 4.4);
    }
  },
};
addEventListener('pointerdown', () => Music.start(), { once: true });
addEventListener('keydown', () => Music.start(), { once: true });
setInterval(() => Music.update(), 400);

// ---------- Results: tap any prompt to see its full answer sheet; highlight the best catch ----------
function sheetHTML(c, hit) {
  const by = [[], [], [], [], [], []]; c.a.forEach(([v, t], i) => by[t].push([c.x ? v[0] : MON[v].n, i === hit]));
  return [5, 4, 3, 2, 1, 0].map((t, k) => { const L = by[t]; if (!L.length) return ''; const max = t === 5 ? 4 : 12, mine = L.find(x => x[1]); let sh = L.slice(0, max); if (mine && !sh.includes(mine)) sh = [mine, ...sh.slice(0, max - 1)];
    return `<div class="tr" style="--i:${k}"><div class="tn" style="color:${TIERS[t].c}">${tierIcon(t, 26)}${esc(TIERS[t].n)} · ${TIERS[t].p}</div><div class="ex">${sh.map(([n, me]) => me ? `<mark>${esc(n)}</mark>` : esc(n)).join(', ')}${L.length > sh.length ? ` <small>+${L.length - sh.length} more</small>` : ''}</div></div>`; }).join('');
}
{
  const rr = renderResults;
  renderResults = async function (res, score, label, extra) {
    const out = await rr.apply(this, arguments);
    let best = -1, bt = -1; res.forEach((r, i) => { if (r.t > bt) { bt = r.t; best = i; } });
    [...$('#rList').children].forEach((row, i) => {
      const r = res[i]; if (i === best && bt >= 3) row.classList.add('best');
      if (r && r.ci != null) { row.classList.add('tap'); row.tabIndex = 0; row.onclick = () => { const c = CATS[r.ci]; openModal(`<button class="close">CLOSE ✕</button><h2>${esc(c.q)}</h2><p class="msub">Your answer: <b>${esc(r.label)}</b>${r.t >= 0 ? ` · ${esc(TIERS[r.t].n)} +${TIERS[r.t].p}` : ''} · ${c.a.length} valid answers</p>${c.h ? `<p class="msub">ⓘ ${esc(c.h)}</p>` : ''}<div id="sheet" class="show">${sheetHTML(c, r.hit)}</div>`); }; row.onkeydown = e => { if (e.key === 'Enter') row.click(); }; }
    });
    return out;
  };
}

// ---------- Home: next-dive countdown ----------
{
  const rh = renderHome;
  renderHome = function () {
    rh.apply(this, arguments);
    const d = (store.get().daily || {})[todayKey()]; const el = $('#nextDive');
    if (d) { const tick = () => { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); const s = Math.max(0, (m - n) / 1000 | 0); const tm = new Date(); tm.setDate(tm.getDate() + 1); const tk = `${tm.getFullYear()}-${String(tm.getMonth() + 1).padStart(2, '0')}-${String(tm.getDate()).padStart(2, '0')}`, pn = planFor(tk); el.textContent = `Next ${pn.kind === 'daily' ? 'Daily Dive' : pn.kind === 'abyss' ? '🌑 Abyss Dive' : '🎨 ' + pn.title} in ${Math.floor(s / 3600)}h ${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`; }; tick(); clearInterval(this._cd); this._cd = setInterval(tick, 1000); el.hidden = false; }
    else el.hidden = true;
    Net.detect().then(on => { if (!on) return; Net.api('daily/board?day=' + todayKey() + '&id=' + myId()).then(b => { if (!b || !b.total || $('#homeStats .lbstat')) return; $('#homeStats').insertAdjacentHTML('beforeend', `<div class="lbstat lbopen" role="button" tabindex="0"><b>🏆 ${fmt(b.total)}</b>divers today</div>`); }).catch(() => {}); });
  };
}

// ---------- First-visit tutorial ----------
const Tutorial = {
  steps: [
    ['🌊 Welcome, diver!', 'Each dive has <b>7 prompts</b>. For each one, type <b>one</b> Pokémon (or thing) that fits. You get 25 seconds after a 3-second look.'],
    ['🎣 Rare answers sink deep', 'Obvious answers barely score. Rare ones send your Magikarp plunging. Every point is 10 metres, and 700 points reaches Kyogre’s trench at 7,000 m.'],
    ['__LADDER__', ''],
    ['✍️ Little helpers', 'Typos are forgiven, and “Mega Charizard X” or “farfetchd” still count. Type 3 letters for name suggestions. Wrong answers don’t end your turn, so keep trying until the timer runs out.'],
    ['🐡 Bring friends', '<b>Score Battle</b>: same 7 prompts, higher score wins. <b>Qwilfish Party</b>: pass the swelling Qwilfish before it pops. Earn <b>pearls</b> to unlock oceans and divers.'],
  ],
  open(i = 0) {
    const [t, b] = this.steps[i], last = i === this.steps.length - 1;
    const body = t === '__LADDER__' ? `<h2>🏅 The six tiers</h2><div class="ladder">${TIERS.map((x, k) => `<div>${tierIcon(k, 44)}<span><b style="color:${x.c}">${esc(x.n)}</b><small>${esc(x.d)}</small></span><em style="color:${x.c}">${x.p}</em></div>`).reverse().join('')}</div>` : `<h2>${t}</h2><p class="tutp">${b}</p>`;
    openModal(`<div class="tutdots">${this.steps.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>${body}<div class="row tutnav">${i ? '<button class="ghost" id="tBack">‹ Back</button>' : '<button class="ghost" id="tSkip">Skip</button>'}<button class="big-btn" id="tNext">${last ? 'Start my first dive' : 'Next ›'}</button></div>`);
    $('#mBody').animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' });
    const done = () => { const s = store.get(); s.tut = 1; store.set(s); };
    $('#tNext').onclick = () => { if (last) { done(); closeModal(); $('#dailyBtn').click(); } else this.open(i + 1); };
    const bk = $('#tBack'); if (bk) bk.onclick = () => this.open(i - 1);
    const sk = $('#tSkip'); if (sk) sk.onclick = () => { done(); closeModal(); };
  },
  // only ever on the home screen with nothing else open; if the diver is busy, wait until they're back home
  maybe() {
    if (store.get().tut || Object.keys(store.get().daily || {}).length) return;
    setTimeout(() => { const home = $('#home') && $('#home').classList.contains('show'), modal = $('#modal').classList.contains('show'); if (home && !modal && !G && !Party.mode && !INTRO_ON && !document.getElementById('nameGate') && !document.querySelector('#eggCine.on,#eggVeil:not([hidden])') && !(typeof Boss !== 'undefined' && Boss.active)) this.open(0); else this.later = true; }, 400);
  },
};

// ---------- Daily crowd stats: "% of today's divers said this" + daily leaderboard (needs the online server) ----------
const Crowd = {
  pending: {},
  send(i, text, miss) {
    if (!Net.online || !G) return;
    if (G.mode !== 'daily') { if (!miss && ['unlimited', 'pack', 'archive'].includes(G.mode) && typeof G.list[i] === 'number') Net.api('tally', { id: myId(), ci: G.list[i], text }).catch(() => {}); return; }
    this.pending[todayKey() + i] = Outbox.send('daily/answer', { day: todayKey(), id: myId(), i, text, miss }).catch(() => null);
  },
  async decorate(i) {
    const p = this.pending[todayKey() + i]; if (!p) return; const r = await p;
    if (!r || !G || G.idx !== i || G.mode !== 'daily') return;
    const pct = r.pct >= .995 ? '100%' : r.pct >= .1 ? Math.round(r.pct * 100) + '%' : (r.pct * 100).toFixed(1) + '%';
    const txt = r.total <= 1 ? "📊 You're the first diver to answer this today!" : r.label === '__miss' ? `📊 ${pct} of today's divers missed this one too.` : `📊 ${pct} of today's divers said this (${fmt(r.same)} of ${fmt(r.total)}).`;
    const el = $('#why'); const s = document.createElement('span'); s.className = 'crowd'; s.textContent = txt; el.appendChild(s);
    s.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 400 });
  },
  async finish() {
    if (!(await Net.detect())) return null;
    try { return await Promise.race([Outbox.send('daily/finish', { day: todayKey(), id: myId(), name: myName() }), new Promise(r => setTimeout(() => r(null), 3500))]); } catch (e) { return null; }
  },
  rows(top, flags) { return top.map(r => `<div class="${r.me ? 'me' : ''}"><em>${r.rank}</em><span>${esc(r.name)}${r.v ? ' <i class="vchk" title="Claimed name">✓</i>' : ''}${r.me ? ' (you)' : flags ? ` <button class="flag" data-flag="${esc(r.name)}" title="Report this name" aria-label="Report the name ${esc(r.name)}">⚑</button>` : ''}<small>${String(r.tiers || '').split(',').map(t => +t < 0 ? '⬛' : (TIERS[+t] || {}).e || '').join('')}</small></span><b>${r.score}</b></div>`).join(''); },
  panel(b) {
    if (!b || !b.total) return '';
    const me = b.me, top = me ? Math.max(1, Math.round(me.rank / b.total * 100)) : 0;
    return `<div class="lbpanel"><h3>🏆 Daily Dive #${diveNo()} leaderboard</h3>
      ${me ? `<p class="lbme">You're <b>#${me.rank}</b> of ${fmt(b.total)} divers today${b.total > 2 && top <= 50 ? ` · top ${top}%` : ''} · average ${b.avg}</p>` : `<p class="lbme">${fmt(b.total)} divers today · average ${b.avg}</p>`}
      <div class="lb">${this.rows(b.top.slice(0, 5))}</div>${(b.leagues || []).map(l => l.board && l.board.me ? `<p class="lbleague">👥 <b>${esc(l.name)}</b>: #${l.board.me.rank} of ${l.board.total}</p>` : '').join('')}<button class="ghost lbopen" type="button">See the full leaderboard</button></div>`;
  },
  async open(code) {
    openModal(`<button class="close">CLOSE ✕</button><h2>🏆 Today's leaderboard</h2><div class="tabs" id="lbTabs"></div><div id="lbBody"><p class="msub">Loading…</p></div>`);
    if (!(await Net.detect())) { $('#lbTabs').remove(); $('#lbBody').innerHTML = '<p class="msub">The daily leaderboard goes live once Pokrillion runs on its own server (see the README). Every Daily Dive score lands here, ranked, plus friend leagues.</p>'; return; }
    let mine = []; try { mine = (await Net.api('fl/mine?id=' + myId())).leagues || []; } catch (e) {}
    const tabs = [[null, '🌍 Everyone'], ...mine.map(l => [l.code, '👥 ' + l.name])];
    $('#lbTabs').innerHTML = tabs.map(([c, n]) => `<button class="tab${c === (code || null) ? ' on' : ''}" data-lb="${c || ''}">${esc(n)}</button>`).join('') + '<button class="tab" data-lbl="1">＋ League</button>';
    $('#lbTabs').onclick = e => { const t = e.target.closest('[data-lb]'); if (t) this.open(t.dataset.lb || null); if (e.target.closest('[data-lbl]')) Leagues.open(); };
    try {
      const b = await Net.api('daily/board?day=' + todayKey() + '&id=' + myId() + (code ? '&code=' + code : ''));
      const lg = mine.find(l => l.code === code), pl = planFor(todayKey());
      $('#lbBody').innerHTML = (b.total ? `<p class="msub">${pl.kind === 'daily' ? 'Daily Dive' : esc(pl.title)} #${diveNo()}${lg ? ' · ' + esc(lg.name) : ''} · ${fmt(b.total)} diver${b.total === 1 ? '' : 's'} · average ${b.avg}${b.me ? ` · you're #${b.me.rank}` : ' · play today’s dive to get ranked'}</p><div class="lb big">${this.rows(b.top, true)}</div>`
        : `<p class="msub">${lg ? 'Nobody in this league has finished today’s dive yet.' : 'Nobody has finished today’s dive yet. Be the first!'}</p>`)
        + (lg ? `<div class="row" style="margin-top:12px"><button class="ghost" data-copy="${esc(Leagues.link(lg.code))}">Copy invite link</button><span class="msub">Code <b>${lg.code}</b> · ${lg.members} diver${lg.members === 1 ? '' : 's'}</span></div>` : '');
    } catch (e) { $('#lbBody').innerHTML = '<p class="msub">Could not load the leaderboard right now.</p>'; }
  },
};
document.addEventListener('click', e => { if (e.target.closest('.lbopen')) Crowd.open(); });

document.addEventListener('click', async e => {
  const f = e.target.closest('[data-flag]'); if (!f) return; e.stopPropagation();
  if (f.dataset.sure !== '1') { f.dataset.sure = '1'; f.textContent = 'Report?'; f.classList.add('sure'); setTimeout(() => { if (f.isConnected) { f.dataset.sure = ''; f.textContent = '⚑'; f.classList.remove('sure'); } }, 3500); return; }
  try { await Net.api('report-name', { name: f.dataset.flag, id: myId() }); toast('Thanks. That name was sent for review.'); } catch (er) { toast('Could not send the report.'); }
  f.remove();
});

// a tutorial that was skipped because the diver was busy shows the next time they land on home
{ const gh = goHome; goHome = function (...a) { const r = gh.apply(this, a); if (Tutorial.later && !store.get().tut) { Tutorial.later = false; setTimeout(() => Tutorial.maybe(), 600); } return r; }; }
