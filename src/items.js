// Every item in the game. Icons live in icons.js, keyed by item id.
export const ITEMS = {
  logs: { name: 'Logs', examine: 'Two logs of ordinary street timber. Still faintly smells of dog.' },
  oak_logs: { name: 'Oak logs', examine: 'Solid oak. Somewhere a furniture catalogue just got excited.' },
  pine_logs: { name: 'Pine logs', examine: 'Sticky with resin. You will be finding it on your phone for a week.' },
  gold_logs: { name: 'Goldleaf logs', examine: 'Goldleaf timber. Too fancy to burn, too heavy to wear.' },
  grey_stone: { name: 'Grey stone', examine: 'A fist of plain grey rock. Would make a very honest paperweight.' },
  copper_ore: { name: 'Copper ore', examine: 'Rock freckled with copper. Somewhere a charging cable dreams of this.' },
  iron_ore: { name: 'Iron ore', examine: 'Heavy, rusty and bad for the bottom of your bag.' },
  silver_shard: { name: 'Silver shard', examine: 'A cold, glinting shard. Do not let a magpie see it.' },
  minnows: { name: 'Minnows', examine: 'A handful of minnows. Technically a feast, if you are a thimble.' },
  mackerel: { name: 'Mackerel', examine: 'Striped, silver and judging you with one eye.' },
  tuna: { name: 'Deep-water tuna', examine: 'A deep-water heavyweight. Your bag will never forgive you.' },
  coins: { name: 'Coins', examine: 'Play money. Accepted everywhere that does not exist.', stackable: true },
  coffee_beans: { name: 'Espresso Beans', examine: 'Roasted dark enough to wake up an entire cul-de-sac.' },
  spices: { name: 'Street Spices', examine: 'Smoky chili, citrus zest, and a secret Harbor blend.' },
  circuit_kit: { name: 'Circuit Kit', examine: 'Microcontrollers, ribbon cables, and one tiny screwdriver.' },
  energy_drink: { name: 'Volt Fizz', examine: 'Neon citrus energy can. Drink for a 25s sprint boost.', edible: true, fitnessXp: 24 },
  grilled_fish: { name: 'Grilled Harbor Fish', examine: 'Crisp-skinned dockside catch. Eat for a sprint boost.', edible: true, fitnessXp: 30 },
  street_taco: { name: 'Spiced Fish Taco', examine: 'Sizzling street-cart favorite. Sells great at vending pop-ups.', edible: true, fitnessXp: 38 },
  tuna_bowl: { name: 'Harbor Tuna Bowl', examine: 'Chef-grade dockside bowl. Premium energy & resale.', edible: true, fitnessXp: 52 },
  espresso_cup: { name: 'Double Espresso', examine: 'Liquid momentum in a paper cup. Eat for a sprint boost.', edible: true, fitnessXp: 32 },
  lockpick_set: { name: 'Bypass Kit', examine: 'Precision picks that shave 25% off caper bypass timers.' },
  signal_jammer: { name: 'Signal Scrambler', examine: 'Single-use pulse that clears Metro Patrol heat instantly.' },
  skate_deck: { name: 'Custom Skate Deck', examine: 'Hand-shaped oak cruiser deck. Popular with street buyers.' },
  copper_gadget: { name: 'Pocket Synth', examine: 'Crafted copper-cased beatbox with great street value.' },
};

/** Ids that have been renamed, for old saves. */
export const ITEM_ALIASES = { ore: 'copper_ore' };
