import { SCALE, COLORS } from '../constants.js';
import { getVisibleBounds, worldToScreen } from './camera.js';
import { getComponent, hasComponent, query } from '../core/entity.js';
import { getTile, TILE_GROUND, TILE_WALL } from '../map/tilemap.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx.imageSmoothingEnabled = false;
  }
  resize();
  window.addEventListener('resize', resize);

  return { canvas, ctx, resize };
}

export function render(renderer, world, camera, alpha) {
  const { ctx, canvas } = renderer;
  const pixelSize = SCALE * camera.zoom;

  // Clear
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const bounds = getVisibleBounds(camera);

  // Draw terrain
  drawTerrain(ctx, world, camera, bounds, pixelSize);

  // Draw territory overlay
  drawTerritory(ctx, world, camera, bounds, pixelSize);

  // Draw entities sorted by render layer then y position
  drawEntities(ctx, world, camera, bounds, pixelSize, alpha);

  // Draw selection highlight
  if (world.selectedEntity !== null && world.entities.has(world.selectedEntity)) {
    drawSelection(ctx, world, camera, world.selectedEntity, pixelSize);
  }

  // Draw minimap
  drawMinimap(ctx, world, camera, canvas);
}

function drawTerrain(ctx, world, camera, bounds, pixelSize) {
  if (!world.tilemap) return;

  const startX = Math.max(0, Math.floor(bounds.x1));
  const startY = Math.max(0, Math.floor(bounds.y1));
  const endX = Math.min(world.tilemap.width - 1, Math.ceil(bounds.x2));
  const endY = Math.min(world.tilemap.height - 1, Math.ceil(bounds.y2));

  for (let ty = startY; ty <= endY; ty++) {
    for (let tx = startX; tx <= endX; tx++) {
      const tile = getTile(world.tilemap, tx, ty);
      const screen = worldToScreen(camera, tx, ty);

      if (tile === TILE_WALL) {
        ctx.fillStyle = COLORS.wall;
      } else {
        // Checkerboard pattern for ground
        ctx.fillStyle = (tx + ty) % 2 === 0 ? COLORS.ground : COLORS.groundAlt;
      }
      ctx.fillRect(
        Math.floor(screen.x),
        Math.floor(screen.y),
        Math.ceil(pixelSize) + 1,
        Math.ceil(pixelSize) + 1
      );
    }
  }
}

function drawTerritory(ctx, world, camera, bounds, pixelSize) {
  if (!world.territoryMap) return;

  const startX = Math.max(0, Math.floor(bounds.x1));
  const startY = Math.max(0, Math.floor(bounds.y1));
  const endX = Math.min(world.mapWidth - 1, Math.ceil(bounds.x2));
  const endY = Math.min(world.mapHeight - 1, Math.ceil(bounds.y2));

  for (let ty = startY; ty <= endY; ty++) {
    for (let tx = startX; tx <= endX; tx++) {
      const idx = ty * world.mapWidth + tx;
      const territory = world.territoryMap[idx];
      if (territory === 0) continue;

      const screen = worldToScreen(camera, tx, ty);
      if (territory & 1) { // blue
        ctx.fillStyle = COLORS.blue.territory + '0.12)';
        ctx.fillRect(Math.floor(screen.x), Math.floor(screen.y), Math.ceil(pixelSize) + 1, Math.ceil(pixelSize) + 1);
      }
      if (territory & 2) { // red
        ctx.fillStyle = COLORS.red.territory + '0.12)';
        ctx.fillRect(Math.floor(screen.x), Math.floor(screen.y), Math.ceil(pixelSize) + 1, Math.ceil(pixelSize) + 1);
      }
    }
  }
}

