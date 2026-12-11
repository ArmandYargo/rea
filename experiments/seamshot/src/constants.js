/** 10,010 × 10,010 grid. 100,000,000 cells are destructible. The extra 200,100 are fixed art. */

export const WORLD_W = 10010;
export const WORLD_H = 10010;
export const GRID_PIXELS = WORLD_W * WORLD_H;
export const WORLD_PIXELS = 100_000_000;
export const FIXED_BUDGET = GRID_PIXELS - WORLD_PIXELS;
export const CHUNK = 70;
export const MAX_BALLS = 180;
export const MAX_LEVEL = 10;
export const START_ORE = 48;
export const FIRE_GAP = 12;

export const CENTER_X = 5005;
export const CENTER_Y = 5005;
export const START_ROOM = { x0: 4986, y0: 4988, x1: 5024, y1: 5022 };
export const SOFT_PAD = 26;

export const AIR = 0;
export const SOFT = 1;
export const PACKED = 2;
export const SEAM = 3;
export const SOLID = 4;
export const UPGRADE = 5;
export const GOLDEN = 6;

export const YIELD = {
  [AIR]: 0,
  [SOFT]: 2,
  [PACKED]: 3,
  [SEAM]: 5,
  [SOLID]: 0,
  [UPGRADE]: 14,
  [GOLDEN]: 0,
};

export const HP = {
  [SOFT]: 1,
  [PACKED]: 3,
  [SEAM]: 6,
  [UPGRADE]: 1,
  [GOLDEN]: 1,
};

export const GOLDEN_BAND = { x0: 4940, y0: 5072, x1: 5072, y1: 5160 };

export const SITES = [
  { id: "tram", x: 4970, y: 5036 },
  { id: "maul", x: 5042, y: 5036 },
  { id: "mildew", x: 4968, y: 5056 },
  { id: "skip", x: 5056, y: 5076 },
  { id: "cleave", x: 4904, y: 5124 },
  { id: "auger", x: 5220, y: 5280 },
  { id: "flare", x: 4680, y: 5460 },
  { id: "lodestar", x: 5600, y: 5900 },
  { id: "lacquer", x: 4100, y: 6600 },
  { id: "lance", x: 7900, y: 8400 },
];

export function inStartRoom(x, y) {
  return (
    x >= START_ROOM.x0 &&
    x <= START_ROOM.x1 &&
    y >= START_ROOM.y0 &&
    y <= START_ROOM.y1
  );
}

export function inSoftShell(x, y) {
  const near =
    x >= START_ROOM.x0 - SOFT_PAD &&
    x <= START_ROOM.x1 + SOFT_PAD &&
    y >= START_ROOM.y0 - SOFT_PAD &&
    y <= START_ROOM.y1 + SOFT_PAD;
  return near && !inStartRoom(x, y);
}

export function inGoldenBand(x, y) {
  return (
    x >= GOLDEN_BAND.x0 &&
    x < GOLDEN_BAND.x1 &&
    y >= GOLDEN_BAND.y0 &&
    y < GOLDEN_BAND.y1
  );
}
