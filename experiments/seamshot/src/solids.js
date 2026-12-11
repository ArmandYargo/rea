/** Hand-authored solid objects buried in the field. */

export const SOLID_OBJECTS = [
  { kind: "arch", x: 70, y: 78, w: 54, h: 36 },
  { kind: "vault", x: 760, y: 96, w: 42, h: 28 },
  { kind: "ring", x: 210, y: 168, r: 18 },
  { kind: "chevron", x: 330, y: 250, w: 28, h: 28 },
  { kind: "pillar", x: 860, y: 420, w: 12, h: 80 },
  { kind: "vault", x: 2500, y: 980, w: 90, h: 54 },
  { kind: "ring", x: 5100, y: 2300, r: 48 },
  { kind: "arch", x: 8200, y: 5400, w: 140, h: 80 },
];

function inBox(obj, x, y) {
  return x >= obj.x && y >= obj.y && x < obj.x + obj.w && y < obj.y + obj.h;
}

function coversArch(obj, x, y) {
  if (!inBox(obj, x, y)) return false;
  const left = x < obj.x + 2;
  const right = x >= obj.x + obj.w - 2;
  const top = y < obj.y + 2;
  const bottom = y >= obj.y + obj.h - 2;
  return left || right || top || bottom;
}

function coversRing(obj, x, y) {
  const distance = Math.hypot(x - obj.x, y - obj.y);
  return distance <= obj.r && distance >= obj.r - 2.2;
}

function coversChevron(obj, x, y) {
  if (!inBox(obj, x, y)) return false;
  const localX = x - obj.x;
  const localY = y - obj.y;
  const down = Math.abs(localY - localX) <= 1;
  const up = Math.abs(localY - (obj.w - 1 - localX)) <= 1;
  return down || up;
}

export function coversObject(obj, x, y) {
  if (obj.kind === "arch") return coversArch(obj, x, y);
  if (obj.kind === "ring") return coversRing(obj, x, y);
  if (obj.kind === "chevron") return coversChevron(obj, x, y);
  return inBox(obj, x, y);
}

export function objectCovers(x, y) {
  for (const obj of SOLID_OBJECTS) {
    if (coversObject(obj, x, y)) return true;
  }
  return false;
}

export function objectsTouching(x, y, w, h) {
  const hits = [];
  for (const obj of SOLID_OBJECTS) {
    const left = obj.kind === "ring" ? obj.x - obj.r : obj.x;
    const top = obj.kind === "ring" ? obj.y - obj.r : obj.y;
    const right = obj.kind === "ring" ? obj.x + obj.r : obj.x + obj.w;
    const bottom = obj.kind === "ring" ? obj.y + obj.r : obj.y + obj.h;
    const overlaps = right >= x && left < x + w && bottom >= y && top < y + h;
    if (overlaps) hits.push(obj);
  }
  return hits;
}
