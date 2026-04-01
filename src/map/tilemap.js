import { MAP_WIDTH, MAP_HEIGHT, INITIAL_DEPOSITS, DEPOSIT_MIN, DEPOSIT_MAX, HUB_MARGIN } from '../constants.js';

// Tile types
export const TILE_GROUND = 0;
export const TILE_WALL = 1;

export function createTilemap(width, height) {
  const tiles = new Uint8Array(width * height);
  // All ground by default
  tiles.fill(TILE_GROUND);
  return { width, height, tiles };
}

export function getTile(tilemap, x, y) {
  if (x < 0 || x >= tilemap.width || y < 0 || y >= tilemap.height) return TILE_WALL;
  return tilemap.tiles[y * tilemap.width + x];
}

export function setTile(tilemap, x, y, type) {
  if (x < 0 || x >= tilemap.width || y < 0 || y >= tilemap.height) return;
  tilemap.tiles[y * tilemap.width + x] = type;
}

export function isPassable(tilemap, x, y) {
  return getTile(tilemap, Math.floor(x), Math.floor(y)) !== TILE_WALL;
}

export function getRandomDepositPositions(mapWidth, mapHeight, count) {
  const positions = [];
  const margin = HUB_MARGIN + 10;
  for (let i = 0; i < count; i++) {
    const x = margin + Math.random() * (mapWidth - margin * 2);
    const y = margin + Math.random() * (mapHeight - margin * 2);
    positions.push({ x: Math.floor(x), y: Math.floor(y) });
  }
  return positions;
}

export function randomDepositAmount() {
  return DEPOSIT_MIN + Math.floor(Math.random() * (DEPOSIT_MAX - DEPOSIT_MIN));
}
