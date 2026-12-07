// ================= LIVE FEATURES =================
// Live overlay (answer fixes + real rarity), accounts, friend leagues, ranked seasons,
// shiny swimmers, the stats page and the share image. Online parts quietly hide when there is no server.

// ---------- Live overlay: answers added on the review page + rarity learned from real divers ----------
const Live = {
  data: null,
  async load() {
    try {
      if (!(await Promise.race([Net.detect(), new Promise(r => setTimeout(() => r(false), 2500))]))) return;
      const live = await Promise.race([Net.api('live'), new Promise(r => setTimeout(() => r(null), 3000))]);
      if (live && (live.add || live.tiers)) { PKS.applyLive(CATS, BASE, live); this.data = live; }
    } catch (e) {}
  },
};

// ---------- Maintenance: the owner can warn everyone, then pause online play (or the whole game) during an update ----------
const Maint = {
  m: null, at: 0, iv: null,
  start() { if (this.iv) return; this.iv = setInterval(() => this.poll(), 60e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) this.poll(); }); addEventListener('online', () => { this.poll(); Outbox.flush(); }); this.poll(); setInterval(() => this.paint(), 1000); },
  async poll(force) {
    if (!force && Date.now() - this.at < 20e3) return; this.at = Date.now();
    if (!(await Net.detect())) return;
    try { const r = await fetch('/api/status', { cache: 'no-store' }); if (!r.ok) throw 0; const j = await r.json(); const was = this.m; this.m = j.maint; if (!this.m) sessionStorage.removeItem('pkr_maintBypass'); if (this.m) this.m.skew = Date.now() - (j.now || Date.now()); if (was && !this.m) toast('✅ The update is done. Thanks for waiting!', 4000); Outbox.flush(); }
    catch (e) { /* server restarting mid-deploy: keep the last state */ }
    this.paint();
  },
  on() { return !!this.m && Date.now() - (this.m.skew || 0) >= this.m.at; },
  blocksOnline() { return this.on(); },
  blocksAll() { return this.on() && this.m.mode === 'all' && !sessionStorage.getItem('pkr_maintBypass'); }, // everyone sees the pause, admins included (they can choose to play anyway)
  paint() {
    let bar = $('#maintBar'), ov = $('#maintOv'); const m = this.m;
    if (!m) { if (bar) bar.remove(); if (ov) ov.remove(); return; }
    const left = m.at - (Date.now() - (m.skew || 0)), mm = Math.max(0, Math.floor(left / 60e3)), ss = Math.max(0, Math.floor(left / 1e3) % 60);
    if (!bar) { bar = document.createElement('div'); bar.id = 'maintBar'; bar.setAttribute('role', 'status'); document.body.appendChild(bar); }
    const msg = m.msg ? ` ${m.msg}` : '';
    bar.innerHTML = left > 0
      ? `<b>🛠 Update in ${mm}:${String(ss).padStart(2, '0')}</b><span>${m.mode === 'all' ? 'The game will pause for about ' + m.eta + ' min. Finish your dive!' : 'Online play pauses for about ' + m.eta + ' min. Solo dives keep working.'} Your progress is saved.${esc(msg)}</span>`
      : `<b>🛠 Updating now</b><span>${m.mode === 'all' ? 'Back in about ' + m.eta + ' min.' : 'Online play is paused for about ' + m.eta + ' min. Solo dives still work!'}${esc(msg)}</span>`;
    bar.className = left > 0 && left < 60e3 ? 'hot' : '';
    const inHall = typeof Origin !== 'undefined' && Origin.phase && Origin.phase !== 'off';
    if (this.blocksAll() && !inHall && !(typeof G !== 'undefined' && G && !G.done)) {
      if (!ov) { ov = document.createElement('div'); ov.id = 'maintOv'; document.body.appendChild(ov); }
      ov.innerHTML = `<div class="card"><div class="mgear">${PixSpr && PixSpr.img ? PixSpr.img(137, 'mspr') : ''}</div><h2>Pokrillion is getting an update</h2><p>We'll be back in about <b>${m.eta} minutes</b>.${esc(msg)}</p><p class="fine">Your pearls, partners and streak are saved. Nothing is lost.</p><button class="big-btn" type="button" onclick="Maint.poll(true)">Check again</button>${sessionStorage.getItem('origin-token') ? '<p class="fine" style="margin-top:14px">You\'re signed into the Hall. <button class="linkbtn" type="button" onclick="sessionStorage.setItem(\'pkr_maintBypass\',1);Maint.paint()">Play anyway (admin test)</button></p>' : ''}</div>`;
    } else if (ov) ov.remove();
  },
};
// Answers that couldn't reach the server (e.g. mid-update) wait here and are sent again later.
const Outbox = {
  get() { try { return JSON.parse(localStorage.getItem('pokrillion:outbox') || '[]'); } catch (e) { return []; } },
  set(q) { try { localStorage.setItem('pokrillion:outbox', JSON.stringify(q.slice(-60))); } catch (e) {} },
  add(path, body) { const q = this.get(); q.push({ path, body, t: Date.now() }); this.set(q); },
  async send(path, body) { try { return await Net.api(path, body); } catch (e) { if (!e.status || e.status >= 500) this.add(path, body); throw e; } },
  busy: false,
  async flush() {
    if (this.busy || !Net.online) return; let q = this.get().filter(x => Date.now() - x.t < 2 * 864e5); if (!q.length) return this.set(q); this.busy = true;
    while (q.length) { const x = q[0]; try { await Net.api(x.path, x.body); } catch (e) { if (!e.status || e.status >= 500) break; } q.shift(); this.set(q); }
    this.busy = false;
  },
};

