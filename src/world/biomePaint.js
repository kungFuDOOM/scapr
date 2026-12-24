// Ground paintings for the outer biomes. Chunky, muted, and broken up so the
// tile repeat does not read as a grid. Edges are dithered toward the neighbour.
import { EW_ROAD, NS_ROAD } from './layout.js';
import { COAST, TRAILS } from './districts.js';
import {
  APRONS, BOTHY, CRAGS, HAZARD_KERBS, RAILS, SHEDS, STANDING_STONES, SURVEY_CAMP, TORS, WATCHTOWER, shedBounds,
} from './wildPlans.js';

function fringe(p, b, colors, depth = 3.4) {
  const band = (x0, z0, x1, z1) => p.speckle(x0, z0, x1, z1, 4.5, colors, 0.16, 0.55);
  band(b.x0, b.z0, b.x1, b.z0 + depth);
  band(b.x0, b.z1 - depth, b.x1, b.z1);
  band(b.x0, b.z0, b.x0 + depth, b.z1);
  band(b.x1 - depth, b.z0, b.x1, b.z1);
}

/** Worn asphalt where a city artery crosses the biome, dashes already failing. */
function artery(p, b) {
  const asphalt = p.tile('asphalt', '#43423c');
  const paint = (x0, z0, x1, z1, vertical) => {
    if (x1 - x0 < 0.4 || z1 - z0 < 0.4) return;
    p.rect(x0, z0, x1, z1, asphalt);
    p.stains(x0, z0, x1, z1, 8, 'rgba(20,16,12,0.35)', 0.7);
    const mid = vertical ? (x0 + x1) / 2 : (z0 + z1) / 2;
    const from = vertical ? z0 : x0;
    const to = vertical ? z1 : x1;
    for (let v = from + 0.4; v < to - 1; v += 1.9) {
      if (Math.floor(v * 2.3) % 5 === 0) continue;
      if (vertical) p.rect(mid - 0.07, v, mid + 0.07, v + 0.85, '#8d7340');
      else p.rect(v, mid - 0.07, v + 0.85, mid + 0.07, '#8d7340');
    }
  };
  if (b.z0 < EW_ROAD.z1 && b.z1 > EW_ROAD.z0) {
    paint(b.x0, Math.max(b.z0, EW_ROAD.z0), Math.min(b.x1, COAST.x0), Math.min(b.z1, EW_ROAD.z1), false);
  }
  if (b.x0 < NS_ROAD.x1 && b.x1 > NS_ROAD.x0 && b.z1 <= NS_ROAD.end + 1) {
    paint(Math.max(b.x0, NS_ROAD.x0), b.z0, Math.min(b.x1, NS_ROAD.x1), b.z1, true);
  }
}

function trails(p, list) {
  if (!list) return;
  const edge = p.tile('gravel', '#5a4e3c');
  const fill = p.tile('dirt', '#6a5844');
  for (const t of list) p.path(t.points, t.width * 0.8, edge, t.wild ? p.tile('dirt', '#5c4a36') : fill);
}

/** A path feet have worn: gravel shoulders, bare earth, two paler treads. */
function wornTrail(p, { points, width }, shoulder, earth, tread) {
  p.path(points, width + 0.5, 'rgba(58,50,36,0.35)', p.tile('gravel', shoulder));
  p.path(points, width * 0.72, 'rgba(40,32,22,0.3)', p.tile('dirt', earth));
  p.along(points, 0.55, (x, z, nx, nz) => {
    for (const side of [-1, 1]) {
      const off = side * width * 0.2 + p.between(-0.12, 0.12);
      const s = p.between(0.14, 0.34);
      p.rect(x + nx * off, z + nz * off, x + nx * off + s, z + nz * off + s, tread);
    }
    if (p.between(0, 1) > 0.6) {
      const off = p.between(-0.75, 0.75) * width;
      p.rect(x + nx * off, z + nz * off, x + nx * off + 0.16, z + nz * off + 0.14, 'rgba(30,26,18,0.4)');
    }
  });
}

