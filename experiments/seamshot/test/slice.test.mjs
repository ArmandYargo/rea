import assert from "node:assert/strict";
import test from "node:test";

import { BALLS, trackValue } from "../src/catalog.js";
import {
  AIR,
  CENTER_X,
  CENTER_Y,
  GOLDEN,
  GRID_PIXELS,
  SITES,
  WORLD_H,
  WORLD_PIXELS,
  WORLD_W,
} from "../src/constants.js";
import { clearCircle, runChain, seedPoison } from "../src/effects.js";
import { LANE_BLOCK, LANE_BLOCK_V, fixedCount, isFixed } from "../src/fixed.js";
import { materialAt } from "../src/field.js";
import { previewEnd } from "../src/motion.js";
import {
  createGame,
  fire,
  mineAt,
  placeLauncher,
  spawnDirected,
  step,
  tryRaise,
  tryUnlock,
} from "../src/session.js";

function unlockAll(game) {
  game.ore = 1_000_000;
  for (const ball of BALLS) {
    if (game.unlocked.has(ball.id)) continue;
    game.shards[ball.id] = true;
    assert.equal(tryUnlock(game, ball.id), true);
  }
}

test("the grid is 10010 squared with 100,000,000 destructible pixels", () => {
  assert.equal(WORLD_W, 10010);
  assert.equal(WORLD_H, 10010);
  assert.equal(WORLD_W * WORLD_H, GRID_PIXELS);
  assert.equal(WORLD_PIXELS, 100_000_000);
  assert.equal(fixedCount(), GRID_PIXELS - WORLD_PIXELS);
  assert.equal(fixedCount(), 200_100);
  for (const site of SITES) assert.equal(isFixed(site.x, site.y), false);
});

test("breakable pixels clear in place and fixed pixels never do", () => {
  const game = createGame(1);
  const right = materialAt(game.world, 4963, 5005);
  mineAt(game, 4962, 5005);
  assert.equal(materialAt(game.world, 4962, 5005), AIR);
  assert.equal(materialAt(game.world, 4963, 5005), right);

  const covered = materialAt(game.world, LANE_BLOCK.x, LANE_BLOCK.y);
  const neighbor = materialAt(game.world, 5010, 5005);
  assert.notEqual(covered, AIR);
  assert.equal(isFixed(LANE_BLOCK.x, LANE_BLOCK.y), true);
  mineAt(game, LANE_BLOCK.x, LANE_BLOCK.y);
  seedPoison(game, LANE_BLOCK.x, LANE_BLOCK.y, {
    tick: 8,
    linger: 20,
    spread: 2,
  });
  runChain(game, LANE_BLOCK.x, LANE_BLOCK.y, 2, 6, 2);
  clearCircle(game, LANE_BLOCK.x, LANE_BLOCK.y, 2);
  assert.equal(materialAt(game.world, LANE_BLOCK.x, LANE_BLOCK.y), covered);
  assert.equal(isFixed(LANE_BLOCK.x, LANE_BLOCK.y), true);
  assert.equal(game.poisons.length, 0);
  assert.equal(materialAt(game.world, 5010, 5005), neighbor);
});

test("straight preview is axial and other previews follow the aim", () => {
  const horizontal = previewEnd(10, 16, 40, 20, true);
  assert.equal(horizontal.y, 16);
  assert.ok(horizontal.x > 10);
  const vertical = previewEnd(10, 16, 12, 80, true);
  assert.equal(vertical.x, 10);
  assert.ok(vertical.y > 16);
  const angled = previewEnd(10, 16, 40, 50, false);
  assert.notEqual(angled.x, 10);
  assert.notEqual(angled.y, 16);
});

test("a horizontal straight shot stays on its row and stops at a fixed pixel", () => {
  const game = createGame(1);
  game.cannonX = 5010.5;
  game.cannonY = LANE_BLOCK.y + 0.5;
  assert.equal(fire(game, "tram", 5200, LANE_BLOCK.y + 0.5), true);
  const rows = new Set();
  let crossed = false;
  for (let i = 0; i < 40 && game.balls.length > 0; i += 1) {
    for (const ball of game.balls) {
      rows.add(Math.floor(ball.y));
      assert.equal(ball.vy, 0);
      assert.notEqual(ball.vx, 0);
      if (ball.x >= LANE_BLOCK.x) crossed = true;
    }
    step(game);
  }
  assert.deepEqual([...rows], [LANE_BLOCK.y]);
  assert.equal(crossed, false);
  assert.equal(game.balls.length, 0);
  assert.equal(isFixed(LANE_BLOCK.x, LANE_BLOCK.y), true);
});

