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
