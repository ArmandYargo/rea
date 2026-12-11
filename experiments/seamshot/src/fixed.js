import {
  CENTER_X,
  CENTER_Y,
  FIXED_BUDGET,
  SITES,
  WORLD_H,
  WORLD_W,
  inGoldenBand,
  inSoftShell,
  inStartRoom,
} from "./constants.js";

/**
 * Fixed art uses every cell of the 10,010 grid that is not one of the
 * 100,000,000 destructible pixels (200,100 cells). Shapes are original
 * placeholders. They never move and never break.
 */

const SITE_KEYS = new Set(SITES.map((site) => site.x + site.y * WORLD_W));

export const LANE_BLOCK = { x: 5025, y: CENTER_Y };
export const LANE_BLOCK_V = { x: CENTER_X, y: 5023 };

function key(x, y) {
  return x + y * WORLD_W;
}

function inside(x, y) {
  return x >= 0 && y >= 0 && x < WORLD_W && y < WORLD_H;
}

function isSite(x, y) {
  return SITE_KEYS.has(key(x, y));
}

function canHero(x, y) {
  return inside(x, y) && !inStartRoom(x, y) && !isSite(x, y);
}

function canFiller(x, y) {
  return canHero(x, y) && !inSoftShell(x, y) && !inGoldenBand(x, y);
}

function add(into, x, y, allow) {
  if (into.size >= FIXED_BUDGET || !allow(x, y)) return;
  const id = key(x, y);
  if (!into.has(id)) into.add(id);
}

function fillRect(into, x, y, w, h, allow) {
  for (let dy = 0; dy < h; dy += 1) {
    for (let dx = 0; dx < w; dx += 1) add(into, x + dx, y + dy, allow);
  }
}

function ring(into, cx, cy, inner, outer) {
  const outerSq = outer * outer;
  const innerSq = inner * inner;
  for (let y = cy - outer; y <= cy + outer; y += 1) {
    for (let x = cx - outer; x <= cx + outer; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = dx * dx + dy * dy;
      if (dist < innerSq || dist > outerSq) continue;
      const gap = Math.abs(dx) <= 3 || Math.abs(dy) <= 3;
      if (gap) continue;
      add(into, x, y, canHero);
    }
  }
}

function disk(into, cx, cy, radius, allow) {
  const limit = radius * radius;
  for (let y = cy - radius; y <= cy + radius; y += 1) {
    for (let x = cx - radius; x <= cx + radius; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= limit) add(into, x, y, allow);
    }
  }
}

function wheel(into, cx, cy, radius) {
  for (let y = cy - radius; y <= cy + radius; y += 1) {
    for (let x = cx - radius; x <= cx + radius; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      const rim = dist <= radius && dist >= radius - 4;
      const spoke =
        dist < radius &&
        (Math.abs(dx) <= 1 || Math.abs(dy) <= 1 || Math.abs(dx - dy) <= 1);
      if (rim || spoke) add(into, x, y, canHero);
    }
  }
}

function stampHero(into) {
  ring(into, CENTER_X, CENTER_Y, 30, 38);
  fillRect(into, LANE_BLOCK.x, 4996, 2, 20, canHero);
  fillRect(into, 4996, LANE_BLOCK_V.y, 20, 2, canHero);
  fillRect(into, 5088, 4968, 10, 48, canHero);
  fillRect(into, 5104, 4968, 10, 48, canHero);
  fillRect(into, 5120, 4968, 10, 48, canHero);
  fillRect(into, 5084, 5012, 50, 8, canHero);
  disk(into, 4700, 5180, 28, canHero);
  fillRect(into, 4686, 5208, 28, 6, canHero);
  wheel(into, 5420, 4780, 46);
  fillRect(into, 5600, 4700, 90, 16, canHero);
  fillRect(into, 5630, 4716, 28, 36, canHero);
  fillRect(into, 5588, 4748, 70, 12, canHero);
}

const CHEVRON = [
  [0, 0],
  [1, 0],
  [2, 0],
  [3, 0],
  [4, 0],
  [1, 1],
  [2, 1],
  [3, 1],
  [2, 2],
  [0, 3],
  [4, 3],
  [2, 4],
];

function stampChevron(into, x, y) {
  for (const [dx, dy] of CHEVRON) {
    if (into.size >= FIXED_BUDGET) return;
    add(into, x + dx, y + dy, canFiller);
  }
}

function fillBudget(into) {
  for (let y = 6; y < WORLD_H && into.size < FIXED_BUDGET; y += 36) {
    for (let x = 6; x < WORLD_W && into.size < FIXED_BUDGET; x += 36) {
      stampChevron(into, x, y);
    }
  }
  for (let y = 0; y < WORLD_H && into.size < FIXED_BUDGET; y += 2) {
    for (let x = y % 5; x < WORLD_W && into.size < FIXED_BUDGET; x += 5) {
      add(into, x, y, canFiller);
    }
  }
}

function buildFixed() {
  const into = new Set();
  stampHero(into);
  fillBudget(into);
  if (into.size !== FIXED_BUDGET) {
    throw new Error(`fixed art is ${into.size}, budget is ${FIXED_BUDGET}`);
  }
  return into;
}

export const FIXED = buildFixed();

export function fixedCount() {
  return FIXED.size;
}

export function isFixed(x, y) {
  return FIXED.has(key(Math.floor(x), Math.floor(y)));
}
