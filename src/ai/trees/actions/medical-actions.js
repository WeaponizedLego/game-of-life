import { SUCCESS, FAILURE, RUNNING } from '../../behavior-tree.js';
import { getComponent, hasComponent, removeComponent } from '../../../core/entity.js';
import { REVIVE_HP_PERCENT } from '../../../constants.js';
import { UNIT_DEFS } from '../../../config/unit-defs.js';

// Medic heals/revives a downed unit
export function healAction() {
  return (entityId, world) => {
    const bb = getComponent(world, entityId, 'aiState').blackboard;
    const targetId = bb.healTarget;
    if (targetId == null || !world.entities.has(targetId)) return FAILURE;
    if (!hasComponent(world, targetId, 'downed')) return FAILURE;

    const targetHealth = getComponent(world, targetId, 'health');
    const targetUnitType = getComponent(world, targetId, 'unitType');
    if (!targetHealth || !targetUnitType) return FAILURE;

    // Revive the unit
    const def = UNIT_DEFS[targetUnitType.type];
    targetHealth.current = Math.floor(def.hp * REVIVE_HP_PERCENT);
    targetHealth.max = def.hp;

    // Remove downed state
    removeComponent(world, targetId, 'downed');

    // Restore velocity
    const vel = getComponent(world, targetId, 'velocity');
    if (vel) vel.speed = def.speed;

    // Restore sprite
    const faction = getComponent(world, targetId, 'faction');
    const ren = getComponent(world, targetId, 'render');
    if (ren && faction) {
      ren.sprite = def.getSprite(faction.id);
      ren.zIndex = def.zIndex;
    }

    world.events.emit('unitRevived', { entityId: targetId });

    return SUCCESS;
  };
}
