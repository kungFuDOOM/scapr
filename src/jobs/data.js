// City jobs, side hustles, capers, combat drills, hacks (Magic reskin),
// Focus buffs (Prayer reskin), artisan recipes, and gated Members activities.

export const DELIVERY_ROUTES = [
  {
    id: 'espresso-run',
    title: 'Hot Espresso Run',
    pickup: { x: 1.5, z: -7, label: 'Downtown Coffee House' },
    dropoff: { x: 75, z: -24, label: 'Maplecrest Suburbs' },
    cash: 75,
    xp: { focus: 42, strength: 28 },
  },
  {
    id: 'foundry-parts',
    title: 'Foundry Rush Parcel',
    pickup: { x: -75, z: -8, label: 'Ironworks Foundry' },
    dropoff: { x: 16, z: 28, label: 'Harbor Quayside' },
    cash: 85,
    xp: { focus: 48, smithing: 30 },
  },
  {
    id: 'boutique-drop',
    title: 'Westside Style Drop',
    pickup: { x: -38, z: -38, label: 'Threads & Fits' },
    dropoff: { x: 4, z: -32, label: 'Market Square' },
    cash: 65,
    xp: { focus: 36, crafting: 28 },
  },
];

export const TAXI_FARES = [
  {
    id: 'suburb-commuter',
    title: 'Suburb Commuter Fare',
    pickup: { x: 70, z: -18, label: 'Maplecrest Cul-de-Sac' },
    dropoff: { x: -6, z: -24, label: 'The Exchange Steps' },
    cash: 85,
    xp: { focus: 56, defence: 24 },
  },
  {
    id: 'harbor-tourist',
    title: 'Pier Sightseeing Fare',
    pickup: { x: 10, z: 26, label: 'Harbor Pier Gate' },
    dropoff: { x: -48, z: -36, label: 'Motorway Motors' },
    cash: 90,
    xp: { focus: 60, defence: 28 },
  },
  {
    id: 'park-jogger',
    title: 'Mill Park Express',
    pickup: { x: 36, z: 6, label: 'Mill Park Track' },
    dropoff: { x: -66, z: 12, label: 'Ironworks Yard' },
    cash: 78,
    xp: { focus: 52, defence: 22 },
  },
];

export const ODD_JOBS = [
  {
    id: 'meter-tune',
    title: 'Tune Harbor Crane Sensor',
    spot: { x: 18, z: 30, label: 'Harbor Gantry' },
    verb: 'Calibrating crane telemetry...',
    duration: 3.2,
    cash: 65,
    skill: 'hacking',
    xp: 52,
  },
  {
    id: 'bench-repair',
    title: 'Repair Park Bandstand',
    spot: { x: 39, z: 10, label: 'Mill Park Bandstand' },
    verb: 'Tightening timber joints...',
    duration: 3.0,
    cash: 60,
    skill: 'crafting',
    xp: 50,
  },
  {
    id: 'suburb-trim',
    title: 'Maplecrest Heavy Haul',
    spot: { x: 78, z: -12, label: 'Maplecrest Pocket Park' },
    verb: 'Hauling garden trimmings...',
    duration: 3.0,
    cash: 55,
    skill: 'strength',
    xp: 48,
  },
  {
    id: 'checkout-hotfix',
    title: 'Ship a Checkout Hotfix',
    spot: { x: -12, z: -10, label: 'Tech Lab Help Desk' },
    verb: 'Fixing a one-character bug...',
    duration: 4.2,
    cash: 78,
    skill: 'hacking',
    xp: 62,
  },
  {
    id: 'market-notes',
    title: 'Write Up the Closing Bell',
    spot: { x: -19.5, z: -38.5, label: 'The Exchange Steps' },
    verb: 'Making numbers sound intentional...',
    duration: 3.6,
    cash: 64,
    skill: 'focus',
    xp: 54,
  },
  {
    id: 'skate-clip',
    title: 'Film a Streetwear Clip',
    spot: { x: -44, z: -34, label: 'Westside Strip' },
    verb: 'Take nine. This is the one...',
    duration: 3.8,
    cash: 70,
    skill: 'crafting',
    xp: 56,
  },
  {
    id: 'loft-viewing',
    title: 'Stage a Loft Viewing',
    spot: { x: 74, z: -20, label: 'Maplecrest Loft' },
    verb: 'Moving the same sofa twice...',
    duration: 4,
    cash: 72,
    skill: 'strength',
    xp: 58,
  },
  {
    id: 'ridge-readings',
    title: 'Read the Ridge Instruments',
    spot: { x: -60, z: -88, label: 'Greyreach Standing Stones' },
    verb: 'Holding on to the clipboard...',
    duration: 4.4,
    cash: 96,
    skill: 'focus',
    xp: 74,
  },
  {
    id: 'crane-service',
    title: 'Grease the Yard Crane',
    spot: { x: -136, z: 24, label: 'Cinder Yard Crane' },
    verb: 'Persuading a rusted bearing...',
    duration: 4.4,
    cash: 98,
    skill: 'smithing',
    xp: 76,
  },
];

