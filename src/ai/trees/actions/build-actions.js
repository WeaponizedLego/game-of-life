import { SUCCESS, FAILURE, RUNNING } from '../../behavior-tree.js';
import { getComponent, hasComponent } from '../../../core/entity.js';

// Worker builds a construction site
export function buildAction() {
  return (entityId, world) => {
    const bb = getComponent(world, entityId, 'aiState').blackboard;
    const targetId = bb.buildTarget;
    if (targetId == null || !world.entities.has(targetId)) return FAILURE;

    const constructable = getComponent(world, targetId, 'constructable');
    if (!constructable) return FAILURE;
    if (constructable.complete) return SUCCESS;

    // Apply build progress
    constructable.progress += 1;

    if (constructable.progress >= constructable.buildTime) {
      constructable.complete = true;
      world.events.emit('buildingComplete', { entityId: targetId });
      return SUCCESS;
    }

    return RUNNING;
  };
}
