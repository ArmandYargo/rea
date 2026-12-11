import {
  AIR,
  CHUNK,
  GOLDEN,
  GOLDEN_BAND,
  HP,
  PACKED,
  SEAM,
  SITES,
  SOFT,
  SOLID,
  UPGRADE,
  WORLD_H,
  WORLD_W,
  inSoftShell,
  inStartRoom,
} from "./constants.js";
import { isFixed } from "./fixed.js";
import { coversObject, objectsTouching, objectCovers } from "./solids.js";

export function mix(x, y, seed) {
  let n =
    Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + (seed | 0);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return (n ^ (n >>> 16)) >>> 0;
}

function mulberry(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function pickGolden(seed) {
  const rand = mulberry(seed ^ 0x9e3779b9);
  for (let attempt = 0; attempt < 48; attempt += 1) {
    const x =
      GOLDEN_BAND.x0 + Math.floor(rand() * (GOLDEN_BAND.x1 - GOLDEN_BAND.x0));
    const y =
      GOLDEN_BAND.y0 + Math.floor(rand() * (GOLDEN_BAND.y1 - GOLDEN_BAND.y0));
    const site = SITES.some((entry) => entry.x === x && entry.y === y);
    if (!site && !objectCovers(x, y) && !isFixed(x, y) && !inStartRoom(x, y)) {
      return { x, y };
    }
  }
  return { x: 5000, y: 5100 };
}

export function inside(x, y) {
  return x >= 0 && y >= 0 && x < WORLD_W && y < WORLD_H;
}

function terrainAt(x, y, seed) {
  if (inStartRoom(x, y)) return AIR;
  if (inSoftShell(x, y)) return SOFT;
  const roll = mix(x, y, seed) / 4294967296;
  const depth = y / WORLD_H;
  if (roll > 0.9) return SEAM;
  if (depth < 0.25) return roll > 0.45 ? PACKED : SOFT;
  if (depth < 0.6) return roll > 0.42 ? SEAM : PACKED;
  return roll > 0.3 ? SEAM : PACKED;
}

function localIndex(x, y) {
  const lx = x - Math.floor(x / CHUNK) * CHUNK;
  const ly = y - Math.floor(y / CHUNK) * CHUNK;
  return ly * CHUNK + lx;
}

function buildChunk(world, cx, cy) {
  const mat = new Uint8Array(CHUNK * CHUNK);
  const hp = new Uint8Array(CHUNK * CHUNK);
  const originX = cx * CHUNK;
  const originY = cy * CHUNK;
  for (let ly = 0; ly < CHUNK; ly += 1) {
    for (let lx = 0; lx < CHUNK; lx += 1) {
      const x = originX + lx;
      const y = originY + ly;
      const material = terrainAt(x, y, world.seed);
      const index = ly * CHUNK + lx;
      mat[index] = material;
      hp[index] = HP[material] ?? 0;
    }
  }
  for (const obj of objectsTouching(originX, originY, CHUNK, CHUNK)) {
    stampObject(mat, hp, originX, originY, obj);
  }
  for (const site of SITES) {
    if (site.x < originX || site.y < originY) continue;
    if (site.x >= originX + CHUNK || site.y >= originY + CHUNK) continue;
    writeCell(mat, hp, localIndex(site.x, site.y), UPGRADE);
    world.sites.set(`${site.x},${site.y}`, site.id);
  }
  const gleam = world.golden;
  if (
    gleam.x >= originX &&
    gleam.y >= originY &&
    gleam.x < originX + CHUNK &&
    gleam.y < originY + CHUNK
  ) {
    writeCell(mat, hp, localIndex(gleam.x, gleam.y), GOLDEN);
  }
  return { mat, hp };
}

function stampObject(mat, hp, originX, originY, obj) {
  for (let ly = 0; ly < CHUNK; ly += 1) {
    for (let lx = 0; lx < CHUNK; lx += 1) {
      const x = originX + lx;
      const y = originY + ly;
      if (!coversObject(obj, x, y)) continue;
      writeCell(mat, hp, ly * CHUNK + lx, SOLID);
    }
  }
}

function writeCell(mat, hp, index, material) {
  mat[index] = material;
  hp[index] = material === SOLID ? 0 : (HP[material] ?? 0);
}

export function createField(seed) {
  return {
    seed: seed >>> 0,
    chunks: new Map(),
    sites: new Map(),
    golden: pickGolden(seed >>> 0),
  };
}

export function ensureChunk(world, x, y) {
  const cx = Math.floor(x / CHUNK);
  const cy = Math.floor(y / CHUNK);
  const key = cx + cy * 1000;
  let chunk = world.chunks.get(key);
  if (chunk) return chunk;
  chunk = buildChunk(world, cx, cy);
  world.chunks.set(key, chunk);
  return chunk;
}

export function materialAt(world, x, y) {
  if (!inside(x, y)) return SOLID;
  const chunk = ensureChunk(world, x, y);
  return chunk.mat[localIndex(x, y)];
}

export function hpAt(world, x, y) {
  if (!inside(x, y)) return 0;
  const chunk = ensureChunk(world, x, y);
  return chunk.hp[localIndex(x, y)];
}

export function isMineable(world, x, y) {
  if (isFixed(x, y)) return false;
  const mat = materialAt(world, x, y);
  return mat !== AIR && mat !== SOLID;
}

function clearAt(world, x, y) {
  const chunk = ensureChunk(world, x, y);
  const index = localIndex(x, y);
  const mat = chunk.mat[index];
  const site = world.sites.get(`${x},${y}`) ?? null;
  chunk.mat[index] = AIR;
  chunk.hp[index] = 0;
  if (site) world.sites.delete(`${x},${y}`);
  return { mat, site };
}

/** Damage or delete a pixel in place. Never writes a different coordinate. */
export function strike(world, x, y, amount, flags = {}) {
  const cellX = Math.floor(x);
  const cellY = Math.floor(y);
  if (isFixed(cellX, cellY)) {
    return { removed: false, blocked: true, fixed: true, x: cellX, y: cellY };
  }
  if (!inside(cellX, cellY)) {
    return { removed: false, blocked: true, x: cellX, y: cellY, mat: SOLID };
  }
  const chunk = ensureChunk(world, cellX, cellY);
  const index = localIndex(cellX, cellY);
  const mat = chunk.mat[index];
  if (mat === AIR) {
    return { removed: false, blocked: false, x: cellX, y: cellY, mat };
  }
  if (mat === SOLID && !flags.drill) {
    return {
      removed: false,
      blocked: true,
      solid: true,
      x: cellX,
      y: cellY,
      mat,
    };
  }
  if (!flags.drill && !flags.force) {
    const next = chunk.hp[index] - amount;
    if (next > 0) {
      chunk.hp[index] = next;
      return {
        removed: false,
        blocked: true,
        damaged: true,
        x: cellX,
        y: cellY,
        mat,
      };
    }
  }
  const cleared = clearAt(world, cellX, cellY);
  return {
    removed: true,
    blocked: false,
    x: cellX,
    y: cellY,
    mat: cleared.mat,
    site: cleared.site,
  };
}

export function paint(world, x, y, mat) {
  if (!inside(x, y)) return;
  const chunk = ensureChunk(world, x, y);
  writeCell(chunk.mat, chunk.hp, localIndex(x, y), mat);
  if (mat !== UPGRADE) world.sites.delete(`${x},${y}`);
}

export function paintRect(world, x, y, w, h, mat) {
  for (let dy = 0; dy < h; dy += 1) {
    for (let dx = 0; dx < w; dx += 1) paint(world, x + dx, y + dy, mat);
  }
}
