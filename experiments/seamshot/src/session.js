import {
  BALLS,
  blankLevels,
  raiseCost,
  shotCost,
  snapshot,
  unlockCost,
  MAX_LEVEL,
} from "./catalog.js";
import {
  AIR,
  CENTER_X,
  CENTER_Y,
  FIRE_GAP,
  MAX_BALLS,
  SOLID,
  START_ORE,
} from "./constants.js";
import {
  bounceMatter,
  boreCell,
  castRays,
  clearCircle,
  damageCircle,
  hit,
  markCircle,
  runChain,
  seedPoison,
  steerSeeker,
  tickMarks,
  tickPoison,
} from "./effects.js";
import { isFixed } from "./fixed.js";
import { createField, inside, materialAt } from "./field.js";
import { advance, aimVector, laneOffset, snapAxis } from "./motion.js";

const CRUISE = 2.15;

export function createGame(seed = 1) {
  const safe = seed >>> 0 || 1;
  return {
    seed: safe,
    world: createField(safe),
    ore: START_ORE,
    oreSpent: 0,
    mined: 0,
    unlocked: new Set(["tram"]),
    levels: blankLevels(),
    shards: {},
    selected: "tram",
    balls: [],
    marks: new Map(),
    poisons: [],
    poisonKeys: new Set(),
    cannonX: CENTER_X + 0.5,
    cannonY: CENTER_Y + 0.5,
    aimX: CENTER_X + 0.5,
    aimY: CENTER_Y + 48.5,
    fireWait: 0,
    frame: 0,
    won: false,
    nextId: 1,
    camera: { x: CENTER_X - 180, y: CENTER_Y - 120, follow: true },
  };
}

export function placeLauncher(game, x, y) {
  const cellX = Math.floor(x);
  const cellY = Math.floor(y);
  if (!inside(cellX, cellY) || isFixed(cellX, cellY)) return false;
  if (materialAt(game.world, cellX, cellY) !== AIR) return false;
  game.cannonX = cellX + 0.5;
  game.cannonY = cellY + 0.5;
  return true;
}

export function nextBallId(game) {
  return BALLS.find((ball) => !game.unlocked.has(ball.id))?.id ?? null;
}

export function tryUnlock(game, ballId) {
  if (game.unlocked.has(ballId) || nextBallId(game) !== ballId) return false;
  if (!game.shards[ballId]) return false;
  const cost = unlockCost(ballId);
  if (game.ore < cost) return false;
  game.ore -= cost;
  game.oreSpent += cost;
  game.unlocked.add(ballId);
  return true;
}

export function tryRaise(game, ballId, trackId) {
  if (!game.unlocked.has(ballId)) return false;
  const level = game.levels[ballId][trackId];
  if (level >= MAX_LEVEL) return false;
  const cost = raiseCost(ballId, level);
  if (game.ore < cost) return false;
  game.ore -= cost;
  game.oreSpent += cost;
  game.levels[ballId][trackId] = level + 1;
  return true;
}

function holdLane(ball) {
  if (!ball.alive) return;
  if (ball.lane === "h") {
    ball.y = ball.row + 0.5;
    ball.vy = 0;
    ball.vx = Math.sign(ball.vx || 1) * ball.speed;
  } else {
    ball.x = ball.col + 0.5;
    ball.vx = 0;
    ball.vy = Math.sign(ball.vy || 1) * ball.speed;
  }
  ball.angle = Math.atan2(ball.vy, ball.vx);
}

export function spawnDirected(game, kind, x, y, vx, vy) {
  if (game.balls.length >= MAX_BALLS) return null;
  const stats = snapshot(kind, game.levels);
  const speed = Math.hypot(vx, vy) || CRUISE;
  const ball = {
    id: game.nextId++,
    kind,
    x,
    y,
    vx,
    vy,
    angle: Math.atan2(vy, vx),
    alive: true,
    speed,
    stats,
    generation: 0,
    splitsLeft: stats.generations ?? 0,
    lifeLeft: 600,
    novasLeft: stats.count ?? 0,
    wait: stats.cooldown ?? 0,
    lockLeft: 0,
  };
  if (kind === "tram") {
    ball.lane = Math.abs(vx) >= Math.abs(vy) ? "h" : "v";
    ball.row = Math.floor(y);
    ball.col = Math.floor(x);
    ball.speed = stats.speed;
    holdLane(ball);
  }
  game.balls.push(ball);
  return ball;
}

