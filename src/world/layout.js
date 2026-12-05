// City plan. One world unit is one walk-grid tile; edges sit on whole numbers.
// +x is east, +z is south. The default camera looks north-west.

export const EW_ROAD = { z0: -6, z1: 0 };
export const NS_ROAD = { x0: -9, x1: -3 };
export const ROAD_Y = -0.1;

export const onRoad = (x, z) => (z > EW_ROAD.z0 && z < EW_ROAD.z1) || (x > NS_ROAD.x0 && x < NS_ROAD.x1);
export const heightAt = (x, z) => (onRoad(x, z) ? ROAD_Y : 0);

export const PLAZA = { x0: -1, z0: 2, x1: 10, z1: 10, cx: 3.5, cz: 5.5 };
export const PARK = { x0: -1, z0: 10, x1: 20, z1: 20 };
export const ROCK_GARDEN = { x0: -20, z0: 9, x1: -11, z1: 20 };
export const FOUNTAIN = { x: 7, z: 15, r: 2.1 };
export const SPAWN = { x: 2.5, z: 4.5 };

// Street-level shops face south (+z), toward the camera's default side.
export const SHOPS = [
  { id: 'coffee', x0: -1, z0: -13, w: 5, d: 5, h: 5.8, upper: 'facade2', tint: 0xf0d2bd, trim: 0x8a4f45, awning: [0xe07a5f, 0xf3e5d3] },
  { id: 'tech', x0: 5, z0: -13, w: 6, d: 5, h: 7.2, upper: 'facade0', tint: 0xdfe8ee, trim: 0x2b3448, awning: [0x2f8f94, 0x246d75] },
  { id: 'bank', x0: 12, z0: -13, w: 6, d: 5, h: 6.4, upper: 'facade3', tint: 0xf3e6d0, trim: 0xcdbfa8, awning: [0x2d3a5c, 0x3d5078] },
  { id: 'gym', x0: -18, z0: -13, w: 7, d: 5, h: 6.2, upper: 'facade1', tint: 0xd8dde2, trim: 0x30333f, awning: [0xe9a23b, 0x30333f] },
];

export const TOWERS = [
  { x0: -1, z0: -20, w: 5, d: 5, h: 13, style: 'facade0', tint: 0xffffff, crown: 0x2f8f94 },
  { x0: 6, z0: -20, w: 6, d: 5, h: 19.5, style: 'facade1', tint: 0xffffff, crown: 0xe07a5f, setback: true },
  { x0: 13, z0: -20, w: 6, d: 5, h: 11, style: 'facade2', tint: 0xe8d3c3, crown: 0x8a6a62 },
  { x0: -18, z0: -20, w: 6, d: 5, h: 17, style: 'facade0', tint: 0xd8ecff, crown: 0xe9a23b, setback: true },
  { x0: -19, z0: 2, w: 5, d: 6, h: 9.5, style: 'facade3', tint: 0xf1ddc6, crown: 0x4f6d7a },
  { x0: 13, z0: 3, w: 6, d: 5, h: 5.4, style: 'facade2', tint: 0xcfe0dc, crown: 0x2f6f73, balconies: true },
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
