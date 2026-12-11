import assert from "node:assert/strict";
import test from "node:test";

import { BALLS, trackValue } from "../src/catalog.js";
import {
  AIR,
  GOLDEN,
  SITES,
  WORLD_H,
  WORLD_PIXELS,
  WORLD_W,
} from "../src/constants.js";
import { clearCircle, runChain, seedPoison } from "../src/effects.js";
import { fixedCount, isFixed } from "../src/fixed.js";
import { materialAt } from "../src/field.js";
import { previewEnd } from "../src/motion.js";
import {
  createGame,
  fire,
  mineAt,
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

test("destructible field is 100,000,000 and fixed pixels are extra", () => {
  assert.equal(WORLD_W * WORLD_H, 100_000_000);
  assert.equal(WORLD_PIXELS, 100_000_000);
  assert.ok(fixedCount() > 0);
  assert.ok(WORLD_PIXELS + fixedCount() > WORLD_PIXELS);
  for (const site of SITES) assert.equal(isFixed(site.x, site.y), false);
});

test("breakable pixels clear in place and fixed pixels never do", () => {
  const game = createGame(1);
  const right = materialAt(game.world, 101, 40);
  mineAt(game, 100, 40);
  assert.equal(materialAt(game.world, 100, 40), AIR);
  assert.equal(materialAt(game.world, 101, 40), right);

  const covered = materialAt(game.world, 600, 44);
  const neighbor = materialAt(game.world, 630, 44);
  assert.notEqual(covered, AIR);
  assert.equal(isFixed(600, 44), true);
  mineAt(game, 600, 44);
  seedPoison(game, 600, 44, { tick: 8, linger: 20, spread: 2 });
  runChain(game, 600, 44, 2, 6, 2);
  clearCircle(game, 600, 44, 2);
  assert.equal(materialAt(game.world, 600, 44), covered);
  assert.equal(isFixed(600, 44), true);
  assert.equal(game.poisons.length, 0);
  assert.equal(materialAt(game.world, 630, 44), neighbor);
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
  game.cannonX = 500;
  game.cannonY = 16.5;
  assert.equal(fire(game, "tram", 700, 16.5), true);
  const rows = new Set();
  let crossed = false;
  for (let i = 0; i < 40 && game.balls.length > 0; i += 1) {
    for (const ball of game.balls) {
      rows.add(Math.floor(ball.y));
      assert.equal(ball.vy, 0);
      assert.notEqual(ball.vx, 0);
      if (ball.x >= 520) crossed = true;
    }
    step(game);
  }
  assert.deepEqual([...rows], [16]);
  assert.equal(crossed, false);
  assert.equal(game.balls.length, 0);
  assert.equal(isFixed(520, 16), true);
});

test("a vertical straight shot stays on its column", () => {
  const game = createGame(1);
  game.cannonX = 200.2;
  game.cannonY = 10;
  fire(game, "tram", 204, 90);
  const cols = new Set();
  for (let i = 0; i < 30; i += 1) {
    for (const ball of game.balls) {
      cols.add(Math.floor(ball.x));
      assert.equal(ball.vx, 0);
    }
    step(game);
  }
  assert.deepEqual([...cols], [200]);
});

test("the other nine balls launch at the aim angle and bounce off fixed pixels", () => {
  const game = createGame(2);
  unlockAll(game);
  game.cannonX = 200;
  game.cannonY = 12;
  for (const ball of BALLS) {
    if (ball.id === "tram") continue;
    game.balls = [];
    assert.equal(fire(game, ball.id, 250, 36), true);
    const shot = game.balls[0];
    assert.notEqual(shot.vx, 0);
    assert.notEqual(shot.vy, 0);
  }
  game.balls = [];
  const maul = spawnDirected(game, "maul", 508, 16.5, 2.2, 0.55);
  let bounced = false;
  for (let i = 0; i < 20; i += 1) {
    step(game);
    if (maul.vx < 0 && maul.vy > 0) bounced = true;
  }
  assert.equal(bounced, true);
  assert.notEqual(maul.vx, 0);
  assert.notEqual(maul.vy, 0);
  assert.equal(isFixed(520, 16), true);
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