// ---------- Cloud save: on the live site, progress is saved to the player's claimed name ----------
const CloudSave = {
  tm: 0, busy: false,
  ok() { const a = Account.get(); return Net.online && a && a.code; },
  dev() { let d = localStorage.getItem('pokrillion:dev'); if (!d) { d = Math.random().toString(36).slice(2, 10); try { localStorage.setItem('pokrillion:dev', d); } catch (e) {} } return d; },
  snap() { const s = store.get(); const { acct, id, _dev, ...rest } = s; return { ...rest, _dev: this.dev() }; }, // _dev = which device wrote this save
  busyPlaying() { return (typeof G !== 'undefined' && G && !G.done) || (typeof Party !== 'undefined' && Party.mode) || (typeof Boss !== 'undefined' && Boss.active) || (typeof Origin !== 'undefined' && Origin.phase && Origin.phase !== 'off'); },
  syncT() { return +localStorage.getItem('pokrillion:syncT') || 0; },
  soon() { if (!this.ok()) return; clearTimeout(this.tm); this.tm = setTimeout(() => this.push(), 4000); },
  async push(now) {
    if (!this.ok() || this.busy) return; this.busy = true; clearTimeout(this.tm); const a = Account.get();
    try { const r = await Net.api('save', { id: myId(), code: a.code, base: this.syncT(), data: JSON.stringify(this.snap()) }); localStorage.setItem('pokrillion:syncT', r.t); }
    catch (e) {
      if (e.status === 409) { this.busy = false; return this.pull(); }
      if (e.status === 403 && /code/i.test(e.message || '')) { // the team gave this name a new code (e.g. it was lost): stop retrying and ask once
        const s = store.get(); if (s.acct) { s.acct = { ...s.acct, code: null }; store.set(s); } toast('Your recovery code was changed. Log in again (Settings → Account) with your name and new code to keep saving.', 6000);
      }
    }
    this.busy = false;
  },
  flushBeacon() { if (!this.ok()) return; const a = Account.get(); try { fetch('/api/save', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: myId(), code: a.code, base: this.syncT(), data: JSON.stringify(this.snap()) }) }); } catch (e) {} },
  apply(sv, keep) { let d; try { d = JSON.parse(sv.data); } catch (e) { return false; } const s = { ...d, ...keep }; store.set(s); localStorage.setItem('pokrillion:syncT', sv.t); return true; },
  async pull() { // another device saved newer progress? bring it here
    await Net.detect(); if (!this.ok()) return; const a = Account.get();
    try { const r = await Net.api('save/get', { id: myId(), code: a.code }); if (!r.save) return this.push(true);
      if (r.save.t <= this.syncT()) return;
      let d = {}; try { d = JSON.parse(r.save.data); } catch (e) {}
      // written by THIS device (a goodbye-save as the tab closed, or two saves racing): this device is already up to date, so just keep going
      if (d._dev === this.dev() || r.save.data === JSON.stringify(this.snap())) { localStorage.setItem('pokrillion:syncT', r.save.t); if (r.save.data !== JSON.stringify(this.snap())) this.soon(); return; }
      // really another device: never yank someone out of a dive, battle or party; try again once they're done
      if (this.busyPlaying()) { clearTimeout(this.later); this.later = setTimeout(() => this.pull(), 15000); return; }
      { const s = store.get(); this.apply(r.save, { id: s.id, acct: s.acct, name: s.name }); toast('☁️ Synced your progress from your other device.', 2600); setTimeout(() => location.reload(), 1400); } }
    catch (e) {}
  },
};
(() => { const set0 = store.set.bind(store); store.set = v => { set0(v); try { CloudSave.soon(); } catch (e) {} }; })();
document.addEventListener('visibilitychange', () => { try { if (document.hidden) CloudSave.flushBeacon(); else if (!(typeof G !== 'undefined' && G && !G.done)) CloudSave.pull(); } catch (e) {} });

// ---------- Name gate: on the live site every diver needs a unique name (that's what their save is tied to) ----------
const NameGate = {
  el: null,
  async check() {
    const later = +sessionStorage.getItem('pkr_nameLater') || 0;
    if (Account.get() || this.el || Date.now() - later < 30 * 60e3) return; if (!(await Net.detect())) return;
    if ((typeof INTRO_ON !== 'undefined' && INTRO_ON) || (typeof G !== 'undefined' && G && !G.done) || $('#modal').classList.contains('show') || (typeof Party !== 'undefined' && Party.mode) || (typeof Origin !== 'undefined' && Origin.phase && Origin.phase !== 'off')) { setTimeout(() => this.check(), 2500); return; }
    this.open();
  },
  async open() {
    const el = this.el = document.createElement('div'); el.id = 'nameGate'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = `<div class="card"><h2>Pick your diver name</h2><p class="fine">Your name is your save. Pearls, partners, oceans and easter eggs are all kept under it, so you can play on any device. Names are unique: first come, first served.</p><div id="ngBox"></div><div class="row" id="ngGo" hidden><button class="big-btn" type="button">Let's dive!</button></div></div>`;
    document.body.appendChild(el); await Account.render(el.querySelector('#ngBox'));
    const iv = setInterval(() => { if (!this.el) return clearInterval(iv); this.el.style.display = (typeof Origin !== 'undefined' && Origin.phase && Origin.phase !== 'off') || (typeof G !== 'undefined' && G && !G.done) || (typeof Boss !== 'undefined' && Boss.active) || (typeof Party !== 'undefined' && Party.mode) ? 'none' : ''; }, 400); // never pops up over a dive or a battle
    el.querySelector('#ngGo button').onclick = () => this.done();
    setTimeout(() => { const i = el.querySelector('#nameIn'); if (i) i.focus(); }, 100);
  },
  claimed() { if (this.el) { this.el.querySelector('#ngGo').hidden = false; this.el.querySelector('h2').textContent = 'Save your recovery code'; } },
  done() { if (this.el) { this.el.remove(); this.el = null; } try { NameNudge.paint(); } catch (e) {} try { Tutorial.later = false; Tutorial.maybe(); } catch (e) {} }, // new divers get the tutorial right after naming themselves
};

// ---------- Nudge new players to pick a name (+25 pearls the first time) ----------
const NameNudge = {
  has() { const s = store.get(); return !!((s.acct && s.acct.name) || (s.name && validName(s.name))); },
  reward() { const s = store.get(); this.paint(); if (s.nameReward || !this.has()) return; s.nameReward = 1; s.pearls = (s.pearls || 0) + 25; store.set(s); try { Shop.hud(); homeButtons(); } catch (e) {} toast(`+25 pearls · Welcome aboard, ${myName()}!`, 4200); },
  paint() { const b = $('#namePill'); if (b) b.hidden = this.has(); },
  results() { if (this.has()) return ''; return `<div class="namerow"><span>You're diving as <b>${esc(myName())}</b>. Pick a real name for the leaderboards.</span><button class="ghost gold" type="button" onclick="NameNudge.open()">Pick a name · +25 pearls</button></div>`; },
  async open() {
    openModal(`<button class="close">CLOSE ✕</button><h2>Pick your diver name</h2><p class="fine">It shows up on leaderboards, in Score Battles and in Qwilfish Party. Your first name earns <b>+25 pearls</b>.</p><div id="nnBox"></div><div class="row" id="nnRow"></div>`, 'namemodal');
    const box = $('#nnBox'); await Account.render(box);
    if ($('#nameIn') && !$('#aClaim')) { $('#nnRow').innerHTML = '<button class="big-btn" type="button" id="nnSave">Save name</button>'; $('#nnSave').onclick = () => { const v = $('#nameIn').value.trim(); if (!validName(v)) return toast('Names: 3–16 letters, numbers or _, nothing rude.'); const s = store.get(); s.name = v; store.set(s); closeModal(); this.reward(); }; }
    setTimeout(() => $('#nameIn') && $('#nameIn').focus(), 80);
  },
};

