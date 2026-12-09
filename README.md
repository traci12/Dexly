# Dexly

Mobile-first React (Vite) app for browsing every Pokémon from [PokéAPI](https://pokeapi.co):
search by name or number and filter by generation. Each Pokémon's page has:

- **Forms:** regional forms, sizes (Pumpkaboo/Gourgeist, drawn to scale), Rotom and the like
  as chips; **Mega/Primal** and **Gigantamax** behind toggle icons beside the Shiny button (several
  shown side by side); cosmetic **styles** (Vivillon, Flabébé, Furfrou, Alcremie,
  Unown, Arceus…). Each form has its own artwork, types, stats, size and cry.
- **Gender:** male and female shown side by side, only when the species really looks different
  (PokéAPI `has_gender_differences`, both genders exist, and a female image is available).
  Labelled ♂ / ♀ (the only labels in the picture box). Tap one for its details and cry.
- **True to size:** every picture is scaled by the Pokémon's height (log scale, `lib/size.js`), in
  the picture box and the evolution chart, so evolutions visibly grow (Charmander → Charizard).
  Animated sprites keep their in-game pixel sizes instead.
- **Animated switch:** shows PokéAPI's animated sprites (Pokémon Showdown GIFs) for whatever is
  on screen — form, style, gender, Mega, Gigantamax. When there's no animated sprite, the still
  artwork "breathes" (a soft stretch-and-squash, like a 2D game's idle animation).
- **Breathing list:** the Pokédex list cards breathe too, each at its own pace — big Pokémon
  slowly, small ones quickly (heights from PokéAPI's `pokemon.csv`, one ≈47 KB download saved
  locally) — and each starts at a different point, so the list never moves in unison. Remembered between visits.
- **Shiny button:** switches the picture box and evolution chart to shiny colours (official
  artwork, HOME renders, and animated sprites when Animated is on), falling back to the normal
  picture when PokéAPI has no shiny version. Remembered between visits.
- **Background music:** an original 8-bit loop ("Dexly Adventure") synthesised live with the
  Web Audio API (no audio file). Always on: starts on the first tap, dips while a Pokémon cry
  plays, pauses when the tab is hidden. In the PC Adventure it crossfades to that region's own
  original battle loop — each built from the region's style (Kanto: fast minor rock; Johto:
  pentatonic with taiko; Hoenn: tropical dorian with conga; Sinnoh: icy harmonic minor with
  bells; Hisui: ancient flute over war drums; Unova: club beat with 16th bass; Kalos: fast
  waltz with harpsichord; Alola: island strums and shakers; Galar: stadium rock; Paldea:
  flamenco phrygian with claps) — and back to the theme when you leave (`lib/music.js`).
  **Gym, Elite Four and Champion themes** (`leagueSong` in `lib/music.js`): each region also has
  its own Gym Leader, Elite Four and Champion battle music, built from the region's sound but
  faster and fiercer tier by tier (Gym +12 BPM; Elite Four +20 and harmonic minor with brass
  stabs; Champion +26, a key higher, harmony everywhere): a dramatic intro run (played once),
  then a looping heroic theme in sequences with a harmony line a third below, 16th-note
  arpeggios, driving octave bass, a rising bridge over the dominant, crash cymbals and snare/tom
  fills every 4 bars. It starts when the Gym Leader (or the League) accepts your challenge and
  goes back to the region's battle loop after the battle.
- **Phone frame on every screen:** the app is shown inside a smartphone emulator in Rotom Phone
  colours — orange-red case with a thicker chin (DEXLY wordmark), electric-blue screen edge,
  side keys, lightning tabs (smaller on phones) — on a dark backdrop with a margin all round. Status
  bar with the live time, camera island and home bar. The
  installed app opens full screen (Android) and the theme colour is the dark backdrop, so the
  real status/navigation bars don't show red. The
  frame is a fixed overlay, so pages keep normal scrolling (`components/PhoneShell.*`).
- **DEXLY logo everywhere:** game-style title (Lilita One, layered outlines, 3D drop, shine,
  lightning bolt, "Rotom Edition" ribbon) on the start screen, list header and detail bar;
  Pokémon names use the same font (`components/DexlyLogo.*`).
- **Start screen:** powers on while Rotom, in a dialogue box, introduces Dexly and its
  disclaimer (every launch; tap to speed up / continue), then a game title screen with a
  blinking **GET STARTED** — tap anywhere or press Enter (chime + flash).
- **Rotom:** roams the title screen with its animated sprite, zipping along lightning paths
  (zap sound, bolt, sparks), sometimes zooming up close or crying. Tap it: flash, it jumps right
  up to the screen, cries, the phone buzzes (and vibrates where supported) and a game dialogue
  box types out its electric chatter; then it zips off again.
- **Pokédex app:** the list looks like an app running on the Rotom Phone — light app bar
  (‹ Home, small DEXLY logo, Rotom Phone icon), large "Pokédex" title with a count, frosted
  search + generation bar that sticks under the status bar, app tiles, and a tab bar (Pokédex —
  tap again to jump to the top — Quiz, PC, Adventure, Mart and Trainer). Opens with an
  app-launch zoom.
- **My Team** (`#/team`, the PC's **Team** tab): up to 6 of **the Pokémon you've caught** — your partner and your PC Box
  (add from the empty slots, which list only your own Pokémon, or with **Add to team** on a
  Pokémon's Pokédex page, which shows "Catch it to add to your team" until you own it in that form).
  Each slot shows its **level**, types, **held items** and what they let it do — Mega X / Y,
  G-Max or Dynamax, Z (type), Tera (type), Strong / Agile. Tap one for its **details**: its held
  items, its Z-Move, Max Move and Tera Type, and — switching between Base, each Mega form and
  Terastallized — its types, **weaknesses** (×4, ×2, resists, immune), the types it attacks with
  (its types plus its Z-Crystal's, Tera Type's and Max Move's) and its **attack coverage**. The
  team's weaknesses per attacking type (members weak · resist, danger spots highlighted, ×4 weighs
  double) and attack coverage use those forms too ("With held items", on by default). Rotom's
  suggestion comes **only from the Pokémon you own** that aren't in the team — the one that best
  resists the team's weak spots and adds coverage. Teams from before keep the Pokémon you own
  (`lib/team.js`, `lib/teamAnalysis.js`, `lib/teamGimmicks.js`, `screens/Team/`).
- **Who's That Pokémon?** (`#/quiz`): a silhouette on a spotlight stage, Rotom asks (out loud),
  you tap one of four names or say it into the microphone (speech recognition, forgiving
  matching), then it's revealed with its cry. Cry hint, skip, score, accuracy, streak and best
  streak (saved); the generation chips pick the pool (`screens/Quiz/`, `lib/listen.js`).
- **Rotom's voice:** Rotom chatters along as its dialogue types out, in robotic gibberish like
  Animal Crossing's animals: each letter is a tiny synthesized syllable (its own note on a
  pentatonic scale, a vowel sound from formant filters, a ring modulator for the robot buzz),
  questions rise at the end, "Bzzt"/"Zzt" crackle, and the music dips while it talks. It's
  soft enough to sit under the music and stops when you tap to skip (`lib/voice.js`).
- **Type filter & stat sort:** filter the list by type and sort it by number, name, total or
  any base stat (highest first), from a bottom sheet; cards show their types and the stat being
  sorted by. Types and stats for every species come from PokéAPI's data tables (2 small
  downloads, saved on the device; `lib/dexStats.js`).
- **Trainer** (`#/trainer`, `screens/Trainer/TrainerScreen.jsx`, the last bottom tab): your
  **Trainer Card** — you (breathing), your name (tap to change it), ID No., money, Pokédex count,
  since when, and your partner — and your record (`lib/trainerStats.js`, kept from when the tab
  was added): **Battles** — Pokémon defeated (wild and Trainers' Pokémon knocked out), Trainers
  defeated, lost to Trainers, Trainer win rate, wild battles won, lost to wild Pokémon, got away,
  prize money won; **Collection** — Pokémon caught, owned, shiny Pokémon (owned; plus shinies
  caught and met), Pokédex caught/seen, evolutions, best DexNav chain, highest level, Mystery
  Gifts; **Pokémon League** — Badges (of 72), Gym Leaders beaten, Elite Four beaten,
  Championships, Champion Ribbons — a **Badge case** with every region's 8 Badges (grey until earned, 👑 for a
  Champion) and **Ribbons** (each ribbon and how many of your Pokémon have it). **Ask Rotom** lives here now (it was the tab bar's Rotom button).
- **Ask Rotom** (Trainer tab): Rotom pops up, "scans" and recommends a Pokémon, showing its picture, number and types, and types out a comment
  built from its real data — its category and types plus a fun fact (size or weight compared to
  everyday things, or a line from its Pokédex entry). "Show me!" opens it, "Another!" asks
  again (`components/RotomPick.*`, `lib/rotomTalk.js`).
- **Partner Pokémon & PC** (`#/pc`): Rotom offers three Poké Balls — Bulbasaur, Charmander,
  Squirtle; open one to meet it, give it a nickname and "I choose you!" sends it to your PC box.
  Visit and tap it once a day for affection (+10, +5 on a 3-day streak; 0–5 hearts, "Shy" →
  "Best friends"). Missing 3 days in a row lowers affection (−15, again every further 3 days).
  Its mood shows as an emoji (😍 😊 🤩 🙂 🥺 😢 😠, 😴 at night) and sets the box's look; the
  closer you are, the more often it does something when you visit (peeks, waves, hums, brings a
  berry, dances, nuzzles). Rotom narrates; a dot on the PC tab means today's visit is waiting
  (`lib/partner.js`, `screens/PC/`).
- **Partner levels & Adventure** (the **Adventure** tab, `#/adventure`): your partner starts at Lv. 3 (EXP to the next
  level = 10 × level) and evolves at the game levels (16, then 32/36). Pick a region on the
  **world map** (`screens/PC/WorldMap.jsx`, shown when you open the Adventure): the regions sit where
  the real places they're based on are — Unova across the ocean in the west, Alola's islands in the
  Pacific, Galar, Kalos and Paldea in Europe, and the Japanese islands in the east with Sinnoh (and
  Hisui, its ancient past, with an old-parchment pin) in the north, Johto and Kanto side by side
  and Hoenn in the south. Tap a pin for what's there, then **Travel here**: your partner flies over
  along a dotted route with a rush of wind (`sfxFly`) and the region's field opens (**Explore** for
  where you already are); **🗺 Map** on the field takes you back. Then scan with the **DexNav** (`screens/PC/DexNavScan.jsx`, like Omega Ruby /
  Alpha Sapphire): the whole field turns into a top-down map of the region — its battle scene's
  landmarks seen from above, in its colours (darker at night): Kanto's sea, red-roofed town, cave
  and forests; Johto's crop rows, Bell Tower, red gate and autumn trees; Hoenn's smoking volcano,
  rainforest, beach and palms; Sinnoh's snowy Mount Coronet, frozen pond, snow-capped pines and
  falling snow; misty Hisui's marsh reeds, dark pines and old gate; Unova's city blocks with lit
  windows, river and red bridge; Kalos's lattice tower, domes and flower fields; Alola's turquoise
  sea, beach, palms and island; Galar's stadium, smoking factory and stone walls; Paldea's giant
  crater, terracotta roofs and olive trees — plus tall grass and paths — with some of the region's
  Pokémon wandering about; a magnifying glass with a red reticle searches the map, pauses, and locks
  onto the one you'll meet (or onto empty grass if there's nothing).
  **Trainers** (`lib/trainers.js`, `components/TrainerSprite.jsx`): the DexNav also spots Trainers
  now and then — Youngsters, Lasses, Pokémon Rangers, Pokémon Trainers and Ace Trainers (their
  sprites: `src/assets/trainers/`), walking about the map. When the magnifying glass locks onto one, it's a **Trainer battle**; Trainers it spotted
  besides a wild Pokémon show as "Trainers nearby — tap to battle". Each Trainer has **3–6
  Pokémon** from the region (any stage, around your team's average level — your partner's if you
  have no team; Rangers and Pokémon Trainers a little higher, Ace Trainers higher still), which may hold a **Mega Stone, Max Soup, a Z-Crystal, a Tera Shard or the Seed of
  Mastery** — and the Trainer uses them: it Mega Evolves, Gigantamaxes, Terastallizes, unleashes
  Z-Moves and fights in Strong Style (each side once per battle). Before the battle you see the
  Trainer, its number of Pokémon and the prize, and **your team** that will battle (My Team, or your
  partner alone if it's empty). In battle your team fights one at a time — and the Pokémon out is
  the one that Mega Evolves, Gigantamaxes, uses its Z-Move, Terastallizes and fights in Strong or
  Agile Style, with its own held items (its cut-scenes, cries and art; the shiny sparkle only when
  the Pokémon out is shiny, with a sparkle as a shiny one is sent out):
  **Pokémon** switches (it takes your turn), and when one faints you choose the next; each side's
  Poké Balls show who's left. No running, no catching, no EXP — but winning pays **a lot of Poké
  Dollars** (₽10,000 + ₽200 per level of the Trainer's Pokémon).
  **DexNav chain:** every wild Pokémon you defeat or catch in a row (in one region, with one partner)
  adds to the chain (shown on the field, the DexNav and as a chip when you find something);
  running away, losing, or switching region or partner breaks it.
  The longer the chain, the likelier a **shiny** (×1 + chain ÷ 10, up to ×5 at 40), a **hidden
  ability** (5% + 1% per link, up to 30%; marked ★) and an **egg move** (10% + 1% per link, up to
  40%; marked 🥚 — it replaces its oldest move, and a caught one keeps it). **Moxie-like
  abilities** — Moxie, Chilling Neigh, Grim Neigh, As One, Soul-Heart, Beast Boost — raise a stat
  when your partner knocks the wild Pokémon out, and those boosts are **kept for the next battle**
  while the chain lasts (up to +6). Then a wild Pokémon from that
  region appears (Hisui uses
  the real **Legends: Arceus Hisui Pokédex** — its 242 species from every generation, like Rowlet,
  Cyndaquil, Oshawott, Zorua, Goomy, Hippopotas and the Hisuian newcomers, from PokéAPI's
  pokedex 30) — its level
  within 2 of your partner's (but always 1–2 levels *lower* when its type is super effective
  against your partner, e.g. a Water-type facing Charmander), the same evolution stage or lower (a partner that won't evolve any further — fully evolved, a
  Pokémon that never evolves like most legendaries, or a special form like Partner Pikachu — meets
  every stage), never mythical; **regional forms only in their own
  region** (in Alola it's Alolan Rattata, Alolan Vulpix, Alolan Geodude…, and Alola's Pokémon
  include them; Galar, Hisui and Paldea likewise; elsewhere you meet the usual forms) — a caught
  regional form keeps its look, types, stats and moves, and evolves into its region's form
  (Alolan Rattata → Alolan Raticate, Hisuian Growlithe + Fire Stone → Hisuian Arcanine);
  **day or night** by your device's clock: Ghost and Dark types (so Alolan Rattata too), Zubat,
  Oddish, Venonat, Hoothoot, Spinarak, Lunatone, Kricketune, Morelull only come out at night (☾ by
  the name), Caterpie, Weedle, Ledyba, Sunkern, Solrock, Yungoos only by day (☀) — pseudo-legendary
  Pokémon any time, and very rare (×0.03) — but only once you've become that region's Champion
  (Hisui: once all five Nobles are calmed); until then the Dratini, Larvitar, Gible… lines don't
  turn up. **No legendaries in the wild:** legendary, sub-legendary
  (the birds, beasts, Regis, Lake guardians, Tapus…) and mythical Pokémon can't be found by
  scanning, nor can the Noble Pokémon (see Hisui's Nobles). Battle it for EXP, or run. Species facts come from PokéAPI's `pokemon_species` table
  (`lib/adventure.js`, `screens/PC/Adventure.jsx`). Each region (Kanto … Paldea, plus Hisui —
  ancient Sinnoh with its own Pokédex) has its own drawn battle background
  (`screens/PC/RegionScene.jsx`) with a parallax sway — sky, horizon and ground drift at
  different speeds like a camera circling the battle, while the platforms stay put — and **day and night** from your device's clock (night: the
  scene dims to deep blue, stars twinkle and a moon rises where the sun was; 6:00–17:59 is day) — and every moment has a synthesised sound: radar pings,
  encounter jingles (bigger for rare and legendary), battle start, hits (super effective / not
  very effective), fainting, win and lose jingles, EXP fill, level up, evolution charge and
  fanfare, running away.
- **Emotions & battle bond:** every tap in the PC changes your partner's emotion (😍 😊 🤩 😜
  🙂 😐 😒 😤 😠 😢 🥺 …), likelier a happy one the closer you are; poking it too much (4+ taps
  in 30 s or 15+ a day) annoys it and costs affection (−1 each, up to −5 a day). In battle,
  affection raises its critical-hit rate and speed — more in a happy mood — while a bad mood
  slows it, makes it disobey (skips its attack) and sometimes refuse to go on an adventure.
