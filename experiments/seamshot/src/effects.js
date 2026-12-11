import { AIR, SOLID, YIELD, UPGRADE, GOLDEN } from "./constants.js";
import { isFixed } from "./fixed.js";
import { isMineable, materialAt, strike } from "./field.js";
import {
  advance,
  forCircle,
  nearestMineable,
  walkRay,
  widthOffsets,
} from "./motion.js";

const DIRS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

export function commitStrike(game, result) {
  if (!result || result.fixed) return result;
  if (result.mat === AIR || result.mat === undefined) return result;
  const markKey = `${result.x},${result.y}`;
  const mark = game.marks.get(markKey);
  if (mark && result.mat !== SOLID) {
    game.marks.delete(markKey);
    deleteNeighbors(game, result.x, result.y, mark.bonus);
  }
  if (!result.removed) return result;
  dropPoisonAt(game, result.x, result.y);
  game.mined += 1;
  game.ore += YIELD[result.mat] ?? 0;
  if (result.mat === UPGRADE && result.site) game.shards[result.site] = true;
  if (result.mat === GOLDEN) game.won = true;
  return result;
}

function deleteNeighbors(game, x, y, bonus) {
  const blocked = new Set([`${x},${y}`]);
  for (let i = 0; i < bonus; i += 1) {
    const next = nearestMineable(game.world, x, y, 8, blocked, isMineable);
    if (!next) return;
    blocked.add(`${next.x},${next.y}`);
    const result = strike(game.world, next.x, next.y, 1, { force: true });
    if (!result.removed) continue;
    game.marks.delete(`${next.x},${next.y}`);
    dropPoisonAt(game, next.x, next.y);
    game.mined += 1;
    game.ore += YIELD[result.mat] ?? 0;
    if (result.mat === UPGRADE && result.site) game.shards[result.site] = true;
    if (result.mat === GOLDEN) game.won = true;
  }
}

export function hit(game, x, y, amount, flags = {}) {
  return commitStrike(game, strike(game.world, x, y, amount, flags));
}

export function clearCircle(game, x, y, radius) {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  forCircle(cx, cy, radius, (px, py) => {
    const mat = materialAt(game.world, px, py);
    if (mat === AIR || mat === SOLID) return;
    hit(game, px, py, 1, { force: true });
  });
}

export function damageCircle(game, x, y, radius, damage) {
  forCircle(Math.floor(x), Math.floor(y), radius, (px, py) => {
    const mat = materialAt(game.world, px, py);
    if (mat === AIR || mat === SOLID) return;
    hit(game, px, py, damage, {});
  });
}

export function seedPoison(game, x, y, stats) {
  const cellX = Math.floor(x);
  const cellY = Math.floor(y);
  if (!isMineable(game.world, cellX, cellY)) return;
  const key = `${cellX},${cellY}`;
  if (game.poisonKeys.has(key)) return;
  if (game.poisons.length >= 2000) return;
  const tick = stats.tick;
  game.poisons.push({
    x: cellX,
    y: cellY,
    seedX: stats.seedX ?? cellX,
    seedY: stats.seedY ?? cellY,
    ttl: stats.linger,
    tickEvery: Math.max(1, 12 - tick),
    tickAcc: 0,
    spread: stats.spread,
    tick,
    linger: stats.linger,
  });
  game.poisonKeys.add(key);
}

function retirePoison(game, drop) {
  drop.dead = true;
  game.poisonKeys.delete(`${drop.x},${drop.y}`);
}

function dropPoisonAt(game, x, y) {
  const key = `${x},${y}`;
  for (const drop of game.poisons) {
    if (drop.x === x && drop.y === y) drop.dead = true;
  }
  game.poisonKeys.delete(key);
}

export function tickPoison(game) {
  const count = game.poisons.length;
  for (let i = 0; i < count; i += 1) {
    const drop = game.poisons[i];
    if (drop.dead) continue;
    drop.ttl -= 1;
    drop.tickAcc += 1;
    if (drop.tickAcc >= drop.tickEvery) {
      drop.tickAcc = 0;
      hit(game, drop.x, drop.y, 1, {});
    }
    const key = `${drop.x},${drop.y}`;
    const alive = drop.ttl > 0 && isMineable(game.world, drop.x, drop.y);
    if (!alive || !game.poisonKeys.has(key)) {
      retirePoison(game, drop);
      continue;
    }
    spreadPoison(game, drop);
  }
  if (game.poisons.some((drop) => drop.dead)) {
    game.poisons = game.poisons.filter((drop) => !drop.dead);
  }
}

function spreadPoison(game, drop) {
  const start = Math.abs(drop.x + drop.y + drop.ttl) % 4;
  for (let i = 0; i < 4; i += 1) {
    const dir = DIRS[(start + i) % 4];
    const nx = drop.x + dir[0];
    const ny = drop.y + dir[1];
    const dist = Math.hypot(nx - drop.seedX, ny - drop.seedY);
    if (dist > drop.spread) continue;
    if (!isMineable(game.world, nx, ny)) continue;
    seedPoison(game, nx, ny, {
      spread: drop.spread,
      tick: drop.tick,
      linger: drop.ttl,
      seedX: drop.seedX,
      seedY: drop.seedY,
    });
    return;
  }
}

