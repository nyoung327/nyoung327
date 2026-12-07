const fs = require('fs');
const D = '/home/claude/data/';
const P = require('./pokedex.js');
const F = require('./formats.js');
const C = require('./curated.js');
const lists = require('./lists.js');

function csv(name) { return csvAbs(D + name + '.csv'); }
function csvAbs(path) {
  const txt = fs.readFileSync(path, 'utf8').replace(/\r/g, '');
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (q) { if (ch === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const head = rows.shift();
  return rows.filter(r => r.length > 1).map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const csvFile = p => { const tmp = D; return csvAbs(p); };
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/♀/g, 'f').replace(/♂/g, 'm').toLowerCase().replace(/[^a-z0-9]/g, '');

// ---------- species ----------
const sp = csv('pokemon_species');
const names = {}; for (const r of csv('pokemon_species_names')) if (r.local_language_id === '9') names[r.pokemon_species_id] = r;
const COLORS = ['', 'black', 'blue', 'brown', 'gray', 'green', 'pink', 'purple', 'red', 'white', 'yellow'];
const SHAPES = ['', 'ball', 'squiggle', 'fish', 'arms', 'blob', 'upright', 'legs', 'quadruped', 'wings', 'tentacles', 'heads', 'humanoid', 'bug-wings', 'armor'];
const HABS = ['', 'cave', 'forest', 'grassland', 'mountain', 'rare', 'rough-terrain', 'sea', 'urban', 'waters-edge'];
const REGION = ['', 'Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova', 'Kalos', 'Alola', 'Galar', 'Paldea'];

const base = {}; // by num
const formes = [];
for (const k in P) {
  const x = P[k]; if (x.num <= 0) continue;
  if (x.forme) formes.push(x); else base[x.num] = x;
}
const byShow = {}; // showdown name -> num
for (const n in base) byShow[norm(base[n].name)] = +n;

const go = JSON.parse(fs.readFileSync(D + 'gm.json'));
const goShadow = new Set(), goMega = new Set(), goBuddy = {};
for (const g of go.pokemon) {
  if (g.speciesId.endsWith('_shadow')) goShadow.add(g.dex);
  if ((g.tags || []).includes('mega')) goMega.add(g.dex);
  if (!g.speciesId.includes('_') && g.buddyDistance && !goBuddy[g.dex]) goBuddy[g.dex] = g.buddyDistance;
}

const S = [];
for (const r of sp) {
  const id = +r.id; if (id > 1025) continue;
  const x = base[id]; const nm = names[id];
  const o = {
    i: id, n: nm.name, sd: x.name, g: +r.generation_id, t: x.types, c: COLORS[+r.color_id], sh: SHAPES[+r.shape_id] || '', hb: HABS[+r.habitat_id] || '',
    eg: x.eggGroups, h: x.heightm, w: x.weightkg, s: [x.baseStats.hp, x.baseStats.atk, x.baseStats.def, x.baseStats.spa, x.baseStats.spd, x.baseStats.spe],
    a: Object.values(x.abilities), ge: (nm.genus || '').replace(' Pokémon', ''), gr: +r.gender_rate, baby: r.is_baby === '1', leg: r.is_legendary === '1', myth: r.is_mythical === '1',
    gd: r.has_gender_differences === '1', prevo: x.prevo || null, evos: x.evos || [], evoType: x.evoType || (x.prevo ? 'level' : ''), evoItem: x.evoItem || '', evoLevel: x.evoLevel || 0, gmax: !!x.canGigantamax,
    chain: +r.evolution_chain_id, tier: (F[norm(x.name)] || {}).tier || '',
  };
  o.bst = o.s.reduce((a, b) => a + b, 0);
  S.push(o);
}
// evolutions that run through a regional form (Linoone-Galar -> Obstagoon) belong to the species line
const sdBase = n => { if (!n) return n; const x = P[norm(n)]; return x && x.baseSpecies ? x.baseSpecies : n; };
for (const o of S) o.prevo = sdBase(o.prevo);
const fixSp = (n, f) => { const o = S.find(x => x.n === n); if (o) f(o); };
fixSp('Melmetal', o => { o.prevo = 'Meltan'; o.evoType = 'other'; });
fixSp('Meltan', o => { o.evos = ['Melmetal']; });
fixSp('Toedscool', o => { o.eg = ['Grass']; }); fixSp('Toedscruel', o => { o.eg = ['Grass']; });
fixSp('Overqwil', o => { o.evoType = 'levelMove'; }); // Hisuian Qwilfish levels up knowing Barb Barrage
fixSp('Probopass', o => { o.evoType = 'useItem'; o.evoItem = 'Thunder Stone'; }); // Thunder Stone since Sword/Shield
const byId = Object.fromEntries(S.map(o => [o.i, o]));
const bySd = Object.fromEntries(S.map(o => [o.sd, o]));
// stage
for (const o of S) { let st = 1, p = o.prevo; while (p) { st++; p = bySd[p] && bySd[p].prevo; } o.stage = st; }
const chainSize = {}; for (const o of S) chainSize[o.chain] = Math.max(chainSize[o.chain] || 0, o.stage);
for (const o of S) { o.lineLen = chainSize[o.chain]; o.final = o.evos.length === 0; }
// forms
for (const f of formes) {
  const o = byId[f.num]; if (!o) continue;
  o.forms = o.forms || [];
  o.forms.push(f.forme);
}
for (const o of S) {
  const fm = o.forms || [];
  o.megas = fm.filter(f => /Mega|Primal/.test(f));
  o.reg = [...new Set(fm.filter(f => /^(Alola|Galar|Hisui|Paldea)/.test(f) && !/Totem/.test(f)).map(f => f.split('-')[0]))];
  o.otherForms = fm.filter(f => !/Mega|Primal|Gmax|Alola|Galar|Hisui|Paldea|Totem|Starter/.test(f) && !(o.n === 'Pikachu'));
  o.totem = fm.some(f => /Totem/.test(f));
  const b = base[o.i]; o.cosmetic = (b.cosmeticFormes || []).length;
  o.goShadow = goShadow.has(o.i); o.goMega = goMega.has(o.i) && o.megas.length > 0; o.buddy = goBuddy[o.i] || 0;
}

// ---------- name lookup for curated lists ----------
const nameIdx = {};
for (const o of S) { nameIdx[norm(o.n)] = o.i; nameIdx[norm(o.sd)] = o.i; }
function parseList(str, label) {
  const toks = str.trim().split(/\s+/); const out = [];
  for (let i = 0; i < toks.length;) {
    let hit = 0;
    for (let L = 3; L >= 1; L--) { const k = norm(toks.slice(i, i + L).join(' ')); if (nameIdx[k]) { out.push(nameIdx[k]); i += L; hit = 1; break; } }
    if (!hit) { console.warn('UNKNOWN in', label, ':', toks[i]); i++; }
  }
  return [...new Set(out)];
}
const L = {}; for (const k in C) if (typeof C[k] === 'string') L[k] = parseList(C[k], k);
const superRank = {}; C.superstars.forEach((n, i) => { const id = nameIdx[norm(n)]; if (id && superRank[id] === undefined) superRank[id] = i; });

// ---------- familiarity ----------
const GEN_BASE = [0, 62, 44, 40, 38, 27, 30, 30, 28, 30];
const ashSet = new Set(L.ashPokemon), starterSet = new Set(L.starters), pseudoSet = new Set(L.pseudos), eeveeSet = new Set(L.eeveelutions), boxSet = new Set(L.boxLegends);
for (const o of S) {
  let sc = GEN_BASE[o.g];
  if (superRank[o.i] !== undefined) sc += 70 - Math.min(55, superRank[o.i] * 0.18) + Math.max(0, 25 - superRank[o.i]);
  if (starterSet.has(o.i)) sc += o.stage === 1 ? 18 : o.final ? 14 : 6;
  if (boxSet.has(o.i)) sc += 18; else if (o.leg || o.myth) sc += 8;
  if (pseudoSet.has(o.i) && o.final) sc += 10;
  if (eeveeSet.has(o.i) || o.i === 133) sc += 14;
  if (ashSet.has(o.i)) sc += 10;
  if (o.megas.length) sc += 4;
  if (['Uber', 'OU'].includes(o.tier)) sc += 4;
  if (o.stage === 2 && !o.final) sc -= 6;
  // tiny deterministic jitter to break ties
  sc += ((o.i * 9301 + 49297) % 233280) / 233280 * 3;
  o.fam = Math.round(sc * 10) / 10;
}

// ---------- global familiarity F (0..1) ----------
// Real signal: r/pokemon 2019 favourite survey (52,725 votes, 809 species). Blended with heuristic H and media flags.
const reddit = {}; for (const r of csvFile('/home/claude/data/ext/reddit2019.csv')) reddit[+r['']] = +r.votes;
function pctRank(vals) { // map id->value  => id->percentile (0..1), ties averaged
  const arr = Object.entries(vals).sort((a, b) => a[1] - b[1]); const out = {}; let i = 0;
  while (i < arr.length) { let j = i; while (j + 1 < arr.length && arr[j + 1][1] === arr[i][1]) j++; const p = ((i + j) / 2) / (arr.length - 1); for (let k = i; k <= j; k++) out[arr[k][0]] = p; i = j + 1; }
  return out;
}
const Rp = pctRank(Object.fromEntries(Object.entries(reddit).map(([k, v]) => [k, Math.log1p(v)])));
const Hp = pctRank(Object.fromEntries(S.map(o => [o.i, o.fam])));
const SMASH = new Set(['Pikachu', 'Jigglypuff', 'Pichu', 'Mewtwo', 'Squirtle', 'Ivysaur', 'Charizard', 'Lucario', 'Greninja', 'Incineroar'].map(n => nameIdx[norm(n)]));
const POTY = new Set(['Greninja', 'Lucario', 'Mimikyu', 'Charizard', 'Umbreon', 'Sylveon', 'Garchomp', 'Rayquaza', 'Gardevoir', 'Gengar', 'Pikachu', 'Arceus', 'Mew', 'Genesect', 'Zygarde', 'Meloetta'].map(n => nameIdx[norm(n)]));
for (const o of S) {
  let m = 0; if (starterSet.has(o.i)) m += .5; if (boxSet.has(o.i)) m += .5; if (eeveeSet.has(o.i) || o.i === 133) m += .5; if (ashSet.has(o.i)) m += .5; if (SMASH.has(o.i)) m += .6; if (POTY.has(o.i)) m += .6; if (o.i === 25) m += 1;
  m = Math.min(1, m);
  o.F = o.i in Rp ? .5 * Rp[o.i] + .35 * Hp[o.i] + .15 * m : .78 * Hp[o.i] + .15 * m;
  // survey measures liking, not knowing: every Gen 1 Pokémon is widely recognised (Balmford et al. 2002)
  if (o.g === 1) o.F = .25 + .75 * o.F;
  if (o.i === 25) o.F = 1.02; // the mascot
  o.votes = reddit[o.i] ?? null;
}
const Fp = pctRank(Object.fromEntries(S.map(o => [o.i, o.F])));
const Frank = {}; S.slice().sort((a, b) => b.F - a.F).forEach((o, r) => Frank[o.i] = r);

// ---------- FORMS as their own answers ----------
// Regional forms, Megas/Primals and the big alternate forms become separate entities (ids 2001+) with their own
// type, color, stats, abilities and size. Gigantamax, Totem and purely cosmetic forms are left out.
const REG_ADJ = { Alola: 'Alolan', Galar: 'Galarian', Hisui: 'Hisuian', Paldea: 'Paldean' }, REG_GEN = { Alola: 7, Galar: 8, Hisui: 8, Paldea: 9 };
const OTHER = {
  'Castform-Sunny': ['Sunny Castform', 'b'], 'Castform-Rainy': ['Rainy Castform', 'b'], 'Castform-Snowy': ['Snowy Castform', 'b'],
  'Deoxys-Attack': ['Attack Forme Deoxys', 'o'], 'Deoxys-Defense': ['Defense Forme Deoxys', 'o'], 'Deoxys-Speed': ['Speed Forme Deoxys', 'o'],
  'Wormadam-Sandy': ['Sandy Cloak Wormadam', 'o'], 'Wormadam-Trash': ['Trash Cloak Wormadam', 'o'],
  'Rotom-Heat': ['Heat Rotom', 'o'], 'Rotom-Wash': ['Wash Rotom', 'o'], 'Rotom-Frost': ['Frost Rotom', 'o'], 'Rotom-Fan': ['Fan Rotom', 'o'], 'Rotom-Mow': ['Mow Rotom', 'o'],
  'Dialga-Origin': ['Origin Forme Dialga', 'o'], 'Palkia-Origin': ['Origin Forme Palkia', 'o'], 'Giratina-Origin': ['Origin Forme Giratina', 'o'], 'Shaymin-Sky': ['Sky Forme Shaymin', 'o'],
  'Basculin-White-Striped': ['White-Striped Basculin', 'o'], 'Darmanitan-Zen': ['Zen Mode Darmanitan', 'b'], 'Darmanitan-Galar-Zen': ['Galarian Zen Mode Darmanitan', 'b'],
  'Tornadus-Therian': ['Therian Forme Tornadus', 'o'], 'Thundurus-Therian': ['Therian Forme Thundurus', 'o'], 'Landorus-Therian': ['Therian Forme Landorus', 'o'], 'Enamorus-Therian': ['Therian Forme Enamorus', 'o'],
  'Kyurem-Black': ['Black Kyurem', 'o'], 'Kyurem-White': ['White Kyurem', 'o'], 'Meloetta-Pirouette': ['Pirouette Forme Meloetta', 'b'], 'Greninja-Ash': ['Ash-Greninja', 'b'],
  'Floette-Eternal': ['Eternal Flower Floette', 'o'], 'Hoopa-Unbound': ['Hoopa Unbound', 'o'], 'Zygarde-10%': ['10% Forme Zygarde', 'o'], 'Zygarde-Complete': ['Complete Forme Zygarde', 'b'],
  'Oricorio-Pom-Pom': ['Pom-Pom Style Oricorio', 'o'], "Oricorio-Pa'u": ["Pa'u Style Oricorio", 'o'], 'Oricorio-Sensu': ['Sensu Style Oricorio', 'o'],
  'Lycanroc-Midnight': ['Midnight Form Lycanroc', 'o'], 'Lycanroc-Dusk': ['Dusk Form Lycanroc', 'o'],
  'Necrozma-Dusk-Mane': ['Dusk Mane Necrozma', 'o'], 'Necrozma-Dawn-Wings': ['Dawn Wings Necrozma', 'o'], 'Necrozma-Ultra': ['Ultra Necrozma', 'b'],
  'Toxtricity-Low-Key': ['Low Key Toxtricity', 'o'], 'Zacian-Crowned': ['Crowned Sword Zacian', 'b'], 'Zamazenta-Crowned': ['Crowned Shield Zamazenta', 'b'],
  'Urshifu-Rapid-Strike': ['Rapid Strike Urshifu', 'o'], 'Calyrex-Ice': ['Ice Rider Calyrex', 'o'], 'Calyrex-Shadow': ['Shadow Rider Calyrex', 'o'],
  'Ursaluna-Bloodmoon': ['Bloodmoon Ursaluna', 'o'], 'Palafin-Hero': ['Hero Form Palafin', 'b'], 'Gimmighoul-Roaming': ['Roaming Gimmighoul', 'o'],
  'Ogerpon-Wellspring': ['Wellspring Mask Ogerpon', 'o'], 'Ogerpon-Hearthflame': ['Hearthflame Mask Ogerpon', 'o'], 'Ogerpon-Cornerstone': ['Cornerstone Mask Ogerpon', 'o'],
  'Terapagos-Terastal': ['Terastal Form Terapagos', 'b'], 'Terapagos-Stellar': ['Stellar Form Terapagos', 'b'],
};
const SIG = new Set(['Alolan Vulpix', 'Alolan Ninetales', 'Alolan Raichu', 'Alolan Exeggutor', 'Alolan Marowak', 'Alolan Sandslash', 'Alolan Sandshrew', 'Alolan Meowth', 'Alolan Muk', 'Alolan Diglett', 'Alolan Dugtrio', 'Alolan Persian',
  'Galarian Ponyta', 'Galarian Rapidash', 'Galarian Articuno', 'Galarian Zapdos', 'Galarian Moltres', 'Galarian Slowpoke', 'Galarian Weezing', 'Galarian Meowth', 'Galarian Corsola', 'Galarian Mr. Mime', 'Galarian Farfetch’d',
  'Hisuian Growlithe', 'Hisuian Arcanine', 'Hisuian Zorua', 'Hisuian Zoroark', 'Hisuian Typhlosion', 'Hisuian Samurott', 'Hisuian Decidueye', 'Hisuian Voltorb', 'Paldean Wooper',
  'Mega Charizard X', 'Mega Charizard Y', 'Mega Mewtwo X', 'Mega Mewtwo Y', 'Mega Rayquaza', 'Mega Lucario', 'Mega Gengar', 'Mega Gyarados', 'Mega Blaziken', 'Mega Gardevoir', 'Mega Absol', 'Mega Venusaur', 'Mega Blastoise', 'Mega Garchomp', 'Mega Tyranitar', 'Mega Scizor',
  'Primal Kyogre', 'Primal Groudon', 'Ash-Greninja', 'Heat Rotom', 'Wash Rotom', 'Origin Forme Giratina', 'Sky Forme Shaymin', 'Black Kyurem', 'White Kyurem', 'Ice Rider Calyrex', 'Shadow Rider Calyrex',
  'Crowned Sword Zacian', 'Crowned Shield Zamazenta', 'Bloodmoon Ursaluna', 'Ultra Necrozma', 'Dusk Mane Necrozma', 'Dawn Wings Necrozma', 'Midnight Form Lycanroc', 'Hoopa Unbound', 'Complete Forme Zygarde', 'Therian Forme Landorus']);
function formInfo(x) {
  const bn = byId[x.num] && byId[x.num].n; if (!bn) return null; const f = x.forme;
  if (OTHER[x.name]) { const [n, k] = OTHER[x.name]; const words = f.replace(/-/g, ' '); return { n, k, al: [n, `${bn} ${words}`, `${words} ${bn}`, x.name, n.replace(/ (Forme|Form|Style|Cloak|Mask|Mode)\b/, '')] }; }
  const rm = /^(Alola|Galar|Hisui|Paldea)(?:-(.+))?$/.exec(f);
  if (rm) {
    if (/Totem/.test(f)) return null; const adj = REG_ADJ[rm[1]];
    if (rm[2] && x.num === 128) { const br = rm[2]; return { n: `Paldean Tauros (${br} Breed)`, k: 'r', g: 9, al: [`Paldean Tauros ${br} Breed`, `${br} Breed Tauros`, `${br} Tauros`, `Tauros ${br}`, `Paldean Tauros`, `Paldea Tauros`, `Tauros Paldea`] }; }
    if (rm[2]) return null;
    return { n: `${adj} ${bn}`, k: 'r', g: REG_GEN[rm[1]], al: [`${adj} ${bn}`, `${rm[1]} ${bn}`, `${bn} ${rm[1]}`, `${bn} ${adj}`, x.name] };
  }
  const mm = /^(?:(M)-)?(Mega|Primal)(?:-([XYZ]))?$/.exec(f);
  if (mm) {
    if (x.num === 978 || /Original/.test(f)) return null; const kind = mm[2], L2 = mm[3] ? ' ' + mm[3] : '';
    return { n: `${kind} ${bn}${L2}`, k: 'm', al: [`${kind} ${bn}${L2}`, `${bn} ${kind}${L2}`, `${kind} ${bn}`, `${bn} ${kind}`, x.name] };
  }
  return null;
}
const FM = []; let fid = 2001;
for (const x of formes) {
  if (!x.types || x.num > 1025) continue; const fi = formInfo(x); if (!fi) continue;
  if (x.num === 25) continue; // Pikachu caps and costumes are cosmetic
  const b = byId[x.num];
  const o = Object.assign(Object.create(null), b, {
    i: fid++, n: fi.n, sd: x.name, base: b.i, kind: fi.k, t: x.types, c: (x.color || b.c).toLowerCase(), s: [x.baseStats.hp, x.baseStats.atk, x.baseStats.def, x.baseStats.spa, x.baseStats.spd, x.baseStats.spe],
    a: Object.values(x.abilities), abil: x.abilities, h: x.heightm, w: x.weightkg, evos: x.evos || [], prevoSd: x.prevo || null, evoType: x.evoType || (x.prevo ? 'level' : ''), evoItem: x.evoItem || '', evoLevel: x.evoLevel || 0, g: fi.k === 'r' ? fi.g : fi.k === 'o' ? b.g : null, gBase: b.g, al: [...new Set(fi.al)],
  });
  o.bst = o.s.reduce((a, c) => a + c, 0);
  o.F = b.F * ({ r: .72, m: .78, o: .7, b: .62 }[fi.k]) + (SIG.has(fi.n) ? .14 : 0);
  FM.push(o); byId[o.i] = o; bySd[x.name] = o;
}
// percentile + rank of each form inside the species distribution (keeps species numbers unchanged)
{ const sortedF = S.map(o => o.F).sort((a, b) => a - b); for (const o of FM) { const below = sortedF.filter(v => v < o.F).length; Fp[o.i] = below / (sortedF.length - 1); Frank[o.i] = sortedF.length - below; } }
const formsOf = {}; for (const o of FM) (formsOf[o.base] = formsOf[o.base] || []).push(o.i);
console.log('forms', FM.length, FM.filter(o => o.kind === 'r').length, 'regional', FM.filter(o => o.kind === 'm').length, 'mega/primal');

// ---------- association helpers ----------
const FACE = { Electric: ['Pikachu', 'Raichu', 'Jolteon', 'Zapdos'], Fire: ['Arcanine', 'Ninetales', 'Flareon', 'Moltres', 'Rapidash'], Water: ['Gyarados', 'Lapras', 'Vaporeon', 'Psyduck', 'Magikarp'], Grass: ['Leafeon', 'Oddish'], Psychic: ['Mewtwo', 'Mew', 'Alakazam', 'Espeon'], Ghost: ['Gengar', 'Haunter', 'Gastly', 'Mimikyu'], Dragon: ['Dragonite', 'Rayquaza', 'Garchomp', 'Salamence'], Fighting: ['Machamp', 'Lucario', 'Hitmonlee', 'Hitmonchan'], Ice: ['Articuno', 'Glaceon', 'Lapras'], Dark: ['Umbreon', 'Absol', 'Tyranitar', 'Darkrai'], Steel: ['Steelix', 'Metagross', 'Scizor', 'Aggron'], Fairy: ['Sylveon', 'Clefairy', 'Gardevoir', 'Togekiss'], Rock: ['Onix', 'Geodude', 'Tyranitar', 'Aerodactyl'], Ground: ['Diglett', 'Groudon', 'Garchomp', 'Cubone'], Poison: ['Ekans', 'Arbok', 'Grimer', 'Muk', 'Gengar'], Bug: ['Scyther', 'Butterfree', 'Caterpie', 'Beedrill', 'Heracross'], Flying: ['Pidgey', 'Pidgeot', 'Charizard', 'Rayquaza'], Normal: ['Snorlax', 'Eevee', 'Meowth', 'Ditto', 'Rattata'] };
const faceIds = {}; for (const t in FACE) faceIds[t] = new Set(FACE[t].map(n => nameIdx[norm(n)]).filter(Boolean));
function typeA(t) {
  return o => {
    let a = o.t[0] === t ? (o.t.length === 1 ? 1.1 : 1) : .6;
    if (starterSet.has(o.i) && o.t[0] === t) a *= 1.3;
    if (faceIds[t] && faceIds[t].has(o.i)) a *= 1.6;
    return a;
  };
}
const ICONIC_AB = { Sniper: ['Kingdra', 'Inteleon'], Levitate: ['Gengar', 'Bronzong', 'Latios', 'Latias', 'Rotom', 'Weezing', 'Koffing'], Intimidate: ['Gyarados', 'Arcanine', 'Incineroar', 'Landorus', 'Salamence'], Drought: ['Groudon', 'Torkoal', 'Ninetales'], Drizzle: ['Kyogre', 'Pelipper', 'Politoed'], 'Sand Stream': ['Tyranitar', 'Hippowdon'], 'Snow Warning': ['Abomasnow', 'Ninetales'], Pressure: ['Articuno', 'Zapdos', 'Moltres', 'Mewtwo', 'Lugia', 'Dialga', 'Palkia', 'Giratina'], Static: ['Pikachu', 'Raichu'], 'Swift Swim': ['Kingdra', 'Ludicolo', 'Omastar'], Chlorophyll: ['Venusaur', 'Bulbasaur'], Sturdy: ['Geodude', 'Onix', 'Magnemite', 'Skarmory'], Guts: ['Machamp', 'Heracross', 'Conkeldurr'], Prankster: ['Whimsicott', 'Sableye', 'Klefki', 'Grimmsnarl'], Regenerator: ['Slowbro', 'Toxapex', 'Amoonguss', 'Tornadus'], 'Magic Guard': ['Clefable', 'Alakazam', 'Reuniclus'], Adaptability: ['Porygon-Z', 'Eevee', 'Crawdaunt'], Protean: ['Greninja'], 'Huge Power': ['Azumarill'], Technician: ['Scizor', 'Breloom', 'Ambipom'], Moxie: ['Gyarados', 'Salamence', 'Krookodile'], 'Flash Fire': ['Arcanine', 'Heatran', 'Houndoom'], 'Water Absorb': ['Vaporeon', 'Lapras'], 'Thick Fat': ['Snorlax', 'Mamoswine'], Synchronize: ['Abra', 'Alakazam', 'Espeon', 'Umbreon'], 'Cute Charm': ['Clefairy', 'Jigglypuff', 'Sylveon'], 'Run Away': ['Rattata', 'Eevee', 'Ponyta'], 'Keen Eye': ['Pidgey', 'Spearow'], 'Shed Skin': ['Dragonair', 'Ekans', 'Metapod', 'Kakuna'], 'Poison Point': ['Nidoking', 'Nidoqueen', 'Roserade'], Torrent: ['Squirtle', 'Blastoise', 'Greninja'], Blaze: ['Charmander', 'Charizard', 'Blaziken'], Overgrow: ['Bulbasaur', 'Venusaur', 'Sceptile'], Swarm: ['Beedrill', 'Scyther', 'Heracross'], 'Rock Head': ['Onix', 'Aerodactyl', 'Cubone', 'Marowak'], Unaware: ['Quagsire', 'Clefable', 'Dondozo'], 'Lightning Rod': ['Pikachu', 'Raichu', 'Rhydon'], 'Flame Body': ['Magmar', 'Ponyta', 'Volcarona'], 'Clear Body': ['Tentacruel', 'Metagross'], Insomnia: ['Hoothoot', 'Murkrow', 'Drowzee', 'Hypno'], 'Shell Armor': ['Shellder', 'Lapras', 'Krabby'], 'Iron Fist': ['Hitmonchan', 'Infernape', 'Pangoro'], Justified: ['Lucario', 'Cobalion', 'Gallade'] };
function abilityA(ab) {
  const ic = new Set((ICONIC_AB[ab] || []).map(n => nameIdx[norm(n)]).filter(Boolean));
  return o => { const sh = o.abil || base[o.i].abilities; const hidden = sh.H === ab && sh[0] !== ab && sh[1] !== ab; let a = hidden ? (o.final ? .35 : .2) : 1; if (ic.has(o.i)) a *= 2.2; return a; };
}

// ---------- categories ----------
const cats = [];
const ids = f => { const r = S.filter(f).map(o => o.i); r.pred = f; return r; };
const FORM_FAM = new Set(['type', 'combo', 'color', 'stats', 'size', 'ability']);
function add(fam, q, arr, opts = {}) {
  const pred = arr.pred, flx = arr.fl; arr = [...new Set(arr)];
  const min = opts.min || 6;
  if (arr.length < min) return; // decided on species only, so the category list (and every Daily Dive) stays the same
  const nSp = arr.length;
  if (opts.regional) { const set = new Set(arr); for (const fm of FM) if (fm.kind === 'r' && set.has(fm.base)) arr.push(fm.i); }
  const c = { f: fam, q, ids: arr, A: opts.A || null, h: opts.h || '', n: nSp };
  if (pred && (FORM_FAM.has(fam) || flx || opts.forms) && !opts.sl) {
    // form-level prompt: a form that fits while its normal version doesn't is its own answer;
    // a form that fits AND whose normal version fits just counts as the normal one (fo = folded)
    const set = new Set(arr), own = [], fo = [];
    for (const fm of FM) if (pred(fm)) (set.has(fm.base) && fm.kind !== 'r' ? fo : own).push(fm.i); // a regional form is its own, more niche answer
    c.ids = [...arr, ...own]; c.fl = 1; c.fo = fo;
    c.oldN = (opts.forms ? arr.length : arr.length + own.filter(id => !(set.has(byId[id].base) && byId[id].kind === 'r')).length);
  }
  if (c.oldN == null) c.oldN = opts.regional ? nSp : c.ids.length;
  cats.push(c);
}
const T = ['Normal', 'Fire', 'Water', 'Grass', 'Electric', 'Ice', 'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy'];
const cap = s => s[0].toUpperCase() + s.slice(1);
const an = w => /^[aeiou]/i.test(w) ? 'an' : 'a';
const regionName = g => `${REGION[g]} (Gen ${g})`;

// types
for (const t of T) {
  add('type', `Name ${an(t)} ${t}-type Pokémon`, ids(o => o.t.includes(t)), { A: typeA(t) });
  add('type', `Name a pure ${t}-type Pokémon (no second type)`, ids(o => o.t.length === 1 && o.t[0] === t));
}
for (let a = 0; a < T.length; a++) for (let b = a + 1; b < T.length; b++) {
  add('combo', `Name a Pokémon that's both ${T[a]} and ${T[b]} type`, ids(o => o.t.includes(T[a]) && o.t.includes(T[b])), { min: 5 });
}
// colors
const COLW = { black: 'black', blue: 'blue', brown: 'brown', gray: 'gray', green: 'green', pink: 'pink', purple: 'purple', red: 'red', white: 'white', yellow: 'yellow' };
for (const c in COLW) add('color', `Name a Pokémon the Pokédex lists as ${c}`, ids(o => o.c === c), { h: 'Each Pokémon has one official Pokédex color, based on its main color.' });
for (const c in COLW) for (const t of T) add('combo', `Name a ${c} ${t}-type Pokémon`, ids(o => o.c === c && o.t.includes(t)), { min: 6, A: typeA(t) });
// generations
for (let g = 1; g <= 9; g++) {
  add('gen', `Name a Pokémon first discovered in ${regionName(g)}`, ids(o => o.g === g), { A: o => (starterSet.has(o.i) || o.leg || o.myth) ? 1.5 : 1 });
  add('gen', `Name a final evolution introduced in ${REGION[g]} (Gen ${g})`, ids(o => o.g === g && o.final && o.stage > 1), { h: `It must evolve from something and can't evolve further. It counts by the generation it debuted in, not where you can catch it.` });
  add('gen', `Name a Pokémon introduced in ${REGION[g]} (Gen ${g}) that doesn't evolve at all`, ids(o => o.g === g && o.lineLen === 1 && !o.leg && !o.myth));
  for (const t of T) add('combo', `Name ${an(t)} ${t}-type Pokémon introduced in ${REGION[g]} (Gen ${g})`, ids(o => o.g === g && o.t.includes(t)), { min: 6, A: typeA(t) });
  for (const c in COLW) add('combo', `Name a ${c} Pokémon introduced in ${REGION[g]} (Gen ${g})`, ids(o => o.g === g && o.c === c), { min: 8 });
}
// shapes
const SHAPEQ = { ball: 'is basically just a round body with no arms or legs', squiggle: 'has a long, snake-like body', fish: 'is fish-shaped, with fins instead of arms or legs', arms: 'has arms but no legs', upright: 'stands on two legs and has a tail', quadruped: 'walks on four legs', wings: 'has one pair of wings', tentacles: 'has tentacles', heads: 'has more than one head or body', humanoid: 'has a human-like body', 'bug-wings': 'has two or more pairs of wings' };
const SHAPE_COMBO = new Set(['squiggle', 'fish', 'quadruped', 'wings', 'humanoid', 'tentacles', 'heads']);
const SH_H = 'Uses the official Pokédex body-shape data.';
for (const s in SHAPEQ) { add('shape', `Name a Pokémon that ${SHAPEQ[s]}`, ids(o => o.sh === s), { h: SH_H }); if (SHAPE_COMBO.has(s)) for (const t of T) add('combo', `Name ${an(t)} ${t}-type Pokémon that ${SHAPEQ[s]}`, ids(o => o.sh === s && o.t.includes(t)), { min: 6, h: SH_H }); }
const HABQ = { cave: 'caves', forest: 'forests', grassland: 'grasslands', mountain: 'mountains', 'rough-terrain': 'rough terrain', sea: 'the sea', urban: 'cities and towns', 'waters-edge': "the water's edge" };
for (const h in HABQ) add('dex', `Name a Gen 1–3 Pokémon whose Pokédex habitat is ${HABQ[h]}`, ids(o => o.hb === h), { h: 'Habitats come from the FireRed/LeafGreen Pokédex, which only covers Gen 1–3.' });
const EGGQ = { Monster: 'Monster', 'Water 1': 'Water 1', 'Water 2': 'Water 2', 'Water 3': 'Water 3', Bug: 'Bug', Flying: 'Flying', Field: 'Field', Fairy: 'Fairy', Grass: 'Grass', 'Human-Like': 'Human-Like', Mineral: 'Mineral', Amorphous: 'Amorphous', Ditto: 'Ditto', Dragon: 'Dragon' };
for (const e in EGGQ) add('dex', `Name a Pokémon in the "${e}" Egg Group`, ids(o => o.eg.includes(e)), { h: 'Egg Groups decide which Pokémon can breed together. Water 1 = mostly amphibians, Water 2 = fish, Water 3 = shellfish and invertebrates.' });
add('dex', `Name a non-legendary Pokémon that can't breed at all`, ids(o => o.eg.includes('Undiscovered') && !o.leg && !o.myth && !o.baby && !L.ultraBeasts.includes(o.i) && !L.paradox.includes(o.i)));
// genus
const gen = {}; for (const o of S) (gen[o.ge] = gen[o.ge] || []).push(o.i);
for (const g in gen) if (gen[g].length >= 4) add('dex', `Name a Pokémon whose Pokédex category is "${g} Pokémon"`, ids(o => o.ge === g), { min: 4, forms: 1 });
// legends & groups
add('legend', 'Name a Legendary Pokémon', ids(o => o.leg));
add('legend', 'Name a Mythical Pokémon', ids(o => o.myth));
for (const t of T) add('combo', `Name a Legendary or Mythical ${t}-type Pokémon`, ids(o => (o.leg || o.myth) && o.t.includes(t)), { min: 4 });
add('legend', 'Name a box-art (cover) Legendary', L.boxLegends);
add('legend', 'Name a Legendary that comes in a trio, quartet or duo', L.legendTrios);
add('legend', 'Name an Ultra Beast', L.ultraBeasts);
add('legend', 'Name a Paradox Pokémon', L.paradox, { h: 'Ancient and future versions of Pokémon from Scarlet & Violet, like Great Tusk or Iron Valiant.' });
add('legend', 'Name an Ancient Paradox Pokémon (from the past)', L.paradoxAncient);
add('legend', 'Name a Future Paradox Pokémon (an Iron one)', L.paradoxFuture);
add('legend', 'Name a pseudo-legendary or anything in its evolution line', L.pseudos, { h: 'Pseudo-legendaries are non-legendary dragons and rocks with 600 base stats, like Dragonite and Garchomp.' });
add('legend', 'Name a pseudo-legendary (final form, 600 base stats)', L.pseudos.filter(i => byId[i].final), { h: 'Non-legendary Pokémon with 600 base stats and a three-stage line.' });
add('group', 'Name a starter Pokémon (any stage)', L.starters);
add('group', 'Name a first-stage starter', L.starters.filter(i => byId[i].stage === 1));
add('group', 'Name a fully evolved starter', L.starters.filter(i => byId[i].final));
for (const t of ['Grass', 'Fire', 'Water']) add('group', `Name a ${t}-type starter or its evolution`, L.starters.filter(i => byId[i].t[0] === t));
add('group', 'Name a Fossil Pokémon', L.fossils);
add('group', 'Name an Eeveelution', L.eeveelutions);
add('group', 'Name a baby Pokémon', ids(o => o.baby));
add('group', 'Name a Pokémon introduced in a DLC (Sword/Shield or Scarlet/Violet)', [...L.dlcSwSh, ...L.dlcSV]);
add('group', 'Name a Pokémon introduced in The Teal Mask or The Indigo Disk', L.dlcSV);
add('group', 'Name a new Pokémon from Legends: Arceus (Hisui)', L.hisuiNew, { min: 5 });
add('group', 'Name a regional-form-only evolution (like Sirfetch’d)', L.regionalEvos);
// forms
add('forms', 'Name a Pokémon that can Mega Evolve (any game)', ids(o => o.megas.some(m => /Mega/.test(m))));
add('forms', 'Name a Pokémon with a Mega that debuted in X/Y or ORAS', L.megaClassic);
const megaAll = ids(o => o.megas.some(m => /Mega/.test(m)));
const zaBase = megaAll.filter(i => !L.megaClassic.includes(i) && !L.megaDLC.includes(i));
add('forms', 'Name a Pokémon that got a brand-new Mega in Legends: Z-A', zaBase);
add('forms', 'Name a Pokémon that got a new Mega in the Z-A DLC (Mega Dimension)', L.megaDLC);
add('forms', 'Name a Pokémon with more than one Mega form', ids(o => o.megas.filter(m => /Mega/.test(m)).length >= 2), { min: 4 });
add('forms', 'Name a Pokémon that can Mega Evolve in Pokémon GO', ids(o => o.goMega));
add('forms', 'Name a Pokémon with a Gigantamax form', ids(o => o.gmax));
add('forms', 'Name a Pokémon with an Alolan form', ids(o => o.reg.includes('Alola')));
add('forms', 'Name a Pokémon with a Galarian form', ids(o => o.reg.includes('Galar')));
add('forms', 'Name a Pokémon with a Hisuian form', ids(o => o.reg.includes('Hisui')));
add('forms', 'Name a Pokémon with any regional form', ids(o => o.reg.length > 0));
add('forms', 'Name a Pokémon with a special alternate form (not Mega, Gmax or regional)', ids(o => o.otherForms.length > 0 || o.cosmetic > 0), { h: 'Any other form that changes its look or stats counts, from weather forms to pattern variations.' });
add('forms', 'Name a Pokémon that has a Totem form', ids(o => o.totem), { min: 5, h: 'Totem Pokémon are the giant boss versions from Sun & Moon and Ultra Sun & Ultra Moon.' });
add('forms', 'Name a Pokémon whose male and female look different', ids(o => o.gd));
// GO
add('go', "Name a Pokémon that's still NOT in Pokémon GO (as of Dec 2026)", L.goNotReleased);
add('go', 'Name a Pokémon that evolves with a Sinnoh Stone in GO', L.goSinnohStone);
add('go', 'Name a Pokémon that evolves with a Unova Stone in GO', L.goUnovaStone);
add('go', 'Name a Pokémon that needs an evolution item in Pokémon GO', [...L.goSinnohStone, ...L.goUnovaStone, ...L.goOtherItem], { h: 'Items like the Sinnoh Stone, Unova Stone, Sun Stone, King’s Rock, Metal Coat, Dragon Scale, Up-Grade or an Apple.' });
add('go', 'Name a Pokémon whose evolution is free of candy when traded in GO', L.goTradeFree, { h: 'In GO, trading these lets them evolve for 0 candy.' });
add('go', 'Name a regional exclusive in Pokémon GO', L.goRegional);
add('go', 'Name a Pokémon that can be Shadow in Pokémon GO', ids(o => o.goShadow));
add('go', 'Name a Pokémon with a 20 km buddy distance in GO', ids(o => o.buddy === 20), { h: 'How far you walk with it as your buddy to earn 1 candy. 20 km is the longest.' });
add('go', 'Name a Pokémon with a 1 km buddy distance in GO', ids(o => o.buddy === 1), { h: 'How far you walk with it as your buddy to earn 1 candy. 1 km is the shortest.' });
add('go', 'Name a Pokémon that evolves with a Lure Module or a special trick in GO', [...L.goLure, ...L.goSpecialEvo], { h: 'Special lures (Magnetic, Mossy, Glacial, Rainy) or a trick like turning your phone upside down.' });
// anime
const iconA = map => { const m = {}; for (const [n, v] of Object.entries(map)) m[nameIdx[norm(n)]] = v; return o => m[o.i] || 1; };
add('anime', 'Name a Pokémon Ash has owned (any stage he had)', L.ashPokemon, { A: iconA({ Pikachu: 8, Charizard: 2.5, Bulbasaur: 2, Squirtle: 2, Butterfree: 2, Pidgeot: 1.6, Greninja: 1.8, Lapras: 1.5, Snorlax: 1.4, Infernape: 1.4, Sceptile: 1.3, Lucario: 1.2, Muk: 1.3, Tauros: 1.3, Primeape: 1.3 }) });
add('anime', "Name one of Misty's Pokémon", L.mistyPokemon, { A: iconA({ Psyduck: 4, Starmie: 3, Togepi: 3, Staryu: 2, Goldeen: 1.6, Gyarados: 1.4 }) });
add('anime', "Name one of Brock's Pokémon", L.brockPokemon, { A: iconA({ Onix: 5, Geodude: 3, Vulpix: 2.5, Steelix: 1.6, Zubat: 1.5, Croagunk: 1.6 }) });
add('anime', "Name a Pokémon Jessie or James (Team Rocket) has owned", L.rocketPokemon, { A: iconA({ Meowth: 6, Wobbuffet: 4, Ekans: 3, Arbok: 3, Koffing: 3, Weezing: 3, Victreebel: 2, Lickitung: 1.5 }) });
add('anime', "Name a Pokémon Gary Oak has used", L.garyPokemon, { A: iconA({ Blastoise: 4, Umbreon: 3, Eevee: 2, Squirtle: 2, Electivire: 2, Arcanine: 1.5 }) });
add('anime', 'Name a Pokémon on a main-character team in Pokémon Horizons', L.horizonsPokemon, { min: 5 });
add('anime', 'Name a Pokémon a Kanto Gym Leader uses (Red/Blue)', L.kantoGymPokemon);
add('anime', 'Name a Pokémon a Kanto Elite Four member uses', L.kantoE4Pokemon);
add('anime', 'Name a Pokémon on a game Champion’s team', L.championPokemon);
// evolution
add('evo', "Name a Pokémon that doesn't evolve (not Legendary)", ids(o => o.lineLen === 1 && !o.leg && !o.myth && !L.ultraBeasts.includes(o.i) && !L.paradox.includes(o.i)), { h: 'Legendary, Mythical, Ultra Beast and Paradox Pokémon don’t count. Regional evolutions count as evolving, so Farfetch’d is out (it can become Sirfetch’d).' });
add('evo', 'Name the final stage of a three-stage evolution line', ids(o => o.stage === 3));
add('evo', 'Name a middle-stage evolution', ids(o => o.stage === 2 && !o.final));
const evolvesBy = pred => { const f = o => o.evos.some(e => bySd[e] && pred(bySd[e])); const r = S.filter(f).map(o => o.i); r.pred = f; r.fl = 1; return r; };
add('evo', 'Name a Pokémon that evolves by trading', evolvesBy(e => e.evoType === 'trade'));
add('evo', 'Name a Pokémon that evolves with an evolution stone', evolvesBy(e => e.evoType === 'useItem' && /Stone/.test(e.evoItem)));
add('evo', 'Name a Pokémon that evolves with a Fire, Water or Thunder Stone', evolvesBy(e => /^(Fire|Water|Thunder) Stone/.test(e.evoItem)));
add('evo', 'Name a Pokémon that evolves with a Moon Stone or Sun Stone', evolvesBy(e => /^(Moon|Sun) Stone/.test(e.evoItem)));
add('evo', 'Name a Pokémon that evolves through friendship', evolvesBy(e => e.evoType === 'levelFriendship'));
add('evo', 'Name a Pokémon that evolves by leveling up while holding an item', evolvesBy(e => e.evoType === 'levelHold'));
add('evo', 'Name a Pokémon that evolves by leveling up knowing a certain move', evolvesBy(e => e.evoType === 'levelMove'));
add('evo', 'Name a Pokémon that takes until level 40 or later to evolve', evolvesBy(e => e.evoLevel >= 40));
add('evo', 'Name a Pokémon with branching evolutions (more than one option)', ids(o => o.evos.length >= 2));
add('evo', 'Name a Pokémon that evolves at level 16', evolvesBy(e => e.evoLevel === 16));
// stats & size
add('stats', 'Name a Pokémon with base stats totaling 600 or more', ids(o => o.bst >= 600), { h: 'Base stat total = HP + Attack + Defense + Sp. Atk + Sp. Def + Speed.' });
add('stats', 'Name a Pokémon with base stats totaling under 260', ids(o => o.bst < 260), { h: 'Base stat total = HP + Attack + Defense + Sp. Atk + Sp. Def + Speed.' });
add('stats', 'Name a Pokémon with base Speed of 120+', ids(o => o.s[5] >= 120));
add('stats', 'Name a Pokémon with base Speed of 20 or less', ids(o => o.s[5] <= 20));
add('stats', 'Name a Pokémon with base Attack of 140+', ids(o => o.s[1] >= 140));
add('stats', 'Name a Pokémon with base Defense of 150+', ids(o => o.s[2] >= 150));
add('stats', 'Name a Pokémon with base HP of 130+', ids(o => o.s[0] >= 130));
add('stats', 'Name a Pokémon with base Special Attack of 140+', ids(o => o.s[3] >= 140));
add('stats', 'Name a non-legendary Pokémon with 500+ base stats', ids(o => o.bst >= 500 && !o.leg && !o.myth), { h: 'Base stat total = HP + Attack + Defense + Sp. Atk + Sp. Def + Speed.' });
add('size', 'Name a Pokémon taller than 3 meters (about 10 ft)', ids(o => o.h > 3));
add('size', 'Name a Pokémon 0.3 m (1 ft) tall or shorter', ids(o => o.h <= 0.3));
add('size', 'Name a Pokémon that weighs over 300 kg (660 lb)', ids(o => o.w > 300));
add('size', 'Name a Pokémon that weighs 1 kg (2.2 lb) or less', ids(o => o.w <= 1));
add('size', 'Name a Pokémon heavier than a car (over 1,000 kg)', ids(o => o.w > 999), { min: 5 });
// gender
add('dex', 'Name a genderless Pokémon that is NOT Legendary', ids(o => o.gr === -1 && !o.leg && !o.myth && !L.ultraBeasts.includes(o.i) && !L.paradox.includes(o.i)));
add('dex', 'Name a Pokémon that can only be female', ids(o => o.gr === 8));
add('dex', 'Name a Pokémon that can only be male', ids(o => o.gr === 0));
// abilities
const ABQ = ['Levitate', 'Intimidate', 'Swift Swim', 'Chlorophyll', 'Sturdy', 'Pressure', 'Static', 'Flash Fire', 'Water Absorb', 'Rock Head', 'Thick Fat', 'Keen Eye', 'Sand Veil', 'Run Away', 'Cute Charm', 'Synchronize', 'Inner Focus', 'Shed Skin', 'Poison Point', 'Guts', 'Prankster', 'Technician', 'Regenerator', 'Magic Guard', 'Sheer Force', 'Adaptability', 'Moxie', 'Frisk', 'Unaware', 'Pickup', 'Sniper', 'Hustle', 'Iron Fist', 'Oblivious', 'Overcoat', 'Torrent', 'Blaze', 'Overgrow', 'Swarm', 'Snow Cloak', 'Sand Rush', 'Telepathy', 'Cursed Body', 'Infiltrator', 'Justified', 'Clear Body', 'Lightning Rod', 'Flame Body', 'Insomnia', 'Shell Armor'];
for (const ab of ABQ) add('ability', `Name a Pokémon that can have the ability ${ab}`, ids(o => o.a.includes(ab)), { A: abilityA(ab), h: 'Hidden Abilities count too.' });
add('ability', 'Name a Pokémon with a weather-setting ability (Drought, Drizzle, Sand Stream, Snow Warning…)', ids(o => o.a.some(a => ['Drought', 'Drizzle', 'Sand Stream', 'Snow Warning', 'Orichalcum Pulse', 'Primordial Sea', 'Desolate Land', 'Delta Stream'].includes(a))));
// names
const letters = 'abcdefghijklmnopqrstuvwxyz';
for (const ch of letters) add('name', `Name a Pokémon whose name starts with "${ch.toUpperCase()}"`, ids(o => norm(o.n)[0] === ch), { min: 6 });
const ends = {}; for (const o of S) { const k = norm(o.n).slice(-2); (ends[k] = ends[k] || []).push(o.i); }
for (const k in ends) if (ends[k].length >= 10) add('name', `Name a Pokémon whose name ends in "-${k}"`, ends[k]);
const ends3 = {}; for (const o of S) { const k = norm(o.n).slice(-3); (ends3[k] = ends3[k] || []).push(o.i); }
for (const k in ends3) if (ends3[k].length >= 7) add('name', `Name a Pokémon whose name ends in "-${k}"`, ends3[k]);
add('name', 'Name a Pokémon with 4 letters or fewer', ids(o => norm(o.n).length <= 4));
add('name', 'Name a Pokémon with 11 or more letters', ids(o => norm(o.n).length >= 11));
add('name', 'Name a Pokémon whose name has a space, dash, colon or apostrophe', ids(o => /[\s\-:’'.]/.test(o.n)));
add('name', 'Name a Pokémon whose name starts and ends with the same letter', ids(o => { const s = norm(o.n); return s[0] === s[s.length - 1]; }));
const allN = S.map(o => [o.i, norm(o.n)]).filter(x => x[1].length >= 3);
add('name', "Name a Pokémon with another Pokémon's full name hidden inside it", ids(o => { const s = norm(o.n); return allN.some(([j, t]) => j !== o.i && t.length < s.length && s.includes(t)); }));
add('name', 'Name a Pokémon with a double letter in its name (like Eevee)', ids(o => /(.)\1/.test(norm(o.n))));
add('name', 'Name a Pokémon whose name has a Z in it', ids(o => norm(o.n).includes('z')));
add('name', 'Name a Pokémon whose name has an X in it', ids(o => norm(o.n).includes('x')));
add('name', 'Name a Pokémon whose name has a Q or J in it', ids(o => /[qj]/.test(norm(o.n))));
// real-world inspirations
add('real', 'Name a Pokémon based on a cat', L.cats, { regional: 1, A: iconA({ Meowth: 6, Persian: 3, Litten: 2.5, Skitty: 2, Glameow: 1.5, Purrloin: 1.5, Espurr: 2, Sprigatito: 2, Mew: .5, Flareon: .5 }) });
add('real', 'Name a Pokémon based on a dog, wolf or fox', L.dogs, { regional: 1, A: iconA({ Growlithe: 4, Arcanine: 4, Vulpix: 3, Ninetales: 2, Houndoom: 2, Rockruff: 3, Lycanroc: 2, Yamper: 2, Lillipup: 2, Snubbull: 1.5 }) });
add('real', 'Name a Pokémon based on a real bird', L.birdsReal, { regional: 1, A: iconA({ Pidgey: 4, Pidgeot: 3, Spearow: 2, 'Farfetch’d': 3, Hoothoot: 2, Piplup: 2.5, Rowlet: 2.5, Psyduck: .5, Golduck: .5, Torchic: 1.5 }) });
add('real', 'Name a Pokémon based on a real bug', L.bugsReal, { regional: 1, A: iconA({ Caterpie: 4, Butterfree: 4, Beedrill: 3, Weedle: 3, Scyther: 2.5, Heracross: 2, Metapod: 2, Pinsir: 1.5 }) });
add('real', 'Name a Pokémon based on a real fish', L.fishReal, { regional: 1, A: iconA({ Magikarp: 6, Goldeen: 3, Seaking: 2, Feebas: 2, Sharpedo: 2, Carvanha: 1.5, Gyarados: .8 }) });
add('real', 'Name a Pokémon based on an object (not an animal)', L.objects, { regional: 1 });
add('real', 'Name a Pokémon based on food', L.food, { regional: 1 });

// ---------- text (non-Pokémon) categories ----------
const tcats = lists.build(csv);

// ---------- tier assign (expected answer share) ----------
// tiers: 0 Magikarp(10) 1 Psyduck(15) 2 Goldeen(30) 3 Lanturn(60) 4 Huntail(85) 5 One in a Pokrillion(100)
const K = 7.5;
const TH = [.08, .04, .015, .004];
function shareTier(sh) { return sh >= TH[0] ? 0 : sh >= TH[1] ? 1 : sh >= TH[2] ? 2 : sh >= TH[3] ? 3 : 4; }
function lev(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
const hsh = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// Guarantee every tier 0..5 exists in a category (so 700 is always possible).
// rows: sorted most→least common, each {t}. Exactly 1+ gems (t=5); the rest form a
// non-decreasing ladder 0..4 that steps by at most 1, starting at 0 and ending at 4.
function guaranteeTiers(rows, gemPick) {
  if (!rows.some(r => r.t === 5)) { const g = gemPick(rows); g.t = 5; }
  const seq = rows.filter(r => r.t !== 5), m = seq.length;
  for (let j = 0; j < m; j++) { seq[j].t = Math.min(4, seq[j].t); if (j) seq[j].t = Math.max(seq[j].t, seq[j - 1].t); }
  seq[0].t = 0; for (let j = 1; j < m; j++) seq[j].t = Math.min(seq[j].t, seq[j - 1].t + 1);
  seq[m - 1].t = 4; for (let j = m - 2; j >= 0; j--) seq[j].t = Math.max(seq[j].t, seq[j + 1].t - 1);
  seq[0].t = 0;
}
const outCats = []; let gemless = 0, dropped = 0;
const deferred = [], lateDeferred = [];
for (const c of cats) {
  if (c.n < 6) { if (c.oldN >= 6) deferred.push(c); else if (c.ids.length >= 6) lateDeferred.push(c); else dropped++; continue; }
  emitCat(c);
}
function emitCat(c) {
  const rows = c.ids.map(id => { const o = byId[id]; const A = c.A ? c.A(o) : 1; return { id, A, w: Math.exp(K * o.F) * A }; });
  const tot = rows.reduce((s, r) => s + r.w, 0);
  rows.forEach(r => r.sh = r.w / tot);
  rows.sort((a, b) => b.sh - a.sh);
  rows.forEach((r, k) => { r.t = k === 0 ? 0 : shareTier(r.sh); if (Frank[r.id] < 100 && r.t > 3) r.t = 3; });
  // small categories: keep a spread so not everything is Magikarp
  if (rows.length >= 5) { const tail = rows.slice(Math.ceil(rows.length * .6)); tail.forEach(r => { if (r.t < 2) r.t = 2; }); }
  // gem candidates
  const okGem = r => Fp[r.id] >= .30 && r.A >= .4 && Frank[r.id] >= 100;
  let cand = rows.filter(r => r.t === 4 && okGem(r));
  if (!cand.length) cand = rows.filter(r => r.t === 3 && okGem(r)).slice(-4);
  cand = cand
    .filter(r => { const nm = norm(byId[r.id].n); return !rows.some(o => o.sh > r.sh && lev(nm, norm(byId[o.id].n)) <= 2); })
    .sort((a, b) => byId[b.id].F - byId[a.id].F);
  const ng = rows.length > 60 ? 2 : 1, h = hsh(c.q);
  for (let g = 0; g < ng && cand.length; g++) { const pick = cand.splice((h >> (g * 3)) % Math.min(3, cand.length), 1)[0]; pick.t = 5; }
  if (!rows.some(r => r.t === 5)) gemless++;
  guaranteeTiers(rows, rr => { const half = rr.slice(Math.floor(rr.length / 2)); const ok = half.filter(r => Frank[r.id] >= 100).sort((x, y) => byId[y.id].F - byId[x.id].F); return ok[0] || rr[rr.length - 1]; });
  // a regional form is the more niche answer: always at least one tier rarer than its normal version
  const tierOf = Object.fromEntries(rows.map(r => [r.id, r.t]));
  for (const r of rows) { const o = byId[r.id]; if (o.kind === 'r' && r.t !== 5 && tierOf[o.base] != null && tierOf[o.base] !== 5) r.t = Math.min(4, Math.max(r.t, tierOf[o.base] + 1)); }
  outCats.push({ f: c.f, q: c.q, ...(c.h ? { h: c.h } : {}), n: c.n, ...(c.fl ? { fl: 1, ...(c.fo.length ? { fo: c.fo } : {}) } : {}), a: rows.map(r => [r.id, r.t, Math.round(r.sh * 1000)]) });
}
for (const c of tcats) {
  const n = c.a.length; const w = c.a.map((_, i) => Math.exp(-.3 * i)); const tot = w.reduce((a, b) => a + b, 0);
  const rows = c.a.map((al, i) => ({ al, sh: w[i] / tot, t: i === 0 ? 0 : shareTier(w[i] / tot) }));
  if (n >= 5) rows.slice(Math.ceil(n * .6)).forEach(r => { if (r.t < 2) r.t = 2; });
  const cand = rows.map((r, i) => [r, i]).filter(([r, i]) => r.t >= 3 && i >= n * .5 && i <= n * .85);
  if (cand.length) cand[hsh(c.q) % cand.length][0].t = 5; else gemless++;
  if (n < 6) { dropped++; continue; }
  guaranteeTiers(rows, rr => rr[Math.floor(rr.length * .7)]);
  outCats.push({ f: c.f, q: c.q, x: 1, a: rows.map(r => [r.al, r.t, Math.round(r.sh * 1000)]) });
}
// ---------- new form-only prompts (appended last so older prompt numbers never move) ----------
{
  const before = outCats.length; const keep = cats.length;
  const fids = f => FM.filter(f).map(o => o.i);
  const typeChanged = o => o.t.join('/') !== byId[o.base].t.join('/');
  const newc = [
    ['forms', 'Name a regional form (Alolan, Galarian, Hisuian or Paldean)', fids(o => o.kind === 'r'), 'Type the form like "Alolan Vulpix". Just the Pokémon’s name works too.'],
    ['forms', 'Name an Alolan form', fids(o => o.kind === 'r' && /^Alolan/.test(o.n)), ''],
    ['forms', 'Name a Galarian form', fids(o => o.kind === 'r' && /^Galarian/.test(o.n)), ''],
    ['forms', 'Name a Hisuian form', fids(o => o.kind === 'r' && /^Hisuian/.test(o.n)), ''],
    ['forms', 'Name a regional form with a different type than the original', fids(o => o.kind === 'r' && typeChanged(o)), 'Like Alolan Ninetales: Ice/Fairy instead of Fire.'],
    ['forms', 'Name a Mega Evolution that changes the Pokémon’s type', fids(o => o.kind === 'm' && typeChanged(o)), 'Like Mega Charizard X: Fire/Dragon instead of Fire/Flying.'],
    ['forms', 'Name a Mega Evolution or Primal Reversion', fids(o => o.kind === 'm'), 'Any Mega form, from X/Y to Legends: Z-A, plus Primal Kyogre and Groudon.'],
    ['forms', 'Name a Pokémon form (not Mega or regional) with a different type', fids(o => (o.kind === 'o' || o.kind === 'b') && typeChanged(o)), 'Like Wash Rotom, Ice Rider Calyrex or Sunny Castform.'],
  ];
  for (const [f, q, arr, h] of newc) {
    if (arr.length < 6) continue;
    const rows = arr.map(id => ({ id, A: 1, w: Math.exp(K * byId[id].F) })); const tot = rows.reduce((s2, r) => s2 + r.w, 0);
    rows.forEach(r => r.sh = r.w / tot); rows.sort((a, b) => b.sh - a.sh); rows.forEach((r, k) => { r.t = k === 0 ? 0 : shareTier(r.sh); });
    if (rows.length >= 5) rows.slice(Math.ceil(rows.length * .6)).forEach(r => { if (r.t < 2) r.t = 2; });
    guaranteeTiers(rows, rr => rr[Math.floor(rr.length * .75)]);
    outCats.push({ f, q, ...(h ? { h } : {}), n: arr.length, fl: 1, v2: 1, a: rows.map(r => [r.id, r.t, Math.round(r.sh * 1000)]) });
  }
  console.log('new form prompts', outCats.length - before);
}
// prompts that only reach 6 answers thanks to forms (also appended last)
for (const c of deferred) { emitCat(c); outCats[outCats.length - 1].v2 = 1; }
console.log('form-boosted prompts', deferred.length);
// ---------- v3: many more prompts (appended last; the Daily Dive only uses them from V3_FROM on) ----------
{
  const start = cats.length, before = outCats.length;
  const nm = o => (o.base ? byId[o.base].n : o.n);
  const L0 = o => nm(o)[0].toUpperCase();
  const LET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const fx = f => { const r = ids(f); r.fl = 1; return r; }; // forms judged too (a regional form is its own, rarer answer)
  // letters
  for (const t of T) for (const l of LET) add('type', `Name ${an(t)} ${t}-type Pokémon that starts with ${l}`, fx(o => o.t.includes(t) && L0(o) === l), { min: 7 });
  for (const col in COLW) for (const l of LET) add('color', `Name a ${col} Pokémon that starts with ${l}`, fx(o => o.c === col && L0(o) === l), { min: 7 });
  for (let g = 1; g <= 9; g++) for (const l of LET) add('gen', `Name a Pokémon from ${regionName(g)} that starts with ${l}`, ids(o => o.g === g && L0(o) === l), { min: 7 });
  // generation x color, shape x generation, shape x color
  for (let g = 1; g <= 9; g++) for (const s in SHAPEQ) add('shape', `Name a Pokémon from ${regionName(g)} that ${SHAPEQ[s]}`, ids(o => o.g === g && o.sh === s), { h: SH_H, min: 6 });
  for (const col in COLW) for (const s in SHAPEQ) add('shape', `Name a ${col} Pokémon that ${SHAPEQ[s]}`, ids(o => o.c === col && o.sh === s), { h: SH_H, min: 6 });
  // evolution stage x type
  for (const t of T) {
    add('evo', `Name a fully evolved ${t}-type Pokémon (it evolved from something)`, fx(o => o.t.includes(t) && (o.stage || 1) >= 2 && o.final !== false && !(o.evos || []).length), {});
    add('evo', `Name ${an(t)} ${t}-type Pokémon that can still evolve`, fx(o => o.t.includes(t) && (o.evos || []).length > 0), {});
    add('evo', `Name ${an(t)} ${t}-type Pokémon that doesn't evolve at all`, ids(o => o.t.includes(t) && o.lineLen === 1), {});
  }
  // size and stats x type (forms have their own stats, so regional forms count separately)
  for (const t of T) {
    add('size', `Name ${an(t)} ${t}-type Pokémon taller than 2 m (6'7")`, fx(o => o.t.includes(t) && o.h > 2), {});
    add('size', `Name ${an(t)} ${t}-type Pokémon shorter than 0.5 m (1'8")`, fx(o => o.t.includes(t) && o.h < .5), {});
    add('size', `Name ${an(t)} ${t}-type Pokémon heavier than 200 kg (441 lbs)`, fx(o => o.t.includes(t) && o.w > 200), {});
    add('stats', `Name ${an(t)} ${t}-type Pokémon with base Speed 100 or higher`, fx(o => o.t.includes(t) && o.s && o.s[5] >= 100), {});
    add('stats', `Name ${an(t)} ${t}-type Pokémon with base Attack 120 or higher`, fx(o => o.t.includes(t) && o.s && o.s[1] >= 120), {});
    add('stats', `Name ${an(t)} ${t}-type Pokémon with base stat total 500 or higher`, fx(o => o.t.includes(t) && o.s && o.s.reduce((a, b) => a + b, 0) >= 500), {});
  }
  // regional forms in the spotlight
  const RF = FM.filter(o => o.kind === 'r');
  const rb = new Set(RF.map(o => o.base));
  add('forms', 'Name a Pokémon that has a regional form', ids(o => rb.has(o.i)), { h: 'The normal version (Vulpix, Meowth…) or the form itself both count. The form is the rarer answer.', regional: 1 });
  for (const t of T) { const a = RF.filter(o => o.t.includes(t)).map(o => o.i); if (a.length >= 6) { const r = a.slice(); r.pred = o => o.kind === 'r' && o.t.includes(t); cats.push({ f: 'forms', q: `Name a regional form that's ${t}-type`, ids: a, h: 'Like "Alolan Vulpix" or "Galarian Ponyta".', n: a.length, fl: 1, fo: [], oldN: a.length }); } }
  for (const rg of ['Alola', 'Galar', 'Hisui', 'Paldea']) add('forms', `Name a Pokémon that got a ${rg === 'Alola' ? 'Alolan' : rg === 'Galar' ? 'Galarian' : rg === 'Hisui' ? 'Hisuian' : 'Paldean'} form (or the form itself)`, ids(o => RF.some(f => f.base === o.i && f.n.startsWith(rg === 'Alola' ? 'Alolan' : rg === 'Galar' ? 'Galarian' : rg === 'Hisui' ? 'Hisuian' : 'Paldean'))), { regional: 1, min: 3 });
  const fresh = cats.slice(start).concat(lateDeferred);
  for (const c of fresh) { if (c.ids.length < 6 || (c.n < 6 && c.ids.length < 6)) continue; if (c.n < 6) c.n = c.ids.length; emitCat(c); outCats[outCats.length - 1].v3 = 1; }
  console.log('v3 prompts', outCats.length - before);
}
// ---------- output ----------
const mons = S.map(o => [o.i, o.n, o.t.join('/'), o.c, o.g, o.ge, Math.round(Fp[o.i] * 100)]).concat(FM.map(o => [o.i, o.n, o.t.join('/'), o.c, o.gBase, o.ge, Math.round(Fp[o.i] * 100), o.base, o.kind, o.al]));
fs.writeFileSync('/home/claude/site/data.json', JSON.stringify({ mons, cats: outCats }));
const fams = {}; outCats.forEach(c => fams[c.f] = (fams[c.f] || 0) + 1);
console.log('categories', outCats.length, 'dropped(<6)', dropped, fams);
const bad = outCats.filter(c => [0, 1, 2, 3, 4, 5].some(t => !c.a.some(a => a[1] === t)));
console.log('CATEGORIES MISSING A TIER:', bad.length, bad.slice(0, 5).map(c => c.q));
console.log('bytes', fs.statSync('/home/claude/site/data.json').size);
console.log('TOP F', S.slice().sort((a, b) => b.F - a.F).slice(0, 30).map(o => o.n).join(', '));
console.log('BOTTOM F', S.slice().sort((a, b) => a.F - b.F).slice(0, 30).map(o => o.n).join(', '));
module.exports = { FM, formsOf, S, byId, bySd, base, L, Fp, Frank, outCats, csv, norm, REGION, goBuddy, go };
