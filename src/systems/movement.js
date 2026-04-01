import { query, getComponent, hasComponent } from '../core/entity.js';
import { isPassable } from '../map/tilemap.js';

export function updateMovement(world) {
  const entities = query(world, 'position', 'velocity');

  for (const id of entities) {
    // Skip downed units
    if (hasComponent(world, id, 'downed')) continue;

    const pos = getComponent(world, id, 'position');
    const vel = getComponent(world, id, 'velocity');
    const target = getComponent(world, id, 'target');

    if (target && target.point) {
      // Move toward target point
      const dx = target.point.x - pos.x;
      const dy = target.point.y - pos.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < 0.5) {
        // Arrived
        vel.vx = 0;
        vel.vy = 0;
      } else {
        vel.vx = (dx / dist) * vel.speed;
        vel.vy = (dy / dist) * vel.speed;
      }
    }

    // Apply velocity
    if (vel.vx !== 0 || vel.vy !== 0) {
      const newX = pos.x + vel.vx;
      const newY = pos.y + vel.vy;

      // Clamp to map bounds and check passability
      if (newX >= 0 && newX < world.mapWidth &&
          newY >= 0 && newY < world.mapHeight &&
          isPassable(world.tilemap, newX, newY)) {
        pos.x = newX;
        pos.y = newY;
      } else {
        // Try sliding along axes
        if (isPassable(world.tilemap, newX, pos.y) && newX >= 0 && newX < world.mapWidth) {
          pos.x = newX;
        } else if (isPassable(world.tilemap, pos.x, newY) && newY >= 0 && newY < world.mapHeight) {
          pos.y = newY;
        }
        vel.vx = 0;
        vel.vy = 0;
      }
    }

    // Clamp medics to territory
    const unitType = getComponent(world, id, 'unitType');
    if (unitType && unitType.type === 'medic') {
      clampToTerritory(world, id, pos);
    }
  }
}

function clampToTerritory(world, entityId, pos) {
  const faction = getComponent(world, entityId, 'faction');
  if (!faction || !world.territoryMap) return;

  const bit = faction.id === 'blue' ? 1 : 2;
  const tx = Math.floor(pos.x);
  const ty = Math.floor(pos.y);

  if (tx >= 0 && tx < world.mapWidth && ty >= 0 && ty < world.mapHeight) {
    const idx = ty * world.mapWidth + tx;
    if (!(world.territoryMap[idx] & bit)) {
      // Outside territory — revert to previous position
      pos.x = pos.prevX;
      pos.y = pos.prevY;
    }
  }
}
