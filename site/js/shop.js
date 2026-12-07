// ================= PEARLS, SHOP, STATS, ACHIEVEMENTS, SETTINGS =================
const DAY_CAP = 25;
const ITEMS = [
  // trainers (show on your Diver License, results and stats)
  { id: 't_swimmer', k: 'trainer', n: 'Swimmer', p: 0, ti: 0, d: 'Free. Ready for the open sea.' },
  { id: 't_swimmerf', k: 'trainer', n: 'Swimmer (F)', p: 0, ti: 1, d: 'Free. Ready for the open sea.' },
  { id: 't_fisher', k: 'trainer', n: 'Fisherman', p: 150, ti: 2, d: 'Old rod, endless patience.' },
  { id: 't_sailor', k: 'trainer', n: 'Sailor', p: 150, ti: 3, d: 'Knows every current.' },
  { id: 't_tuber', k: 'trainer', n: 'Tuber', p: 150, ti: 4, d: 'Floats along on an inner tube.' },
  { id: 't_ash', k: 'trainer', n: 'Ash (Kanto)', p: 900, ti: 5, d: 'Ash, as he looked in Kanto.' },
  { id: 't_ashj', k: 'trainer', n: 'Ash (Johto)', p: 900, ti: 6, d: 'Ash, as he looked in Johto.' },
  { id: 't_ashh', k: 'trainer', n: 'Ash (Hoenn)', p: 900, ti: 7, d: 'Ash, as he looked in Hoenn.' },
  { id: 't_ashs', k: 'trainer', n: 'Ash (Sinnoh)', p: 900, ti: 8, d: 'Ash, as he looked in Sinnoh.' },
  { id: 't_ashu', k: 'trainer', n: 'Ash (Unova)', p: 900, ti: 9, d: 'Ash, as he looked in Unova.' },
  { id: 't_ashk', k: 'trainer', n: 'Ash (Kalos)', p: 900, ti: 10, d: 'Ash, as he looked in Kalos.' },
  { id: 't_asha', k: 'trainer', n: 'Ash (Alola)', p: 900, ti: 11, d: 'Ash, as he looked in Alola.' },
  { id: 't_misty', k: 'trainer', n: 'Misty', p: 400, ti: 12, d: 'Dives alongside you.' },
  { id: 't_brock', k: 'trainer', n: 'Brock', p: 400, ti: 13, d: 'Dives alongside you.' },
  { id: 't_dawn', k: 'trainer', n: 'Dawn', p: 400, ti: 14, d: 'Dives alongside you.' },
  { id: 't_iris', k: 'trainer', n: 'Iris', p: 400, ti: 15, d: 'Dives alongside you.' },
  { id: 't_cilan', k: 'trainer', n: 'Cilan', p: 400, ti: 16, d: 'Dives alongside you.' },
  { id: 't_clemont', k: 'trainer', n: 'Clemont', p: 400, ti: 17, d: 'Dives alongside you.' },
  { id: 't_lillie', k: 'trainer', n: 'Lillie', p: 400, ti: 18, d: 'Dives alongside you.' },
  { id: 't_kiawe', k: 'trainer', n: 'Kiawe', p: 400, ti: 19, d: 'Dives alongside you.' },
  { id: 't_lana', k: 'trainer', n: 'Lana', p: 400, ti: 20, d: 'Dives alongside you.' },
  { id: 't_mallow', k: 'trainer', n: 'Mallow', p: 400, ti: 21, d: 'Dives alongside you.' },
  { id: 't_sophocles', k: 'trainer', n: 'Sophocles', p: 400, ti: 22, d: 'Dives alongside you.' },
  { id: 't_gladion', k: 'trainer', n: 'Gladion', p: 400, ti: 23, d: 'Dives alongside you.' },
  { id: 't_red', k: 'trainer', n: 'Red', p: 900, ti: 24, d: 'Dives alongside you.' },
  { id: 't_blue', k: 'trainer', n: 'Blue', p: 400, ti: 25, d: 'Dives alongside you.' },
  { id: 't_lyra', k: 'trainer', n: 'Lyra', p: 400, ti: 26, d: 'Dives alongside you.' },
  { id: 't_ethan', k: 'trainer', n: 'Ethan', p: 400, ti: 27, d: 'Dives alongside you.' },
  { id: 't_lucas', k: 'trainer', n: 'Lucas', p: 400, ti: 28, d: 'Dives alongside you.' },
  { id: 't_hilda', k: 'trainer', n: 'Hilda', p: 400, ti: 29, d: 'Dives alongside you.' },
  { id: 't_hilbert', k: 'trainer', n: 'Hilbert', p: 400, ti: 30, d: 'Dives alongside you.' },
  { id: 't_cynthia', k: 'trainer', n: 'Cynthia', p: 900, ti: 31, d: 'Dives alongside you.' },
  { id: 't_n', k: 'trainer', n: 'N', p: 900, ti: 32, d: 'Dives alongside you.' },
  { id: 't_rocket', k: 'trainer', n: 'Team Rocket', p: -1, ti: 33, d: 'Prepare for trouble…', secret: 'Only Pelipper knows where this one is.' },
  { id: 't_may', k: 'trainer', n: 'May', p: 400, ti: 34, d: 'Dives alongside you.' },
  // skins
  { id: 'classic', k: 'skin', n: 'Kanto Classic', p: 0, d: 'Sunny Kanto coast, lighthouse and all.' },
  { id: 'alola', k: 'skin', n: 'Alola Reef', p: 150, d: 'Turquoise shallows and a brighter sun.' },
  { id: 'primordial', k: 'skin', n: 'Primordial Sea', p: -1, d: 'Endless rain over a sea that never calms.', secret: 'Wake the giant at the bottom of the intro.' },
  { id: 'desolate', k: 'skin', n: 'Desolate Land', p: -1, d: 'A blazing sun over a boiling sea.', secret: 'The land answers once the sea is calmed.' },
  { id: 'whirl', k: 'skin', n: 'Whirl Islands', p: -1, d: 'A storm sea spinning around silver whirlpools.', secret: 'Beat what rises from the whirlpool.' },
  { id: 'starfall', k: 'skin', n: 'Starfall Sea', p: -1, d: 'A night ocean where wishes fall like snow.', secret: 'A wish could make it yours.' },
  { id: 'newmoon', k: 'skin', n: 'New Moon', p: -1, d: 'A moonless sea where red eyes watch from the dark.', secret: 'Wake up from the nightmare after midnight.' },
  { id: 'skypillar', k: 'skin', n: 'Sky Pillar', p: -1, d: 'The ozone layer glows green above you.', secret: 'Look up when sea and land are both at peace.' },
  { id: 'sunset', k: 'skin', n: 'Sunset Surface', p: 150, d: 'Golden hour over the waves.' },
  { id: 'storm', k: 'skin', n: 'Galar Storm Sea', p: 400, d: 'Grey swell, rain and lightning.' },
  { id: 'aurora', k: 'skin', n: 'Aurora Night', p: 400, d: 'Stars and northern lights above a dark sea.' },
  { id: 'ghost', k: 'skin', n: 'Ghost-Ship Abyss', p: 400, d: 'An eerie green glow haunts the deep.' },
  { id: 'crystal', k: 'skin', n: 'Crystal Depths', p: 900, d: 'Violet water and glowing crystal shards.' },
  { id: 'shiny', k: 'skin', n: 'Shiny Sea', p: 900, d: 'The whole ocean, but shiny.' },
  // divers
  { id: 'a129', k: 'avatar', n: 'Magikarp', p: 0, mon: 129, d: 'Classic. Evolves on a perfect dive.' },
  { id: 'a746', k: 'avatar', n: 'Wishiwashi', p: 150, mon: 746, d: 'Small fish, big dreams.' },
  { id: 'a370', k: 'avatar', n: 'Luvdisc', p: 150, mon: 370, d: 'Dives with a lot of heart.' },
  { id: 'a54', k: 'avatar', n: 'Psyduck', p: 150, mon: 54, d: 'Has no idea where it is going.' },
  { id: 'a7', k: 'avatar', n: 'Squirtle', p: 400, mon: 7, d: 'The Squirtle Squad goes deep.' },
  { id: 'a393', k: 'avatar', n: 'Piplup', p: 400, mon: 393, d: 'Too proud to admit it is cold.' },
  { id: 'a728', k: 'avatar', n: 'Popplio', p: 400, mon: 728, d: 'Blows bubbles on the way down.' },
  { id: 'a320', k: 'avatar', n: 'Wailmer', p: 400, mon: 320, d: 'Round, buoyant, determined.' },
  { id: 'a226', k: 'avatar', n: 'Mantine', p: 400, mon: 226, d: 'Glides through every zone.' },
  { id: 'a131', k: 'avatar', n: 'Lapras', p: 900, mon: 131, d: 'The legendary ferry of the deep.' },
  { id: 'a977', k: 'avatar', n: 'Dondozo', p: 900, mon: 977, d: 'Swallows the trench whole.' },
  { id: 'gold129', k: 'avatar', n: 'Golden Magikarp', p: 900, mon: 129, gold: 1, d: 'Shimmers all the way down.' },
  // party Pokémon (who you bring to Qwilfish Party)
  { id: 'p129', k: 'partner', n: 'Magikarp', p: 0, mon: 129, d: 'Splashes with total confidence.' },
  { id: 'p54', k: 'partner', n: 'Psyduck', p: 0, mon: 54, d: 'Has a headache. Still showed up.' },
  { id: 'p79', k: 'partner', n: 'Slowpoke', p: 0, mon: 79, d: 'Will notice the Qwilfish eventually.' },
  { id: 'p7', k: 'partner', n: 'Squirtle', p: 60, mon: 7, d: 'Shell-ready for stings.' },
  { id: 'p393', k: 'partner', n: 'Piplup', p: 60, mon: 393, d: 'Too proud to flinch.' },
  { id: 'p158', k: 'partner', n: 'Totodile', p: 60, mon: 158, d: 'Chomps at anything that swims by.' },
  { id: 'p258', k: 'partner', n: 'Mudkip', p: 60, mon: 258, d: 'Senses the pop coming.' },
  { id: 'p656', k: 'partner', n: 'Froakie', p: 60, mon: 656, d: 'Bubbles out of trouble.' },
  { id: 'p728', k: 'partner', n: 'Popplio', p: 60, mon: 728, d: 'Bounces stings right back.' },
  { id: 'p816', k: 'partner', n: 'Sobble', p: 60, mon: 816, d: 'Cries, but never gives up.' },
  { id: 'p912', k: 'partner', n: 'Quaxly', p: 60, mon: 912, d: 'Hair stays perfect under pressure.' },
  { id: 'p194', k: 'partner', n: 'Wooper', p: 60, mon: 194, d: 'Unbothered. Truly.' },
  { id: 'p183', k: 'partner', n: 'Marill', p: 60, mon: 183, d: 'Floats no matter what.' },
  { id: 'p222', k: 'partner', n: 'Corsola', p: 60, mon: 222, d: 'Brought its own reef.' },
  { id: 'p223', k: 'partner', n: 'Remoraid', p: 60, mon: 223, d: 'Spits water at the Qwilfish. Rude.' },
  { id: 'p170', k: 'partner', n: 'Chinchou', p: 60, mon: 170, d: 'Lights up the abyss.' },
  { id: 'p4', k: 'partner', n: 'Charmander', p: 60, mon: 4, d: 'Nervous about all this water.' },
  { id: 'p152', k: 'partner', n: 'Chikorita', p: 60, mon: 152, d: 'Waves its leaf for luck.' },
  { id: 'p132', k: 'partner', n: 'Ditto', p: -1, mon: 132, d: 'It was pretending to be someone else. You noticed.', secret: 'One of the swimmers on the home screen looks… off.' },
  { id: 'p172', k: 'partner', n: 'Pichu', p: 60, mon: 172, d: 'Tiny, sparky, fearless.' },
  { id: 'p175', k: 'partner', n: 'Togepi', p: 60, mon: 175, d: 'Full of good luck.' },
  { id: 'p116', k: 'partner', n: 'Horsea', p: 60, mon: 116, d: 'Sniper of the shallows.' },
  { id: 'p120', k: 'partner', n: 'Staryu', p: 60, mon: 120, d: 'Its core glows at night.' },
  { id: 'p278', k: 'partner', n: 'Wingull', p: 60, mon: 278, d: 'Skims the waves all day.' },
  { id: 'p363', k: 'partner', n: 'Spheal', p: 60, mon: 363, d: 'Rolls everywhere. Everywhere.' },
  { id: 'p370', k: 'partner', n: 'Luvdisc', p: 60, mon: 370, d: 'Pure love, zero battle stats.' },
  { id: 'p960', k: 'partner', n: 'Wiglett', p: 60, mon: 960, d: 'Not a Diglett. Do not ask.' },
  { id: 'p963', k: 'partner', n: 'Finizen', p: 60, mon: 963, d: 'Wants to be a hero someday.' },
  { id: 'p906', k: 'partner', n: 'Sprigatito', p: 60, mon: 906, d: 'Smells like sunshine.' },
  { id: 'p909', k: 'partner', n: 'Fuecoco', p: 60, mon: 909, d: 'Will eat your pearls.' },
  { id: 'p25', k: 'partner', n: 'Pikachu', p: 150, mon: 25, d: 'The face of every party.' },
  { id: 'p133', k: 'partner', n: 'Eevee', p: 150, mon: 133, d: 'Could evolve into anything. Even a winner.' },
  { id: 'p143', k: 'partner', n: 'Snorlax', p: 150, mon: 143, d: 'Sleeps through the swelling.' },
  { id: 'p131', k: 'partner', n: 'Lapras', p: 150, mon: 131, d: 'Ferries friends across the trench.' },
  { id: 'p134', k: 'partner', n: 'Vaporeon', p: 150, mon: 134, d: 'Melts into the water to dodge.' },
  { id: 'p94', k: 'partner', n: 'Gengar', p: 150, mon: 94, d: 'Grins as the fuse burns.' },
  { id: 'p448', k: 'partner', n: 'Lucario', p: 150, mon: 448, d: 'Reads the aura of the Qwilfish.' },
  { id: 'p778', k: 'partner', n: 'Mimikyu', p: 150, mon: 778, d: 'Its disguise takes the first sting.' },
  { id: 'p321', k: 'partner', n: 'Wailord', p: 150, mon: 321, d: 'Too big to sweep away. Probably.' },
  { id: 'p149', k: 'partner', n: 'Dragonite', p: 150, mon: 149, d: 'Delivers answers at top speed.' },
  { id: 'p226', k: 'partner', n: 'Mantine', p: 150, mon: 226, d: 'Glides over the whirlpool.' },
  { id: 'p230', k: 'partner', n: 'Kingdra', p: 150, mon: 230, d: 'Born in the whirlpools.' },
  { id: 'p186', k: 'partner', n: 'Politoed', p: 150, mon: 186, d: 'Leads the cheering.' },
  { id: 'p197', k: 'partner', n: 'Umbreon', p: 150, mon: 197, d: 'Glows when the fish is near.' },
  { id: 'p700', k: 'partner', n: 'Sylveon', p: 150, mon: 700, d: 'Ribbons calm every panic.' },
  { id: 'p447', k: 'partner', n: 'Riolu', p: 150, mon: 447, d: 'Senses the pop coming.' },
  { id: 'p282', k: 'partner', n: 'Gardevoir', p: 150, mon: 282, d: 'Guards its trainer with its life.' },
  { id: 'p479', k: 'partner', n: 'Rotom', p: 150, mon: 479, d: 'Lives in your Pokédex now.' },
  { id: 'p571', k: 'partner', n: 'Zoroark', p: 150, mon: 571, d: 'Is this really your partner?' },
  { id: 'p849', k: 'partner', n: 'Toxtricity', p: 150, mon: 849, d: 'Plays bass in the abyss.' },
  { id: 'p823', k: 'partner', n: 'Corviknight', p: 150, mon: 823, d: 'Flies you home after a dive.' },
  { id: 'p978', k: 'partner', n: 'Tatsugiri', p: 150, mon: 978, d: 'Small, smug, in charge.' },
  { id: 'p781', k: 'partner', n: 'Dhelmise', p: 150, mon: 781, d: 'A sunken anchor with an attitude.' },
  { id: 'p693', k: 'partner', n: 'Clawitzer', p: 150, mon: 693, d: 'Pressure-blasts the Qwilfish away.' },
  { id: 'p959', k: 'partner', n: 'Tinkaton', p: 150, mon: 959, d: 'Brings a very large hammer.' },
  { id: 'p937', k: 'partner', n: 'Ceruledge', p: 150, mon: 937, d: 'Blue flames that never go out.' },
  { id: 'p130', k: 'partner', n: 'Gyarados', p: 400, mon: 130, d: 'Rage-answers in record time.' },
  { id: 'p350', k: 'partner', n: 'Milotic', p: 400, mon: 350, d: 'The calmest diver in the ring.' },
  { id: 'p658', k: 'partner', n: 'Greninja', p: 400, mon: 658, d: 'Already passed it before you blinked.' },
  { id: 'p445', k: 'partner', n: 'Garchomp', p: 400, mon: 445, d: 'Land shark, sea shark, any shark.' },
  { id: 'p319', k: 'partner', n: 'Sharpedo', p: 400, mon: 319, d: 'Smells fear from the trench.' },
  { id: 'p977', k: 'partner', n: 'Dondozo', p: 400, mon: 977, d: 'Swallows the pressure whole.' },
  { id: 'p6', k: 'partner', n: 'Charizard', p: 400, mon: 6, d: 'Somehow still on fire down here.' },
  { id: 'p248', k: 'partner', n: 'Tyranitar', p: 400, mon: 248, d: 'Unbothered by spikes.' },
  { id: 'p359', k: 'partner', n: 'Absol', p: 400, mon: 359, d: 'Appears right before disaster.' },
  { id: 'p904', k: 'partner', n: 'Overqwil', p: 400, mon: 904, d: 'The Qwilfish all grown up.' },
  { id: 'p376', k: 'partner', n: 'Metagross', p: 400, mon: 376, d: 'Four brains, zero wrong answers.' },
  { id: 'p373', k: 'partner', n: 'Salamence', p: 400, mon: 373, d: 'Finally learned to fly.' },
  { id: 'p635', k: 'partner', n: 'Hydreigon', p: 400, mon: 635, d: 'Three heads, all hungry.' },
  { id: 'p637', k: 'partner', n: 'Volcarona', p: 400, mon: 637, d: 'A sun in the deep.' },
  { id: 'p887', k: 'partner', n: 'Dragapult', p: 400, mon: 887, d: 'Launches its friends at the fish.' },
  { id: 'p1000', k: 'partner', n: 'Gholdengo', p: 400, mon: 1000, d: 'Made of 1,000 coins. Pearls next?' },
  { id: 'p983', k: 'partner', n: 'Kingambit', p: 400, mon: 983, d: 'Leads every party.' },
  { id: 'p681', k: 'partner', n: 'Aegislash', p: 400, mon: 681, d: 'Shield up, sword out.' },
  { id: 'p249', k: 'partner', n: 'Lugia', p: -1, mon: 249, d: 'Beaten in the eye of the whirlpool. It calms the sea with a flap.', secret: 'Look up at the moon during a ride on Lapras.' },
  { id: 'p150', k: 'partner', n: 'Mewtwo', p: 900, mon: 150, d: 'Psychic. Knows when it will pop.' },
  { id: 'p151', k: 'partner', n: 'Mew', p: 900, mon: 151, d: 'Rare as a One in a Pokrillion.' },
  { id: 'p487', k: 'partner', n: 'Giratina', p: 900, mon: 487, d: 'Watches from the Distortion World.' },
  { id: 'p483', k: 'partner', n: 'Dialga', p: 900, mon: 483, d: 'Bends time for one more answer.' },
  { id: 'p385', k: 'partner', n: 'Jirachi', p: -1, mon: 385, d: 'You wished for it, and it came true.', secret: 'Wish on the right shooting star.' },
  { id: 'p251', k: 'partner', n: 'Celebi', p: 900, mon: 251, d: 'Visits from the future.' },
  { id: 'p494', k: 'partner', n: 'Victini', p: 900, mon: 494, d: 'Every party is a victory.' },
  { id: 'p888', k: 'partner', n: 'Zacian', p: 900, mon: 888, d: 'The legendary hero of Galar.' },
  { id: 'p890', k: 'partner', n: 'Eternatus', p: 900, mon: 890, d: 'Too big for any Poké Ball. Almost.' },
  { id: 'p1007', k: 'partner', n: 'Koraidon', p: 900, mon: 1007, d: 'Rides into battle.' },
  { id: 'p1008', k: 'partner', n: 'Miraidon', p: 900, mon: 1008, d: 'Drives into battle.' },
  { id: 'p245', k: 'partner', n: 'Suicune', p: 900, mon: 245, d: 'Purifies the water with a step.' },
  { id: 'p484', k: 'partner', n: 'Palkia', p: 900, mon: 484, d: 'Bends space around the abyss.' },
  { id: 'p490', k: 'partner', n: 'Manaphy', p: -1, mon: 490, d: 'Hatched from the egg you found in the hadal zone.', secret: 'Something is sleeping in the hadal zone (6,000 m).' },
  { id: 'p382', k: 'partner', n: 'Kyogre', p: -1, mon: 382, d: 'Defeated in its own world. Now it swims with you.', secret: 'It sleeps where the intro ends.' },
  { id: 'p383', k: 'partner', n: 'Groudon', p: -1, mon: 383, d: 'Defeated in its own world. Now it swims with you.', secret: 'It waits beneath the island.' },
  { id: 'p384', k: 'partner', n: 'Rayquaza', p: -1, mon: 384, d: 'Defeated in its own world. Now it swims with you.', secret: 'It flies over the sea when all is calm.' },
  { id: 'p746', k: 'partner', n: 'Wishiwashi', p: -1, mon: 746, d: 'Small alone. Huge together. Now it schools with you.', secret: 'Bother the tiniest fish on the home screen.' },
  { id: 'p225', k: 'partner', n: 'Delibird', p: -1, mon: 225, d: 'Delivered itself as your present.', secret: 'Only around Christmas.' },
  { id: 'p386', k: 'partner', n: 'Deoxys', p: -1, mon: 386, d: 'It fell from space and lost a naming contest to you.', secret: 'Tap a falling star before it hits the sea.' },
  { id: 'p720', k: 'partner', n: 'Hoopa', p: -1, mon: 720, d: 'You caught it through all five rings. Now it pranks other people.', secret: 'Something mischievous steals partners.' },
  { id: 'p491', k: 'partner', n: 'Darkrai', p: -1, mon: 491, d: 'You beat it inside its own nightmare. Now it follows you.', secret: 'It only drifts through the sea after midnight.' },
  { id: 'p493', k: 'partner', n: 'Arceus', p: -1, mon: 493, d: 'The Original One walks with you.', secret: 'Where the lighthouse points, the Original One waits.' },
  // trails
  { id: 'classic', k: 'trail', n: 'Bubbles', p: 0, d: 'Plain old bubbles.' },
  { id: 'hearts', k: 'trail', n: 'Luvdisc hearts', p: 150, d: 'Leave a trail of hearts.' },
  { id: 'snow', k: 'trail', n: 'Snowflakes', p: 150, d: 'Cold water, cool look.' },
  { id: 'sparks', k: 'trail', n: 'Chinchou sparks', p: 150, d: 'Little glowing sparks.' },
  { id: 'pearls', k: 'trail', n: 'Pearl string', p: 400, d: 'Show off your savings.' },
  { id: 'ink', k: 'trail', n: 'Octillery ink', p: 400, d: 'Mysterious and messy.' },
  // balls
  { id: 'poke', k: 'ball', n: 'Poké Ball', p: 0, d: 'The original.' },
  { id: 'great', k: 'ball', n: 'Great Ball', p: 150, d: 'A little more style.' },
  { id: 'ultra', k: 'ball', n: 'Ultra Ball', p: 400, d: 'Black and gold.' },
  { id: 'dive', k: 'ball', n: 'Dive Ball', p: 400, d: 'Made for the deep.' },
  { id: 'luxury', k: 'ball', n: 'Luxury Ball', p: 900, d: 'Pure flex.' },
];
const KINDS = [['skin', 'Oceans'], ['avatar', 'Divers'], ['partner', 'Partners'], ['trainer', 'Trainers'], ['trail', 'Trails'], ['ball', 'Balls']];
const DEF_EQ = { skin: 'classic', avatar: 'a129', partner: 'p129', trail: 'classic', ball: 'poke', trainer: 't_swimmer' };
// trainer sprites (trainers.png, 80×80 cells, 8 per row) from the Smogon sprite project
const trHTML = (ti, s = 80) => `<i class="trspr" style="width:${s}px;height:${s}px;background-size:${640 * s / 80}px ${400 * s / 80}px;background-position:-${(ti % 8) * s}px -${Math.floor(ti / 8) * s}px"></i>`;
const myTrainer = () => { try { return itemOf('trainer', Shop.equipped('trainer')) || itemOf('trainer', 't_swimmer'); } catch (e) { return null; } };
const itemOf = (k, id) => ITEMS.find(i => i.k === k && i.id === id);

