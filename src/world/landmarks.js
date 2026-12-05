// Landmarks, shops and big props that can be examined, as data: each one has
// invisible pick volumes [x0, y0, z0, x1, y1, z1] over what the builders draw.
// The first volume gives the entity's position. Keep in step with the builders.
import { FOUNTAIN, SHOPS } from './layout.js';
import { BANK, EXCHANGE, PIERS } from './districts.js';

/** A box standing on a footprint spec ({ x0, z0, w, d }), from y0 to y1. */
const on = ({ x0, z0, w, d }, y1, y0 = 0) => [x0, y0, z0, x0 + w, y1, z0 + d];
const deck = ({ x0, z0, x1, z1 }) => [x0, -0.2, z0, x1, 0.06, z1];

const SHOP_NAMES = { coffee: 'Coffee house', tech: 'Tech Lab', bank: 'Cash Corner', gym: 'Gym' };

const prop = (id, name, boxes, extra) => ({ id, name, kind: 'prop', boxes, ...extra });
const place = (id, name, boxes, extra) => ({ id, name, kind: 'landmark', boxes, ...extra });

/**
 * `building` marks volumes round a building that fades when it hides the player.
 * `actions` are run by id (see interactions.js) after walking to `approach`.
 */
export const LANDMARKS = [
  // ---- Market Square
  place('bank', 'Bank', [on(BANK, 7.4), [7, 7.4, -47, 12, 10.8, -42]], {
    building: true, approach: BANK.entrance, actions: [{ id: 'bank', verb: 'Bank' }],
  }),
  // the doors stand just proud of the building's volume, between the columns
  prop('bank-door', 'Bank doors', [[8.35, 0, -40.1, 10.65, 3.1, -39.85]], {
    building: true, approach: BANK.entrance, actions: [{ id: 'bank', verb: 'Bank' }],
  }),
  place('exchange', 'The Exchange', [on(EXCHANGE, 9.4), [-25, 9.4, -47, -16, 14, -41]], {
    building: true, approach: EXCHANGE.entrance, actions: [{ id: 'exchange', verb: 'Visit' }],
  }),
  prop('quote-board', 'Market board', [[-29.8, 0, -39, -26.2, 3.45, -38]], {
    approach: { x: -28.5, z: -36.5 }, actions: [{ id: 'exchange', verb: 'Read' }],
  }),
  prop('clock-post', 'Square clock', [[17, 0, -39, 18, 4.8, -38]]),

  // ---- Downtown
  ...SHOPS.map((s) => place(`shop-${s.id}`, SHOP_NAMES[s.id], [on(s, s.h)], { building: true })),
  place('fountain', 'Fountain', [
    [FOUNTAIN.x - FOUNTAIN.r, 0, FOUNTAIN.z - FOUNTAIN.r, FOUNTAIN.x + FOUNTAIN.r, 0.6, FOUNTAIN.z + FOUNTAIN.r],
    [FOUNTAIN.x - 0.8, 0.6, FOUNTAIN.z - 0.8, FOUNTAIN.x + 0.8, 2.1, FOUNTAIN.z + 0.8],
  ]),
  prop('food-cart', 'Food cart', [[7.1, 0, 6.9, 8.9, 3, 8.1]]),
  prop('bus-shelter', 'Bus shelter', [[3.9, 0, 0.9, 7.1, 3.85, 2]]),

  // ---- Harbor Row
  place('pier-main', 'Main pier', PIERS.slice(0, 2).map(deck)),
  place('pier-east', 'East boardwalk', PIERS.slice(2).map(deck)),
  place('gantry-crane', 'Gantry crane', [
    [49.8, 0, 30.2, 54.2, 7.2, 32.8], [51.6, 7.1, 28.5, 52.4, 7.9, 45.5], [49.6, 2, 41.6, 54.4, 3.6, 43.4],
  ]),
  prop('jib-crane', 'Quay crane', [[24, 0, 32, 25, 3.8, 33], [24.1, 1.5, 33, 24.9, 3.8, 35.7]]),
  place('fishing-shack', 'Bait & Line shack', [[12, 0, 26, 17, 3.7, 30]]),

  // ---- Mill Park
  place('mill', 'Old mill', [[50.3, 0, -18, 56, 6.2, -10]]),
  prop('pond', 'Mill pond', [[43.6, 0, -17.9, 50.3, 0.12, -10.1]]),
  place('bandstand', 'Bandstand', [[35, 0, 13.4, 39, 4.6, 17.6]]),

  // ---- Quarry Yard
  place('tower-crane', 'Tower crane', [[-36.4, 0, -16.4, -34.6, 15, -14.6], [-49, 12.4, -15.6, -36.4, 13.4, -13.6]]),
  place('site-frame', 'Half-built tower', [[-52.8, 0, -19.7, -41, 7.8, -11]]),
  prop('site-office', 'Site office', [[-32.8, 0, -20.7, -27.2, 2.65, -17.2]]),
  prop('excavator', 'Excavator', [[-37.8, 0, 31.2, -34.2, 2.8, 34.8]]),
];
