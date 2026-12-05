// The minimap's picture of the whole city, painted once at load: flat colours
// from the district and layout data, with everything else that blocks a tile
// read off the walk grid.
import { SIZE_X, SIZE_Z, HALF_X, HALF_Z } from './grid.js';
import { EW_ROAD, NS_ROAD, PLAZA, PARK, ROCK_GARDEN, FOUNTAIN, SHOPS, TOWERS } from './layout.js';
import {
  APRON, BANDSTAND, BANK, CONTAINER_STACKS, DISTRICT_BY_ID, EXCHANGE, MARKET_ROUNDELS, OUTSKIRTS,
  PIERS, POND, QUARRY_BEDS, QUAY_DECKING, ROCK_SPOTS, STALLS, STRUCTURES, TRAILS, TREE_SPOTS, WATER,
  WORLD, districtAt, isWater,
} from './districts.js';
import { SKYLINE_LATTICE, skylinePlot } from './skyline.js';

const MARGIN = 60; // tiles painted past the world, so the edge of the map is never in view
const SCALE = 4; // pixels per tile

/** What lies past the painted area, too. */
export const MAP_VOID = '#4d4757';

const GROUND = { downtown: '#a89a94', harbor: '#8f9aa3', park: '#5f8a57', quarry: '#b08e6b', market: '#b3a1ae' };
/** How a blocked tile that nothing else draws shows up, per district. */
const OBSTACLE = {
  downtown: 'rgba(62,48,62,0.55)', harbor: 'rgba(48,56,72,0.55)', park: '#3d6446',
  quarry: 'rgba(84,60,50,0.72)', market: 'rgba(70,52,72,0.55)', city: '#5f5769',
};
const ASPHALT = '#4a4857';
const SEA = '#2b6478';
const TIMBER = '#b98a66';
const EDGE = '#2e2838';

/**
 * Returns { canvas, scale, x0, z0 }: canvas pixel (0, 0) is world (x0, z0), and
 * one tile is `scale` pixels.
 */
