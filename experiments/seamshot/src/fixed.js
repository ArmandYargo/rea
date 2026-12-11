import { WORLD_W } from "./constants.js";

/**
 * Fixed silhouettes. These pixels are not part of the 100,000,000
 * destructible field. They never move and never break.
 * Shapes are original placeholders: a sky gate, an anvil, a bell,
 * an hourglass totem, a stepped hook, and a three-notch crown.
 */

function key(x, y) {
  return x + y * WORLD_W;
}

function plot(into, x, y) {
  into.add(key(x, y));
}

function fillRect(into, x, y, w, h) {
  for (let dy = 0; dy < h; dy += 1) {
    for (let dx = 0; dx < w; dx += 1) plot(into, x + dx, y + dy);
  }
}

function frame(into, x, y, w, h, thick) {
  fillRect(into, x, y, w, thick);
  fillRect(into, x, y + h - thick, w, thick);
  fillRect(into, x, y, thick, h);
  fillRect(into, x + w - thick, y, thick, h);
}

function anvil(into, x, y) {
  fillRect(into, x, y, 26, 3);
  fillRect(into, x + 8, y + 3, 10, 8);
  fillRect(into, x + 3, y + 11, 20, 3);
}

function bell(into, x, y, radius) {
  for (let dy = 0; dy <= radius; dy += 1) {
    const half = Math.round(Math.sqrt(radius * radius - dy * dy));
    for (let dx = -half; dx <= half; dx += 1) plot(into, x + dx, y + dy);
  }
  fillRect(into, x - 2, y + radius + 1, 5, 2);
}

function hourglass(into, x, y) {
  for (let row = 0; row < 11; row += 1) {
    const inset = row < 6 ? row : 10 - row;
    const span = 11 - inset * 2;
    fillRect(into, x + inset, y + row, span, 1);
  }
}

function hook(into, x, y) {
  fillRect(into, x, y, 14, 2);
  fillRect(into, x + 12, y, 2, 16);
  fillRect(into, x + 4, y + 14, 10, 2);
  fillRect(into, x + 4, y + 8, 2, 8);
}

function crown(into, x, y) {
  fillRect(into, x, y + 8, 28, 3);
  fillRect(into, x + 2, y, 4, 8);
  fillRect(into, x + 12, y + 2, 4, 6);
  fillRect(into, x + 22, y, 4, 8);
}

function buildFixed() {
  const into = new Set();
  frame(into, 520, 8, 32, 20, 2);
  anvil(into, 600, 44);
  bell(into, 180, 132, 11);
  hourglass(into, 1040, 560);
  hook(into, 2680, 1540);
  crown(into, 6280, 4088);
  return into;
}

export const FIXED = buildFixed();

export const SKY_GATE = { x: 520, y: 8, w: 32, h: 20 };

export function fixedCount() {
  return FIXED.size;
}

export function isFixed(x, y) {
  const cellX = Math.floor(x);
  const cellY = Math.floor(y);
  return FIXED.has(key(cellX, cellY));
}
