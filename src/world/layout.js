// City plan. One world unit is one walk-grid tile; edges sit on whole numbers.
// +x is east, +z is south. The default camera looks north-west.
import { surfaceHeight } from './terrain.js';

// Main arteries run across the expanded 8-district city.
export const EW_ROAD = { z0: -6, z1: 0 };
export const NS_ROAD = { x0: -9, x1: -3, end: 30 };
export const WEST_ROAD = { x0: -67, x1: -61, start: -48, end: 48 };
export const EAST_ROAD = { x0: 61, x1: 67, start: -48, end: 30 };
export const SUBURB_LANE = { x0: 67, x1: 88, z0: -26, z1: -21 };
export const WESTSIDE_LANE = { x0: -61, x1: -28, z0: -38, z1: -33 };
export const EAST_DOCK_ROAD = { x0: 61, x1: 88, z0: 24, z1: 29 };
export const ROAD_Y = -0.1;

export const onRoad = (x, z) =>
  (z > EW_ROAD.z0 && z < EW_ROAD.z1)
  || (x > NS_ROAD.x0 && x < NS_ROAD.x1 && z < NS_ROAD.end)
  || (x > WEST_ROAD.x0 && x < WEST_ROAD.x1 && z > WEST_ROAD.start && z < WEST_ROAD.end)
  || (x > EAST_ROAD.x0 && x < EAST_ROAD.x1 && z > EAST_ROAD.start && z < EAST_ROAD.end)
  || (x > SUBURB_LANE.x0 && x < SUBURB_LANE.x1 && z > SUBURB_LANE.z0 && z < SUBURB_LANE.z1)
  || (x > WESTSIDE_LANE.x0 && x < WESTSIDE_LANE.x1 && z > WESTSIDE_LANE.z0 && z < WESTSIDE_LANE.z1)
  || (x > EAST_DOCK_ROAD.x0 && x < EAST_DOCK_ROAD.x1 && z > EAST_DOCK_ROAD.z0 && z < EAST_DOCK_ROAD.z1);

export const heightAt = (x, z) => (onRoad(x, z) ? ROAD_Y : surfaceHeight(x, z));

export const PLAZA = { x0: -1, z0: 2, x1: 10, z1: 10, cx: 3.5, cz: 5.5 };
export const PARK = { x0: -1, z0: 10, x1: 20, z1: 20 };
export const ROCK_GARDEN = { x0: -20, z0: 9, x1: -11, z1: 20 };
export const FOUNTAIN = { x: 7, z: 15, r: 2.1 };
export const SPAWN = { x: 2.5, z: 4.5 };

// Street-level shops face south (+z), toward the camera's default side.
export const SHOPS = [
  { id: 'coffee', x0: -1, z0: -13, w: 5, d: 5, h: 5.8, upper: 'facade4', tint: 0xf0e4da, trim: 0x74483a, awning: [0x7c4234, 0x9a8a6c] },
  { id: 'tech', x0: 5, z0: -13, w: 6, d: 5, h: 7.2, upper: 'facade0', tint: 0xdadfd8, trim: 0x5d615e, awning: [0x3d5a5a, 0x324a4a] },
  // `id` picks the design (a squat stone branch); it trades as Cash Corner
  { id: 'bank', sign: 'cashcorner', x0: 12, z0: -13, w: 6, d: 5, h: 6.4, upper: 'facade3', tint: 0xe8dfcc, trim: 0x8b8472, awning: [0x354438, 0x44564a] },
  { id: 'gym', x0: -18, z0: -13, w: 7, d: 5, h: 6.2, upper: 'facade5', tint: 0xd2d0c8, trim: 0x44433d, awning: [0x96702e, 0x3a3a34] },
];

// `design` picks the silhouette in buildings.js. Footprints stay rectangular, so
// the walk grid does not depend on how each one is shaped.
export const TOWERS = [
  { design: 'deco', x0: -1, z0: -20, w: 5, d: 5, h: 13, style: 'facade3', tint: 0xe6dccb, crown: 0x4c5a54 },
  { design: 'chamfer', x0: 6, z0: -20, w: 6, d: 5, h: 19.5, style: 'facade1', tint: 0xe4e4da, crown: 0x77746a },
  { design: 'walkup', x0: 13, z0: -20, w: 6, d: 5, h: 10.6, style: 'facade4', tint: 0xffffff, crown: 0x8d8574 },
  { design: 'stacked', x0: -18, z0: -20, w: 6, d: 5, h: 17, style: 'facade5', tint: 0xe2ded4, crown: 0x96702e },
  { design: 'terrace', x0: -19, z0: 2, w: 5, d: 6, h: 9.5, style: 'facade7', tint: 0xf0e8dc, crown: 0x8a8373 },
  { design: 'gable', x0: 13, z0: 3, w: 6, d: 5, h: 5.4, style: 'facade4', tint: 0xcfc4b6, crown: 0x6c4034 },
];

// Gatherables, at tile centres.
export const TREES = [
  [0.5, 8.5], [10.5, 5.5], [9.5, 11.5], [2.5, 12.5], [0.5, 15.5], [2.5, 18.5], [6.5, 19.5],
  [11.5, 18.5], [12.5, 15.5], [16.5, 11.5], [17.5, 16.5], [14.5, 19.5], [19.5, 12.5],
  [-12.5, 3.5], [-12.5, 7.5], [-17.5, 9.5], [-12.5, 18.5], [-19.5, 12.5],
];
export const ROCKS = [
  [5.5, 10.5], [11.5, 11.5], [14.5, 13.5],
  [-13.5, 11.5], [-15.5, 13.5], [-17.5, 15.5], [-14.5, 16.5], [-12.5, 13.5], [-18.5, 18.5], [-15.5, 18.5],
];