// ---------- Accounts: claim a unique name. No email, no password: a recovery code instead. ----------
const Account = {
  get() { return store.get().acct || null; },
  save(a) { const s = store.get(); s.acct = a; if (a) s.name = a.name; store.set(s); if (a) setTimeout(() => NameNudge.reward(), 60); },
  async render(box) {
    if (!box) return;
    const a = this.get(), on = await Net.detect(), nm = store.get().name || '';
    if (!on) {
      box.innerHTML = `<label class="field"><b>Diver name</b><small>Shown in battles, parties and leaderboards. 3–16 letters, numbers or _. On the live site you can claim it so nobody else can use it.</small><input id="nameIn" maxlength="16" value="${esc(nm)}" placeholder="e.g. DeepDiver_7" autocomplete="off"></label>`;
      return;
    }
    if (a) {
      box.innerHTML = `<div class="acct"><div class="accthead"><span class="acctbadge">✓</span><div><b>${esc(a.name)}</b><small>This name is yours. Nobody else can use it on leaderboards.</small></div></div>
        <div class="row"><button class="ghost" type="button" id="aCode">Show recovery code</button><button class="ghost" type="button" id="aRename">Change name</button></div>
        <div id="aMore"></div><p class="fine">Your progress (pearls, partners, oceans, easter eggs, dive history) is saved to this name. Log in on another phone or computer with your name + recovery code and it all comes with you.</p></div>`;
      $('#aCode').onclick = () => {
        const long = a.code && a.code.replace(/[^A-Z0-9]/gi, '').length > 3;
        $('#aMore').innerHTML = `<div class="codebox"><code>${esc(a.code || '(not saved on this device)')}</code>${a.code ? `<button class="ghost" type="button" data-copy="${esc(a.code)}">Copy</button>` : ''}</div><p class="fine">Keep it secret, like a PIN. You need your name + this code to log in on another device.</p>${long ? '<button class="ghost" type="button" id="aShort">Switch to an easy 3-digit code</button>' : ''}`;
        const sh = $('#aShort'); if (sh) sh.onclick = async () => {
          try { const r = await Net.api('account/newcode', { id: myId(), code: a.code }); const s = store.get(); s.acct = { ...s.acct, code: r.code }; store.set(s); toast(`Your new code is ${r.code}. Your old one no longer works.`, 5000); await Account.render(box); $('#aCode') && $('#aCode').click(); }
          catch (e) { toast(Account.err(e)); }
        };
      };
      $('#aRename').onclick = () => {
        $('#aMore').innerHTML = `<div class="row"><input id="aNew" maxlength="16" placeholder="New name" autocomplete="off"><button class="ghost" type="button" id="aGo">Rename</button></div>`;
        $('#aGo').onclick = async () => { const v = $('#aNew').value.trim(); if (!validName(v)) return toast('Names: 3–16 letters, numbers or _, nothing rude.'); try { const r = await Net.api('account/claim', { id: myId(), name: v, code: a.code }); this.save({ ...a, name: r.name }); toast(`You're now ${r.name}.`); this.render(box); } catch (e) { toast(this.err(e)); } };
      };
      return;
    }
    box.innerHTML = `<div class="acct"><label class="field"><b>Diver name</b><small>Claim it to make it yours: no email, no password. Nobody else can use a claimed name on leaderboards.</small><input id="nameIn" maxlength="16" value="${esc(nm)}" placeholder="e.g. DeepDiver_7" autocomplete="off"></label>
      <div class="row"><button class="ghost gold" type="button" id="aClaim">✓ Claim this name</button><button class="linkbtn" type="button" id="aLogin">I already have one</button></div><div id="aMore"></div></div>`;
    $('#aClaim').onclick = async () => {
      const v = $('#nameIn').value.trim(); if (!validName(v)) return toast('Names: 3–16 letters, numbers or _, nothing rude.');
      try {
        const r = await Net.api('account/claim', { id: myId(), name: v }); this.save({ name: r.name, code: r.code }); Stats.unlock('named'); CloudSave.push(true);
        box.innerHTML = `<div class="acct claimed"><div class="accthead"><span class="acctbadge">✓</span><div><b>${esc(r.name)} is yours!</b><small>Save this recovery code. It's the only way to log in on another device.</small></div></div>
          <div class="codebox big"><code>${esc(r.code)}</code><button class="ghost" type="button" data-copy="${esc(r.code)}">Copy</button></div><p class="fine">Your progress is now saved to <b>${esc(r.name)}</b>. Log in anywhere with your name + this code. You can see it again any time in Settings.</p></div>`;
        try { NameGate.claimed(); } catch (er) {}
        box.querySelector('.codebox').animate([{ transform: 'scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 400, easing: 'cubic-bezier(.2,1.4,.4,1)' });
        SFX.tier(4);
      } catch (e) {
        const msg = this.err(e); toast(msg);
        // the name gate must never trap someone: if the server says no for a reason that isn't the name itself, let them play now and ask again later
        if (NameGate.el && (e.status === 429 || !e.status || e.status >= 500) && !NameGate.el.querySelector('#ngLater')) {
          const p = document.createElement('p'); p.className = 'fine'; p.innerHTML = `${esc(msg)} <button class="linkbtn" type="button" id="ngLater">Play now, pick a name later</button>`;
          box.appendChild(p); p.querySelector('#ngLater').onclick = () => { try { sessionStorage.setItem('pkr_nameLater', Date.now()); } catch (er) {} NameGate.done(); };
        }
      }
    };
    $('#aLogin').onclick = () => {
      $('#aMore').innerHTML = `<div class="loginbox"><input id="lName" maxlength="16" placeholder="Your name" autocomplete="username"><input id="lCode" maxlength="16" placeholder="Recovery code (like 427)" autocomplete="off"><button class="ghost" type="button" id="lGo">Log in</button></div>
        <p class="fine">Your saved progress loads onto this device.</p>`;
      $('#lGo').onclick = async () => {
        try {
          const code = $('#lCode').value.trim().toUpperCase(), r = await Net.api('account/login', { name: $('#lName').value.trim(), code });
          const acct = { name: r.name, code: code.replace(/[^A-Z0-9]/g, '').match(/.{1,4}/g).join('-') };
          if (r.save && r.save.data) { CloudSave.apply(r.save, { id: r.id, acct, name: r.name }); toast(`Welcome back, ${r.name}! Loading your progress…`, 2500); setTimeout(() => location.reload(), 1200); return; }
          const s = store.get(); s.id = r.id; s.acct = acct; s.name = r.name; store.set(s); CloudSave.push(true);
          toast(`Welcome back, ${r.name}!`); this.render(box); try { NameGate.done(); } catch (er) {}
        } catch (e) { toast(this.err(e)); }
      };
    };
  },
  err(e) { try { return JSON.parse(e.message).error; } catch (x) { return e.message || 'Something went wrong.'; } },
};

// ---------- Friend leagues ----------
const Leagues = {
  link(code) { return location.href.split('#')[0] + '#fl-' + code; },
  async open() {
    openModal(`<button class="close">CLOSE ✕</button><h2>👥 Friend leagues</h2><div id="flBody"><p class="msub">Loading…</p></div>`);
    if (!(await Net.detect())) { $('#flBody').innerHTML = '<p class="msub">Friend leagues go live once Pokrillion runs on its own server (see the README). Make one for your class, team or group chat and see a Daily Dive board with only you and your friends.</p>'; return; }
    this.render();
  },
  async render() {
    const body = $('#flBody'); if (!body) return;
    let mine = []; try { mine = (await Net.api('fl/mine?id=' + myId())).leagues || []; } catch (e) {}
    body.innerHTML = `<p class="msub">A league is a private Daily Dive board for you and your friends. Everyone still plays the same dive. Your league rank shows up on your results.</p>
      ${mine.length ? `<div class="fllist">${mine.map(l => `<div class="flrow"><div><b>${esc(l.name)}</b><small>Code ${l.code} · ${l.members} diver${l.members === 1 ? '' : 's'}${l.owner ? ' · you made it' : ''}</small></div><div class="row"><button class="ghost" data-flboard="${l.code}">Board</button><button class="ghost" data-copy="${esc(this.link(l.code))}">Invite</button><button class="linkbtn" data-flleave="${l.code}">Leave</button></div></div>`).join('')}</div>` : ''}
      <div class="flforms"><form id="flCreate"><b>Start a league</b><input id="flName" maxlength="24" placeholder="e.g. SCHS Divers" autocomplete="off"><button class="ghost gold">Create</button></form>
      <form id="flJoin"><b>Join with a code</b><input id="flCode" maxlength="6" placeholder="6-letter code" autocomplete="off" style="text-transform:uppercase"><button class="ghost">Join</button></form></div>`;
    $('#flCreate').onsubmit = async e => { e.preventDefault(); try { const r = await Net.api('fl/create', { id: myId(), name: $('#flName').value.trim() }); toast(`${r.name} created! Send friends the invite link.`); this.render(); } catch (er) { toast(Account.err(er)); } };
    $('#flJoin').onsubmit = async e => { e.preventDefault(); this.join($('#flCode').value); };
    body.onclick = async e => {
      const b = e.target.closest('[data-flboard]'); if (b) return Crowd.open(b.dataset.flboard);
      const l = e.target.closest('[data-flleave]'); if (l) { if (l.dataset.sure !== '1') { l.dataset.sure = '1'; l.textContent = 'Sure?'; return; } await Net.api('fl/leave', { id: myId(), code: l.dataset.flleave }).catch(() => {}); this.render(); }
    };
  },
  async join(code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    try { const r = await Net.api('fl/join', { id: myId(), code }); toast(`You joined ${r.name}! 👥`); if ($('#flBody')) this.render(); return true; } catch (e) { toast(Account.err(e)); return false; }
  },
  async fromHash(code) {
    history.replaceState(null, '', location.pathname);
    if (!(await Net.detect())) return toast('Friend leagues need the online server.');
    let info = {}; try { info = await Net.api('fl/info?code=' + code); } catch (e) {}
    if (!info.code) return toast('That league link is not valid any more.');
    openModal(`<button class="close">CLOSE ✕</button><h2>👥 Join ${esc(info.name)}?</h2><p class="msub">${info.members} diver${info.members === 1 ? '' : 's'} already in. You'll see a Daily Dive board with just this group.</p><div class="row"><button class="ghost gold" id="flYes">Join league</button><button class="ghost" id="flNo">Not now</button></div>`);
    $('#flYes').onclick = async () => { if (await this.join(code)) Crowd.open(code); };
    $('#flNo').onclick = closeModal;
  },
};

// ---------- Ranked seasons (Score Battle) ----------
const Seasons = {
  label(s) { const [y, m] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }); },
  B: { champion: ['🏆', 'Season Champion'], podium: ['🥈', 'Top 3'], top10: ['🎖️', 'Top 10'], ranked: ['🎗️', 'Ranked'] },
  html(me) {
    if (!me || !me.season) return '';
    const days = Math.max(0, Math.ceil((me.ends - Date.now()) / 864e5));
    return `<div class="season"><div><b>Season: ${esc(this.label(me.season))}</b><small>Ends in ${days} day${days === 1 ? '' : 's'}. Ratings then move halfway back to 1000, and the top 10 earn a badge forever.</small></div>
      ${me.badges && me.badges.length ? `<div class="sbadges">${me.badges.map(b => `<span title="${esc(this.label(b.season))}: #${b.rank}">${this.B[b.b][0]} ${esc(this.B[b.b][1])} <small>${esc(this.label(b.season))}</small></span>`).join('')}</div>` : ''}</div>`;
  },
};

// ---------- Shiny swimmers ----------
const Shiny = {
  POOLS: [[129, 118, 119, 120, 222, 370, 223, 211, 116, 7, 54, 131], [130, 319, 318, 73, 72, 226, 321, 350, 230, 592], [170, 171, 456, 457, 367, 368, 369, 224, 690, 691, 771]],
  tick() {
    if (document.hidden || INTRO_ON || Scene.shinyActive || Scene.scripted) return;
    if (G && G.phase === 'answer') return;            // never during a question
    if (Math.random() > 1 / 14) return;                // about one every 3–4 minutes on screen
    const m = Scene.cam, pool = this.POOLS[m < 200 ? 0 : m < 1000 ? 1 : 2];
    if (Scene.spawnShiny(pool[Math.floor(Math.random() * pool.length)])) SFX.ensure && SFX.ensure();
  },
  caught() {
    const c = Scene.catchShiny(); if (!c) return;
    const s = store.get(); s.shinies = s.shinies || {}; s.shinies[c.id] = (s.shinies[c.id] || 0) + 1; store.set(s);
    const total = Object.values(s.shinies).reduce((a, b) => a + b, 0);
    SFX.gem(); buzz([20, 40, 20]); Stats.unlock('shinyfish'); if (total >= 10) Stats.unlock('shiny10');
    const p = Shop.grant(1, 'shiny');
    toast(`✨ You caught a shiny ${MON[c.id].n}!${p.n ? ' +1 pearl' : ''}`);
  },
};
$('#shinyBtn').addEventListener('click', () => Shiny.caught());
setInterval(() => Shiny.tick(), 15000);

// ---------- Stats page: more charts and records ----------
{
  const so = Stats.open.bind(Stats);
  Stats.open = function () {
    so();
    const s = this.st(), d = s.daily || {}, days = Object.entries(d).sort((a, b) => a[0] < b[0] ? -1 : 1);
    const named = {}, gems = [];
    for (const [k, v] of days) for (const r of v.res || []) { if (r.t >= 0) named[r.label] = (named[r.label] || 0) + 1; if (r.t === 5) gems.push([r.label, r.q, k]); }
    const fav = Object.entries(named).sort((a, b) => b[1] - a[1]).slice(0, 6);
    // weekly average of daily scores
    const wk = {}; for (const [k, v] of days) { const dt = new Date(k + 'T12:00:00'), mon = new Date(dt); mon.setDate(dt.getDate() - ((dt.getDay() + 6) % 7)); const key = mon.toISOString().slice(0, 10); (wk[key] = wk[key] || []).push(v.score); }
    const weeks = Object.entries(wk).sort().slice(-8).map(([k, a]) => [k, Math.round(a.reduce((x, y) => x + y, 0) / a.length)]);
    const avg = days.length ? Math.round(days.reduce((a, [, v]) => a + v.score, 0) / days.length) : 0;
    const sh = s.shinies || {}, shN = Object.values(sh).reduce((a, b) => a + b, 0);
    const line = weeks.length > 1 ? (() => { const W = 300, H = 90, mx = Math.max(100, ...weeks.map(w => w[1])); const pts = weeks.map(([, v], i) => [i * (W / (weeks.length - 1)), H - v / mx * (H - 10)]); return `<svg viewBox="-6 -6 ${W + 12} ${H + 22}" class="wkline" role="img" aria-label="Weekly average daily score"><polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="var(--t3)" stroke-width="3" stroke-linejoin="round"/>${pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4" fill="var(--gold)"/><text x="${x}" y="${H + 14}" text-anchor="middle">${weeks[i][1]}</text>`).join('')}</svg>`; })() : '<p class="msub">Play Daily Dives across two weeks to see your trend.</p>';
    const extra = `<div class="statgrid"><div><b>${avg}</b>avg daily score</div><div><b>${days.length}</b>daily dives</div><div><b>${gems.length}</b>daily gems</div><div><b>${shN}</b>shinies caught</div></div>
      <h3 class="mh">Weekly average</h3>${line}
      <h3 class="mh">Your go-to Pokémon</h3>${fav.length ? `<div class="favs">${fav.map(([n, c]) => { const id = MONLIST.concat(FORMLIST).find(i => MON[i].n === n); return `<div>${id ? sprHTML(id, 48) : '<b>★</b>'}<span>${esc(n)}</span><small>×${c}</small></div>`; }).join('')}</div>` : '<p class="msub">Your most-used answers show up here.</p>'}
      <h3 class="mh">Rarest catches</h3>${gems.length ? `<div class="gemlist">${gems.slice(-6).reverse().map(([n, q, k]) => `<div><b>💎 ${esc(n)}</b><small>${esc(q)} · ${esc(k)}</small></div>`).join('')}</div>` : '<p class="msub">No One in a Pokrillion gems in Daily Dives yet. Go deep!</p>'}
      <h3 class="mh">✨ Shinies caught</h3>${shN ? `<div class="favs shinyrow">${Object.entries(sh).map(([id, n]) => `<div>${sprHTML(+id, 48)}<span>${esc(MON[id].n)}</span><small>×${n}</small></div>`).join('')}</div>` : '<p class="msub">Sometimes a sparkling shiny swims across the ocean. Tap it to catch it!</p>'}
      <div id="seasonStats"></div>`;
    const grid = $('#mBody .statgrid'); if (grid) grid.insertAdjacentHTML('afterend', extra);
    Net.detect().then(on => on && Net.api('me?id=' + myId()).then(me => { const el = $('#seasonStats'); if (el && me) el.innerHTML = `<h3 class="mh">Score Battle</h3>${Seasons.html(me)}<p class="msub">This season: ${Math.round(me.rating)} rating · ${me.games} battles · ${me.wins} wins</p>`; }).catch(() => {}));
  };
}

// ---------- Share image ----------
const ShareImg = {
  async make(res, score, label) {
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    await document.fonts.ready.catch(() => {});
    const bg = g.createLinearGradient(0, 0, 0, H); [[0, '#7fd8f5'], [.14, '#2b8fd0'], [.4, '#0c4a86'], [.7, '#061d3d'], [1, '#02060f']].forEach(([o, col]) => bg.addColorStop(o, col)); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // light rays + particles
    g.globalAlpha = .08; g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(120 + i * 220, 0); g.lineTo(220 + i * 220, 0); g.lineTo(60 + i * 260, H * .55); g.lineTo(-20 + i * 260, H * .55); g.fill(); }
    g.globalAlpha = .35; for (let i = 0; i < 120; i++) g.fillRect(Math.random() * W, H * .3 + Math.random() * H * .7, 3, 3); g.globalAlpha = 1;
    g.imageSmoothingEnabled = false;
    const spr = (id, x, y, s, a = 1, flip) => { const [sx, sy] = sxy(id); g.save(); g.globalAlpha = a; if (flip) { g.translate(x + s, y); g.scale(-1, 1); g.drawImage(atlas, sx, sy, SP, SP, 0, 0, s, s); } else g.drawImage(atlas, sx, sy, SP, SP, x, y, s, s); g.restore(); };
    spr(129, 70, 380, 150, .55, true); spr(130, 830, 330, 200, .3); spr(171, 90, 1010, 160, .5, true); spr(382, 700, 1080, 300, .28);
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 18;
    g.font = '700 96px Silkscreen, monospace'; g.fillText('POKRILLION', W / 2, 150);
    g.font = '600 40px "Pixelify Sans", sans-serif'; g.fillStyle = '#dff8ff'; g.fillText(label, W / 2, 215);
    g.font = '700 210px "Pixelify Sans", sans-serif'; g.fillStyle = '#ffd84d'; g.fillText(String(score), W / 2, 470);
    g.font = '600 44px "Pixelify Sans", sans-serif'; g.fillStyle = '#fff'; g.fillText(`points · ${fmt(score * 10)} m deep`, W / 2, 535);
    const v = [...VERDICTS].reverse().find(x => score >= x[0]); g.font = '700 50px Silkscreen, monospace'; g.fillStyle = '#5ce1e6'; g.fillText(v[1].toUpperCase(), W / 2, 625); g.shadowBlur = 0;
    // seven tier cards (no answers shown, so nobody gets spoiled)
    const cw = 128, gap = 14, x0 = (W - (cw * 7 + gap * 6)) / 2;
    res.forEach((r, i) => {
      const x = x0 + i * (cw + gap), y = 690, col = r.t < 0 ? '#3a4a5e' : getComputedStyle(document.documentElement).getPropertyValue('--t' + r.t).trim() || '#5ce1e6';
      g.fillStyle = 'rgba(5,15,30,.65)'; g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.roundRect(x, y, cw, 190, 18); g.fill(); g.stroke();
      g.font = '64px sans-serif'; g.fillText(r.t < 0 ? '⬛' : TIERS[r.t].e, x + cw / 2, y + 92);
      g.fillStyle = col; g.font = '700 30px "Pixelify Sans", sans-serif'; g.fillText(r.t < 0 ? '—' : '+' + TIERS[r.t].p, x + cw / 2, y + 150);
      g.fillStyle = '#fff';
    });
    // depth gauge
    const gx = 140, gw = W - 280, gy = 960; g.fillStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.roundRect(gx, gy, gw, 22, 11); g.fill();
    const gr = g.createLinearGradient(gx, 0, gx + gw, 0); gr.addColorStop(0, '#5ce1e6'); gr.addColorStop(1, '#ffd84d'); g.fillStyle = gr; g.beginPath(); g.roundRect(gx, gy, Math.max(22, gw * Math.min(1, score / 700)), 22, 11); g.fill();
    g.font = '500 30px "Pixelify Sans", sans-serif'; g.fillStyle = '#9cc7e6'; g.textAlign = 'left'; g.fillText('surface', gx, gy + 62); g.textAlign = 'right'; g.fillText('trench 7,000 m', gx + gw, gy + 62);
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '600 38px "Pixelify Sans", sans-serif'; g.fillText('Name a Pokémon nobody else would.', W / 2, 1180);
    g.font = '500 32px Silkscreen, monospace'; g.fillStyle = '#5ce1e6'; g.fillText(Net.online ? location.host : 'pokrillion', W / 2, 1250);
    return new Promise(r => c.toBlob(r, 'image/png'));
  },
  async share() {
    if (!G || !G.res || G.res.length < 7) return;
    const btn = $('#imgBtn'); btn.disabled = true; btn.textContent = 'Painting…';
    try {
      const label = G.mode === 'daily' ? `${G.meta.plan && G.meta.plan.kind !== 'daily' ? G.meta.plan.title : 'Daily Dive'} #${G.meta.no || diveNo()}` : (G.meta && G.meta.label) || 'Dive';
      const blob = await this.make(G.res, G.score, label), file = new File([blob], `pokrillion-${G.score}.png`, { type: 'image/png' });
      try { ShareReward.arm('image'); } catch (e) {}
      if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ files: [file], text: 'Pokrillion ' + label }); try { ShareReward.give(); } catch (er) {} return; } catch (e) { if (e.name === 'AbortError') { ShareReward.armed = 0; return; } } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast('Image saved! 🖼️');
    } catch (e) { toast('Could not make the image.'); } finally { btn.disabled = false; btn.textContent = '🖼️ Share image'; }
  },
};
$('#imgBtn').addEventListener('click', () => ShareImg.share());