const Shop = {
  st() { const s = store.get(); s.shop = s.shop || { owned: [], eq: { ...DEF_EQ } }; s.pearls = s.pearls || 0; return s; },
  get pearls() { return this.st().pearls; },
  unlockSecret(k, id) { // easter eggs hand these out
    const s = this.st(), key = k + ':' + id; if (s.shop.owned.includes(key)) return false; s.shop.owned.push(key); store.set(s);
    const it = itemOf(k, id); if (it) setTimeout(() => toast(`✨ Secret partner unlocked: ${it.n}! Equip it in the Pearl Shop.`, 5200), 600); return true;
  },
  owned(k, id) { const it = itemOf(k, id); return it && (it.p === 0 || this.st().shop.owned.includes(k + ':' + id)); },
  equipped(k) { return this.st().shop.eq[k] || DEF_EQ[k]; },
  applyLook() {
    const eq = this.st().shop.eq, av = itemOf('avatar', eq.avatar || 'a129') || itemOf('avatar', 'a129');
    Scene.setSkin(eq.skin || 'classic'); Scene.setLook({ avatar: av.mon, gold: !!av.gold, trail: eq.trail || 'classic' });
    document.documentElement.dataset.skin = eq.skin || 'classic';
  },
  grant(n, why) { // respects the daily cap
    const s = this.st(), day = todayKey(); s.earn = s.earn && s.earn.day === day ? s.earn : { day, n: 0 };
    const mult = typeof Flags !== 'undefined' ? Flags.pearlMult : 1, cap = Math.round(DAY_CAP * Math.max(1, mult)); n = Math.round(n * mult);
    const give = Math.max(0, Math.min(n, cap - s.earn.n)); s.earn.n += give; s.pearls += give; store.set(s); this.hud();
    if (mult !== 1) why += ` · ${mult}× pearls`;
    return { n: give, capped: give < n, note: give < n ? `${why} · daily cap of ${cap} reached` : why };
  },
  award(G) {
    if (G.relaxed) return null;
    const gems = G.res.filter(r => r.t === 5).length;
    if (G.mode === 'daily') {
      const streak = Stats.streak();
      const n = 5 + Math.floor(G.score / 100) + gems * 3 + Math.min(5, Math.max(0, streak - 1));
      return this.grant(n, `daily dive 5 · depth ${Math.floor(G.score / 100)} · gems ${gems * 3}${streak > 1 ? ` · streak ${Math.min(5, streak - 1)}` : ''}`);
    }
    if (G.mode === 'archive') return null;
    const n = Math.min(4, Math.floor(G.score / 150) + gems);
    return n ? this.grant(n, 'bonus dives give a little (max 4)') : { n: 0, note: 'score 150+ or find a gem to earn pearls' };
  },
  buy(k, id) {
    const it0 = itemOf(k, id); if (!it0 || it0.secret || it0.p < 0) return;
    const it = itemOf(k, id), s = this.st(); if (!it || this.owned(k, id)) return;
    if (s.pearls < it.p) { toast(`You need ${it.p - s.pearls} more pearls.`); return; }
    s.pearls -= it.p; s.shop.owned.push(k + ':' + id); s.shop.eq[k] = id; store.set(s);
    SFX.tier(4); buzz(20); Stats.unlock('shopper'); this.applyLook(); this.hud(); this.render(k);
    toast(`${it.n} unlocked and equipped!`);
  },
  equip(k, id) { const s = this.st(); if (!this.owned(k, id)) return; s.shop.eq[k] = id; store.set(s); this.applyLook(); this.render(k); },
  hud() { const el = $('#pearlHud'); if (el) el.textContent = fmt(this.pearls); },
  open(tab = 'skin') {
    if (typeof Flags !== 'undefined' && Flags.blocked('shop')) return;
    openModal(`<button class="close">CLOSE ✕</button><h2>Pearl shop</h2>
      <p class="msub">Earn pearls by diving: the Daily Dive pays best (up to ${DAY_CAP} a day). Cosmetic only, no real money, ever.</p>
      <div class="wallet"><i class="pearl"></i><b id="walletN">${fmt(this.pearls)}</b><span>pearls · earned today ${(this.st().earn && this.st().earn.day === todayKey() ? this.st().earn.n : 0)}/${DAY_CAP}</span></div>
      <div class="tabs">${KINDS.map(([k, n]) => `<button class="tab" data-tab="${k}">${n}</button>`).join('')}</div><div id="shopGrid"></div>`);
    $('#mBody').addEventListener('click', e => {
      const tb = e.target.closest('[data-tab]'); if (tb) this.render(tb.dataset.tab);
      const b = e.target.closest('[data-item]'); if (b) { const [k, id] = b.dataset.item.split(':'); this.owned(k, id) ? this.equip(k, id) : this.buy(k, id); }
    });
    this.render(tab);
  },
  render(k) {
    const g = $('#shopGrid'); if (!g) return; const eq = this.equipped(k);
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === k));
    $('#walletN') && ($('#walletN').textContent = fmt(this.pearls));
    g.innerHTML = `<div class="shopgrid">${ITEMS.filter(i => i.k === k).map(i => {
      const own = this.owned(k, i.id), on = eq === i.id;
      if (i.secret && !own) return `<div class="item secret"><span class="partnerprev">${k === 'skin' ? `<img class="skinprev silh" src="${skinPix(i.id)}" alt="">` : k === 'trainer' ? `<span class="silh">${trHTML(i.ti, 64)}</span>` : typeof PixSpr !== 'undefined' && atlas.naturalWidth ? PixSpr.img(i.mon, 'pprev silh') : ''}</span><b>???</b><small>Secret ${k === "trainer" ? "trainer" : k === "skin" ? "ocean" : "partner"}. ${esc(i.secret)}</small><em>Locked</em></div>`;
      const prev = k === 'skin' ? `<img class="skinprev" src="${skinPix(i.id)}" alt="">`
        : k === 'avatar' ? `<span class="${i.gold ? 'goldspr' : ''}">${sprHTML(i.mon, 56)}</span>` : k === 'trainer' ? trHTML(i.ti, 64) : k === 'partner' ? `<span class="partnerprev">${typeof PixSpr !== 'undefined' && atlas.naturalWidth ? PixSpr.img(i.mon, 'pprev') : sprHTML(i.mon, 64)}</span>` : k === 'ball' ? `<i class="ball ${i.id}" style="width:38px;height:38px;margin:9px"></i>` : `<i class="trailprev t-${i.id}"></i>`;
      return `<button class="item${on ? ' on' : ''}" data-item="${k}:${i.id}">${prev}<b>${esc(i.n)}</b><small>${esc(i.d)}</small><em>${on ? 'Equipped' : own ? 'Equip' : `<i class="pearl sm"></i>${i.p}`}</em></button>`;
    }).join('')}</div>`;
  },
};

