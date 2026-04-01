import { GRID_CELL_SIZE } from '../constants.js';

export function createSpatialGrid(mapWidth, mapHeight) {
  const cellSize = GRID_CELL_SIZE;
  const cols = Math.ceil(mapWidth / cellSize);
  const rows = Math.ceil(mapHeight / cellSize);
  const cells = new Array(cols * rows);
  for (let i = 0; i < cells.length; i++) {
    cells[i] = new Set();
  }
  return { cellSize, cols, rows, cells };
}

function cellKey(grid, cx, cy) {
  return cy * grid.cols + cx;
}

export function clearGrid(grid) {
  for (const cell of grid.cells) cell.clear();
}

export function insertEntity(grid, entityId, x, y) {
  const cx = Math.floor(x / grid.cellSize);
  const cy = Math.floor(y / grid.cellSize);
  if (cx < 0 || cx >= grid.cols || cy < 0 || cy >= grid.rows) return;
  grid.cells[cellKey(grid, cx, cy)].add(entityId);
}

export function queryRadius(grid, x, y, radius) {
  const results = [];
  const minCx = Math.max(0, Math.floor((x - radius) / grid.cellSize));
  const maxCx = Math.min(grid.cols - 1, Math.floor((x + radius) / grid.cellSize));
  const minCy = Math.max(0, Math.floor((y - radius) / grid.cellSize));
  const maxCy = Math.min(grid.rows - 1, Math.floor((y + radius) / grid.cellSize));
  const r2 = radius * radius;
  for (let cy = minCy; cy <= maxCy; cy++) {
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (const id of grid.cells[cellKey(grid, cx, cy)]) {
        results.push(id);
      }
    }
  }
  return results;
}

export function queryRect(grid, x1, y1, x2, y2) {
  const results = [];
  const minCx = Math.max(0, Math.floor(x1 / grid.cellSize));
  const maxCx = Math.min(grid.cols - 1, Math.floor(x2 / grid.cellSize));
  const minCy = Math.max(0, Math.floor(y1 / grid.cellSize));
  const maxCy = Math.min(grid.rows - 1, Math.floor(y2 / grid.cellSize));
  for (let cy = minCy; cy <= maxCy; cy++) {
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (const id of grid.cells[cellKey(grid, cx, cy)]) {
        results.push(id);
      }
    }
  }
  return results;
}