// ---------- Flags: switches the owner flips in the Hall (pearl multiplier, mode kill switches, Delibird, home note) ----------
const Flags = {
  f: (() => { try { return JSON.parse(localStorage.getItem('pkr_flags')) || {}; } catch (e) { return {}; } })(), at: 0, ban: null,
  get pearlMult() { const m = +this.f.pearlMult; return m >= 0 && m <= 5 ? m : 1; },
  off(k) { return !!(this.f.off && this.f.off[k]); },
  get delibird() { return this.f.delibird || 'auto'; },
  async load(force) {
    if (!force && Date.now() - this.at < 4 * 60e3) return; this.at = Date.now();
    try { if (!(await Net.detect())) return; const j = await (await fetch('/api/config?id=' + encodeURIComponent(myId()), { cache: 'no-store' })).json();
      this.f = j.flags || {}; try { localStorage.setItem('pkr_flags', JSON.stringify(this.f)); } catch (e) {} this.ban = j.ban || null; this.paint();
      // the team renamed or removed this diver: keep this device in step
      const mine = Account.get();
      if (mine && 'acct' in j) {
        if (j.acct === null) { const s = store.get(); delete s.acct; store.set(s); try { localStorage.removeItem('pokrillion:syncT'); } catch (e) {} toast('Your diver name was reset by the team. Pick a new one to keep saving your progress.', 5000); setTimeout(() => { try { NameGate.check(); } catch (e) {} }, 1500); }
        else if (j.acct !== mine.name) { const s = store.get(); s.acct = { ...s.acct, name: j.acct }; s.name = j.acct; store.set(s); try { NameNudge.paint(); homeButtons(); } catch (e) {} toast(`Your diver name is now ${j.acct}.`, 3500); }
      }
    } catch (e) {}
  },
  paint() {
    let n = document.getElementById('homeNote'); const home = document.getElementById('home');
    if (home && !n) { n = document.createElement('p'); n.id = 'homeNote'; n.className = 'homenote'; home.querySelector('.tag').after(n); }
    if (n) { const bits = []; if (this.f.note) bits.push(esc(this.f.note)); if (this.pearlMult > 1) bits.push(`<b>${this.pearlMult}× pearls</b> right now!`); n.innerHTML = bits.join(' · '); n.hidden = !bits.length; }
    const b = document.getElementById('banNote'); if (b) b.remove();
    if (this.ban) { const d = document.createElement('div'); d.id = 'banNote'; d.className = 'motd bad'; d.innerHTML = `<span>⛔ Your diver is suspended${this.ban.until ? ' until ' + new Date(this.ban.until).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''}. Reason: ${esc(this.ban.why || 'broke the rules')}. You can still dive, but you're hidden from leaderboards.</span>`; document.body.appendChild(d); }
  },
  // returns true (and tells the player) when a mode is switched off
  blocked(k) { if (!this.off(k)) return false; toast('🛠️ That mode is taking a short break. Try again soon!', 3600); return true; },
};
setTimeout(() => Flags.load(true), 1500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) Flags.load(); });

