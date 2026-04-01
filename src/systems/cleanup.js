import { query, getComponent, hasComponent, destroyEntity } from '../core/entity.js';
import { DOWNED_TIMER, TICK_RATE } from '../constants.js';
import { UNIT_DEFS } from '../config/unit-defs.js';
import { getDownedSprite } from '../rendering/sprites.js';

export function updateCleanup(world) {
  // Tick downed timers
  const downedStore = world.components.get('downed');
  if (downedStore) {
    const toRemove = [];
    for (const [entityId, downed] of downedStore) {
      downed.timer -= 1 / TICK_RATE; // decrement by seconds per tick

      if (downed.timer <= 0) {
        toRemove.push(entityId);
      }
    }

    for (const entityId of toRemove) {
      // Permanently dead
      const unitType = getComponent(world, entityId, 'unitType');
      const faction = getComponent(world, entityId, 'faction');
      if (unitType && faction) {
        const factionState = world.factions.get(faction.id);
        if (factionState && factionState.unitCounts[unitType.type] !== undefined) {
          factionState.unitCounts[unitType.type]--;
        }
      }
      destroyEntity(world, entityId);
    }
  }

  // Check for destroyed buildings (HP <= 0)
  const buildings = query(world, 'buildingType', 'health');
  for (const id of buildings) {
    const health = getComponent(world, id, 'health');
    if (health.current <= 0) {
      const building = getComponent(world, id, 'buildingType');
      const faction = getComponent(world, id, 'faction');

      if (building.type === 'hub') {
        // Hub destroyed!
        world.events.emit('hubDestroyed', {
          entityId: id,
          factionId: faction?.id,
        });
      }

      destroyEntity(world, id);
    }
  }

  // Update downed unit positions if being carried
  const carriers = query(world, 'carrying', 'position');
  for (const id of carriers) {
    const carrying = getComponent(world, id, 'carrying');
    if (carrying.carriedEntity && world.entities.has(carrying.carriedEntity)) {
      const carrierPos = getComponent(world, id, 'position');
      const downedPos = getComponent(world, carrying.carriedEntity, 'position');
      if (carrierPos && downedPos) {
        downedPos.x = carrierPos.x;
        downedPos.y = carrierPos.y;
        downedPos.prevX = carrierPos.prevX;
        downedPos.prevY = carrierPos.prevY;
      }
    } else if (carrying.carriedEntity) {
      // Carried entity no longer exists
      carrying.carriedEntity = null;
    }
  }
}
