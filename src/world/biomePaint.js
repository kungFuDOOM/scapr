// Ground paintings for the outer biomes. Chunky, muted, and broken up so the
// tile repeat does not read as a grid. Edges are dithered toward the neighbour.
import { EW_ROAD, NS_ROAD } from './layout.js';
import { COAST, TRAILS } from './districts.js';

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

function greyreach(g, p, b) {
  p.rect(b.x0, b.z0, b.x1, b.z1, p.tile('turf', '#4a5640'));
  p.stains(b.x0, b.z0, b.x1, b.z1, 70, 'rgba(36,48,28,0.4)', 1.5);
  p.stains(b.x0, b.z0, b.x1, b.z1, 36, 'rgba(90,70,48,0.35)', 1.2);
  for (let n = 0; n < 42; n++) {
    p.ragged(p.between(b.x0, b.x1), p.between(b.z0, -74), p.between(1.4, 3.8), p.tile('stone', '#5a564c'));
  }
  for (let n = 0; n < 18; n++) {
    p.ragged(p.between(b.x0, b.x1), p.between(-100, -78), p.between(0.8, 2.2), p.tile('dirt', '#5c4a38'));
  }
  p.stains(b.x0, -78, b.x1, -58, 22, 'rgba(70,58,40,0.4)', 1.1);
  trails(p, TRAILS.greyreach);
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
  p.rect(b.x0, b.z0, b.x1, b.z1, p.tile('gravel', '#5a564e'));
  p.stains(b.x0, b.z0, b.x1, b.z1, 70, 'rgba(36,28,24,0.4)', 1.4);
  p.stains(b.x0, b.z0, b.x1, b.z1, 24, 'rgba(90,48,32,0.32)', 1.1);
  p.rect(-114, -58, -96, 52, p.tile('stone', '#3e3c38'));
  for (let z = 8; z < 46; z += 1.15) p.rect(-157.2, z, -156.4, z + 0.55, '#2c2a28');
  for (let z = 8; z < 46; z += 1.15) p.rect(-149.2, z, -148.4, z + 0.55, '#2c2a28');
  trails(p, TRAILS.cinderyard);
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
