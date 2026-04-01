import { COLORS } from '../constants.js';

// Sprites are defined as 2D arrays of color strings (or null for transparent)
// They get rendered at SCALE * zoom size per pixel

export function getHubSprite(factionId) {
  const c = COLORS[factionId];
  const d = c.dark;
  const p = c.primary;
  const l = c.light;
  const w = '#ffffff';
  // 10x10 hub
  return [
    [d, d, d, d, d, d, d, d, d, d],
    [d, p, p, p, p, p, p, p, p, d],
    [d, p, l, l, p, p, l, l, p, d],
    [d, p, l, w, l, l, w, l, p, d],
    [d, p, p, l, p, p, l, p, p, d],
    [d, p, p, p, p, p, p, p, p, d],
    [d, p, l, p, p, p, p, l, p, d],
    [d, p, l, l, l, l, l, l, p, d],
    [d, p, p, p, p, p, p, p, p, d],
    [d, d, d, d, d, d, d, d, d, d],
  ];
}

export function getBarracksSprite(factionId) {
  const c = COLORS[factionId];
  const d = c.dark;
  const p = c.primary;
  const a = COLORS.barracks;
  // 6x6 barracks
  return [
    [d, d, d, d, d, d],
    [d, a, p, p, a, d],
    [d, p, a, a, p, d],
    [d, p, a, a, p, d],
    [d, a, p, p, a, d],
    [d, d, d, d, d, d],
  ];
}

export function getRefinerySprite(factionId) {
  const c = COLORS[factionId];
  const d = c.dark;
  const p = c.primary;
  const r = COLORS.refinery;
  // 5x5 refinery
  return [
    [d, d, d, d, d],
    [d, r, p, r, d],
    [d, p, r, p, d],
    [d, r, p, r, d],
    [d, d, d, d, d],
  ];
}

export function getWorkerSprite(factionId) {
  const c = COLORS[factionId];
  // 2x2
  return [
    [c.primary, c.light],
    [c.light, c.primary],
  ];
}

export function getMinerSprite(factionId) {
  const c = COLORS[factionId];
  const g = COLORS.deposit;
  // 2x2
  return [
    [c.primary, g],
    [g, c.primary],
  ];
}

export function getSoldierSprite(factionId) {
  const c = COLORS[factionId];
  const d = c.dark;
  // 3x3
  return [
    [d, c.primary, d],
    [c.primary, c.light, c.primary],
    [d, c.primary, d],
  ];
}

export function getMedicSprite(factionId) {
  const c = COLORS[factionId];
  const w = '#ffffff';
  // 2x2 with white cross hint
  return [
    [c.primary, w],
    [w, c.primary],
  ];
}

export function getDepositSprite() {
  const y = COLORS.deposit;
  const d = COLORS.depositDark;
  // 3x3
  return [
    [d, y, d],
    [y, y, y],
    [d, y, d],
  ];
}

export function getWallSprite(factionId) {
  const c = COLORS[factionId];
  const w = COLORS.wall;
  // 3x3
  return [
    [w, w, w],
    [w, c.dark, w],
    [w, w, w],
  ];
}

export function getDownedSprite(originalSize) {
  // Grey dimmed version
  const g = COLORS.downed;
  const sprite = [];
  for (let y = 0; y < originalSize; y++) {
    const row = [];
    for (let x = 0; x < originalSize; x++) {
      row.push(g);
    }
    sprite.push(row);
  }
  return sprite;
}

export function getLooseResourceSprite() {
  // 1x1 yellow dot
  return [[COLORS.deposit]];
}

export function getConstructionSprite(size) {
  // Half-transparent outline
  const s = [];
  for (let y = 0; y < size; y++) {
    const row = [];
    for (let x = 0; x < size; x++) {
      if (x === 0 || x === size - 1 || y === 0 || y === size - 1) {
        row.push('#555555');
      } else {
        row.push(null);
      }
    }
    s.push(row);
  }
  return s;
}
