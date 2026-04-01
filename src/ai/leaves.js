import { SUCCESS, FAILURE, RUNNING } from './behavior-tree.js';
import { getComponent, hasComponent, addComponent, query } from '../core/entity.js';

// Find nearest entity matching a filter, store in blackboard
export function FindNearest(filterFn, bbKey = 'target') {
  return (entityId, world) => {
    const pos = getComponent(world, entityId, 'position');
    if (!pos) return FAILURE;

    let best = null;
    let bestDist = Infinity;

    for (const otherId of world.entities) {
      if (otherId === entityId) continue;
      if (!filterFn(otherId, world, entityId)) continue;

      const otherPos = getComponent(world, otherId, 'position');
      if (!otherPos) continue;

      const dx = otherPos.x - pos.x;
      const dy = otherPos.y - pos.y;
      const dist = dx * dx + dy * dy;

      if (dist < bestDist) {
        bestDist = dist;
        best = otherId;
      }
    }

    if (best === null) return FAILURE;

    const bb = getComponent(world, entityId, 'aiState').blackboard;
    bb[bbKey] = best;
    return SUCCESS;
  };
}

// Move toward a blackboard target entity
export function MoveToEntity(bbKey = 'target', arrivalDist = 1.5) {
  return (entityId, world) => {
    const bb = getComponent(world, entityId, 'aiState').blackboard;
    const targetId = bb[bbKey];
    if (targetId == null || !world.entities.has(targetId)) return FAILURE;

    const pos = getComponent(world, entityId, 'position');
    const targetPos = getComponent(world, targetId, 'position');
    if (!targetPos) return FAILURE;

    const targetRen = getComponent(world, targetId, 'render');
    const offsetX = targetRen ? targetRen.width / 2 : 0;
    const offsetY = targetRen ? targetRen.height / 2 : 0;

    const dx = (targetPos.x + offsetX) - pos.x;
    const dy = (targetPos.y + offsetY) - pos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist <= arrivalDist) {
      // Clear movement target
      const target = getComponent(world, entityId, 'target');
      if (target) { target.point = null; target.entityId = null; }
      return SUCCESS;
    }

    // Set movement target
    if (!hasComponent(world, entityId, 'target')) {
      addComponent(world, entityId, 'target', { point: { x: targetPos.x + offsetX, y: targetPos.y + offsetY }, entityId: targetId });
    } else {
      const target = getComponent(world, entityId, 'target');
      target.point = { x: targetPos.x + offsetX, y: targetPos.y + offsetY };
      target.entityId = targetId;
    }

    return RUNNING;
  };
}

// Move toward a blackboard target point
export function MoveToPoint(bbKey = 'targetPoint', arrivalDist = 1.0) {
  return (entityId, world) => {
    const bb = getComponent(world, entityId, 'aiState').blackboard;
    const point = bb[bbKey];
    if (!point) return FAILURE;

    const pos = getComponent(world, entityId, 'position');
    const dx = point.x - pos.x;
    const dy = point.y - pos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist <= arrivalDist) {
      const target = getComponent(world, entityId, 'target');
      if (target) { target.point = null; }
      return SUCCESS;
    }

    if (!hasComponent(world, entityId, 'target')) {
      // shouldn't happen, but handle gracefully
      return FAILURE;
    }
    const target = getComponent(world, entityId, 'target');
    target.point = { x: point.x, y: point.y };

    return RUNNING;
  };
}

// Wander randomly near current position
export function Wander(radius = 10) {
  return (entityId, world) => {
    const bb = getComponent(world, entityId, 'aiState').blackboard;
    const pos = getComponent(world, entityId, 'position');

    // Pick a new wander target if we don't have one or reached it
    if (!bb.wanderTarget) {
      bb.wanderTarget = randomPointNear(pos.x, pos.y, radius, world);
    }

    const dx = bb.wanderTarget.x - pos.x;
    const dy = bb.wanderTarget.y - pos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 1.5) {
      bb.wanderTarget = null;
      return SUCCESS;
    }

    const target = getComponent(world, entityId, 'target');
    if (target) {
      target.point = bb.wanderTarget;
    }

    return RUNNING;
  };
}

function randomPointNear(x, y, radius, world) {
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.random() * radius;
  return {
    x: Math.max(1, Math.min(world.mapWidth - 2, x + Math.cos(angle) * dist)),
    y: Math.max(1, Math.min(world.mapHeight - 2, y + Math.sin(angle) * dist)),
  };
}

// Check if entity is carrying something
export function IsCarrying(resourceType = 'ore') {
  return (entityId, world) => {
    const carrying = getComponent(world, entityId, 'carrying');
    if (!carrying) return FAILURE;
    if (carrying.carriedEntity) return SUCCESS; // carrying a downed unit
    return carrying.resource === resourceType && carrying.amount > 0 ? SUCCESS : FAILURE;
  };
}

