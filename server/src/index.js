// Pokrillion online server: Cloudflare Worker + Durable Objects.
//   Lobby  (one instance): room codes + public matchmaking
//   Room   (one per code):  a Score Battle or a Qwilfish Party, server-authoritative
//   League (one instance): accounts, seasons + ratings, daily leaderboard, friend leagues,
//                          crowd stats, learned rarity, answer reports and the admin review API
import data from '../../site/data.json';
import '../../site/js/shared.js';
import ADMIN_HTML from './admin.js';
const { PartyEngine, createMatcher, pick7, mulberry, codeSeed, PTS, dailyPlan, applyLive, baseOf } = globalThis.PKS;
const CATS = data.cats;
const BASE = baseOf(CATS);
const M = createMatcher(data);
const ABC = 'ACDEFGHJKLMNPQRTUVWXY';
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
// Name filter. Leetspeak is folded first (0→o, 1→i, 3→e, 4→a, 5→s, 7→t, $→s, @→a), then any banned stem anywhere in the name fails it.
const BAD = ['fuck', 'fuk', 'shit', 'bitch', 'cunt', 'nigg', 'nigga', 'fag', 'rape', 'rapist', 'nazi', 'hitler', 'kkk', 'porn', 'sex', 'dick', 'cock', 'penis', 'vagina', 'pussy', 'slut', 'whore', 'boob', 'tits', 'anal', 'cumshot', 'jizz', 'retard', 'tard', 'kys', 'killyour', 'suicide', 'molest', 'pedo', 'incest', 'chink', 'spic', 'kike', 'wetback', 'tranny', 'dyke', 'twat', 'wank', 'bastard', 'asshole', 'arse', 'admin', 'moderator', 'official', 'nintendo', 'pokemon', 'gamefreak', 'pokrillion'];
const fold = v => String(v).toLowerCase().replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/[_\s]/g, '');
const fold2 = v => fold(v).replace(/8/g, 'b').replace(/9/g, 'g').replace(/6/g, 'g').replace(/2/g, 'z').replace(/(.)\1+/g, '$1'); // also catch "fuuuck", "sh1i1t"
const RESERVED = ['admin', 'administrator', 'mod', 'moderator', 'staff', 'owner', 'official', 'pokrillion', 'support', 'system', 'arceus', 'nintendo', 'gamefreak', 'pokemon', 'thepokemoncompany', 'tpc', 'dev', 'developer', 'help', 'server', 'null', 'undefined', 'everyone'];
const reservedName = v => { const f = fold(v); return RESERVED.some(r => f === r || f.startsWith(r + 'team') || f === 'the' + r || f === 'real' + r || f.endsWith('official')); };
const nameOk = v => /^[A-Za-z0-9_]{3,16}$/.test(String(v || '')) && !BAD.some(b => fold(v).includes(b) || fold2(v).includes(b));
const guestName = id => 'Diver' + (String(id || '').slice(0, 4).toUpperCase() || Math.floor(Math.random() * 9000 + 1000));
const cleanName = v => { v = String(v || '').slice(0, 16); return nameOk(v) ? v : 'Diver' + Math.floor(Math.random() * 9000 + 1000); };
const stub = (ns, name) => ns.get(ns.idFromName(name));
const cleanId = v => String(v || '').replace(/[^a-f0-9]/g, '').slice(0, 32);
const listCache = {};
const dailyList = day => listCache[day] || (listCache[day] = dailyPlan(CATS, day).list);
// accept only today's date (±1 day for time zones), formatted YYYY-MM-DD
const validDay = v => { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))) return null; const d = Date.parse(v + 'T12:00:00Z'); return Math.abs(d - Date.now()) <= 1.6 * 864e5 ? v : null; };
const seasonOf = (t = Date.now()) => new Date(t).toISOString().slice(0, 7); // seasons are calendar months (UTC)
const prevSeason = s => { const [y, m] = s.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; };
const seasonEnds = s => { const [y, m] = s.split('-').map(Number); return Date.UTC(m === 12 ? y + 1 : y, m % 12, 1); };
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const pin3 = () => String(crypto.getRandomValues(new Uint16Array(1))[0] % 1000).padStart(3, '0'); // 3-digit recovery code, easy to remember
const normCode = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const randCode = (n, abc = CODE_ABC) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => abc[b % abc.length]).join('');
// live overlay (answer fixes + learned rarity); each isolate refreshes its copy from the League
let LIVE = { v: 0 }, liveAt = 0;
function setLive(live) { if (!live || live.v === LIVE.v) return; LIVE = live; applyLive(CATS, BASE, live); for (const k in listCache) delete listCache[k]; }
async function refreshLive(env, force) {
  if (!force && Date.now() - liveAt < 10 * 60e3) return; liveAt = Date.now();
  try { setLive(await (await stub(env.LEAGUE, 'league').fetch('https://x/api/live')).json()); } catch (e) {}
}

let MAINT = { at: 0, v: null };
async function maintNow(env) { // cached for 15 s so busy lobbies don't hammer the League
  if (Date.now() - MAINT.at < 15e3) return MAINT.v;
  try { MAINT = { at: Date.now(), v: (await (await stub(env.LEAGUE, 'league').fetch('https://x/api/status')).json()).maint }; } catch (e) { MAINT = { at: Date.now(), v: null }; }
  return MAINT.v;
}
const OWNER_ONLY = new Set(['player-remove', 'maint', 'backup', 'restore', 'points', 'point', 'rewind', 'undo-rewind', 'passcode', 'mods', 'mod-add', 'mod-del', 'flags-set', 'recompute', 'unpatch', 'player-restore']);
const MOD_UP = new Set(['player-code', 'player-rename', 'gift', 'ban', 'name-action', 'motd', 'code', 'code-off', 'player-edit', 'review-act']);
const LEAGUE_ROUTES = /^\/api\/(save(\/get)?|config|promo|feedback|ev|leaderboard|me|report|report-name|live|tally|gifts|motd|status|account(\/.*)?|daily\/.*|fl\/.*|admin\/.*)$/;
// Player labels. 'new' = first seen in the last 2 days; 'regular' = played 3+ of the last 7 days;
// 'gone' = only ever played one day, and that was 2+ days ago; 'slipping' = played more than one day but not in the last 3; else 'casual'.
const LABEL_SQL = now => `CASE WHEN COALESCE(first, created) > ${now - 2 * 864e5} THEN 'new' WHEN wk >= 3 THEN 'regular'
  WHEN COALESCE(days,0) <= 1 AND COALESCE(last, created) < ${now - 2 * 864e5} THEN 'gone' WHEN COALESCE(last, created) < ${now - 3 * 864e5} THEN 'slipping' ELSE 'casual' END`;

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (p === '/api/ping') return json({ pokrillion: true, v: 3, build: 35 });
    if (p === '/api/create' || p === '/api/quick' || p.startsWith('/api/room/') || p.startsWith('/ws/')) {
      const m = await maintNow(env); if (m && m.state === 'on') return json({ error: 'Pokrillion is updating right now. Online play is paused for a few minutes. Solo dives still work!', maint: true }, 503);
    }
    if (p === '/api/create' || p === '/api/quick' || p.startsWith('/api/room/')) return stub(env.LOBBY, 'lobby').fetch(req);
    if (p === '/api/ev') { const h = new Headers(req.headers); h.set('x-pk-cc', String((req.cf && req.cf.country) || '').slice(0, 2)); req = new Request(req, { headers: h }); }
    else if (req.headers.has('x-pk-cc')) { const h = new Headers(req.headers); h.delete('x-pk-cc'); req = new Request(req, { headers: h }); }
    if (LEAGUE_ROUTES.test(p)) return stub(env.LEAGUE, 'league').fetch(req);
    if (p.startsWith('/api/')) return json({ error: 'not found' }, 404);
    if (p === '/admin' || p === '/admin/') return new Response(ADMIN_HTML, { headers: { 'content-type': 'text/html;charset=utf-8', 'x-robots-tag': 'noindex', 'cache-control': 'no-store' } });
    const m = p.match(/^\/ws\/([A-Z]{4})$/);
    if (m) {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
      return stub(env.ROOM, m[1]).fetch(req);
    }
    const res = await env.ASSETS.fetch(req);
    // home page: absolute link-preview URLs + optional Cloudflare Web Analytics beacon
    if ((p === '/' || p === '/index.html') && (res.headers.get('content-type') || '').includes('text/html')) {
      const origin = url.origin;
      let rw = new HTMLRewriter()
        .on('meta[property="og:image"]', { element(e) { e.setAttribute('content', origin + '/og.png'); } })
        .on('meta[name="twitter:image"]', { element(e) { e.setAttribute('content', origin + '/og.png'); } })
        .on('meta[property="og:url"]', { element(e) { e.setAttribute('content', origin + '/'); } });
      if (env.CF_ANALYTICS_TOKEN) rw = rw.on('body', { element(e) { e.append(`<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${String(env.CF_ANALYTICS_TOKEN).replace(/[^a-zA-Z0-9]/g, '')}"}'></script>`, { html: true }); } });
      return rw.transform(res);
    }
    return res;
  },
};

