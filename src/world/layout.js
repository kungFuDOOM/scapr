// City plan. One world unit is one walk-grid tile; edges sit on whole numbers.
// +x is east, +z is south. The default camera looks north-west.

// Both roads run out of Downtown into the other districts. The north-south one
// ends in a turning apron on the Harbor Row quay.
export const EW_ROAD = { z0: -6, z1: 0 };
export const NS_ROAD = { x0: -9, x1: -3, end: 30 };
export const ROAD_Y = -0.1;

export const onRoad = (x, z) =>
  (z > EW_ROAD.z0 && z < EW_ROAD.z1) || (x > NS_ROAD.x0 && x < NS_ROAD.x1 && z < NS_ROAD.end);
export const heightAt = (x, z) => (onRoad(x, z) ? ROAD_Y : 0);

export const PLAZA = { x0: -1, z0: 2, x1: 10, z1: 10, cx: 3.5, cz: 5.5 };
export const PARK = { x0: -1, z0: 10, x1: 20, z1: 20 };
export const ROCK_GARDEN = { x0: -20, z0: 9, x1: -11, z1: 20 };
export const FOUNTAIN = { x: 7, z: 15, r: 2.1 };
export const SPAWN = { x: 2.5, z: 4.5 };

// Street-level shops face south (+z), toward the camera's default side.
export const SHOPS = [
  { id: 'coffee', x0: -1, z0: -13, w: 5, d: 5, h: 5.8, upper: 'facade4', tint: 0xffe8da, trim: 0x8a4f45, awning: [0xe07a5f, 0xf3e5d3] },
  { id: 'tech', x0: 5, z0: -13, w: 6, d: 5, h: 7.2, upper: 'facade6', tint: 0xdfe8ff, trim: 0x2b3448, awning: [0x2f8f94, 0x246d75] },
  // `id` picks the design (a pale temple front); it trades as Cash Corner
  { id: 'bank', sign: 'cashcorner', x0: 12, z0: -13, w: 6, d: 5, h: 6.4, upper: 'facade3', tint: 0xf3e6d0, trim: 0xcdbfa8, awning: [0x2d3a5c, 0x3d5078] },
  { id: 'gym', x0: -18, z0: -13, w: 7, d: 5, h: 6.2, upper: 'facade5', tint: 0xd8dde2, trim: 0x30333f, awning: [0xe9a23b, 0x30333f] },
];

// `design` picks the silhouette in buildings.js. Footprints stay rectangular, so
// the walk grid does not depend on how each one is shaped.
export const TOWERS = [
  { design: 'deco', x0: -1, z0: -20, w: 5, d: 5, h: 13, style: 'facade3', tint: 0xf6e2c8, crown: 0x2f8f94 },
  { design: 'chamfer', x0: 6, z0: -20, w: 6, d: 5, h: 19.5, style: 'facade1', tint: 0xffffff, crown: 0xe07a5f },
  { design: 'walkup', x0: 13, z0: -20, w: 6, d: 5, h: 10.6, style: 'facade4', tint: 0xffffff, crown: 0xe8d8c4 },
  { design: 'stacked', x0: -18, z0: -20, w: 6, d: 5, h: 17, style: 'facade5', tint: 0xf4efe8, crown: 0xe9a23b },
  { design: 'terrace', x0: -19, z0: 2, w: 5, d: 6, h: 9.5, style: 'facade7', tint: 0xf3c3aa, crown: 0x4f6d7a },
  { design: 'gable', x0: 13, z0: 3, w: 6, d: 5, h: 5.4, style: 'facade7', tint: 0xc4e2d6, crown: 0x9d5a52 },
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