// Check if health is below a percentage
export function IsHealthBelow(percent) {
  return (entityId, world) => {
    const health = getComponent(world, entityId, 'health');
    if (!health) return FAILURE;
    return (health.current / health.max) < percent ? SUCCESS : FAILURE;
  };
}

// Filters for FindNearest

export function isOwnFactionHub(otherId, world, selfId) {
  const selfFaction = getComponent(world, selfId, 'faction');
  const otherFaction = getComponent(world, otherId, 'faction');
  const building = getComponent(world, otherId, 'buildingType');
  return building && building.type === 'hub' &&
         selfFaction && otherFaction && selfFaction.id === otherFaction.id;
}

export function isOwnFactionBuilding(otherId, world, selfId) {
  const selfFaction = getComponent(world, selfId, 'faction');
  const otherFaction = getComponent(world, otherId, 'faction');
  const building = getComponent(world, otherId, 'buildingType');
  return building && selfFaction && otherFaction && selfFaction.id === otherFaction.id;
}

export function isResourceDeposit(otherId, world) {
  const deposit = getComponent(world, otherId, 'resourceDeposit');
  return deposit && deposit.amount > 0;
}

export function isLooseResource(otherId, world) {
  return hasComponent(world, otherId, 'looseResource');
}

export function isEnemy(otherId, world, selfId) {
  const selfFaction = getComponent(world, selfId, 'faction');
  const otherFaction = getComponent(world, otherId, 'faction');
  if (!selfFaction || !otherFaction) return false;
  if (selfFaction.id === otherFaction.id) return false;
  // Must be a unit or building, not downed
  return (hasComponent(world, otherId, 'unitType') || hasComponent(world, otherId, 'buildingType')) &&
         !hasComponent(world, otherId, 'downed');
}

export function isEnemyBuilding(otherId, world, selfId) {
  const selfFaction = getComponent(world, selfId, 'faction');
  const otherFaction = getComponent(world, otherId, 'faction');
  const building = getComponent(world, otherId, 'buildingType');
  return building && selfFaction && otherFaction && selfFaction.id !== otherFaction.id;
}

export function isDownedFriendly(otherId, world, selfId) {
  const selfFaction = getComponent(world, selfId, 'faction');
  const otherFaction = getComponent(world, otherId, 'faction');
  return hasComponent(world, otherId, 'downed') &&
         selfFaction && otherFaction && selfFaction.id === otherFaction.id;
}

export function isDownedFriendlyInTerritory(otherId, world, selfId) {
  if (!isDownedFriendly(otherId, world, selfId)) return false;
  const pos = getComponent(world, otherId, 'position');
  const faction = getComponent(world, otherId, 'faction');
  if (!pos || !faction || !world.territoryMap) return false;
  const bit = faction.id === 'blue' ? 1 : 2;
  const tx = Math.floor(pos.x);
  const ty = Math.floor(pos.y);
  if (tx < 0 || tx >= world.mapWidth || ty < 0 || ty >= world.mapHeight) return false;
  return !!(world.territoryMap[ty * world.mapWidth + tx] & bit);
}

export function isDownedFriendlyOutsideTerritory(otherId, world, selfId) {
  if (!isDownedFriendly(otherId, world, selfId)) return false;
  const pos = getComponent(world, otherId, 'position');
  const faction = getComponent(world, otherId, 'faction');
  if (!pos || !faction || !world.territoryMap) return false;
  const bit = faction.id === 'blue' ? 1 : 2;
  const tx = Math.floor(pos.x);
  const ty = Math.floor(pos.y);
  if (tx < 0 || tx >= world.mapWidth || ty < 0 || ty >= world.mapHeight) return true;
  return !(world.territoryMap[ty * world.mapWidth + tx] & bit);
}

export function isConstructionSite(otherId, world, selfId) {
  const selfFaction = getComponent(world, selfId, 'faction');
  const otherFaction = getComponent(world, otherId, 'faction');
  const constructable = getComponent(world, otherId, 'constructable');
  return constructable && !constructable.complete &&
         selfFaction && otherFaction && selfFaction.id === otherFaction.id;
}

// Enemy within own territory (for defensive soldiers)
export function isEnemyInTerritory(otherId, world, selfId) {
  if (!isEnemy(otherId, world, selfId)) return false;
  const selfFaction = getComponent(world, selfId, 'faction');
  const otherPos = getComponent(world, otherId, 'position');
  if (!selfFaction || !otherPos || !world.territoryMap) return false;
  const bit = selfFaction.id === 'blue' ? 1 : 2;
  const tx = Math.floor(otherPos.x);
  const ty = Math.floor(otherPos.y);
  if (tx < 0 || tx >= world.mapWidth || ty < 0 || ty >= world.mapHeight) return false;
  return !!(world.territoryMap[ty * world.mapWidth + tx] & bit);
}

