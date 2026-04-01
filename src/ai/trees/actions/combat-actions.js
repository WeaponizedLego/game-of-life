import { SUCCESS, FAILURE, RUNNING } from '../../behavior-tree.js';
import { getComponent, hasComponent, addComponent, removeComponent } from '../../../core/entity.js';
import { DOWNED_TIMER } from '../../../constants.js';

// Attack an enemy entity
export function attackAction() {
  return (entityId, world) => {
    const bb = getComponent(world, entityId, 'aiState').blackboard;
    const targetId = bb.attackTarget || bb.advanceTarget;
    if (targetId == null || !world.entities.has(targetId)) return FAILURE;

    const combat = getComponent(world, entityId, 'combat');
    if (!combat) return FAILURE;

    // Check range (measure to center of target for consistency with MoveToEntity)
    const pos = getComponent(world, entityId, 'position');
    const targetPos = getComponent(world, targetId, 'position');
    if (!pos || !targetPos) return FAILURE;

    const targetRen = getComponent(world, targetId, 'render');
    const tcx = targetPos.x + (targetRen ? targetRen.width / 2 : 0);
    const tcy = targetPos.y + (targetRen ? targetRen.height / 2 : 0);

    const dx = tcx - pos.x;
    const dy = tcy - pos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Use a larger effective range for buildings (they're big)
    const effectiveRange = hasComponent(world, targetId, 'buildingType')
      ? combat.range + (targetRen ? targetRen.width / 2 : 0)
      : combat.range;

    if (dist > effectiveRange) return RUNNING; // still moving

    // Cooldown check
    if (combat.cooldownTimer > 0) {
      combat.cooldownTimer--;
      return RUNNING;
    }

    // Deal damage
    const targetHealth = getComponent(world, targetId, 'health');
    if (!targetHealth) return FAILURE;

    targetHealth.current -= combat.damage;
    combat.cooldownTimer = combat.cooldown;

    // Emit combat event for effects
    world.events.emit('attack', {
      attackerId: entityId,
      targetId,
      damage: combat.damage,
    });

    if (targetHealth.current <= 0) {
      targetHealth.current = 0;

      // Buildings die immediately, units enter downed state
      if (hasComponent(world, targetId, 'unitType') && !hasComponent(world, targetId, 'downed')) {
        // Enter downed state
        addComponent(world, targetId, 'downed', { timer: DOWNED_TIMER });
        // Stop the unit from doing anything
        const vel = getComponent(world, targetId, 'velocity');
        if (vel) { vel.vx = 0; vel.vy = 0; }
        const target = getComponent(world, targetId, 'target');
        if (target) { target.point = null; target.entityId = null; }
      }
      // Buildings will be handled by cleanup system

      return SUCCESS;
    }

    return RUNNING;
  };
}

// Flee from enemies
export function fleeAction() {
  return (entityId, world) => {
    const pos = getComponent(world, entityId, 'position');
    const faction = getComponent(world, entityId, 'faction');
    if (!pos || !faction) return FAILURE;

    // Find nearest enemy
    let nearestDist = Infinity;
    let nearestPos = null;

    for (const otherId of world.entities) {
      if (otherId === entityId) continue;
      const otherFaction = getComponent(world, otherId, 'faction');
      if (!otherFaction || otherFaction.id === faction.id) continue;
      if (!hasComponent(world, otherId, 'combat')) continue;

      const otherPos = getComponent(world, otherId, 'position');
      if (!otherPos) continue;

      const dx = otherPos.x - pos.x;
      const dy = otherPos.y - pos.y;
      const dist = dx * dx + dy * dy;
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestPos = otherPos;
      }
    }

    if (!nearestPos) return SUCCESS; // no enemies nearby, safe

    // Run away from the nearest enemy
    const dx = pos.x - nearestPos.x;
    const dy = pos.y - nearestPos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Safe distance reached — stop fleeing
    if (dist > 20) return SUCCESS;

    if (dist < 0.01) return RUNNING;

    const fleeX = Math.max(1, Math.min(world.mapWidth - 2, pos.x + (dx / dist) * 10));
    const fleeY = Math.max(1, Math.min(world.mapHeight - 2, pos.y + (dy / dist) * 10));

    const target = getComponent(world, entityId, 'target');
    if (target) {
      target.point = { x: fleeX, y: fleeY };
    }

    return RUNNING;
  };
}