function spendShot(game, kind) {
  const cost = shotCost(kind);
  if (game.ore < cost) return false;
  game.ore -= cost;
  game.oreSpent += cost;
  game.fireWait = FIRE_GAP;
  return true;
}

export function fire(game, kind, aimX, aimY) {
  if (game.won || !game.unlocked.has(kind)) return false;
  if (game.balls.length >= MAX_BALLS) return false;
  const before = game.balls.length;
  if (kind === "tram") spawnTrams(game, aimX, aimY);
  else spawnAimed(game, kind, aimX, aimY);
  if (game.balls.length === before) return false;
  return spendShot(game, kind);
}

function spawnTrams(game, aimX, aimY) {
  const axis = snapAxis(aimX - game.cannonX, aimY - game.cannonY);
  const stats = snapshot("tram", game.levels);
  const count = 1 + stats.extra;
  for (let i = 0; i < count; i += 1) {
    const offset = laneOffset(i) * 4;
    const horizontal = axis.y === 0;
    const x = game.cannonX + (horizontal ? 0 : offset);
    const y = game.cannonY + (horizontal ? offset : 0);
    spawnDirected(
      game,
      "tram",
      x,
      y,
      axis.x * stats.speed,
      axis.y * stats.speed,
    );
  }
}

function spawnAimed(game, kind, aimX, aimY) {
  const stats = snapshot(kind, game.levels);
  const vec = aimVector(aimX - game.cannonX, aimY - game.cannonY);
  const speed = travelSpeed(kind, stats);
  spawnDirected(
    game,
    kind,
    game.cannonX,
    game.cannonY,
    vec.x * speed,
    vec.y * speed,
  );
}

function travelSpeed(kind, stats) {
  if (kind === "auger") return stats.speed;
  if (kind === "lance") return 1.35;
  return CRUISE;
}

export function step(game) {
  game.frame += 1;
  if (game.fireWait > 0) game.fireWait -= 1;
  tickPoison(game);
  tickMarks(game);
  for (const ball of game.balls) stepBall(game, ball);
  game.balls = game.balls.filter((ball) => ball.alive);
}

function stepBall(game, ball) {
  if (ball.kind === "tram") stepTram(game, ball);
  else if (ball.kind === "maul") stepMaul(game, ball);
  else if (ball.kind === "mildew") stepMildew(game, ball);
  else if (ball.kind === "skip") stepSkip(game, ball);
  else if (ball.kind === "cleave") stepCleave(game, ball);
  else if (ball.kind === "auger") stepAuger(game, ball);
  else if (ball.kind === "flare") stepFlare(game, ball);
  else if (ball.kind === "lodestar") stepSeeker(game, ball);
  else if (ball.kind === "lacquer") stepGlaze(game, ball);
  else if (ball.kind === "lance") stepLance(game, ball);
}

function stepTram(game, ball) {
  holdLane(ball);
  if (ball.pierceLeft === undefined) ball.pierceLeft = ball.stats.pierce;
  advance(ball, ball.speed, (x, y) => tramCell(game, ball, x, y));
  holdLane(ball);
}

function tramCell(game, ball, x, y) {
  if (isFixed(x, y)) return "block";
  const mat = materialAt(game.world, x, y);
  if (mat === AIR) return "ok";
  if (mat === SOLID) return "block";
  if (ball.cellX === x && ball.cellY === y) return "ok";
  ball.cellX = x;
  ball.cellY = y;
  hit(game, x, y, 1, { force: true });
  ball.pierceLeft -= 1;
  return ball.pierceLeft <= 0 ? "stop" : "ok";
}

function stepMaul(game, ball) {
  bounceMatter(game, ball, (x, y) => {
    damageCircle(game, x, y, ball.stats.radius, ball.stats.damage);
    shockPatches(game, ball, x, y);
    return "bounce";
  });
}

function shockPatches(game, ball, x, y) {
  const len = Math.hypot(ball.vx, ball.vy) || 1;
  const nx = -ball.vy / len;
  const ny = ball.vx / len;
  const gap = ball.stats.radius + 1;
  for (let i = 1; i <= ball.stats.shocks; i += 1) {
    const sign = i % 2 === 1 ? 1 : -1;
    const mag = Math.ceil(i / 2) * gap;
    damageCircle(
      game,
      x + Math.round(nx * mag * sign),
      y + Math.round(ny * mag * sign),
      ball.stats.radius,
      ball.stats.damage,
    );
  }
}

