// Non-Pokémon answer sets. Each list is ordered most-familiar → most obscure.
// Entries: "Label" or "Label|alias1|alias2".
const sets = [
  ['world', 'Name a Pokémon type', 'Fire|Water|Grass|Electric|Psychic|Normal|Flying|Dragon|Ghost|Fighting|Ice|Rock|Ground|Poison|Bug|Dark|Fairy|Steel'],
  ['world', 'Name a region from the main Pokémon games', 'Kanto|Johto|Hoenn|Sinnoh|Unova|Kalos|Alola|Galar|Paldea|Hisui|Kitakami|Terarium|Orre|Isle of Armor|Crown Tundra|Sevii Islands'],
  ['world', 'Name a kind of Poké Ball', 'Poké Ball~Pokeball|Master Ball|Ultra Ball|Great Ball|Premier Ball|Safari Ball|Net Ball|Dive Ball|Quick Ball|Timer Ball|Dusk Ball|Luxury Ball|Heal Ball|Repeat Ball|Nest Ball|Love Ball|Moon Ball|Friend Ball|Level Ball|Lure Ball|Heavy Ball|Fast Ball|Sport Ball|Beast Ball|Dream Ball|Cherish Ball|Park Ball|Strange Ball|Feather Ball|Wing Ball|Jet Ball|Gigaton Ball|Leaden Ball|Origin Ball'],
  ['world', 'Name an evolution stone', 'Fire Stone|Water Stone|Thunder Stone|Leaf Stone|Moon Stone|Sun Stone|Dusk Stone|Dawn Stone|Shiny Stone|Ice Stone'],
  ['world', 'Name a Pokémon Nature', 'Adamant|Modest|Jolly|Timid|Bold|Calm|Brave|Careful|Impish|Relaxed|Quiet|Naive|Hasty|Lonely|Mild|Rash|Gentle|Sassy|Lax|Naughty|Docile|Hardy|Serious|Bashful|Quirky'],
  ['world', 'Name a status condition in battle', 'Burn~Burned|Paralysis~Paralyzed|Sleep~Asleep|Poison~Poisoned|Freeze~Frozen|Confusion~Confused|Badly Poisoned~Toxic|Infatuation~Infatuated|Flinch|Curse|Drowsy|Frostbite|Leech Seed|Taunt'],
  ['go', 'Name an item you can get in Pokémon GO', 'Poké Ball~Pokeball|Great Ball|Ultra Ball|Razz Berry|Master Ball|Premier Ball|Potion|Revive|Lucky Egg|Incense|Lure Module|Star Piece|Egg Incubator|Raid Pass|Remote Raid Pass|Golden Razz Berry|Pinap Berry|Nanab Berry|Super Potion|Hyper Potion|Max Potion|Max Revive|Rare Candy|Rare Candy XL|Fast TM|Charged TM|Super Incubator|Sinnoh Stone|Unova Stone|Silver Pinap Berry|Premium Battle Pass|Elite Fast TM|Elite Charged TM|King’s Rock|Metal Coat|Dragon Scale|Up-Grade|Sun Stone|Glacial Lure Module|Mossy Lure Module|Magnetic Lure Module|Rainy Lure Module|Golden Lure Module|Mysterious Component|Rocket Radar|Super Rocket Radar|Poffin|Daily Adventure Incense|Sweet Apple|Tart Apple|Syrupy Apple|Max Mushrooms|Max Particles|Safari Ball|Mega Energy|Stardust|Candy|Candy XL'],
  ['go', 'Name a Pokémon GO team or team leader', 'Mystic~Team Mystic|Valor~Team Valor|Instinct~Team Instinct|Candela|Blanche|Spark'],
  ['go', 'Name a Pokémon GO character (not a Pokémon)', 'Professor Willow~Willow|Candela|Blanche|Spark|Giovanni|Team GO Rocket Grunt~Grunt~Rocket Grunt|Cliff|Arlo|Sierra|Rhi|Jessie|James|Professor Oak|Kai'],
  ['people', 'Name a Pokémon professor', 'Professor Oak~Oak|Elm|Birch|Rowan|Juniper|Sycamore|Kukui|Magnolia|Sada|Turo|Willow|Laventon|Burnet|Sonia|Cedric Juniper|Ivy|Cerise'],
  ['people', 'Name a Gym Leader from any game', 'Brock|Misty|Lt. Surge~Surge|Erika|Sabrina|Koga|Blaine|Giovanni|Whitney|Falkner|Bugsy|Morty|Chuck|Jasmine|Pryce|Clair|Roxanne|Brawly|Wattson|Flannery|Norman|Winona|Tate|Liza|Juan|Wallace|Roark|Gardenia|Maylene|Crasher Wake~Wake|Fantina|Byron|Candice|Volkner|Cilan|Chili|Cress|Lenora|Burgh|Elesa|Clay|Skyla|Brycen|Drayden|Iris|Viola|Grant|Korrina|Ramos|Clemont|Valerie|Olympia|Wulfric|Milo|Nessa|Kabu|Bea|Allister|Opal|Gordie|Melony|Piers|Raihan|Katy|Brassius|Iono|Kofu|Larry|Ryme|Tulip|Grusha|Janine|Blue|Cheren|Roxie|Marlon|Marnie|Bede'],
  ['people', 'Name a Pokémon League Champion (games or anime)', 'Ash~Ash Ketchum|Blue|Lance|Cynthia|Steven~Steven Stone|Wallace|Leon|Red|Alder|Iris|Diantha|Kukui~Professor Kukui|Geeta|Nemona|Mustard|Kieran|Hau'],
  ['people', "Name one of Ash's traveling companions in the anime", 'Misty|Brock|May|Max|Dawn|Iris|Cilan|Serena|Clemont|Bonnie|Goh|Tracey|Lillie|Lana|Mallow|Kiawe|Sophocles|Chloe'],
  ['people', 'Name a villain team in the Pokémon games', 'Team Rocket|Team Aqua|Team Magma|Team Galactic|Team Plasma|Team Flare|Team Skull|Aether Foundation|Team Yell|Team Star|Macro Cosmos|Team Snagem|Cipher|Team GO Rocket|Team Rainbow Rocket|Team Dim Sun'],
  ['people', 'Name a villain team boss', 'Giovanni|Archie|Maxie|Cyrus|Ghetsis|N|Lysandre|Guzma|Lusamine|Chairman Rose~Rose|Penny~Cassiopeia|Volo|Colress|Archer'],
  ['games', 'Name a main-series Pokémon game (one version is enough)', 'Red|Blue|Yellow|Gold|Silver|Crystal|Ruby|Sapphire|Emerald|FireRed~Fire Red|LeafGreen~Leaf Green|Diamond|Pearl|Platinum|HeartGold~Heart Gold|SoulSilver~Soul Silver|Black|White|Black 2|White 2|X|Y|Omega Ruby|Alpha Sapphire|Sun|Moon|Ultra Sun|Ultra Moon|Let’s Go Pikachu|Let’s Go Eevee|Sword|Shield|Brilliant Diamond|Shining Pearl|Legends: Arceus~Legends Arceus|Scarlet|Violet|Legends: Z-A~Legends ZA~Z-A|Green'],
  ['games', 'Name a Pokémon spin-off game', 'Pokémon GO|Pokémon Snap|New Pokémon Snap|Pokémon Stadium|Pokémon Unite|Mystery Dungeon|Detective Pikachu|Pokémon Sleep|Pokémon Masters EX|Pokémon Colosseum|Pokémon XD|Pokémon Ranger|Pokémon Pinball|Pokémon Puzzle League|Pokkén Tournament|Pokémon Café ReMix|Pokémon Conquest|Pokémon Trading Card Game|Pokémon TCG Pocket|PokéPark Wii|Pokémon Rumble|Pokémon Quest|Pokémon Shuffle|Hey You, Pikachu!|Pokémon Picross|Pokémon Dash|Pokémon Trozei|Pokémon Smile|Pokémon Battle Revolution|Pokémon Friends|Pokémon Champions'],
];