export const VENDING_SPOTS = [
  { x: 4, z: 5, label: 'Downtown Plaza' },
  { x: -4, z: -32, label: 'Market Square' },
  { x: 12, z: 28, label: 'Harbor Promenade' },
];

export const CAPERS = [
  {
    id: 'espresso-heist',
    name: 'Golden Espresso Caper',
    summary: 'Bypass the Tech Lab kiosk & stash prototype roast blueprints at the Docks.',
    hackLevel: 1,
    hackTime: 3.2,
    stars: 1,
    cash: 180,
    xp: { hacking: 85, defence: 45 },
    target: { x: -12, z: -10, label: 'Tech Lab Rear Terminal' },
    stash: { x: 72, z: 28, label: 'East Cargo Docks' },
  },
  {
    id: 'pier-manifest',
    name: 'Pier 3 Manifest Heist',
    summary: 'Copy the luxury import ledger at Harbor Pier & escape to Ironworks Garage.',
    hackLevel: 2,
    hackTime: 3.8,
    stars: 2,
    cash: 310,
    xp: { hacking: 125, defence: 72 },
    target: { x: 8, z: 36, label: 'Main Pier Manifest Box' },
    stash: { x: -78, z: 18, label: 'Chop-Yard Garage' },
  },
  {
    id: 'vault-contract',
    name: 'After-Hours Vault Contract',
    summary: 'Crack the Bank side-vault cipher, lose Metro Patrol, & drop the bond case in Maplecrest.',
    hackLevel: 5,
    hackTime: 4.5,
    stars: 3,
    cash: 480,
    xp: { hacking: 180, defence: 110, focus: 60 },
    target: { x: 11, z: -40, label: 'Bank Side-Vault Panel' },
    stash: { x: 82, z: -36, label: 'Maplecrest Safe House' },
  },
];

// ---- Combat Drills (light stylized training, no graphic violence)
export const COMBAT_DRILLS = [
  { id: 'heavy_bag', name: 'Heavy Bag Sparring', skill: 'attack', xp: 45, hpXp: 15, desc: 'Sharpen striking accuracy at the Gym (+Attack & Hitpoints XP).' },
  { id: 'street_press', name: 'Track Power Reps', skill: 'strength', xp: 45, hpXp: 15, desc: 'Build raw athletic power (+Strength & Hitpoints XP).' },
  { id: 'pad_drills', name: 'Defensive Footwork', skill: 'defence', xp: 45, hpXp: 15, desc: 'Guard & slip drills to keep cool under pressure (+Defence & Hitpoints XP).' },
  { id: 'range_sim', name: 'Holo Target Range', skill: 'marksmanship', xp: 48, hpXp: 16, desc: 'Non-lethal laser target course (+Marksmanship & Hitpoints XP).' },
];