- **Move category icons** (`components/CategoryIcon.jsx`): every move shows whether it's
  physical (orange burst: Attack vs Defense), special (blue rings: Sp. Atk vs Sp. Def) or status
  (grey swirl) — on the battle buttons, new-move cards, the PC Box move list and the Pokédex.
- **Choose your moves:** battles are turn by turn (`lib/battle.js`). Each turn you pick one of
  your partner's 4 moves — each button shows its type, physical/special, power, PP and how well it works on the wild
  Pokémon: **Super effective** (×2, or ×4), **Effective**, **Not very effective** (×½, or ×¼) or
  **No effect** — or try to Run (always works if you're
  faster, otherwise likelier with every try). The wild Pokémon fights back with its own real
  moves. Turn order follows priority then Speed; damage uses the games' formula (Attack vs
  Defense for physical moves, Sp. Atk vs Sp. Def for special ones, same-type bonus, type
  effectiveness, critical hits, random spread); moves have accuracy and PP (Struggle when it's
  out); Growl, Tail Whip, Growth, Smokescreen and the like change stats by stages; healing,
  draining, recoil, multi-hit and high-crit moves work too; Fake Out only works on the first turn.
- **Learning moves:** your partner knows its real level-up moves from PokéAPI (Scarlet/Violet
  learnsets first, then the newest other games), up to 4. Levelling up teaches new ones: with a
  free slot it learns it right away and a **"New move!"** card shows it (type, physical/special,
  power, accuracy, PP). With 4 moves already, Rotom asks: the new move is shown next to the 4 it
  knows — tap one to **Forget** it ("1, 2 and… poof!"), or **Don't learn** it. Several new moves
  are asked one at a time. The PC Box card lists the moves
  (`lib/moves.js`, `loadBattleMove`/`learnset` in `lib/pokeapi.js`, saved in IndexedDB).
- **Rest with Chansey:** if your partner loses, Chansey heals it before the next adventure —
  1 minute at Lv. 3, longer the stronger it gets (≈1.5 min at Lv. 16, ≈5 min at Lv. 100).
  Lose a **Trainer battle** (your whole team fainted) and your whole team rests with Chansey
  (the time from their average level; the healing scene shows them all), and if your partner
  fainted in a Trainer battle you won, it rests too. While resting you can't scan or battle
  Trainers (a Revive ends it early).
- **Gyms and the Pokémon League** (`lib/league.js`, `components/LeaguePanel.jsx`, badges
  `components/BadgeIcon.jsx`): every region but Hisui has **8 Gyms** (Kanto: Brock → Giovanni …
  Paldea: Katy → Grusha; Alola: 8 Island Trials whose "Badges" are Z-Crystals), on the
  **region map** (`RegionMap.jsx`): travel to a region from the World Map (or tap 🗺 Map on the
  field) and its own map opens, drawn in its style — Kanto's Indigo Plateau and Cinnabar Island,
  Johto's autumn hills, Bell Tower and Lake of Rage, Hoenn's islands, volcano and Ever Grande,
  Sinnoh's Mt. Coronet ridge and snowy north, Unova's city bay, river and drawbridge, Kalos's
  star-shaped Lumiose and snowy Snowbelle, Alola's four islands and Mount Lanakila, Galar's long
  island up to Wyndon, Paldea's Great Crater, Hisui's wild areas (no Gyms) — with the Gyms in
  their towns along a dotted route in order (their Badge on the pin, grey until won, the next one
  glowing), the Pokémon League at the end, and your partner where you are. Tap a Gym: its
  leader, type and Badge — **Challenge!** the next one; tap the League to enter; **🔍 Scan for
  Pokémon** goes to the field and starts the DexNav; **🌍 World Map** goes back. A Gym battle
  is a Trainer battle with your team against their signature
  Pokémon (levels climb Gym by Gym, Lv. 12 → 56; they may hold Mega Stones, Z-Crystals, Tera
  Shards…). Win for a big prize and the Badge (it spins onto the field). With all 8, **Enter!** the
  **Pokémon League**: the **Elite Four** one after another (Galar: the Champion Cup), then the
  **Champion** (Blue, Lance, Steven, Cynthia, Alder, Diantha, Kukui, Leon, Geeta) — lose and the
  League challenge starts over. Some have a **surprise second Champion** right after, no healing:
  Hoenn's Wallace, Unova's Iris, Galar's **Mustard** (Urshifu and his Fighting team) and Paldea's
  **Nemona** (her ace is the Paldea starter whose type beats yours: Skeledirge, Quaquaval or
  Meowscarada). Alola's Elite Four has Molayne instead of Acerola (a Trial Captain); Galar's Champion
  Cup is Marnie, Hop, Bede and **Allister**; Paldea's Elite Four has **Larry** (Normal at his Gym,
  Flying in the League, as in Scarlet / Violet). Leaders can have their own title (Alola: Trial Captains,
  and **Kahuna** Hapu). **Alola's gatekeeper:** tap Enter! at the Alola League and Kahuna **Nanu**
  blocks the path — a surprise battle before the Elite Four (Sableye, Krookodile, Alolan Persian,
  just under their level, to the Elite Four's music); it's part of the run (no healing after,
  lose and you start over), and once he steps aside it's on to Hala. **No healing in the League** (`teamCondition` / `carryOver` in
  `lib/battle.js`): your team's HP, who fainted and status conditions carry from one League battle
  to the next (saved with your progress, so you can stop between battles); the challenge screen
  shows each member's HP; it all heals when you lose or become Champion. **Hoenn's surprise:**
  right after you beat Steven, **Wallace** appears and challenges you on the spot — a second
  Champion (Wailord, Tentacruel, Ludicolo, Whiscash, Gyarados, Milotic; a few levels higher), with
  your team as Steven left it; you're Hoenn's Champion only after beating both.
  **Unova's surprise:** the same after Alder — **Iris** (Hydreigon, Druddigon, Aggron, Archeops,
  Lapras, Haxorus). **Unova's first Gym** (`gymsOf`, `starterType` in `lib/partner.js`): which
  Striaton brother you face depends on your starter, as in Black / White — the one whose type
  beats it: Bulbasaur's line → **Chili** (Fire, Pansear), Charmander's → **Cress** (Water,
  Panpour), Squirtle's → **Cilan** (Grass, Pansage); Cilan if your starter is gone. Beat the Champion to become Champion of that region (👑) and put
  your team in the Hall of Fame — and every Pokémon on your team gets that region's **Champion
  Ribbon** (`lib/ribbons.js`, `components/RibbonIcon.jsx`: Kanto, Johto, Hoenn, Sinnoh, Unova,
  Kalos, Alola, Galar and Paldea Champion Ribbons, each in its region's colors; placeholder art).
  A Pokémon keeps its ribbons (`awardRibbon` in `lib/partner.js`): they show on its PC Box card
  and on your partner's card. The Badges are placeholder art (a shape per Gym in its type's
  colors) until there are real images. **Leader art** (`lib/leaderArt.js`,
  `src/assets/leaders/<region>/<name>.png`): Kanto's 8 Gym Leaders have their own pictures
  (Brock, Misty, Lt. Surge, Erika, Koga, Sabrina, Blaine, Giovanni with Persian) — and its Elite
  Four Lorelei, Bruno, Agatha, Lance and Champion Blue — and so do Johto's
  (HeartGold/SoulSilver look: Falkner, Bugsy, Whitney, Morty, Chuck, Jasmine, Pryce, Clair, plus its own
  Elite Four Will, Bruno, Karen and Champion Lance; Koga reuses his Kanto picture) and
  Hoenn's (pixel sprites, enlarged 4× without blurring: Roxanne, Brawly, Wattson, Flannery,
  Norman, Winona, Tate & Liza side by side, Juan — and drawn art for its Elite Four Sidney,
  Phoebe, Glacia, Drake and both Champions, Steven and Wallace) and Sinnoh's (pixel sprites: Roark, Gardenia, Maylene, Crasher Wake, Fantina,
  Byron, Candice, Volkner — and drawn art for its Elite Four Aaron, Bertha, Flint, Lucian
  and Champion Cynthia) and Unova's (drawn art: Cilan, Lenora, Burgh, Elesa, Clay, Skyla, Brycen,
  Drayden, Chili, Cress — and its Elite Four Shauntal, Marshal, Grimsley, Caitlin, Champion Alder
  and surprise Champion Iris) and Kalos's (pixel sprites: Viola, Grant, Korrina,
  Ramos, Clemont, Valerie, Olympia, Wulfric — and the Elite Four Malva, Siebold, Wikstrom,
  Drasna, and drawn art for Champion Diantha) and Alola's (Ilima, Lana, Kiawe, Mallow, Sophocles, Acerola, Mina, Hapu; the Elite Four
  Hala, Olivia, Molayne, Kahili; Champion Kukui; Kahuna Nanu) and Galar's (Milo, Nessa, Kabu, Bea,
  Opal, Gordie, Piers, Raihan; the Champion Cup's Marnie, Hop, Bede, Allister; Champions Leon and
  Mustard) and Paldea's (Katy, Brassius, Iono, Kofu, Larry, Ryme, Tulip, Grusha; the Elite Four
  Rika, Poppy, Larry, Hassel; Champions Geeta and Nemona) — every region's whole League now — every region's Gyms now — on the region
  map, the challenge screen and the field; the others use an Ace Trainer sprite for now (a
  leader's picture is used in every region they appear in).
- **The VS scene** (`components/VersusScene.jsx`, `sfxVersus`): before every Gym Leader, Elite Four
  and Champion battle, a 2.6-second cut-in in the Strong / Agile Style old-film look — your partner
  whips in on a blue Agile band with speed lines and an afterimage, the leader's picture slams down on
  a red Strong band with impact lines, then a VS stamp hits and the screen shakes (with its own sound;
  the battle loads behind it).
- **Leader pictures that face the wrong way** (`artFlipped` in `lib/leaderArt.js`): Koga's art faces
  right — away from you — so it's mirrored everywhere it's drawn (the field, the challenge card, the
  Leader Dex, the VS scene). In the VS scene, a leader in a wide pose (Koga running, Bruno crouching,
  Iris, Leon…) is shown whole instead of cropped from the waist up, and the others are centered on
  their head (found from the top of the picture) — so Misty leaning over, or Blaine and Lenora off to
  one side, aren't cut off at the band's edge.
- **Leader quotes** (`lib/leaderQuotes.js`): every Gym Leader, Elite Four member and Champion has
  their own lines — what they say when you meet them and when you beat them (Larry has separate
  ones for his Gym and the Elite Four).
- **Rematches** (`rematchOn` / `rematchTeam` / `nextRematchGym` in `lib/league.js`): once you're a
  region's Champion, every run is a **rematch run** — the 8 Gyms again, in order (**Rematch!** on the
  next one), and only then the League, which starts the next run over from the first Gym. They battle
  you at full strength: six Pokémon each, their own team fully evolved and filled out with the strongest
  of their type (their region's first, no legendaries or Ultra Beasts), their ace last — Gyms up to
  Lv. 72–79, the Elite Four 82–85, Champions up to 91 — for half again the prize. No Badge, but a
  Rematches won count on the Trainer card; beat the Champion again for another Hall of Fame entry.
  Each Gym rematch won also gives **2 Training Tickets**, and winning the League again (title defended or
  won back — not the first time) gives a **Silver Bottle Cap** — both for the PC's Training tab.
- **Training** (the PC's **Training** tab, `#/training`: `screens/PC/TrainingScreen.jsx`, `lib/training.js`):
  your partner's gym, like Digimon World's Green Gym. Six stations — Punching Log (Attack), Boulder Block
  (Defense), Target Range (Sp. Atk), Waterfall Focus (Sp. Def), Sprint Track (Speed), Hot Spring Feast (HP),
  each with its own animation and sound. A session takes **one Training Ticket** and raises **only that
  station's stat** by +12 **EVs** (Speed training is Speed alone — nothing else goes up). Tapping a station
  asks: **Train once** (one ticket, Bonus Try after) or **Max train** — every session it takes to max that
  stat (252, or the 510 total) at once, or as many as your tickets allow, with no Bonus Try. Then the **Bonus Try** slot machine,
  if you dare: tap STOP on three reels — three of the station's symbol ×4, of another station ×2, three
  gold Big Nuggets ×10, no match ×0.5 (secretly decided as it starts, like the original: half the time a
  match can't happen). EVs cap at 252 a stat and 510 in all, as in the games; a station is closed once
  its stat (or the total) is maxed. **Hyper Training**: a Silver Bottle Cap makes one stat's IV 31 (Lv. 50
  and up). Stats now use the games' formula with IVs (0 until Hyper Trained) and EVs (every 4 EVs is +1
  at Lv. 100) — in battle and on the partner's stats card, which shows each stat's **IV** and **EV** columns
  (IV 31 in silver, EV 252 in gold) and their totals (EVs out of 510). (Live friend battles still use max stats for
  everyone.) Tickets and caps are in the Bag's **Training** pocket. **Ribbons**: all 510 EVs trained earns
  the **Training Ribbon**, and every stat Hyper Trained (all six IVs 31) the **Hyper Trained Ribbon** — given
  automatically (with the Best Friend Ribbon, `lib/partner.js`), celebrated on the Training tab, and kept.
- **Legendaries at their best** (`LEGEND_TRAINING` in `lib/battle.js`): every legendary encounter — a trial
  (all its forms), Arceus in the Hall of Origin, Hisui's Nobles, roaming legendaries and legendaries found
  with the DexNav — battles with IVs 31 and EVs 252 in every stat. Caught, it has 0 IVs and 0 EVs like
  every caught Pokémon (they're never carried over) — train it yourself. Mystery Gift (via the internet, from
  Dec 9, 2026): a training pack of 100 Training Tickets and 50 Silver Bottle Caps.
- **Title defense** (`holdsTitle` / `loseTitle` in `lib/league.js`): once you're a region's Champion,
  your run (the 8 Gyms, then the Elite Four) ends with **you** as the reigning Champion — and the
  former Champion(s) come to challenge you (Hoenn: Steven, then Wallace; Galar: Leon, then Mustard…),
  as **Challenger Blue** and so on, with lines of their own and "Champion Traci" on your side of the
  VS scene. Defend it and your team enters the Hall of Fame again ("title defended", counted as
  defenses); lose and they take the title back — you're the challenger, and next run you face them
  as Champion to win it back. The map, the badge case and the Hall of Fame show whether you hold it.
- **Hisui's Noble Pokémon** (`lib/nobles.js`): Hisui has no Gyms — its challenge is the five Nobles
  of Legends: Arceus, one in each wild area on its map, in order: Kleavor (Obsidian Fieldlands, Lv.
  24), Hisuian Lilligant (Crimson Mirelands, 32), Hisuian Arcanine (Cobalt Coastlands, 40), Hisuian
  Electrode (Coronet Highlands, 48), Hisuian Avalugg (Alabaster Icelands, 56). A Noble is frenzied:
  twice the HP, and no Poké Ball works on it. **Calm it down!** by beating it in battle — then it's
  yours: tap **Catch!** (on the map or in the Adventure) and any ball catches it, 100% (no balls?
  Rotom has a spare). Once calmed it never battles you again; on the map the next Noble glows red,
  a calmed one gold, the ones still to come are shadows. Nobles can't be found by scanning.
- **The Hall of Origin** (`lib/origin.js`): calm the fifth Noble and Rotom spots a new location atop
  Mount Coronet — the Hall of Origin, a glowing ✦ on the Hisui map. Inside, a frenzied **Arceus at
  Lv. 100** fights as every one of its forms in a row, no healing: the 17 Plate types (each with
  Judgment of its type, Recover, Calm Mind and Extreme Speed), then its original Normal form — twice
  the HP, with Swords Dance — the one you can catch. Lose and you can try again; beat it and it's calm:
  any ball catches it, 100%. Then Rotom gives you all **17 Plates** (held items, one at a time — only
  Arceus can use them): holding one, Arceus takes that Plate's type in battle, with its look (the
  Fire Arceus sprite…) and its Judgment's type. It's one time only: once Arceus is caught, the Hall
  of Origin is quiet.