// ---------------- Lobby ----------------
export class Lobby {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }
  async rooms() { const r = (await this.ctx.storage.get('rooms')) || {}; const now = Date.now(); for (const [c, v] of Object.entries(r)) if (now - v.touched > 3600e3 || v.status === 'closed') delete r[c]; return r; }
  newCode(r) { let c; do { c = Array.from({ length: 4 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join(''); } while (r[c]); return c; }
  async fetch(req) {
    const url = new URL(req.url), r = await this.rooms(), now = Date.now();
    if (url.pathname === '/api/create') {
      const b = await req.json().catch(() => ({})); const mode = b.mode === 'party' ? 'party' : 'duel', code = this.newCode(r);
      const o = b.opts || {}; r[code] = { mode, priv: true, status: 'open', players: 0, touched: now, created: now, opts: { startHearts: Math.min(3, Math.max(1, +o.startHearts || 1)), fair: !!o.fair } };
      await this.ctx.storage.put('rooms', r); return json({ code });
    }
    if (url.pathname === '/api/quick') {
      const b = await req.json().catch(() => ({})); const mode = b.mode === 'party' ? 'party' : 'duel'; let rating = 1000;
      if (mode === 'duel') { try { rating = (await (await stub(this.env.LEAGUE, 'league').fetch('https://x/api/me?id=' + encodeURIComponent(b.id || ''))).json()).rating; } catch (e) {} }
      let best = null;
      for (const [c, v] of Object.entries(r)) {
        if (v.priv || v.mode !== mode || v.status !== 'open') continue;
        if (mode === 'party' && v.players < 8) { best = c; break; }
        if (mode === 'duel' && v.players === 1 && v.host !== b.id) { const win = 150 + (now - v.created) / 1000 * 10; if (Math.abs((v.rating || 1000) - rating) <= win) { best = c; break; } }
      }
      if (!best) { best = this.newCode(r); r[best] = { mode, priv: false, status: 'open', players: 0, touched: now, created: now, rating, host: b.id, opts: {} }; }
      r[best].touched = now; await this.ctx.storage.put('rooms', r); return json({ code: best });
    }
    if (url.pathname === '/api/update') { const b = await req.json(); if (r[b.code]) Object.assign(r[b.code], b.patch, { touched: now }); await this.ctx.storage.put('rooms', r); return json({ ok: true }); }
    const m = url.pathname.match(/^\/api\/room\/([A-Z]{4})$/); if (m) return json(r[m[1]] || null);
    return json({ error: 'not found' }, 404);
  }
}

// ---------------- League ----------------
const ansKey = x => Array.isArray(x[0]) ? 'x:' + String(x[0][0]).toLowerCase() : String(x[0]);
const MIN_REAL = 150;             // a prompt switches to learned rarity after this many real answers
const RECOMPUTE_EVERY = 6 * 3600e3;
function learnTiers(c, counts, total) {
  // counts: Map(answerIndex -> n). Returns [[answerIndex, tier, sharePerMille]] for every answer.
  const rows = c.a.map((x, i) => { const n = counts.get(i) || 0, s = n / total; let t = s >= .08 ? 0 : s >= .04 ? 1 : s >= .015 ? 2 : s >= .004 ? 3 : 4; if (t === 4 && x[1] === 5 && n <= 1) t = 5; return { i, n, t, est: x[1], s }; });
  // every prompt keeps every tier (0..5) so the maximum score never drops
  const by = () => rows.slice().sort((a, b) => b.n - a.n || a.est - b.est);
  for (let guard = 0; guard < 30; guard++) {
    const have = new Set(rows.map(r => r.t)), miss = [0, 1, 2, 3, 4, 5].find(t => !have.has(t)); if (miss === undefined) break;
    const cnt = t => rows.filter(r => r.t === t).length, order = by();
    let pick = null;
    if (miss === 0) pick = order[0];
    else if (miss === 5) pick = [...order].reverse().find(r => cnt(r.t) > 1 && r.t >= 3) || [...order].reverse().find(r => cnt(r.t) > 1);
    else pick = order.find(r => r.t > miss && cnt(r.t) > 1) || [...order].reverse().find(r => r.t < miss && cnt(r.t) > 1);
    if (!pick) break; pick.t = miss;
  }
  return rows.map(r => [r.i, r.t, Math.round(r.s * 1000)]);
}
export class League {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env; this.sql = ctx.storage.sql; const X = q => this.sql.exec(q);
    X('CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY, name TEXT, rating REAL, games INTEGER, wins INTEGER, updated INTEGER)');
    X('CREATE TABLE IF NOT EXISTS rs(season TEXT, id TEXT, name TEXT, rating REAL, games INTEGER, wins INTEGER, updated INTEGER, PRIMARY KEY(season, id))');
    X('CREATE TABLE IF NOT EXISTS reports(t INTEGER, prompt TEXT, answer TEXT)');
    try { X('ALTER TABLE reports ADD COLUMN ci INTEGER'); } catch (e) {}
    try { X('ALTER TABLE reports ADD COLUMN status TEXT'); } catch (e) {}
    X('CREATE TABLE IF NOT EXISTS picks(day TEXT, id TEXT, i INTEGER, label TEXT, tier INTEGER, PRIMARY KEY(day, id, i))');
    X('CREATE TABLE IF NOT EXISTS scores(day TEXT, id TEXT, name TEXT, score INTEGER, tiers TEXT, t INTEGER, PRIMARY KEY(day, id))');
    X('CREATE TABLE IF NOT EXISTS accounts(lname TEXT PRIMARY KEY, name TEXT, id TEXT UNIQUE, secret TEXT, created INTEGER)');
    X('CREATE TABLE IF NOT EXISTS saves(id TEXT PRIMARY KEY, data TEXT, t INTEGER)'); // cloud save: each claimed name's progress
    X('CREATE TABLE IF NOT EXISTS banned(id TEXT PRIMARY KEY, t INTEGER, why TEXT)');
    X('CREATE TABLE IF NOT EXISTS name_reports(t INTEGER, name TEXT, by TEXT, PRIMARY KEY(name, by))');
    X('CREATE TABLE IF NOT EXISTS fl(code TEXT PRIMARY KEY, name TEXT, owner TEXT, created INTEGER)');
    X('CREATE TABLE IF NOT EXISTS flm(code TEXT, id TEXT, t INTEGER, PRIMARY KEY(code, id))');
    X('CREATE TABLE IF NOT EXISTS tally2(cat INTEGER, k TEXT, n INTEGER, PRIMARY KEY(cat, k))'); // keyed by the answer itself, so data rebuilds never scramble counts
    X('CREATE TABLE IF NOT EXISTS ctot(cat INTEGER PRIMARY KEY, n INTEGER)');
    X('CREATE TABLE IF NOT EXISTS seen(id TEXT, cat INTEGER, PRIMARY KEY(id, cat))');
    X('CREATE TABLE IF NOT EXISTS learned(cat INTEGER PRIMARY KEY, total INTEGER, rows TEXT)');
    X('CREATE TABLE IF NOT EXISTS patches(pid INTEGER PRIMARY KEY AUTOINCREMENT, ci INTEGER, val TEXT, tier INTEGER, t INTEGER)');
    X('CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT)');
    X('CREATE TABLE IF NOT EXISTS gifts(gid INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT, amount INTEGER, note TEXT, t INTEGER, claimed INTEGER)');
    X('CREATE TABLE IF NOT EXISTS gift_claims(gid INTEGER, id TEXT, PRIMARY KEY(gid, id))');
    X('CREATE TABLE IF NOT EXISTS admin_log(t INTEGER, what TEXT)');
    try { X('ALTER TABLE admin_log ADD COLUMN who TEXT'); } catch (e) {}
    try { X('ALTER TABLE admin_log ADD COLUMN why TEXT'); } catch (e) {}
    try { X('ALTER TABLE banned ADD COLUMN until INTEGER'); } catch (e) {}
    try { X('ALTER TABLE banned ADD COLUMN by TEXT'); } catch (e) {}
    try { X('ALTER TABLE picks ADD COLUMN t INTEGER'); } catch (e) {}
    X('CREATE TABLE IF NOT EXISTS promo_codes(code TEXT PRIMARY KEY, pearls INTEGER, item TEXT, max_uses INTEGER, uses INTEGER, expires INTEGER, note TEXT, created INTEGER, active INTEGER)');
    X('CREATE TABLE IF NOT EXISTS promo_redemptions(code TEXT, id TEXT, t INTEGER, PRIMARY KEY(code, id))');
    X('CREATE TABLE IF NOT EXISTS ledger(t INTEGER, id TEXT, src TEXT, amount INTEGER, note TEXT)'); // pearls the SERVER handed out (gifts, codes, edits)
    X('CREATE TABLE IF NOT EXISTS save_hist(id TEXT, t INTEGER, data TEXT, PRIMARY KEY(id, t))'); // last 10 versions of each cloud save
    X('CREATE TABLE IF NOT EXISTS pearl_flow(day TEXT PRIMARY KEY, earned INTEGER, spent INTEGER)');
    X('CREATE TABLE IF NOT EXISTS act(id TEXT, day TEXT, PRIMARY KEY(id, day))'); // which days each diver opened the game
    X('CREATE TABLE IF NOT EXISTS first_seen(id TEXT PRIMARY KEY, day TEXT)');
    X('CREATE TABLE IF NOT EXISTS mods(name TEXT PRIMARY KEY, hash TEXT, role TEXT, created INTEGER)');
    X('CREATE TABLE IF NOT EXISTS feedback(fid INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, id TEXT, name TEXT, kind TEXT, text TEXT, meta TEXT, status TEXT, note TEXT)');
    X('CREATE TABLE IF NOT EXISTS ev(t INTEGER, day TEXT, id TEXT, k TEXT, a TEXT, n REAL)'); // what each visitor did (dives, shares, time on site)
    X('CREATE INDEX IF NOT EXISTS ev_day ON ev(day, k)'); X('CREATE INDEX IF NOT EXISTS ev_id ON ev(id, t)');
    X('CREATE TABLE IF NOT EXISTS visitors(id TEXT PRIMARY KEY, first INTEGER, last INTEGER, visits INTEGER, secs INTEGER, ref TEXT, dev TEXT)');
    try { X('ALTER TABLE visitors ADD COLUMN gone INTEGER'); } catch (e) {}
    try { X('ALTER TABLE visitors ADD COLUMN cc TEXT'); } catch (e) {} // country (2 letters, from Cloudflare) — no IPs or cities stored
    X('CREATE TABLE IF NOT EXISTS review(rid INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, id TEXT, kind TEXT, detail TEXT, status TEXT)');
    // one-time move of pre-season ratings into the current season
    if (!this.sql.exec('SELECT 1 FROM rs LIMIT 1').toArray().length) for (const p of this.sql.exec('SELECT * FROM players').toArray()) this.sql.exec('INSERT OR IGNORE INTO rs VALUES(?,?,?,?,?,?,?)', seasonOf(), p.id, p.name, p.rating, p.games, p.wins, p.updated);
    this.rebuildLive();
  }
  kv(k, v) { if (v === undefined) { const r = this.sql.exec('SELECT v FROM kv WHERE k=?', k).toArray()[0]; return r ? r.v : null; } this.sql.exec('INSERT OR REPLACE INTO kv VALUES(?,?)', k, String(v)); }
  // ----- live overlay -----
  rebuildLive() {
    const add = this.sql.exec('SELECT ci, val, tier FROM patches ORDER BY pid').toArray().map(r => [r.ci, JSON.parse(r.val), r.tier]);
    const tiers = {}; for (const r of this.sql.exec('SELECT * FROM learned').toArray()) tiers[r.cat] = [r.total, JSON.parse(r.rows)];
    this.live = { v: Date.now(), add, tiers }; setLive(this.live);
  }
  recompute() {
    // patches first (learned rows index into the patched answer lists)
    applyLive(CATS, BASE, { add: this.live.add });
    this.sql.exec('DELETE FROM learned');
    for (const { cat, n } of this.sql.exec('SELECT cat, n FROM ctot WHERE n >= ?', MIN_REAL).toArray()) {
      const c = CATS[cat]; if (!c) continue;
      const byKey = new Map(this.sql.exec('SELECT k, n FROM tally2 WHERE cat=?', cat).toArray().map(r => [r.k, r.n]));
      const counts = new Map(c.a.map((x, i) => [i, byKey.get(ansKey(x)) || 0]));
      this.sql.exec('INSERT INTO learned VALUES(?,?,?)', cat, n, JSON.stringify(learnTiers(c, counts, n)));
    }
    this.kv('recomputed', Date.now()); LIVE = { v: 0 }; this.rebuildLive();
  }
  maybeRecompute() { if (Date.now() - (+this.kv('recomputed') || 0) > RECOMPUTE_EVERY) this.recompute(); }
  tally(id, ci, hit) {
    if (!id || !(ci >= 0) || !(hit >= 0)) return;
    if (this.sql.exec('SELECT 1 FROM seen WHERE id=? AND cat=?', id, ci).toArray().length) return; // one vote per diver per prompt
    this.sql.exec('INSERT INTO seen VALUES(?,?)', id, ci);
    this.sql.exec('INSERT INTO tally2 VALUES(?,?,1) ON CONFLICT(cat, k) DO UPDATE SET n = n + 1', ci, ansKey(CATS[ci].a[hit]));
    this.sql.exec('INSERT INTO ctot VALUES(?,1) ON CONFLICT(cat) DO UPDATE SET n = n + 1', ci);
  }
  // ----- accounts + names -----
  acct(id) { return id ? this.sql.exec('SELECT name, lname, secret, created FROM accounts WHERE id=?', id).toArray()[0] || null : null; }
  isBanned(id) { return !!(id && this.sql.exec('SELECT 1 FROM banned WHERE id=? AND (until IS NULL OR until > ?)', id, Date.now()).toArray().length); }
  banInfo(id) { const r = id && this.sql.exec('SELECT why, until FROM banned WHERE id=? AND (until IS NULL OR until > ?)', id, Date.now()).toArray()[0]; return r ? { why: r.why, until: r.until || null } : null; }
  ban(id, why, hours, by) { this.sql.exec('INSERT OR REPLACE INTO banned(id, t, why, until, by) VALUES(?,?,?,?,?)', id, Date.now(), String(why || 'Broke the rules').slice(0, 120), hours > 0 ? Date.now() + hours * 3600e3 : null, by || ''); }
  flag(id, kind, detail) { if (!this.sql.exec("SELECT 1 FROM review WHERE id=? AND kind=? AND status='open' AND t > ?", id, kind, Date.now() - 864e5).toArray().length) this.sql.exec("INSERT INTO review(t, id, kind, detail, status) VALUES(?,?,?,?,'open')", Date.now(), id, kind, String(detail).slice(0, 300)); }
  flags() { return Object.assign({ pearlMult: 1, off: {}, delibird: 'auto', note: '' }, JSON.parse(this.kv('flags') || '{}')); }
  seen(id) { if (!id || id.length < 8) return; const d = new Date().toISOString().slice(0, 10); this.sql.exec('INSERT OR IGNORE INTO act VALUES(?,?)', id, d); this.sql.exec('INSERT OR IGNORE INTO first_seen VALUES(?,?)', id, d); }
  displayName(id, typed) {
    const a = this.acct(id); if (a) return a.name;
    const n = nameOk(typed) ? typed : guestName(id);
    const owner = this.sql.exec('SELECT id FROM accounts WHERE lname=?', n.toLowerCase()).toArray()[0];
    return owner && owner.id !== id ? guestName(id) : n; // a guest can't wear someone's claimed name
  }
  // ----- boards -----
  board(day, id, code) {
    const W = 's.day=? AND s.id NOT IN (SELECT id FROM banned WHERE until IS NULL OR until > unixepoch()*1000)' + (code ? ' AND s.id IN (SELECT id FROM flm WHERE code=?)' : ''), args = code ? [day, code] : [day];
    const total = this.sql.exec(`SELECT COUNT(*) AS n, AVG(s.score) AS avg FROM scores s WHERE ${W}`, ...args).one();
    const top = this.sql.exec(`SELECT s.id, s.name, s.score, s.tiers, a.name AS an FROM scores s LEFT JOIN accounts a ON a.id = s.id WHERE ${W} ORDER BY s.score DESC, s.t ASC LIMIT 25`, ...args).toArray()
      .map((r, k) => ({ rank: k + 1, name: r.an || r.name, v: r.an ? 1 : 0, score: r.score, tiers: r.tiers, me: r.id === id }));
    let me = null; const mine = id && this.sql.exec(`SELECT s.score, s.t FROM scores s WHERE ${W} AND s.id=?`, ...args, id).toArray()[0];
    if (mine) { const above = this.sql.exec(`SELECT COUNT(*) AS n FROM scores s WHERE ${W} AND (s.score > ? OR (s.score = ? AND s.t < ?))`, ...args, mine.score, mine.score, mine.t).one().n; me = { rank: above + 1, score: mine.score }; }
    return { day, code: code || null, total: total.n, avg: Math.round(total.avg || 0), top, me };
  }
  myLeagues(id) { return this.sql.exec('SELECT f.code, f.name, f.owner, (SELECT COUNT(*) FROM flm m2 WHERE m2.code = f.code) AS members FROM flm m JOIN fl f ON f.code = m.code WHERE m.id=? ORDER BY m.t', id).toArray().map(r => ({ code: r.code, name: r.name, members: r.members, owner: r.owner === id })); }
  // ----- seasons -----
  get(id) {
    const S = seasonOf(), r = this.sql.exec('SELECT * FROM rs WHERE season=? AND id=?', S, id).toArray()[0]; if (r) return r;
    const p = this.sql.exec('SELECT rating, name FROM rs WHERE season=? AND id=?', prevSeason(S), id).toArray()[0];
    return { season: S, id, name: p ? p.name : '', rating: p ? Math.round(1000 + (p.rating - 1000) / 2) : 1000, games: 0, wins: 0 }; // soft reset
  }
  put(p) { this.sql.exec('INSERT OR REPLACE INTO rs VALUES(?,?,?,?,?,?,?)', seasonOf(), p.id, p.name, p.rating, p.games, p.wins, Date.now()); }
  badges(id) {
    const out = [], cur = seasonOf();
    for (const { season } of this.sql.exec('SELECT DISTINCT season FROM rs WHERE id=? AND season < ? AND games >= 5 ORDER BY season DESC LIMIT 24', id, cur).toArray()) {
      const me = this.sql.exec('SELECT rating FROM rs WHERE season=? AND id=?', season, id).one();
      const rank = this.sql.exec('SELECT COUNT(*) AS n FROM rs WHERE season=? AND games >= 5 AND rating > ? AND id NOT IN (SELECT id FROM banned WHERE until IS NULL OR until > unixepoch()*1000)', season, me.rating).one().n + 1;
      out.push({ season, rank, b: rank === 1 ? 'champion' : rank <= 3 ? 'podium' : rank <= 10 ? 'top10' : 'ranked' });
    }
    return out;
  }
  admin(req) { const k = this.env && this.env.ADMIN_KEY; return k && req.headers.get('x-admin-key') === k; }
  // ----- the Hall of Origin: passcode gate -> short-lived admin token -----
  // the Hall passcode: 67420, unless you ever change it in The Gate tab (or set an ADMIN_PASSCODE secret)
  async passHash() { const e = this.env || {}; return this.kv('passhash') || await sha('pokrillion-gate:' + String(e.ADMIN_PASSCODE || '67420')); }
  keyMatches(code) { const k = this.env && this.env.ADMIN_KEY; return !!(k && String(code || '') === String(k)); } // your ADMIN_KEY always opens the gate as owner (a master key)
  maint() { const m = JSON.parse(this.kv('maint') || 'null'); if (!m || !m.mode || m.mode === 'off') return null; return { ...m, state: m.at > Date.now() ? 'soon' : 'on' }; }
  tables() { return this.sql.exec("SELECT name FROM sqlite_master WHERE type='table'").toArray().map(r => r.name).filter(n => !/^(sqlite_|_cf_|__)/.test(n)); }
  async savePoint(label) {
    try { const b = await this.ctx.storage.getCurrentBookmark(); const pts = JSON.parse(this.kv('rpoints') || '[]'); pts.unshift({ t: Date.now(), label: String(label || 'Restore point').slice(0, 60), b }); this.kv('rpoints', JSON.stringify(pts.slice(0, 25))); return true; }
    catch (e) { return false; } // point-in-time recovery only exists on the live Cloudflare site, not in local testing
  }
  async tokenOk(req) { return !!(await this.who(req)); }
  async who(req) { // -> { role: owner|mod|helper, name } or null
    if (this.admin(req)) return { role: 'owner', name: 'owner' };
    const t = req.headers.get('x-admin-token'); if (!t || t.length < 20) return null;
    const raw = this.kv('tok:' + await sha(t)); if (!raw) return null;
    let v; try { v = JSON.parse(raw); } catch (e) { v = null; } if (typeof v === 'number') v = { e: v, r: 'owner', w: 'owner' };
    return v && v.e > Date.now() ? { role: v.r || 'owner', name: v.w || 'owner' } : null;
  }
  afterSave(id, cur, data, t) {
    try {
      const last = this.sql.exec('SELECT MAX(t) AS t FROM save_hist WHERE id=?', id).one().t || 0;
      if (t - last > 20 * 60e3) { this.sql.exec('INSERT OR REPLACE INTO save_hist VALUES(?,?,?)', id, t, data); this.sql.exec('DELETE FROM save_hist WHERE id=? AND t NOT IN (SELECT t FROM save_hist WHERE id=? ORDER BY t DESC LIMIT 10)', id, id); }
      if (!cur) return;
      const a = JSON.parse(cur.data || '{}'), z = JSON.parse(data), d = (z.pearls || 0) - (a.pearls || 0), day = new Date().toISOString().slice(0, 10);
      if (d) this.sql.exec('INSERT INTO pearl_flow VALUES(?,?,?) ON CONFLICT(day) DO UPDATE SET earned = earned + excluded.earned, spent = spent + excluded.spent', day, Math.max(0, d), Math.max(0, -d));
      // can these pearls be real? play caps at ~25/day plus easter eggs; server gifts and codes are in the ledger
      const hrs = Math.max(1, (t - cur.t) / 3600e3), server = this.sql.exec('SELECT COALESCE(SUM(amount),0) AS n FROM ledger WHERE id=? AND t > ?', id, cur.t - 60e3).one().n;
      const room = 150 + Math.ceil(hrs / 24) * 120 + server;
      if (d > room) this.flag(id, 'pearls', `Pearls jumped +${d} in ${hrs < 2 ? Math.round(hrs * 60) + ' min' : Math.round(hrs) + ' h'} (allowed about ${room}). Was ${a.pearls || 0}, now ${z.pearls || 0}.`);
    } catch (e) {}
  }
  log(what, who, why) { this.sql.exec('INSERT INTO admin_log(t, what, who, why) VALUES(?,?,?,?)', Date.now(), String(what).slice(0, 200), who ? String(who.name || who) : (this._who ? this._who.name : ''), String(why || this._why || '').slice(0, 200)); }
  async fetch(req) {
    const url = new URL(req.url), P = url.pathname, Q = k => url.searchParams.get(k), body = () => req.json().catch(() => ({}));
    if (P === '/api/live') { this.maybeRecompute(); return json(this.live); }
    if (P === '/api/me') { const id = cleanId(Q('id')), r = this.get(id), a = this.acct(id); return json({ ...r, account: a ? a.name : null, ban: this.banInfo(id), badges: id ? this.badges(id) : [], season: seasonOf(), ends: seasonEnds(seasonOf()) }); }
    if (P === '/api/leaderboard') {
      const S = Q('season') || seasonOf();
      const top = this.sql.exec('SELECT r.id, r.name, r.rating, r.games, r.wins, a.name AS an FROM rs r LEFT JOIN accounts a ON a.id = r.id WHERE r.season=? AND r.games >= 5 AND r.id NOT IN (SELECT id FROM banned WHERE until IS NULL OR until > unixepoch()*1000) ORDER BY r.rating DESC LIMIT 50', S).toArray()
        .map(r => ({ name: r.an || r.name, v: r.an ? 1 : 0, rating: r.rating, games: r.games, wins: r.wins }));
      return json({ season: S, ends: seasonEnds(S), top });
    }
    if (P === '/api/report' && req.method === 'POST') {
      const b = await body(); const ci = Number.isInteger(b.ci) && CATS[b.ci] ? b.ci : CATS.findIndex(c => c.q === b.prompt);
      this.sql.exec('INSERT INTO reports(t, prompt, answer, ci, status) VALUES(?,?,?,?,?)', Date.now(), String(b.prompt || '').slice(0, 200), String(b.answer || '').slice(0, 60), ci, 'open'); return json({ ok: true });
    }
    if (P === '/api/report-name' && req.method === 'POST') { const b = await body(); const n = String(b.name || '').slice(0, 16), by = cleanId(b.id); if (n && by) this.sql.exec('INSERT OR IGNORE INTO name_reports VALUES(?,?,?)', Date.now(), n, by); return json({ ok: true }); }
    if (P === '/api/tally' && req.method === 'POST') { // answers from solo dives and Score Battles feed the learned rarity
      const b = await body(), ci = +b.ci, c = CATS[ci], id = cleanId(b.id); if (!c || !id) return json({ ok: false }, 400);
      const r = M.match(c, String(b.text || '').slice(0, 40)); if (!r.err) this.tally(id, ci, r.hit); return json({ ok: true });
    }
    // ----- accounts: a unique name + a recovery code. No email, no password. -----
    if (P === '/api/account') { const a = this.acct(cleanId(Q('id'))); return json(a ? { name: a.name, created: a.created } : {}); }
    if (P === '/api/account/claim' && req.method === 'POST') {
      const b = await body(), id = cleanId(b.id), name = String(b.name || '').trim();
      if (id.length < 8) return json({ error: 'Bad device id.' }, 400);
      if (!nameOk(name)) return json({ error: 'Names are 3–16 letters, numbers or _, and nothing rude.' }, 400);
      if (reservedName(name)) return json({ error: `"${name}" is reserved. Pick something that's yours!` }, 400);
      { const ip = await sha('ip:' + (req.headers.get('cf-connecting-ip') || 'local')), k = 'claims:' + ip.slice(0, 16), now = Date.now(), list = JSON.parse(this.kv(k) || '[]').filter(t => t > now - 3600e3);
        if (list.length >= 40) return json({ error: 'Too many names from this network. Try again in an hour.' }, 429); list.push(now); this.kv(k, JSON.stringify(list)); }
      const mine = this.acct(id), taken = this.sql.exec('SELECT id FROM accounts WHERE lname=?', name.toLowerCase()).toArray()[0];
      if (taken && taken.id !== id) return json({ error: `"${name}" is already taken. Try another!` }, 409);
      if (mine) { // rename: needs the recovery code
        if (await sha(String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')) !== mine.secret) return json({ error: 'Wrong recovery code.' }, 403);
        const rk = 'renames:' + id, rl = JSON.parse(this.kv(rk) || '[]').filter(t => t > Date.now() - 864e5); if (rl.length >= 3) return json({ error: 'You can rename 3 times a day. Try tomorrow!' }, 429);
        rl.push(Date.now()); this.kv(rk, JSON.stringify(rl));
        this.sql.exec('UPDATE accounts SET lname=?, name=? WHERE id=?', name.toLowerCase(), name, id); return json({ name });
      }
      const code = pin3(); this.sql.exec('INSERT INTO accounts VALUES(?,?,?,?,?)', name.toLowerCase(), name, id, await sha(code), Date.now());
      return json({ name, code });
    }
    if (P === '/api/account/login' && req.method === 'POST') {
      const b = await body(), ln = String(b.name || '').toLowerCase().trim(), a = this.sql.exec('SELECT id, name, secret FROM accounts WHERE lname=?', ln).toArray()[0];
      // short codes are easy to guess, so wrong tries are limited: 5 per name per 15 minutes, 25 per network per hour
      const now = Date.now(), ip = 'lip:' + (await sha('ip:' + (req.headers.get('cf-connecting-ip') || 'local'))).slice(0, 16), fk = 'lf:' + ln;
      const fails = JSON.parse(this.kv(fk) || '[]').filter(t => t > now - 15 * 60e3), ipf = JSON.parse(this.kv(ip) || '[]').filter(t => t > now - 3600e3);
      if (fails.length >= 5) return json({ error: `Too many wrong codes for ${b.name}. Wait ${Math.ceil((fails[0] + 15 * 60e3 - now) / 60e3)} minutes and try again.` }, 429);
      if (ipf.length >= 25) return json({ error: 'Too many wrong codes from this network. Try again in an hour.' }, 429);
      if (!a || await sha(normCode(b.code)) !== a.secret) { fails.push(now); ipf.push(now); this.kv(fk, JSON.stringify(fails)); this.kv(ip, JSON.stringify(ipf)); const left = 5 - fails.length; return json({ error: `That name and code don't match.${!a ? '' : left <= 0 ? ' Too many tries: wait 15 minutes.' : left <= 2 ? ` ${left} ${left === 1 ? 'try' : 'tries'} left.` : ''}` }, 403); }
      this.kv(fk, '[]');
      const sv = this.sql.exec('SELECT data, t FROM saves WHERE id=?', a.id).toArray()[0];
      return json({ id: a.id, name: a.name, save: sv ? { data: sv.data, t: sv.t } : null });
    }
    if (P === '/api/account/newcode' && req.method === 'POST') { // swap your code for a fresh 3-digit one
      const b = await body(), id = cleanId(b.id), a = this.acct(id); if (!a) return json({ error: 'Claim a name first.' }, 403);
      if (await sha(normCode(b.code)) !== a.secret) return json({ error: 'Wrong recovery code.' }, 403);
      const code = pin3(); this.sql.exec('UPDATE accounts SET secret=? WHERE id=?', await sha(code), id); return json({ code });
    }
    // ----- cloud saves: progress follows the claimed name (the recovery code proves it's yours) -----
    if ((P === '/api/save' || P === '/api/save/get') && req.method === 'POST') {
      const b = await body(), id = cleanId(b.id), a = this.acct(id);
      if (!a) return json({ error: 'Claim a name first.' }, 403);
      if (await sha(String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')) !== a.secret) return json({ error: 'Wrong recovery code.' }, 403);
      if (P === '/api/save/get') { const sv = this.sql.exec('SELECT data, t FROM saves WHERE id=?', id).toArray()[0]; return json({ save: sv ? { data: sv.data, t: sv.t } : null }); }
      const data = typeof b.data === 'string' ? b.data : JSON.stringify(b.data || {});
      if (data.length > 300000) return json({ error: 'Save is too big.' }, 413);
      const cur = this.sql.exec('SELECT data, t FROM saves WHERE id=?', id).toArray()[0];
      if (cur && b.base != null && cur.t > +b.base) return json({ error: 'Another device saved newer progress.', conflict: true, save: { data: cur.data, t: cur.t } }, 409);
      const t = Math.max(Date.now(), cur ? cur.t + 1 : 0); this.sql.exec('INSERT OR REPLACE INTO saves VALUES(?,?,?)', id, data, t);
      this.afterSave(id, cur, data, t); this.seen(id);
      return json({ ok: true, t });
    }
    if (P === '/api/account/name') { const id = cleanId(Q('id')); return json({ name: this.displayName(id, Q('name')), banned: this.isBanned(id) }); }
    // ----- Daily Dive crowd stats + leaderboard (server re-checks every answer) -----
    if (P === '/api/daily/answer' && req.method === 'POST') {
      const b = await body(); const day = validDay(b.day), id = cleanId(b.id), i = +b.i;
      if (!day || !id || !(i >= 0 && i < 7)) return json({ error: 'bad request' }, 400);
      let row = this.sql.exec('SELECT label FROM picks WHERE day=? AND id=? AND i=?', day, id, i).toArray()[0];
      if (!row) {
        const ci = dailyList(day)[i], c = CATS[ci]; let label = '__miss', tier = -1;
        if (!b.miss) { const r = M.match(c, String(b.text || '').slice(0, 40)); if (!r.err) { label = M.label(c, r.hit); tier = c.a[r.hit][1]; this.tally(id, ci, r.hit); } }
        this.sql.exec('INSERT OR IGNORE INTO picks(day, id, i, label, tier, t) VALUES(?,?,?,?,?,?)', day, id, i, label, tier, Date.now()); row = { label };
        // the clock never pauses: answer i must land within about a minute per prompt of the first one
        const st = this.sql.exec('SELECT MIN(t) AS t FROM picks WHERE day=? AND id=?', day, id).one().t;
        if (st && i > 0 && Date.now() - st > (i + 1) * 75e3 + 60e3) this.flag(id, 'daily-time', `${day}: answer ${i + 1} came ${Math.round((Date.now() - st) / 1000)} s after the first (the clock allows about ${Math.round(((i + 1) * 75e3 + 60e3) / 1000)} s).`);
      }
      const tot = this.sql.exec('SELECT COUNT(*) AS n FROM picks WHERE day=? AND i=?', day, i).one().n;
      const same = this.sql.exec('SELECT COUNT(*) AS n FROM picks WHERE day=? AND i=? AND label=?', day, i, row.label).one().n;
      return json({ label: row.label, same, total: tot, pct: tot ? same / tot : 0 });
    }
    if (P === '/api/daily/finish' && req.method === 'POST') {
      const b = await body(); const day = validDay(b.day), id = cleanId(b.id);
      if (!day || !id) return json({ error: 'bad request' }, 400);
      const picks = this.sql.exec('SELECT i, tier FROM picks WHERE day=? AND id=? ORDER BY i', day, id).toArray();
      if (picks.length === 7 && !this.sql.exec('SELECT 1 FROM scores WHERE day=? AND id=?', day, id).toArray().length) {
        const tiers = picks.map(p => p.tier), score = tiers.reduce((a, t) => a + (t >= 0 ? PTS[t] : 0), 0);
        this.sql.exec('INSERT OR IGNORE INTO scores VALUES(?,?,?,?,?,?)', day, id, this.displayName(id, b.name), score, tiers.join(','), Date.now());
      }
      return json({ ...this.board(day, id), leagues: this.myLeagues(id).map(l => ({ ...l, board: this.board(day, id, l.code) })) });
    }
    if (P === '/api/daily/board') { const day = validDay(Q('day')); if (!day) return json({ error: 'bad day' }, 400); const id = cleanId(Q('id')), code = (Q('code') || '').toUpperCase().replace(/[^A-Z0-9]/g, '') || null; return json(this.board(day, id, code)); }
    // ----- friend leagues -----
    if (P === '/api/fl/mine') return json({ leagues: this.myLeagues(cleanId(Q('id'))) });
    if (P === '/api/fl/create' && req.method === 'POST') {
      const b = await body(), id = cleanId(b.id), name = String(b.name || '').trim().slice(0, 24);
      if (!id) return json({ error: 'bad id' }, 400);
      if (!/^[A-Za-z0-9 _'!&-]{3,24}$/.test(name) || BAD.some(w => fold(name).includes(w))) return json({ error: 'League names: 3–24 letters, numbers or spaces, nothing rude.' }, 400);
      if (this.sql.exec('SELECT COUNT(*) AS n FROM fl WHERE owner=?', id).one().n >= 5) return json({ error: 'You can run up to 5 leagues.' }, 400);
      if (this.myLeagues(id).length >= 10) return json({ error: 'You can be in up to 10 leagues.' }, 400);
      let code; do { code = randCode(6); } while (this.sql.exec('SELECT 1 FROM fl WHERE code=?', code).toArray().length);
      this.sql.exec('INSERT INTO fl VALUES(?,?,?,?)', code, name, id, Date.now()); this.sql.exec('INSERT INTO flm VALUES(?,?,?)', code, id, Date.now());
      return json({ code, name });
    }
    if (P === '/api/fl/join' && req.method === 'POST') {
      const b = await body(), id = cleanId(b.id), code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const f = this.sql.exec('SELECT * FROM fl WHERE code=?', code).toArray()[0]; if (!f || !id) return json({ error: 'No league has that code.' }, 404);
      if (this.sql.exec('SELECT COUNT(*) AS n FROM flm WHERE code=?', code).one().n >= 100) return json({ error: 'That league is full (100 divers).' }, 400);
      if (this.myLeagues(id).length >= 10) return json({ error: 'You can be in up to 10 leagues.' }, 400);
      this.sql.exec('INSERT OR IGNORE INTO flm VALUES(?,?,?)', code, id, Date.now()); return json({ code, name: f.name });
    }
    if (P === '/api/fl/leave' && req.method === 'POST') { const b = await body(); this.sql.exec('DELETE FROM flm WHERE code=? AND id=?', String(b.code || ''), cleanId(b.id)); return json({ ok: true }); }
    if (P === '/api/fl/info') { const f = this.sql.exec('SELECT code, name, (SELECT COUNT(*) FROM flm WHERE code=fl.code) AS members FROM fl WHERE code=?', (Q('code') || '').toUpperCase()).toArray()[0]; return json(f || {}); }
    // ----- ratings (called by Rooms) -----
    if (P === '/api/rate' && req.method === 'POST') {
      const { a, b, sa } = await req.json(); const A = this.get(a.id), B = this.get(b.id); A.name = this.displayName(a.id, a.name); B.name = this.displayName(b.id, b.name);
      const ea = 1 / (1 + Math.pow(10, (B.rating - A.rating) / 400)), ka = A.games < 10 ? 40 : 24, kb = B.games < 10 ? 40 : 24;
      const out = { [a.id]: { old: A.rating }, [b.id]: { old: B.rating } };
      A.rating += ka * (sa - ea); B.rating += kb * ((1 - sa) - (1 - ea)); A.games++; B.games++; if (sa === 1) A.wins++; if (sa === 0) B.wins++;
      this.put(A); this.put(B); out[a.id].new = A.rating; out[b.id].new = B.rating; return json(out);
    }
    // ----- admin review API (needs the ADMIN_KEY secret in the x-admin-key header) -----
    if (P === '/api/gifts') { // pearls an admin sent: personal ones + "everyone" ones, each delivered once
      const id = cleanId(Q('id')); if (id.length < 8) return json({ gifts: [] });
      const mine = this.sql.exec('SELECT gid, amount, note FROM gifts WHERE id=? AND claimed IS NULL', id).toArray();
      const all = this.sql.exec("SELECT gid, amount, note FROM gifts WHERE id='*' AND gid NOT IN (SELECT gid FROM gift_claims WHERE id=?)", id).toArray();
      for (const g of mine) { this.sql.exec('UPDATE gifts SET claimed=? WHERE gid=?', Date.now(), g.gid); this.sql.exec('INSERT INTO ledger VALUES(?,?,?,?,?)', Date.now(), id, 'gift', g.amount, g.note); }
      for (const g of all) { this.sql.exec('INSERT OR IGNORE INTO gift_claims VALUES(?,?)', g.gid, id); this.sql.exec('INSERT INTO ledger VALUES(?,?,?,?,?)', Date.now(), id, 'gift', g.amount, g.note); }
      return json({ gifts: [...mine, ...all].map(g => ({ amount: g.amount, note: g.note })) });
    }
    if (P === '/api/ev' && req.method === 'POST') { // the game's activity log: batched, small, no personal data
      const b = await body(), id = cleanId(b.id); if (!id || id.length < 8) return json({ ok: false });
      const now = Date.now(), day = new Date().toISOString().slice(0, 10), K = new Set(['bye', 'visit', 'time', 'dive', 'done', 'share', 'party', 'battle', 'boss', 'shop', 'dex', 'gift', 'egg', 'quit']);
      const evs = (Array.isArray(b.evs) ? b.evs : []).slice(0, 40).filter(e => e && K.has(e.k)); let left = false;
      if (!this.sql.exec('SELECT 1 FROM visitors WHERE id=?', id).toArray().length) this.sql.exec('INSERT INTO visitors(id, first, last, visits, secs) VALUES(?,?,?,0,0)', id, now, now);
      for (const e of evs) {
        const a = String(e.a == null ? '' : e.a).slice(0, 60), n = Math.max(0, Math.min(1e6, +e.n || 0));
        if (e.k === 'time') { this.sql.exec('UPDATE visitors SET secs = secs + ? WHERE id=?', Math.min(n, 3600), id); continue; }
        if (e.k === 'bye') { left = true; continue; } // they closed or hid the game: not online any more
        if (e.k === 'visit') { const [ref, dev] = a.split('|'); this.sql.exec('UPDATE visitors SET visits = visits + 1, ref = COALESCE(ref, ?), dev = ? WHERE id=?', (ref || 'direct').slice(0, 40), (dev || '').slice(0, 20), id); }
        this.sql.exec('INSERT INTO ev VALUES(?,?,?,?,?,?)', now, day, id, e.k, a, n);
      }
      const cc = (req.headers.get('x-pk-cc') || '').toUpperCase(); if (/^[A-Z]{2}$/.test(cc) && cc !== 'XX' && cc !== 'T1') this.sql.exec('UPDATE visitors SET cc=? WHERE id=?', cc, id);
      this.sql.exec('UPDATE visitors SET last=?, gone=? WHERE id=?', now, left ? 1 : 0, id); this.seen(id);
      if (this.kv('evPrune') !== day) { this.kv('evPrune', day); this.sql.exec('DELETE FROM ev WHERE t < ?', now - 120 * 864e5); }
      return json({ ok: true });
    }
    if (P === '/api/feedback' && req.method === 'POST') {
      const b = await body(), id = cleanId(b.id), text = String(b.text || '').trim().slice(0, 1500), kind = ['bug', 'idea', 'other'].includes(b.kind) ? b.kind : 'other';
      if (text.length < 4) return json({ error: 'Tell us a little more first.' }, 400);
      const k = 'fb:' + (id || await sha('ip:' + (req.headers.get('cf-connecting-ip') || 'local'))), list = JSON.parse(this.kv(k) || '[]').filter(t => t > Date.now() - 3600e3);
      if (list.length >= 5) return json({ error: 'Thanks! That is plenty for now. Try again in an hour.' }, 429); list.push(Date.now()); this.kv(k, JSON.stringify(list));
      const a = id ? this.acct(id) : null;
      this.sql.exec("INSERT INTO feedback(t, id, name, kind, text, meta, status) VALUES(?,?,?,?,?,?,'open')", Date.now(), id || '', a ? a.name : '', kind, text, String(JSON.stringify(b.meta || {})).slice(0, 600));
      return json({ ok: true });
    }
    if (P === '/api/config') { const id = cleanId(Q('id')), a = this.acct(id); this.seen(id); return json({ flags: this.flags(), ban: this.banInfo(id), acct: a ? a.name : null }); } // acct lets the game notice a rename or removal by the team
    if (P === '/api/promo' && req.method === 'POST') {
      const b = await body(), id = cleanId(b.id), code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20), now = Date.now();
      if (!this.acct(id)) return json({ error: 'Claim a diver name first. Gifts are tied to your name.' }, 403);
      const fk = 'promofail:' + id, fails = JSON.parse(this.kv(fk) || '[]').filter(t => t > now - 3600e3);
      if (fails.length >= 8) return json({ error: 'Too many tries. Pelipper needs a rest. Try again in an hour.' }, 429);
      const c = this.sql.exec('SELECT * FROM promo_codes WHERE code=?', code).toArray()[0];
      const bad = msg => { fails.push(now); this.kv(fk, JSON.stringify(fails)); return json({ error: msg }, 400); };
      if (!c || !c.active) return bad("Pelipper couldn't find that code.");
      if (c.expires && c.expires < now) return bad('That code has expired.');
      if (c.max_uses && c.uses >= c.max_uses) return bad('That code has been used up.');
      if (this.sql.exec('SELECT 1 FROM promo_redemptions WHERE code=? AND id=?', code, id).toArray().length) return json({ error: 'You already opened this gift.' }, 409);
      this.sql.exec('INSERT INTO promo_redemptions VALUES(?,?,?)', code, id, now); this.sql.exec('UPDATE promo_codes SET uses = uses + 1 WHERE code=?', code);
      if (c.pearls) this.sql.exec('INSERT INTO ledger VALUES(?,?,?,?,?)', now, id, 'code:' + code, c.pearls, c.note || '');
      return json({ ok: true, pearls: c.pearls || 0, item: c.item || null, note: c.note || '' });
    }
    if (P === '/api/status') { const m = this.maint(); const o = JSON.parse(this.kv('motd') || '{}'); return json({ maint: m, motd: o.text && (!o.until || o.until > Date.now()) ? o : null, now: Date.now() }); }
    if (P === '/api/motd') { const m = JSON.parse(this.kv('motd') || '{}'); return json(m.text && (!m.until || m.until > Date.now()) ? m : {}); }
    if (P === '/api/admin/unlock' && req.method === 'POST') {
      const b = await body(), now = Date.now(), f = JSON.parse(this.kv('unlockFails') || '{"n":0,"t":0}');
      if (f.n >= 5 && now - f.t < 10 * 60e3) return json({ error: 'Arceus is resting. Try again in ' + Math.ceil((10 * 60e3 - (now - f.t)) / 60e3) + ' min.' }, 429);
      const h = await sha('pokrillion-gate:' + String(b.code || '')); let role = null, wname = 'owner';
      if (h === await this.passHash() || this.keyMatches(b.code)) role = 'owner';
      else { const m = this.sql.exec('SELECT name, role FROM mods WHERE hash=?', h).toArray()[0]; if (m) { role = m.role; wname = m.name; } }
      if (!role) { this.kv('unlockFails', JSON.stringify({ n: now - f.t > 10 * 60e3 ? 1 : f.n + 1, t: now })); return json({ error: 'wrong' }, 403); }
      this.kv('unlockFails', '{"n":0,"t":0}');
      for (const r of this.sql.exec("SELECT k, v FROM kv WHERE k LIKE 'tok:%'").toArray()) { let e = 0; try { const v = JSON.parse(r.v); e = typeof v === 'number' ? v : v.e; } catch (er) {} if (!(e > now)) this.sql.exec('DELETE FROM kv WHERE k=?', r.k); }
      const token = randCode(40, 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'); this.kv('tok:' + await sha(token), JSON.stringify({ e: now + 12 * 3600e3, r: role, w: wname })); this.log('gate opened', { name: wname });
      return json({ token, ttl: 12 * 3600e3, role, name: wname });
    }
    if (P.startsWith('/api/admin/')) {
      const me = await this.who(req); if (!me) return json({ error: 'The gate is closed. Unlock it again.' }, 403);
      const act = P.slice(11), need = OWNER_ONLY.has(act) ? 'owner' : MOD_UP.has(act) ? 'mod' : 'helper', rank = { helper: 1, mod: 2, owner: 3 };
      if ((rank[me.role] || 0) < rank[need]) return json({ error: `Only ${need === 'owner' ? 'the owner' : 'mods'} can do that. You're signed in as a ${me.role}.` }, 403);
      this._who = me; try { this._why = decodeURIComponent(req.headers.get('x-why') || ''); } catch (e) { this._why = ''; }
      if (act === 'whoami') return json(me);
      // ----- maintenance: warn players, pause online play (or everything), then resume -----
      if (P === '/api/admin/maint' && req.method === 'POST') {
        const b = await body(), mode = ['off', 'online', 'all'].includes(b.mode) ? b.mode : 'off';
        if (mode === 'off') { this.kv('maint', JSON.stringify({ mode: 'off' })); this.log('maintenance ended'); return json({ ok: true, maint: null }); }
        const mins = Math.max(0, Math.min(60, +b.minutes || 0)), eta = Math.max(1, Math.min(240, +b.eta || 30));
        const m = { mode, at: Date.now() + mins * 60e3, eta, msg: String(b.msg || '').slice(0, 140), t: Date.now() };
        this.kv('maint', JSON.stringify(m)); const saved = await this.savePoint('Before maintenance'); this.log(`maintenance (${mode}) ${mins ? 'in ' + mins + ' min' : 'now'}`);
        return json({ ok: true, maint: this.maint(), point: saved });
      }
      // ----- backups: download everything as one JSON file, or load one back -----
      if (P === '/api/admin/backup') {
        const SKIP_KV = /^(tok:|passhash$|maint$|rpoints$)/, data = {};
        for (const t of this.tables()) { let rows = this.sql.exec(`SELECT * FROM "${t}"`).toArray(); if (t === 'kv') rows = rows.filter(r => !SKIP_KV.test(r.k)); data[t] = rows; }
        this.log('backup downloaded');
        return new Response(JSON.stringify({ pokrillion: 'backup', v: 1, t: Date.now(), counts: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length])), data }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'content-disposition': `attachment; filename="pokrillion-backup-${new Date().toISOString().slice(0, 16).replace(':', '')}.json"` } });
      }
      if (P === '/api/admin/restore' && req.method === 'POST') {
        const b = await body(); if (b.confirm !== 'RESTORE') return json({ error: 'Type RESTORE to confirm.' }, 400);
        const bk = b.backup; if (!bk || bk.pokrillion !== 'backup' || !bk.data || typeof bk.data !== 'object') return json({ error: "That file isn't a Pokrillion backup." }, 400);
        const point = await this.savePoint('Before restoring a backup'), have = new Set(this.tables()), KEEP_KV = /^(tok:|passhash$|maint$|rpoints$)/, counts = {};
        try {
          this.ctx.storage.transactionSync(() => {
            for (const [t, rows] of Object.entries(bk.data)) {
              if (!have.has(t) || !Array.isArray(rows)) continue; const cols = new Set(this.sql.exec(`PRAGMA table_info("${t}")`).toArray().map(c => c.name));
              if (t === 'kv') { for (const r of this.sql.exec('SELECT k FROM kv').toArray()) if (!KEEP_KV.test(r.k)) this.sql.exec('DELETE FROM kv WHERE k=?', r.k); } else this.sql.exec(`DELETE FROM "${t}"`);
              let n = 0; for (const r of rows) { if (!r || typeof r !== 'object') continue; if (t === 'kv' && KEEP_KV.test(r.k)) continue; const ks = Object.keys(r).filter(k => cols.has(k)); if (!ks.length) continue; this.sql.exec(`INSERT OR REPLACE INTO "${t}" (${ks.map(k => `"${k}"`).join(',')}) VALUES (${ks.map(() => '?').join(',')})`, ...ks.map(k => r[k])); n++; }
              counts[t] = n;
            }
          });
        } catch (e) { return json({ error: 'Restore failed, nothing was changed: ' + e.message }, 500); }
        LIVE = { v: 0 }; try { this.rebuildLive(); } catch (e) {} this.log(`backup restored (from ${new Date(bk.t || 0).toISOString().slice(0, 16)})`);
        return json({ ok: true, counts, point });
      }
      // ----- restore points (Cloudflare keeps 30 days of history; live site only) -----
      if (P === '/api/admin/points') { let pitr = true; try { await this.ctx.storage.getCurrentBookmark(); } catch (e) { pitr = false; } return json({ pitr, rows: JSON.parse(this.kv('rpoints') || '[]').map(({ t, label }, i) => ({ i, t, label })) }); }
      if (P === '/api/admin/point' && req.method === 'POST') { const b = await body(); const ok = await this.savePoint(b.label || 'Saved by hand'); if (!ok) return json({ error: 'Restore points only work on the live Cloudflare site.' }, 501); this.log('restore point saved'); return json({ ok: true }); }
      if (P === '/api/admin/rewind' && req.method === 'POST') {
        const b = await body(); if (b.confirm !== 'REWIND') return json({ error: 'Type REWIND to confirm.' }, 400);
        try {
          let bm; if (Number.isInteger(b.i)) { const p = JSON.parse(this.kv('rpoints') || '[]')[b.i]; if (!p) return json({ error: 'No such restore point.' }, 404); bm = p.b; }
          else { const h = Math.max(.05, Math.min(24 * 29, +b.hours || 0)); bm = await this.ctx.storage.getBookmarkForTime(Date.now() - h * 3600e3); }
          const undo = await this.ctx.storage.onNextSessionRestoreBookmark(bm); this.log('rewind requested');
          setTimeout(() => { try { this.ctx.abort(); } catch (e) {} }, 100);
          return json({ ok: true, undo });
        } catch (e) { return json({ error: 'Rewind only works on the live Cloudflare site (' + e.message + ').' }, 501); }
      }
      if (P === '/api/admin/undo-rewind' && req.method === 'POST') {
        const b = await body(); if (!b.undo) return json({ error: 'Missing undo code.' }, 400);
        try { await this.ctx.storage.onNextSessionRestoreBookmark(String(b.undo)); setTimeout(() => { try { this.ctx.abort(); } catch (e) {} }, 100); return json({ ok: true }); } catch (e) { return json({ error: e.message }, 501); }
      }
      const A = P.slice(11), today = new Date().toISOString().slice(0, 10), one = (q, ...a) => this.sql.exec(q, ...a).toArray()[0] || {};
      if (A === 'stats') {
        const days = []; for (let i = 13; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10); const r = one('SELECT COUNT(*) AS n, AVG(score) AS avg FROM scores WHERE day=?', d); days.push({ day: d, n: r.n || 0, avg: Math.round(r.avg || 0) }); }
        return json({
          accounts: one('SELECT COUNT(*) AS n FROM accounts').n, newAccounts: one('SELECT COUNT(*) AS n FROM accounts WHERE created > ?', Date.now() - 7 * 864e5).n,
          today: one('SELECT COUNT(*) AS n, AVG(score) AS avg, MAX(score) AS best FROM scores WHERE day=?', today), days,
          top: this.sql.exec('SELECT name, score FROM scores WHERE day=? ORDER BY score DESC LIMIT 5', today).toArray(),
          answers: this.sql.exec('SELECT label, COUNT(*) AS n FROM picks WHERE day=? GROUP BY label ORDER BY n DESC LIMIT 8', today).toArray(),
          ranked: one('SELECT COUNT(*) AS n FROM rs WHERE season=? AND games > 0', seasonOf()).n, banned: one('SELECT COUNT(*) AS n FROM banned').n,
          reports: one("SELECT COUNT(*) AS n FROM reports WHERE status IS NULL OR status='open'").n, nameReports: one('SELECT COUNT(DISTINCT name) AS n FROM name_reports').n,
          leagues: one('SELECT COUNT(*) AS n FROM fl').n, giftsSent: one('SELECT COALESCE(SUM(amount),0) AS n FROM gifts').n,
          ...this.growth(), review: one("SELECT COUNT(*) AS n FROM review WHERE status='open'").n, feedback: one("SELECT COUNT(*) AS n FROM feedback WHERE status='open'").n, role: me.role, who: me.name,
        });
      }
      if (A === 'players') {
        const q = '%' + String(Q('q') || '').toLowerCase().replace(/[%_]/g, '') + '%';
        const rows = this.sql.exec('SELECT a.name, a.id, a.created, r.rating, r.games, (SELECT MAX(day) FROM scores s WHERE s.id = a.id) AS last FROM accounts a LEFT JOIN rs r ON r.id = a.id AND r.season = ? WHERE a.lname LIKE ? ORDER BY a.created DESC LIMIT 40', seasonOf(), q).toArray();
        return json({ rows: rows.map(r => ({ name: r.name, id: r.id.slice(0, 6), created: r.created, rating: r.rating ? Math.round(r.rating) : null, games: r.games || 0, last: r.last, banned: this.isBanned(r.id) })) });
      }
      if (A === 'gift' && req.method === 'POST') {
        const b = await body(), amount = Math.max(1, Math.min(100000, Math.round(+b.amount || 0))), note = String(b.note || 'A gift from the Hall of Origin').slice(0, 80), to = String(b.to || '').trim();
        let id = '*'; if (to !== '*') { const a = this.sql.exec('SELECT id, name FROM accounts WHERE lname=?', to.toLowerCase()).toArray()[0]; if (!a) return json({ error: `No account named "${to}".` }, 404); id = a.id; }
        this.sql.exec('INSERT INTO gifts(id, amount, note, t) VALUES(?,?,?,?)', id, amount, note, Date.now()); this.log(`gift ${amount} -> ${to === '*' ? 'everyone' : to}`);
        return json({ ok: true, to: to === '*' ? 'everyone' : to, amount });
      }
      if (A === 'gifts') return json({ rows: this.sql.exec("SELECT g.gid, g.amount, g.note, g.t, g.claimed, CASE WHEN g.id='*' THEN 'everyone' ELSE a.name END AS who, (SELECT COUNT(*) FROM gift_claims c WHERE c.gid = g.gid) AS claims FROM gifts g LEFT JOIN accounts a ON a.id = g.id ORDER BY g.gid DESC LIMIT 30").toArray() });
      if (A === 'ban' && req.method === 'POST') {
        const b = await body(), a = this.sql.exec('SELECT id FROM accounts WHERE lname=?', String(b.name || '').toLowerCase()).toArray()[0]; if (!a) return json({ error: 'No such account.' }, 404);
        const hrs = Math.max(0, Math.min(24 * 365, +b.hours || 0)), why = String(b.why || this._why || '').trim();
        if (b.ban && !why) return json({ error: 'Give a reason. The player sees it.' }, 400);
        if (b.ban) this.ban(a.id, why, hrs, me.name); else this.sql.exec('DELETE FROM banned WHERE id=?', a.id);
        this.log(`${b.ban ? 'ban' : 'unban'} ${b.name}${b.ban ? (hrs ? ` for ${hrs < 48 ? hrs + ' h' : Math.round(hrs / 24) + ' days'}` : ' forever') : ''}`, me, why); return json({ ok: true });
      }
      if (A === 'motd' && req.method === 'POST') {
        const b = await body(), text = String(b.text || '').slice(0, 140), hrs = Math.max(0, Math.min(24 * 30, +b.hours || 24));
        this.kv('motd', JSON.stringify(text ? { text, until: Date.now() + hrs * 3600e3, t: Date.now() } : {})); this.log(text ? 'broadcast: ' + text : 'broadcast cleared'); return json({ ok: true });
      }
      if (A === 'passcode' && req.method === 'POST') {
        const b = await body(), next = String(b.next || '');
        if (await sha('pokrillion-gate:' + String(b.old || '')) !== await this.passHash() && !this.keyMatches(b.old)) return json({ error: 'The old passcode is wrong.' }, 403);
        if (!/^[A-Za-z0-9]{4,16}$/.test(next)) return json({ error: 'Use 4–16 letters or numbers.' }, 400);
        this.kv('passhash', await sha('pokrillion-gate:' + next)); this.log('passcode changed'); return json({ ok: true });
      }
      if (A === 'log') return json({ rows: this.sql.exec('SELECT * FROM admin_log ORDER BY t DESC LIMIT 80').toArray() });
      // ----- promo codes (Pelipper Post) -----
      if (A === 'codes') return json({ rows: this.sql.exec('SELECT * FROM promo_codes ORDER BY created DESC LIMIT 60').toArray() });
      if (A === 'code' && req.method === 'POST') {
        const b = await body(), code = (String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '') || randCode(8)).slice(0, 20);
        const pearls = Math.max(0, Math.min(5000, Math.round(+b.pearls || 0))), item = String(b.item || '').replace(/[^a-z0-9:_-]/gi, '').slice(0, 40) || null;
        if (!pearls && !item) return json({ error: 'A code needs pearls or an item.' }, 400);
        if (this.sql.exec('SELECT 1 FROM promo_codes WHERE code=?', code).toArray().length) return json({ error: 'That code already exists.' }, 409);
        const days = Math.max(0, Math.min(365, +b.days || 0)), uses = Math.max(0, Math.min(1e6, Math.round(+b.uses || 0)));
        this.sql.exec('INSERT INTO promo_codes VALUES(?,?,?,?,?,?,?,?,1)', code, pearls, item, uses, 0, days ? Date.now() + days * 864e5 : null, String(b.note || '').slice(0, 80), Date.now());
        this.log(`code ${code} made (${pearls} pearls${item ? ' + ' + item : ''}${uses ? ', ' + uses + ' uses' : ''}${days ? ', ' + days + ' days' : ''})`, me, b.why); return json({ ok: true, code });
      }
      if (A === 'code-off' && req.method === 'POST') { const b = await body(); this.sql.exec('UPDATE promo_codes SET active=? WHERE code=?', b.on ? 1 : 0, String(b.code || '')); this.log(`code ${b.code} ${b.on ? 'turned on' : 'turned off'}`, me, b.why); return json({ ok: true }); }
      // ----- one player: look up, fix pearls, give items, roll back a save -----
      if (A === 'player') {
        const a = this.sql.exec('SELECT * FROM accounts WHERE lname=?', String(Q('name') || '').toLowerCase().trim()).toArray()[0]; if (!a) return json({ error: 'No account with that name.' }, 404);
        const sv = this.sql.exec('SELECT data, t FROM saves WHERE id=?', a.id).toArray()[0], s = sv ? JSON.parse(sv.data) : null;
        const sum = x => x ? { pearls: x.pearls || 0, items: ((x.shop || {}).owned || []).length, dives: (x.stats || {}).dives || x.dives || 0, best: (x.stats || {}).best || 0 } : null;
        return json({
          name: a.name, id: a.id.slice(0, 6), created: a.created, ban: this.banInfo(a.id), save: sv ? { t: sv.t, ...sum(s), owned: ((s.shop || {}).owned || []).slice(-40) } : null,
          hist: this.sql.exec('SELECT t, data FROM save_hist WHERE id=? ORDER BY t DESC', a.id).toArray().map(h => ({ t: h.t, ...sum(JSON.parse(h.data)) })),
          ledger: this.sql.exec('SELECT t, src, amount, note FROM ledger WHERE id=? ORDER BY t DESC LIMIT 20', a.id).toArray(),
          days: this.sql.exec('SELECT COUNT(*) AS n FROM act WHERE id=?', a.id).one().n, dailies: this.sql.exec('SELECT COUNT(*) AS n FROM scores WHERE id=?', a.id).one().n,
          flags: this.sql.exec('SELECT rid, t, kind, detail, status FROM review WHERE id=? ORDER BY t DESC LIMIT 10', a.id).toArray(),
        });
      }
      if ((A === 'player-edit' || A === 'player-restore') && req.method === 'POST') {
        const b = await body(), why = String(b.why || this._why || '').trim(); if (!why) return json({ error: 'Say why. It goes in the log.' }, 400);
        const a = this.sql.exec('SELECT id, name FROM accounts WHERE lname=?', String(b.name || '').toLowerCase()).toArray()[0]; if (!a) return json({ error: 'No such account.' }, 404);
        const sv = this.sql.exec('SELECT data, t FROM saves WHERE id=?', a.id).toArray()[0]; if (!sv) return json({ error: 'This player has no cloud save yet.' }, 404);
        let s = JSON.parse(sv.data), what = '';
        if (A === 'player-restore') { const h = this.sql.exec('SELECT data FROM save_hist WHERE id=? AND t=?', a.id, +b.t).toArray()[0]; if (!h) return json({ error: 'That version is gone.' }, 404); s = JSON.parse(h.data); what = `rolled ${a.name} back to ${new Date(+b.t).toISOString().slice(0, 16)}`; }
        else if (b.pearls != null) { const n = Math.round(+b.pearls) || 0, before = s.pearls || 0; s.pearls = b.mode === 'set' ? Math.max(0, n) : Math.max(0, before + n); this.sql.exec('INSERT INTO ledger VALUES(?,?,?,?,?)', Date.now(), a.id, 'admin', s.pearls - before, why); what = `pearls ${a.name}: ${before} → ${s.pearls}`; }
        else if (b.item) { s.shop = s.shop || { owned: [], eq: {} }; const k = String(b.item).replace(/[^a-z0-9:_-]/gi, ''); if (b.take) s.shop.owned = s.shop.owned.filter(x => x !== k); else if (!s.shop.owned.includes(k)) s.shop.owned.push(k); what = `${b.take ? 'took' : 'gave'} ${k} ${b.take ? 'from' : 'to'} ${a.name}`; }
        else return json({ error: 'Nothing to change.' }, 400);
        const data = JSON.stringify(s), t = Math.max(Date.now(), sv.t + 1);
        this.sql.exec('INSERT OR REPLACE INTO save_hist VALUES(?,?,?)', a.id, sv.t, sv.data); // the version before the edit can always be restored
        this.sql.exec('INSERT OR REPLACE INTO saves VALUES(?,?,?)', a.id, data, t); this.log(what, me, why); return json({ ok: true, what });
      }
      // ----- a player lost their code: give them a new one -----
      if (A === 'player-code' && req.method === 'POST') {
        const b = await body(), a = this.sql.exec('SELECT id, name FROM accounts WHERE lname=?', String(b.name || '').toLowerCase().trim()).toArray()[0]; if (!a) return json({ error: 'No account with that name.' }, 404);
        const code = pin3(); this.sql.exec('UPDATE accounts SET secret=? WHERE id=?', await sha(code), a.id); this.kv('lf:' + a.name.toLowerCase(), '[]');
        this.log(`new recovery code for ${a.name}`, me, b.why); return json({ ok: true, code });
      }
      // ----- rename or remove an account -----
      if (A === 'player-rename' && req.method === 'POST') {
        const b = await body(), to = String(b.to || '').trim(), why = String(b.why || this._why || '').trim();
        const a = this.sql.exec('SELECT id, name FROM accounts WHERE lname=?', String(b.name || '').toLowerCase().trim()).toArray()[0]; if (!a) return json({ error: 'No account with that name.' }, 404);
        if (!/^[A-Za-z0-9_]{3,16}$/.test(to)) return json({ error: 'Names are 3–16 letters, numbers or _.' }, 400);
        if (me.role !== 'owner' && (!nameOk(to) || reservedName(to))) return json({ error: 'That name is blocked or reserved. Only the owner can hand it out.' }, 400);
        const clash = this.sql.exec('SELECT id FROM accounts WHERE lname=?', to.toLowerCase()).toArray()[0]; if (clash && clash.id !== a.id) return json({ error: `"${to}" is already taken by someone else.` }, 409);
        this.sql.exec('UPDATE accounts SET lname=?, name=? WHERE id=?', to.toLowerCase(), to, a.id);
        for (const t of ['scores', 'players', 'rs']) this.sql.exec(`UPDATE ${t} SET name=? WHERE id=?`, to, a.id);
        this.log(`renamed ${a.name} → ${to}`, me, why); return json({ ok: true, name: to });
      }
      if (A === 'player-remove' && req.method === 'POST') {
        const b = await body(), why = String(b.why || this._why || '').trim(); if (!why) return json({ error: 'Say why. It goes in the log.' }, 400);
        const a = this.sql.exec('SELECT id, name FROM accounts WHERE lname=?', String(b.name || '').toLowerCase().trim()).toArray()[0]; if (!a) return json({ error: 'No account with that name.' }, 404);
        // a safety copy of their save goes in the log's backup slot, so a mistake can be undone by hand
        const sv = this.sql.exec('SELECT data FROM saves WHERE id=?', a.id).toArray()[0]; if (sv) this.kv('removed:' + a.name.toLowerCase(), JSON.stringify({ id: a.id, name: a.name, t: Date.now(), data: sv.data }));
        for (const t of ['accounts', 'saves', 'save_hist', 'flm', 'players', 'rs', 'promo_redemptions']) this.sql.exec(`DELETE FROM ${t} WHERE id=?`, a.id);
        if (b.scores) { this.sql.exec('DELETE FROM scores WHERE id=?', a.id); this.sql.exec('DELETE FROM picks WHERE id=?', a.id); }
        this.log(`removed ${a.name}${b.scores ? ' (and their Daily scores)' : ''}`, me, why); return json({ ok: true });
      }
      // ----- review list: things the server thinks look wrong -----
      // ----- engagement: daily completion, where people quit, what they play, per-visitor stats -----
      if (A === 'engage') {
        const D = i => new Date(Date.now() - i * 864e5).toISOString().slice(0, 10), n = (q, ...a) => this.sql.exec(q, ...a).one().n || 0;
        const daily = []; for (let i = 13; i >= 0; i--) { const d = D(i); daily.push({ day: d, started: n('SELECT COUNT(DISTINCT id) AS n FROM picks WHERE day=?', d), finished: n('SELECT COUNT(*) AS n FROM scores WHERE day=?', d), avg: Math.round(n('SELECT AVG(score) AS n FROM scores WHERE day=?', d)) }); }
        const day = validDay(Q('day')) || D(0), list = dailyList(day);
        const prompts = list.map((ci, i) => {
          const reached = n('SELECT COUNT(*) AS n FROM picks WHERE day=? AND i=?', day, i), miss = n("SELECT COUNT(*) AS n FROM picks WHERE day=? AND i=? AND label='__miss'", day, i);
          const top = this.sql.exec("SELECT label, COUNT(*) AS n FROM picks WHERE day=? AND i=? AND label<>'__miss' GROUP BY label ORDER BY n DESC LIMIT 5", day, i).toArray();
          return { q: CATS[ci] ? CATS[ci].q : '?', reached, miss, avgTier: Math.round(n('SELECT AVG(tier) AS n FROM picks WHERE day=? AND i=? AND tier>=0', day, i) * 10) / 10, top };
        });
        const since = Date.now() - 7 * 864e5;
        const modes = this.sql.exec("SELECT a, COUNT(*) AS n FROM ev WHERE k='dive' AND t>? GROUP BY a ORDER BY n DESC", since).toArray();
        const other = this.sql.exec("SELECT k, COUNT(*) AS n, COUNT(DISTINCT id) AS who FROM ev WHERE k IN ('party','battle','boss','shop','dex','share','gift','egg') AND t>? GROUP BY k", since).toArray();
        const vis7 = n('SELECT COUNT(*) AS n FROM visitors WHERE last > ?', since), secs = n('SELECT AVG(secs * 1.0 / MAX(visits,1)) AS n FROM visitors WHERE last > ? AND visits > 0', since);
        const firstDive = n("SELECT COUNT(DISTINCT v.id) AS n FROM visitors v JOIN ev e ON e.id = v.id AND e.k='done' WHERE v.first > ?", since);
        const newV = n('SELECT COUNT(*) AS n FROM visitors WHERE first > ?', since), named = n('SELECT COUNT(*) AS n FROM visitors v JOIN accounts a ON a.id = v.id WHERE v.first > ?', since);
        const back = n("SELECT COUNT(*) AS n FROM visitors v WHERE v.first > ? AND v.first < ? AND EXISTS(SELECT 1 FROM act WHERE act.id = v.id AND act.day > date(v.first/1000, 'unixepoch'))", since, Date.now() - 864e5);
        const cohorts = []; for (let i = 14; i >= 1; i--) { const d0 = D(i), size = n('SELECT COUNT(*) AS n FROM first_seen WHERE day=?', d0); if (!size) continue;
          const at = k => k > i ? null : Math.round(n('SELECT COUNT(*) AS n FROM first_seen f JOIN act a ON a.id=f.id AND a.day=? WHERE f.day=?', D(i - k), d0) / size * 100);
          cohorts.push({ day: d0, size, d1: at(1), d3: at(3), d7: at(7), d14: at(14) }); }
        const refs = this.sql.exec("SELECT COALESCE(ref,'direct') AS ref, COUNT(*) AS n FROM visitors WHERE first > ? GROUP BY 1 ORDER BY n DESC LIMIT 8", Date.now() - 30 * 864e5).toArray();
        return json({ daily, day, prompts, modes, other, funnel: { newV, named, firstDive, back }, vis7, avgVisitSecs: Math.round(secs), cohorts, refs });
      }
      // ----- People: every device (guest or named) in one list, with who's online and what they're doing -----
      if (A === 'people') {
        const now = Date.now(), dayStart = new Date(new Date().toISOString().slice(0, 10)).getTime(), ON = now - 100e3, WK = now - 7 * 864e5, wk0 = new Date(now - 6 * 864e5).toISOString().slice(0, 10);
        const T = `(SELECT *, ${LABEL_SQL(now)} AS lab FROM (SELECT u.id, v.first, v.last, v.gone, v.visits, v.secs, v.ref, v.dev, v.cc, a.name, a.lname, a.created,
            (SELECT k || '|' || COALESCE(a,'') FROM ev WHERE ev.id=u.id ORDER BY t DESC LIMIT 1) AS doing,
            (SELECT COUNT(DISTINCT day) FROM act WHERE act.id=u.id) AS days,
            (SELECT COUNT(*) FROM act WHERE act.id=u.id AND act.day >= '${wk0}') AS wk,
            (SELECT COUNT(*) FROM ev WHERE ev.id=u.id AND k='done') AS dives,
            (SELECT COUNT(*) FROM scores WHERE scores.id=u.id) AS dailies,
            (SELECT COUNT(*) FROM banned WHERE banned.id=u.id AND (until IS NULL OR until > ${now})) AS banned,
            (SELECT json_extract(data,'$.pearls') FROM saves WHERE saves.id=u.id) AS pearls
          FROM (SELECT id FROM visitors UNION SELECT id FROM accounts) u LEFT JOIN visitors v ON v.id=u.id LEFT JOIN accounts a ON a.id=u.id) x) y`;
        const F = { online: `last > ${ON} AND COALESCE(gone,0)=0`, today: `last > ${dayStart}`, week: `COALESCE(last, created) > ${WK}`, all: '1', named: 'name IS NOT NULL', guests: 'name IS NULL', banned: 'banned > 0',
          new: "lab='new'", regular: "lab='regular'", slipping: "lab='slipping'", gone: "lab='gone'" };
        const f = F[Q('f')] ? Q('f') : 'today', q = String(Q('q') || '').toLowerCase().trim();
        const sort = { last: 'COALESCE(last, created)', time: 'COALESCE(secs,0)', days: 'days', dives: 'dives', first: 'COALESCE(first, created)', pearls: 'COALESCE(pearls,0)' }[Q('sort')] || 'COALESCE(last, created)';
        const rows = this.sql.exec(`SELECT * FROM ${T} WHERE ${F[f]}${q ? ' AND (lname LIKE ? OR id LIKE ?)' : ''} ORDER BY ${sort} DESC LIMIT 200`, ...(q ? ['%' + q + '%', q + '%'] : [])).toArray();
        const counts = this.sql.exec(`SELECT ${Object.entries(F).map(([k, w]) => `COALESCE(SUM(CASE WHEN ${w} THEN 1 ELSE 0 END),0) AS "${k}"`).join(', ')} FROM ${T}`).one();
        return json({ f, counts, rows: rows.map(r => ({ ...r, lname: undefined, id: r.id.slice(0, 8), online: (r.last || 0) > ON && !r.gone })) });
      }
      if (A === 'visitors') {
        const q = String(Q('q') || '').toLowerCase().trim(), sort = { last: 'v.last', time: 'v.secs', visits: 'v.visits', first: 'v.first' }[Q('sort')] || 'v.last';
        const rows = this.sql.exec(`SELECT v.*, a.name, (SELECT COUNT(DISTINCT day) FROM act WHERE act.id=v.id) AS days,
            (SELECT COUNT(*) FROM ev WHERE ev.id=v.id AND k='done') AS dives, (SELECT COUNT(*) FROM scores WHERE scores.id=v.id) AS dailies,
            (SELECT COUNT(DISTINCT day) FROM picks WHERE picks.id=v.id) AS dstarted, (SELECT COUNT(*) FROM ev WHERE ev.id=v.id AND k='share') AS shares
          FROM visitors v LEFT JOIN accounts a ON a.id=v.id ${q ? 'WHERE a.lname LIKE ? OR v.id LIKE ?' : ''} ORDER BY ${sort} DESC LIMIT 100`, ...(q ? ['%' + q + '%', q + '%'] : [])).toArray();
        return json({ rows: rows.map(r => ({ ...r, id: r.id.slice(0, 8) })), total: this.sql.exec('SELECT COUNT(*) AS n FROM visitors').one().n });
      }
      if (A === 'visitor') {
        const key = String(Q('id') || '').slice(0, 16) + '%', now = Date.now(), wk0 = new Date(now - 6 * 864e5).toISOString().slice(0, 10);
        const u = this.sql.exec('SELECT id FROM visitors WHERE id LIKE ? UNION SELECT id FROM accounts WHERE id LIKE ? LIMIT 1', key, key).toArray()[0]; if (!u) return json({ error: 'Not found' }, 404);
        const v = this.sql.exec(`SELECT *, ${LABEL_SQL(now)} AS lab FROM (SELECT ? AS id, v.first, v.last, v.gone, v.visits, v.secs, v.ref, v.dev, v.cc, a.name, a.created,
            (SELECT COUNT(DISTINCT day) FROM act WHERE act.id=?) AS days, (SELECT COUNT(*) FROM act WHERE act.id=? AND day >= ?) AS wk
          FROM (SELECT 1) one LEFT JOIN visitors v ON v.id=? LEFT JOIN accounts a ON a.id=?) x`, u.id, u.id, u.id, wk0, u.id, u.id).one();
        const days = this.sql.exec(`SELECT day, SUM(k='dive') AS dives, SUM(k='done') AS done, SUM(k='share') AS shares, SUM(k='visit') AS visits, GROUP_CONCAT(DISTINCT CASE WHEN k='dive' THEN a END) AS modes FROM ev WHERE id=? GROUP BY day ORDER BY day DESC LIMIT 30`, u.id).toArray();
        const dailies = this.sql.exec('SELECT day, score, tiers, t FROM scores WHERE id=? ORDER BY day DESC LIMIT 60', u.id).toArray();
        const unfinished = this.sql.exec('SELECT day, COUNT(*) AS n FROM picks WHERE id=? AND day NOT IN (SELECT day FROM scores WHERE id=?) GROUP BY day ORDER BY day DESC LIMIT 10', u.id, u.id).toArray();
        const recent = this.sql.exec('SELECT t, k, a, n FROM ev WHERE id=? ORDER BY t DESC LIMIT 400', u.id).toArray();
        const pearls = this.sql.exec('SELECT t, src, amount, note FROM ledger WHERE id=? ORDER BY t DESC LIMIT 60', u.id).toArray();
        return json({ ...v, visits: v.visits || 0, secs: v.secs || 0, id: u.id.slice(0, 8), days, dailies, unfinished, recent, pearls, activeDays: v.days });
      }
      if (A === 'feedback') return json({ rows: this.sql.exec(`SELECT * FROM feedback WHERE status ${Q('all') ? "<> 'x'" : "= 'open'"} ORDER BY t DESC LIMIT 150`).toArray() });
      if (A === 'feedback-act' && req.method === 'POST') { const b = await body(); this.sql.exec('UPDATE feedback SET status=?, note=? WHERE fid=?', b.action === 'reopen' ? 'open' : b.action === 'done' ? 'done' : 'dismissed', String(b.note || '').slice(0, 200), +b.fid); this.log(`feedback #${b.fid}: ${b.action}`, me, b.note); return json({ ok: true }); }
      if (A === 'review') return json({ rows: this.sql.exec("SELECT r.rid, r.t, r.kind, r.detail, r.status, a.name FROM review r LEFT JOIN accounts a ON a.id = r.id WHERE r.status='open' ORDER BY r.t DESC LIMIT 100").toArray() });
      if (A === 'review-act' && req.method === 'POST') {
        const b = await body(), r = this.sql.exec('SELECT * FROM review WHERE rid=?', +b.rid).toArray()[0]; if (!r) return json({ error: 'Already handled.' }, 404);
        if (b.action === 'ban') { const why = String(b.why || '').trim() || 'Cheating (' + r.kind + ')'; this.ban(r.id, why, Math.max(0, +b.hours || 0), me.name); }
        if (b.action === 'unscore') { const d = (r.detail.match(/^(\d{4}-\d{2}-\d{2})/) || [])[1]; if (d) this.sql.exec('DELETE FROM scores WHERE day=? AND id=?', d, r.id); }
        this.sql.exec("UPDATE review SET status=? WHERE rid=?", b.action === 'dismiss' ? 'ok' : 'acted', r.rid); this.log(`review #${r.rid} (${r.kind}): ${b.action}`, me, b.why); return json({ ok: true });
      }
      // ----- flags: switch things on and off without a deploy -----
      if (A === 'flags') return json(this.flags());
      if (A === 'flags-set' && req.method === 'POST') {
        const b = await body(), f = this.flags();
        if (b.pearlMult != null) f.pearlMult = Math.max(0, Math.min(5, +b.pearlMult || 0));
        if (b.off && typeof b.off === 'object') for (const k of ['daily', 'unlimited', 'battle', 'party', 'boss', 'shop', 'eggs']) if (k in b.off) f.off[k] = !!b.off[k];
        if (b.delibird) f.delibird = ['auto', 'on', 'off'].includes(b.delibird) ? b.delibird : 'auto';
        if (b.note != null) f.note = String(b.note).slice(0, 120);
        this.kv('flags', JSON.stringify(f)); this.log('flags: ' + JSON.stringify(b).slice(0, 150), me, b.why); return json(f);
      }
      // ----- team: mods and helpers get their own passcodes -----
      if (A === 'mods') return json({ rows: this.sql.exec('SELECT name, role, created FROM mods ORDER BY created').toArray() });
      if (A === 'mod-add' && req.method === 'POST') {
        const b = await body(), name = String(b.name || '').trim().slice(0, 20), role = b.role === 'mod' ? 'mod' : 'helper', code = String(b.code || '');
        if (!/^[A-Za-z0-9_ ]{2,20}$/.test(name)) return json({ error: 'Give them a short name.' }, 400);
        if (!/^[A-Za-z0-9]{6,20}$/.test(code)) return json({ error: 'Their passcode needs 6–20 letters or numbers.' }, 400);
        const h = await sha('pokrillion-gate:' + code); if (h === await this.passHash() || this.sql.exec('SELECT 1 FROM mods WHERE hash=? AND name<>?', h, name).toArray().length) return json({ error: 'Pick a different passcode.' }, 400);
        this.sql.exec('INSERT OR REPLACE INTO mods VALUES(?,?,?,?)', name, h, role, Date.now()); this.log(`team: ${name} is now a ${role}`, me, b.why); return json({ ok: true });
      }
      if (A === 'mod-del' && req.method === 'POST') {
        const b = await body(), name = String(b.name || ''); this.sql.exec('DELETE FROM mods WHERE name=?', name);
        for (const r of this.sql.exec("SELECT k, v FROM kv WHERE k LIKE 'tok:%'").toArray()) { try { if (JSON.parse(r.v).w === name) this.sql.exec('DELETE FROM kv WHERE k=?', r.k); } catch (e) {} } // signs them out now
        this.log(`team: removed ${name}`, me, b.why); return json({ ok: true });
      }
      if (!this.env || !this.env.ADMIN_KEY) { if (!(await this.tokenOk(req))) return json({ error: 'ADMIN_KEY is not set on the server yet. See the README.' }, 503); }
      if (A === 'overview') {
        const today = new Date().toISOString().slice(0, 10), n = q => this.sql.exec(q).one().n;
        return json({ reports: n("SELECT COUNT(*) AS n FROM reports WHERE status IS NULL OR status='open'"), nameReports: n('SELECT COUNT(DISTINCT name) AS n FROM name_reports'), accounts: n('SELECT COUNT(*) AS n FROM accounts'), leagues: n('SELECT COUNT(*) AS n FROM fl'), patches: n('SELECT COUNT(*) AS n FROM patches'), learned: n('SELECT COUNT(*) AS n FROM learned'), divers: this.sql.exec('SELECT COUNT(*) AS n FROM scores WHERE day >= ?', today.slice(0, 8) + '01').one().n, recomputed: +this.kv('recomputed') || 0, minReal: MIN_REAL });
      }
      if (A === 'reports') {
        const rows = this.sql.exec("SELECT ci, prompt, answer, COUNT(*) AS n, MAX(t) AS t FROM reports WHERE status IS NULL OR status='open' GROUP BY ci, lower(answer) ORDER BY n DESC, t DESC LIMIT 200").toArray();
        return json({ rows: rows.map(r => { const c = CATS[r.ci]; let guess = null; if (c && !c.x) { const id = M.find(r.answer); if (id) guess = { id, name: M.MON[id], valid: c.a.some(x => x[0] === id) }; } return { ...r, x: c ? !!c.x : false, guess }; }) });
      }
      if (A === 'resolve') { const id = M.find(Q('text') || ''); return json(id ? { id, name: M.MON[id] } : {}); }
      if (A === 'approve' && req.method === 'POST') {
        const b = await body(), ci = +b.ci, c = CATS[ci], tier = Math.max(0, Math.min(5, +b.tier || 4)); if (!c) return json({ error: 'Unknown prompt.' }, 400);
        let val;
        if (c.x) val = String(b.answer || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 6);
        else { val = M.find(String(b.answer || '')); if (!val) return json({ error: `No Pokémon called "${b.answer}".` }, 400); if (c.a.some(x => x[0] === val)) return json({ error: `${M.MON[val]} already counts.` }, 400); }
        if (!val || (Array.isArray(val) && !val.length)) return json({ error: 'Nothing to add.' }, 400);
        this.sql.exec('INSERT INTO patches(ci, val, tier, t) VALUES(?,?,?,?)', ci, JSON.stringify(val), tier, Date.now());
        if (b.report) this.sql.exec("UPDATE reports SET status='done' WHERE ci=? AND lower(answer)=lower(?)", ci, String(b.report));
        this.recompute(); return json({ ok: true, added: c.x ? val.join(' / ') : M.MON[val] });
      }
      if (A === 'dismiss' && req.method === 'POST') { const b = await body(); this.sql.exec("UPDATE reports SET status='dismissed' WHERE ci=? AND lower(answer)=lower(?)", +b.ci, String(b.answer || '')); return json({ ok: true }); }
      if (A === 'patches') return json({ rows: this.sql.exec('SELECT * FROM patches ORDER BY pid DESC').toArray().map(r => ({ ...r, q: CATS[r.ci] ? CATS[r.ci].q : '?', label: Array.isArray(JSON.parse(r.val)) ? JSON.parse(r.val).join(' / ') : M.MON[JSON.parse(r.val)] })) });
      if (A === 'unpatch' && req.method === 'POST') { const b = await body(); this.sql.exec('DELETE FROM patches WHERE pid=?', +b.pid); this.recompute(); return json({ ok: true }); }
      if (A === 'search') { const q = String(Q('q') || '').toLowerCase(); return json({ cats: CATS.map((c, i) => ({ i, q: c.q, n: c.a.length })).filter(c => c.q.toLowerCase().includes(q)).slice(0, 30) }); }
      if (A === 'names') {
        const rows = this.sql.exec('SELECT name, COUNT(*) AS n, MAX(t) AS t FROM name_reports GROUP BY name ORDER BY n DESC LIMIT 100').toArray();
        return json({ rows: rows.map(r => ({ ...r, ids: this.idsForName(r.name).map(id => ({ id: id.slice(0, 6), banned: this.isBanned(id), account: !!this.acct(id) })) })), banned: this.sql.exec('SELECT b.id, b.t, b.why, a.name FROM banned b LEFT JOIN accounts a ON a.id = b.id ORDER BY b.t DESC LIMIT 100').toArray().map(r => ({ ...r, id: r.id.slice(0, 6) })) });
      }
      if (A === 'name-action' && req.method === 'POST') {
        const b = await body(), name = String(b.name || ''), ids = this.idsForName(name);
        if (b.action === 'ban') for (const id of ids) this.ban(id, String(b.why || 'Rude name: ' + name), Math.max(0, +b.hours || 0), me.name);
        this.log(`name ${b.action}: ${name}`, me, b.why);
        if (b.action === 'reset') for (const id of ids) { const g = guestName(id); this.sql.exec('UPDATE accounts SET name=?, lname=? WHERE id=?', g, g.toLowerCase() + '_' + id.slice(4, 8), id); this.sql.exec('UPDATE scores SET name=? WHERE id=?', g, id); this.sql.exec('UPDATE rs SET name=? WHERE id=?', g, id); }
        if (b.action === 'unban') this.sql.exec('DELETE FROM banned WHERE id LIKE ?', String(b.id || 'x') + '%');
        if (b.action !== 'unban') this.sql.exec('DELETE FROM name_reports WHERE name=?', name);
        return json({ ok: true, ids: ids.length });
      }
      if (A === 'rarity') {
        const rows = this.sql.exec('SELECT c.cat, c.n, l.total FROM ctot c LEFT JOIN learned l ON l.cat = c.cat ORDER BY c.n DESC LIMIT 60').toArray();
        return json({ rows: rows.map(r => ({ ...r, q: CATS[r.cat] ? CATS[r.cat].q : '?' })), minReal: MIN_REAL, recomputed: +this.kv('recomputed') || 0 });
      }
      if (A === 'recompute' && req.method === 'POST') { this.recompute(); return json({ ok: true, learned: this.sql.exec('SELECT COUNT(*) AS n FROM learned').one().n }); }
      return json({ error: 'not found' }, 404);
    }
    return json({ error: 'not found' }, 404);
  }
  growth() {
    const D = i => new Date(Date.now() - i * 864e5).toISOString().slice(0, 10), n = (q, ...a) => this.sql.exec(q, ...a).one().n || 0;
    const dau = []; for (let i = 13; i >= 0; i--) dau.push({ day: D(i), n: n('SELECT COUNT(*) AS n FROM act WHERE day=?', D(i)), fresh: n('SELECT COUNT(*) AS n FROM first_seen WHERE day=?', D(i)) });
    const ret = k => { let base = 0, back = 0; for (let i = k + 1; i <= k + 7; i++) { const d0 = D(i), dk = D(i - k); base += n('SELECT COUNT(*) AS n FROM first_seen WHERE day=?', d0); back += n('SELECT COUNT(*) AS n FROM first_seen f JOIN act a ON a.id = f.id AND a.day=? WHERE f.day=?', dk, d0); } return base ? Math.round(back / base * 100) : null; };
    const flow = this.sql.exec('SELECT * FROM pearl_flow WHERE day >= ? ORDER BY day', D(13)).toArray();
    const src = this.sql.exec("SELECT CASE WHEN src LIKE 'code:%' THEN 'codes' ELSE src END AS src, SUM(amount) AS n FROM ledger WHERE t > ? GROUP BY 1", Date.now() - 14 * 864e5).toArray();
    let bank = 0, rich = []; for (const r of this.sql.exec('SELECT s.data, a.name FROM saves s JOIN accounts a ON a.id = s.id ORDER BY s.t DESC LIMIT 3000').toArray()) { try { const p = JSON.parse(r.data).pearls || 0; bank += p; rich.push({ name: r.name, pearls: p }); } catch (e) {} }
    rich = rich.sort((a, b) => b.pearls - a.pearls).slice(0, 5);
    return { dau, d1: ret(1), d7: ret(7), wau: n('SELECT COUNT(DISTINCT id) AS n FROM act WHERE day >= ?', D(6)), flow, src, bank, rich };
  }
  idsForName(name) {
    const l = String(name).toLowerCase(), ids = new Set();
    for (const r of this.sql.exec('SELECT id FROM accounts WHERE lname=?', l).toArray()) ids.add(r.id);
    for (const r of this.sql.exec('SELECT DISTINCT id FROM scores WHERE lower(name)=? AND t > ?', l, Date.now() - 60 * 864e5).toArray()) ids.add(r.id);
    for (const r of this.sql.exec('SELECT DISTINCT id FROM rs WHERE lower(name)=?', l).toArray()) ids.add(r.id);
    return [...ids];
  }
}

