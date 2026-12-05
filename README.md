# Scaper

An original, modern-day browser MMO-lite set in a stylized low-poly city at dusk, built with Vite and Three.js. Five districts join up on foot: Downtown Core (glass towers, neon storefronts, a fountain, choppable trees and minable rocks), Harbor Row, Mill Park, Quarry Yard and Market Square. The city is procedural: code-generated geometry and canvas textures. The two playable characters are CC0 models by Quaternius (see [CREDITS.md](CREDITS.md)). This starter is a single-player prototype that runs entirely in the browser, with no backend.

A banner names each district as you enter it. The trees, rocks and fishing spots outside Downtown can be walked to, but not gathered from yet.

**Play:** https://kungfudoom.github.io/scapr/

**Play money only.** Items, XP and any future in-game currency have no real-world value and cannot be bought, sold or cashed out. Not affiliated with any existing game.

## Run and build

Requires Node.js 20.19 or newer.

```sh
npm install        # first time
npm run dev        # dev server, open the printed URL (path /scapr/)
npm run build      # production build into dist/
npm run preview    # serve the build locally
```

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds and publishes to GitHub Pages (set the repository's Pages source to "GitHub Actions"). The workflow uses `npm ci`, so `package-lock.json` must be committed.

## Menus

The game opens on a home screen over a slow orbit of the plaza. **Play** goes straight into the game, or to the character creator first if no character has been saved. **Customize Character** picks a guy or woman, skin, hair, shirt and pants colours and a name (1-12 letters, digits, spaces, `_` or `-`). **Save & Play** keeps the character in the browser's local storage; **Back** discards the changes. The **Home** button in the dock returns to the menu; position, skills and bag are kept until the page is reloaded.

## Rendering

Bloom is mild on desktop and off on touch devices and weak machines. Add `?bloom=0` or `?bloom=1` to the URL to force it off or on. **Settings > Graphics quality > Low** caps the pixel ratio at 1, turns bloom off and halves the shadow map. The sound switch is a saved placeholder: there is no audio yet.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk | Left-click the ground | Tap the ground |
| Chop / mine | Left-click a tree or rock | Tap a tree or rock |
| Rotate camera | Right-drag, or Left/Right arrows | Drag with one finger, or twist with two |
| Pitch camera | Drag down or up | Drag down or up |
| Zoom | Mouse wheel, or Up/Down arrows | Pinch |
| Walk further | Click the minimap | Tap the minimap |
| Face north, reset zoom and pitch | Compass on the minimap | Compass on the minimap |
| Panels | Bottom dock: Skills, Bag, Market, Log | Bottom dock: Skills, Bag, Market, Log |
| Home screen | Dock: Home | Dock: Home |

Escape closes panels. Lower the camera pitch to see the skyline.

The Market is a placeholder with simulated play-money tickers. There is no trading.

To drop items, select one in the bag and press **Drop**, or press **Drop all**. Progress is not saved yet: reloading starts over (your character and settings are kept).

## Layout

```
src/
  main.js        wiring and game loop
  postfx.js      mild bloom post-processing
  player.js      player movement, animation and tools
  character-model.js  loads and tints the character models
  character.js   appearance and settings, saved locally
  screens.js     home screen, settings and character creator
  creator-preview.js  the creator's 3D preview
  logo.js        the home screen wordmark
  camera.js      follow camera and home screen orbit
  zones.js       reports district entry, for the banners
  settings.js    draw distance setting, saved locally
  input.js       mouse, touch, wheel, keyboard
  marker.js      click marker
  gather.js      woodcutting and mining loop
  skills.js      skills and XP curve
  inventory.js   28-slot bag
  market.js      placeholder market with simulated tickers
  icons.js       HUD icons
  ui.js          HUD (styles in style.css)
  testhook.js    test hooks
  world/
    index.js       world assembly
    districts.js   district bounds, gathering spots, landmarks
    layout.js      downtown plan: roads, buildings, resource positions
    grid.js        walk grid and A* pathfinding
    harbor.js      Harbor Row, the sea and fishing markers
    park.js        Mill Park
    quarry.js      Quarry Yard
    marketSquare.js  Market Square, the Bank and The Exchange
    spots.js       instanced trees and ores outside Downtown
    kit.js         props shared by the outer districts
    chunks.js      chunked geometry and distance culling
    sun.js         sunlight with a shadow box that follows the player
    groundPaint.js district ground textures
    batch.js       geometry merging helpers and the seeded city RNG
    materials.js   shared materials
    textures.js    procedural canvas textures (ground, windows, signs)
    ground.js      roads, pavements, curbs
    buildings.js   places the playable-area buildings
    shops.js       the four street shops
    towers.js      the six towers, one design each
    rooftops.js    shared building details (roofs, awnings, fire escapes)
    skyline.js     distant city, split into districts
    flora.js       choppable and scenery tree shapes
    occlusion.js   whole-building fade
    props.js       plaza, park, fountain and prop placement
    furniture.js   bench, lamp, planter, bin and sign styles
    cars.js        parked and driving cars
    resources.js   choppable trees and minable rocks
    sky.js         dusk sky, fog colour and reflections
```
