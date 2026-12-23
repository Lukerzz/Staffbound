'use strict';
/* ---------- the four elements ---------- */
const ELS=['fire','water','earth','volt'],ELN={fire:'Fire',water:'Water',earth:'Earth',volt:'Electric'};
const BEATS={water:'fire',fire:'earth',earth:'volt',volt:'water'};
const matchup=(a,b)=>!a||!b?1:a===b?.85:BEATS[a]===b?1.3:BEATS[b]===a?.8:1;
const ELINFO={fire:'Strong hits that keep burning.',water:'Orbs that slip through foes and slow them, plus healing.',earth:'Slow, heavy rocks that knock foes back.',volt:'Very fast sparks that jump between foes.'};
/* basic magic: damage, wait between casts, speed, how long it flies */
const BOLT={fire:[10,.38,200,.95],water:[8,.33,175,1.1],earth:[15,.54,165,1],volt:[7,.25,300,.62]};
const SPELL={
  fire:[['Ember Ring','A ring of fire bursts out around you.',20,3.5],['Fire Wave','A wide wave of flame rolls forward.',26,6],['Meteor','A giant burning rock lands on your foe.',42,13]],
  water:[['Splash Burst','A ring of water that slows everything near.',20,3.5],['Healing Rain','Rain heals you and your pet, and soaks foes.',28,9],['Whirlpool','Pulls every foe in and spins them.',42,13]],
  earth:[['Ground Slam','Shakes the ground and stuns foes near you.',20,4],['Boulder Guard','Boulders circle you, blocking hits.',26,9],['Mountain Line','Huge spikes burst up in a line.',42,12]],
  volt:[['Static Pop','A quick shock all around you.',18,3],['Flash Step','Zip forward as lightning, straight through foes.',22,4.5],['Thunderstorm','Lightning strikes foe after foe.',42,13]]};
const SPLV=[1,4,8];
const PERKLV={fire:{6:'Your fireballs now split into side embers.',12:'Your fireballs now explode.'},water:{6:'Your orbs now slip through more foes.',12:'You now throw two orbs at once.'},earth:{6:'Your rocks now shatter into shards.',12:'Your rocks now stun.'},volt:{6:'Your sparks now jump to 2 more foes.',12:'Your sparks now jump to 4 more foes.'}};
const MAXLV=20,xpFor=l=>Math.round(40*l**1.42);
const STAFFS=['Apprentice Staff','Carved Staff','Runed Staff','Warden Staff','Golden Staff'],STAFFM=[1,1.2,1.42,1.68,2];

/* ---------- pets: name, how it fights, perk text ---------- */
const PETS={
  fox:{el:'fire',n:'Fox',atk:'Dashes through foes in a streak of flame',pk:'You walk faster',nm:'Cinder'},
  dragon:{el:'fire',n:'Baby Dragon',atk:'Breathes a cone of fire',pk:'Your magic hits harder',nm:'Scorch'},
  phoenix:{el:'fire',n:'Phoenix Chick',atk:'Dives from the sky and explodes',pk:'Brings you back once when you fall',nm:'Flicker'},
  otter:{el:'water',n:'Otter',atk:'Throws a shell that bounces between foes',pk:'You find more coins',nm:'Pebble'},
  turtle:{el:'water',n:'Turtle',atk:'Spins its shell round and round',pk:'You take less damage',nm:'Shelby'},
  axolotl:{el:'water',n:'Axolotl',atk:'Traps foes inside bubbles',pk:'You heal slowly over time',nm:'Bubbles'},
  mole:{el:'earth',n:'Mole',atk:'Digs under foes and bursts up',pk:'Digs up coins and snacks',nm:'Digby'},
  golem:{el:'earth',n:'Golem Pup',atk:'Stomps a shockwave into the ground',pk:'You have more health',nm:'Rocky'},
  deer:{el:'earth',n:'Baby Deer',atk:'Shoots leaves that chase foes',pk:'Your mana fills faster',nm:'Clover'},
  ferret:{el:'volt',n:'Ferret',atk:'Zigzags through a whole crowd',pk:'You can dodge more often',nm:'Zip'},
  owl:{el:'volt',n:'Storm Owl',atk:'Fires lightning feathers from far away',pk:'More critical hits',nm:'Hoot'},
  jelly:{el:'volt',n:'Glowing Jellyfish',atk:'Zaps everything close by',pk:'Your spells cost less mana',nm:'Glimmer'}};