// Enemy near a resource deposit (within 15 tiles of any deposit)
export function isEnemyNearDeposit(otherId, world, selfId) {
  if (!isEnemy(otherId, world, selfId)) return false;
  const otherPos = getComponent(world, otherId, 'position');
  if (!otherPos) return false;
  // Check proximity to any resource deposit
  const deposits = world.components.get('resourceDeposit');
  if (!deposits) return false;
  for (const [depId] of deposits) {
    const depPos = getComponent(world, depId, 'position');
    if (!depPos) continue;
    const dx = depPos.x - otherPos.x;
    const dy = depPos.y - otherPos.y;
    if (dx * dx + dy * dy < 225) return true; // within 15 tiles
  }
  return false;
}

// Get faction strategy for an entity
export function getFactionStrategy(entityId, world) {
  const faction = getComponent(world, entityId, 'faction');
  if (!faction) return 'aggressive';
  const factionState = world.factions.get(faction.id);
  return factionState ? factionState.strategy : 'aggressive';
}

// Condition: check current faction strategy
export function IsStrategy(strategyName) {
  return (entityId, world) => {
    return getFactionStrategy(entityId, world) === strategyName ? SUCCESS : FAILURE;
  };
}

// Patrol near resource deposits (wander toward nearest deposit)
export function PatrolDeposits(radius = 12) {
  return (entityId, world) => {
    const bb = getComponent(world, entityId, 'aiState').blackboard;
    const pos = getComponent(world, entityId, 'position');

    // Find nearest deposit to patrol around
    if (!bb.patrolCenter || (world.tick % 40 === 0)) {
      let bestDist = Infinity;
      let bestPos = null;
      const deposits = world.components.get('resourceDeposit');
      if (deposits) {
        for (const [depId] of deposits) {
          const depPos = getComponent(world, depId, 'position');
          if (!depPos) continue;
          const dx = depPos.x - pos.x;
          const dy = depPos.y - pos.y;
          const dist = dx * dx + dy * dy;
          if (dist < bestDist) {
            bestDist = dist;
            bestPos = { x: depPos.x, y: depPos.y };
          }
        }
      }
      bb.patrolCenter = bestPos || { x: pos.x, y: pos.y };
    }

    // Wander near the deposit
    if (!bb.patrolTarget) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * radius;
      bb.patrolTarget = {
        x: Math.max(1, Math.min(world.mapWidth - 2, bb.patrolCenter.x + Math.cos(angle) * dist)),
        y: Math.max(1, Math.min(world.mapHeight - 2, bb.patrolCenter.y + Math.sin(angle) * dist)),
      };
    }

    const dx = bb.patrolTarget.x - pos.x;
    const dy = bb.patrolTarget.y - pos.y;
    if (Math.sqrt(dx * dx + dy * dy) < 1.5) {
      bb.patrolTarget = null;
      return SUCCESS;
    }

    const target = getComponent(world, entityId, 'target');
    if (target) target.point = bb.patrolTarget;
    return RUNNING;
  };
}

// Patrol near own hub (for defensive soldiers)
export function PatrolBase(radius = 15) {
  return (entityId, world) => {
    const bb = getComponent(world, entityId, 'aiState').blackboard;
    const pos = getComponent(world, entityId, 'position');
    const faction = getComponent(world, entityId, 'faction');

    // Find own hub position
    if (!bb.baseCenter || (world.tick % 60 === 0)) {
      const factionState = world.factions.get(faction.id);
      if (factionState && factionState.hubEntityId && world.entities.has(factionState.hubEntityId)) {
        const hubPos = getComponent(world, factionState.hubEntityId, 'position');
        if (hubPos) {
          bb.baseCenter = { x: hubPos.x + 5, y: hubPos.y + 5 };
        }
      }
      if (!bb.baseCenter) bb.baseCenter = { x: pos.x, y: pos.y };
    }

    if (!bb.basePatrolTarget) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * radius;
      bb.basePatrolTarget = {
        x: Math.max(1, Math.min(world.mapWidth - 2, bb.baseCenter.x + Math.cos(angle) * dist)),
        y: Math.max(1, Math.min(world.mapHeight - 2, bb.baseCenter.y + Math.sin(angle) * dist)),
      };
    }

    const dx = bb.basePatrolTarget.x - pos.x;
    const dy = bb.basePatrolTarget.y - pos.y;
    if (Math.sqrt(dx * dx + dy * dy) < 1.5) {
      bb.basePatrolTarget = null;
      return SUCCESS;
    }

    const target = getComponent(world, entityId, 'target');
    if (target) target.point = bb.basePatrolTarget;
    return RUNNING;
  };
}