- **Legendary trials** (`lib/trials.js`): become Johto's Champion and Rotom spots two new locations on
  its map — the **Bell Tower** (Ho-Oh) and the **Whirl Islands** (Lugia) — to take on in any order.
  Each is one battle, no healing: its guardians first (Ho-Oh: Raikou, Entei and Suicune; Lugia:
  Articuno, Zapdos and Moltres, all Lv. 72), then the legendary in a frenzy at Lv. 75 with twice the
  HP (Sacred Fire, Brave Bird, Earthquake, Recover / Aeroblast, Psychic, Calm Mind, Recover). Lose and
  try again; win and it calms down — any ball catches it, 100%. One time only: once caught, that
  place is quiet. (The guardians can't be caught.)
- **Team Rocket's experiment** (`TRIALS.mewtwo` in `lib/trials.js`, `assets/legends/mewtwo-armored.png`):
  become Kanto's Champion and Rotom breaks in with an emergency broadcast — Team Rocket's
  experiment is out of control in their hideout under Celadon City. The **Rocket Hideout** appears on
  the Kanto map: one battle, no healing — **Armored Mewtwo** (Lv. 80: Psystrike, Aura Sphere, Ice Beam,
  Iron Defense, in its own sprite), and when it falls its armor shatters (a flash, flying shards and a
  sound of its own, `sfxShatter`) to reveal the original Mewtwo, twice as tough (Psystrike, Shadow
  Ball, Calm Mind, Recover). Beat it and it's exhausted — but no ordinary ball can hold it: Rotom
  gives you a **Master Ball**, the only ball that works. You catch the original Mewtwo (the armor is
  only for the battle); lose and try again; once it's caught the Hideout is quiet.
- **"The Legend Awakens"** (`legendarySong` / `setLegendaryMusic` in `lib/music.js`): an original battle
  theme for legendary and mythical Pokémon only — Arceus in the Hall of Origin, Ho-Oh and Lugia's
  trials, Team Rocket's Mewtwo, the roaming birds and beasts, and their catches (not the Nobles).
  Fast and extreme, with a choir: 184 BPM in D minor on the epic i–VI–VII–V progression; an intro
  played once (the choir swells over a timpani roll and a rising string run, then four huge "Ah!"
  hits and a snare roll); a fierce brass lead with sixteenth runs, the choir shouting "Ah!" stabs on
  the accents and doubling the lead the second time round, racing string sixteenths, a pounding
  sixteenth bass, kick on every beat with fills and crashes; a soaring B section where the choir
  holds every chord; a bridge where the choir chants over pounding toms and timpani; and a sixteenth
  run back into the theme. Back to the region's battle music once the battle (or the catch) is over.
- **Kalos's legends** (`TRIALS.yveltal` / `.xerneas` / `.zygarde` in `lib/trials.js`): become Kalos's
  Champion and Rotom brings urgent news — Team Flare captured the Pokémon of life and destruction,
  and the destruction Pokémon broke free. **Yveltal** rages at the Geosenge Ruins (Lv. 76, twice the
  HP; any ball catches it once beaten). Catch it and Rotom says the life Pokémon is still in Team
  Flare's lab: awaken **Xerneas** at the Team Flare Lab (the same) to heal Kalos. With both caught,
  the Cells across Kalos gather in **Lumiose City**: **Zygarde** in all its Formes, one after another
  with no healing — 10% (Lv. 76), 50%, then its Complete Forme (Lv. 80, twice the HP), which Mega
  Evolves. Zygarde can't be caught: instead its **10% Forme joins you** (in a Poké Ball, with **Aura
  Break**) and gives you the **Zygardite** — but Aura Break can't Mega Evolve.
- **Zygarde Cells and the Reassembly Unit** (the `zygarde-cell` item; `ReassemblyCard` in
  `screens/PC/RegionMap.jsx`): now and then (25% of scans) your partner picks up 1–3 Zygarde Cells in
  Kalos ("Gyarados found a Zygarde Cell!"). Once Zygarde has joined you, Rotom tells you about a new
  place in Alola — the **Reassembly Unit** (⬢ on the Alola map): **50 Cells** change your Zygarde to
  its **50% Forme**, **100 Cells** give it **Power Construct** — the ability that lets Zygarde Mega
  Evolve with the Zygardite (`megaFits` in `lib/held.js`).
- **Sinnoh's Hall of Origin** (`dialga` / `palkia` in `lib/trials.js`): once you've caught Arceus in
  Hisui, Rotom brings news the next time you're in Sinnoh — an excavation atop **Mount Coronet** has
  uncovered a second Hall of Origin. Inside, **Dialga** waits in its **Origin Forme** (Lv. 100). Beat
  that and its light fades — Dialga goes back to its usual form and fights on (Lv. 100, twice the HP,
  no healing in between). Beat that too and any ball catches it, 100% (you catch its usual form). Then
  the space twists and **Palkia** appears, same deal: its Origin Forme, then its usual form. Once Palkia is caught, **Shaymin** comes out from behind the pillars
  and joins you holding a **Gracidea**, and Rotom hands you the **Adamant Crystal** and **Lustrous
  Globe** the two dropped. These form items (`FORM_ITEMS` in `screens/PC/Adventure.jsx`) change the
  holder at the start of each battle: Dialga and Palkia into their Origin Formes, Shaymin into its
  Sky Forme (Grass/Flying). It's one visit only; the map pin is gone once all three are yours.
- **Frenzied Giratina in Hisui** (`giratina` in `lib/trials.js`): once you've caught Arceus, Dialga
  and Palkia, Rotom warns you the next time you're in Hisui — Giratina has broken out of the
  Distortion World at **Turnback Cave** and it's frenzied. Its **Origin Forme** comes first (Lv. 100,
  half again its HP), then its usual form (Lv. 100, twice the HP) — no healing in between. Calm it and
  any ball catches it, 100%: it comes holding the **Griseous Core**, which changes it into its Origin
  Forme as a battle starts. (Trials with `onArrival` give their news when you arrive in the region.)
- **Galar's Max Raid Den** (`eternatus` in `lib/trials.js`): once you're Galar's Champion, Rotom
  reports Dynamax particles flooding the region from a **Max Raid Den** in the Wild Area. Inside,
  **Eternatus** (Lv. 100); beat it and the energy surges back — it becomes **Eternamax** (huge, glowing
  red). As it does, **Zacian** (Crowned Sword) and **Zamazenta** (Crowned Shield), in their Crowned forms, charge in on your side
  and hit it with Behemoth Blade and Behemoth Bash, a quarter of its HP each (`allies`, the `ally`
  battle event); you finish the other half. Then any ball catches Eternatus in its original form, and
  Rotom finds **Max Soup** at the den: held by Eternatus, it can Gigantamax into Eternamax
  (`lib/gmax.js`, G-Max Eternabeam).