const petsOf=e=>Object.keys(PETS).filter(k=>PETS[k].el===e);
/* items: [name, price, what it does, bag icon] */
const ITEMS={berry:['Berry',6,'Pet food. A small snack.'],fish:['Fish Cake',16,'Pet food. A proper meal.'],treat:['Star Treat',34,'Pet food. Their favourite. Makes them very happy.'],potion:['Red Potion',22,'Heals half your health.']};
const FOOD={berry:[22,4,1],fish:[50,8,2],treat:[80,30,5]};

/* ---------- monsters: name, brain, health, damage, speed, size, element, xp, coins ---------- */
const FOE={
  scarecrow:['Runaway Scarecrow','hopper',26,7,46,7,'',8,3],
  root:['Rootwalker','stalk',46,11,40,9,'earth',12,5],hand:['Thorn Hand','hand',38,12,0,9,'earth',13,5],menhir:['Grumblestack','slam',74,15,24,11,'earth',18,8],
  angler:['Stilt Angler','lunge',42,12,42,10,'water',12,5],heron:['Spear Heron','stab',38,13,50,8,'water',13,5],urn:['Pouring Urn','lob',58,11,16,10,'water',16,8],
  candle:['Candlewick','shooter',34,10,34,7,'fire',12,5],salam:['Coal Runner','charge',46,13,44,10,'fire',13,5],brazier:['Stomping Brazier','burst',66,11,26,10,'fire',17,8],
  coil:['Coil Eye','shock',56,13,20,8,'volt',16,8],kite:['Storm Kite','swoop',32,10,64,9,'volt',12,5],hound:['Bolt Hound','zigzag',42,12,56,10,'volt',14,5],
  hollow:['Hollow Cloak','caster',54,13,34,8,'',18,8],lamp:['Bent Lamppost','beam',62,15,16,8,'',19,8],blot:['Inkblot','grabber',58,14,48,10,'',18,8]};
const REG={e:{n:'Mosswild',el:'earth',foes:['root','hand','menhir'],town:'Mossgate',boss:'gnarl'},w:{n:'Tidemere',el:'water',foes:['angler','heron','urn'],town:'Pearlhaven',boss:'tide'},
  f:{n:'Cinderreach',el:'fire',foes:['candle','salam','brazier'],town:'Emberlodge',boss:'lion'},v:{n:'Voltmoor',el:'volt',foes:['coil','kite','hound'],town:'Tinkerton',boss:'spider'},
  h:{n:'Hearthmere',el:'',foes:['hollow','lamp','blot'],town:'Hearthmere',boss:'ash'}};
const REGK=['e','w','f','v'];
const BOSS={gnarl:['Gnarlheart, the Walking Grove',1950,17,'earth',30],tide:['Undertow, the Three-Necked Tide',1850,16,'water',30],lion:['Solmane, the Furnace Lion',1850,17,'fire',26],spider:['Voltara, the Storm Spinner',1800,16,'volt',28],ash:['Ash, the Hollow Mage',2100,17,'',9]};
const RELIC={gnarl:['Heart of the Grove','You have 20 more health.'],tide:['Tide Pearl','Your mana fills faster.'],lion:['Ember Mane','Your magic hits harder.'],spider:['Storm Silk','Your spells come back sooner.']};

