import { inside } from "./field.js";

export function aimVector(dx, dy) {
  const len = Math.hypot(dx, dy);
  if (len < 0.001) return { x: 0, y: 1 };
  return { x: dx / len, y: dy / len };
}

/** Tram only. Other balls keep the aim angle. */
export function snapAxis(dx, dy) {
  if (Math.abs(dx) >= Math.abs(dy)) {
    return { x: Math.sign(dx) || 1, y: 0 };
  }
  return { x: 0, y: Math.sign(dy) || 1 };
}

export function isAxisLocked(vx, vy) {
  return vx === 0 || vy === 0;
}

function bounceBack(ball, prevX, prevY, flipX, flipY) {
  if (flipX) ball.vx *= -1;
  if (flipY) ball.vy *= -1;
  if (!flipX && !flipY) {
    ball.vx *= -1;
    ball.vy *= -1;
  }
  ball.x = prevX;
  ball.y = prevY;
  ball.angle = Math.atan2(ball.vy, ball.vx);
}

function finishVisit(ball, code, prevX, prevY, flipX, flipY) {
  if (code === "block" || code === "stop" || !ball.alive) {
    if (code === "block") {
      ball.x = prevX;
      ball.y = prevY;
    }
    ball.alive = false;
    return true;
  }
  if (code === "bounce") {
    bounceBack(ball, prevX, prevY, flipX, flipY);
    return true;
  }
  return false;
}

export function laneOffset(index) {
  if (index === 0) return 0;
  const mag = Math.ceil(index / 2);
  return index % 2 === 1 ? mag : -mag;
}

/** Straight preview is one axis. Every other preview follows the aim angle. */
export function previewEnd(x, y, aimX, aimY, straight) {
  if (!straight) {
    const vec = aimVector(aimX - x, aimY - y);
    return { x: x + vec.x * 480, y: y + vec.y * 480 };
  }
  const axis = snapAxis(aimX - x, aimY - y);
  return { x: x + axis.x * 8000, y: y + axis.y * 8000 };
}

/**
 * Step along velocity. `visit(cellX, cellY, prevX, prevY)` returns
 * "ok", "bounce", or "stop". Pixels are not relocated here.
 */
export function advance(ball, distance, visit) {
  const len = Math.hypot(ball.vx, ball.vy);
  if (!ball.alive || len === 0 || distance <= 0) return;
  const ux = ball.vx / len;
  const uy = ball.vy / len;
  const steps = Math.max(1, Math.ceil(distance / 0.2));
  const step = distance / steps;
  for (let i = 0; i < steps; i += 1) {
    if (!ball.alive) return;
    const prevX = ball.x;
    const prevY = ball.y;
    ball.x += ux * step;
    ball.y += uy * step;
    if (!inside(Math.floor(ball.x), Math.floor(ball.y))) {
      ball.alive = false;
      return;
    }
    const cx = Math.floor(ball.x);
    const cy = Math.floor(ball.y);
    const px = Math.floor(prevX);
    const py = Math.floor(prevY);
    if (cx !== px && cy !== py) {
      const side = visit(cx, py, prevX, prevY);
      const ended = finishVisit(ball, side, prevX, prevY, true, false);
      if (ended) return;
    }
    const hit = visit(cx, cy, prevX, prevY);
    const ended = finishVisit(ball, hit, prevX, prevY, cx !== px, cy !== py);
    if (ended) return;
  }
}

export function widthOffsets(width) {
  const count = Math.max(1, width | 0);
  const start = -Math.floor((count - 1) / 2);
  const offsets = [];
  for (let i = 0; i < count; i += 1) offsets.push(start + i);
  return offsets;
}

export function forCircle(cx, cy, radius, fn) {
  const r = Math.max(0, Math.floor(radius));
  const limit = r * r;
  for (let y = -r; y <= r; y += 1) {
    for (let x = -r; x <= r; x += 1) {
      if (x * x + y * y <= limit) fn(cx + x, cy + y);
    }
  }
}

export function nearestMineable(world, x, y, range, blocked, isMineable) {
  let best = null;
  let bestDist = Infinity;
  const r = Math.floor(range);
  for (let dy = -r; dy <= r; dy += 1) {
    for (let dx = -r; dx <= r; dx += 1) {
      if (dx === 0 && dy === 0) continue;
      const dist = Math.hypot(dx, dy);
      if (dist > range || dist >= bestDist) continue;
      const cx = x + dx;
      const cy = y + dy;
      if (blocked.has(`${cx},${cy}`)) continue;
      if (!isMineable(world, cx, cy)) continue;
      bestDist = dist;
      best = { x: cx, y: cy };
    }
  }
  return best;
}

export function walkRay(x, y, angle, length, visit) {
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  let cx = Math.floor(x);
  let cy = Math.floor(y);
  if (visit(cx, cy) === false) return;
  for (let step = 1; step <= length; step += 1) {
    const nx = Math.floor(x + ux * step);
    const ny = Math.floor(y + uy * step);
    if (nx === cx && ny === cy) continue;
    if (nx !== cx && ny !== cy) {
      if (visit(nx, cy) === false) return;
      if (visit(cx, ny) === false) return;
    }
    if (visit(nx, ny) === false) return;
    cx = nx;
    cy = ny;
  }
}