- **The Slumbering Weald** (`zacian` / `zamazenta`): after Eternatus, the two heroes wait for you there
  in their Crowned forms (Lv. 100, twice the HP) — Zacian first, then Zamazenta. Beat each and any
  ball catches it, holding its **Rusted Sword** / **Rusted Shield**, which changes it into its Crowned
  Sword / Crowned Shield form as a battle starts.
- **Roaming legendaries** (`lib/roamers.js`): once you've caught Lugia, its guardians Articuno,
  Zapdos and Moltres roam **Kanto**; once you've caught Ho-Oh, Raikou, Entei and Suicune roam
  **Johto**. Each scan there has an 8% chance the DexNav picks one up (✦ Roaming legendary), a little
  above your partner's level (Lv. 50–85) with half again its HP. No ball works until you beat it —
  then it's worn out and any ball catches it, 100% (tap ✦ Catch, even later). Run or lose and it
  keeps roaming; once caught, it's gone from the wild.
- **TMs** (`lib/tms.js`, `screens/PC/TmCase.jsx`): the first time you beat a Gym Leader (or Trial
  Captain), you get their TM with the Badge — 74 in all, one per leader (Brock's Rock Tomb, Misty's
  Water Pulse… Grusha's Icicle Crash). TMs never run out: the **TM Case** on your partner's PC page
  shows which ones it can learn (by TM, tutor or level-up in any game, from PokéAPI); teach one, and
  with 4 moves already, pick one to forget. Your TMs follow from your Badges, so earlier Badges count.
- **Silhouettes until beaten**: on a region map, a Gym Leader you haven't beaten yet is a silhouette
  on their card — so is a Noble (the next one a silhouette with a red frenzy glow) and Arceus in the
  Hall of Origin; once you've beaten (calmed) them they show in full color.
- **Pokémon without animated sprites** (`NO_ANIMATED` / `battleSprite` in `lib/pokeapi.js`): PokéAPI has
  no animated Showdown sprites (front or back) for Iron Treads, Iron Bundle, Iron Hands, Iron
  Jugulis, Iron Moth, Iron Thorns, Iron Valiant, Miraidon, Iron Leaves, Ogerpon, Iron Boulder, Iron
  Crown, Terapagos, Pecharunt and some of their forms (Ogerpon's masks, Terapagos's Terastal and
  Stellar forms, Koraidon's and Miraidon's build modes). They use their still pixel sprites instead
  — front, back and shiny all exist — in battle, the DexNav, the PC, Mystery Gifts and the Hall of
  Fame, drawn crisp at a fixed size in battle so they keep to scale.
- **Types in battle**: every Pokémon's types show under its name in the battle boxes — yours (partner
  or team) and the wild Pokémon's or Trainer's, Gym Leader's, Elite Four's, Champion's — and they
  change with it: a Mega Evolution's new types, a Terastallized Pokémon's Tera type (Stellar in a
  rainbow), Arceus's Plate type; Gigantamaxing keeps its types.
- **Leader Dex** (`lib/leaderDex.js`, `components/LeaderDex.jsx`, Trainer tab): every Gym Leader,
  Elite Four member and Champion, region by region — a shadow until you beat them. Tap one for their
  card: title, type, Badge, what they say, when you first beat them, wins, rematch wins and their TM.
- **Hall of Fame** (`components/HallOfFame.jsx`): beat a region's Champion and your team enters the
  Hall of Fame — a gold hall with turning light and confetti, each Pokémon stepping onto a pedestal
  with its name and level, a fanfare (`sfxHallOfFame`) and the Champion Ribbon. The Trainer tab keeps
  every region's Hall of Fame: the latest team (date, the Champions you beat) and the earlier ones.
- **Rotom's "Wait!"** (`components/LeaveNotice.jsx`, `setLeaveGuard` in `hooks/useHashRoute.js`):
  in the middle of a battle — or with a wild Pokémon or a Trainer in sight, an evolution playing,
  or new moves to learn — going to another screen (a tab, a link, the back button) asks first:
  **Proceed** (the battle and what's happening are lost) or **Stay** and keep adventuring.
  Closing or reloading the page asks too.
- **Poké Dollars, Bag & Poké Mart** (`lib/bag.js`): winning a battle earns ₽ (30 + 15 × the wild
  Pokémon's level; ×2 for pseudo-legendary lines, ×3 for legendaries). Spend it in the
  **Mart** tab (`#/mart`) on everyday items only — Poké Ball ₽200, Great Ball ₽600, Ultra Ball ₽800,
  Potion ₽200 (+20 HP), Super Potion ₽700 (+60), Hyper Potion ₽1,500 (+120), Revive ₽2,000;
  no rare items (no Master Balls, Rare Candies…). Buying rings the till — a clunk, coins
  dropping in and a "ka-ching!" bell (`sfxBuy`) — the item hops with "+1" and a spray of coins, and
  the wallet's coin spins with what you spent ("−₽200"); a buy you can't afford shakes. The PC's
  **tabs** (`screens/PC/PCTabs.jsx`: PC Box `#/pc`, Team `#/team`, Gifts `#/gifts`) are a chunky
  game-style switch: each has its own icon (a PC with a Poké Ball, three Poké Balls, a gift box), and
  a red tab slides over to the one you pick with a bounce, a shine and a blip (`sfxTab`). The
  **Adventure** (`#/adventure`) and the **Mart** (`#/mart`) are bottom tabs of their own. In battle, **Bag** uses a Potion (it takes
  your turn); a **Revive** skips Chansey's rest. Poké Balls are kept for catching. The PC Box
  card shows your money and items.
- **Catching:** in a battle, open the **Bag** and throw a Poké Ball (it takes your turn). The
  games' formula decides it: the lower the wild Pokémon's HP, its species' capture rate (from
  PokéAPI's species table: 255 for Pidgey… 3 for legendaries), the ball (Great ×1.5, Ultra ×2)
  and a boost for low-level Pokémon (×3 at Lv. 3, fading by Lv. 13). The ball flies, draws the
  Pokémon in and shakes up to 3 times — "Gotcha!" or it breaks free and the wild Pokémon
  attacks. A Poké Ball icon marks wild Pokémon you've had before — for a regional form, that form. A catch gives full EXP (no money) and goes to the PC Box, keeping
  its level and the moves it battled with.
- **Your Pokémon & switching partners:** catch **as many of each species as you like** — there's
  no one-of-each limit any more. The **PC Box** (`screens/PC/PCBox.jsx`) looks like the games':
  each region holds **up to 510 Pokémon** (by the Pokémon's own region — its Pokédex number, or its
  regional form, so an Alolan Vulpix goes in Alola), **30 to a Box page** with the region's own
  wallpaper. The **region badges** right under the PC Box title switch regions; **◀ ▶** turn the
  region's pages (Box 1 to 17, 30 each — 510 in all). Tap a Pokémon for its card, as wide as the
  Box: its picture (the forms it can turn into as silhouettes behind it) beside its name, gender,
  level, its held items in a row, and **Make partner**; then a row of details — gender (♂/♀, from its species'
  gender rate and its own id, so it never changes: `genderOf` in `lib/partner.js`), level, ability,
  type, Poké Ball, shiny, and where it came from (caught, or its Mystery Gift). **Make partner**
  swaps it in (your partner goes into the Box). The partner card's bar reads "Partner · Lv.". Pokémon in
  your party (My Team) wear a little Poké Ball mark.
- **The Bag** (`#/bag`, `screens/PC/BagScreen.jsx` — the PC's tabs are now **PC Box, Bag, Team,
  Gifts**): your Poké Dollars and how many items you have, then your items in **pockets by type**
  like the games' Bag — Poké Balls, Medicine, Evolution Items, Held Items, Mega Stones, Z-Crystals,
  Tera Shards, Plates and Other Items — each with its own coloured tab and count. A pocket with **10
  or more** items scrolls inside itself. Tap an item to read what it does. (It replaces the little
  Bag row on the partner card.) Your **TMs** are a pocket of the Bag now (the TM Case: tap one to
  teach it to your partner). A holdable item, opened, says what it would do for your partner and
  can be **given** to it; tapping an **empty held slot** on the partner's card opens the Bag to
  choose (`#/bag/hold`: just the items it can hold, with Cancel) and giving one goes back to the PC
  (`canHold` / `heldNote` in `lib/heldNote.js`). An **evolution item** (stone, evolution item or Link Cable), opened,
  says what it does and — if it works on your partner — **Use on Eevee → Flareon**: your partner
  evolves right there, with the evolution scene (`evolutionWith` / `applyEvolutionItem` in
  `lib/evolveScene.js`); otherwise "It won't have any effect on …".
- **Your partner's gender** (♂ / ♀) shows on its box's bar ("Partner ♀ · Lv. 100") and by its name.
- **Real Gym Badges** (`components/BadgeIcon.jsx`, `src/assets/badges/<region>-<index>.png`, from
  PokéAPI's badge images): every Gym Leader's own badge — Kanto's Boulder Badge to Paldea's Ice Badge
  (Unova: Black & White's; Galar: Sword's) — on the
  region map's Gym pins, the badge you win after a Gym battle, the Trainer tab's badge case (grey and
  faded until earned) and the Leader Dex. Alola's 8 trials give **crystals**: Ilima's star, Lana's
  moon, Kiawe's sun, Sophocles's heart-lock, Acerola's Mimikyu grin and Hapu's scale crystals (from
  your image), plus Mallow's (the star crystal in green) and Mina's (the heart-lock in pink).
- **Rotom introduces every legendary place first** (`useHeardTrials` / `hearTrials` / `trialHeard` in
  `lib/trials.js`): a legendary's place (Kanto's Rocket Hideout, Johto's Bell Tower…) shows on your region
  map only once Rotom has told you about it. The news comes when you're free — after the Hall of Fame
  closes, or the next time you're in that region if it opened while you were away (or before the place
  existed) — and the map picks the new place so you see what's there.
- **Rotom's legendary news pop-up** (`components/RotomNews.jsx`, the Ask Rotom pop-up's look): every
  legendary event — a new place opening up (the Rocket Hideout, the Bell Tower and Whirl Islands, the Max
  Raid Den, Turnback Cave, the Hall of Origin, Team Flare's Lab…), the Zygarde Reassembly Unit, and Shaymin
  joining you — comes as Rotom over a red panel with the legendary (a glowing silhouette until you've met
  it), the news typed out in Rotom's dialogue box, and **Show me on the map!** (the region map, with that
  place picked) or **Got it!**. When it's a legendary's **new location** (and the Hall of Origin, the Reassembly
  Unit), the phone **rumbles**: a long vibration (`rumblePhone` in `lib/buzz.js`) while the phone and
  Rotom's pop-up shake hard and Rotom flashes red. This is the default for any news with a place to show
  on the map, so future legendary locations rumble too; `CLAUDE.md` has the checklist every new
  legendary encounter follows (news + rumble, intro, aura, catch lock, "Caught!" + teleport, its mark).
- **Legendary encounters in Rotom's pop-up**: challenging a legendary (a trial's, Arceus in the Hall of
  Origin) or running into a roaming legendary — Rotom's intro comes in its pop-up, the legendary in color,
  with **Let's go!**.
- **Catch it — no way out** (`lib/legendCatch.js`): once you've beaten a legendary (a trial's, Arceus, a
  roaming one) it's calm and waiting, and you must catch it: like the Pokémon League, the other tabs are
  greyed out, Rotom won't let you leave (no "Proceed"), there's no Scan, no maps and no "Later" — and
  reopening the app takes you straight back to it, on the field, ready for your ball. Once it's caught,
  Rotom's pop-up congratulates you and **teleports you back to the World Map** (a flash of light); what the
  catch opened up (the next legendary, Shaymin…) follows in the pop-up queue.
- **Legendary Marks** (`MARKS` in `lib/ribbons.js`, drawn by `RibbonIcon`): every legendary you catch
  carries its own mark, shown with its ribbons — Mewtwo the **Team Rocket Mark**, Arceus the **Mark of a
  God**, Ho-Oh the Rainbow Wing Mark, Lugia the Guardian of the Seas Mark, Eternatus the Darkest Day Mark,
  Zacian the Hero's Sword Mark, Zamazenta the Hero's Shield Mark, Giratina the Renegade Mark, Dialga the
  Mark of Time, Palkia the Mark of Space, Yveltal the Mark of Destruction, Xerneas the Mark of Life,
  Zygarde the Order Mark, Shaymin the Gratitude Mark, and the roaming birds and beasts their own (Frozen,
  Thunder and Flame Wing; Thunderclap, Volcano and Aurora) — and Hisui's five **Nobles** theirs: Kleavor
  the Lord of the Woods Mark 🪓, Lilligant the Lady of the Ridge Mark 💮, Arcanine the Lord of the Hollow
  Mark 🔥, Electrode the Lord of the Isles Mark ⚡ and Avalugg the Lord of the Tundra Mark 🧊. The Trainer card's **Ribbons & Marks** lists
  them, with a Legendary Marks count. Legendaries caught before marks existed get theirs too
  (`markCaughtLegends`): the one you caught there — not a Mystery Gift — in the ball it needed.
