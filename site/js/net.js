// ================= ONLINE LAYER =================
// Works when the site is served by the Pokrillion Cloudflare Worker (same origin /api + /ws).
// Anywhere else (e.g. a static preview) Net.online stays false and the game offers offline modes.
const Net = {
  online: false, checked: false, at: 0, why: '',
  // asks the server "are you there?". A failed check is retried after 15 s (a cold start or a blip shouldn't leave you offline all session)
  async detect(force) {
    if (this.checked && (this.online || (!force && Date.now() - this.at < 15e3))) return this.online; this.checked = true; this.at = Date.now();
    try {
      const r = await fetch('/api/ping', { cache: 'no-store' }), t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {}
      this.online = !!(r.ok && j && j.pokrillion);
      this.why = this.online ? '' : r.status === 404 || /<html/i.test(t) ? 'the server code is not running here (only the game files are). This is normal in the Claude preview. On your Cloudflare site it means the Worker deploy is missing its code: see the README.' : `the server answered ${r.status}.`;
    } catch (e) { this.online = false; this.why = "the server didn't answer (no internet, or this copy has no server)."; }
    document.documentElement.classList.toggle('online', this.online);
    return this.online;
  },
  async api(path, body) {
    const r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
    if (!r.ok) { const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (e) {} const er = new Error(j.error || t || r.statusText); er.status = r.status; if (j.maint) { er.maint = true; try { Maint.poll(true); } catch (e) {} } throw er; } return r.json();
  },
  socket(code, mode, onMsg, onClose) {
    const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${encodeURIComponent(code)}?mode=${mode}&id=${myId()}&name=${encodeURIComponent(myName())}&av=${(itemOf('partner', Shop.equipped('partner')) || { mon: 129 }).mon}`;
    const ws = new WebSocket(url); let alive = true, tries = 0;
    const wrap = { ws, send(o) { try { if (wrap.ws.readyState === 1) wrap.ws.send(JSON.stringify(o)); } catch (e) {} }, close() { alive = false; try { wrap.ws.close(); } catch (e) {} } };
    const bind = s => {
      s.onmessage = e => { try { onMsg(JSON.parse(e.data)); } catch (er) {} };
      s.onopen = () => { tries = 0; };
      s.onclose = () => { if (!alive) return; if (tries++ < 4) setTimeout(() => { wrap.ws = new WebSocket(url); bind(wrap.ws); }, 800 * tries); else onClose && onClose(); };
    };
    bind(ws); return wrap;
  },
};
const CODE_ABC = 'ACDEFGHJKLMNPQRTUVWXY';
const genCode = () => Array.from({ length: 4 }, () => CODE_ABC[Math.floor(Math.random() * CODE_ABC.length)]).join('');
const cleanCode = v => v.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
const RANKS = [[0, 'Poké Ball', 'poke'], [1100, 'Great Ball', 'great'], [1250, 'Ultra Ball', 'ultra'], [1400, 'Master Ball', 'master']];
const rankOf = r => [...RANKS].reverse().find(x => r >= x[0]);