// ---------- Pelipper Post: type a code, the server checks it and hands out the gift ----------
const Mystery = {
  open() {
    const a = Account.get();
    openModal(`<button class="close">CLOSE ✕</button><div class="mgift">${sprHTML(279, 96)}<h2>Pelipper Post</h2><p class="msub">Got a gift code? Pelipper will fly it over. Each code works once per diver.</p>
      <form id="mgForm" class="row"><input id="mgCode" maxlength="20" autocomplete="off" spellcheck="false" placeholder="ENTER CODE" style="text-transform:uppercase;letter-spacing:.12em;text-align:center"><button class="big-btn" type="submit">Open</button></form>
      <p class="mgmsg" id="mgMsg">${a ? '' : 'Codes are tied to your diver name, so <b>claim a name first</b> (Settings → Account).'}</p>
      ${(store.get().codes || []).length ? `<p class="fine">Opened: ${(store.get().codes || []).slice(-6).map(esc).join(', ')}</p>` : ''}</div>`);
    const f = document.getElementById('mgForm'), inp = document.getElementById('mgCode'), msg = document.getElementById('mgMsg'); setTimeout(() => inp.focus(), 60);
    f.onsubmit = async e => {
      e.preventDefault(); const code = inp.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!code) return;
      if (!(await Net.detect())) { msg.textContent = 'Pelipper only flies when you are online.'; return; }
      f.querySelector('button').disabled = true; msg.textContent = 'Pelipper is flying…';
      try {
        const r = await fetch('/api/promo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: myId(), code }) }), j = await r.json();
        if (!r.ok) { msg.textContent = j.error || 'That didn’t work.'; return; }
        const s = store.get(); s.pearls = (s.pearls || 0) + (j.pearls || 0); s.codes = [...(s.codes || []), code].slice(-40);
        let got = j.pearls ? `${fmt(j.pearls)} pearls` : '';
        if (j.item) { s.shop = s.shop || { owned: [], eq: {} }; if (!s.shop.owned.includes(j.item)) s.shop.owned.push(j.item); const [k, id] = j.item.split(':'); const it = typeof itemOf === 'function' ? itemOf(k, id) : null; got += (got ? ' + ' : '') + (it ? it.n : j.item); }
        store.set(s); Shop.hud(); homeButtons(); try { Stats.unlock('pelipper'); } catch (er) {} SFX.gem();
        msg.innerHTML = `🎁 <b>${esc(got)}</b>${j.note ? '<br>' + esc(j.note) : ''}`; inp.value = '';
      } catch (er) { msg.textContent = 'Pelipper got lost. Try again.'; } finally { f.querySelector('button').disabled = false; }
    };
  },
};