- **Tap a ribbon or mark** (`components/RibbonButton.jsx`, `ribbonStory` in `lib/ribbons.js`): on the
  partner card, in the PC Box and on the Trainer card — Rotom's pop-up shows it big, with its name and
  what it means (a Champion Ribbon: how it's earned; a mark: its legendary's story and where it was caught).
- **Experimentchu, maxed out**: Lv. 100 and max affection, with a **mark for every region** all its own (Kanto's
  Subject 026 Mark 🧪, Johto's Overcharge ⚡, Hoenn's Psychic Surge 🔮, Sinnoh's Spacetime Rift 🕳️, Unova's
  Gene Splice 🧬, Kalos's Mega Core 💠, Alola's Tail Surf Escape 🏄, Galar's Max Voltage 🌩️, Paldea's Tera
  Fusion 💎, Hisui's Ancient Spark ✴️). When it's sent into battle (once per battle) a warning bubble pops
  up — "⚠ EXPERIMENTCHU joins the battle! Warning: an illegal experiment — Subject 026" — while the phone
  shakes and vibrates.
- **Dynamax HP lasts the battle**: Dynamaxing / Gigantamaxing doubles its HP as before, and now the extra HP
  stays after it shrinks back (and if it switches out) until the battle ends — then it's back to normal.
- **Z-Power stays**: after its Z-Move, a Pokémon keeps its Z-Power for the rest of the battle — all its stats
  ×1.25 (`Z_BOOST` in `lib/battle.js`) and an aura in its Z-Crystal's color around it (`.field__zaura`).
- **Max affection**: your Pokémon hops with excitement in battle (little hearts float up), and every Pokémon
  that reaches max affection gets the **Best Friend Ribbon** 🎀 (kept for good).
- **Drag to reorder your team** (My Team; `moveInTeam` in `lib/team.js`): hold a Pokémon a moment (or grab
  its ⠿ right away; with a mouse, just drag) and drop it on another slot to move it there — the slots are
  numbered, and No. 1 leads in Trainer battles. A quick swipe still scrolls the page.
- **Revive in battle** and more medicine: in a battle with your team, the Bag has a **Revive** section — a
  **Revive** (half its HP) or **Max Revive** (all of it) brings a fainted teammate back (it takes your
  turn; in the League its HP carries on). The Poké Mart's Medicine shelf adds **Max Revive** (₽4,000),
  **Max Potion** (full HP), **Full Restore** (full HP + cures any status and confusion), and the drinks
  **Fresh Water** (30 HP), **Soda Pop** (50), **Lemonade** (70) and **Moomoo Milk** (100). A Max Revive also
  wakes a resting partner, like a Revive.
- **Arceus's forms in its HP box**: in the Hall of Origin battle, Arceus's box shows a gem for each of its 18
  forms, in its type's color (dark once beaten) and how many are left — not a Poké Ball, since its forms
  aren't in balls.
- **Frenzied Pokémon have a dark aura** (`.field__aura`): a Hisui Noble, Arceus in the Hall of Origin, and a
  frenzied trial's legendary (Giratina; Ho-Oh and Lugia "in a frenzy") — dark purple flames swirl around it
  and wisps rise off it until it's calmed (or faints, or is in a ball). Its guardians don't have one.
- **"Scan again" is only for the DexNav**: after a Gym, the League, a Hisui Noble or a legendary, the
  button is **🗺 Back to the map** instead; and while a beaten Noble (or legendary) is calm and waiting
  there's no Scan at all — just **Catch** and a card saying it's waiting (Nobles: an Origin Ball).
- **Cloud save** (`lib/cloud.js`, `screens/Trainer/CloudSave.jsx`, at the top of the Trainer Card tab, above the card): a Dexly account
  by email — Firebase Authentication and Firestore over their REST APIs (no SDK). **Register**: your email
  and a password; Rotom emails you a verification link, and the account is ready only once your email is
  verified (open the link — it brings you back to the Trainer page — or tap "I've verified it"; "Send the
  link again" if it's lost). Then Rotom's pop-up asks to back up your adventure. **Sign in** (email +
  password, "Forgot password?" sends a reset link): if your account has a backup, Rotom offers to restore it
  to this phone. Signed in: **Back up now**, **Restore** and the last backup's time. A backup is every
  `dexly:pref:*` key (partner, Box, bag, badges, Pokédex…) in one Firestore document, `saves/{uid}`, readable
  and writable only by you with a verified email (`firestore.rules`). Dexly can finish Rotom's email links itself:
  with the email templates' action URL set to `https://dexly-web.web.app/`, a verification link verifies
  your email right on the Trainer page, and a password reset link lets you choose the new password there. Set up in Firebase: Email/Password
  sign-in and a Firestore database (asia-southeast1) with those rules (`firebase.json`).
- **Friends** (`#/friends` — the Trainer page's **Friends** tab, beside **Trainer Card**; `lib/friends.js`): needs
  your Dexly account (Cloud save). You get a 12-digit **Friend Code** (Copy / Share) and a public Trainer card
  (`profiles/{uid}`: name, partner, Badges, Pokédex, Championships). **Friend requests**: type a Trainer's
  Friend Code → **Send friend request**; they see it on their Friends tab (and a dot on Trainer) with
  **Accept** / **Decline**, and once they accept you're on each other's lists (if you both send one, you're
  friends at once). Requests you've sent wait under "Requests sent" (Cancel). **Remove friend** takes you off
  both lists. **Live friend battles** (like real-world link battles): **⚔️ Battle** on a friend's card sends a
  challenge with your team ("Waiting for them…"); when they **Accept & battle**, you both go straight to the
  Adventure — they get there at once, you're taken there by yourself (from the Friends tab, or tap Rotom's
  notice; Dexly checks every 4 seconds while your challenge waits). **Every Pokémon is Lv. 50 with its best
  stats** — IVs 31 and EVs 252 in every stat, a neutral nature (base stat + 52; HP + 107), whatever its level in
  your game, and its Mega / Tera / other forms too. **Each turn both players choose** (a move — with Mega
  Evolution, a Z-Move, Dynamax/Gigantamax or Terastallizing, each once per battle — or a switch); "Waiting
  for …" shows until the other has chosen, then the turn plays: switches first, then moves by priority, then
  Speed (Quick Claw; a tie is a coin flip). After a knock-out, whoever lost a Pokémon picks the next one. No
  Bag, no bond bonuses (crit, Speed, disobeying), no Strong/Agile Style — a fair fight; Moxie-like abilities
  work for both sides. **Forfeit** (tap twice) gives your friend the win; after a minute of waiting Rotom says
  they may have left. Leaving the Adventure mid-battle doesn't end it — come back and you rejoin. No prize, no
  EXP, no resting afterwards. The one who accepted hosts it: `matches/{id}` holds both teams and the battle as
  their game plays it (`state`, the last `events`, `step`); the other player's choice goes to
  `matches/{id}/choices/{uid}`; the host's game plays each turn (`resolveTurn` with `action.foe`, `lib/battle.js`
  `pvpTurn`) and the other sees it from their side (`flipBattle` / `flipEvent`). Friend requests and challenges
  go through each Trainer's inbox (`inbox/{uid}/items`), which Dexly checks every 12 seconds while the app is
  open and on screen (and as soon as you come back to it): a friend request, a challenge or an accepted
  challenge shows up by itself — a Rotom notice slides in at the top of any screen (`FriendAlerts`), and the
  Friends tab updates on its own (↻ Refresh still checks right away). Firestore rules: profiles readable by
  signed-in Trainers and writable by their owner; friend lists private; inbox items written only by their
  sender; a match read and updated only by its two Trainers, each writing only their own choice.
- **Housekeeping** (Dec 2026): lint is clean (no warnings); the evolution scene's store moved to
  `lib/evolveScene.js` and badge art to `lib/badgeArt.js` (component files export only components);
  and dead code removed (the old My Team legendary/mythical checkboxes' store and hook, the offline
  music renderer, unused helpers). (Loading each screen on demand was tried and undone: split CSS
  loaded out of order — pages lost their spacing — and a stale app could fail to load a screen.)
  Lint now also checks for undefined names (`no-undef`, browser globals) — the PC went blank when an
  evolution item was in your bag because one import was lost in this cleanup — and a screen that crashes
  shows Rotom's "Something went wrong" with **Try again** (`ScreenErrorBoundary`) instead of a blank page.
- **Speech bubbles** (`SpeechBubble` in `Adventure.jsx`): what a Gym Leader, the Elite Four or a Champion
  says pops up in a bubble beside them on the field, not in Rotom's line — when they challenge you, and
  again once you've beaten them (they stay on the field, in front of your Pokémon, to say it).
- **No way out of the Pokémon League** (`enterLeague` / `leagueRunOf` in `lib/league.js`), in every region:
  the moment you tap **Enter!** at the League (even before the first Elite Four battle or its gatekeeper —
  that first challenge screen has no Leave either), you're in — every battle follows the
  last straight away (no Leave, no maps, no running, no Scan — between battles a **"Preparing for the
  next battle…"** card with a wobbling Poké Ball says who's waiting), the other tabs are greyed out and Rotom stops
  you if you try them (no "Proceed"), and closing and reopening the app lands you back in the
  League, at your next battle. It ends when you beat the Champion (or win your title defense) — or
  lose.
- **Every kind of Poké Ball** (`lib/balls.js`): the Poké Mart sells them all but the Master Ball (and
  the Strange and Cherish Balls) — Premier, Safari, Sport, Net, Dive, Lure, Nest, Repeat, Timer,
  Quick, Dusk, Fast, Level, Heavy, Love, Moon, Dream, Friend, Luxury and Heal Balls, and the **Beast
  Ball** once you're Alola's Champion. Each catches as in the games (`ballBonus`): Net ×3.5 on Bug
  and Water types, Quick ×5 on the first turn, Timer up to ×4 as the battle goes on, Dusk ×3 at
  night, Repeat ×3.5 on a species you've caught, Level up to ×8, Nest up to ×4 on low levels, Fast
  ×4 on fast Pokémon, Dream ×4 on a sleeping one, Moon ×4 on Moon Stone evolvers, Love ×8 on your
  own species, Heavy ×2.5 on Rock / Steel / Ground types, Beast ×5 on Ultra Beasts (×0.1 on the
  rest); Friend and Luxury Balls make the Pokémon friendlier from the start. The battle Bag shows
  each ball's catch rate right now.
- **Hisui's own balls** (a **Hisui Balls** shelf at the Mart): in Hisui only its own balls work —
  Poké, Great and Ultra Balls (Hisui), the Feather, Wing and Jet Balls for Flying types, the Heavy
  (Hisui), Leaden and Gigaton Balls for the rest — and they work nowhere else. Hisui's **Noble
  Pokémon, Arceus and Giratina** can only be caught with an **Origin Ball** (100%; never sold —
  Rotom has one for you). The legendaries caught "with any ball" elsewhere can't be caught with
  Hisui's balls.
- **Every team member's own gimmicks** (`gimmicks` in `lib/battle.js`): in a battle, **each** of your
  Pokémon can Mega Evolve, Gigantamax, use a Z-Move and Terastallize — once each, with what it
  holds — instead of one of each for the whole team. (Mega Evolution and Gigantamax still don't
  mix on the same Pokémon, except Experimentchu.) Trainers you battle still get one of each.
- **Managing the PC Box** (`screens/PC/PCBox.jsx`): **Sort** by Dex number, level, recently caught
  or name, and **Show** everyone, shiny ones, the ones in your team, the ones holding items, or one
  type. Tap a Pokémon's ✎ to give it a **nickname** (up to 12 letters; empty for its species name;
  a special one's name is fixed — `renameOwned`). **Release** one from its card, or tap **Select**,
  tick several and release them together; you're asked first (and warned if any are shiny, a
  Mystery Gift or in your team). Released Pokémon are gone for good — **nothing in return** — and
  leave your team too (`releaseOwned`, `dropFromTeam`).
- **Your team learns moves** (`teamLearns` in `screens/PC/Adventure.jsx`): when Trainer battle EXP
  levels up your team, each Pokémon learns the moves it reaches at its new levels — straight into
  a free slot, or, with 4 already, you choose what to forget (the same "forget a move?" panel, now
  for any of your team).
- **The Shiny Charm** (`shiny-charm`, a key item): catch all 1,025 Pokémon and Rotom gives it to
  you — shiny Pokémon three times as often in the Adventure. The Trainer card shows your progress
  toward it.
- **Team EXP from Trainer battles** (`teamExp` in `screens/PC/Adventure.jsx`, `gainExpOwned` in
  `lib/partner.js`): win **any** Trainer battle — a Trainer you meet with the DexNav, a Gym Leader,
  one of the Elite Four, a Champion, a legendary's trial, Arceus (and any Trainer battle added
  later: it all goes through `finishTrainer`) — and **every Pokémon in your team that battled and
  is still standing gets EXP**, like an Exp. Share: 9 EXP per level of each of the Trainer's
  Pokémon (×1.5 for the Elite Four, Champions and legendaries; ×1.5 more holding a **Lucky Egg**).
  Your partner gets it only if it's in your team (with no team, it battles alone and gets it). Your
  partner can evolve from it; a Box Pokémon ready to evolve does so when you next open the PC.
  An **Amulet Coin** held by any Pokémon that battled doubles a Trainer battle's prize money (and,
  held by your partner, a wild battle's); a Lucky Egg on your partner gives ×1.5 EXP in wild battles.
