/** Destructible field. 10_000 × 10_000 = 100_000_000 breakable pixels. */

export const WORLD_W = 10_000;
export const WORLD_H = 10_000;
export const WORLD_PIXELS = WORLD_W * WORLD_H;
export const CHUNK = 100;
export const SKY = 32;
export const CRUST = 16;
export const MAX_BALLS = 180;
export const MAX_LEVEL = 10;
export const START_ORE = 48;
export const FIRE_GAP = 12;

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

export const GOLDEN_BAND = { x0: 220, y0: 72, x1: 780, y1: 240 };

export const SITES = [
  { id: "tram", x: 500, y: 50 },
  { id: "maul", x: 548, y: 78 },
  { id: "mildew", x: 456, y: 112 },
  { id: "skip", x: 610, y: 156 },
  { id: "cleave", x: 390, y: 214 },
  { id: "auger", x: 720, y: 460 },
  { id: "flare", x: 280, y: 860 },
  { id: "lodestar", x: 1400, y: 1700 },
  { id: "lacquer", x: 4200, y: 3400 },
  { id: "lance", x: 7600, y: 6100 },
];