/* ---------- people. look: skin, hair style, hair colour, robe, hat, dir unused, extras ---------- */
const NPC={
  maren:{n:'Master Maren',L:['#d99a68','braid','#e8e8f0','#5a3a8a','none','glass'],v:[92,86],c:[92,49]},
  oda:{n:'Oda the Cook',L:['#83502c','puffy','#1c1a28','#d87a3a','cap','apron'],v:[80,92],c:[84,53]},
  halden:{n:'Guard Halden',L:['#f2c094','short','#8a4a24','#4a6a8a','none','beard'],v:[92,105],c:[99,46]},
  juno:{n:'Juno, Pet Keeper',L:['#b0713f','long','#c8402e','#48a878','leaf',''],v:[105,92],c:[101,52]},
  pip:{n:'Pip',L:['#ffdcb8','puffy','#d8902e','#58a8e0','none','kid'],v:[96,101],c:[88,45]},
  rilla:{n:'Rilla the Trader',L:['#5c3620','long','#1c1a28','#c84a7a','band',''],v:[104,84],c:[84,47]},
  ash:{n:'Ash',L:['#f2c094','spiky','#8a8a96','#a83a3a','none','ash'],v:[95,89]},
  ferno:{n:'Farmer Bay',L:['#b0713f','short','#3a2a24','#7a8a3a','leaf','beard'],r:'e',o:[-4,1]},linden:{n:'Linden',L:['#ffdcb8','braid','#f4d878','#4a9a5a','none',''],r:'e',o:[4,2]},tovi:{n:'Granny Tovi',L:['#d99a68','puffy','#e8e8f0','#8a5a8a','none','glass'],r:'e',o:[0,-4]},
  marlo:{n:'Marlo',L:['#83502c','short','#1c1a28','#2a7ab8','band','beard'],r:'w',o:[-4,1]},nell:{n:'Nell',L:['#f2c094','braid','#c8402e','#f0b8c8','none','kid'],r:'w',o:[4,2]},suri:{n:'Suri',L:['#5c3620','long','#5a7ae0','#38a8a0','none',''],r:'w',o:[0,-4]},
  brann:{n:'Brann the Smith',L:['#b0713f','bald','#3a2a24','#8a3a2a','goggles','beard'],r:'f',o:[-4,1]},kesh:{n:'Kesh',L:['#83502c','spiky','#c8402e','#e0a030','none',''],r:'f',o:[4,2]},vera:{n:'Captain Vera',L:['#ffdcb8','short','#1c1a28','#6a2a3a','none',''],r:'f',o:[0,-4]},
  dot:{n:'Tink',L:['#5c3620','puffy','#48a878','#d8a030','goggles','kid'],r:'v',o:[-4,1]},ivo:{n:'Professor Ivo',L:['#ffdcb8','puffy','#e8e8f0','#4a5a9a','none','glass beard'],r:'v',o:[4,2]},zara:{n:'Zara the Runner',L:['#b0713f','long','#d868a8','#8a48c0','band',''],r:'v',o:[0,-4]}};

/* ---------- Ash's pages. The first one is found in the main story. The very last scene uses it again, word for word ---------- */
const PAGES=[
  'Today I learned my first magic, and it was wonderful. The staff felt warm, like it knew me. But I keep wondering about something. Why only one? If one element feels like this, what would all four feel like? I will not tell anyone I wonder that. Not yet.',
  'I tried a second element today. Just a tiny spark, behind the old spring. It worked on the first try! Nobody saw. My best friend would be amazed. I almost told them.',
  'Two elements now. I do not need much sleep any more. Master Maren asked why my hands were shaking. I said I was cold.',
  'My friend was brushing their pet today and laughing. I used to laugh at things like that. When did I stop?',
  'Three. Three! Every rule they taught us is wrong. They only told us "one element each" because they were scared.',
  'Something talks when I practise at night. It does not use words. It feels like being very, very hungry.',
  'I snapped at my friend today. I did not mean it. I wrote sorry on a note, and then I burned the note.',
  'My shadow does not match me any more. It is taller. It has something on its face.',
  'Tomorrow I take the last one. If this goes wrong, I hope my friend is the one who comes to stop me. They only ever needed one element.',
  'If you are reading this, I am still in here. Please hurry.'];

/* ---------- side quests ----------
   by: who gives it. when: 1 with Ash, 2 after the darkness comes, 3 after Ash is beaten.
   steps: kill, get, use, wave, race, lead, order, find, bond, pages, el (cast the right element at it) */
