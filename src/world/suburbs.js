// Maplecrest Suburbs: colorful pitched-roof homes, porches, picket fences,
// driveways, mailboxes, street lamps and a quiet residential pocket park.
import { rngFor } from './batch.js';
import { decorTree } from './flora.js';

export const SUBURB_HOUSES = [
  { x0: 70, z0: -45, w: 7, d: 6, wall: 0xe6d9c2, roof: 0x7c4636, trim: 0xf4efe4, door: 0x3b5954, facing: 'south' },
  { x0: 81, z0: -45, w: 7, d: 6, wall: 0xc9d7d4, roof: 0x4d575e, trim: 0xf0ede6, door: 0x8b4636, facing: 'south' },
  { x0: 70, z0: -34, w: 7, d: 6, wall: 0xdcc3b2, roof: 0x5c4a3e, trim: 0xf4efe6, door: 0x2f5349, facing: 'south' },
  { x0: 81, z0: -34, w: 7, d: 6, wall: 0xe8e0c5, roof: 0x5f6b52, trim: 0xf5f3ea, door: 0x6f3e34, facing: 'south' },
  { x0: 70, z0: -17, w: 7, d: 6, wall: 0xd4d0c5, roof: 0x6c4c3b, trim: 0xf0ece2, door: 0x475e72, facing: 'north' },
  { x0: 81, z0: -17, w: 7, d: 6, wall: 0xe2ceb4, roof: 0x4e5552, trim: 0xf4f0e4, door: 0x844e3c, facing: 'north' },
];

export function buildSuburbs({ grid, chunks, kit }) {
  const rng = rngFor('suburbs', 11, 29);

  for (const h of SUBURB_HOUSES) {
    const cx = h.x0 + h.w / 2;
    const cz = h.z0 + h.d / 2;
    const b = chunks.at(cx, cz);
    const bh = 3.2;

    grid.blockRect(h.x0 - 0.3, h.z0 - 0.3, h.x0 + h.w + 0.3, h.z0 + h.d + 0.3);

    // Foundation + main walls
    b.box(h.w + 0.25, 0.35, h.d + 0.25, cx, 0.175, cz, 0x8d887e, { tex: 'stone' });
    b.box(h.w, bh, h.d, cx, 0.35 + bh / 2, cz, h.wall, { ao: 0.65, tex: 'plaster' });

    // Pitched gable roof
    const ridgeH = 1.85;
    b.prism(
      [[-h.d / 2 - 0.4, 0], [h.d / 2 + 0.4, 0], [0, ridgeH]],
      h.w + 0.6,
      cx, 0.35 + bh, cz,
      h.roof,
      { ao: 0.72, tex: 'corrugated' },
    );

    // Chimney
    b.box(0.65, 1.8, 0.65, cx + h.w * 0.26, 0.35 + bh + 1.1, cz - h.d * 0.18, 0x7c4a3a, { tex: 'brick' });

    // Front porch + door + windows
    const frontSign = h.facing === 'south' ? 1 : -1;
    const fz = cz + frontSign * (h.d / 2);
    b.box(2.6, 0.22, 1.3, cx, 0.11, fz + frontSign * 0.65, 0x9b8e78, { tex: 'planks' });
    b.box(2.8, 0.16, 1.4, cx, 2.55, fz + frontSign * 0.7, h.trim);
    for (const sx of [-1.15, 1.15]) {
      b.box(0.14, 2.35, 0.14, cx + sx, 1.35, fz + frontSign * 1.2, h.trim);
    }
    b.box(0.95, 2.05, 0.14, cx, 1.35, fz + frontSign * 0.04, h.door);
    for (const wx of [-2.1, 2.1]) {
      b.box(1.15, 1.05, 0.14, cx + wx, 1.95, fz + frontSign * 0.05, 0x3b4e5a);
      b.box(1.3, 0.14, 0.18, cx + wx, 1.38, fz + frontSign * 0.06, h.trim);
    }

    // Mailbox at the yard corner
    const mx = h.x0 - 0.75;
    const mz = fz + frontSign * 1.9;
    b.box(0.1, 1.0, 0.1, mx, 0.5, mz, 0x625242);
    b.box(0.28, 0.24, 0.42, mx, 1.05, mz, 0x3a4d5c);

    // Picket fence along the back edge of the lot
    const bz = cz - frontSign * (h.d / 2 + 1.1);
    b.box(h.w + 1.2, 0.1, 0.08, cx, 0.72, bz, 0xe8e4d8);
    for (let px = h.x0 - 0.4; px <= h.x0 + h.w + 0.4; px += 0.7) {
      b.box(0.12, 0.9, 0.08, px, 0.45, bz, 0xeae6dc);
    }
  }

  // Street lamps along East Pkwy and Maplecrest Lane
  for (const [lx, lz, ry] of [
    [68, -42, -Math.PI / 2], [68, -28, -Math.PI / 2], [68, -12, -Math.PI / 2],
    [68, 4, -Math.PI / 2], [68, 18, -Math.PI / 2], [76, -20, Math.PI], [85, -20, Math.PI],
  ]) {
    kit.lamp(lx, lz, ry);
  }

  // Pocket park in southern Maplecrest (x: 72..84, z: 3..11)
  const pb = chunks.at(78, 7);
  pb.box(2.4, 0.45, 0.85, 76.5, 0.225, 6.5, 0x7a593e, { tex: 'planks' });
  pb.box(2.4, 0.5, 0.14, 76.5, 0.7, 6.1, 0x7a593e, { tex: 'planks' });
  pb.box(2.4, 0.45, 0.85, 81.5, 0.225, 6.5, 0x7a593e, { tex: 'planks' });
  grid.blockRect(75.2, 5.9, 77.8, 7.1);
  grid.blockRect(80.2, 5.9, 82.8, 7.1);

  // Decorative suburban yard trees (kept well away from roads and houses)
  const trees = [
    [68.5, -49.5], [78.5, -49.5], [89.5, -42.5], [89.5, -31.5],
    [89.5, -14.5], [69.5, 4.5], [78.5, 12.5], [87.5, 5.5], [73.5, 16.5],
  ];
  for (const [tx, tz] of trees) {
    decorTree(chunks.at(tx, tz), rng.pick(['maple', 'oak', 'birch']), tx, 0, tz, rng.range(0.85, 1.15), rng);
    grid.blockTile(tx, tz);
  }
}