// move familiarity hints (stronger earlier)
const FAMOUS = 'Thunderbolt|Flamethrower|Hydro Pump|Surf|Earthquake|Psychic|Ice Beam|Hyper Beam|Solar Beam|Tackle|Quick Attack|Thunder|Fire Blast|Blizzard|Thunder Shock|Ember|Water Gun|Vine Whip|Razor Leaf|Bubble|Scratch|Growl|Tail Whip|Bite|Fly|Dig|Iron Tail|Volt Tackle|Shadow Ball|Dragon Claw|Aura Sphere|Close Combat|Bubble Beam|Splash|Thunder Punch|Fire Punch|Ice Punch|Mega Punch|Mega Kick|Hydro Cannon|Blast Burn|Frenzy Plant|Hyper Fang|Body Slam|Double Team|Agility|Hypnosis|Sing|Leech Seed|Poison Sting|String Shot|Gust|Wing Attack|Peck|Drill Peck|Rock Throw|Rock Slide|Stone Edge|Dragon Rage|Outrage|Dragon Pulse|Draco Meteor|Spore|Sleep Powder|Stun Spore|Poison Powder|Petal Dance|Flash Cannon|Iron Head|Metal Claw|Dark Pulse|Crunch|Night Slash|Moonblast|Play Rough|Dazzling Gleam|Fairy Wind|Sludge Bomb|Toxic|Acid|Smog|Low Kick|Karate Chop|Brick Break|Focus Blast|Waterfall|Aqua Tail|Scald|Leaf Blade|Energy Ball|Giga Drain|Air Slash|Brave Bird|Hurricane|Psybeam|Confusion|Future Sight|Shadow Claw|Lick|Night Shade|Bug Buzz|X-Scissor|Signal Beam|Earth Power|Mud-Slap|Mud Shot|Ice Shard|Powder Snow|Avalanche|Fire Fang|Ice Fang|Thunder Fang|Flare Blitz|Heat Wave|Overheat|Wild Charge|Discharge|Spark|Swift|Slam|Headbutt|Return|Facade|Protect|Rest'.split('|');