// ---------- Diver License: a picture of your name + recovery code, so you never lose your progress ----------
const License = {
  async make() {
    const a = Account.get(); if (!a || !a.code) return null;
    const W = 1012, H = 638, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    await document.fonts.ready.catch(() => {});
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0f5d9c'); bg.addColorStop(1, '#061d3d'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.globalAlpha = .12; g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) g.fillRect(Math.random() * W, Math.random() * H, 4, 4); g.globalAlpha = 1;
    g.strokeStyle = '#5ce1e6'; g.lineWidth = 8; g.strokeRect(14, 14, W - 28, H - 28);
    g.fillStyle = '#ffd84d'; g.font = '40px "Press Start 2P", monospace'; g.fillText('DIVER LICENSE', 50, 92);
    g.fillStyle = '#a7c4dc'; g.font = '18px "Press Start 2P", monospace'; g.fillText('POKRILLION · UNOFFICIAL FAN GAME', 50, 128);
    g.imageSmoothingEnabled = false;
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(50, 170, 260, 260);
    try { const tr = myTrainer(), img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = 'trainers.png'; }); g.drawImage(img, (tr.ti % 8) * 80, Math.floor(tr.ti / 8) * 80, 80, 80, 60, 180, 240, 240); } catch (e) {}
    try { const av = itemOf('avatar', Shop.equipped('avatar')) || itemOf('avatar', 'a129'); const [sx, sy] = sxy(av.mon); g.drawImage(atlas, sx, sy, SP, SP, 214, 330, 96, 96); } catch (e) {}
    const row = (lab, val, y, big) => { g.fillStyle = '#7fa8c8'; g.font = '16px "Press Start 2P", monospace'; g.fillText(lab, 350, y); g.fillStyle = '#fff'; g.font = (big ? 34 : 24) + 'px "Press Start 2P", monospace'; g.fillText(val, 350, y + (big ? 48 : 38)); };
    const st = store.get();
    row('NAME', a.name, 200, true); row('RECOVERY CODE', a.code, 300, true);
    row('BEST DIVE', fmt((st.best || 0) * 10) + ' m', 400); row('ISSUED', new Date().toLocaleDateString(), 480);
    g.fillStyle = '#ff8a5c'; g.font = '15px "Press Start 2P", monospace'; g.fillText('KEEP THIS PRIVATE. NAME + CODE = YOUR PROGRESS', 50, H - 50);
    return c;
  },
  async open() {
    const c = await this.make(); if (!c) return toast('Claim a diver name first (Settings → Account). Then your license appears here.', 4200);
    openModal(`<button class="close">CLOSE ✕</button><h2>Your Diver License</h2><p class="msub">Your name + recovery code bring your progress back on any phone or computer. Save the picture somewhere private (Photos, Drive). Don't post it: anyone with the code can log in as you.</p><img id="licImg" alt="Diver license" style="width:100%;image-rendering:pixelated;border-radius:10px"><div class="row"><button class="big-btn" id="licDl">Save picture</button></div>`);
    const url = c.toDataURL('image/png'); document.getElementById('licImg').src = url;
    document.getElementById('licDl').onclick = async () => {
      try { const blob = await new Promise(r => c.toBlob(r, 'image/png')), file = new File([blob], 'pokrillion-diver-license.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) { await navigator.share({ files: [file] }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      const l = document.createElement('a'); l.href = url; l.download = 'pokrillion-diver-license.png'; document.body.appendChild(l); l.click(); l.remove();
      const s = store.get(); s.licenseSaved = Date.now(); store.set(s);
    };
  },
};

// ---------- Feedback: players report bugs and ideas straight to the Hall's Feedback tab ----------
const Feedback = {
  lastErr: '',
  open(kind = 'bug') {
    openModal(`<button class="close">CLOSE ✕</button><div class="fbk">${sprHTML(441, 80)}<h2>Send feedback</h2><p class="msub">Found a bug or have an idea? Chatot will carry it straight to the team.</p>
      <div class="row fbkinds">${[['bug', '🐛 Bug'], ['idea', '💡 Idea'], ['other', '💬 Other']].map(([k, n]) => `<button type="button" class="ghost ${k === kind ? 'on' : ''}" data-k="${k}">${n}</button>`).join('')}</div>
      <textarea id="fbText" maxlength="1500" rows="5" placeholder="What happened? What did you expect? (e.g. “On my phone, the Next button hid behind the keyboard in Daily Dive #5”)"></textarea>
      <p class="fine">We also send your screen size, browser and which screen you were on, so we can find the bug faster. Nothing else.</p>
      <div class="row"><button class="big-btn" id="fbGo">Send</button></div><p class="mgmsg" id="fbMsg"></p></div>`);
    let k = kind; const box = document.querySelector('.fbk');
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { k = b.dataset.k; box.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b)); });
    setTimeout(() => $('#fbText').focus(), 60);
    $('#fbGo').onclick = async () => {
      const text = $('#fbText').value.trim(), msg = $('#fbMsg'); if (text.length < 4) { msg.textContent = 'Tell us a little more first.'; return; }
      if (!(await Net.detect(true))) { msg.textContent = "You're offline right now. Try again when you're connected."; return; }
      $('#fbGo').disabled = true; msg.textContent = 'Sending…';
      const meta = { w: innerWidth, h: innerHeight, ua: navigator.userAgent.slice(0, 160), screen: document.body.dataset.screen || '', ver: (document.querySelector('meta[name=version]') || {}).content || '', err: this.lastErr.slice(0, 200), daily: (store.get().dailyRun || {}).day || '' };
      try {
        const r = await fetch('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: myId(), kind: k, text, meta }) }), j = await r.json().catch(() => ({}));
        if (!r.ok) { msg.textContent = j.error || 'That didn’t send. Try again?'; $('#fbGo').disabled = false; return; }
        msg.innerHTML = '✅ <b>Sent. Thank you!</b> Every message gets read.'; $('#fbText').value = ''; SFX.gem && SFX.gem();
      } catch (e) { msg.textContent = 'That didn’t send. Try again?'; $('#fbGo').disabled = false; }
    };
  },
};
window.addEventListener('error', e => { try { Feedback.lastErr = String(e.message || '') + ' @' + String(e.filename || '').split('/').pop() + ':' + (e.lineno || ''); } catch (er) {} });