- **The Poké Mart** (`screens/PC/PokeMart.jsx`): its **shelves** match the Bag's pockets — Poké
  Balls, Medicine, Evolution, Held Items, Mega Stones, Z-Crystals, Tera Shards, Other — as a row of
  tabs (an item from each, its colour, how many it has); a **search** box looks through every
  shelf. Tap an item to open it: what it does (a held item: what it would do for your partner,
  when that says more), how many are in your Bag, and **how many to buy** (− / + / Max — up to 99,
  or what you can afford) with the total on the Buy button; it says how much more you need when
  you're short. A shelf shows 5 items at a time and scrolls inside itself for the rest.
- **App version on the phone's chin** (under the DEXLY wordmark, `PhoneShell.jsx`): `v1.0.N` —
  package.json's major.minor and N, the number of commits (`appVersion` in `vite.config.js`;
  the deploy workflow checks out the whole history for it), so every push is a new version.
- **Region badges** (`components/RegionIcon.jsx`, `assets/regions/`): each region's own Pokédex
  device (Kanto's, Johto's… Alola's Rotom Dex, Galar's Rotom Phone; Hisui's bound Pokédex and
  Paldea's Rotom Phone drawn to match) as white line art on a round red badge, yellow when picked.
  They're the PC Box's region buttons and the region filter of the Pokédex and the Who's That
  Pokémon? quiz (wrapped in rows, like the PC's), each with its count. Each keeps its own level, EXP, moves,
  bond and rest timer; a caught Pokémon starts shy, so it may not always obey at first. Time
  spent in the Box doesn't count as missed visits. Releasing your partner makes the first
  Pokémon in the Box your partner.
- **Poké Balls** (`ballOf` in `lib/partner.js`): each Pokémon remembers the ball it was caught in
  (Poké, Great, Ultra or Master Ball); your starter is in a Poké Ball and Mystery Gift Pokémon in a
  Cherish Ball. Its ball shows by its name in the PC Box list and on your partner's card, by your
  team in a Trainer battle's line-up, and as the party icons in Trainer battles (grey once it
  faints) — Trainers use their own balls (Youngsters and Lasses Poké Balls, Rangers and Pokémon
  Trainers Great Balls, Ace Trainers Ultra Balls).
- **What they hold, at a glance** (`screens/PC/BoxPortrait.jsx`): each Pokémon in the list
  breathes like the Pokédex's cards (each at its own pace) and shows its held item's icon in the
  top-right corner. The form it can turn into stands behind it as a glowing silhouette: its **Mega form**
  (holding its own Mega Stone; purple glow), its **Gigantamax form** (Max Soup; red, bigger),
  **Ash-Greninja** (Battle Bond; blue), **Terapagos's Stellar Form** (Stellar Tera Shard; rainbow)
  and **Ogerpon's masked forms** (a mask; its type's colour). A **Z-Crystal** gives it a blazing
  Super Saiyan aura in the crystal's type colour — its outline flaring up, flame tongues and rising
  sparks; a **Tera Shard** turns it crystalline — glinting facets over its body in the Tera Type's
  colour, a shine sweeping across, a crystal edge and crystal shards twinkling up around it — with
  its Tera Jewel crown floating above it as a silhouette in the Tera Type's colour (Stellar:
  rainbow); the **Seed of Mastery** puts it in an old film — sepia, grain, flicker and scratches —
  switching between **Strong Style** (a red brush band along the bottom, a red glow) and **Agile
  Style** (blue, with afterimages); a **shiny** Pokémon has golden stars twinkling around it.
  **Terapagos** can only use the **Stellar Tera Shard** — its Tera Type is locked to Stellar, so
  other shards do nothing for it (in battle or in the PC).
- **Up to 6 held items** (`HELD_SLOTS`, `heldIds`, `slotsOpen` in `lib/held.js`): the PC Box shows 6
  **held item slots**, unlocked one by one, in order, per Pokémon — slot 1 is open from the start;
  slot 2 needs **max affection** (5 hearts), slot 3 **Lv. 100**, slot 4 **₽999,999** (paid when you
  unlock it), slots 5 and 6 **Lv. 150** and **Lv. 200** (Level Break, a feature still to come — the
  highest level is 100). A locked slot is **red** with a lock and its requirement; once the
  requirement is met it turns **blue** — tap "Unlock!" (the next slot only) to open it. An open slot
  shows its item (Take) or an empty box (tap to give an item). Experimentchu has all 6 open. A
  Pokémon holds up to 6 different items and all their effects work
  together in battle (Leftovers + Life Orb + a type booster…) and show together in the PC Box list
  (all their icons, and every silhouette, aura, crystal and film at once). Gimmicks combine: a
  **Z-Move**, **Strong / Agile Style** and **Terastallizing** all work while Mega Evolved or
  Gigantamaxed (a Z-Move takes over a Max Move for its turn; style works with Z- and Max Moves too);
  holding a **Mega Stone and Max Soup**, it can Mega Evolve **or** Gigantamax in a battle — once one
  is used, the other isn't. Holding both Mega Stones (X and Y), you pick **Mega Evolve X** or **Y**.
  Used-up items (berries, Focus Sash) are removed after the battle. **Aloraichium Z** (gift only —
  like every exclusive Z-Crystal, never sold): Alolan Raichu's Thunderbolt becomes Stoked
  Sparksurfer (175, paralyzes).
- **Shiny Mewtwo with Mewtwonite X & Y** (Mystery Gift, `public/mystery-gifts.json`): Lv. 70, its
  hidden ability Unnerve, both Mega Stones — and shiny (a Mewtwo received before it was shiny is
  shiny now too: `withAbility` in `lib/partner.js`).
- **Special Alolan Raichu "Experimentchu"** (Mystery Gift, a secret code): a one-of-a-kind shiny Alolan
  Raichu (Lv. 50; Thunderbolt, Psychic, Surf, Quick Attack) holding **Raichunite X, Raichunite Y,
  Aloraichium Z, Max Soup, the Seed of Mastery and an Electric Tera Shard** — and it breaks every
  rule: it Mega Evolves (X or Y) as an Alolan form, **Dynamaxes** (grows huge
  as it is, even as a Mega — it has no Gigantamax form), uses Strong / Agile Style (not being
  Hisuian), and can do it all in one turn — Mega Evolve, Dynamax, Terastallize, a Z-Move in Strong
  Style — with every multiplier stacking (its Z- and Max Moves are Plus Moves too: "Stoked
  Sparksurfer+ in Strong Style!"). All its buttons — Mega Evolve, Dynamax, Z-Move, Terastallize and
  Strong or Agile Style — can be on at once for the same move. Dynamaxed, its Electric Max Move is its
  own **Max Sparksurf** (Alolan Raichu surfing through a storm; lowers Speed), and its Z-Move becomes
  **Max Stoked Sparksurfer** (210 power, paralyzes). Its name can't be changed (★ Special in the PC
  Box).
- **Ogerpon's masks** (Poké Mart → Held items, ₽10,000 each): Wellspring, Hearthflame and
  Cornerstone Mask — worn by Ogerpon, its moves are 20% stronger.
- **Evolution for every Pokémon** (`lib/evolution.js`, rules from PokéAPI's `pokemon_evolution`
  table in `dexStats.js`):
  - **Level-up:** at its level (Caterpie 7, Charmander 16, Magikarp 20…); some only **by day or
    at night** (device clock: day 6:00–17:59; the Adventure shows ☀ Day / ☾ Night, e.g.
    Rockruff); **friendship** ones need a strong bond, 4+ hearts (Pichu; Eevee → Espeon by day,
    Umbreon at night), and **Sylveon** also needs a Fairy-type move. Branches like Wurmple and
    Tyrogue are a surprise.
  - **Ready when caught:** a Pokémon caught (or gifted) at or above the level it evolves at —
    a Lv. 30 Charmander — evolves when you open the PC Box ("What? Charmander is evolving!"),
    one after another, with the evolution scene (`BoxEvolutions` in `EvolveItems.jsx`); same
    rules (day/night, friendship), and it keeps going if it's ready for its next stage too.
  - **Evolution stones & items** (Fire, Water, Thunder, Leaf, Ice, Moon, Sun, Shiny, Dusk, Dawn
    Stones; Sweet/Tart/Syrupy Apples, Cracked Pot, Unremarkable Teacup, Metal Alloy, Black
    Augurite, Peat Block, Auspicious/Malicious Armor) and the **Link Cable**, which triggers
    every trade evolution (Kadabra, Machoke, Graveler, Haunter, Onix, Scyther, Karrablast…).
    ₽3,000 each, sold only at the Poké Mart (never gifts or finds). Use them from the PC Box
    card ("Use an evolution item"): it lists which of your Pokémon — partner or Box — each one
    works on, then plays the evolution.
  - Not included: held items, and gimmick evolutions (spinning, party members, special places,
    rain, upside down, Runerigus-style conditions…) and regional forms. A nickname stays.
- **Catch rule:** you can't catch a species you have right now (your partner or in your Box).
  If yours evolved or you released it, you can catch that species again.
- **Pokédex: seen & caught** (`lib/dexProgress.js`): Pokémon you meet in the Adventure are
  *seen* (eye mark), ones you've had — your starter, catches, evolutions — are *caught* (Poké
  Ball mark), on the list cards and on each entry, with totals under the Pokédex title and a
  filter (All / Caught / Seen / Not seen). It never goes back, even after a release.
- **Partner stats** (PC Box card): HP, Attack, Defense, Sp. Atk, Sp. Def and Speed at its level —
  the same numbers battles use — with bars, base stats, base stat total and its types; holding
  its own Mega Stone, **Preview Mega Evolution** shows the Mega's types and stat gains.
