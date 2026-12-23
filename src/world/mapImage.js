// The minimap's picture of the whole city, painted once at load: flat colours
// from the district and layout data, with everything else that blocks a tile
// read off the walk grid.
import { SIZE_X, SIZE_Z } from './grid.js';
import { coastShoreX, courseRibbons } from './terrain.js';
import {
  EW_ROAD, NS_ROAD, WEST_ROAD, EAST_ROAD, SUBURB_LANE, WESTSIDE_LANE, EAST_DOCK_ROAD,
  PLAZA, PARK, ROCK_GARDEN, FOUNTAIN, SHOPS, TOWERS,
} from './layout.js';
import {
  APRON, BANDSTAND, BANK, BRIDGES, CANAL, COAST, CONTAINER_STACKS, DISTRICT_BY_ID, EXCHANGE, FITNESS_TRACK,
  MARKET_ROUNDELS, PIERS, POND, QUARRY_BEDS, QUAY_DECKING, RAVINE, RIVER, ROCK_SPOTS, STALLS, STRUCTURES,
  TRAILS, TREE_SPOTS, WATER, WORLD, districtAt, isWater,
} from './districts.js';
import { SKYLINE_LATTICE, skylinePlot } from './skyline.js';
import { SUBURB_HOUSES } from './suburbs.js';
import { EXTRA_STRUCTURES } from './industrial.js';
import {
  BOTHY, RAILS, SHEDS, STANDING_STONES, TANKS, WATCHTOWER, WATER_TOWER, WEIGH_OFFICE, YARD_CONTAINERS, shedBounds, wallRuns,
} from './wildPlans.js';

const MARGIN = 60;
const SCALE = 4;

export const MAP_VOID = '#4b4942';