// ---------------- Room ----------------
export class Room {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.st = null; }
  async load() { if (!this.st) this.st = (await this.ctx.storage.get('st')) || null; return this.st; }
  async save() { await this.ctx.storage.put('st', this.st); await this.schedule(); }
  lobbyUpdate(patch) { return stub(this.env.LOBBY, 'lobby').fetch('https://x/api/update', { method: 'POST', body: JSON.stringify({ code: this.st.code, patch }) }).catch(() => {}); }
  sockets() { return this.ctx.getWebSockets(); }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) {} }
  bcast(o) { const s = JSON.stringify(o); for (const ws of this.sockets()) { try { ws.send(s); } catch (e) {} } }
  async fetch(req) {
    const url = new URL(req.url), code = url.pathname.slice(4), id = (url.searchParams.get('id') || '').replace(/[^a-f0-9]/g, '').slice(0, 32) || crypto.randomUUID();
    let name = cleanName(url.searchParams.get('name'));
    try { const r = await (await stub(this.env.LEAGUE, 'league').fetch('https://x/api/account/name?id=' + id + '&name=' + encodeURIComponent(name))).json(); name = r.name || name; } catch (e) {}
    await refreshLive(this.env);
    await this.load();
    if (!this.st) {
      const info = await (await stub(this.env.LOBBY, 'lobby').fetch('https://x/api/room/' + code)).json();
      if (!info) return new Response('Room not found', { status: 404 });
      this.st = { code, mode: info.mode, priv: info.priv, opts: info.opts || {}, host: id, created: Date.now(), duel: null, party: null, autoAt: 0 };
    }
    const av = Math.max(0, Math.min(1025, parseInt(url.searchParams.get('av'), 10) || 0)); if (av) { this.st.avs = this.st.avs || {}; this.st.avs[id] = av; } // chosen party Pokémon
    const pair = new WebSocketPair(), [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server); server.serializeAttachment({ id, name });
    if (this.st.mode === 'duel') await this.duelJoin(server, id, name); else await this.partyJoin(id, name);
    await this.save();
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, msg) {
    await this.load(); if (!this.st) return;
    let m; try { m = JSON.parse(msg); } catch (e) { return; }
    const me = ws.deserializeAttachment() || {};
    try { if (this.st.mode === 'duel') await this.duelMsg(me, m); else await this.partyMsg(me, m); }
    catch (e) { console.error('room message failed', e && e.stack); try { ws.send(JSON.stringify({ t: 'error', msg: 'That didn’t go through. Try again.' })); } catch (x) {} }
    await this.save();
  }
  async webSocketClose(ws) {
    await this.load(); if (!this.st) return; const me = ws.deserializeAttachment() || {};
    const still = this.sockets().some(s => s !== ws && (s.deserializeAttachment() || {}).id === me.id);
    if (!still) { if (this.st.mode === 'duel') this.duelLeave(me); else this.partyLeave(me); await this.save(); }
  }
  async webSocketError(ws) { return this.webSocketClose(ws); }
  async schedule() {
    const s = this.st; if (!s) return; let t = 0;
    if (s.mode === 'party' && s.party) { if (s.party.phase === 'play') t = s.party.fuseEnd; else if (s.party.phase === 'lobby' && s.autoAt) t = s.autoAt; }
    if (s.mode === 'duel' && s.duel && s.duel.phase === 'play') t = s.duel.deadline;
    if (t) await this.ctx.storage.setAlarm(Math.max(Date.now() + 50, t)); else await this.ctx.storage.deleteAlarm();
  }
  async alarm() {
    await this.load(); if (!this.st) return; const now = Date.now();
    if (this.st.mode === 'party') {
      const e = this.eng();
      if (e.s.phase === 'lobby' && this.st.autoAt && now >= this.st.autoAt && e.s.players.length >= 2) { this.st.autoAt = 0; e.start(now); this.lobbyUpdate({ status: 'playing' }); }
      else e.tick(now);
      this.partyPush(e);
    } else if (this.st.duel && this.st.duel.phase === 'play' && now >= this.st.duel.deadline) {
      for (const p of Object.values(this.st.duel.players)) while (p.ans.length < 7) p.ans.push(-1);
      await this.duelFinish();
    }
    await this.save();
  }
  // ----- Score Battle -----
  async duelJoin(ws, id, name) {
    const s = this.st; s.duel = s.duel || { phase: 'lobby', players: {}, list: null, deadline: 0, result: null };
    const d = s.duel;
    if (!d.players[id]) {
      if (Object.keys(d.players).length >= 2 || d.phase !== 'lobby') { this.send(ws, { t: 'error', msg: 'That battle is already full.' }); return; }
      let rating = 1000; try { rating = (await (await stub(this.env.LEAGUE, 'league').fetch('https://x/api/me?id=' + id)).json()).rating; } catch (e) {}
      d.players[id] = { name, rating, ans: [] };
    }
    const players = Object.entries(d.players).map(([pid, p]) => ({ id: pid, name: p.name, rating: p.rating }));
    this.lobbyUpdate({ players: players.length });
    this.bcast({ t: 'lobby', players });
    if (d.phase === 'lobby' && players.length === 2) {
      d.phase = 'play'; d.list = pick7(CATS, mulberry(codeSeed(s.code))); d.deadline = Date.now() + 7 * 45000;
      this.lobbyUpdate({ status: 'playing' }); this.bcast({ t: 'start', code: s.code, players });
    } else if (d.phase === 'play') { this.send(ws, { t: 'start', code: s.code, players }); this.duelProgress(); }
    else if (d.phase === 'over' && d.result) this.send(ws, d.result);
  }
  async duelMsg(me, m) {
    const d = this.st.duel; if (!d || d.phase !== 'play' || m.t !== 'ans') return;
    const p = d.players[me.id]; if (!p || m.i !== p.ans.length || p.ans.length >= 7) return;
    let tier = -1;
    if (!m.miss) {
      const ci = d.list[m.i], c = CATS[ci], text = String(m.text || '').slice(0, 40), r = M.match(c, text);
      if (!r.err) { tier = c.a[r.hit][1]; this.ctx.waitUntil(stub(this.env.LEAGUE, 'league').fetch('https://x/api/tally', { method: 'POST', body: JSON.stringify({ id: me.id, ci, text }) }).catch(() => {})); }
    }
    p.ans.push(tier); this.duelProgress();
    if (Object.values(d.players).every(x => x.ans.length >= 7)) await this.duelFinish();
  }
  duelProgress() {
    const d = this.st.duel, ids = Object.keys(d.players);
    for (const ws of this.sockets()) {
      const me = (ws.deserializeAttachment() || {}).id, opp = ids.find(x => x !== me); if (!opp || !d.players[me]) continue;
      const mine = d.players[me].ans, theirs = d.players[opp].ans, n = Math.min(mine.length, theirs.length);
      this.send(ws, { t: 'progress', oppAnswered: Array.from({ length: 7 }, (_, i) => i < theirs.length), oppTiers: theirs.slice(0, n) });
    }
  }
  async duelFinish() {
    const s = this.st, d = s.duel; if (d.phase === 'over') return; d.phase = 'over';
    const scores = {}; for (const [id, p] of Object.entries(d.players)) scores[id] = { name: p.name, tiers: p.ans, score: p.ans.reduce((a, t) => a + (t >= 0 ? PTS[t] : 0), 0) };
    const ids = Object.keys(scores); let ratings = null;
    if (!s.priv && ids.length === 2) {
      const [a, b] = ids, sa = scores[a].score > scores[b].score ? 1 : scores[a].score < scores[b].score ? 0 : .5;
      try { ratings = await (await stub(this.env.LEAGUE, 'league').fetch('https://x/api/rate', { method: 'POST', body: JSON.stringify({ a: { id: a, name: scores[a].name }, b: { id: b, name: scores[b].name }, sa }) })).json(); } catch (e) {}
    }
    d.result = { t: 'result', scores, ratings }; this.bcast(d.result); this.lobbyUpdate({ status: 'closed' });
  }
  duelLeave(me) {
    const d = this.st.duel; if (!d) return;
    if (d.phase === 'lobby') { delete d.players[me.id]; this.lobbyUpdate({ players: Object.keys(d.players).length }); this.bcast({ t: 'lobby', players: Object.entries(d.players).map(([id, p]) => ({ id, name: p.name, rating: p.rating })) }); }
  }
  // ----- Qwilfish Party -----
  eng() { const s = this.st; const e = new PartyEngine({ cats: CATS, match: M.match, label: M.label, opts: s.opts, state: s.party || undefined }); s.party = e.s; return e; }
  partyPush(e) { this.st.party = e.s; this.bcast({ t: 'state', snap: e.snapshot(), ev: e.events.splice(0), now: Date.now(), host: this.st.host, avs: this.st.avs || {} }); }
  async partyJoin(id, name) {
    const e = this.eng(), s = this.st;
    e.addPlayer(id, name);
    if (!e.player(s.host)) s.host = e.s.players[0] ? e.s.players[0].id : id;
    const n = e.s.players.length; this.lobbyUpdate({ players: n });
    if (!s.priv && e.s.phase === 'lobby') { if (n >= 8) { e.start(Date.now()); this.lobbyUpdate({ status: 'playing' }); } else if (n >= 2 && !s.autoAt) s.autoAt = Date.now() + (n >= 3 ? 15000 : 30000); }
    this.partyPush(e);
  }
  async partyMsg(me, m) {
    const e = this.eng(), s = this.st, now = Date.now();
    // live typing: only the diver holding the Qwilfish is shown to the table (throttled, short)
    if (m.t === 'emote') { const EM = ['😱', '🔥', '😂', '👏', '🫧', '😤']; this.emoAt = this.emoAt || {}; if (EM.includes(m.e) && now - (this.emoAt[me.id] || 0) > 900) { this.emoAt[me.id] = now; const o = JSON.stringify({ t: 'emote', id: me.id, e: m.e }); for (const ws of this.sockets()) { const a = ws.deserializeAttachment(); if (a && a.id !== me.id) try { ws.send(o); } catch (x) {} } } return; }
    if (m.t === 'typing') { const cur = e.s.phase === 'play' && e.cur(); if (cur && cur.id === me.id && now - (this.typeAt || 0) > 80) { this.typeAt = now; const o = JSON.stringify({ t: 'typing', id: me.id, text: String(m.text || '').slice(0, 30) }); for (const ws of this.sockets()) { const a = ws.deserializeAttachment(); if (a && a.id !== me.id) try { ws.send(o); } catch (x) {} } } return; }
    if (m.t === 'ans') e.answer(me.id, String(m.text || '').slice(0, 40), now);
    if (m.t === 'start' && me.id === s.host && e.s.phase === 'lobby' && e.s.players.length >= 2) { e.start(now); this.lobbyUpdate({ status: 'playing' }); }
    if (m.t === 'again' && (me.id === s.host || !s.priv) && e.s.phase === 'over') e.start(now);
    e.tick(now); this.partyPush(e);
  }
  partyLeave(me) {
    const e = this.eng(), s = this.st; e.removePlayer(me.id, Date.now());
    if (s.host === me.id && e.s.players.length) s.host = (e.s.players.find(p => !p.gone) || e.s.players[0]).id;
    this.lobbyUpdate({ players: e.s.players.filter(p => !p.gone).length, ...(e.s.players.every(p => p.gone) ? { status: 'closed' } : {}) });
    this.partyPush(e);
  }
}