export function createMapImage(grid) {
  const x0 = WORLD.x0 - MARGIN;
  const z0 = WORLD.z0 - MARGIN;
  const x1 = WORLD.x1 + MARGIN;
  const z1 = WORLD.z1 + MARGIN;
  const canvas = document.createElement('canvas');
  canvas.width = (x1 - x0) * SCALE;
  canvas.height = (z1 - z0) * SCALE;
  const g = canvas.getContext('2d');
  g.scale(SCALE, SCALE);
  g.translate(-x0, -z0); // draw in world units from here on

  const rect = (ax, az, bx, bz, fill) => {
    g.fillStyle = fill;
    g.fillRect(ax, az, bx - ax, bz - az);
  };
  const area = ({ x0: ax, z0: az, x1: bx, z1: bz }, fill) => rect(ax, az, bx, bz, fill);
  const disc = (x, z, r, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, z, r, 0, Math.PI * 2);
    g.fill();
  };
  const roof = (ax, az, w, d, fill) => {
    rect(ax, az, ax + w, az + d, EDGE);
    rect(ax + 0.45, az + 0.45, ax + w - 0.45, az + d - 0.45, fill);
  };
  const path = (points, width, stroke) => {
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = stroke;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(...points[0]);
    for (let k = 1; k < points.length; k++) g.lineTo(...points[k]);
    g.stroke();
  };

  // ---- ground
  rect(x0, z0, x1, z1, MAP_VOID);
  for (const [id, fill] of Object.entries(GROUND)) area(DISTRICT_BY_ID[id].bounds, fill);
  area(OUTSKIRTS, MAP_VOID);

  rect(PLAZA.x0, PLAZA.z0, PLAZA.x1, PLAZA.z1, '#d0a78f');
  const { bounds: hub } = DISTRICT_BY_ID.downtown;
  rect(PARK.x0, PARK.z0, hub.x1, hub.z1, GROUND.park);
  rect(hub.x0, ROCK_GARDEN.z0, ROCK_GARDEN.x1, hub.z1, GROUND.park);
  rect(-19.3, 10.4, -11.3, 19.6, '#9b8c86');
  for (const [x, z, r, tone] of QUARRY_BEDS) disc(x, z, r, tone);
  rect(-55, -21, -37, -8.5, '#aaa6a1'); // concrete pad of the building site
  for (const [x, z] of MARKET_ROUNDELS) {
    disc(x, z, 5.4, '#e3cdb4');
    disc(x, z, 3.6, '#a38797');
    disc(x, z, 1.3, '#5a9092');
  }
  for (const f of [BANK, EXCHANGE]) rect(f.x0 - 1, f.z0 + f.d, f.x0 + f.w + 1, f.z0 + f.d + 3, f === BANK ? '#ddccb2' : '#8592a8');
  for (const deck of QUAY_DECKING) area(deck, '#a97f60');

  // ---- paths
  for (const t of TRAILS.downtown) path(t.points, t.width, '#dcc4a8');
  for (const t of TRAILS.park) path(t.points, t.width, t.wild ? '#a98c68' : '#cdb08a');
  for (const t of TRAILS.quarry) path(t.points, t.width, '#cfb08a');
  disc(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r + 1, '#dcc4a8');

  // ---- water, then the piers over it
  rect(WATER.x0, WATER.z0, x1, z1, SEA);
  rect(WATER.x0, WATER.z0 - 0.5, x1, WATER.z0, '#d3ccc2'); // quay lip
  for (const p of PIERS) rect(p.x0 - 0.3, p.z0, p.x1 + 0.3, p.z1 + 0.3, '#4e3a36');
  for (const p of PIERS) area(p, TIMBER);

  // ---- roads: east-west right across, north-south down to the apron
  rect(x0, EW_ROAD.z0, x1, EW_ROAD.z1, ASPHALT);
  rect(NS_ROAD.x0, z0, NS_ROAD.x1, NS_ROAD.end, ASPHALT);
  disc(APRON.x, APRON.z, APRON.r, '#c9cdd0');
  disc(APRON.x, APRON.z, APRON.r - 0.4, ASPHALT);
  g.fillStyle = '#e8b866';
  for (let v = x0; v < x1; v += 3) g.fillRect(v, (EW_ROAD.z0 + EW_ROAD.z1) / 2 - 0.2, 1.5, 0.4);
  for (let v = z0; v < NS_ROAD.end - 5; v += 3) g.fillRect((NS_ROAD.x0 + NS_ROAD.x1) / 2 - 0.2, v, 0.4, 1.5);

  // ---- whatever else blocks a tile: props, pit walls, boulders, the thick wood
  const nodes = new Set([...TREE_SPOTS, ...ROCK_SPOTS].map((s) => `${s.x},${s.z}`));
  for (let j = 0; j < SIZE_Z; j++) {
    for (let i = 0; i < SIZE_X; i++) {
      const x = i - HALF_X + 0.5;
      const z = j - HALF_Z + 0.5;
      if (grid.walkableAt(x, z) || isWater(x, z) || nodes.has(`${x},${z}`)) continue;
      const id = districtAt(x, z)?.id ?? 'city';
      if (id === 'park') disc(x, z, 0.78, OBSTACLE.park);
      else rect(x - 0.5, z - 0.5, x + 0.5, z + 0.5, OBSTACLE[id]);
    }
  }

  // the pond's tiles are blocked too, so it goes over them
  disc(POND.x, POND.z, POND.r + 0.8, '#8d7b5e');
  disc(POND.x, POND.z, POND.r, '#35798a');

  // ---- buildings
  const { gx0, gx1, gz0, gz1 } = SKYLINE_LATTICE;
  const BLOCKS = ['#7d6f80', '#8c7478', '#6f7288', '#857a74'];
  for (let gx = gx0; gx <= gx1; gx++) {
    for (let gz = gz0; gz <= gz1; gz++) {
      const plot = skylinePlot(gx, gz);
      if (!plot) continue;
      const { x, z, w, d } = plot;
      if (x > WORLD.x1) disc(x, z, 3, '#486a50'); // the groves east of the park
      else roof(x - w / 2, z - d / 2, w, d, BLOCKS[Math.abs(gx * 3 + gz) % BLOCKS.length]);
    }
  }
  for (const s of SHOPS) {
    roof(s.x0, s.z0, s.w, s.d, '#d98f72');
    rect(s.x0 + 0.2, s.z0 + s.d - 0.9, s.x0 + s.w - 0.2, s.z0 + s.d, `#${s.awning[0].toString(16).padStart(6, '0')}`);
  }
  for (const t of TOWERS) roof(t.x0, t.z0, t.w, t.d, '#7a7f9e');
  roof(BANK.x0, BANK.z0, BANK.w, BANK.d, '#eadcc4');
  disc(BANK.x0 + BANK.w / 2, BANK.z0 + BANK.d / 2, 2.6, '#5f9c8c'); // its dome
  roof(EXCHANGE.x0, EXCHANGE.z0, EXCHANGE.w, EXCHANGE.d, '#9fc6da');
  for (const s of Object.values(STRUCTURES)) roof(s.x0, s.z0, s.x1 - s.x0, s.z1 - s.z0, s.roof);
  const CRATES = ['#c9604f', '#2f7f83', '#e0a542', '#4f648c'];
  CONTAINER_STACKS.forEach(([x, z], k) => roof(x - 2.5, z - 1, 5, 2, CRATES[k % CRATES.length]));
  const CLOTH = ['#e07a5f', '#2f8f94', '#e9a23b', '#7d6ab0', '#5f9460'];
  STALLS.forEach(([x, z], k) => roof(x - 1.5, z - 0.75, 3, 1.5, CLOTH[k % CLOTH.length]));
  disc(BANDSTAND.x, BANDSTAND.z, 2.4, EDGE);
  disc(BANDSTAND.x, BANDSTAND.z, 1.9, '#3f8f90');
  disc(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r, '#e6d8c8');
  disc(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r - 0.5, '#4794a4');

  return { canvas, scale: SCALE, x0, z0 };
}
