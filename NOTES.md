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

## Chunk 3: context menu and examine

- **Entities** (`src/entities.js`, `world.entities`): `{id, kind, name, examine, actions: [{id, verb, run?}], defaultAction, position, hits}`; getters allowed. `add(spec)` takes `hits` (meshes), fixed `boxes` `[x0,y0,z0,x1,y1,z1]`, or `size: [w, h]` for a box that follows `position`; also `remove`, `get`, `handle(actionId, fn)`, `perform(entity, actionId)`. Menu colour comes from `kind` (`.context-menu .tone-<kind>`).
- **Registered**: every gathering node (same id, `entity.node`; no actions while depleted) and `world/landmarks.js` (`building`, `approach`, `actions`). Landmarks without actions are examine-only and taps pass through them. Keep their volumes in step with the builders.
- **Picking**: `world.pick` now returns `{entities, primary, point}` (replaces `{spot}`).
- **Input and menu**: `input.js` reports `onTap` / `onContext` in client pixels (right-click without drag, or a 450 ms still press). `contextMenu.js` is the generic list; `interactions.js` builds its options and handles `gather`, `visit-bank` (chunk 5: open the bank here) and `read-quotes`.
- **Text**: `examine.js` (nodes, landmarks, ground, `NPC_EXAMINE` ids `npc:guide|teller|broker|fishmonger|ranger|foreman|barista|vendor`); item lines stay in `items.js`. NPCs: `add({id, kind: 'npc', name, examine: NPC_EXAMINE[id], actions: [{id: 'talk', verb: 'Talk to', run}], position, size, approach})`.
- `ui.notice(text)`: log, plus a toast when the feed is covered.
- **QA**: `entities`, `entity(id)`, `screenOf(entityId)`, `pickAt(x, y)`, `openContextMenuAt(entityId | {x, y}, {touch})`, `contextMenu`, `chooseOption(index | label)`, `closeContextMenu`, `examine(id)`, `examineText`.

## Chunk 4: minimap and compass

- **Static map**: `world/mapImage.js` `createMapImage(grid)` paints the city once (4 px per tile, 60 tiles of margin) from district and layout data, `skylinePlot` (`skyline.js`), and the walk grid for any other blocked tile.
- **Shared data** (`districts.js`): `STRUCTURES`, `CONTAINER_STACKS`, `STALLS`, `MARKET_ROUNDELS`, `POND`, `BANDSTAND`, `QUAY_DECKING`, `APRON`, `TRAILS`, `QUARRY_BEDS`. Builders and painters read these; add new buildings there so they appear on the map.
- **HUD**: `minimap.js` fills `ui.corner` (`.minimap`, size `--map`: 150 / 110 portrait / 96 landscape, round on phones). 40 tiles radius, up = camera forward, checks at 10 fps and redraws only on change.
- **Dots**: undepleted nodes from `world.spots.list` (colours in `NODE_COLORS`); every `world.entities` with `kind: 'npc'` is a yellow dot, so new NPCs need nothing more. Badges for `BANK` and `EXCHANGE` are in `BADGES`.
- **Input**: click or tap walks to `grid.nearestWalkable`. Compass calls `view.reset(0)` (north-up); the game still arrives facing north-west. `view.yaw` is new.
- **Layout**: right-hand panels start below the map (landscape phones: left of it); portrait status chip sits left.
- **QA**: `minimapPoint(x, z)`, `minimapWorld(px, py)`, `minimap` (state), `minimapImage()`, `cameraYaw`, `rotateCamera(rad)`, `faceNorth()`.

## Chunk 5: NPCs, dialog, quest, bank, Exchange

- **NPCs**: data in `npc/data.js` (`npc:barista|dockhand|ranger|banker`, home, radius, appearance, outfit); `npc/system.js` strolls, culls (static past 34 tiles, hidden past draw distance) and registers the entities (`talk`, banker also `bank`). `npc/outfits.js` fits accessories to the CC0 model's `Torso`/`Hips`/`Head` bones, sized from the skin. `visit(npc, fn)` walks over and holds them.
- **Player**: `follow(path, arrived, cancelled)`.
- **Dialog**: trees in `dialog/trees.js` (`{start, nodes:{text, next?, choices?:[{label, to?, run?, when?}]}}`, `'start'` returns to the opening); UI `dialog/box.js`. Ends on Escape, outside tap or walking away.
- **Quests**: `quests/data.js` (`locked` = coming soon), `quests/system.js` (`new|active|done`, saved in `scaper.quests`; progress read from the bag), `quests/panel.js` fills the new Quests dock tab.
- **Bank**: `bank.js` `deposit/withdraw/depositAll` (200 stacks, `scaper.bank`); `inventory.take(id, n, slot)`; `bankPanel.js`. Opened by `bank` actions (building, `bank-door`, banker).
- **Exchange**: `exchangePanel.js`, notice plus faux ticker from the shared `ui.market`; `exchange` action on the building and `quote-board`. Windows come from `windows.js`; DOM helpers are in `dom.js`.
- The Downtown shop (still id `shop-bank`) now trades as Cash Corner (`SHOPS[].sign`). `visit-bank` and `read-quotes` are gone.
- **QA**: `npcs`, `freezeNPCs`, `talkTo(id, {instant})`, `dialog`, `dialogContinue`, `dialogChoose`, `closeDialog`, `quests`, `startQuest`, `completeQuest`, `resetQuests`, `showQuest(id)`, `openBank`, `closeBank`, `bankPanel`, `setBankQuantity`, `bankDeposit`, `bankWithdraw`, `bankDepositAll`, `clearBank`, `openExchange`, `closeExchange`, `exchangeOpen`.