function stepMildew(game, ball) {
  bounceMatter(game, ball, (x, y) => {
    seedPoison(game, x, y, ball.stats);
    return "bounce";
  });
}

function stepSkip(game, ball) {
  bounceMatter(game, ball, (x, y) => {
    runChain(game, x, y, ball.stats.jumps, ball.stats.range, ball.stats.chains);
    ball.alive = false;
    return "stop";
  });
}

function stepCleave(game, ball) {
  ball.lifeLeft -= 1;
  if (ball.lifeLeft <= 0) {
    ball.alive = false;
    return;
  }
  bounceMatter(game, ball, (x, y) => cleaveHit(game, ball, x, y));
}

function cleaveHit(game, ball, x, y) {
  const canSplit = ball.generation === 0 || ball.splitsLeft > 0;
  if (!canSplit) {
    hit(game, x, y, 1, {});
    return "bounce";
  }
  hit(game, x, y, 1, { force: true });
  spawnPieces(game, ball);
  ball.alive = false;
  return "stop";
}

function spawnPieces(game, ball) {
  const pieces = ball.stats.pieces;
  const nextSplits =
    ball.generation === 0 ? ball.splitsLeft : ball.splitsLeft - 1;
  for (let i = 0; i < pieces; i += 1) {
    const t = pieces === 1 ? 0 : (i / (pieces - 1)) * 2 - 1;
    const angle = ball.angle + t * 0.55;
    const child = spawnDirected(
      game,
      "cleave",
      ball.x,
      ball.y,
      Math.cos(angle) * ball.speed * 0.92,
      Math.sin(angle) * ball.speed * 0.92,
    );
    if (!child) return;
    child.generation = ball.generation + 1;
    child.splitsLeft = nextSplits;
    child.lifeLeft = ball.stats.life;
    child.stats = ball.stats;
  }
}

function stepAuger(game, ball) {
  if (ball.left === undefined) ball.left = ball.stats.length;
  advance(ball, ball.speed, (x, y) => augerCell(game, ball, x, y));
}

function augerCell(game, ball, x, y) {
  if (isFixed(x, y)) return "bounce";
  const mat = materialAt(game.world, x, y);
  if (mat === AIR) return "ok";
  if (ball.boreX === x && ball.boreY === y) return "ok";
  ball.boreX = x;
  ball.boreY = y;
  boreCell(game, x + 0.5, y + 0.5, ball.angle, ball.stats.width);
  ball.left -= 1;
  return ball.left <= 0 ? "stop" : "ok";
}

function stepFlare(game, ball) {
  ball.wait -= 1;
  if (ball.wait <= 0 && ball.novasLeft > 0) {
    clearCircle(game, ball.x, ball.y, ball.stats.radius);
    ball.novasLeft -= 1;
    ball.wait = ball.stats.cooldown;
    if (ball.novasLeft <= 0) ball.retire = ball.stats.cooldown;
  }
  if (ball.retire !== undefined) {
    ball.retire -= 1;
    if (ball.retire <= 0) {
      ball.alive = false;
      return;
    }
  }
  bounceMatter(game, ball, (x, y) => {
    hit(game, x, y, 1, {});
    return "bounce";
  });
}

function stepSeeker(game, ball) {
  steerSeeker(ball, game.world);
  bounceMatter(game, ball, (x, y) => {
    hit(game, x, y, 1, {});
    return "bounce";
  });
}

function stepGlaze(game, ball) {
  bounceMatter(game, ball, (x, y) => {
    markCircle(
      game,
      x,
      y,
      ball.stats.radius,
      ball.stats.duration,
      ball.stats.bonus,
    );
    return "bounce";
  });
}

function stepLance(game, ball) {
  ball.age = (ball.age ?? 0) + 1;
  if (ball.age > ball.stats.duration) {
    ball.alive = false;
    return;
  }
  castRays(game, ball.x, ball.y, ball.angle, ball.stats.width, ball.stats.rays);
  advance(ball, ball.speed, (x, y) => lanceCell(game, x, y));
}

function lanceCell(game, x, y) {
  if (isFixed(x, y)) return "bounce";
  const mat = materialAt(game.world, x, y);
  if (mat === SOLID) return "bounce";
  return "ok";
}

export function mineAt(game, x, y) {
  return hit(game, x, y, 1, { force: true });
}