// ---- Focus Buffs (replaces Prayer — temporary buffs drained over time)
export const FOCUS_BUFFS = [
  { id: 'sprint_stride', name: 'Sprint Stride', level: 1, drainPerSec: 0.7, desc: '+22% running speed across every district.' },
  { id: 'steady_wheel', name: 'Steady Wheel', level: 5, drainPerSec: 0.9, desc: '+18% tighter vehicle grip & acceleration.' },
  { id: 'ghost_signal', name: 'Ghost Signal', level: 10, drainPerSec: 1.1, desc: '35% faster Wanted Heat cooldown when out of sight.' },
];

// ---- Hacking Spells (replaces Magic — consume Chemistry Hack Charges)
export const HACK_SPELLS = [
  { id: 'door_bypass', name: 'Door Bypass', level: 1, charges: 1, xp: 54, desc: 'Crack a kiosk relay for +$35 and +54 Hacking XP. Needs 20 seconds to cool off.', cooldown: 20 },
  { id: 'camera_loop', name: 'Camera Loop', level: 5, charges: 2, xp: 82, desc: 'Loop street CCTV feeds to drop Wanted Heat by 1★ (clears all at Lv 15+).', cooldown: 8 },
  { id: 'emp_surge', name: 'EMP Pulse', level: 10, charges: 3, xp: 118, desc: 'Harmless stylized EMP burst that stalls pursuing cruisers for 6 seconds.', cooldown: 10 },
];

// ---- Free Artisan Recipes: Cooking, Crafting, Smithing, Firemaking, Chemistry
export const COOK_RECIPES = [
  { id: 'grilled_fish', name: 'Grilled Harbor Fish', level: 1, xp: 34, output: 'grilled_fish', inputs: [{ id: 'minnows', count: 1 }] },
  { id: 'espresso_cup', name: 'Double Espresso', level: 1, xp: 30, output: 'espresso_cup', inputs: [{ id: 'coffee_beans', count: 1 }] },
  { id: 'street_taco', name: 'Spiced Fish Taco', level: 5, xp: 62, output: 'street_taco', inputs: [{ id: 'mackerel', count: 1 }, { id: 'spices', count: 1 }] },
  { id: 'tuna_bowl', name: 'Harbor Tuna Bowl', level: 15, xp: 110, output: 'tuna_bowl', inputs: [{ id: 'tuna', count: 1 }, { id: 'spices', count: 1 }] },
];

export const CRAFT_RECIPES = [
  { id: 'skate_deck', name: 'Custom Skate Deck', level: 1, xp: 44, output: 'skate_deck', inputs: [{ id: 'logs', count: 2 }] },
  { id: 'copper_gadget', name: 'Pocket Synth', level: 5, xp: 64, output: 'copper_gadget', inputs: [{ id: 'copper_bar', count: 1 }, { id: 'circuit_kit', count: 1 }] },
];

export const SMITH_RECIPES = [
  { id: 'copper_bar', name: 'Smelt Copper Bar', level: 1, xp: 38, output: 'copper_bar', inputs: [{ id: 'copper_ore', count: 1 }] },
  { id: 'lockpick_set', name: 'Forge Bypass Kit', level: 5, xp: 68, output: 'lockpick_set', inputs: [{ id: 'iron_ore', count: 1 }, { id: 'copper_bar', count: 1 }] },
  { id: 'steel_plate', name: 'Forge Alloy Plate', level: 12, xp: 105, output: 'steel_plate', inputs: [{ id: 'iron_ore', count: 2 }] },
];

export const CHEMISTRY_RECIPES = [
  { id: 'hack_charge_pack', name: 'Synthesize Hack Charges (×5)', level: 1, xp: 48, output: 'hack_charge', outputQty: 5, inputs: [{ id: 'circuit_kit', count: 1 }] },
  { id: 'copper_charge_pack', name: 'Copper Hack Charges (×8)', level: 8, xp: 84, output: 'hack_charge', outputQty: 8, inputs: [{ id: 'copper_ore', count: 1 }, { id: 'circuit_kit', count: 1 }] },
  { id: 'signal_jammer', name: 'Synthesize Signal Scrambler', level: 12, xp: 115, output: 'signal_jammer', outputQty: 1, inputs: [{ id: 'hack_charge', count: 3 }, { id: 'iron_ore', count: 1 }] },
];