test("a vertical straight shot stays on its column", () => {
  const game = createGame(1);
  game.cannonX = LANE_BLOCK_V.x + 0.5;
  game.cannonY = 5008.5;
  fire(game, "tram", LANE_BLOCK_V.x + 0.5, 5200);
  const cols = new Set();
  let crossed = false;
  for (let i = 0; i < 40 && game.balls.length > 0; i += 1) {
    for (const ball of game.balls) {
      cols.add(Math.floor(ball.x));
      assert.equal(ball.vx, 0);
      if (ball.y >= LANE_BLOCK_V.y) crossed = true;
    }
    step(game);
  }
  assert.deepEqual([...cols], [LANE_BLOCK_V.x]);
  assert.equal(crossed, false);
});

test("the other nine balls launch at the aim angle and bounce off fixed pixels", () => {
  const game = createGame(2);
  unlockAll(game);
  for (const ball of BALLS) {
    if (ball.id === "tram") continue;
    game.balls = [];
    assert.equal(
      fire(game, ball.id, game.cannonX + 28, game.cannonY + 16),
      true,
    );
    const shot = game.balls[0];
    assert.notEqual(shot.vx, 0);
    assert.notEqual(shot.vy, 0);
  }
  game.balls = [];
  const maul = spawnDirected(game, "maul", 5012, 5005.2, 2.4, 0.35);
  let bounced = false;
  for (let i = 0; i < 20; i += 1) {
    step(game);
    if (maul.vx < 0 && maul.vy > 0) bounced = true;
  }
  assert.equal(bounced, true);
  assert.notEqual(maul.vx, 0);
  assert.notEqual(maul.vy, 0);
  assert.equal(isFixed(LANE_BLOCK.x, LANE_BLOCK.y), true);
});

test("the launcher starts at the center and only sits on destroyed pixels", () => {
  const game = createGame(1);
  assert.equal(Math.floor(game.cannonX), CENTER_X);
  assert.equal(Math.floor(game.cannonY), CENTER_Y);
  assert.equal(materialAt(game.world, CENTER_X, CENTER_Y), AIR);
  assert.equal(placeLauncher(game, 5000, 5000), true);
  assert.equal(Math.floor(game.cannonX), 5000);
  assert.equal(placeLauncher(game, LANE_BLOCK.x, LANE_BLOCK.y), false);
  assert.equal(placeLauncher(game, 4962, 5005), false);
  mineAt(game, 4962, 5005);
  assert.equal(placeLauncher(game, 4962, 5005), true);
  assert.equal(Math.floor(game.cannonX), 4962);
});

test("each ball has three tracks and exactly ten purchased levels", () => {
  const game = createGame(1);
  game.ore = 1_000_000;
  assert.equal(BALLS.length, 10);
  for (const ball of BALLS) {
    assert.equal(ball.tracks.length, 3);
    for (const track of ball.tracks) {
      const base = trackValue(ball.id, track.id, 0);
      const top = trackValue(ball.id, track.id, 10);
      if (ball.id === "flare" && track.id === "cooldown") assert.ok(top < base);
      else assert.ok(top > base);
    }
  }
  assert.equal(tryRaise(game, "maul", "radius"), false);
  assert.equal(tryRaise(game, "tram", "speed"), true);
  assert.equal(game.levels.tram.speed, 1);
  assert.equal(game.levels.tram.pierce, 0);
  assert.equal(game.levels.tram.extra, 0);
  for (let i = 0; i < 9; i += 1)
    assert.equal(tryRaise(game, "tram", "speed"), true);
  assert.equal(game.levels.tram.speed, 10);
  assert.equal(tryRaise(game, "tram", "speed"), false);
  assert.ok(game.ore < 1_000_000);
});

test("balls unlock in order after a buried pixel and spent dust", () => {
  const game = createGame(1);
  game.ore = 1_000;
  assert.equal(tryUnlock(game, "maul"), false);
  assert.equal(fire(game, "maul", 10, 10), false);
  game.shards.maul = true;
  assert.equal(tryUnlock(game, "mildew"), false);
  assert.equal(tryUnlock(game, "maul"), true);
  game.ore = 0;
  assert.equal(fire(game, "tram", 10, 40), false);
});

test("the golden pixel is one randomized win inside the opening", () => {
  const first = createGame(4);
  const again = createGame(4);
  const other = createGame(9);
  assert.deepEqual(first.world.golden, again.world.golden);
  assert.notDeepEqual(first.world.golden, other.world.golden);
  const { x, y } = first.world.golden;
  const beside = materialAt(first.world, x + 1, y);
  assert.equal(materialAt(first.world, x, y), GOLDEN);
  mineAt(first, x, y);
  assert.equal(first.won, true);
  assert.equal(materialAt(first.world, x, y), AIR);
  assert.equal(materialAt(first.world, x + 1, y), beside);
});
