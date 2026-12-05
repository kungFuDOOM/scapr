# Design notes

## Chunk 1: bigger world, districts, banners

- **World**: 120 x 104 tiles (`WORLD` in `src/world/districts.js`), +x east, +z south. Grid sizes are `SIZE_X/SIZE_Z/HALF_X/HALF_Z` in `grid.js`; block with `blockTile`, `blockRect`, `blockWhere`.
- **Districts**: `DISTRICTS` = `{id, name, subtitle, skills, color, bounds}` for `downtown`, `harbor`, `park`, `quarry`, `market`; `districtAt(x, z, inset)`. The north-west corner (`OUTSKIRTS`) is solid buildings.
- **Spot data** (same file): `TREE_SPOTS`, `ROCK_SPOTS` = `{id, type, district, x, z}` with names in `TREE_TYPES` / `ROCK_TYPES`; `FISHING_SPOTS` = `{id, type:'fishing', x, z, stand}` (`x,z` water, `stand` deck tile).
- **Runtime spots**: `world.spots.list` (`spots.js`) adds `name`, `hit`, `depleted` and, for trees and rocks, `setDepleted(bool)` (swaps to stump or rubble). `world.pick` returns `{spot}`; `visit()` in `main.js` walks there. Gathering is the hook for chunk 2. Downtown's original nodes are still `world.resources`.
- **Landmarks**: `BANK` and `EXCHANGE` = footprint plus walkable `entrance` tile (chunk 5). The small Downtown shop also says BANK; it is scenery.
- **Building a district**: `build*(context)` gets `{grid, chunks, kit, materials, occluders}`. Draw into `chunks.at(x, z)`; `kit.js` has lamps, signals, benches, crates, gateways.
- **Culling and settings**: `culler.add(object, scale)` in `chunks.js`. `settings.js` holds draw distance low/medium/high (`scaper.drawDistance`), scaling fog and cull range; `setDrawDistance` applies live. UI toggle is chunk 6.
- **Banners**: `zones.js` reports district entry (hysteresis plus repeat guard) to `ui.showBanner`.
- **Other hooks**: `player.warp`, `view.snap`, `grid.nearestWalkable`, `ui.openPanel/closePanels`.
- **QA** (`window.__scapr`): `teleport(x,z)`, `district`, `districts`, `spots`, `fishingSpots`, `landmarks`, `screenOf(kind|id)` (`'tree'`/`'rock'` are Downtown nodes, `'spot:tree'` is the park one), `screenAt`, `walkTo`, `walkable`, `reachable`, `setDepleted`, `setDrawDistance`, `openPanel`, `showBanner`, `stats`.

## Rebase onto main

The expansion branch was rebased onto main: the home screen, character creator, rigged characters and city variety are now the base.

- `world.update(dt, playerPosition, focus)`: culling and the sun follow `focus` (the plaza behind the home screen).
- District banners start only in the game; leaving for the home screen drops the current one.
- `window.__scapr` has both sets of hooks, including `screens`. Use `screens.show('game')` before tapping the world.
- Follow-up: `sun.js` snaps shadows to the texel size it was created with, so `world.setShadowSize` (Low quality) should update that too.

## Chunk 2: gathering, 28-slot bag, message log

Replaces chunk 1's runtime-spot notes: `resources.js`, `gather.js`, `visit()`, `world.resources`, `TREE_TYPES`/`ROCK_TYPES` and the `'fishing'` type are gone.

- **Node types**: `src/gather/nodes.js` `NODE_TYPES[type]` = `{group: tree|rock|fishing, skill, level, xp, item, tool, chance, deplete, respawn, name, message, ...}`; `TICK` 2.4 s; `successChance(def, level)`. Types: tree/oak/pine/golden (1/5/15/30), stone/copper/iron/silver (1/1/15/30), minnows/mackerel/tuna (1/10/25).
- **Nodes**: every one, Downtown included, is in `world.spots.list`: `{id, type, def, district, x, z, stand?, depleted, setDepleted, shake?, moveTo?}`. `world.pick` returns `{spot}` or `{point}`. Trees and rocks are instanced per district and type. Fishing spots keep their type and move among `FISHING_LOCATIONS`.
- **Loop**: `gather/system.js` (`interact(node)`, `stop()`, `active`); `gather/lifecycle.js` owns depletion and respawn (`deplete`, `respawn`, `fast`). Change depletion through it, not `setDepleted`.
- **Messages**: `log(text, kind)` from `src/messages.js` (kind `''|'good'|'warn'`, last 100). The HUD shows the Log panel and a fading feed. `ui.toast(text, kind)` is only for notices that must not be missed.
- **Items**: `src/items.js` `ITEMS[id]` = `{name, examine, stackable?}`, icon `ICONS[id]`. Bag (`inventory.js`): `slots[k]` = `null | {id, qty}`; `add(id, n)` returns how many fitted; `canAdd`, `countOf`, `remove(index)`. Only stackables (coins) share a slot.
- **Bank placeholder**: `bank.js` `{items: {id: qty}, adjust(id, delta), countOf}`; chunk 5 builds the UI.
- **Saves**: `storage.js` `read/write` (JSON), keys `scaper.skills`, `scaper.bag`, `scaper.bank`; moves any old `scapr.*` keys on import.
- **QA**: `nodes`, `screenOf(id|type|group)` (`'tree'` basic tree, `'rock'` any rock, `'spot:<type>'` outside Downtown), `interact(id)`, `gathering`, `depleteNode`, `respawnNode`, `fastRespawn`, `bag`, `give`, `clearBag`, `bank`, `bankAdjust`, `skills`, `setLevel`, `log` (strings), `messages`.
