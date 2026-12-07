// ================= POKÉDEX =================
const TYPE_COL = { Normal: '#a8a77a', Fire: '#ee8130', Water: '#6390f0', Electric: '#f7d02c', Grass: '#7ac74c', Ice: '#96d9d6', Fighting: '#c22e28', Poison: '#a33ea1', Ground: '#e2bf65', Flying: '#a98ff3', Psychic: '#f95587', Bug: '#a6b91a', Rock: '#b6a136', Ghost: '#735797', Dragon: '#6f35fc', Dark: '#705746', Steel: '#b7b7ce', Fairy: '#d685ad' };
const typeChip = t => `<span class="tchip" style="background:${TYPE_COL[t]}">${esc(t)}</span>`;
const Dex = {
  data: null, filt: { q: '', type: '', gen: 0, fm: 'all' },
  async load() { if (!this.data) { const r = await fetch('dex.json'); this.data = await r.json(); } return this.data; },
  async open(id) {
    openModal(`<button class="close">CLOSE ✕</button><h2>Pokédex</h2><p class="msub">All ${MONLIST.length.toLocaleString()} Pokémon plus ${FORMLIST.length} forms (regional, Mega and more). Sonar depth shows how famous each one is: famous picks float, obscure ones sink.</p>
      <div class="dexbar"><input id="dexQ" placeholder="Search name or number…" autocomplete="off" spellcheck="false">
      <select id="dexT"><option value="">All types</option>${Object.keys(TYPE_COL).map(t => `<option>${t}</option>`).join('')}</select>
      <select id="dexG"><option value="0">All gens</option>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(g => `<option value="${g}">Gen ${g}</option>`).join('')}</select>
      <select id="dexF"><option value="all">With forms</option><option value="none">No forms</option><option value="only">Forms only</option><option value="r">Regional forms</option><option value="m">Megas + Primals</option></select></div>
      <div id="dexBody"><div id="dexGrid" class="dexgrid"></div></div>`, 'wide');
    $('#dexQ').value = this.filt.q; $('#dexT').value = this.filt.type; $('#dexG').value = this.filt.gen; $('#dexF').value = this.filt.fm;
    const upd = () => { this.filt = { q: $('#dexQ').value, type: $('#dexT').value, gen: +$('#dexG').value, fm: $('#dexF').value }; this.grid(); };
    $('#dexQ').addEventListener('input', upd); $('#dexT').addEventListener('change', upd); $('#dexG').addEventListener('change', upd); $('#dexF').addEventListener('change', upd);
    $('#dexBody').addEventListener('click', e => { const b = e.target.closest('[data-mon]'); if (b) this.detail(+b.dataset.mon); const bk = e.target.closest('#dexBack'); if (bk) this.grid(); });
    this.grid();
    this.load();
    if (id) this.detail(id);
  },
  grid() {
    const body = $('#dexBody'); if (!body) return;
    const q = nrm(this.filt.q), qn = +this.filt.q;
    const fm = this.filt.fm || 'all', order = []; for (const i of MONLIST) { if (fm !== 'only' && fm !== 'r' && fm !== 'm') order.push(i); if (fm !== 'none') for (const f of FI.forms[i] || []) if (fm === 'all' || fm === 'only' || MON[f].k === fm) order.push(f); }
    const list = order.filter(i => { const m = MON[i], no = m.b || i; return (!q || nrm(m.n).includes(q) || (qn && no === qn)) && (!this.filt.type || m.t.split('/').includes(this.filt.type)) && (!this.filt.gen || m.g === this.filt.gen); });
    const nf = list.filter(i => MON[i].b).length;
    body.innerHTML = `<div class="dexcount">${[list.length - nf ? `${list.length - nf} Pokémon` : '', nf ? `${nf} form${nf === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ') || '0 Pokémon'}</div><div id="dexGrid" class="dexgrid"></div>`;
    const g = $('#dexGrid'); let k = 0;
    const chunk = () => { const part = list.slice(k, k + 120); k += 120; g.insertAdjacentHTML('beforeend', part.map(i => `<button class="dexcell${MON[i].b ? ' isform' : ''}" data-mon="${i}" title="${esc(MON[i].n)}">${sprHTML(i, 64)}<small>#${MON[i].b || i}${MON[i].b ? ' · form' : ''}</small><b>${esc(MON[i].n)}</b></button>`).join('')); if (k < list.length && $('#dexGrid') === g) requestAnimationFrame(chunk); };
    chunk();
  },
  async detail(id) {
    const body = $('#dexBody'); if (!body) return;
    body.innerHTML = '<p class="msub">Opening the Pokédex…</p>';
    const D = await this.load(), d = D[id], m = MON[id]; if (!d) return;
    const s = store.get(); s.dexSeen = s.dexSeen || {}; s.dexSeen[id] = 1; store.set(s); if (Object.keys(s.dexSeen).length >= 50) Stats.unlock('dex50');
    const SN = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'], bst = d.s.reduce((a, b) => a + b, 0);
    const gender = d.gd === -1 ? 'Genderless' : d.gd === 0 ? '100% male' : d.gd === 8 ? '100% female' : `${100 - d.gd * 12.5}% male`;
    // prompts it fits (hide today's daily prompts to avoid spoilers)
    const today = new Set(planFor(todayKey()).list);
    const fits = []; CATS.forEach((c, ci) => { if (!c.x && !today.has(ci)) { const a = c.a.find(x => x[0] === id); if (a) fits.push([c.q, a[1]]); } });
    const isForm = !!m.b, KN = { r: 'Regional form', m: m.n.startsWith('Primal') ? 'Primal Reversion' : 'Mega Evolution', o: 'Alternate form', b: 'Battle form' };
    const formRow = isForm ? `<div class="formof">${KN[m.k]} of <button class="linkbtn" data-mon="${m.b}">${sprHTML(m.b, 32)} ${esc(MON[m.b].n)}</button>${m.t !== MON[m.b].t ? ` · <b>${esc(MON[m.b].t)}</b> → <b>${esc(m.t)}</b>` : ''}</div>`
      : (d.fm && d.fm.length ? `<h4>Forms <span>${d.fm.length}</span></h4><div class="evo forms">${d.fm.map(f => `<button class="evomon" data-mon="${f}">${sprHTML(f, 64)}<small>${esc(MON[f].n)}</small><em>${MON[f].t.split('/').map(typeChip).join('')}</em></button>`).join('')}</div>` : '');
    const depthPct = d.fp;
    body.innerHTML = `<button class="ghost backbtn" id="dexBack">‹ Back to list</button>
    <div class="dexhead"><div class="dexart">${sprHTML(id, 160)}</div><div>
      <small class="dexno">#${String(m.b || id).padStart(4, '0')} · Gen ${m.g}${isForm ? ' · ' + esc(KN[m.k]) : ''} · ${esc(d.jp)}</small><h3 class="dexname">${esc(m.n)}</h3>
      <div class="dexgenus">The ${esc(d.ge)} Pokémon</div><div>${m.t.split('/').map(typeChip).join(' ')}</div>
      ${d.tags.length ? `<div class="tags">${d.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}</div></div>
    ${formRow && isForm ? formRow : ''}${d.fl ? `<p class="flav">“${esc(d.fl)}”</p>` : ''}
    <div class="sonar"><div><b>Sonar depth: ${esc(d.dep)}</b><small>${depthPct}% of Pokémon are less famous${d.v != null ? ` · ${fmt(d.v)} votes in the 2019 r/pokemon favorites survey` : ''}</small></div><div class="sonarbar"><i style="top:${100 - depthPct}%"></i></div></div>
    <div class="dexcols">
      <div><h4>Base stats <span>${bst}</span></h4>${d.s.map((v, i) => `<div class="sbar"><span>${SN[i]}</span><i style="width:${Math.min(100, v / 1.6)}%;background:${v >= 120 ? 'var(--t3)' : v >= 80 ? 'var(--gold)' : 'var(--coral)'}"></i><b>${v}</b></div>`).join('')}</div>
      <div><h4>Profile</h4><dl>
        <dt>Abilities</dt><dd>${d.ab.map(([a, h]) => esc(a) + (h ? ' <em>(hidden)</em>' : '')).join(', ')}</dd>
        <dt>Height / weight</dt><dd>${d.h} m · ${d.w} kg</dd><dt>Egg groups</dt><dd>${d.eg.map(esc).join(', ')}</dd>
        <dt>Gender</dt><dd>${gender}</dd><dt>Catch rate</dt><dd>${d.cr}</dd><dt>Base friendship</dt><dd>${d.bf ?? '—'}</dd><dt>Growth</dt><dd>${esc(d.gr)}</dd><dt>Color</dt><dd>${esc(m.c)}</dd></dl></div>
    </div>
    ${!isForm ? formRow : ''}
    <h4>Evolution</h4><div class="evo">${d.ch.map(([cid, how], i) => `${i ? `<span class="arrow">${how ? esc(how) : ''} →</span>` : ''}<button class="evomon${cid === id ? ' cur' : ''}" data-mon="${cid}">${sprHTML(cid, 64)}<small>${esc(MON[cid].n)}</small></button>`).join('')}${d.ch.length === 1 ? '<span class="msub">Does not evolve.</span>' : ''}</div>
    ${d.go.na ? '' : '<h4>Pokémon GO</h4>'}<div class="gobox"${d.go.na ? ' hidden' : ''}>${d.go.in ? `<span>✓ Released</span><span>Max CP (Lv 50) <b>${d.go.cp ? fmt(d.go.cp) : '—'}</b></span><span>Buddy <b>${d.go.bd || '—'} km</b></span><span>${d.go.sh ? '✓ Shadow form' : '✗ No Shadow'}</span>${d.go.mega ? '<span>✓ Mega in GO</span>' : ''}` : '<span>✗ Not in Pokémon GO yet (Dec 2026)</span>'}</div>
    <h4>Fits ${fits.length} prompts <span class="msub">(today's Daily prompts hidden)</span></h4>
    <div class="fits">${fits.slice(0, 10).map(([q, t]) => `<div><span>${esc(q)}</span><em style="color:${TIERS[t].c}">${esc(TIERS[t].n)}</em></div>`).join('')}${fits.length > 10 ? `<small class="msub">+${fits.length - 10} more</small>` : ''}</div>`;
    $('#mBody').scrollTop = 0;
  },
};
