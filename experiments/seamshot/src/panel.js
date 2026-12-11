import {
  BALLS,
  raiseCost,
  shotCost,
  trackValue,
  unlockCost,
  MAX_LEVEL,
} from "./catalog.js";
import { SITES, WORLD_PIXELS } from "./constants.js";
import { fixedCount } from "./fixed.js";
import { nextBallId } from "./session.js";

export function panelSignature(game) {
  const levels = BALLS.map((ball) =>
    ball.tracks.map((track) => game.levels[ball.id][track.id]).join("."),
  ).join("|");
  const open = [...game.unlocked].join(",");
  const shards = Object.keys(game.shards).join(",");
  return [
    game.ore,
    game.mined,
    game.selected,
    game.won,
    open,
    shards,
    levels,
    game.world.golden.x,
    game.world.golden.y,
  ].join(":");
}

export function renderPanel(game) {
  const gleam = game.world.golden;
  const distance = Math.hypot(gleam.x - game.cannonX, gleam.y - game.cannonY);
  const next = nextBallId(game);
  return [
    `<header><h1>Seamshot</h1>`,
    `<p class="field">${WORLD_PIXELS.toLocaleString("en-US")} destructible pixels`,
    ` plus ${fixedCount().toLocaleString("en-US")} fixed silhouette pixels.</p></header>`,
    `<p>Dust <strong>${game.ore}</strong> · mined ${game.mined}</p>`,
    `<p>Gleam is ${Math.round(distance)}px from the cannon. Finding it wins.</p>`,
    game.won ? `<p class="win">The golden pixel is yours.</p>` : "",
    `<button type="button" data-act="restart">New run</button>`,
    `<button type="button" data-act="follow">${game.camera.follow ? "Camera follows" : "Camera is free"}</button>`,
    renderUnlock(game, next),
    `<ol class="balls">`,
    BALLS.map((ball) => renderBall(game, ball)).join(""),
    `</ol>`,
    `<p class="help">Click dug pixels to place the launcher. Aim with the pointer, then hold Space or the right button to shoot. 1–0 selects a ball. WASD pans. U unlocks the next ball.</p>`,
  ].join("");
}

function renderUnlock(game, next) {
  if (!next) return `<p>Every ball is unlocked.</p>`;
  const ball = BALLS.find((entry) => entry.id === next);
  const site = SITES.find((entry) => entry.id === next);
  const found = Boolean(game.shards[next]);
  const cost = unlockCost(next);
  const ready = found && game.ore >= cost;
  return [
    `<button type="button" data-act="unlock" ${ready ? "" : "disabled"}>`,
    `Unlock ${ball.name} · ${ball.role} · ${cost} dust`,
    `</button>`,
    `<p>${found ? "Buried pixel found." : `Mine its pixel near x ${site.x}, y ${site.y}.`}</p>`,
  ].join("");
}

function renderBall(game, ball) {
  const open = game.unlocked.has(ball.id);
  const selected = game.selected === ball.id;
  return [
    `<li class="${selected ? "on" : ""}">`,
    `<button type="button" data-act="select" data-ball="${ball.id}" ${open ? "" : "disabled"}>`,
    `${ball.name} · ${ball.role}${open ? ` · ${shotCost(ball.id)} dust` : " · locked"}`,
    `</button>`,
    open
      ? ball.tracks.map((track) => renderTrack(game, ball, track)).join("")
      : "",
    `<p class="detail">${ball.detail}</p>`,
    `</li>`,
  ].join("");
}

function renderTrack(game, ball, track) {
  const level = game.levels[ball.id][track.id];
  const value = trackValue(ball.id, track.id, level);
  const maxed = level >= MAX_LEVEL;
  const cost = maxed ? 0 : raiseCost(ball.id, level);
  const afford = !maxed && game.ore >= cost;
  const shown = Number.isInteger(value) ? String(value) : value.toFixed(2);
  return [
    `<button type="button" data-act="raise" data-ball="${ball.id}" data-track="${track.id}" ${afford ? "" : "disabled"}>`,
    `${track.name} · Lv ${level}/${MAX_LEVEL} · ${shown}`,
    maxed ? " · max" : ` · ${cost} dust`,
    `</button>`,
  ].join("");
}