function greyreach(g, p, b) {
  p.rect(b.x0, b.z0, b.x1, b.z1, p.tile('turf', '#525a40'));
  // peat, dead grass and heather drifts, overlapping so no edge runs far
  for (let n = 0; n < 60; n++) p.ragged(p.between(b.x0, b.x1), p.between(b.z0, -72), p.between(1.6, 4.6), p.tile('turf', p.pick(['#5e5c40', '#4a5038', '#58503e', '#655f44'])));
  p.stains(b.x0, b.z0, b.x1, b.z1, 90, 'rgba(36,40,26,0.34)', 1.5);
  p.stains(b.x0, b.z0, b.x1, -70, 60, 'rgba(98,74,72,0.24)', 1.2);
  p.stains(b.x0, b.z0, b.x1, b.z1, 40, 'rgba(112,100,66,0.26)', 1.3);
  for (let n = 0; n < 26; n++) p.ragged(p.between(b.x0, b.x1), p.between(b.z0, -78), p.between(0.6, 1.9), p.tile('dirt', '#5a4c3a'));
  // bare rock and scree skirting everything that breaks the surface
  const skirt = (x, z, r) => {
    p.ragged(x + 0.4, z + 0.6, r * 1.45, p.tile('gravel', '#5f594c'));
    p.ragged(x, z, r * 1.1, p.tile('rock', '#66615a'));
    p.speckle(x - r * 1.6, z - r * 1.6, x + r * 1.6, z + r * 1.6, 2.4, ['#7a7467', '#57524a', '#49453d'], 0.08, 0.24);
  };
  for (const [x, z, s] of TORS) skirt(x, z, 2.5 * s);
  for (const [x, z, , length] of CRAGS) skirt(x, z + 0.8, length * 0.55);
  p.stains(b.x0, -78, b.x1, -58, 22, 'rgba(70,58,40,0.4)', 1.1);
  for (const t of TRAILS.greyreach) wornTrail(p, t, '#736a57', '#756450', 'rgba(156,138,108,0.38)');
  // ground trodden bare where people gather
  for (const [x, z, r] of [
    [STANDING_STONES.x, STANDING_STONES.z, 3.4], [-36.4, -85.4, 2.5], [SURVEY_CAMP.fire[0], SURVEY_CAMP.fire[1], 1.9],
    [SURVEY_CAMP.tent[0], SURVEY_CAMP.tent[1], 1.9], [WATCHTOWER.x, WATCHTOWER.z, 3.6], [BOTHY.x, BOTHY.z + 2, 3],
  ]) {
    p.ragged(x, z, r, p.tile('dirt', '#75624b'));
    p.stains(x - r, z - r, x + r, z + r, 5, 'rgba(134,114,84,0.28)', 0.6);
  }
  artery(p, b);
  fringe(p, b, ['#3d4a34', '#4a463e', '#5c584c']);
}

function ashwood(g, p, b) {
  p.rect(b.x0, b.z0, b.x1, b.z1, p.tile('turf', '#3c4932'));
  p.stains(b.x0, b.z0, b.x1, b.z1, 90, 'rgba(28,36,22,0.45)', 1.5);
  p.stains(b.x0, b.z0, b.x1, b.z1, 40, 'rgba(70,58,36,0.4)', 1.3);
  for (let n = 0; n < 22; n++) p.ragged(p.between(b.x0, b.x1), p.between(b.z0, -76), p.between(0.8, 2.2), p.tile('dirt', '#4e4234'));
  p.rect(b.x0, -74, Math.min(b.x1, 140), -56, p.tile('dirt', '#3a342c'));
  trails(p, TRAILS.ashwood);
  artery(p, b);
  fringe(p, b, ['#6a5e52', '#4a463e', '#5c6844']);
}