const QUESTS={
  j1:{n:'Runaway Scarecrows',by:'halden',when:1,ash:1,ask:['The scarecrows got up and walked off again. Every spring, I tell you!','Take Ash and bring six of them down in the meadow.'],steps:[{k:'kill',foe:'scarecrow',n:6,t:'Knock down scarecrows with Ash',at:'m'}],end:['Ha! That will teach them to stand still.','You two make a fine team.'],c:25,xp:26,ashsay:['Bet I get more than you!','Did you see that one fly?','Same magic, twice the trouble!']},
  j2:{n:'Kites in the Wind',by:'pip',when:1,ash:1,ask:['My kites blew away! All four of them!','You and Ash are nearly real wizards. Can you find them? Please?'],steps:[{k:'get',spr:'kitetoy',n:4,t:'Find Pip\'s kites with Ash',at:'m',nm:'a kite'}],end:['You found them ALL! When I grow up I am going to be just like you.','Or like Ash! Or both!'],c:15,xp:24,give:['berry',3],ashsay:['Kites, huh? I wish I could fly like that.','Imagine wind magic. Imagine ALL the magic.']},
  j3:{n:'The Old Spring Stones',by:'maren',when:1,ash:1,ask:['One last lesson for you both. The old spring has four stones, one for each element.','Watch the order they glow in, then touch them in the same order.'],steps:[{k:'order',n:4,t:'Wake the four spring stones in order',at:'m'}],end:['Four elements, side by side, each one in its own stone.','They stay in balance because no stone tries to be all four. Remember that.'],c:20,xp:30,ashsay:['Look... all four at once. Why do we only get ONE?']},

  soup:{n:'Soup for Everyone',by:'oda',when:2,ask:['Everybody here lost their home today. Nobody should lose supper too.','Pick me eight mushrooms from around the camp and I will do the rest.'],steps:[{k:'get',spr:'mush',n:8,t:'Pick mushrooms near Willowrest',at:'c',nm:'a mushroom'}],end:['Smell that? That is the smell of people feeling better.'],c:30,xp:40,give:['fish',2]},
  patrol:{n:'Keep the Camp Safe',by:'halden',when:2,ask:['Every monster out there could be in here by tomorrow.','Beat fifteen of them, any kind, and we can all sleep tonight.'],steps:[{k:'kill',foe:'*',n:15,t:'Beat corrupted monsters anywhere'}],end:['Fifteen! I counted. I will sleep like a stone.'],c:60,xp:70},
  bond:{n:'Good Pet, Great Pet',by:'juno',when:2,ask:['Your pet is watching you like you hung the moon. That is a bond!','Feed it, play with it and brush it until your bond reaches 4 hearts.'],steps:[{k:'bond',n:4,t:'Raise your pet bond to 4 hearts'}],end:['Look at that shiny coat! A happy pet fights twice as hard.'],c:30,xp:60,give:['treat',3]},
  hide:{n:'Pip Hides',by:'pip',when:2,ask:['I am not scared. I am NOT. But... will you play hide and seek with me?','Count to ten! No peeking!'],steps:[{k:'find',npc:'pip',n:3,t:'Find Pip, who keeps hiding near camp',at:'c',say:['Aw! You found me! Again, again!','How did you DO that? One more time!','Okay, okay, you win. I feel much braver now.']}],end:['When this is over, will you teach me magic? Real magic?'],c:10,xp:50,hat:6},

  stumps:{n:'Stubborn Stumps',by:'ferno',when:2,ask:['My tree stumps grew legs. They walked right across my turnips.','Chop down seven of those Rootwalkers for me.'],steps:[{k:'kill',foe:'root',n:7,t:'Beat Rootwalkers in Mosswild',at:'e'}],end:['My turnips thank you. I thank you. Mostly the turnips.'],c:55,xp:70},
  seeds:{n:'Seeds of Tomorrow',by:'linden',when:2,ask:['If we plant now, there will be a forest here when the dark is gone.','There are five patches of good soil out there. Will you plant them?'],steps:[{k:'use',spr:'soil',n:5,t:'Plant seeds in the soil patches',at:'e',nm:'Plant a seed'}],end:['Five little trees. One day somebody will climb them and never know it was you.'],c:45,xp:70,give:['berry',6]},
  hum:{n:'The Humming Stones',by:'tovi',when:2,ask:['The old stones are humming the wrong tune, dear. It is giving me a headache.','Listen to the order, then play it back to them.'],steps:[{k:'order',n:5,t:'Copy the tune of the humming stones',at:'e'}],end:['Ahh. That is the tune my grandmother danced to.'],c:50,xp:80},
  deer:{n:'The Deer Path',by:'linden',when:2,after:'seeds',ask:['The deer have a secret path through Mosswild. They run it every morning.','Touch the first ring and see if you can keep up!'],steps:[{k:'race',n:7,t:'Run the deer path through every ring',at:'e'}],end:['You run like you have four legs!'],c:60,xp:80,hat:5},

  bottles:{n:'Message in Six Bottles',by:'suri',when:2,ask:['My brother sails far away. He writes me letters in bottles.','The dark scattered them all over Tidemere. Can you find six?'],steps:[{k:'get',spr:'bottle',n:6,t:'Collect bottles in Tidemere',at:'w',nm:'a bottle'}],end:['He says he saw a whale, he misses my cooking, and he is on his way home.'],c:50,xp:70},
  lures:{n:'Lights That Lie',by:'marlo',when:2,ask:['See a pretty light by the water? That is no lantern. That is a Stilt Angler, and it bites.','Beat seven before they trick somebody.'],steps:[{k:'kill',foe:'angler',n:7,t:'Beat Stilt Anglers in Tidemere',at:'w'}],end:['The shore is dark tonight. Good and properly dark.'],c:55,xp:70},
  nell:{n:'Walk Me to the Pier',by:'nell',when:2,ask:['I left my drawing at the old pier. It has my whole family in it.','I am allowed to go if a wizard comes with me. Are you a wizard?'],steps:[{k:'lead',npc:'nell',n:1,t:'Walk Nell safely to the old pier',at:'w'}],end:['There it is! I will add you. You can stand next to my dog.'],c:45,xp:80,give:['fish',2]},
  springs:{n:'Clear Water',by:'marlo',when:2,after:'lures',ask:['Five springs feed this whole coast, and the dark got into every one.','A touch from your staff should wash them clean.'],steps:[{k:'use',spr:'spring',n:5,t:'Clean the springs of Tidemere',at:'w',nm:'Clean the spring'}],end:['Taste that. No, really, taste it. That is what home tastes like.'],c:60,xp:80},

  wicks:{n:'Snuffed Out',by:'kesh',when:2,ask:['The candles are walking around and setting fire to things. Candles! WALKING!','Snuff out seven Candlewicks for me.'],steps:[{k:'kill',foe:'candle',n:7,t:'Beat Candlewicks in Cinderreach',at:'f'}],end:['I will never be able to have a birthday cake again.'],c:55,xp:70},
  coal:{n:'Coal for the Forge',by:'brann',when:2,ask:['My forge went cold for the first time in ninety years.','Six lumps of living coal would wake it up.'],steps:[{k:'get',spr:'coal',n:6,t:'Gather living coal in Cinderreach',at:'f',nm:'living coal'}],end:['Hear that roar? Welcome back, old girl.'],c:70,xp:70},
  hearths:{n:'Five Cold Hearths',by:'brann',when:2,after:'coal',ask:['Travellers cross Cinderreach by going from hearth to hearth.','All five are out. Take this spark and light them again.'],steps:[{k:'use',spr:'hearth',n:5,t:'Light the hearths of Cinderreach',at:'f',nm:'Light the hearth'}],end:['Five lights in the dark. Somebody will find their way home tonight.'],c:60,xp:80},
  hold:{n:'Hold the Line',by:'vera',when:2,ask:['Monsters gather at the old watch post every night. I need somebody stubborn.','Raise the flag there and beat all three waves. Do not wander off.'],steps:[{k:'wave',w:[['candle','candle','salam'],['salam','salam','candle'],['brazier','candle','candle','salam']],n:3,t:'Raise the flag at the watch post and hold on',at:'f'}],end:['You held it alone. I have seen whole armies do worse.'],c:80,xp:100,hat:7},

  kites:{n:'Kite Season',by:'zara',when:2,ask:['Storm Kites keep stealing the lightning right out of the sky!','Pull seven of them down.'],steps:[{k:'kill',foe:'kite',n:7,t:'Beat Storm Kites in Voltmoor',at:'v'}],end:['The sky sounds right again. Hear the thunder? Lovely.'],c:55,xp:70},
  cogs:{n:'Six Lost Cogs',by:'dot',when:2,ask:['My best invention exploded. Again! It rained cogs all over Voltmoor.','I need six back. Watch out, some are still spinning.'],steps:[{k:'get',spr:'cog',n:6,t:'Find cogs in Voltmoor',at:'v',nm:'a cog'}],end:['Perfect! Now it will only explode a LITTLE bit.'],c:55,xp:70},
  rods:{n:'Rewire the Rods',by:'ivo',when:2,ask:['These lightning rods must be connected in precisely the right order.','Watch the flashes. Copy the flashes. Do not lick the rods.'],steps:[{k:'order',n:5,t:'Connect the lightning rods in order',at:'v'}],end:['Marvellous! Nobody has ever listened to the part about licking before.'],c:60,xp:80},
  storm:{n:'Beat the Storm',by:'zara',when:2,after:'kites',ask:['I am the fastest runner in Tinkerton. I even beat the storm once.','Touch the first ring and show me what you have got!'],steps:[{k:'race',n:7,t:'Race the storm through every ring',at:'v'}],end:['You were a blur! Okay. SECOND fastest runner in Tinkerton. That is me now.'],c:60,xp:80},

  home:{n:'Home Again',by:'oda',when:3,ask:['Hearthmere is ours again! It is a bit... crunched.','Fix up six broken spots and I will bake until my arms fall off.'],steps:[{k:'use',spr:'hammer',n:6,t:'Repair Hearthmere',at:'h',nm:'Repair it'}],end:['Look at it. Just look at it. Now, who wants cake?'],c:120,xp:120},
  altars:{n:'The Four Altars',by:'maren',when:3,ask:['You carry all four elements now, and they sit quietly in you. Do you know how rare that is?','Each land has an altar. Stand near it and cast that land\'s own element at it.'],steps:[{k:'el',spr:'altar',n:4,t:'Cast the matching element at each altar',at:'*'}],end:['Balance. Not one person holding all the power, but all of it shared around.'],c:120,xp:140},
  scraps:{n:'What the Dark Left Behind',by:'halden',when:3,ask:['Some of that darkness got away when Ash fell. It is gathering south of the village.','Raise the flag there and finish it for good.'],steps:[{k:'wave',w:[['hollow','blot','blot'],['lamp','hollow','hollow'],['lamp','lamp','blot','blot'],['hollow','hollow','lamp','blot','blot']],n:4,t:'Raise the flag and beat the last of the dark',at:'m'}],end:['That is the last of it. I am going to put my feet up. Both of them!'],c:140,xp:160},
  pages:{n:'The Lost Pages',by:'ash',when:3,ask:['I wrote it all down while I was changing. Ten pages. The wind took most of them.','Would you find the rest? I think I need to read them to be sure I am me again.'],steps:[{k:'pages',n:10,t:'Find all ten of Ash\'s pages'}],end:['...I remember writing this one. I was so lonely, and you were right there.','Thank you for reading them. All of them.'],c:100,xp:140},
  sit:{n:'Sitting With Ash',by:'ash',when:3,after:'pages',ask:['Everybody is being so kind to me. I do not know what to do with it.','Will you walk with me? Up to our hill, like we used to.'],steps:[{k:'lead',npc:'ash',n:1,t:'Walk with Ash to the old hill',at:'hill'}],end:['I thought I needed four elements to be somebody.','I only needed one friend.'],c:60,xp:160},
  first:{n:'Pip\'s First Staff',by:'pip',when:3,ask:['Master Maren says I can start learning! ME!','But I need a staff. A good branch, a wish crystal, some golden thread, and, um, a snack.'],steps:[{k:'get',spr:'part',vary:1,n:4,t:'Find the parts for Pip\'s staff',at:'*',nm:'a staff part'}],end:['It is PERFECT. I am going to hug it forever.','I will be the best student you ever had!'],c:60,xp:160,hat:8}};
const QIDS=Object.keys(QUESTS),SIDE=QIDS.filter(q=>QUESTS[q].when>1);