export const FIREMAKING_RECIPES = [
  { id: 'burn_logs', name: 'Light Street Barrel (Logs)', level: 1, xp: 40, input: 'logs', cash: 10 },
  { id: 'burn_oak', name: 'Light Oak Charcoal Grill', level: 15, xp: 65, input: 'oak_logs', cash: 18 },
  { id: 'burn_pine', name: 'Light Pine Bonfire Beacon', level: 30, xp: 98, input: 'pine_logs', cash: 28 },
];

// ---- Members-Only Activities (9 Members skills — strictly gated by Solana membership)
export const MEMBERS_ACTIVITIES = [
  {
    id: 'parkour_rooftop',
    skill: 'parkour',
    name: 'Downtown Rooftop Course',
    summary: 'Sprint skyline ledges & AC vaults across Downtown rooftops.',
    spot: { x: -4, z: -14, label: 'Downtown Rooftop Ladder' },
    cash: 95,
    xp: 92,
    heat: 0,
  },
  {
    id: 'boating_harbor',
    skill: 'boating',
    name: 'Harbor Pier 3 Coastal Run',
    summary: 'Pilot a harbor skiff between Main Pier and East Cargo Docks.',
    spot: { x: 10, z: 42, label: 'Harbor Marina Berth' },
    cash: 110,
    xp: 104,
    heat: 0,
  },
  {
    id: 'bounty_board',
    skill: 'bounty_hunting',
    name: 'Bounty Board: Rogue Courier',
    summary: 'Track an assigned city bounty target across Westside Strip.',
    spot: { x: -48, z: -32, label: 'Westside Bounty Board' },
    cash: 145,
    xp: 120,
    heat: 0,
  },
  {
    id: 'thieving_stalls',
    skill: 'thieving',
    name: 'Market Stall & Alley Safe',
    summary: 'Pickpocket marks, swipe stall tins, or crack safes (+1★ Heat).',
    spot: { x: -6, z: -34, label: 'Market Square Stalls' },
    cash: 130,
    xp: 112,
    heat: 1,
  },
  {
    id: 'construction_apt',
    skill: 'construction',
    name: 'Upgrade Own Apartment',
    summary: 'Install modular loft furniture & studio benches in Maplecrest.',
    spot: { x: 74, z: -20, label: 'Maplecrest Loft' },
    cash: 75,
    xp: 96,
    heat: 0,
  },
  {
    id: 'farming_rooftop',
    skill: 'farming',
    name: 'Rooftop Garden Harvest',
    summary: 'Tend hydroponic skyline beds & harvest Rooftop Mint.',
    spot: { x: 38, z: 6, label: 'Mill Park Conservatory' },
    cash: 70,
    xp: 88,
    rewardItem: 'urban_herb',
    heat: 0,
  },
  {
    id: 'gunsmithing_bench',
    skill: 'gunsmithing',
    name: 'Tagger Hardware Bench',
    summary: 'Tune non-lethal holo-range rails and precision optics.',
    spot: { x: -68, z: -16, label: 'Ironworks Precision Bay' },
    cash: 95,
    xp: 98,
    heat: 0,
  },
  {
    id: 'pharmacy_mix',
    skill: 'pharmacy',
    name: 'Mix Focus Tonic',
    summary: 'Compound urban herbs & caffeine into a Pharmacy Focus Tonic.',
    spot: { x: 1.5, z: -7, label: 'Downtown Apothecary Counter' },
    cash: 60,
    xp: 95,
    rewardItem: 'focus_tonic',
    heat: 0,
  },
  {
    id: 'hunter_drones',
    skill: 'hunter',
    name: 'Mill Park Drone Tagging',
    summary: 'Track and net stray delivery drones around Mill Park & Quarry.',
    spot: { x: -40, z: 15, label: 'Quarry Rim Perch' },
    cash: 105,
    xp: 102,
    heat: 0,
  },
];