function saltreach(g, p, b) {
  p.rect(b.x0, b.z0, b.x1, b.z1, p.tile('dirt', '#8a7b62'));
  p.stains(b.x0, b.z0, b.x1, b.z1, 40, 'rgba(90,74,52,0.28)', 1.6);
  p.stains(b.x0, b.z0, Math.min(b.x1, COAST.x0), b.z1, 24, 'rgba(70,78,62,0.22)', 1.1);
  for (let n = 0; n < 16; n++) {
    p.ragged(p.between(96, 132), p.between(b.z0 + 2, 30), p.between(1.4, 3.6), p.tile('gravel', '#746854'));
  }
  p.rect(128, b.z0, COAST.x0, Math.min(b.z1, COAST.z1), p.tile('dirt', '#5c5848'));
  p.stains(126, b.z0, COAST.x0, Math.min(b.z1, COAST.z1), 18, 'rgba(40,48,44,0.35)', 0.8);
  trails(p, TRAILS.saltreach);
  artery(p, b);
  fringe(p, b, ['#5c7446', '#3c4932', '#6a5e52']);
}

function cinderyard(g, p, b) {
  p.rect(b.x0, b.z0, b.x1, b.z1, p.tile('dirt', '#544d44'));
  for (let n = 0; n < 70; n++) p.ragged(p.between(b.x0, b.x1), p.between(b.z0, b.z1), p.between(1.4, 4.4), p.tile(p.pick(['gravel', 'dirt', 'dirt']), p.pick(['#4c463e', '#5b5449', '#484440', '#62584a'])));
  p.stains(b.x0, b.z0, b.x1, b.z1, 90, 'rgba(30,26,23,0.4)', 1.4);
  p.stains(b.x0, b.z0, b.x1, b.z1, 34, 'rgba(104,56,36,0.28)', 1.1);
  p.rect(-114, -58, -96, 52, p.tile('stone', '#3e3c38'));
  for (const [x0, z0, x1, z1, tile, hex] of APRONS) {
    p.rect(x0, z0, x1, z1, p.tile(tile, hex));
    p.speckle(x0 - 0.4, z0 - 0.4, x1 + 0.4, z1 + 0.4, 1.4, ['#544d44', '#4c463e', '#3c3732'], 0.14, 0.5);
    p.stains(x0, z0, x1, z1, 7, 'rgba(24,20,18,0.42)', 0.7);
  }
  for (const spec of SHEDS) {
    const s = shedBounds(spec);
    p.stains(s.x0 - 1, s.z0 - 1, s.x1 + 1, s.z1 + 1.6, 26, 'rgba(26,22,19,0.4)', 0.9);
    p.stains(s.x0, s.z1, s.x1 + 1.4, s.z1 + 1.4, 10, 'rgba(118,62,36,0.3)', 0.5);
  }
  // ballast under the spurs, oil down the middle
  for (const { x, z0, z1 } of RAILS) {
    p.path([[x, z0], [x, z1]], 2.3, 'rgba(34,30,26,0.5)', p.tile('gravel', '#6b655a'));
    p.stains(x - 0.3, z0, x + 0.3, z1, 14, 'rgba(18,15,13,0.5)', 0.35);
  }
  for (const t of TRAILS.cinderyard) wornTrail(p, t, '#665d4e', '#6e5f4c', 'rgba(150,130,100,0.26)');
  for (const [x0, z0, x1, z1] of HAZARD_KERBS) p.speckle(x0 - 0.3, z0 - 0.3, x1 + 0.3, z1 + 0.3, 5, ['#8a7236', '#2c2a26'], 0.08, 0.18);
  artery(p, b);
  fringe(p, b, ['#6e6a64', '#4a463e', '#5a4034']);
}

function reedwash(g, p, b) {
  p.rect(b.x0, b.z0, b.x1, b.z1, p.tile('turf', '#46513c'));
  p.stains(b.x0, b.z0, b.x1, b.z1, 60, 'rgba(40,44,30,0.4)', 1.5);
  p.stains(b.x0, 60, b.x1, 82, 48, 'rgba(42,38,28,0.55)', 1.3);
  p.stains(b.x0, 74, b.x1, 80, 24, 'rgba(70,64,48,0.35)', 0.8);
  trails(p, TRAILS.reedwash);
  fringe(p, b, ['#86705a', '#6e6a64', '#3a4034']);
}

export const BIOME_PAINTERS = { greyreach, ashwood, saltreach, cinderyard, reedwash };
