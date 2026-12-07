// ================= SCORE BATTLE (1v1: same 7 prompts, higher score wins) =================
const BOTS = [['Swimmer Kai', 1], ['Fisher Ned', 0], ['Diver Mira', 2], ['Sailor Rex', 1], ['Swimmer Lu', 2], ['Beauty Coral', 1], ['Ace Trainer Vee', 3]];
const BOT_W = [[.34, .2, .2, .12, .05, .02, .07], [.22, .16, .24, .2, .1, .03, .05], [.14, .12, .24, .26, .16, .05, .03], [.08, .08, .2, .3, .24, .08, .02]];
const Duel = {
  opp: null, ws: null, room: null,
  async open() {
    if (typeof Flags !== 'undefined' && Flags.blocked('battle')) return;
    const online = await Net.detect(), st = store.get();
    let me = null, top = [];
    if (online) { try { me = await Net.api('me?id=' + myId()); top = (await Net.api('leaderboard')).top || []; } catch (e) {} }
    const r = me ? me.rating : null, rk = r ? rankOf(r) : null;
    openModal(`<button class="close">CLOSE ✕</button><h2>Score Battle</h2>
      <p class="msub">Same 7 prompts for both divers. Higher score wins. That's it.</p>
      ${online && me ? `<div class="rankcard"><i class="ball ${rk[2]}" style="width:44px;height:44px"></i><div><b>${esc(rk[1])} · ${Math.round(r)}</b><small>${me.games} ranked battles · ${me.wins} wins${me.games < 5 ? ` · placement ${me.games}/5` : ''}</small></div></div>` : ''}
      <div class="duelgrid">
        <div class="dcard"><h3>Public match</h3><p>${online ? 'Matched with a diver near your rating. Ranked: wins and losses move your points.' : 'Online matchmaking turns on once the site runs on its own server. For now, battle a practice bot (unranked).'}</p>
          <button class="big-btn" id="dQuick">${online ? 'Find an opponent' : 'Battle a bot'}</button></div>
        <div class="dcard"><h3>Private match</h3><p>Make a 4-letter code and send it to a friend. Unranked.</p>
          <button class="ghost" id="dCreate">Create a code</button>
          <form id="dJoin" class="joinrow"><input id="dCode" maxlength="4" placeholder="CODE" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="ghost">Join</button></form></div>
      </div>
      ${online && me ? Seasons.html(me) : ''}
      ${top.length ? `<h3 class="mh">Season leaderboard</h3><div class="lb">${top.slice(0, 15).map((p, i) => `<div><em>${i + 1}</em><span>${esc(p.name)}${p.v ? ' <i class="vchk" title="Claimed name">✓</i>' : ''}</span><b>${Math.round(p.rating)}</b></div>`).join('')}</div>` : ''}`);
    $('#dQuick').onclick = () => online ? this.quick() : this.bot();
    $('#dCreate').onclick = () => online ? this.createOnline() : this.createAsync();
    $('#dJoin').onsubmit = e => { e.preventDefault(); const c = cleanCode($('#dCode').value); if (c.length !== 4) return toast('Codes are 4 letters.'); online ? this.joinOnline(c) : this.playCode(c, null); };
  },
  list(code) { return PKS.pick7(CATS, PKS.mulberry(PKS.codeSeed(code))); },
  // ---------- offline: bot ----------
  bot() {
    const [name, lv] = BOTS[Math.floor(Math.random() * BOTS.length)], code = genCode(), r = PKS.mulberry(PKS.codeSeed(code + 'bot'));
    const tiers = Array.from({ length: 7 }, () => { let x = r(), k = 0; for (; k < 7; k++) { x -= BOT_W[lv][k]; if (x <= 0) break; } return k >= 6 ? -1 : k; });
    this.opp = { name: name + ' (bot)', tiers, bot: true, shown: 0 };
    this.go(code, 'Bot battle', g => this.panel(g.res.map(x => x.t), this.opp.tiers, this.opp.name, 'bot'));
  },
  // ---------- offline: async private via link ----------
  createAsync() { const code = genCode(); this.playCode(code, null); },
  playCode(code, opp) {
    this.opp = opp ? { ...opp, shown: 0 } : null;
    this.go(code, `Battle ${code}`, g => {
      const mine = g.res.map(x => x.t), s = store.get(); s.duels = s.duels || {}; s.duels[code] = { mine, at: todayKey() }; store.set(s);
      return opp ? this.panel(mine, opp.tiers, opp.name, 'async', code) : this.linkPanel(code, mine);
    });
  },
  go(code, label, onFinish) {
    startDive('duel', this.list(code), { label, onFinish: g => onFinish(g), hook: (ev, i) => this.progress(i) });
    this.strip();
  },
  progress(i) { if (this.opp && !this.opp.online) { this.opp.shown = i + 1; this.strip(); } },
  strip() {
    const el = $('#opp'); document.body.classList.toggle('opp-on', !!this.opp); if (!this.opp) { el.className = ''; el.innerHTML = ''; return; }
    const n = this.opp.shown || 0, sc = (this.opp.tiers || []).slice(0, n).reduce((a, t) => a + (t >= 0 ? PKS.PTS[t] : 0), 0);
    el.className = 'on'; el.innerHTML = `<span>vs <b>${esc(this.opp.name)}</b></span><span class="odots">${Array.from({ length: 7 }, (_, i) => i < n ? `<i class="${this.opp.tiers[i] < 0 ? 'miss' : 't' + this.opp.tiers[i]}"></i>` : (this.opp.ans && this.opp.ans[i] ? '<i class="wait">✓</i>' : '<i></i>')).join('')}</span><b>${sc}</b>`;
  },
  linkPanel(code, mine) {
    const nm = myName().replace(/[^A-Za-z0-9]/g, '').slice(0, 16) || 'Diver';
    const url = location.href.split('#')[0] + `#duel-${code}-${mine.map(t => t < 0 ? 'x' : t).join('')}-${nm}`;
    const sc = mine.reduce((a, t) => a + (t >= 0 ? PKS.PTS[t] : 0), 0);
    return `<div class="duelbox"><h3>Challenge sent? Not yet!</h3><p>Send this link to a friend. They'll dive the same 7 prompts and try to beat your <b>${sc}</b>.</p><input readonly value="${esc(url)}" class="linkin"><button class="ghost" data-copy="${esc(url)}">Copy challenge link</button></div>`;
  },
  panel(mine, theirs, name, kind, code) {
    const a = mine.reduce((s, t) => s + (t >= 0 ? PKS.PTS[t] : 0), 0), b = theirs.reduce((s, t) => s + (t >= 0 ? PKS.PTS[t] : 0), 0);
    const res = a > b ? 'win' : a < b ? 'loss' : 'tie';
    if (res === 'win' && kind !== 'seen') { Stats.unlock('duel'); Shop.grant(2, 'won a Score Battle'); }
    this.opp = null; this.strip();
    let reply = '';
    if (kind === 'async') { const nm = myName().replace(/[^A-Za-z0-9]/g, '').slice(0, 16) || 'Diver'; const url = location.href.split('#')[0] + `#duel-${code}-${mine.map(t => t < 0 ? 'x' : t).join('')}-${nm}`; reply = `<p>Send your result back so they see it too:</p><button class="ghost" data-copy="${esc(url)}">Copy reply link</button>`; }
    return `<div class="duelbox ${res}"><h3>${res === 'win' ? '🏆 You win!' : res === 'loss' ? `${esc(name)} wins` : "It's a tie!"}</h3>
      <div class="vs"><div><small>You</small><b>${a}</b><span>${mine.map(t => t < 0 ? '⬛' : TIERS[t].e).join('')}</span></div><em>vs</em><div><small>${esc(name)}</small><b>${b}</b><span>${theirs.map(t => t < 0 ? '⬛' : TIERS[t].e).join('')}</span></div></div>${reply}</div>`;
  },
  fromHash(h) {
    const m = /^#duel-([A-Z]{4})-([0-5x]{7})-([A-Za-z0-9]{1,16})$/.exec(h); if (!m) return false;
    const [, code, t, name] = m, tiers = [...t].map(c => c === 'x' ? -1 : +c), mine = (store.get().duels || {})[code];
    history.replaceState(null, '', location.pathname + location.search);
    if (mine) { openModal(`<button class="close">CLOSE ✕</button><h2>Battle ${code}</h2>${this.panel(mine.mine, tiers, name, 'seen')}`); return true; }
    const sc = tiers.reduce((s, x) => s + (x >= 0 ? PKS.PTS[x] : 0), 0);
    openModal(`<button class="close">CLOSE ✕</button><h2>${esc(name)} challenged you!</h2><p class="msub">Score Battle <b>${code}</b>: dive the same 7 prompts and beat <b>${sc}</b> points. Their answers stay hidden until you finish.</p><button class="big-btn" id="acceptDuel">Accept the battle</button>`);
    $('#acceptDuel').onclick = () => this.playCode(code, { name, tiers });
    return true;
  },
  resultHTML(m) {
    if (m.html) return m.html;
    const mine = m.scores[myId()] || { tiers: [] }, other = Object.entries(m.scores).find(([id]) => id !== myId()), delta = m.ratings && m.ratings[myId()];
    m.html = this.panel(mine.tiers, other ? other[1].tiers : [], other ? other[1].name : 'Opponent', 'online') + (delta ? `<p class="ratingchg">${delta.new >= delta.old ? '▲' : '▼'} ${Math.round(delta.new)} (${delta.new >= delta.old ? '+' : ''}${Math.round(delta.new - delta.old)}) · ${esc(rankOf(delta.new)[1])}</p>` : '');
    return m.html;
  },
  // ---------- online ----------
  async quick() { try { const { code } = await Net.api('quick', { mode: 'duel', id: myId() }); this.joinOnline(code, true); } catch (e) { toast('Matchmaking failed: ' + e.message); } },
  async createOnline() { try { const { code } = await Net.api('create', { mode: 'duel', private: true }); this.joinOnline(code); } catch (e) { toast('Could not create a room: ' + e.message); } },
  joinOnline(code, pub) {
    if (this.ws) this.ws.close();
    this.room = { code, pub, started: false, result: null };
    const link = location.href.split('#')[0] + '#join-' + code;
    openModal(`<button class="close" id="dLeave">LEAVE ✕</button><h2>${pub ? 'Finding an opponent…' : `Room ${code}`}</h2>
      <p class="msub" id="dStatus">${pub ? 'Looking for a diver near your rating.' : 'Share the code or link. The battle starts when both divers are in.'}</p>
      ${pub ? '<div class="sonarload"><i></i><i></i><i></i></div>' : `<div class="bigcode">${code}</div><button class="ghost" data-copy="${esc(link)}">Copy invite link</button>`}
      <div id="dPlayers" class="lb"></div>`);
    $('#dLeave').onclick = () => { this.ws && this.ws.close(); this.ws = null; };
    this.ws = Net.socket(code, 'duel', m => this.onMsg(m), () => toast('Lost connection to the battle.'));
  },
  onMsg(m) {
    if (m.t === 'lobby') { const el = $('#dPlayers'); if (el) el.innerHTML = m.players.map(p => `<div><em>${p.id === myId() ? '★' : '•'}</em><span>${esc(p.name)}</span><b>${p.rating ? Math.round(p.rating) : ''}</b></div>`).join(''); if (m.players.length === 2 && $('#dStatus')) $('#dStatus').textContent = 'Opponent found! Starting…'; }
    if (m.t === 'start') {
      const opp = m.players.find(p => p.id !== myId());
      this.opp = { name: opp ? opp.name : 'Opponent', tiers: [], ans: [], shown: 0, online: true };
      this.room.started = true; this.room.oppName = this.opp.name; closeModal();
      startDive('duel', this.list(m.code), { label: `Battle ${m.code}`, hook: (ev, i, res, text) => this.ws.send({ t: 'ans', i, text, miss: res.t < 0 }), onFinish: () => this.room.result ? this.resultHTML(this.room.result) : `<div id="duelLive" class="duelbox"><h3>Waiting for ${esc(this.room.oppName)} to surface…</h3></div>` });
      this.strip();
    }
    if (m.t === 'progress' && this.opp) { this.opp.ans = m.oppAnswered; this.opp.tiers = m.oppTiers; this.opp.shown = m.oppTiers.length; this.strip(); }
    if (m.t === 'result') {
      if (!this.room) return; this.room.result = m;
      const el = $('#duelLive'); if (el) el.outerHTML = this.resultHTML(m);
      this.ws && this.ws.close(); this.ws = null;
    }
    if (m.t === 'error') toast(m.msg);
  },
};
document.addEventListener('click', async e => { const b = e.target.closest('[data-copy]'); if (!b) return; try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied!'; } catch (er) { const i = b.parentElement.querySelector('.linkin'); if (i) { i.select(); } b.textContent = 'Select & copy the link above'; } });