// ---------- Track: a tiny activity log for the Hall (dives, time on site, shares). No personal data, only the game's random player id ----------
const Track = {
  q: [], t0: document.hidden ? 0 : Date.now(), secs: 0,
  ev(k, a, n) { this.q.push({ k, a: a == null ? '' : String(a), n: +n || 0 }); if (this.q.length >= 30) this.flush(); },
  tick() { if (this.t0) { this.secs += (Date.now() - this.t0) / 1000; this.t0 = document.hidden ? 0 : Date.now(); } },
  body() { this.tick(); const evs = this.q.splice(0, 40); if (this.secs >= 1) { evs.push({ k: 'time', n: Math.round(this.secs) }); this.secs = 0; } return evs.length ? JSON.stringify({ id: myId(), evs }) : null; },
  async flush(beacon) {
    if (!Net.online) return; const b = this.body(); if (!b) return;
    try { if (beacon) fetch('/api/ev', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: b }); else await fetch('/api/ev', { method: 'POST', headers: { 'content-type': 'application/json' }, body: b }); } catch (e) {}
  },
};
(() => {
  let ref = 'direct'; try { const r = document.referrer && new URL(document.referrer); if (r && r.host !== location.host) ref = r.host.replace(/^www\./, '').replace(/^(old|new|m|l|out)\./, ''); } catch (e) {}
  const dev = /iPad|Tablet/i.test(navigator.userAgent) || (matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) > 600) ? 'tablet' : matchMedia('(pointer: coarse)').matches ? 'phone' : 'desktop';
  Track.ev('visit', ref + '|' + dev);
  setTimeout(() => Track.flush(), 4000); setInterval(() => Track.flush(), 45000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { Track.ev('bye'); Track.flush(true); } else { Track.t0 = Date.now(); Track.ev('visit', 'return|' + dev); } });
  // hook the game's own functions so every mode reports in, without touching each file
  const wrap = (obj, key, fn) => { const o = obj && obj[key]; if (typeof o !== 'function') return; obj[key] = function (...a) { try { fn.apply(this, a); } catch (e) {} return o.apply(this, a); }; };
  const sd = window.startDive; if (typeof sd === 'function') window.startDive = startDive = function (mode, idxs, meta = {}) { try { if (!meta.resume) Track.ev('dive', mode === 'pack' && meta.pack ? 'pack:' + meta.pack : mode); } catch (e) {} return sd.apply(this, arguments); };
  wrap(Stats, 'record', g => Track.ev('done', g.mode === 'pack' && g.meta && g.meta.pack ? 'pack:' + g.meta.pack : g.mode, g.score));
  const gh = window.goHome; if (typeof gh === 'function') window.goHome = goHome = function () { try { if (G && !G.done) Track.ev('quit', G.mode, G.idx); } catch (e) {} return gh.apply(this, arguments); };
  wrap(Party, 'open', () => Track.ev('party')); wrap(Duel, 'open', () => Track.ev('battle')); wrap(Shop, 'open', t => Track.ev('shop', t || ''));
  if (typeof Dex !== 'undefined') wrap(Dex, 'open', () => Track.ev('dex')); wrap(Mystery, 'open', () => Track.ev('gift'));
  if (typeof Boss !== 'undefined') wrap(Boss, 'start', (k, o) => { if (!(o && o.practice)) Track.ev('boss', k); });
})();

