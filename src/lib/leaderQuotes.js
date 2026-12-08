// What every Gym Leader, Elite Four member and Champion says: when you meet them (`hi`), when you
// beat them (`lose`) and — a former Champion challenging you for your title ('Name@defense') — when
// they take it back (`win`) — their own lines, in their own voice. A key like 'Larry@elite' is for one
// challenge only (Larry: his Gym and the Elite Four).

const Q = (hi, lose, win = null) => ({ hi, lose, win })

export const QUOTES = {
  // ---------- Kanto
  Brock: Q(
    'My Pokémon are as solid as the mountains. Can you crack this defense?',
    "Solid… but not unbreakable, I see. You've earned this.",
  ),
  Misty: Q('My water Pokémon will wash you right out of my Gym!', 'Ugh — you made a splash. Fine, take it!'),
  'Lt. Surge': Q(
    'Hey, kid! In battle, the shock comes fast. Ready to get zapped?',
    "Whoa! You've got a real spark. Respect, soldier.",
  ),
  Erika: Q(
    'Oh… what a lovely day for a battle among the flowers. Shall we?',
    "My, my… you've bloomed beautifully. I concede.",
  ),
  Koga: Q(
    "A ninja never shows his true strength. Let's see if you can find it.",
    'Fwahaha! You saw through my tricks. Impressive.',
  ),
  Sabrina: Q(
    "I foresaw your arrival… and I've already seen how this ends.",
    "…I didn't see this. Your strength was beyond my vision.",
  ),
  Blaine: Q("Hah! Have you brought Burn Heal? You'll need it, hothead!", "I'm burned out… You've got the fire, kid!"),
  Giovanni: Q(
    "So, you've come this far. Let me show you what real power is.",
    "Hmph. A defeat… I'll remember this, child.",
  ),
  Lorelei: Q(
    'No one can best me when it comes to icy Pokémon. Feel the chill?',
    'You melted my ice… How very warm of you.',
  ),
  Bruno: Q(
    'Hoo hah! Training has made my body and my Pokémon unbreakable!',
    'My training… still not enough! Go on — prove yourself!',
  ),
  Agatha: Q(
    'Heh heh… you think age makes me weak? My ghosts say otherwise.',
    "Oh ho! You're something special, youngster.",
  ),
  Lance: Q(
    'Dragons are mighty, near-invincible creatures. Do you dare face them?',
    "That's it. You've beaten a true Dragon master.",
  ),
  Blue: Q(
    "Smell ya later? Nah — this time I'm the one who's been waiting for you!",
    'What?! I was the best… and you just beat me. Again.',
  ),

  // ---------- Johto
  Falkner: Q(
    "People say bird Pokémon are weak. I'll show you how high they soar!",
    "Grounded… You've clipped my wings. Take the Badge.",
  ),
  Bugsy: Q(
    "I've researched bug Pokémon for years. Let me show you what I've learned!",
    "Whoa, amazing! You're an expert on Pokémon too!",
  ),
  Whitney: Q(
    'Everyone loves cute Pokémon! But mine are strong too — just watch!',
    "Waaah! That's not fair… Okay, okay, you win!",
  ),
  Morty: Q(
    "I've trained to see what others cannot. Can you see what's coming?",
    "I'm not good enough yet… You saw further than me.",
  ),
  Chuck: Q(
    'WAHAHAH! My Pokémon and I trained under the waterfall! Bring it!',
    "Wha?! Huh? I lost?! You're a fierce one!",
  ),
  Jasmine: Q("Um… my steel Pokémon are tough. Please don't hold back.", "Well done… You're kind and strong. Here."),
  Pryce: Q(
    "Like snow, I've piled up years of experience. Let's test yours.",
    "Hm. The ice has thawed. You've earned my respect.",
  ),
  Clair: Q("I'm the world's best Dragon master. Do your worst!", '…Fine. I admit it. You won.'),
  Will: Q(
    "I've trained my psychic powers all over the world. Prepare yourself!",
    "I… I can't believe it. Go — you've earned it.",
  ),
  Karen: Q(
    'Strong Pokémon. Weak Pokémon. A true Trainer wins with favorites. Show me.',
    "Well, aren't you good. Go on — the Champion's waiting.",
  ),

  // ---------- Hoenn
  Roxanne: Q(
    "I put what I learned at the Trainers' School to the test. Shall we begin?",
    'So I still have more to learn… Well done!',
  ),
  Brawly: Q('I ride the big waves of battle! Can you handle the swell?', 'Whoa, you rode that wave better than me!'),
  Wattson: Q("Wahahahah! I'm all charged up! Let's see you light up!", 'Wahahahah! You electrified me! Fine, fine!'),
  Flannery: Q(
    "I'm gonna show you how hot my Pokémon really are! Get ready to sizzle!",
    "Oh… I guess I was trying too hard. You're good!",
  ),
  Norman: Q("I won't go easy on you just because we're on the same journey.", "I lost? …I'm proud of you. Truly."),
  Winona: Q(
    "I've become one with bird Pokémon. Watch us dance in the sky!",
    'Never before have I seen a Trainer command Pokémon so gracefully.',
  ),
  'Tate & Liza': Q(
    "We're twins — two minds, one battle! Can you keep up with both of us?",
    "Our combination… lost? You're really in sync with your Pokémon!",
  ),
  Juan: Q(
    'Let me show you the beauty of water, performed like an art.',
    "Ahahaha, excellent! The judge's verdict is yours.",
  ),
  Sidney: Q(
    "Welcome to the League! Let's have a battle that's fun from start to finish!",
    'Well, how do you like that? I lost! That was fun, though!',
  ),
  Phoebe: Q('I trained where spirits rest. My ghosts and I share a special bond.', "Oh, darn. I've gone and lost!"),
  Glacia: Q(
    'I came all this way for a hot battle. Will you finally warm me up?',
    'You and your Pokémon… how hot your spirits burn!',
  ),
  Drake: Q(
    'A Trainer needs what it takes to command Pokémon. Do you have it?',
    "Superb! That's what I call a true Trainer!",
  ),
  Steven: Q(
    "I've seen you grow on your journey. Now show me everything — the Champion's way!",
    "You and your Pokémon… you're the Champion now.",
  ),
  Wallace: Q(
    "Not so fast. Before you leave, let me show you water's true elegance!",
    'Magnificent. You are truly a noble Pokémon Trainer.',
  ),

  // ---------- Sinnoh
  Roark: Q('My rock Pokémon are hard as stone — and so is my will!', 'Hm. You dug deeper than I expected. Take it!'),
  Gardenia: Q(
    "My grass Pokémon and I are full of energy! Let's grow a great battle!",
    "Amazing! You're good at this. I'll grow stronger too!",
  ),
  Maylene: Q("I've been training hard. I won't hold back — ready?", 'I… I lost. You fought with your whole heart.'),
  'Crasher Wake': Q(
    'Hwahahaha! Here comes the crasher of waves — Crasher Wake!',
    "Hunwah! It's gone and ended! Splendid battle!",
  ),
  Fantina: Q(
    'Bonjour! My ghost Pokémon will dance you into a trance, non?',
    'You are so fantastically strong! I lost… magnifique.',
  ),
  Byron: Q(
    'My steel Pokémon are as tough as I am. Bring it, youngster!',
    "Hmm! Good. You've proven yourself. Take the Badge!",
  ),
  Candice: Q(
    "Focus on the battle — that's all you need! Let's go, let's go!",
    "Wow, you're great! I'll have to focus even harder!",
  ),
  Volkner: Q(
    "I've been bored lately. Maybe you're the one who'll shock me awake.",
    "…That's it. That's the battle I was waiting for.",
  ),
  Aaron: Q(
    "Bug Pokémon are beautiful and strong. I'll show you their true power!",
    "I lost with the Pokémon I love… but I'm not sad.",
  ),
  Bertha: Q(
    "Well, would you look at that! Let's have a good, sturdy battle, dear.",
    "My goodness, you're really something! I'm all tuckered out.",
  ),
  Flint: Q(
    "My fire burns hot — and my team burns hotter! Let's light this up!",
    "Keep that fire burning, kid. You've earned it.",
  ),
  Lucian: Q(
    'Let me close my book. Our battle deserves all my attention.',
    "Congratulations. You've got a story worth writing.",
  ),
  Cynthia: Q(
    "I sense your Pokémon's strength. As Champion, I'll face it with everything I have.",
    'Just a moment ago, you became the strongest Trainer of all.',
  ),

  // ---------- Unova
  Cilan: Q(
    "Welcome! I'll serve up a battle of the finest grass-type flavor!",
    'Ah! A tasteful victory. My compliments, connoisseur!',
  ),
  Chili: Q(
    "Let me fire you up! I'm the hottest of the three brothers!",
    'Ugh! You burned me! That was… actually awesome.',
  ),
  Cress: Q(
    "Let's begin, shall we? A battle as refreshing as cool water.",
    "You've washed me away. How very refined of you.",
  ),
  Lenora: Q(
    "Let's study how you battle — with full attention, of course!",
    'Your battle is a textbook one! Take this as proof.',
  ),
  Burgh: Q(
    'My Pokémon and I make art in battle. Let me paint you a masterpiece!',
    "My inspiration… overwhelmed! You've got style!",
  ),
  Elesa: Q(
    'Shall I dazzle you? My electric Pokémon shine brightest on stage!',
    'Your Pokémon outshone mine. That was electrifying.',
  ),
  Clay: Q("Ya want somethin' from me? Then dig deep — if ya can!", 'Hmph! Fine — ya struck gold this time, kid!'),
  Skyla: Q(
    "Ready for takeoff? Let's soar higher than anyone has before!",
    "You're a great pilot! Up, up, and away with you!",
  ),
  Brycen: Q(
    "Your fighting spirit — let's see if it can survive the cold.",
    'Your Pokémon and you share a burning spirit. Take it.',
  ),
  Drayden: Q(
    "I've wished to see how far a Trainer can go. Show me now.",
    'Wonderful. I see you have the strength to go on.',
  ),
  Shauntal: Q(
    'Ooh, a new chapter! Let me write the story of our battle!',
    "Wow… What a story! I've got to write this down!",
  ),
  Marshal: Q(
    'I seek the strength to protect what matters. Show me yours!',
    'Whew! Well done. Your strength runs deep.',
  ),
  Grimsley: Q(
    "In battle, as in life, a single move can decide everything. Let's play.",
    'Whether you win or lose is down to the moment. You won it.',
  ),
  Caitlin: Q(
    'I woke from my nap… so this battle had better be worth it.',
    "I see. You're a Trainer who fights with grace. Lovely.",
  ),
  Alder: Q(
    "Hah! So you've come all this way. Let's see what your journey has taught you!",
    "Ha! You're incredible! Unova has a new Champion!",
  ),
  Iris: Q(
    "Not so fast! You've beaten Alder — now show me you can beat me too!",
    "Wow… You and your Pokémon are amazing! I'm so happy!",
  ),

  // ---------- Kalos
  Viola: Q(
    'Let me capture this moment — the look of a Trainer about to lose!',
    "That expression of victory… I'll treasure that photo!",
  ),
  Grant: Q(
    "There's a wall between us. Let's see if you can climb it.",
    "You've climbed it. Every wall is a chance to grow.",
  ),
  Korrina: Q(
    "Time to roll! I'm all fired up — let's see your Mega power!",
    "Wow! You're totally awesome! That was a blast!",
  ),
  Ramos: Q(
    "Ho ho! Plants grow strong if you're patient. Let's see your roots!",
    'Yer strong, kiddo. Like a mighty tree!',
  ),
  Clemont: Q(
    "The future is now, thanks to science! Let's test my latest theory!",
    'My calculations… failed! Science is so amazing!',
  ),
  Valerie: Q(
    'Ah… the fairies whispered of your coming. Shall we dance?',
    'Your strength… it fluttered right past me. How lovely.',
  ),
  Olympia: Q(
    'The stars have shown me your path. Let us battle under them.',
    'The stars were right. Your future is bright.',
  ),
  Wulfric: Q(
    "Bwah ha! A battle with you? Now that's gonna be cool!",
    "Bwahaha! You're a tough one. That warms my heart!",
  ),
  Malva: Q(
    "Oh, the famous challenger. I'll burn you to ashes — beautifully.",
    "You've done it again… I don't hate it.",
  ),
  Siebold: Q(
    'As a chef, I serve battles with care. Let me prepare a feast.',
    "A delicacy. You've fed me a lesson I'll savor.",
  ),
  Wikstrom: Q(
    'Well met, good Trainer! My blade and steel shall test your mettle!',
    'A truly glorious battle! My spirit bows to yours!',
  ),
  Drasna: Q('Oh, dear me! A strong Trainer! My dragons are so excited!', "My, my. You're so strong! What a delight!"),
  Diantha: Q(
    "I've been waiting to see you shine. Let's make this battle unforgettable.",
    'Witnessing the noble spirits of you and your Pokémon — it moved me.',
  ),

  // ---------- Alola
  Ilima: Q(
    "Welcome! Let's see if you can handle the speed of a true Captain!",
    "Stunning. You're every bit as strong as I'd hoped!",
  ),
  Lana: Q(
    "I've been fishing for a strong Trainer… and I think I just caught one.",
    'Oh… I lost. You reeled me right in.',
  ),
  Kiawe: Q(
    'My fire dances with passion! Feel the heat of Wela Volcano!',
    "My dance is not yet complete. But you — you're blazing!",
  ),
  Mallow: Q(
    "Let's cook up a battle! My ingredients are fresh and full of flavor!",
    "Wow, a full-course win! You're awesome!",
  ),
  Sophocles: Q("I calculated every move! There's no way my plan can fail!", 'But… my calculations were perfect! Ugh!'),
  Acerola: Q("Heehee! Let's have a spooky-fun battle!", 'Huh? Already over? That was so fun!'),
  Mina: Q(
    'Hmm… you look like a good color. Let me paint you into a battle.',
    'Ah… good battle. That was a nice shade of victory.',
  ),
  Hapu: Q(
    "A true Kahuna protects her island. Show me what you'd protect!",
    "Hmph! You've the heart of the land. I accept it.",
  ),
  Hala: Q(
    "Your journey's been a fine one! Let me feel your strength with every blow!",
    "Ah ha ha! You've grown so strong! I'm proud of you!",
  ),
  Olivia: Q(
    "Love is like rocks — hard and sometimes painful. Let's battle!",
    'Even hard rocks can be cracked. You did it.',
  ),
  Molayne: Q(
    "Let me see if your team's wiring holds up under pressure.",
    "Ha! You've got a strong circuit. Well done!",
  ),
  Kahili: Q('Like a perfect golf swing, a battle needs grace and power.', 'A hole-in-one. Truly a beautiful finish.'),
  Kukui: Q(
    "Woo! The very first Champion of Alola — that's you, if you can beat me!",
    "Woo! You're the first Champion of Alola! Ha ha!",
  ),
  Nanu: Q("Heh. Thought you'd just stroll in? Show me you're ready.", "…Fine. Go on — the Elite Four's waitin'."),

  // ---------- Galar
  Milo: Q("Let's grow a battle together! My Pokémon are raring to go!", "You're quite a strong one! What a harvest!"),
  Nessa: Q(
    'Ready to be swept away? My Pokémon ride the biggest waves!',
    "You made it through the storm… I'll get you next time!",
  ),
  Kabu: Q(
    "I've rekindled my flame. Show me yours burns just as hot!",
    "Your fire… it's burning brighter than mine. Well fought.",
  ),
  Bea: Q("Words aren't needed. Let our Pokémon speak with their fists!", 'Your strength is real. I acknowledge it.'),
  Opal: Q(
    "Let's see if you've got pink in your heart. A quiz — after the battle!",
    "Ah, you've got that pink spark after all. Lovely.",
  ),
  Gordie: Q("You've rolled all the way here. Let's see you roll past me!", 'You knocked me right off my feet!'),
  Piers: Q(
    "Let's rock and roll — this is my last song for tonight.",
    "…Well, that's the end of the show. You were great.",
  ),
  Raihan: Q(
    "I'm the one who'll take down Leon. But first — you!",
    'Let me snap a pic of this — the moment you beat me.',
  ),
  Marnie: Q(
    "No cheerin' squad this time. Just you, me and our Pokémon.",
    "Ah. You're really strong. Go win it all, yeah?",
  ),
  Hop: Q(
    "Mate! We've come all this way together. Let's make this one count!",
    "Ah, I lost! But I'm proud I battled you here!",
  ),
  Bede: Q("I'll show you a Pokémon battle with real elegance. Prepare yourself.", "…Fine. I admit it. You're not bad."),
  Allister: Q("…Hi. My ghosts said you'd come. They want to play.", "…You won. My ghosts say you're really nice."),
  Leon: Q(
    "Let's have a champion time! Show me everything — your whole team!",
    "That was a champion time! Galar's in good hands.",
  ),
  Mustard: Q(
    "Ohoho! So you beat Leon? Then let's see you take on the old master!",
    "Ohohohoho! A splendid student! You've taught me something!",
  ),

  // ---------- Paldea
  Katy: Q("Welcome to my sweet shop! Let's bake up a fine battle!", "Oh my, oh my… you're a pro! Have a treat!"),
  Brassius: Q('My art and my Pokémon bloom together. Let me show you!', 'You… are art. My heart is moved!'),
  Iono: Q(
    "Ready, chat? Say hello to the next victim on Iono's stream!",
    "Ugh! The stream's ratings just went through the roof — for YOU!",
  ),
  Kofu: Q("A fresh battle, straight from the sea! Let's get cookin'!", "You've got some real flavor! You win!"),
  Larry: Q(
    "Gym Leader duty… overtime again. Let's keep this short and normal.",
    "Ah. A loss. That's… perfectly normal. Good job.",
  ),
  'Larry@elite': Q("Oh, it's you again. Same Larry, different job. Up we go.", 'Lost again. Back to the office, then.'),
  Ryme: Q("Yo! Let's drop a beat! The stage is ours!", "You've got rhythm! That was dope!"),
  Tulip: Q(
    'Let me show you how beauty and strength can be one and the same.',
    "You've a beauty all your own. Wonderful.",
  ),
  Grusha: Q("…Let's get this over with. The cold doesn't slow us down.", "…That warmed me up a bit. You're strong."),
  Rika: Q(
    "Let's dig right into this. I want to see the real you.",
    "Wow, you're really something! You got right to the core.",
  ),
  Poppy: Q('Poppy will smash you to bits! Hammer time!', "Waaah! You're so strong! Poppy lost…"),
  Hassel: Q(
    'A battle is a work of art. Let us paint with all our heart.',
    'Magnificent… your battle moved me to tears.',
  ),
  Geeta: Q(
    'As Top Champion, I must see your true potential for myself.',
    "Truly impressive. You've passed the final test.",
  ),
  Nemona: Q(
    "FINALLY! You and me, as Champions! I've been waiting for this forever!",
    "That was the best battle EVER! Let's do it again!",
  ),

  // ---------- title defenses: you're the Champion, and they want the title back
  'Blue@defense': Q(
    "You took my title. I've trained every day since — now I'm taking it back!",
    'Again?! …Fine. You really are the Champion.',
    "Ha! Told ya! The title's mine again — come and get it, if you can!",
  ),
  'Lance@defense': Q(
    'A Champion must be challenged to stay strong. My dragons and I have come for you.',
    "Your reign is well deserved. I'll keep training.",
    'The dragons have reclaimed their throne. Rise and challenge us again.',
  ),
  'Steven@defense': Q(
    "This time I'm the challenger. I've been looking forward to it more than any stone.",
    "You're still the strongest Trainer in Hoenn. Brilliant.",
    "The title returns to me — for now. I'll be waiting for you.",
  ),
  'Wallace@defense': Q(
    "A Champion's crown should shine… let's see if yours still does!",
    "Your brilliance hasn't dimmed one bit. Magnificent.",
    'The stage is mine once more. Come win back your encore!',
  ),
  'Cynthia@defense': Q(
    "I've studied our last battle many times. Shall we see what I've learned?",
    "You're truly the Champion. It's an honor to lose to you.",
    "The title is mine again. I'll be waiting for your challenge.",
  ),
  'Alder@defense': Q(
    'Ha! An old man still has fight in him! Defend your title, Champion!',
    "Hah! You're the real deal. Unova's in good hands.",
    'Ho! Looks like the old man still has it! Come back stronger!',
  ),
  'Iris@defense': Q(
    "I'm not a little kid anymore! I'm taking the Champion title back!",
    "Aww… you're still amazing. I'll get you next time!",
    "Yay! I'm the Champion again! Come and get me!",
  ),
  'Diantha@defense': Q(
    'Every great story needs a rematch. Shall we write the next scene?',
    'What a performance. The title suits you beautifully.',
    "The curtain falls in my favor this time. I'll await your encore.",
  ),
  'Kukui@defense': Q(
    "Woo! The professor's back for a lesson — and the title! Ready?",
    "Woo! That's the Champion of Alola! Class dismissed!",
    "Woo! The title's back with the prof! Come study up and try again!",
  ),
  'Leon@defense': Q(
    "I'm not the Champion anymore — so this time, I'm the challenger! Let's have a champion time!",
    "That's a real Champion right there. Galar's lucky to have you.",
    'The undefeated Champion is back! Come challenge me again!',
  ),
  'Mustard@defense': Q(
    "Ohoho! The old master wants that title back. Show me you've kept up your training!",
    'Ohohoho! The student truly surpassed the master!',
    'Ohoho! The old master still has some moves! Come and train again!',
  ),
  'Geeta@defense': Q(
    "As Top Champion, it's my duty to test the Champion. Prepare yourself.",
    "Exceptional. You've passed the test once more.",
    'The title returns to me. Prove yourself again, challenger.',
  ),
  'Nemona@defense': Q(
    "You're the Champion, I'm the challenger — this is the BEST! Let's go!",
    "Aaah, you're SO strong! Rematch! Rematch tomorrow!",
    "I'm the Champion again! Hurry up and battle me for it!",
  ),
}

/** What `name` says (`when`: 'hi' | 'lose' | 'win'; `kind`: 'gym' | 'elite' | 'defense' | …), in quotes — or null. */
export function leaderLine(name, when, kind = null) {
  const q = (kind && QUOTES[`${name}@${kind}`]) || QUOTES[name]
  return q?.[when] ? `"${q[when]}"` : null
}
