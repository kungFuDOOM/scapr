// Builds Westside Strip (Motorway Motors, Threads & Fits, Alley Terminal),
// Ironworks Industrial (Foundry, Workbench, Pay-N-Clear Auto, Silos, Yard),
// East Cargo Docks warehouse/containers, and Mill Park Fitness Track bars.
import { rngFor } from './batch.js';
import { FITNESS_TRACK } from './districts.js';

export const EXTRA_STRUCTURES = {
  motors: { x0: -56, z0: -50, x1: -43, z1: -40, roof: '#3d586e' },
  threads: { x0: -41, z0: -50, x1: -32, z1: -40, roof: '#8c4e5b' },
  foundry: { x0: -88, z0: -26, x1: -72, z1: -12, roof: '#5a554e' },
  paynclear: { x0: -86, z0: 6, x1: -72, z1: 16, roof: '#3c6b5d' },
  eastDepot: { x0: 73, z0: 14, x1: 87, z1: 21, roof: '#6b726e' },
};

export function buildIndustrial({ grid, chunks, kit }) {
  const rng = rngFor('industrial', 7, 19);

  // ---- Westside Strip: Motorway Motors Showroom (-56..-43, -50..-40)
  {
    const s = EXTRA_STRUCTURES.motors;
    const cx = (s.x0 + s.x1) / 2;
    const cz = (s.z0 + s.z1) / 2;
    const w = s.x1 - s.x0;
    const d = s.z1 - s.z0;
    const b = chunks.at(cx, cz);
    grid.blockRect(s.x0, s.z0, s.x1, s.z1);
    b.box(w, 4.6, d, cx, 2.3, cz, 0xd8dce0, { ao: 0.65, tex: 'concrete' });
    b.box(w + 0.5, 0.55, d + 0.5, cx, 4.75, cz, 0x2d4860);
    // Showroom glass facade & glowing teal header strip
    b.box(w - 1.2, 3.0, 0.2, cx, 1.7, s.z1 + 0.05, 0x284354);
    b.box(w - 0.6, 0.65, 0.25, cx, 4.2, s.z1 + 0.14, 0x3ecfb6, { boost: 1.8 });
    // Rooftop sign pylon
    b.box(5.6, 1.2, 0.4, cx, 5.7, s.z1 - 0.8, 0x1e2c3d);
    b.box(5.2, 0.8, 0.45, cx, 5.7, s.z1 - 0.78, 0xf2b84b, { boost: 1.5 });
  }

  // ---- Westside Strip: Threads & Fits Boutique (-41..-32, -50..-40)
  {
    const s = EXTRA_STRUCTURES.threads;
    const cx = (s.x0 + s.x1) / 2;
    const cz = (s.z0 + s.z1) / 2;
    const w = s.x1 - s.x0;
    const d = s.z1 - s.z0;
    const b = chunks.at(cx, cz);
    grid.blockRect(s.x0, s.z0, s.x1, s.z1);
    b.box(w, 4.8, d, cx, 2.4, cz, 0xe9dcd4, { ao: 0.62, tex: 'plaster' });
    b.box(w + 0.4, 0.4, d + 0.4, cx, 4.9, cz, 0x7a3e4d);
    // Striped boutique awning
    for (let i = 0; i < 6; i++) {
      const ax = s.x0 + 0.8 + i * ((w - 1.6) / 6);
      b.box((w - 1.6) / 6, 0.25, 1.4, ax + 0.5, 2.95, s.z1 + 0.65, i % 2 ? 0xf2e8de : 0xa34358);
    }
    b.box(w - 1.4, 2.4, 0.2, cx, 1.35, s.z1 + 0.06, 0x362b38);
    b.box(4.0, 0.55, 0.25, cx, 3.85, s.z1 + 0.14, 0xf27d9b, { boost: 1.6 });
  }

  // ---- Westside Strip: Alley Data Terminal (-58..-55, -29..-26)
  {
    const b = chunks.at(-56.5, -27.5);
    grid.blockRect(-58, -29, -55, -26);
    b.box(2.2, 2.4, 1.8, -56.5, 1.2, -27.5, 0x303642, { tex: 'corrugated' });
    b.box(1.5, 0.9, 0.18, -55.35, 1.55, -27.5, 0x24e5d1, { boost: 2.2 });
    b.cyl(0.06, 0.08, 2.2, 6, -57.2, 3.4, -28.0, 0x6a727c);
    b.ico(0.16, 0, -57.2, 4.6, -28.0, 0x24e5d1, { boost: 2.5 });
  }

  // ---- Ironworks Industrial: Foundry Hall (-88..-72, -26..-12)
  {
    const s = EXTRA_STRUCTURES.foundry;
    const cx = (s.x0 + s.x1) / 2;
    const cz = (s.z0 + s.z1) / 2;
    const w = s.x1 - s.x0;
    const d = s.z1 - s.z0;
    const b = chunks.at(cx, cz);
    grid.blockRect(s.x0, s.z0, s.x1, s.z1);
    b.box(w, 6.2, d, cx, 3.1, cz, 0x746b62, { ao: 0.55, tex: 'brick' });
    // Sawtooth industrial roof
    for (let k = 0; k < 3; k++) {
      const tx = s.x0 + 2.7 + k * 5.2;
      b.prism([[-d / 2, 0], [d / 2, 0], [-d / 2 + 1.2, 1.8]], 4.8, tx, 6.2, cz, 0x555956, { tex: 'corrugated' });
    }
    // Twin smokestacks
    for (const sx of [-85.5, -82.2]) {
      b.cyl(0.45, 0.65, 11.5, 8, sx, 5.75, -24, 0x6b4135, { tex: 'brick' });
      b.cyl(0.55, 0.55, 0.5, 8, sx, 10.6, -24, 0xc97b2d);
    }
    // Outdoor Foundry Workbench bay on the east side (-71..-69.2, -18..-14)
    grid.blockRect(-71.2, -18.2, -69.2, -13.8);
    b.box(1.5, 0.95, 3.6, -70.2, 0.475, -16, 0x5d4a3a, { tex: 'planks' });
    b.box(1.1, 0.35, 0.8, -70.2, 1.12, -17.0, 0x3b4248);
    b.box(0.8, 0.55, 0.8, -70.2, 1.22, -15.0, 0xf29f38, { boost: 1.5 });
  }

  // ---- Ironworks Industrial: Pay-N-Clear Auto Spray Garage (-86..-72, 6..16)
  {
    const s = EXTRA_STRUCTURES.paynclear;
    const cx = (s.x0 + s.x1) / 2;
    const cz = (s.z0 + s.z1) / 2;
    const w = s.x1 - s.x0;
    const d = s.z1 - s.z0;
    const b = chunks.at(cx, cz);
    grid.blockRect(s.x0, s.z0, s.x1, s.z1);
    b.box(w, 4.4, d, cx, 2.2, cz, 0xc8c3b8, { ao: 0.6, tex: 'corrugated' });
    b.box(w + 0.4, 0.5, d + 0.4, cx, 4.5, cz, 0x2e6456);
    // Open garage roll-up bay facing East toward West Ave
    b.box(0.25, 3.1, 5.6, s.x1 + 0.06, 1.55, cz, 0x23292d);
    b.box(0.3, 0.75, 7.4, s.x1 + 0.14, 3.7, cz, 0x3dd9b2, { boost: 1.7 });
  }

  // ---- Ironworks Freight Silos & Stacked Containers (south industrial yard)
  {
    const b = chunks.at(-80, 32);
    for (const [sx, sz, h] of [[-84, 26, 8.2], [-78, 26, 7.0], [-84, 32, 6.4]]) {
      grid.blockRect(sx - 2.3, sz - 2.3, sx + 2.3, sz + 2.3);
      b.cyl(2.1, 2.1, h, 10, sx, h / 2, sz, 0x8a867c, { tex: 'corrugated' });
      b.cone(2.2, 1.1, 10, sx, h + 0.55, sz, 0x565a58);
    }
    const crates = [
      [-83, 40, 0x914a39], [-76, 40, 0x3b6360], [-83, 44, 0x9c7b38], [-76, 44, 0x455870],
    ];
    for (const [x, z, col] of crates) {
      grid.blockRect(x - 2.6, z - 1.2, x + 2.6, z + 1.2);
      b.box(5.0, 2.3, 2.2, x, 1.15, z, col, { tex: 'corrugated' });
      if (rng() > 0.45) b.box(5.0, 2.3, 2.2, x, 3.45, z, 0x5e6964, { tex: 'corrugated' });
    }
  }

  // ---- East Cargo Docks Warehouse & Pier Containers (x: 68..88, z: 14..45)
  {
    const s = EXTRA_STRUCTURES.eastDepot;
    const cx = (s.x0 + s.x1) / 2;
    const cz = (s.z0 + s.z1) / 2;
    const b = chunks.at(cx, cz);
    grid.blockRect(s.x0, s.z0, s.x1, s.z1);
    b.box(s.x1 - s.x0, 4.6, s.z1 - s.z0, cx, 2.3, cz, 0x7c827d, { tex: 'corrugated' });
    b.box(s.x1 - s.x0 + 0.4, 0.35, s.z1 - s.z0 + 0.4, cx, 4.7, cz, 0x4b5350);

    const dockContainers = [[76, 31.5, 0x9c553b], [83, 31.5, 0x3f6764]];
    for (const [x, z, col] of dockContainers) {
      grid.blockRect(x - 2.6, z - 1.2, x + 2.6, z + 1.2);
      b.box(5.0, 2.2, 2.1, x, 1.1, z, col, { tex: 'corrugated' });
    }
  }

  // ---- Mill Park Fitness Track pull-up rig (north edge of oval)
  {
    const fx = FITNESS_TRACK.cx;
    const fz = FITNESS_TRACK.cz - FITNESS_TRACK.rz - 1.2;
    const b = chunks.at(fx, fz);
    grid.blockRect(fx - 1.6, fz - 0.6, fx + 1.6, fz + 0.6);
    for (const dx of [-1.2, 0, 1.2]) {
      b.cyl(0.07, 0.07, 2.3, 6, fx + dx, 1.15, fz, 0x3a4046);
    }
    b.box(2.5, 0.08, 0.08, fx, 2.25, fz, 0xe8a538);
  }

  // Street lamps along West Ave & Westside Strip
  for (const [lx, lz, ry] of [
    [-59.5, -44, -Math.PI / 2], [-59.5, -24, -Math.PI / 2], [-59.5, -10, -Math.PI / 2],
    [-59.5, 8, -Math.PI / 2], [-59.5, 24, -Math.PI / 2], [-59.5, 40, -Math.PI / 2],
    [-46, -32, Math.PI], [-34, -32, Math.PI],
  ]) {
    kit.lamp(lx, lz, ry);
  }
}
