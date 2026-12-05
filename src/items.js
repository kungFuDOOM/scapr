// Every item in the game. Icons live in icons.js, keyed by item id.
export const ITEMS = {
  logs: { name: 'Logs', examine: 'Two lengths of ordinary street timber.' },
  oak_logs: { name: 'Oak logs', examine: 'Dense, pale-hearted wood from a Mill Park oak.' },
  pine_logs: { name: 'Pine logs', examine: 'Long, straight and sticky with resin.' },
  gold_logs: { name: 'Goldleaf logs', examine: 'The grain catches the light like brass.' },
  grey_stone: { name: 'Grey stone', examine: 'A fist-sized chunk of plain quarry rock.' },
  copper_ore: { name: 'Copper ore', examine: 'Rock freckled with warm orange metal.' },
  iron_ore: { name: 'Iron ore', examine: 'Heavy, dark ore with rusty seams.' },
  silver_shard: { name: 'Silver shard', examine: 'A cold, glinting crystal threaded with silver.' },
  minnows: { name: 'Minnows', examine: 'A handful of tiny harbour fish.' },
  mackerel: { name: 'Mackerel', examine: 'Striped, silvery and very fresh.' },
  tuna: { name: 'Deep-water tuna', examine: 'A heavyweight hauled up from past the piers.' },
  coins: { name: 'Coins', examine: 'Play money. Spends nowhere but here.', stackable: true },
};

/** Ids that have been renamed, for old saves. */
export const ITEM_ALIASES = { ore: 'copper_ore' };
