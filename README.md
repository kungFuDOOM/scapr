# Scaper

An original, modern-day browser MMO-lite set in a stylized low-poly city at dusk, built with Vite and Three.js. Walk the city, chop, mine and fish for XP, bank what you gather, meet the townsfolk and run an errand for one of them. It is a single-player prototype that runs entirely in the browser, with no backend.

The city is procedural: code-generated geometry and canvas textures. The characters are CC0 models by Quaternius (see [CREDITS.md](CREDITS.md)).

**Play:** https://kungfudoom.github.io/scapr/

**Play money only.** Items, XP and coins have no real-world value and cannot be bought, sold or cashed out. Not affiliated with any existing game.

## Run and build

Requires Node.js 20.19 or newer.

```sh
npm install        # first time
npm run dev        # dev server, open the printed URL (path /scapr/)
npm run build      # production build into dist/
npm run preview    # serve the build locally
```

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds and publishes to GitHub Pages (set the repository's Pages source to "GitHub Actions"). The workflow uses `npm ci`, so `package-lock.json` must be committed.

## The world

Five districts join up on foot, and a banner names each one as you enter.

| District | What is there |
| --- | --- |
| Downtown Core (the hub) | Glass towers, storefronts, the plaza and fountain, starter trees and rocks, Maya the Barista |
| Harbor Row (south) | Quay, piers, containers and cranes; all the fishing; Dockhand Dre |
| Mill Park (east) | The old mill, pond and bandstand; the best woodcutting; Ranger Oakes |
| Quarry Yard (west) | Pit walls, machines and a half-built frame; the best mining |
| Market Square (north) | Stalls, the Bank with Mr. Finch, and The Exchange |

## Skills and gathering

Tap a tree, rock or fishing spot to walk over and work it until it runs out, your bag fills or you do something else. Trees and rocks respawn where they stood; fishing spots move along the water. XP raises your level (up to 99), and better resources need higher levels.

| Skill | Resources (level needed) |
| --- | --- |
| Woodcutting | Tree (1), Oak (5), Tall pine (15), Golden tree (30) |
| Mining | Grey stone (1), Copper rock (1), Iron rock (15), Silver crystal (30) |
| Fishing | Minnow shallows (1), Mackerel shoal (10), Deep-water run (25) |

Cooking, Coding and Trading are listed but not playable yet.

## Bag, bank, townsfolk and quests

- **Bag**: 28 slots. Only coins stack. Select an item to **Examine** or **Drop** it, or **Drop all**.
- **Bank**: use the Bank building or Mr. Finch. Pick a quantity (1, 5, All) and tap to move items either way; hold or right-click a bag item to deposit all of that kind.
- **Townsfolk**: talk to them for small talk and errands. Walking away ends a conversation.
- **Quests**: Ranger Oakes in Mill Park wants some Logs. The Quests panel tracks progress; more quests are marked as coming later.
- **The Exchange and Market panel**: a placeholder with a simulated play-money ticker. There is no trading.

Skills, bag, bank, quests, character and settings are saved in the browser's local storage. Your position is not saved.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk | Left-click the ground | Tap the ground |
| Gather, talk, use | Left-click the thing | Tap the thing |
| More options, Examine | Right-click | Press and hold |
| Rotate camera | Right-drag, or Left/Right arrows | Drag with one finger, or twist with two |
| Pitch camera | Right-drag down or up | Drag down or up |
| Zoom | Mouse wheel, or Up/Down arrows | Pinch |
| Walk further | Click the minimap | Tap the minimap |
| Face north, reset zoom and pitch | Compass on the minimap | Compass on the minimap |
| Panels | Dock: Skills, Bag, Quests, Market, Log, Settings | Same |
| Conversation | Click, Enter or Space to continue; number keys to reply | Tap |
| Home screen | Dock: Home | Dock: Home |

Escape closes menus, windows and panels. Lower the camera pitch to see the skyline.

## Menus and settings

The game opens on a home screen over a slow orbit of the plaza. **Play** goes into the game, or to the character creator first if no character has been saved. **Customize Character** picks a guy or woman, skin, hair, shirt and pants colours and a name (1-12 letters, digits, spaces, `_` or `-`).

**Settings in the dock** (in game):

- **Draw distance**: Low, Medium or High. Sets how far the city is drawn and how thick the haze is. The default is Medium, or Low on a weak phone.
- **Quality**: a note on what is in use (pixel ratio, bloom, shadow map).
- **Show FPS**: a small counter in the top bar.
- **Reset save**: after a confirmation, erases your character, skills, bag, bank and quests and reloads. Display settings are kept.

**Settings on the home screen**: **Graphics quality** (Low caps the pixel ratio at 1, turns bloom off and halves the shadow map) and a sound switch, which is a saved placeholder: there is no audio yet.

## Rendering and performance

The pixel ratio is capped at 1.75 on touch devices and 2 elsewhere. Bloom is mild on desktop and off on touch and weak devices, and is dropped if the frame rate cannot carry it. Add `?bloom=0` or `?bloom=1` to the URL to force it. Repeated props are instanced or merged into chunks, distant chunks are culled, off-screen townsfolk are not drawn, and far water is not animated.

For automated tests, `window.__scapr` exposes helpers (see `src/testhook.js`); `await __scapr.perfReport()` tours the city and reports draw calls and triangles.

## Layout

```
src/
  main.js          wiring and game loop
  world/           the city: grid and A*, districts, builders, culling, sun, water, minimap picture
  gather/          resource types, the gathering loop, depletion and respawn
  npc/             townsfolk data, behaviour and outfits
  dialog/          conversation trees and the talk box
  quests/          quest data, state and panel
  ui.js            HUD, dock and panels (styles in style.css)
  settingsPanel.js, settings.js, fps.js   in-game settings
  screens.js       home screen and character creator
  minimap.js       minimap and compass
  input.js, interactions.js, contextMenu.js, entities.js   pointing at things
  bank.js, bankPanel.js, exchangePanel.js, windows.js      bank and Exchange
  player.js, camera.js, character-model.js, character.js   the player
  skills.js, inventory.js, items.js, storage.js            progress and saves
  testhook.js      test helpers
```
