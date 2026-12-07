// Builds site/dex.json — rich per-species facts for the in-game Pokédex.
const fs = require('fs');
const B = require('./build.js');
const { FM, formsOf, S, byId, bySd, base, L, Fp, csv, norm, REGION, go } = B;

// latest English flavor text per species
const flav = {};
for (const r of csv('pokemon_species_flavor_text')) {
  if (r.language_id !== '9') continue;
  const id = +r.species_id, v = +r.version_id;
  if (!flav[id] || v > flav[id].v) flav[id] = { v, t: r.flavor_text.replace(/[\n\f\u000c­]+/g, ' ').replace(/\s+/g, ' ').trim() };
}
const roma = {}; for (const r of csv('pokemon_species_names')) if (r.local_language_id === '2') roma[r.pokemon_species_id] = r.name;
const growth = {}; for (const r of csv('growth_rates')) growth[r.id] = r.identifier.replace(/-/g, ' ');
const spRows = {}; for (const r of csv('pokemon_species')) spRows[r.id] = r;

function evoText(x) {
  const t = x.evoType;
  const cond = x.evoCondition ? ` ${x.evoCondition}` : '';
  if (!t) return x.evoLevel ? `Lv. ${x.evoLevel}${cond}` : (cond.trim() || 'level up');
  if (t === 'useItem') return `use ${x.evoItem}${cond}`;
  if (t === 'trade') return `trade${x.evoItem ? ` holding ${x.evoItem}` : ''}${cond}`;
  if (t === 'levelFriendship') return `high friendship${cond}`;
  if (t === 'levelHold') return `level up holding ${x.evoItem}${cond}`;
  if (t === 'levelMove') return `level up knowing ${x.evoMove}${cond}`;
  if (t === 'levelExtra') return (cond.trim() || 'special condition');
  if (t === 'other') return cond.trim() || 'special condition';
  return cond.trim() || t;
}
// GO data
const goBase = {}; for (const g of go.pokemon) if (!g.speciesId.includes('_') && !goBase[g.dex]) goBase[g.dex] = g;
const notGo = new Set(L.goNotReleased);
const CPM50 = 0.84029999;
const cp50 = b => Math.floor((b.atk + 15) * Math.sqrt(b.def + 15) * Math.sqrt(b.hp + 15) * CPM50 * CPM50 / 10);

const fam = {}; for (const o of S) (fam[o.chain] = fam[o.chain] || []).push(o.i);
const ashSet = new Set(L.ashPokemon), starter = new Set(L.starters), ub = new Set(L.ultraBeasts), paradox = new Set(L.paradox), pseudo = new Set(L.pseudos), fossil = new Set(L.fossils);
const depth = p => p >= .9 ? 'Surface-famous' : p >= .7 ? 'Sunlit' : p >= .45 ? 'Twilight' : p >= .2 ? 'Midnight' : 'Abyssal';

const out = {};
for (const o of S) {
  const x = base[o.i], r = spRows[o.i], gb = goBase[o.i];
  const ab = []; for (const k of ['0', '1', 'H', 'S']) if (x.abilities[k]) ab.push([x.abilities[k], k === 'H' ? 1 : 0]);
  const chain = fam[o.chain].map(id => byId[id]).sort((a, b) => a.stage - b.stage || a.i - b.i).map(m => [m.i, m.prevo ? evoText(base[m.i]) : '']);
  const tags = [];
  if (o.leg) tags.push('Legendary'); if (o.myth) tags.push('Mythical'); if (o.baby) tags.push('Baby'); if (starter.has(o.i)) tags.push('Starter');
  if (ub.has(o.i)) tags.push('Ultra Beast'); if (paradox.has(o.i)) tags.push('Paradox'); if (pseudo.has(o.i)) tags.push('Pseudo-legendary line'); if (fossil.has(o.i)) tags.push('Fossil');
  if (ashSet.has(o.i)) tags.push("Ash's Pokémon"); if (o.megas.length) tags.push(o.megas.length > 1 ? `${o.megas.length} Mega forms` : (o.megas[0].includes('Primal') ? 'Primal form' : 'Mega Evolution'));
  if (o.gmax) tags.push('Gigantamax'); o.reg.forEach(rg => tags.push(`${rg}n form`.replace('Alolan form', 'Alolan form').replace('Alolan', 'Alolan')));
  out[o.i] = {
    jp: roma[o.i] || '', ge: o.ge, h: o.h, w: o.w, ab, eg: x.eggGroups, s: o.s, cr: +r.capture_rate, bf: r.base_happiness === '' ? null : +r.base_happiness, gr: growth[r.growth_rate_id] || '',
    gd: o.gr, fl: (flav[o.i] || {}).t || '', ch: chain, tags,
    go: { in: !notGo.has(o.i) && !!gb, sh: o.goShadow, bd: o.buddy || 0, cp: gb && gb.baseStats ? cp50(gb.baseStats) : 0, mega: o.goMega },
    dep: depth(Fp[o.i]), fp: Math.round(Fp[o.i] * 100), v: o.votes,
  };
}
// fix region tags properly
for (const o of S) out[o.i].tags = out[o.i].tags.map(t => t.replace(/^(Alola|Galar|Hisui|Paldea)n form$/, (m, rg) => ({ Alola: 'Alolan', Galar: 'Galarian', Hisui: 'Hisuian', Paldea: 'Paldean' }[rg]) + ' form'));
// forms: own types, stats, abilities, size, color; everything else from the normal species
const PX = require('./pokedex.js'); const PXn = {}; for (const k in PX) PXn[norm(PX[k].name)] = PX[k]; Object.assign(PX, PXn);
const KIND = { r: 'Regional form', m: 'Mega Evolution', o: 'Alternate form', b: 'Battle form' };
for (const o of FM) {
  const b = out[o.base]; if (!b) continue;
  const ab = []; for (const k of ['0', '1', 'H', 'S']) if (o.abil[k]) ab.push([o.abil[k], k === 'H' ? 1 : 0]);
  const tags = [o.n.startsWith('Primal') ? 'Primal Reversion' : KIND[o.kind]];
  if (o.t.join('/') !== byId[o.base].t.join('/')) tags.push('Different type'); if (o.c !== byId[o.base].c) tags.push('Different color');
  if (o.leg) tags.push('Legendary'); if (o.myth) tags.push('Mythical');
  let ch = b.ch;
  if (o.kind === 'r') { const adj = o.n.split(' ')[0]; ch = b.ch.map(([sid, how]) => { const f = (formsOf[sid] || []).map(i => byId[i]).find(f => f.kind === 'r' && f.n.startsWith(adj)); const px = f && PX[norm(f.sd)]; return f ? [f.i, how && px ? evoText(px) : how] : [sid, how]; }); }
  out[o.i] = { ...b, fl: '', ch, h: o.h, w: o.w, ab, s: o.s, tags, dep: depth(Fp[o.i]), fp: Math.round(Fp[o.i] * 100), v: null, base: o.base, kind: o.kind,
    go: { ...b.go, in: false, sh: false, cp: 0, mega: false, na: 1 } };
}
for (const id in formsOf) if (out[id]) out[id].fm = formsOf[id];
fs.writeFileSync('/home/claude/site/dex.json', JSON.stringify(out));
console.log('dex bytes', fs.statSync('/home/claude/site/dex.json').size, JSON.stringify(out[6]).slice(0, 600));