## Chunk 6: performance, settings, polish

- **Settings tab**: dock key `settings` (`ui.settingsPanel`), filled by `settingsPanel.js`: draw distance, quality note, Show FPS, two-step Reset save. `ui.onPanelClose(key, fn)` is new.
- **Persistence**: `showFps` lives in `scaper.settings.v1`; draw distance in `scaper.drawDistance` (unset: medium, or low on touch with <= 4 cores or <= 3 GB, `defaultDrawDistance`). `storage.erase(SAVE_KEYS)` wipes progress and ignores later writes until reload; display settings stay.
- **FPS**: `fps.js`, in `ui.topbar`; `tick(seconds)` each frame, text twice a second.
- **Props**: gathering trees and rocks are instanced; other repeated props are merged (Downtown batch, 26-unit chunks). Nothing new needed there.
- **NPCs**: `npcs.update(dt, focus, camera)` hides and stops posing skinned models outside the view; beyond 18 tiles they pose at 20 Hz.
- **Water**: fountain hidden and still past 40 tiles; fishing ripples still past 36 unless they move or deplete; sea time frozen when out of draw range.
- **Hot loops**: `toScreen` returns a shared object; player animate, traffic and occlusion no longer allocate their own temporaries per frame; HUD writes only on change. `sun.follow` reads the live shadow-map size.
- **Unchanged**: touch pixel-ratio cap 1.75, no bloom on touch. NPC context verb is now 'Talk to'.
- **QA**: `perfReport()` (async, in game), `frameCost()` (includes shadow pass; `stats` does not), `graphics`, `settings`, `openSettings`, `setShowFps`, `fps`, `fpsShown`, `defaultDrawDistance`, `resetSave` (reloads), `npcs[].inView`. Test ids: `draw-low|medium|high`, `show-fps`, `reset-save|cancel|confirm`.
- **Not yet measured**: the budget (< 250 calls, < 250k triangles at medium, phone viewport) has not been checked in a browser for this chunk.

## Harbor water

- `createSea()` (`world/harbor.js`) is one flat quad shaded from drifting value noise (no sine products, which drew a dot lattice): broad swells, long thin ripples that fade out with distance, patchy warm sunset streaks.
- Foam is only along the north and west quay walls. No textures, extra passes or vertex displacement (fishing rings sit just above `WATER.y`); the far-water time freeze is unchanged.

## City restyle: gritty low-poly

Replaces the pastel dusk look. The sea paragraph above still holds, but the water is now murky grey-green with dull glints.

- **Tiles**: `world/tiles.js` holds 32 px multiplier tiles (`TILE_NAMES`). 'solid' and 'metal' batches take `tex: '<name>'`; they sample one shared texture array through a per-vertex `tileUv` (shader patch in `materials.js`), 2 world units per tile. Ground canvases use the same tiles (`tilePatterns` in `textures.js`) at 16 px/unit, 12 on touch.
- **Grade**: `batch.add` desaturates and darkens world colours (`WEATHER`). Characters use `createBatch({ graded: false })`.
- **Light**: harder sun, weaker fill, grey-brown fog (`sky.js`, `sun.js`, `settings.js`). Bloom is off unless `?bloom=1`.
- **Buildings**: low fabric in `houses.js` (tenement, warehouse, row stores, workshop, slab block); shared parts in `rooftops.js` (`shopfront`, `tradeSign`, `flatRoof`, ...). Painted shop signs share the `sign:trade` sheet.
- **Unchanged by design**: walk-grid blocking, footprints and heights of shops and towers, node/NPC/landmark positions, landmark pick volumes, camera and UI.
- **QA changes**: `graphics.bloom` is false by default on desktop; park ground examines as 'Turf'.
- **Not yet verified**: `npm run build` passes, but the restyle has not been run in a browser (shader, visuals, picking, draw-call/triangle budget). Check tower shop awnings, which overhang the pavement at about head height.
- **Second pass**: rougher Mill Park (ragged tracks, bare turf, darker trees, taller mill with stack and flume, heavier pavilion), cracked municipal plaza, scruffier cafe and stalls; tree tubs became `PLANTERS.utility`, blocks, crates or scrub. Blocked tiles and positions unchanged; new subtitles.
- **Open**: Downtown banner contrast untouched (widget/CSS). This pass builds but is unseen in a browser: check mill and pavilion framing from (40, 0).
