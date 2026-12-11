import { snapshot } from "./catalog.js";
import { AIR, GOLDEN, SOLID, UPGRADE, WORLD_H, WORLD_W } from "./constants.js";
import { isFixed } from "./fixed.js";
import { materialAt } from "./field.js";
import { laneOffset, previewEnd, snapAxis } from "./motion.js";

const ZOOM = 3;
const COLOR = {
  dug: [52, 92, 76],
  dugAlt: [40, 74, 62],
  [1]: [244, 186, 210],
  [2]: [196, 170, 232],
  [3]: [166, 204, 236],
  [SOLID]: [154, 168, 214],
  [UPGRADE]: [166, 226, 196],
  [GOLDEN]: [255, 214, 156],
  fixed: [236, 226, 250],
};

const BALL_COLOR = {
  tram: "#ffe7a8",
  maul: "#ffb4c4",
  mildew: "#b6ebc4",
  skip: "#a8d8f4",
  cleave: "#d8b4f4",
  auger: "#b7e4dc",
  flare: "#ffb8dc",
  lodestar: "#ffe0a4",
  lacquer: "#c8f0e4",
  lance: "#c4ccf8",
};

let pixels = null;
let buffer = null;

export function viewOf(canvas) {
  return {
    zoom: ZOOM,
    w: Math.max(40, Math.floor(canvas.width / ZOOM)),
    h: Math.max(40, Math.floor(canvas.height / ZOOM)),
  };
}

export function screenToWorld(game, sx, sy) {
  return {
    x: game.camera.x + sx / ZOOM,
    y: game.camera.y + sy / ZOOM,
  };
}

export function frameCamera(game, viewW, viewH) {
  if (!game.camera.follow) {
    clampCamera(game, viewW, viewH);
    return;
  }
  let focusX = game.cannonX;
  let focusY = game.cannonY;
  if (game.balls.length > 0) {
    let sumX = 0;
    let sumY = 0;
    for (const ball of game.balls) {
      sumX += ball.x;
      sumY += ball.y;
    }
    focusX = sumX / game.balls.length;
    focusY = sumY / game.balls.length;
  }
  const targetX = focusX - viewW / 2;
  const targetY = focusY - viewH / 2;
  if (game.balls.length === 0) {
    game.camera.x = targetX;
    game.camera.y = targetY;
  } else {
    game.camera.x += (targetX - game.camera.x) * 0.14;
    game.camera.y += (targetY - game.camera.y) * 0.14;
  }
  clampCamera(game, viewW, viewH);
}

function clampCamera(game, viewW, viewH) {
  const maxX = Math.max(0, WORLD_W - viewW);
  const maxY = Math.max(0, WORLD_H - viewH);
  game.camera.x = Math.max(0, Math.min(maxX, game.camera.x));
  game.camera.y = Math.max(0, Math.min(maxY, game.camera.y));
}

function ensureBuffer(w, h) {
  if (buffer && buffer.width === w && buffer.height === h) return;
  buffer = globalThis.document.createElement("canvas");
  buffer.width = w;
  buffer.height = h;
  pixels = buffer.getContext("2d").createImageData(w, h);
}

export function draw(canvas, game) {
  const ctx = canvas.getContext("2d");
  const view = viewOf(canvas);
  frameCamera(game, view.w, view.h);
  paintField(ctx, game, view);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(
    ZOOM,
    0,
    0,
    ZOOM,
    -game.camera.x * ZOOM,
    -game.camera.y * ZOOM,
  );
  drawPreview(ctx, game);
  drawCannon(ctx, game);
  for (const ball of game.balls) drawBall(ctx, ball);
  ctx.restore();
}

function paintField(ctx, game, view) {
  ensureBuffer(view.w, view.h);
  const data = pixels.data;
  const originX = Math.floor(game.camera.x);
  const originY = Math.floor(game.camera.y);
  let write = 0;
  for (let y = 0; y < view.h; y += 1) {
    for (let x = 0; x < view.w; x += 1) {
      const color = cellColor(game, originX + x, originY + y);
      data[write] = color[0];
      data[write + 1] = color[1];
      data[write + 2] = color[2];
      data[write + 3] = 255;
      write += 4;
    }
  }
  buffer.getContext("2d").putImageData(pixels, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(ZOOM, 0, 0, ZOOM, 0, 0);
  ctx.drawImage(buffer, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function cellColor(game, x, y) {
  if (isFixed(x, y)) return tint(game, x, y, COLOR.fixed);
  const mat = materialAt(game.world, x, y);
  if (mat === AIR) return dugColor(x, y);
  return tint(game, x, y, COLOR[mat] ?? COLOR.dug);
}

function dugColor(x, y) {
  return (x + y) % 2 === 0 ? COLOR.dug : COLOR.dugAlt;
}

function tint(game, x, y, color) {
  const marked = game.marks.has(`${x},${y}`);
  const poisoned = game.poisonKeys.has(`${x},${y}`);
  if (!marked && !poisoned) return color;
  const next = [color[0], color[1], color[2]];
  if (poisoned) next[1] = Math.min(255, next[1] + 50);
  if (marked) {
    next[0] = Math.min(255, next[0] + 40);
    next[2] = Math.min(255, next[2] + 30);
  }
  return next;
}

function drawPreview(ctx, game) {
  const straight = game.selected === "tram";
  ctx.lineWidth = 0.6;
  ctx.strokeStyle = straight
    ? "rgba(255, 196, 220, 0.95)"
    : "rgba(186, 214, 255, 0.9)";
  const count = straight ? 1 + (game.levels.tram.extra ?? 0) : 1;
  const aimX = game.aimX ?? game.cannonX;
  const aimY = game.aimY ?? game.cannonY + 40;
  const axis = snapAxis(aimX - game.cannonX, aimY - game.cannonY);
  for (let i = 0; i < count; i += 1) {
    const start = previewStart(game, straight, axis, i);
    const end = straight
      ? { x: start.x + axis.x * 8000, y: start.y + axis.y * 8000 }
      : previewEnd(start.x, start.y, aimX, aimY, false);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  }
}

function previewStart(game, straight, axis, index) {
  if (!straight) return { x: game.cannonX, y: game.cannonY };
  const offset = laneOffset(index) * 4;
  const horizontal = axis.y === 0;
  return {
    x: game.cannonX + (horizontal ? 0 : offset),
    y: game.cannonY + (horizontal ? offset : 0),
  };
}

function drawCannon(ctx, game) {
  ctx.fillStyle = "#f4c4dc";
  ctx.fillRect(game.cannonX - 4, game.cannonY - 3, 8, 6);
}

function drawBall(ctx, ball) {
  ctx.fillStyle = BALL_COLOR[ball.kind] ?? "#ffffff";
  const radius = ball.generation > 0 ? 1.1 : 1.7;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function aimStats(game) {
  return snapshot(game.selected, game.levels);
}
