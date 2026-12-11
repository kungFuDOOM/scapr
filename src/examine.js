// Every examine line that is not an item (those sit with the items in items.js).
// Pure data, so quests and NPCs can read it too.

/** Per gathering node type: [while it stands, once it is used up]. */
export const NODE_EXAMINE = {
  tree: ['A tree. It has seen things, mostly pigeons.', 'A stump. The pigeons are filing a complaint.'],
  oak: ['An oak that has outlasted four coffee chains on this block.', 'All that is left of an oak. It is growing back out of spite.'],
  pine: ['So tall it probably gets better phone signal than you.', 'A pine stump. Still smells like a car air freshener.'],
  golden: ['Its leaves are gold-coloured. Three influencers have already tried to pose in it.', 'The shine has gone. So have the influencers.'],
  stone: ['A rock. Dependable, grey, never replies to messages.', 'Gravel with ambitions of being a rock again.'],
  copper: ['Orange flecks of copper. Half the phone chargers in town started like this.', 'Picked clean. Not so much as a penny left in it.'],
  iron: ['Rusty seams. This rock really needs to stay out of the rain.', 'The iron has clocked off for now.'],
  silver: ['A silver crystal, sparkling like it has its own publicist.', 'The sparkle is on a short break.'],
  minnows: ['Tiny fish, travelling in a group for confidence.', 'Just water. The minnows have gone to a meeting.'],
  mackerel: ['A mackerel shoal, doing laps like it is training for something.', 'Ripple-free. The mackerel have moved to a trendier spot.'],
  tuna: ['Something large is down there, and it has seen your tiny rod.', 'Deep, dark and, for the moment, tuna-less.'],
};

/** Per landmark, shop or prop id (world/landmarks.js). */
export const LANDMARK_EXAMINE = {
  bank: 'Heavy stone, a clock tower and a queue rope. Your money would feel very important in here.',
  exchange: 'The Exchange. Numbers go up, numbers go down, someone shouts "fundamentals".',
  'quote-board': 'A public market board. Every figure on it is play money, which is a relief.',
  'bank-door': 'Heavy brass doors, polished daily by someone who takes it very personally.',
  'clock-post': 'A square clock. Both faces agree, which is more than most committees manage.',
  'shop-coffee': 'A coffee house with a giant rooftop cup. Subtlety was not on the menu.',
  'shop-tech': 'Tech Lab. They will fix your screen and judge your cable drawer.',
  'shop-bank': 'Cash Corner: money advice from one window, permanently "back in five".',
  'shop-gym': 'A gym with a climbing wall outside, for people who find stairs too easy.',
  fountain: 'The old fountain. It accepts coins and grants roughly nothing.',
  'food-cart': 'A food cart. The special is whatever did not sell yesterday, reimagined.',
  'bus-shelter': 'Bus 7 is due in two minutes. It has been due in two minutes since spring.',
  'pier-main': 'The main pier: creaky planks, sea air and one suspiciously confident gull.',
  'pier-east': 'The east boardwalk. Great for long walks and dropping your keys forever.',
  'gantry-crane': 'A gantry crane holding one container mid-air. Try not to think about lunch breaks.',
  'jib-crane': 'A little quay crane. It lifts one crate at a time and expects applause.',
  'fishing-shack': 'Bait & Line. Smells exactly the way the sign promises.',
  mill: 'The old mill. The wheel last did honest work before anyone here was born.',
  pond: 'The mill pond. The ducks run it as a members-only club.',
  bandstand: 'A bandstand. Currently booked by one man and a very patient ukulele.',
  'tower-crane': 'A tower crane. Its operator has the best view and the longest bathroom trip.',
  'site-frame': 'A half-built tower. "Luxury flats coming soon", for generous values of soon.',
  'site-office': 'The site office: three hard hats, one kettle, zero working biros.',
  excavator: 'An excavator. Yes, you want a go. No, they will not let you.',
  'motorway-motors': 'Motorway Motors: gleaming show cars, custom paint jobs, and instant valet delivery.',
  'threads-fits': 'Threads & Fits: streetwear, suits, helmets, and caps fresh off the Westside runway.',
  'alley-terminal': 'An unguarded city network box. Great for Hacking practice—or wiping Patrol records.',
  'pay-n-clear': 'Municipal Pay-N-Clear kiosk. Settle your Metro Patrol citations with zero paperwork.',
  'foundry-workbench': 'Ironworks Foundry workbench. Craft gadgets, skate decks, bypass kits, and scramblers.',
  'fitness-track': 'Mill Park Outdoor Gym. Pump reps to level Fitness and sprint faster across the city.',
};

/** Ground, by what is underfoot: road, water, a district id or `city`. */
export const GROUND = {
  road: { name: 'Road', examine: 'Tarmac. Look both ways, then look at the pothole.' },
  water: { name: 'Water', examine: 'Harbor water. Refreshing to look at and strictly to look at.' },
  downtown: { name: 'Pavement', examine: 'Downtown paving, decorated with gum of several historical periods.' },
  harbor: { name: 'Quayside', examine: 'Salt-stained concrete. It squeaks under wet trainers.' },
  park: { name: 'Turf', examine: 'City grass. The bare patches have been here longer than the council.' },
  quarry: { name: 'Gravel', examine: 'Gravel. Some of it is already in your shoe.' },
  market: { name: 'Square paving', examine: 'Market cobbles, worn smooth by bargain hunters.' },
  suburbs: { name: 'Maplecrest lawn', examine: 'Freshly mowed suburban grass with zero tolerance for rogue dandelions.' },
  industrial: { name: 'Foundry concrete', examine: 'Oil-speckled industrial slab. Smells faintly of hot steel and overtime.' },
  westside: { name: 'Westside boulevard', examine: 'Sun-warmed strip concrete beside the showrooms and alley terminals.' },
  city: { name: 'Ground', examine: 'Solid ground. An underrated feature.' },
};

/** Townsfolk, by NPC id (npc/data.js); the spare lines await more of them. */
export const NPC_EXAMINE = {
  'npc:guide': 'A local guide with a lanyard and an alarming amount of enthusiasm.',
  'npc:teller': 'A bank teller who has heard every "can I have a free sample" joke twice.',
  'npc:broker': 'A broker holding three phones and apparently losing an argument with all of them.',
  'npc:fishmonger': 'A fishmonger. Firm handshake, firmer smell.',
  'npc:ranger': 'A park ranger on first-name terms with several squirrels.',
  'npc:foreman': 'A foreman whose hi-vis jacket can be seen from low orbit.',
  'npc:barista': 'A barista who will spell your name wrong with total confidence.',
  'npc:dockhand': 'A dock worker in hi-vis who can tie nine knots and untie two.',
  'npc:banker': 'A banker in a very pressed suit. Even the tie looks like it earns interest.',
  'npc:vendor': 'A stallholder. Everything is "last one", including the other nine.',
  'npc:dealer': 'Vinnie, owner of Motorway Motors. Calls every hatchback "a future classic".',
  'npc:stylist': 'Tessa from Threads & Fits. Can spot mismatched sneakers from two blocks away.',
  'npc:fixer': 'Kira, a sharp-eyed city fixer who routes side hustles and quiet caper contracts.',
};