// ---------- Share reward: share your result (and actually leave to post it) = +100 pearls, once a day ----------
const ShareReward = {
  AMOUNT: 100, armed: 0,
  done() { return store.get().shareDay === todayKey(); },
  arm(where) { Track.ev('share', where || 'result'); if (!this.done()) this.armed = Date.now(); },
  give() {
    if (this.done() || !this.armed || Date.now() - this.armed > 3 * 60e3) return; this.armed = 0;
    const s = store.get(); s.shareDay = todayKey(); s.pearls = (s.pearls || 0) + this.AMOUNT; store.set(s); Shop.hud(); try { homeButtons(); } catch (e) {}
    setTimeout(() => { toast(`🎉 +${this.AMOUNT} pearls for sharing! Thanks for spreading the word.`, 3800); try { SFX.gem(); } catch (e) {} }, 400);
  },
  label() { return this.done() ? '' : ` <small class="sharebonus">+${this.AMOUNT} 🫧</small>`; },
};
document.addEventListener('visibilitychange', () => { if (document.hidden && ShareReward.armed && Date.now() - ShareReward.armed < 3 * 60e3) ShareReward.leftAt = Date.now(); else if (!document.hidden && ShareReward.leftAt) { ShareReward.leftAt = 0; ShareReward.give(); } });

// ---------- Streak saver: missed yesterday? spend pearls to keep your Daily streak alive ----------
const StreakSaver = {
  COST: 150,
  key(off) { const x = new Date(); x.setDate(x.getDate() - off); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; },
  has(s, k) { return !!((s.daily || {})[k] || (s.streakSaves || []).includes(k)); },
  runBefore(s) { let n = 0; for (let i = 2; i < 400; i++) { if (this.has(s, this.key(i))) n++; else break; } return n; },
  check() {
    const s = store.get(), y = this.key(1), today = this.key(0);
    if (this.has(s, y) || s.saverAsked === today) return; const run = this.runBefore(s); if (run < 3) return;
    if (typeof G !== 'undefined' && G && !G.done) return; if ($('#modal').classList.contains('show') || document.getElementById('nameGate')) return;
    s.saverAsked = today; store.set(s);
    const can = (s.pearls || 0) >= this.COST;
    ask(`🔥 Your ${run}-day Daily streak broke yesterday. ${can ? `Save it for ${this.COST} pearls?` : `Saving it costs ${this.COST} pearls (you have ${fmt(s.pearls || 0)}).`}`, { ok: can ? `Save it (${this.COST} 🫧)` : 'OK', no: can ? 'Let it go' : 'Close' }).then(yes => {
      if (!yes || !can) return; const s2 = store.get(); if ((s2.pearls || 0) < this.COST) return;
      s2.pearls -= this.COST; s2.streakSaves = [...(s2.streakSaves || []), y].slice(-30); store.set(s2); Shop.hud(); try { homeButtons(); renderHome(); } catch (e) {}
      toast(`🔥 Streak saved! You're on ${Stats.streak()} days. Play today to keep it going.`, 4000); Track.ev('shop', 'streaksave');
    });
  },
};
setTimeout(() => StreakSaver.check(), 6000); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => StreakSaver.check(), 2500); });

// ---------- Theme of the week: one type each week, 7 prompts about it, double pearls on your first one each day ----------
const Weekly = {
  TYPES: ['Water', 'Fire', 'Grass', 'Electric', 'Ghost', 'Dragon', 'Ice', 'Psychic', 'Fighting', 'Fairy', 'Dark', 'Steel', 'Rock', 'Ground', 'Bug', 'Poison', 'Flying', 'Normal'],
  week() { const d = new Date(), j = new Date(d.getFullYear(), 0, 1); return Math.floor(((d - j) / 864e5 + j.getDay() + 6) / 7) + d.getFullYear() * 53; },
  type() { return this.TYPES[this.week() % this.TYPES.length]; },
  filter() { const re = new RegExp('\\b' + this.type() + '[- ]type', 'i'); return c => re.test(c.q); },
  bonusLeft() { return store.get().weekBonus !== todayKey(); },
  start() { closeModal(); startDive('pack', pick7(mulberry(Date.now() % 1e9), this.filter()), { label: `${this.type()} Week`, pack: 'week' }); },
  paint() {
    const b = $('#packBtn'); if (!b || document.getElementById('weekBtn')) return;
    const w = document.createElement('button'); w.className = 'ghost weekbtn'; w.id = 'weekBtn'; b.after(w); w.onclick = () => this.start(); this.label();
  },
  MON: { Water: 9, Fire: 6, Grass: 3, Electric: 25, Ghost: 94, Dragon: 149, Ice: 471, Psychic: 65, Fighting: 68, Fairy: 700, Dark: 197, Steel: 208, Rock: 76, Ground: 31, Bug: 123, Poison: 89, Flying: 142, Normal: 143 },
  label() { const w = document.getElementById('weekBtn'); let ic = ''; try { ic = PixSpr.img(this.MON[this.type()] || 25, 'mihd'); } catch (e) {} if (w) w.innerHTML = `<span class="mi">${ic}</span>${this.type()} Week${this.bonusLeft() ? ' <small class="sharebonus">2× 🫧</small>' : ''}`; },
};
// double pearls for the first theme-week dive each day
(() => { const aw = Shop.award.bind(Shop); Shop.award = g => { const r = aw(g); try { if (g.meta && g.meta.pack === 'week' && Weekly.bonusLeft() && r && r.n > 0) { const s = store.get(); s.pearls = (s.pearls || 0) + r.n; s.weekBonus = todayKey(); store.set(s); Shop.hud(); r.n *= 2; r.note = (r.note || '') + ` · 2× ${Weekly.type()} Week bonus`; Weekly.label(); } } catch (e) {} return r; }; })();
setTimeout(() => Weekly.paint(), 300);

// the "unofficial fan project" line sits at the bottom of the menu card, so it never covers a button
setTimeout(() => { const f = document.querySelector('.fanfoot'), h = document.getElementById('home'); if (f && h) { h.appendChild(f); f.classList.add('inhome'); } }, 0);
