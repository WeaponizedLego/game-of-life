import { SUCCESS, FAILURE, RUNNING } from '../../behavior-tree.js';
import { getComponent, hasComponent } from '../../../core/entity.js';

// Worker picks up a downed unit
export function pickUpDowned() {
  return (entityId, world) => {
    const bb = getComponent(world, entityId, 'aiState').blackboard;
    const targetId = bb.rescueTarget;
    if (targetId == null || !world.entities.has(targetId)) return FAILURE;
    if (!hasComponent(world, targetId, 'downed')) return FAILURE;

    const carrying = getComponent(world, entityId, 'carrying');
    if (!carrying) return FAILURE;
    if (carrying.carriedEntity) return FAILURE; // already carrying someone

    carrying.carriedEntity = targetId;

    // Make the downed unit follow the worker (hide it visually on the worker)
    const targetRen = getComponent(world, targetId, 'render');
    if (targetRen) targetRen.zIndex = -1; // hide

    return SUCCESS;
  };
}

// Worker drops a downed unit — only drop if current position is inside territory
export function dropDowned() {
  return (entityId, world) => {
    const carrying = getComponent(world, entityId, 'carrying');
    if (!carrying || !carrying.carriedEntity) return FAILURE;

    const downedId = carrying.carriedEntity;
    if (!world.entities.has(downedId)) {
      carrying.carriedEntity = null;
      return FAILURE;
    }

    // Check if worker is inside friendly territory before dropping
    const workerPos = getComponent(world, entityId, 'position');
    const faction = getComponent(world, entityId, 'faction');
    if (!workerPos || !faction || !world.territoryMap) return RUNNING; // keep moving

    const bit = faction.id === 'blue' ? 1 : 2;
    const tx = Math.floor(workerPos.x);
    const ty = Math.floor(workerPos.y);
    if (tx >= 0 && tx < world.mapWidth && ty >= 0 && ty < world.mapHeight) {
      if (!(world.territoryMap[ty * world.mapWidth + tx] & bit)) {
        // Not in territory yet — keep moving toward hub
        return RUNNING;
      }
    }

    // Place downed unit at worker's position (which is inside territory)
    const downedPos = getComponent(world, downedId, 'position');
    if (workerPos && downedPos) {
      downedPos.x = workerPos.x + 1;
      downedPos.y = workerPos.y + 1;
      downedPos.prevX = downedPos.x;
      downedPos.prevY = downedPos.y;
    }

    // Show downed unit again
    const targetRen = getComponent(world, downedId, 'render');
    if (targetRen) targetRen.zIndex = 3;

    carrying.carriedEntity = null;

    return SUCCESS;
  };
}
