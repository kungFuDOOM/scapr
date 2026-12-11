// City jobs, side hustles, stylized caper contracts, and cooking/crafting recipes.

export const DELIVERY_ROUTES = [
  {
    id: 'espresso-run',
    title: 'Hot Espresso Run',
    pickup: { x: 1.5, z: -7, label: 'Downtown Coffee House' },
    dropoff: { x: 75, z: -24, label: 'Maplecrest Suburbs' },
    cash: 75,
    xp: { driving: 38, fitness: 24 },
  },
  {
    id: 'foundry-parts',
    title: 'Foundry Rush Parcel',
    pickup: { x: -75, z: -8, label: 'Ironworks Foundry' },
    dropoff: { x: 16, z: 28, label: 'Harbor Quayside' },
    cash: 85,
    xp: { driving: 44, trading: 20 },
  },
  {
    id: 'boutique-drop',
    title: 'Westside Style Drop',
    pickup: { x: -38, z: -38, label: 'Threads & Fits' },
    dropoff: { x: 4, z: -32, label: 'Market Square' },
    cash: 65,
    xp: { driving: 32, fitness: 20 },
  },
];

export const TAXI_FARES = [
  {
    id: 'suburb-commuter',
    title: 'Suburb Commuter Fare',
    pickup: { x: 70, z: -18, label: 'Maplecrest Cul-de-Sac' },
    dropoff: { x: -6, z: -24, label: 'The Exchange Steps' },
    cash: 85,
    xp: { driving: 52 },
  },
  {
    id: 'harbor-tourist',
    title: 'Pier Sightseeing Fare',
    pickup: { x: 10, z: 26, label: 'Harbor Pier Gate' },
    dropoff: { x: -48, z: -36, label: 'Motorway Motors' },
    cash: 90,
    xp: { driving: 56 },
  },
  {
    id: 'park-jogger',
    title: 'Mill Park Express',
    pickup: { x: 36, z: 6, label: 'Mill Park Track' },
    dropoff: { x: -66, z: 12, label: 'Ironworks Yard' },
    cash: 78,
    xp: { driving: 48 },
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
    xp: 48,
  },
  {
    id: 'bench-repair',
    title: 'Repair Park Bandstand',
    spot: { x: 39, z: 10, label: 'Mill Park Bandstand' },
    verb: 'Tightening timber joints...',
    duration: 3.0,
    cash: 60,
    skill: 'crafting',
    xp: 46,
  },
  {
    id: 'suburb-trim',
    title: 'Maplecrest Lawn Sprint',
    spot: { x: 78, z: -12, label: 'Maplecrest Pocket Park' },
    verb: 'Hauling garden trimmings...',
    duration: 3.0,
    cash: 55,
    skill: 'fitness',
    xp: 45,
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
    xp: { hacking: 75, driving: 45 },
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
    xp: { hacking: 115, driving: 70 },
    target: { x: 8, z: 36, label: 'Main Pier Manifest Box' },
    stash: { x: -78, z: 18, label: 'Chop-Yard Garage' },
  },
  {
    id: 'vault-contract',
    name: 'After-Hours Vault Contract',
    summary: 'Crack the Bank side-vault cipher, lose Metro Patrol, & drop the bond case in Maplecrest.',
    hackLevel: 3,
    hackTime: 4.5,
    stars: 3,
    cash: 480,
    xp: { hacking: 165, driving: 110, trading: 55 },
    target: { x: 11, z: -40, label: 'Bank Side-Vault Panel' },
    stash: { x: 82, z: -36, label: 'Maplecrest Safe House' },
  },
];

export const COOK_RECIPES = [
  { id: 'grilled_fish', name: 'Grilled Harbor Fish', level: 1, xp: 34, output: 'grilled_fish', inputs: [{ id: 'minnows', count: 1 }] },
  { id: 'espresso_cup', name: 'Double Espresso', level: 1, xp: 30, output: 'espresso_cup', inputs: [{ id: 'coffee_beans', count: 1 }] },
  { id: 'street_taco', name: 'Spiced Fish Taco', level: 2, xp: 52, output: 'street_taco', inputs: [{ id: 'mackerel', count: 1 }, { id: 'spices', count: 1 }] },
  { id: 'tuna_bowl', name: 'Harbor Tuna Bowl', level: 4, xp: 88, output: 'tuna_bowl', inputs: [{ id: 'tuna', count: 1 }, { id: 'spices', count: 1 }] },
];

export const CRAFT_RECIPES = [
  { id: 'skate_deck', name: 'Custom Skate Deck', level: 1, xp: 40, output: 'skate_deck', inputs: [{ id: 'logs', count: 2 }] },
  { id: 'copper_gadget', name: 'Pocket Synth', level: 1, xp: 48, output: 'copper_gadget', inputs: [{ id: 'copper_ore', count: 1 }, { id: 'circuit_kit', count: 1 }] },
  { id: 'lockpick_set', name: 'Bypass Kit', level: 2, xp: 62, output: 'lockpick_set', inputs: [{ id: 'iron_ore', count: 1 }, { id: 'circuit_kit', count: 1 }] },
  { id: 'signal_jammer', name: 'Signal Scrambler', level: 3, xp: 95, output: 'signal_jammer', inputs: [{ id: 'copper_ore', count: 1 }, { id: 'circuit_kit', count: 2 }] },
];