- **Held items** (`lib/held.js`): give your partner one item to hold from the PC Box card
  ("Held item": Give / Swap / Take; it keeps it, also in the Box). Poké Mart only (sections:
  Everyday, Evolution, Held items, Z-Crystals, Mega Stones); wild Pokémon hold nothing.
  - **Battle items:** type boosters (Charcoal, Mystic Water, Miracle Seed… ×1.2 for their type),
    Leftovers (1/16 HP a turn), Life Orb (×1.3, loses 1/10 HP per attack), Expert Belt (super
    effective ×1.2), Muscle Band / Wise Glasses (physical / special ×1.1), Quick Claw (20%
    first), Scope Lens (crits ×2), Focus Sash (survives a knockout at full HP), Shell Bell (heals
    1/8 of damage dealt), Oran / Sitrus Berry (heal at half HP), Lucky Egg (EXP ×1.5), Amulet
    Coin (prize money ×2). Berries and the Focus Sash are used up.
  - **Z-Crystals** (Normalium Z … Fairium Z, ₽5,000): a **Z-Move** button appears in battle when
    your partner knows a damaging move of the crystal's type; turn it on and that move becomes
    its Z-Move (Inferno Overdrive, Hydro Vortex…) with the games' Z power (100–200 from the
    move's power), never missing — once per battle. Each type has its own Z-Move animation
    (`components/ZMoveEffect.jsx`, canvas): a white-hot charge (Normal), a giant fireball
    (Fire), a whirlpool (Water), blooming flowers and a beam (Grass), lightning strikes
    (Electric), ice shards and crystal spikes (Ice), a flurry of punches (Fighting), acid rain
    and bubbles (Poison), split ground and flying rocks (Ground), a sky dive (Flying), psychic
    waves (Psychic), spinning silk (Bug), a falling boulder (Rock), ghostly hands in the dark
    (Ghost), a soaring dragon aura (Dragon), a black hole (Dark), a steel drill and sparks
    (Steel), pink sparkles (Fairy); Ground, Rock and Fighting also shake the field. Your partner cries out as it gathers its Z-Power. **Z-Move sound:** gathering
    Z-Power has a rising roar and power-up chord (`sfxZPower`), and each type's Z-Move has its own
    sound (roaring flames, swirling water, crackling lightning, chiming ice, a rumbling quake…)
    before a big impact (`sfxZMove`); the damage lands with the impact.
  - **Event Z-Crystals** (`EVENT_Z_CRYSTALS` in `lib/held.js`): distribution-only — never sold in
    the Poké Mart or found as a random present; they come only from Mystery Gift. Each powers one
    move of one Pokémon into its own Z-Move. **Pikashunium Z**: held by Pikachu in a Cap or Partner Pikachu,
    Thunderbolt becomes **10,000,000 Volt Thunderbolt** (Special, power 195, high critical-hit
    ratio). Its own animation: the sky goes dark, seven cap-coloured sparks spiral into Pikachu as it
    charges, it fires seven rainbow bolts into the sky and they crash down on the foe as one colossal
    thunderbolt with a white-out flash, rainbow shock rings and a shaking field (≈3 s); its own sound:
    a squeaky "pi-ka" over a rising hum and crackles, seven zaps climbing a scale, then a huge
    thunderclap and rumble. Any other Pokémon holding it gets no Z-Move.
  - **Mega Stones** (from Venusaurite to Baxcalibrite, ₽8,000; Legendary and Mythical Pokémon's
    stones — Mewtwonite X/Y, Latiasite, Latiosite, Diancite, Zygardite, Heatranite, Darkranite,
    Magearnite, Zeraorite — and Floettite aren't sold, only gifted): when your partner holds its
    own stone, a **Mega Evolve** button appears; turn it on and before your next move it Mega
    Evolves (sprite, types and stats from PokéAPI's Mega forms; HP stays) until the battle
    ends — once per battle. It plays a **Mega Evolution scene** (`components/MegaEvolveEffect.jsx`):
    the field darkens, rainbow ribbons spiral in like a double helix, a shell of light closes
    around your partner (its Mega Stone glowing above it) and bursts to reveal the Mega form with the
    Mega Stone shining above — with its own
    soundtrack (Key Stone chime, rising arpeggio and chord, burst fanfare: `sfxMegaEvolve`), then the
    Mega form's own cry. Regional forms can't Mega Evolve.
- **Move animations & sounds** (`lib/moveFx.js`, `components/MoveEffect.jsx`, `sfxMove`): every
  move — yours and the wild Pokémon's — plays its own animation and sound before it lands, worked
  out from its name, type and category. Contact moves lunge at the foe and land as a type-coloured
  burst, a fist (punches), a foot (kicks), claw marks (slashes, claws, cuts), snapping jaws (bites,
  fangs) or a flurry of hits (multi-hit moves); special moves travel as a stream of flames, water,
  leaves, ice shards, wind or sparkles, a ball (Shadow Ball, Sludge Bomb, Electro Ball…), a beam
  (Ice Beam, Solar Beam, Flash Cannon…), a lightning bolt, sound waves and notes (Hyper Voice, Bug
  Buzz, Growl…), things falling from the sky (Thunder, Blizzard, Rock Slide) or bursting from the
  ground (Earthquake shakes the field, Stone Edge); draining moves pull green orbs back to the user;
  status moves glow on the user with rising arrows or healing crosses, or roll waves at the foe
  with sinking arrows. Each has its own sound: a whoosh, a charging ball, a humming beam, crackles,
  chirps, a rumble — with its type's flavour (roaring fire, splashing water, buzzing bugs, chiming
  ice…) and how it lands (a punch thud, claw swishes, a crunch, a quake). The damage, HP and stat
  changes show when it lands.
- **Mystery Gift** (the PC's **Gifts** tab: `screens/PC/GiftsScreen.jsx`, `lib/mysteryGift.js`): **Get via Internet** connects and fetches
  the gift list fresh from Dexly's site (`public/mystery-gifts.json` — add a gift there and it
  goes out without an app update; `from`/`until` dates optional). Each gift can be received
  once: a Pokémon goes to the PC Box (marked 🎁, even if you already have one) and items to the
  Bag, with a gift-opening animation (a gift Pokémon can come holding an item: `pokemon.held`).
  **Received gifts** lists every gift you've received, newest first: its Pokémon (shiny ✨, level),
  items and the day you got it. **Get with Code**: type a Mystery Gift code (case, spaces and dashes don't matter) to receive a
  gift that's only for code holders — a gift with a `code` in the JSON isn't listed otherwise.
  Gift Pokémon can be shiny (`pokemon.shiny`) and have a set ability (`pokemon.ability: "hidden"`
  or `pokemon.abilitySlot`). Out now: **Enamorus (Lv. 50) holding the Seed of Mastery** (Springtide Storm, Moonblast,
  Extrasensory, Crunch), **Terapagos (Lv. 50) holding a Stellar Tera Shard** (Tera
  Starstorm, Tera Blast, Earth Power, Ancient Power), **Partner Pikachu (Lv. 50) holding Pikashunium Z**
  (Thunderbolt, Quick Attack, Iron Tail, Electro Ball). Only the original Pikachu and Eevee
  evolve: Pikachu in a Cap, Cosplay Pikachu, Partner Pikachu / Eevee and other special forms don't,
  and evolution items aren't offered for them. The PC Box only lists the evolution items your
  partner can use right now (to evolve a Pokémon in your Box, make it your partner first), **Mewtwo
  (Lv. 70) with its hidden ability Unnerve, Mewtwonite X and Mewtwonite Y** — give it either stone
  to Mega Evolve into Mega Mewtwo X or Y — **Kubfu (Lv. 30) holding Max Soup, with the Scroll of
  Darkness and the Scroll of Waters** (use either from the PC Box: Darkness → Single Strike Urshifu,
  Waters → Rapid Strike Urshifu) — and, with the code **BATTLEBOND**, a **shiny Greninja
  (Lv. 50) with Battle Bond** (Water Shuriken, Night Slash, Aerial Ace, Double Team); with the code
  **ETERNALFLOWER**, **Eternal Flower Floette (Lv. 50) holding Floettite** (Light of Ruin,
  Moonblast, Petal Blizzard, Psychic) — it Mega Evolves into Mega Floette (Floettite works only for
  Eternal Flower Floette) and, like the games, can't evolve; with the code **REDGYARADOS**, a
  **shiny Gyarados (Lv. 50) with its hidden ability, Moxie, holding a Master Ball** (Waterfall, Ice Fang, Dragon Dance, Crunch) —
  take the Master Ball in the PC Box and it goes to your Bag; thrown in battle it **always
  catches** (event only, never sold).
- **Gigantamax** (`lib/gmax.js`): a Pokémon with a Gigantamax form (Venusaur, Charizard,
  Blastoise, Butterfree, Pikachu, Meowth, Machamp, Gengar, Kingler, Lapras, Eevee, Snorlax,
  Garbodor, Melmetal, the Galar starters, Corviknight, Orbeetle, Drednaw, Coalossal, Flapple,
  Appletun, Sandaconda, Toxtricity, Centiskorch, Hatterene, Grimmsnarl, Alcremie, Copperajah,
  Duraludon, both Urshifu) holding **Max Soup** (event item) gets a **Gigantamax** button in battle
  (with the Dynamax Band; once per battle): turn it on — the
  move buttons show their Max Moves — and pick a move. It Gigantamaxes first: the sky turns red, Dynamax clouds roll in, energy pours down and it bursts out as its huge
  Gigantamax form (its back sprite, like your other Pokémon) with a red glow and its **Gigantamax
  roar** — its cry, deeper and slower with a booming echo (`components/GigantamaxEffect.jsx`, `sfxGigantamax`: rumble, red
  lightning, rising roar, colossal boom). Its HP doubles and its moves become **Max Moves** (Max
  Flare, Max Geyser… with the games' power and stat effects), its own type's moves its **G-Max
  Move** (G-Max Wildfire, Gold Rush, Rapid Flow… with their effects: lingering flames / vines /
  rocks, extra prize money, healing, stat drops, crits up), status moves **Max Guard**. After 3
  moves it returns to normal size (HP halves back; `sfxGmaxEnd`), and always after the battle. Each
  G-Max Move has its own animation (`components/GMaxMoveEffect.jsx`): a ring of fire pillars, giant
  vines, water cannons, a lightning storm, a shower of coins, giant fists, ghostly eyes, bubbles, an
  aurora, hearts, berries, a tornado, gravity rings, a sandstorm, a giant fireball or water beam,
  steel spikes… — and its own sound on top of the Max Move boom. Max Moves have their type's.
- **Terastallization** (`lib/tera.js`): a Pokémon holding a **Tera Shard** (Poké Mart → Tera
  Shards: one per type, ₽6,000; the **Stellar Tera Shard** is Mystery Gift only) gets a
  **Terastallize** button in battle with the Tera Orb (`components/TeraIcon.jsx`; once per battle).
  The Stellar Tera Shard has its own picture (`src/assets/items/stellar-tera-shard.webp`). Turn it on and pick a move: crystal shards gather into a crystal shell around it that
  shatters (`components/TeraEffect.jsx`, `sfxTerastallize`: climbing crystal chimes, a glassy
  shimmer, a shattering chord, then its cry), and it stays Terastallized for the battle — crystal
  glints sweep across it and its **Tera Jewel crown** floats above its head — each type its own
  crown (`src/assets/tera/<type>.webp`: a sword for Steel, a candelabra for Fire, a fountain for
  Water, balloons for Flying…), Stellar the Tera crystal.
  Its type becomes its Tera Type and moves of that type get stronger (×1.5, or ×2 if it was already
  its type; it keeps its old types' boost too); Tera Blast becomes its Tera Type (physical when its
  Attack is higher). The moves its Tera Type boosts glow on the move buttons — in its Tera Type's
  colour with a crystal shine sweeping across, and the boost shown (Tera Orb ×1.5 / ×2) — as soon
  as Terastallize is turned on and for the rest of the battle (Stellar: its Stellar moves, with a
  rainbow glow). **Stellar** keeps its types but boosts every move — its own types ×2, others
  ×1.2, Stellar moves ×1.5 — and turns Tera Blast and Terapagos's Tera Starstorm into Stellar moves
  (Stellar moves hit every type normally); Terapagos becomes its Stellar Form. **Tera Shift**
  (Terapagos's ability): as it comes into battle — at the start, or sent in later in a Trainer
  battle — it transforms into its Terastal Form (with that form's stats; crystal scene and its cry),
  stays in it if it switches out and back in, and goes back to normal after the battle. A Trainer's
  Terapagos does it too.
- **Your Trainer name and gender** (`components/TrainerNameDialog.jsx`, `lib/trainerProfile.js`,
  prefs `trainerName` / `trainerGender`): before your first Adventure a pop-up asks your name (up
  to 12 characters) and whether you're **Male ♂ or Female ♀** — the FireRed / LeafGreen hero and
  heroine, picked from their artwork (`src/assets/trainer-male.png`, `trainer-female.png`); in
  battle you're their Poké Ball throw from behind (`throw-male.png`, `throw-female.png`: 5 frames of
  256 × 216). There's no neutral look any more: if your gender isn't male or female (never set, or
  the old neutral one) the pop-up asks again — just your gender, your name shown locked. **Your name
  is set once and can't be changed.** Your gender can be changed only on the **Trainer Card** (tap
  your name), never in the Adventure; the Trainer Card shows your artwork, zoomed in on the top half (still, no animation). Before a battle — exploring, scanning, a wild Pokémon or a
  Trainer in sight — **you** stand on your platform (the throw's first frame, breathing) with a box
  showing your name and your team's Poké Balls instead of your Pokémon's name and HP; your Pokémon
  only appears when you send it out. Trainers say they want to battle you by name, and the line-up
  shows "<name>'s team".
- **Sending out your Pokémon** (`components/SendOutEffect.jsx`, the throw sprite of your look):
  when a wild or Trainer battle starts, and whenever you switch Pokémon in a Trainer battle, you
  (seen from behind, on your platform) wind up and throw its Poké Ball — the ball it was caught in —
  which arcs onto the field and bursts open in a white flash, ring and sparks; your Pokémon pops
  out of the light, cries, and you step aside (`sfxSendOut`: whoosh, click, burst). A shiny Pokémon's
  sparkles, burst of stars and shiny sound only start once it's fully out of its ball.
- **Form cries** (`playPokemonCry` in `lib/cry.js`): your Pokémon, wild Pokémon and gifts cry with
  their form's own cry when it has one — Partner Pikachu's "Pika pika!", regional forms' — else
  their species'.
- **Still sprites move too:** a Pokémon with no animated sprite (Terapagos, some forms) shows its
  still picture with a gentle idle motion — breathing, bobbing and swaying — in battle and as your
  partner in the PC Box.
- **Plus Moves** (Mega Evolution): once your partner has Mega Evolved, its damaging moves are Plus
  Moves — ×1.3 damage. The move buttons show "Flamethrower+" with a shifting Mega-rainbow glow and
  "Plus ×1.3" (as soon as Mega Evolve is turned on); using one bursts pluses and Mega energy from
  your partner with a bright Mega chime (`sfxPlus`), and Rotom says "Charizard used
  Flamethrower+!". Battle Bond's Ash-Greninja isn't Mega Evolved, so it doesn't get them.
- **Strong Style & Agile Style** (`lib/mastery.js`, like Legends: Arceus): a Hisuian Pokémon — a
  Hisuian form or one first found in Hisui (Wyrdeer, Kleavor, Ursaluna, Basculegion, Sneasler,
  Overqwil, Enamorus) — holding the **Seed of Mastery** (Mystery Gift only; never sold;
  `src/assets/items/seed-of-mastery.webp`) gets
  **Strong Style** and **Agile Style** buttons in battle, for any move, every turn. **Strong
  Style**: the move hits ×1.5, but it leaves an opening — the wild Pokémon then attacks twice in a
  row. **Agile Style**: the move hits ×0.75, but your partner moves twice in a row before the wild
  Pokémon acts — after the Agile Style move, you choose its second move (any move; no style), then
  the wild Pokémon moves. Choosing one plays a cut-in like Legends:
  Arceus: the field goes dark and an ink-brush band sweeps across with your partner's face turned to
  you (its official artwork) and "Strong Style" / "Agile Style", in an old-film look — sepia,
  grain, flicker, scratches and a vignette. Strong slams down in red with impact lines and a shake;
  Agile whips in from the side in blue with speed lines and an afterimage — and your partner cries
  out (its cry a little deeper for Strong, quicker for Agile). Then Rotom says
  "Enamorus used Moonblast in Strong Style!", with its sound (`sfxStyle`: a taiko hit and low swell
  / quick whooshes and a bright flick); your partner glows red or leaves blue afterimages that turn,
  and the move buttons show ×1.5 or ×0.75 ×2.
- **Battle Bond** (Greninja's ability): the gift is a regular shiny Greninja; the first time it
  takes damage in a battle (and stays standing), it "became fully charged due to its bond with its
  Trainer" and turns into **Ash-Greninja**, changing back to normal when the battle ends —
  Ash-Greninja's stats (Atk 145, Sp. Atk 153, Speed 132) and a Water Shuriken that's 20 power and
  always hits 3 times. Its scene (`components/BattleBondEffect.jsx`): the field dims, a column of
  water spirals up around Greninja, a giant water shuriken forms on its back and the water bursts
  to reveal Ash-Greninja, who then cries out; its sound (`sfxBattleBond`): rushing water, a climbing heroic arpeggio,
  then a splash and a bright chord.
- **Status conditions** (`lib/conditions.js`, from PokéAPI's move meta: ailment, ailment chance,
  flinch chance): moves can **burn** (1/16 HP each turn, physical damage halved), **poison** (1/8
  each turn; Toxic and Poison Fang badly poison: 1/16, 2/16, 3/16…), **paralyze** (Speed halved,
  25% chance it can't move), put to **sleep** (1–3 turns) or **freeze** (20% chance to thaw each
  turn; using a Fire move or being hit by one thaws it). **Confusion** (2–5 turns) makes it hurt
  itself 1 in 3 times; **flinching** skips its move that turn. One status at a time; Fire types
  can't be burned, Poison/Steel poisoned, Electric paralyzed, Ice frozen, and Thunder Wave doesn't
  affect Ground types. Status moves (Thunder Wave, Will-O-Wisp, Toxic, Hypnosis, Confuse Ray,
  Swagger…) can now be learned and are used by wild Pokémon too. **Rest** heals fully and sleeps
  for 2 turns. A status badge (BRN/PSN/PAR/SLP/FRZ) shows next to the name; each status has its
  own effect and sound (`components/StatusEffects.jsx`, `sfxStatus`): flames, poison bubbles,
  sparks, drifting Z's while asleep, a frost coat while frozen, stars when confused. Status
  medicine in the Poké Mart and the Bag during battle: Antidote, Paralyze Heal, Awakening, Burn
  Heal, Ice Heal, Full Heal (cures confusion too); a held **Lum Berry** (₽800) cures it once by
  itself. A wild Pokémon that's asleep or frozen is easier to catch (×2.5; ×1.5 for other statuses).
- **Abilities** (`lib/abilities.js`, from PokéAPI's pokemon_abilities table): every Pokémon you own
  has an ability, shown with what it does on the PC Box card (marked **Hidden ability** when it is).
  Each keeps its ability slot (1 or 2 regular, or hidden), so it keeps it when it evolves. Wild
  Pokémon have one of their regular abilities at random — never their hidden one — and keep it
  when caught. **Ability Capsule** (₽10,000) switches to the other regular ability; **Ability
  Patch** (₽30,000) switches to the hidden ability, or back — Poké Mart → Abilities, used from
  the PC Box card.
- **Abilities in battle** (`lib/abilityEffects.js`): your partner's and the wild Pokémon's
  abilities work in battle, with an **ability pop-up** like the games — a red banner with the
  Pokémon's name and its ability slides out by its HP box, with a whoosh and a ding (`sfxAbility`).
  As the battle starts (and in Trainer battles, whenever a Pokémon is sent in): **Intimidate** (Attack −1; not on Inner Focus, Oblivious, Own Tempo,
  Scrappy; Guard Dog raises Attack, Rattled Speed), **Pressure**, **Unnerve** (no Berries),
  **Mold Breaker**/Teravolt/Turboblaze (ignore the other's abilities that would stop their moves),
  **Intrepid Sword**, **Dauntless Shield**, **Frisk**. Stronger moves: **Blaze/Torrent/Overgrow/
  Swarm** (×1.5 at ⅓ HP), **Huge Power**/**Pure Power**, **Guts** (no burn penalty), **Hustle**,
  **Technician**, **Adaptability**, **Iron Fist**, **Strong Jaw**, **Mega Launcher**, **Sharpness**,
  **Tough Claws**, **Reckless**, **Sheer Force**, **Tinted Lens**, **Sniper**, **Super Luck**,
  **Skill Link**, **Compound Eyes**, **No Guard**, **Scrappy**, **Pixilate/Refrigerate/Aerilate/
  Galvanize**, type boosters (Water Bubble, Steelworker, Transistor, Dragon's Maw…), **Protean**/
  **Libero** (changes type once). Taking less: **Thick Fat**, **Heatproof**, **Multiscale**,
  **Filter**/Solid Rock, **Fur Coat**, **Ice Scales**, **Fluffy**, **Marvel Scale**, **Battle
  Armor**/Shell Armor (no crits), **Sturdy** (survives a hit from full HP), **Wonder Guard**.
  Soaking up moves: **Levitate**, **Volt/Water Absorb**, Dry Skin, Earth Eater, **Flash Fire**,
  Well-Baked Body, **Lightning Rod**, **Storm Drain**, **Sap Sipper**, **Motor Drive**. On contact:
  **Static**, **Flame Body**, **Poison Point**, **Effect Spore** (3 in 10), **Rough Skin**/Iron Barbs,
  **Poison Touch**. Status: **Insomnia**/Vital Spirit, **Limber**, **Immunity**, **Water Veil**,
  **Magma Armor**, **Own Tempo**/Oblivious, **Inner Focus**, **Early Bird**, **Shed Skin**,
  **Synchronize**, **Poison Heal**, **Magic Guard**, **Quick Feet**, **Steadfast**, **Rock Head**.
  Stats: **Clear Body**/White Smoke, **Hyper Cutter**, **Keen Eye**, **Big Pecks**, **Defiant**,
  **Competitive**, **Contrary**, **Simple**, **Speed Boost**. Turn order: **Prankster**, **Gale
  Wings**, **Triage**. And **Truant** (loafs every other turn), **Stench**, **Serene Grace**,
  **Run Away** (always escapes). A Mega Evolved Pokémon gets its Mega form's ability (Mega Lucario:
  Adaptability, Mega Mawile: Huge Power…). Battle Bond and Tera Shift show their pop-ups too.
  "Contact" is approximated as physical moves that touch (not Earthquake, Rock Slide, bullets…).
- **Shiny Pokémon** (`components/ShinySparkles.jsx`): 1 in 256 wild Pokémon is shiny — its other
  colours, a burst of stars and a twinkly chime when it appears (`sfxShiny`), and Rotom gets
  excited. Shiny Pokémon (wild, or yours: caught or gifted) sparkle the whole time in the
  Adventure and in the PC Box, with little stars twinkling around them; yours show ✨ by their name
  and use their shiny sprites everywhere (battle, PC Box, evolution).
- **Gifts:** once a day, tapping Rotom on the start screen gets you a present after it
  chatters — money, Poké Balls, Potions, now and then a Great/Ultra Ball or a Revive — and each
  Rotom form (Heat, Wash, Frost, Fan, Mow) gives its own daily present after its attack. Your
  partner also finds things now and then (money, a Poké Ball, a Potion…): while the app is
  open, when you visit the PC, or after a win — up to 5 a day, at least 40 minutes apart.
  **Who's That Pokémon?** also pays out now and then: 30% of right answers win a prize (₽100–400,
  Poké/Great/Ultra Balls, Potions, now and then a Revive), and every 5th in a row always does,
  with ₽500–1,000 on top. Evolution items stay shop-only.
  A "You got …!" toast with the item's sprite pops up at the top of the phone.
- **Hisui in the Pokédex:** the Pokémon first found in Hisui (Wyrdeer, Kleavor, Ursaluna,
  Basculegion, Sneasler, Overqwil, Enamorus) are their own "Gen VIII · Hisui" group in the list,
  quiz and Adventure instead of Galar.
- **Dancing Rotom form:** at the bottom centre of the start screen, one of Rotom's forms (Heat,
  Wash, Frost, Fan, Mow — never the same as last visit) dances with its animated sprite
  (bounces, sways, shimmies, hops; no spins), sometimes strolls left or right, and now and then
  walks off the screen and comes back. Tap it for its cry and its attack over the whole screen:
  Heat Rotom sets it ablaze (flames, embers, scorch marks), Wash Rotom splashes water onto the
  "glass" (drops trickle down), Frost Rotom freezes it (creeping frost and snow), Fan Rotom
  blows a gale (the title gets blown sideways) and Mow Rotom blows leaves across it — each
  with its own sound (`components/FormEffect.*`).
- **App updates, announced by Rotom:** the app checks for a newer version on every launch (a
  real "Checking for updates" start-up step), whenever you come back to it, when it gets back
  online and every 30 minutes. When one is ready, Rotom pops up with a dialogue box, then
  installs it and restarts the app after a short countdown ("Update now" / "Later")
  (`lib/update.js`, `components/UpdateNotice.*`).
- **Sounds:** synthesised effects (`lib/sfx.js`): a pop on every tap, a soft blip when the
  pointer moves over list cards, Rotom's zaps and chatter, the start chime.
- **Rotom Phone touches:** the Rotom Phone (PokéAPI item icon) is the badge beside the list
  title, the boot logo and the buzzing loading indicator.
- **Scanner grid:** the red header has a fine grid drifting slowly with a glowing scan line
  sweeping down, like a Pokédex screen. Always moves.
- **About:** description, size, generation, gender ratio, base stats.
- **Evolution:** the family tree with how each step evolves (level, item, trade, friendship,
  region…). Form-aware: regional results branch off (Bergmite → Avalugg / Hisuian Avalugg),
  regional forms get their own line (Hisuian Growlithe → Hisuian Arcanine, Galarian Meowth →
  Perrserker), and the line for the form you're viewing is highlighted and shown first.
- **Matchups:** what the Pokémon (in the form you're viewing) is weak to (×4, ×2), resists
  (×½, ×¼) and is immune to (×0), and what its own types hit super effectively — from PokéAPI's
  /type data, saved on the device — with a battle tip from Rotom.
- **Abilities:** each ability with its description (PokéAPI /ability), hidden ability marked.
- **Moves:** level-up, TM/HM/TR (with numbers), egg and tutor moves, per game.

**Loading:** shimmering placeholders while data and pictures load. A Pokémon's page shows its
basics first (2 requests) and fills in other forms/styles after; the neighbours (◀ / ▶) and the
evolution chart are prefetched while idle. The list draws cards in batches as you scroll.
Cries only play once the Pokémon's data and picture have loaded; they're preloaded meanwhile
and played through Web Audio (one shared context with the music).

**Installable app (PWA), works offline:** a service worker precaches the app's files (a new
deploy only re-downloads files that changed) and keeps PokéAPI data, sprites and cries
cache-first, so the same data is never requested twice and anything opened before works
offline. Add it to the home screen from the browser menu ("Install app" / "Add to Home Screen").

Everything pulled from PokéAPI is saved on the device: the species list in localStorage, and
entries, evolution chains, move details and TM numbers in IndexedDB. Repeat visits don't call
the API again. Images and cries are cached by the browser.

## Run it

```bash
npm install
npm run dev
```

Open the URL Vite prints. For a phone view, use your browser's device toolbar (F12 → toggle device), or open the "Network" URL on your phone with `npm run dev -- --host`.

## Structure

```
src/
  App.jsx                    picks the screen from the URL hash (#/, #/dex, #/dex/25, #/dex/59/arcanine-hisui)
  index.css                  colour tokens, Inter font, base styles
  components/Button.jsx      shared button
  components/Icon.jsx        inline SVG icons
  hooks/useHashRoute.js      tiny hash router
  lib/pokeapi.js             PokéAPI client (list, entries, forms, evolutions, moves), saves locally
  lib/cache.js               localStorage for the species list (keys start with dexly:v4:)
  lib/store.js               IndexedDB key-value store for everything else
  lib/cry.js                 plays a Pokémon's cry
  lib/music.js               background music: the song, 8-bit instruments and the player
  lib/audio.js               shared Web Audio context, unlocked on the first tap
  lib/types.js               type badge colours
  lib/prefs.js               small saved settings (e.g. animated sprites on/off)
  screens/Welcome/           start screen
  screens/Dex/               list (search + generation filter), detail page, Evolution and Moves tabs
```

## Hosting

Hosted on Firebase Hosting (project `dexly-web`): https://dexly-web.web.app

- Every push to `main` builds the app and deploys it live (`.github/workflows/firebase-hosting-merge.yml`).
- Every pull request gets its own preview URL, posted as a comment on the PR (`.github/workflows/firebase-hosting-pull-request.yml`).
- Both need the GitHub secret `FIREBASE_SERVICE_ACCOUNT_DEXLY_WEB` (a Firebase service account key, JSON).

Manual deploy: `npm run build` then `npx firebase-tools deploy --only hosting`.

## Disclaimer

Dexly is a free, unofficial fan project for information only, with no commercial use. It is
not affiliated with, endorsed or sponsored by Nintendo, Creatures Inc., GAME FREAK or The
Pokémon Company, and claims no copyrights. Pokémon and all related names, images and sounds
belong to their respective owners. Data, sprites and cries come from
[PokéAPI](https://pokeapi.co).