function drawEntities(ctx, world, camera, bounds, pixelSize, alpha) {
  const renderables = query(world, 'position', 'render');

  // Sort by zIndex then y
  const sorted = renderables
    .map(id => {
      const pos = getComponent(world, id, 'position');
      const ren = getComponent(world, id, 'render');
      return { id, pos, ren };
    })
    .filter(e => {
      const size = Math.max(e.ren.width, e.ren.height);
      return e.pos.x + size >= bounds.x1 && e.pos.x <= bounds.x2 &&
             e.pos.y + size >= bounds.y1 && e.pos.y <= bounds.y2;
    })
    .sort((a, b) => {
      if (a.ren.zIndex !== b.ren.zIndex) return a.ren.zIndex - b.ren.zIndex;
      return a.pos.y - b.pos.y;
    });

  for (const { id, pos, ren } of sorted) {
    // Interpolate position
    const x = pos.prevX + (pos.x - pos.prevX) * alpha;
    const y = pos.prevY + (pos.y - pos.prevY) * alpha;

    const screen = worldToScreen(camera, x, y);
    const sprite = ren.sprite;

    if (!sprite) continue;

    // Check for downed state - flash effect
    const downed = getComponent(world, id, 'downed');
    const isDowned = !!downed;
    if (isDowned && Math.floor(world.time * 3) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    // Draw sprite pixel by pixel
    for (let sy = 0; sy < sprite.length; sy++) {
      for (let sx = 0; sx < sprite[sy].length; sx++) {
        const color = sprite[sy][sx];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(
          Math.floor(screen.x + sx * pixelSize),
          Math.floor(screen.y + sy * pixelSize),
          Math.ceil(pixelSize),
          Math.ceil(pixelSize)
        );
      }
    }

    if (isDowned) {
      ctx.globalAlpha = 1;
    }

    // Draw health bar for entities with health (if damaged)
    const health = getComponent(world, id, 'health');
    if (health && health.current < health.max) {
      drawHealthBar(ctx, screen, ren.width * pixelSize, pixelSize, health);
    }
  }
}

function drawHealthBar(ctx, screenPos, entityWidth, pixelSize, health) {
  const barWidth = entityWidth;
  const barHeight = Math.max(2, pixelSize * 0.3);
  const barY = screenPos.y - barHeight - 2;
  const barX = screenPos.x;

  const ratio = health.current / health.max;

  ctx.fillStyle = COLORS.healthBg;
  ctx.fillRect(barX, barY, barWidth, barHeight);

  ctx.fillStyle = ratio > 0.5 ? COLORS.healthGreen : COLORS.healthRed;
  ctx.fillRect(barX, barY, barWidth * ratio, barHeight);
}

function drawSelection(ctx, world, camera, entityId, pixelSize) {
  const pos = getComponent(world, entityId, 'position');
  const ren = getComponent(world, entityId, 'render');
  if (!pos || !ren) return;

  const screen = worldToScreen(camera, pos.x, pos.y);
  const w = ren.width * pixelSize;
  const h = ren.height * pixelSize;

  ctx.strokeStyle = COLORS.selection;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.strokeRect(screen.x - 2, screen.y - 2, w + 4, h + 4);
  ctx.setLineDash([]);
}

function drawMinimap(ctx, world, camera, canvas) {
  const mmSize = 140;
  const margin = 12;
  const mmX = canvas.width - mmSize - margin;
  const mmY = canvas.height - mmSize - margin;
  const scaleX = mmSize / world.mapWidth;
  const scaleY = mmSize / world.mapHeight;

  // Background
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(mmX - 2, mmY - 2, mmSize + 4, mmSize + 4);

  // Territory
  if (world.territoryMap) {
    // Sample every 4th tile for performance
    const step = 4;
    for (let ty = 0; ty < world.mapHeight; ty += step) {
      for (let tx = 0; tx < world.mapWidth; tx += step) {
        const idx = ty * world.mapWidth + tx;
        const territory = world.territoryMap[idx];
        if (territory === 0) continue;
        if (territory & 1) ctx.fillStyle = 'rgba(68,136,255,0.3)';
        else if (territory & 2) ctx.fillStyle = 'rgba(255,68,68,0.3)';
        ctx.fillRect(
          mmX + tx * scaleX,
          mmY + ty * scaleY,
          Math.ceil(step * scaleX),
          Math.ceil(step * scaleY)
        );
      }
    }
  }

  // Entities as dots
  const positions = world.components.get('position');
  const factions = world.components.get('faction');
  const unitTypes = world.components.get('unitType');
  const buildingTypes = world.components.get('buildingType');
  const deposits = world.components.get('resourceDeposit');

  if (positions) {
    for (const [id, pos] of positions) {
      const px = mmX + pos.x * scaleX;
      const py = mmY + pos.y * scaleY;

      if (deposits && deposits.has(id)) {
        ctx.fillStyle = COLORS.deposit;
        ctx.fillRect(px, py, 2, 2);
        continue;
      }

      const faction = factions?.get(id);
      if (!faction) continue;

      const color = faction.id === 'blue' ? COLORS.blue.primary : COLORS.red.primary;
      ctx.fillStyle = color;

      if (buildingTypes && buildingTypes.has(id)) {
        ctx.fillRect(px - 1, py - 1, 4, 4);
      } else if (unitTypes && unitTypes.has(id)) {
        ctx.fillRect(px, py, 2, 2);
      }
    }
  }

  // Viewport indicator
  const bounds = getVisibleBounds(camera);
  const vx = mmX + Math.max(0, bounds.x1) * scaleX;
  const vy = mmY + Math.max(0, bounds.y1) * scaleY;
  const vw = (bounds.x2 - bounds.x1) * scaleX;
  const vh = (bounds.y2 - bounds.y1) * scaleY;

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.strokeRect(vx, vy, vw, vh);

  // Border
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mmX - 2, mmY - 2, mmSize + 4, mmSize + 4);
}
