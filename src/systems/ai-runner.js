import { query, getComponent, hasComponent, addComponent } from '../core/entity.js';
import { createWorkerTree } from '../ai/trees/worker.js';
import { createMinerTree } from '../ai/trees/miner.js';
import { createSoldierTree } from '../ai/trees/soldier.js';
import { createMedicTree } from '../ai/trees/medic.js';

// Cache behavior trees per unit type (they're stateless, reusable)
const trees = {
  worker: createWorkerTree(),
  miner: createMinerTree(),
  soldier: createSoldierTree(),
  medic: createMedicTree(),
};

export function updateAI(world) {
  const units = query(world, 'unitType', 'aiState', 'position');

  for (const id of units) {
    // Skip downed units
    if (hasComponent(world, id, 'downed')) continue;

    const unitType = getComponent(world, id, 'unitType');
    const tree = trees[unitType.type];
    if (!tree) continue;

    // Ensure entity has a target component
    if (!hasComponent(world, id, 'target')) {
      addComponent(world, id, 'target', { point: null, entityId: null });
    }

    // Clear stale blackboard references to destroyed entities
    const bb = getComponent(world, id, 'aiState').blackboard;
    for (const key of Object.keys(bb)) {
      const val = bb[key];
      // If value is an entity ID (number) that no longer exists, clear it
      if (typeof val === 'number' && !world.entities.has(val)) {
        bb[key] = null;
      }
    }

    // Run behavior tree
    tree(id, world);
  }
}
