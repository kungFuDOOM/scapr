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
};

/** Ids that have been renamed, for old saves. */
export const ITEM_ALIASES = { ore: 'copper_ore' };