module.exports.build = function (csv) {
  const out = [];
  for (const [f, q, s] of sets) {
    const merged = s.split('|').map(it => { const al = it.split('~'); const m = /^(.+) (Ball|Stone)$/.exec(al[0]); if (m && al[0] !== 'Poké Ball') al.push(m[1]); const tm = /^Team (.+)$/.exec(al[0]); if (tm && q.includes('villain team')) al.push(tm[1]); return al; });
    out.push({ f, q, a: merged });
  }
  // moves by type & by word
  const moves = csv('moves'), mn = {};
  for (const r of csv('move_names')) if (r.local_language_id === '9') mn[r.move_id] = r.name;
  const TYP = ['', 'Normal', 'Fighting', 'Flying', 'Poison', 'Ground', 'Rock', 'Bug', 'Ghost', 'Steel', 'Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Ice', 'Dragon', 'Dark', 'Fairy'];
  const isZ = id => (id >= 622 && id <= 658) || (id >= 695 && id <= 703) || id === 719 || (id >= 723 && id <= 728);
  const M = moves.filter(m => +m.id < 10000 && !isZ(+m.id) && !/^(max|g-max)-/.test(m.identifier) && mn[m.id]).map(m => {
    const name = mn[m.id]; const fi = FAMOUS.indexOf(name);
    return { name, type: TYP[+m.type_id], gen: +m.generation_id, power: +m.power || 0, score: (fi >= 0 ? 200 - fi : 0) + (10 - m.generation_id) * 9 + (+m.power || 0) / 20 };
  });
  for (const t of TYP.slice(1)) {
    const a = M.filter(m => m.type === t).sort((x, y) => y.score - x.score).map(m => [m.name]);
    out.push({ f: 'moves', q: `Name ${/^[AEIOU]/.test(t) ? 'an' : 'a'} ${t}-type move`, a });
  }
  for (const w of ['Punch', 'Kick', 'Beam', 'Fang', 'Ball', 'Blast', 'Wave', 'Pulse', 'Claw', 'Slash', 'Wing', 'Storm', 'Dance', 'Bomb', 'Shot', 'Strike', 'Tail', 'Spin', 'Slam', 'Power', 'Wind', 'Drain', 'Bolt', 'Crash', 'Stone', 'Breath']) {
    const a = M.filter(m => new RegExp('\\b' + w + '\\b').test(m.name)).sort((x, y) => y.score - x.score).map(m => [m.name]);
    if (a.length >= 6) out.push({ f: 'moves', q: `Name a move with "${w}" in its name`, a });
  }
  out.push({ f: 'moves', q: 'Name a move with 150 or more base power', a: M.filter(m => m.power >= 150).sort((x, y) => y.score - x.score).map(m => [m.name]) });
  return out;
};
