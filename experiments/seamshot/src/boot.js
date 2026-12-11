import { BALLS } from "./catalog.js";
import { WORLD_H, WORLD_W } from "./constants.js";
import { draw, screenToWorld, viewOf } from "./draw.js";
import { panelSignature, renderPanel } from "./panel.js";
import { createSound } from "./sound.js";
import {
  createGame,
  fire,
  step,
  tryRaise,
  tryUnlock,
  nextBallId,
} from "./session.js";

const canvas = globalThis.document.querySelector("#view");
const panel = globalThis.document.querySelector("#panel");
const holder = { game: createGame((Math.random() * 0xffffffff) >>> 0) };
const sound = createSound();
const pointer = { down: false, x: 0, y: 0, over: false };
const keys = new Set();
let signature = "";

function resize() {
  const bounds = canvas.getBoundingClientRect();
  canvas.width = Math.max(320, Math.floor(bounds.width));
  canvas.height = Math.max(240, Math.floor(bounds.height));
}

function worldPointer() {
  return screenToWorld(holder.game, pointer.x, pointer.y);
}

function aim() {
  const game = holder.game;
  if (!pointer.over) {
    game.aimX = game.cannonX;
    game.aimY = game.cannonY + 48;
    return;
  }
  const point = worldPointer();
  game.aimX = point.x;
  game.aimY = point.y;
  game.cannonX = Math.max(8, Math.min(WORLD_W - 8, point.x));
}

function pan() {
  const game = holder.game;
  const view = viewOf(canvas);
  let moved = false;
  if (keys.has("a") || keys.has("arrowleft")) {
    game.camera.x -= 8;
    moved = true;
  }
  if (keys.has("d") || keys.has("arrowright")) {
    game.camera.x += 8;
    moved = true;
  }
  if (keys.has("w") || keys.has("arrowup")) {
    game.camera.y -= 8;
    moved = true;
  }
  if (keys.has("s") || keys.has("arrowdown")) {
    game.camera.y += 8;
    moved = true;
  }
  if (!moved) return;
  game.camera.follow = false;
  game.camera.x = Math.max(0, Math.min(WORLD_W - view.w, game.camera.x));
  game.camera.y = Math.max(0, Math.min(WORLD_H - view.h, game.camera.y));
}

function tryShot() {
  const game = holder.game;
  if (!pointer.down && !keys.has(" ")) return;
  if (game.fireWait > 0 || game.won) return;
  const before = game.mined;
  if (!fire(game, game.selected, game.aimX, game.aimY)) return;
  sound.fire();
  if (game.mined > before) sound.mine();
}

function selectIndex(index) {
  const ball = BALLS[index];
  if (!ball || !holder.game.unlocked.has(ball.id)) return;
  holder.game.selected = ball.id;
}

function onKey(event) {
  const key = event.key.toLowerCase();
  if (event.type === "keydown") keys.add(key);
  else keys.delete(key);
  if (event.type !== "keydown") return;
  if (key >= "1" && key <= "9") selectIndex(Number(key) - 1);
  if (key === "0") selectIndex(9);
  if (key === "u") unlockNext();
  if (key === "f") holder.game.camera.follow = true;
  if (key === "m") sound.toggle();
  if (key === " " || key.startsWith("arrow")) event.preventDefault();
}

function unlockNext() {
  const game = holder.game;
  const next = nextBallId(game);
  if (!next || !tryUnlock(game, next)) return;
  game.selected = next;
  sound.unlock();
}

function onPanelClick(event) {
  const target = event.target.closest("[data-act]");
  if (!target) return;
  const game = holder.game;
  const act = target.dataset.act;
  if (act === "restart") {
    holder.game = createGame((Math.random() * 0xffffffff) >>> 0);
    signature = "";
    return;
  }
  if (act === "follow") {
    game.camera.follow = !game.camera.follow;
    return;
  }
  if (act === "unlock") unlockNext();
  if (act === "select" && target.dataset.ball)
    game.selected = target.dataset.ball;
  if (
    act === "raise" &&
    tryRaise(game, target.dataset.ball, target.dataset.track)
  ) {
    sound.raise();
  }
}

function paintHud() {
  const next = panelSignature(holder.game);
  if (next === signature) return;
  signature = next;
  panel.innerHTML = renderPanel(holder.game);
}

function loop() {
  aim();
  pan();
  tryShot();
  const before = holder.game.mined;
  const won = holder.game.won;
  step(holder.game);
  if (holder.game.mined > before) sound.mine();
  if (!won && holder.game.won) sound.win();
  draw(canvas, holder.game);
  paintHud();
  globalThis.requestAnimationFrame(loop);
}

resize();
globalThis.addEventListener("resize", resize);
canvas.addEventListener("pointerdown", (event) => {
  pointer.down = true;
  pointer.over = true;
  pointer.x = event.offsetX;
  pointer.y = event.offsetY;
});
canvas.addEventListener("pointerup", () => {
  pointer.down = false;
});
canvas.addEventListener("pointerleave", () => {
  pointer.down = false;
  pointer.over = false;
});
canvas.addEventListener("pointermove", (event) => {
  pointer.over = true;
  pointer.x = event.offsetX;
  pointer.y = event.offsetY;
});
globalThis.addEventListener("keydown", onKey);
globalThis.addEventListener("keyup", onKey);
panel.addEventListener("click", onPanelClick);
globalThis.requestAnimationFrame(loop);