const GROUND = {
  downtown: '#7c7970', harbor: '#73736b', park: '#535e38', suburbs: '#5e7648',
  quarry: '#877059', market: '#79736a', westside: '#757179', industrial: '#6b6761',
  greyreach: '#6e6458', ashwood: '#3d4a34', saltreach: '#8a7b62', cinderyard: '#5a564e', reedwash: '#46513c',
};
const OBSTACLE = {
  downtown: 'rgba(42,38,30,0.55)', harbor: 'rgba(38,42,38,0.55)', park: '#333f27',
  suburbs: '#415534', quarry: 'rgba(62,48,36,0.72)', market: 'rgba(46,40,32,0.55)',
  westside: 'rgba(44,40,52,0.58)', industrial: 'rgba(52,46,42,0.68)', city: '#57544b',
  greyreach: '#3e3c38', ashwood: '#2a3424', saltreach: '#5c5344', cinderyard: '#3a342e', reedwash: '#2e3828',
};
const ASPHALT = '#41403a';
const SEA = '#35504b';
const TIMBER = '#7c6951';
const EDGE = '#24231e';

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
  g.translate(-x0, -z0);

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

  rect(PLAZA.x0, PLAZA.z0, PLAZA.x1, PLAZA.z1, '#7e6252');
  const { bounds: hub } = DISTRICT_BY_ID.downtown;
  rect(PARK.x0, PARK.z0, hub.x1, hub.z1, GROUND.park);
  rect(hub.x0, ROCK_GARDEN.z0, ROCK_GARDEN.x1, hub.z1, GROUND.park);
  rect(-19.3, 10.4, -11.3, 19.6, '#7b7468');
  const BEDS = ['#807b71', '#8b654a', '#675951', '#727075'];
  QUARRY_BEDS.forEach(([x, z, r], k) => disc(x, z, r, BEDS[k]));
  rect(-55, -21, -37, -8.5, '#8b8980');
  for (const [x, z] of MARKET_ROUNDELS) {
    disc(x, z, 5.4, '#8d8879');
    disc(x, z, 5, '#785f50');
    disc(x, z, 3.4, '#8d8879');
    disc(x, z, 3.05, '#6c675f');
    disc(x, z, 1.3, '#585a54');
  }
  for (const f of [BANK, EXCHANGE]) rect(f.x0 - 1, f.z0 + f.d, f.x0 + f.w + 1, f.z0 + f.d + 3, f === BANK ? '#8b8576' : '#66696a');
  for (const deck of QUAY_DECKING) area(deck, '#6f5d49');

  // ---- paths + fitness track
  for (const t of TRAILS.downtown) path(t.points, t.width, '#8e7c61');
  for (const t of TRAILS.park) path(t.points, t.width, t.wild ? '#756247' : '#8e7a60');
  for (const t of TRAILS.quarry) path(t.points, t.width, '#a08b72');
  for (const t of TRAILS.greyreach) path(t.points, t.width, '#8a7d6c');
  for (const t of TRAILS.ashwood) path(t.points, t.width, '#6a5844');
  for (const t of TRAILS.saltreach) path(t.points, t.width, '#a08b6c');
  for (const t of TRAILS.reedwash) path(t.points, t.width, '#6a6048');
  for (const t of TRAILS.cinderyard) path(t.points, t.width, '#6a5a4c');
  for (const r of RAILS) {
    path([[r.x, r.z0], [r.x, r.z1]], 1.5, '#3b3732');
    path([[r.x, r.z0], [r.x, r.z1]], 0.5, '#8b8272');
  }
  g.save();
  g.strokeStyle = '#9c4c3a';
  g.lineWidth = 1.6;
  g.beginPath();
  g.ellipse(FITNESS_TRACK.cx, FITNESS_TRACK.cz, FITNESS_TRACK.rx, FITNESS_TRACK.rz, 0, 0, Math.PI * 2);
  g.stroke();
  g.restore();
  disc(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r + 1, '#8a857a');

  // ---- water & piers
  rect(WATER.x0, WATER.z0, x1, z1, SEA);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = '#2c564f';
  for (const course of courseRibbons()) {
    const { samples } = course;
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1];
      const b = samples[i];
      g.lineWidth = a.half + b.half;
      g.beginPath();
      g.moveTo(a.x, a.z);
      g.lineTo(b.x, b.z);
      g.stroke();
    }
  }
  for (let z = -46; z < 34; z += 2) {
    rect(coastShoreX(z), z, Math.min(160, x1), z + 2, SEA);
  }
  rect(WATER.x0, WATER.z0 - 0.5, x1, WATER.z0, '#96928a');
  for (const p of PIERS) rect(p.x0 - 0.3, p.z0, p.x1 + 0.3, p.z1 + 0.3, '#2e241a');
  for (const p of PIERS) area(p, TIMBER);

  // ---- roads
  rect(x0, EW_ROAD.z0, x1, EW_ROAD.z1, ASPHALT);
  rect(NS_ROAD.x0, z0, NS_ROAD.x1, NS_ROAD.end, ASPHALT);
  rect(WEST_ROAD.x0, WEST_ROAD.start, WEST_ROAD.x1, WEST_ROAD.end, ASPHALT);
  rect(EAST_ROAD.x0, EAST_ROAD.start, EAST_ROAD.x1, EAST_ROAD.end, ASPHALT);
  rect(SUBURB_LANE.x0, SUBURB_LANE.z0, SUBURB_LANE.x1, SUBURB_LANE.z1, ASPHALT);
  rect(WESTSIDE_LANE.x0, WESTSIDE_LANE.z0, WESTSIDE_LANE.x1, WESTSIDE_LANE.z1, ASPHALT);
  rect(EAST_DOCK_ROAD.x0, EAST_DOCK_ROAD.z0, EAST_DOCK_ROAD.x1, EAST_DOCK_ROAD.z1, ASPHALT);
  disc(APRON.x, APRON.z, APRON.r, '#8d8b81');
  disc(APRON.x, APRON.z, APRON.r - 0.4, ASPHALT);
  g.fillStyle = '#a58b45';
  for (let v = x0; v < x1; v += 3) g.fillRect(v, (EW_ROAD.z0 + EW_ROAD.z1) / 2 - 0.2, 1.5, 0.4);
  for (let v = z0; v < NS_ROAD.end - 5; v += 3) g.fillRect((NS_ROAD.x0 + NS_ROAD.x1) / 2 - 0.2, v, 0.4, 1.5);
  for (let v = WEST_ROAD.start; v < WEST_ROAD.end; v += 3) g.fillRect((WEST_ROAD.x0 + WEST_ROAD.x1) / 2 - 0.2, v, 0.4, 1.5);
  for (let v = EAST_ROAD.start; v < EAST_ROAD.end; v += 3) g.fillRect((EAST_ROAD.x0 + EAST_ROAD.x1) / 2 - 0.2, v, 0.4, 1.5);
  for (const b of BRIDGES) {
    rect(b.x0, b.z0, b.x1, b.z1, b.drive ? ASPHALT : TIMBER);
  }

  // ---- blocked tiles
  const nodes = new Set([...TREE_SPOTS, ...ROCK_SPOTS].map((s) => `${s.x},${s.z}`));
  for (let j = 0; j < SIZE_Z; j++) {
    for (let i = 0; i < SIZE_X; i++) {
      const x = WORLD.x0 + i + 0.5;
      const z = WORLD.z0 + j + 0.5;
      if (grid.walkableAt(x, z) || isWater(x, z) || nodes.has(`${x},${z}`)) continue;
      const id = districtAt(x, z)?.id ?? 'city';
      if (id === 'park') disc(x, z, 0.78, OBSTACLE.park);
      else rect(x - 0.5, z - 0.5, x + 0.5, z + 0.5, OBSTACLE[id]);
    }
  }

  disc(POND.x, POND.z, POND.r + 0.8, '#675c46');
  disc(POND.x, POND.z, POND.r, '#34514a');

  // ---- buildings
  const { gx0, gx1, gz0, gz1 } = SKYLINE_LATTICE;
  const BLOCKS = ['#6d655a', '#74554a', '#5f655f', '#7a766b'];
  for (let gx = gx0; gx <= gx1; gx++) {
    for (let gz = gz0; gz <= gz1; gz++) {
      const plot = skylinePlot(gx, gz);
      if (!plot) continue;
      const { x, z, w, d } = plot;
      if (x > WORLD.x1) disc(x, z, 3, '#37462b');
      else roof(x - w / 2, z - d / 2, w, d, BLOCKS[Math.abs(gx * 3 + gz) % BLOCKS.length]);
    }
  }
  for (const s of SHOPS) {
    roof(s.x0, s.z0, s.w, s.d, '#93644e');
    rect(s.x0 + 0.2, s.z0 + s.d - 0.9, s.x0 + s.w - 0.2, s.z0 + s.d, `#${s.awning[0].toString(16).padStart(6, '0')}`);
  }
  for (const t of TOWERS) roof(t.x0, t.z0, t.w, t.d, '#777a74');
  roof(BANK.x0, BANK.z0, BANK.w, BANK.d, '#a39a85');
  roof(BANK.x0 + BANK.w / 2 - 2, BANK.z0 + BANK.d / 2 - 2.4, 4, 3.5, '#566a60');
  roof(EXCHANGE.x0, EXCHANGE.z0, EXCHANGE.w, EXCHANGE.d, '#8197a0');
  for (const s of Object.values(STRUCTURES)) roof(s.x0, s.z0, s.x1 - s.x0, s.z1 - s.z0, s.roof);
  for (const s of Object.values(EXTRA_STRUCTURES)) roof(s.x0, s.z0, s.x1 - s.x0, s.z1 - s.z0, s.roof);
  for (const h of SUBURB_HOUSES) roof(h.x0, h.z0, h.w, h.d, `#${h.roof.toString(16).padStart(6, '0')}`);
  const CRATES = ['#8a4a38', '#3d5e5c', '#96763a', '#45546a'];
  CONTAINER_STACKS.forEach(([x, z], k) => roof(x - 2.5, z - 1, 5, 2, CRATES[k % CRATES.length]));
  for (const spec of SHEDS) {
    const s = shedBounds(spec);
    roof(s.x0, s.z0, s.x1 - s.x0, s.z1 - s.z0, `#${spec.roof.toString(16).padStart(6, '0')}`);
  }
  YARD_CONTAINERS.forEach(([x, z, , along], k) => (along === 'x' ? roof(x - 2.5, z - 1, 5, 2, CRATES[k % 4]) : roof(x - 1, z - 2.5, 2, 5, CRATES[k % 4])));
  roof(WEIGH_OFFICE.x - 1.7, WEIGH_OFFICE.z - 1.5, 3.4, 3, '#7f5646');
  for (const [x, z, r] of [...TANKS, [WATER_TOWER.x, WATER_TOWER.z, WATER_TOWER.r]]) {
    disc(x, z, r, EDGE);
    disc(x, z, r - 0.5, '#7d6c58');
  }
  for (const run of wallRuns()) if (run.length > 1) path(run.map((p) => [p.x, p.z]), 0.8, '#a39b89');
  roof(BOTHY.x - BOTHY.w / 2, BOTHY.z - BOTHY.d / 2, BOTHY.w, BOTHY.d, '#6e6552');
  disc(WATCHTOWER.x, WATCHTOWER.z, WATCHTOWER.r, '#a39b89');
  disc(WATCHTOWER.x, WATCHTOWER.z, WATCHTOWER.r - 0.8, '#57503f');
  g.strokeStyle = '#a39b89';
  g.lineWidth = 0.6;
  g.beginPath();
  g.arc(STANDING_STONES.x, STANDING_STONES.z, STANDING_STONES.r, 0, Math.PI * 2);
  g.stroke();
  const CLOTH = ['#7e5240', '#50665e', '#8e7a42', '#6c675c', '#99896a'];
  STALLS.forEach(([x, z], k) => roof(x - 1.5, z - 0.75, 3, 1.5, CLOTH[k % CLOTH.length]));
  disc(BANDSTAND.x, BANDSTAND.z, 2.4, EDGE);
  disc(BANDSTAND.x, BANDSTAND.z, 1.9, '#7c5038');
  disc(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r, '#a39e8e');
  disc(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r - 0.5, '#46645c');

  return { canvas, scale: SCALE, x0, z0 };
}