const ACH = [
  ['first', 'First Splash', 'Finish your first dive.'], ['reef', 'Reef Rookie', 'Score 151+ in one dive.'], ['twilight', 'Twilight Diver', 'Score 300+ in one dive.'],
  ['abyss', 'Abyssal Ace', 'Score 450+ in one dive.'], ['trench', "Kyogre's Alarm Clock", 'Score a perfect 700.'], ['nomiss', 'None Got Away', 'Answer all 7 prompts in a dive.'],
  ['gem1', 'Gem Hunter', 'Find a One in a Pokrillion gem.'], ['gem10', 'Master Ball Hands', 'Find 10 gems in total.'], ['deep25', 'Deep Cut Diver', 'Give 25 Huntail-tier answers.'],
  ['streak3', 'Three-Day Current', 'Play the Daily Dive 3 days in a row.'], ['streak7', 'Week-Long Tide', 'Play the Daily Dive 7 days in a row.'], ['daily10', 'Regular Diver', 'Finish 10 Daily Dives.'],
  ['shiny', 'Shiny Luck', 'Dive as a 1-in-512 shiny diver.'], ['party', 'Last Fish Floating', 'Win a Qwilfish Party.'], ['duel', 'Score Settler', 'Win a Score Battle.'],
  ['dex50', 'Dex Explorer', 'Open 50 Pokédex entries.'], ['shopper', 'Fashion Diver', 'Buy something in the Pearl shop.'],
  ['shinyfish', 'Sparkle Spotter', 'Catch a shiny swimmer in the ocean.'], ['shiny10', 'Shiny Hunter', 'Catch 10 shiny swimmers.'], ['abyssday', 'Sunday Abyss', 'Finish a Sunday Abyss Dive.'], ['named', 'That Name Is Mine', 'Claim your diver name.'],
  ['regional', 'Regional Expert', 'Answer with a regional form (Alolan, Galarian, Hisuian or Paldean).'], ['regional10', 'World Traveler', 'Give 10 regional-form answers.'],
  ['streak30', 'Monthly Tide', 'Play the Daily Dive 30 days in a row.'], ['archive5', 'Time Diver', 'Replay 5 dives from the Archive.'], ['pelipper', 'Pelipper Post', 'Open a Mystery Gift code.'],
  ['legend1', 'Legend Tamer', 'Beat a legendary battle.'], ['allforms', 'Shape Shifter', 'Answer with a regional form, a Mega and another form in one dive.']
];
const Stats = {
  st() { const s = store.get(); s.stats = Object.assign({ dives: 0, gems: 0 }, s.stats || {}); if (!Array.isArray(s.stats.tiers) || s.stats.tiers.length < 7) s.stats.tiers = [0, 0, 0, 0, 0, 0, 0]; s.ach = s.ach || {}; return s; },
  streak() { const d = store.get().daily || {}, saves = store.get().streakSaves || []; let n = 0; const day = new Date(); for (let i = 0; i < 400; i++) { const x = new Date(day); x.setDate(day.getDate() - i); const k = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; if (d[k] || saves.includes(k)) n++; else if (i > 0) break; } return n; },
  unlock(id) { const s = this.st(); if (s.ach[id]) return null; s.ach[id] = todayKey(); store.set(s); const a = ACH.find(x => x[0] === id); if (a && !G?.done) toast(`🏅 ${a[1]} unlocked!`); return a ? { n: a[1], d: a[2] } : null; },
  record(G) {
    if (G.relaxed) return [];
    const s = this.st(); s.stats.dives++; G.res.forEach(r => { s.stats.tiers[r.t < 0 ? 6 : r.t]++; if (r.t === 5) s.stats.gems++; }); store.set(s);
    const got = [], u = id => { const a = this.unlock(id); if (a) got.push(a); };
    u('first'); if (G.score >= 151) u('reef'); if (G.score >= 300) u('twilight'); if (G.score >= 450) u('abyss'); if (G.score >= 700) u('trench');
    if (G.res.every(r => r.t >= 0)) u('nomiss'); if (G.res.some(r => r.t === 5)) u('gem1'); if (s.stats.gems >= 10) u('gem10'); if (s.stats.tiers[4] >= 25) u('deep25');
    if (G.mode === 'daily') { const k = this.streak(); if (k >= 3) u('streak3'); if (k >= 7) u('streak7'); if (Object.keys(store.get().daily || {}).length >= 10) u('daily10'); }
    if (G.shiny) u('shiny');
    if (G.meta && G.meta.plan && G.meta.plan.kind === 'abyss') u('abyssday');
    const kinds = G.res.map(r => r.id && MON[r.id] && MON[r.id].k).filter(Boolean), nReg = kinds.filter(k => k === 'r').length;
    if (nReg) { const s2 = this.st(); s2.stats.regional = (s2.stats.regional || 0) + nReg; store.set(s2); u('regional'); if (s2.stats.regional >= 10) u('regional10'); }
    if (kinds.includes('r') && kinds.includes('m') && kinds.some(k => k === 'o' || k === 'b')) u('allforms');
    if (G.mode === 'daily' && this.streak() >= 30) u('streak30');
    if (G.mode === 'archive') { const s2 = this.st(); s2.stats.archive = (s2.stats.archive || 0) + 1; store.set(s2); if (s2.stats.archive >= 5) u('archive5'); }
    return got;
  },
  open() {
    const s = this.st(), d = s.daily || {}, tt = s.stats.tiers, tot = tt.reduce((a, b) => a + b, 0) || 1;
    const last = Object.entries(d).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(-14);
    const tierRows = [5, 4, 3, 2, 1, 0, 6].map(t => { const n = tt[t], lab = t === 6 ? 'Missed' : TIERS[t].n, col = t === 6 ? 'var(--dim)' : TIERS[t].c; return `<div class="bar"><span>${esc(lab)}</span><i style="width:${Math.max(2, n / tot * 100)}%;background:${col}"></i><b>${n}</b></div>`; }).join('');
    openModal(`<button class="close">CLOSE ✕</button><h2>Your dive log</h2>
      <div class="statgrid"><div><b>${this.streak()}</b>day streak</div><div><b>${fmt(s.best || 0)}</b>best score</div><div><b>${s.stats.dives}</b>dives</div><div><b>${s.stats.gems}</b>gems found</div></div>
      <h3 class="mh">Answers by tier</h3>${tierRows}
      <h3 class="mh">Last ${last.length || 0} daily dives</h3>
      <div class="hist">${last.length ? last.map(([k, v]) => `<i title="${k}: ${v.score}" style="height:${Math.max(4, v.score / 7)}%"><span>${v.score}</span></i>`).join('') : '<p class="msub">Play a Daily Dive to start your chart.</p>'}</div>
      <h3 class="mh">Badges · ${Object.keys(s.ach).length}/${ACH.length}</h3>
      <div class="achgrid">${ACH.map(([id, n, dd]) => `<div class="${s.ach[id] ? 'got' : ''}"><b>${s.ach[id] ? '🏅' : '🔒'} ${esc(n)}</b><small>${esc(dd)}</small></div>`).join('')}</div>`);
  },
};

