# Scapr

Working title. An original, modern-day browser MMO-lite with a low-poly chunky 3D look, built with Vite and Three.js. This starter is a single-player prototype that runs entirely in the browser, with no backend.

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

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk | Left-click the ground | Tap the ground |
| Chop / mine | Left-click a tree or rock | Tap a tree or rock |
| Rotate camera | Right-drag, or Left/Right arrows | Drag with one finger, or twist with two |
| Zoom | Mouse wheel, or Up/Down arrows | Pinch |
| Reset camera | Compass button | Compass button |
| Panels | Log, Skills and Bag buttons | Log, Skills and Bag buttons |

To drop items, select one in the bag and press **Drop**, or press **Drop all**. Progress is not saved yet: reloading starts over.

## Layout

```
src/
  main.js        wiring and game loop
  world/         town, pond, resources, walk grid and A* pathfinding
  player.js      character model, movement, animation
  input.js       mouse, touch, wheel, keyboard
  camera.js      follow / orbit camera
  skills.js      skills and XP curve
  inventory.js   28-slot bag
  gather.js      woodcutting and mining loop
  marker.js      click marker
  ui.js          HUD (styles in style.css)
```