export function tickMarks(game) {
  for (const [key, mark] of game.marks) {
    if (mark.expires <= game.frame) game.marks.delete(key);
  }
}

export function markCircle(game, x, y, radius, duration, bonus) {
  forCircle(Math.floor(x), Math.floor(y), radius, (px, py) => {
    if (!isMineable(game.world, px, py)) return;
    if (game.marks.size >= 4000 && !game.marks.has(`${px},${py}`)) return;
    game.marks.set(`${px},${py}`, {
      expires: game.frame + duration,
      bonus,
    });
  });
}

export function runChain(game, x, y, jumps, range, chains) {
  const blocked = new Set([`${x},${y}`]);
  hit(game, x, y, 1, { force: true });
  for (let chain = 0; chain < chains; chain += 1) {
    let cursor = { x, y };
    for (let jump = 0; jump < jumps; jump += 1) {
      const next = nearestMineable(
        game.world,
        cursor.x,
        cursor.y,
        range,
        blocked,
        isMineable,
      );
      if (!next) break;
      blocked.add(`${next.x},${next.y}`);
      hit(game, next.x, next.y, 1, { force: true });
      cursor = next;
    }
  }
}

export function boreCell(game, x, y, angle, width) {
  const px = -Math.sin(angle);
  const py = Math.cos(angle);
  for (const offset of widthOffsets(width)) {
    const cx = Math.round(x + px * offset);
    const cy = Math.round(y + py * offset);
    if (isFixed(cx, cy)) continue;
    const mat = materialAt(game.world, cx, cy);
    if (mat === AIR) continue;
    hit(game, cx, cy, 1, { drill: true, force: true });
  }
}

export function castRays(game, x, y, angle, width, extras) {
  const count = 1 + extras;
  for (let i = 0; i < count; i += 1) {
    const offset = rayOffset(i);
    castOne(game, x, y, angle + offset, width);
  }
}

function rayOffset(index) {
  if (index === 0) return 0;
  const mag = Math.ceil(index / 2) * 0.22;
  return index % 2 === 1 ? mag : -mag;
}

function castOne(game, x, y, angle, width) {
  const across = -Math.sin(angle);
  const along = Math.cos(angle);
  walkRay(x, y, angle, 14, (cx, cy) => {
    if (isFixed(cx, cy)) return false;
    const mat = materialAt(game.world, cx, cy);
    if (mat === SOLID) return false;
    for (const offset of widthOffsets(width)) {
      const px = Math.round(cx + across * offset);
      const py = Math.round(cy + along * offset);
      if (isFixed(px, py)) continue;
      const sample = materialAt(game.world, px, py);
      if (sample === AIR || sample === SOLID) continue;
      hit(game, px, py, 1, { force: true });
    }
    return true;
  });
}

function blockScore(world, cx, cy) {
  let score = 0;
  for (let oy = -1; oy <= 1; oy += 1) {
    for (let ox = -1; ox <= 1; ox += 1) {
      if (isMineable(world, cx + ox, cy + oy)) score += 1;
    }
  }
  return score;
}

export function densestCell(world, x, y, sense) {
  let best = null;
  let bestScore = 0;
  const originX = Math.floor(x);
  const originY = Math.floor(y);
  const r = Math.floor(sense);
  for (let dy = -r; dy <= r; dy += 2) {
    for (let dx = -r; dx <= r; dx += 2) {
      if (dx * dx + dy * dy > sense * sense) continue;
      const score = blockScore(world, originX + dx, originY + dy);
      if (score <= bestScore) continue;
      bestScore = score;
      best = { x: originX + dx + 0.5, y: originY + dy + 0.5 };
    }
  }
  return best;
}

export function steerSeeker(ball, world) {
  if (ball.lockLeft <= 0 || ball.lockX === undefined) {
    const target = densestCell(world, ball.x, ball.y, ball.sense);
    if (target) {
      ball.lockX = target.x;
      ball.lockY = target.y;
      ball.lockLeft = ball.lock;
    }
  } else {
    ball.lockLeft -= 1;
  }
  if (ball.lockX === undefined) return;
  const desired = Math.atan2(ball.lockY - ball.y, ball.lockX - ball.x);
  let delta = desired - ball.angle;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  const turn = Math.max(-ball.turn, Math.min(ball.turn, delta));
  ball.angle += turn;
  const speed = Math.hypot(ball.vx, ball.vy) || ball.speed;
  ball.vx = Math.cos(ball.angle) * speed;
  ball.vy = Math.sin(ball.angle) * speed;
}

export function bounceMatter(game, ball, onMatter) {
  advance(ball, ball.speed, (x, y) => {
    if (isFixed(x, y)) return "bounce";
    const mat = materialAt(game.world, x, y);
    if (mat === AIR) return "ok";
    if (mat === SOLID) return "bounce";
    const response = onMatter(x, y, mat);
    return response ?? "bounce";
  });
}