// ---------- download / load this device's save (pearls, partners, stats, easter eggs) ----------
const SaveFile = {
  download(tag = 'save') {
    const data = store.get(), blob = new Blob([JSON.stringify({ pokrillion: 'save', v: 1, t: Date.now(), name: myName(), data }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `pokrillion-${tag}-${myName()}-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast('💾 Save downloaded. Keep the file somewhere safe.', 3600);
  },
  async load(file) {
    let j; try { j = JSON.parse(await file.text()); } catch (e) { return toast("That file isn't a Pokrillion save."); }
    if (!j || j.pokrillion !== 'save' || !j.data || typeof j.data !== 'object') return toast("That file isn't a Pokrillion save.");
    const d = j.data, sum = `${fmt(d.pearls || 0)} pearls, ${((d.shop && d.shop.owned) || []).length} items, saved ${new Date(j.t || 0).toLocaleDateString()}`;
    if (!(await ask(`Load this save? (${sum}) It replaces everything on this device right now.`, { ok: 'Load save', danger: true }))) return;
    store.set(d); toast('Save loaded. Restarting…', 1500); setTimeout(() => location.reload(), 900);
  },
};
function settingsModal() {
  const st = store.get(), nm = (st.name || '');
  const tg = (k, n, d) => `<label class="tg"><span><b>${n}</b><small>${d}</small></span><input type="checkbox" data-set="${k}" ${SET[k] ? 'checked' : ''}><i></i></label>`;
  openModal(`<button class="close">CLOSE ✕</button><h2>Settings</h2>
    <div id="acctBox"></div>
    ${tg('sound', 'Sound effects', 'Bubbly synth blips, chimes and pops.')}${tg('music', 'Ambient music', 'A soft underwater hum that gets darker as you sink.')}${tg('haptics', 'Vibration', 'Little buzzes on catches (Android).')}${tg('ac', 'Name suggestions', 'Shows matching Pokémon names after 3 letters. Great on phones.')}${tg('rm', 'Reduce motion', 'Turns off shakes, sweeps and big camera moves.')}${tg('intro', 'Intro dive', 'Play the quick plunge when the site opens.')}
    <label class="field"><b>Animation speed</b><small>How quickly transitions, reveals and the dive camera move.</small><select id="speedSel"><option value="chill">Chill (slowest)</option><option value="normal">Normal</option><option value="snappy">Snappy (fastest)</option></select></label>
    <label class="field"><b>Your save</b><small>Everything is saved on this device. Download a copy to keep it safe, or load it on another phone or computer.</small></label>
    <div class="row"><button class="ghost" type="button" id="saveDl">Download my save</button><button class="ghost" type="button" id="saveUp">Load a save…</button><input type="file" id="saveFile" accept=".json,application/json" hidden></div>
    <div class="row"><button class="ghost" id="replayIntro">Replay intro</button><button class="ghost" id="saveSet">Save</button></div>`);
  $('#saveDl').onclick = () => SaveFile.download();
  $('#saveUp').onclick = () => $('#saveFile').click();
  $('#saveFile').onchange = e => { const f = e.target.files[0]; if (f) SaveFile.load(f); e.target.value = ''; };
  $('#mBody').addEventListener('change', e => { const k = e.target.dataset.set; if (k) { SET[k] = e.target.checked; saveSet(); if (k === 'sound') { SFX.setOn(SET.sound); Music.update(); } if (k === 'music') Music.set(SET.music); } });
  $('#speedSel').value = SET.speed || 'normal'; $('#speedSel').onchange = e => { SET.speed = e.target.value; saveSet(); toast('Animation speed: ' + e.target.selectedOptions[0].text); };
  $('#replayIntro').onclick = () => { closeModal(); Intro.play(true); };
  $('#saveSet').onclick = () => { const ni = $('#nameIn'); if (ni) { const v = ni.value.trim(); if (v && !validName(v)) { toast('Names: 3–16 letters, numbers or _, nothing rude.'); return; } const s = store.get(); s.name = v; store.set(s); } toast('Saved.'); closeModal(); NameNudge.reward(); };
  Account.render($('#acctBox'));
}
const BAD = ['fuck', 'fuk', 'shit', 'bitch', 'cunt', 'nigg', 'fag', 'rape', 'nazi', 'hitler', 'kkk', 'porn', 'sex', 'dick', 'cock', 'penis', 'vagina', 'pussy', 'slut', 'whore', 'hoe', 'boob', 'tits', 'anal', 'cum', 'jizz', 'retard', 'kys', 'killyour', 'suicide', 'molest', 'pedo', 'incest', 'chink', 'spic', 'kike', 'tranny', 'dyke', 'twat', 'wank', 'bastard', 'asshole', 'admin', 'moderator', 'official', 'nintendo', 'pokemon', 'gamefreak', 'pokrillion'];
function validName(v) { if (!/^[A-Za-z0-9_]{3,16}$/.test(v)) return false; const k = v.toLowerCase().replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/_/g, ''); return !BAD.some(b => k.includes(b)); }
function myName() { const st = store.get(); if (st.acct && st.acct.name) return st.acct.name; const n = st.name; return n && validName(n) ? n : 'Diver' + (myId().slice(0, 4).toUpperCase()); }
function myId() { const s = store.get(); if (!s.id) { s.id = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join(''); store.set(s); } return s.id; }

function moreModal() {
  openModal(`<button class="close">CLOSE ✕</button><h2>More ways to dive</h2>
    <div class="menu2">
      <button class="ghost" id="mBoard">🏆 Today's leaderboard<small>Every Daily Dive score, ranked</small></button>
      <button class="ghost" id="mLeagues">👥 Friend leagues<small>A daily leaderboard just for your friends</small></button>
      <button class="ghost" id="mFb">💬 Send feedback<small>Report a bug or share an idea</small></button>
      <button class="ghost" id="mGift">🎁 Mystery Gift<small>Got a code? Pelipper delivers it</small></button>
      <button class="ghost" id="mArchive">📅 Archive<small>Replay any past Daily Dive, free</small></button>
      <button class="ghost" id="mRelax">🫧 Relaxed practice<small>No timer, no pressure, no pearls</small></button>
      <button class="ghost" id="mInside">🌊 What's inside<small>Every category and how many prompts</small></button>
      <button class="ghost" id="mHow">❓ How to play<small>Tiers, scoring and depth</small></button>
      <button class="ghost" id="mLic">🪪 Diver License<small>Your name + recovery code as a picture</small></button>
      <button class="ghost" id="mSet">⚙️ Settings<small>Sound, motion, your name + account</small></button>
    </div><p class="fine">Pokrillion is an unofficial fan-made trivia game. Not affiliated with Nintendo, Creatures, GAME FREAK or The Pokémon Company. Pokémon sprites from the PokeAPI project, trainer sprites from the Smogon sprite project.</p>`);
  $('#mArchive').onclick = archiveModal; $('#mGift').onclick = () => Mystery.open(); $('#mFb').onclick = () => Feedback.open(); $('#mLic').onclick = () => License.open(); $('#mBoard').onclick = () => Crowd.open(); $('#mLeagues').onclick = () => Leagues.open(); $('#mInside').onclick = insideModal; $('#mHow').onclick = howModal; $('#mSet').onclick = settingsModal;
  $('#mRelax').onclick = () => startDive('relaxed', pick7(mulberry(Date.now() % 1e9)), { label: 'Relaxed', relaxed: true });
}
function archiveModal() {
  const d = store.get().daily || {}, days = [];
  const start = new Date(2026, 11, 1), now = new Date();
  for (let x = new Date(now); x >= start; x.setDate(x.getDate() - 1)) days.push(new Date(x));
  const key = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  openModal(`<button class="close">CLOSE ✕</button><h2>Archive</h2><p class="msub">Past Daily Dives. Replays don't change your streak or earn pearls.</p>
    <div class="arch">${days.map((x, i) => { const k = key(x), no = Math.floor((Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) - Date.UTC(2026, 11, 1)) / 864e5) + 1; return `<button class="ghost" data-day="${k}" data-no="${no}"><b>#${no}</b><small>${x.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}${d[k] ? ` · ${d[k].score} pts` : ''}</small></button>`; }).join('')}</div>`);
  $('#mBody').addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (!b) return; const pl = planFor(b.dataset.day); startDive('archive', pl.list, { label: `${pl.kind === 'daily' ? 'Archive' : pl.title} #${b.dataset.no}` }); });
}

// tiny pixel-art preview of an ocean theme: dithered depth bands, a sand floor and a few fish
const _skinPix = {};
function skinPix(id) {
  if (_skinPix[id]) return _skinPix[id];
  const st = SKINS[id].stops.filter(s => s[0] >= -1).slice(0, 7), W = 64, H = 22, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const f = y / (H - 4) * (st.length - 1), i0 = Math.min(st.length - 1, Math.floor(f)), i = Math.min(st.length - 1, i0 + ((f - i0) * 16 > B[(y & 3) * 4 + (x & 3)] ? 1 : 0));
    let col = st[i][1]; if (y >= H - 3) col = (x * 7 + y) % 5 ? [196, 178, 128] : [160, 140, 96];
    const k = (y * W + x) * 4; d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const fish = (x, y, cl) => { g.fillStyle = cl; g.fillRect(x, y, 3, 1); g.fillRect(x - 1, y - 1, 1, 1); g.fillRect(x - 1, y + 1, 1, 1); };
  fish(14, 6, '#ffd27a'); fish(40, 11, '#8fe3ff'); fish(50, 8, '#ffffff'); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(28, 1, 2, 12);
  return _skinPix[id] = c.toDataURL();
}
