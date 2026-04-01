import { SUCCESS, FAILURE, RUNNING } from '../../behavior-tree.js';
import { getComponent, hasComponent, addComponent, destroyEntity } from '../../../core/entity.js';
import { MINE_RATE, CARRY_CAPACITY } from '../../../constants.js';
import { getLooseResourceSprite } from '../../../rendering/sprites.js';
import { createEntity } from '../../../core/entity.js';

// Mine a resource deposit — called by miners
export function mineAction() {
  return (entityId, world) => {
    const bb = getComponent(world, entityId, 'aiState').blackboard;
    const targetId = bb.mineTarget;
    if (targetId == null || !world.entities.has(targetId)) return FAILURE;

    const deposit = getComponent(world, targetId, 'resourceDeposit');
    if (!deposit || deposit.amount <= 0) return FAILURE;

    const mining = getComponent(world, entityId, 'mining');
    if (!mining) return FAILURE;

    // Mine the deposit
    mining.progress += mining.rate;

    if (mining.progress >= 1) {
      mining.progress = 0;
      deposit.amount -= 1;

      // Spawn a loose resource near the deposit
      const depositPos = getComponent(world, targetId, 'position');
      if (depositPos) {
        const lrId = createEntity(world);
        const ox = (Math.random() - 0.5) * 4;
        const oy = (Math.random() - 0.5) * 4;
        const lx = depositPos.x + ox;
        const ly = depositPos.y + oy;
        addComponent(world, lrId, 'position', { x: lx, y: ly, prevX: lx, prevY: ly });
        addComponent(world, lrId, 'render', {
          sprite: getLooseResourceSprite(),
          width: 1,
          height: 1,
          zIndex: 2,
        });
        addComponent(world, lrId, 'looseResource', { amount: 1 });
      }

      // If deposit is empty, destroy it
      if (deposit.amount <= 0) {
        destroyEntity(world, targetId);
        return SUCCESS;
      }
    }

    return RUNNING;
  };
}

// Pick up a loose resource — called by workers
export function pickUpResource() {
  return (entityId, world) => {
    const bb = getComponent(world, entityId, 'aiState').blackboard;
    const targetId = bb.pickupTarget;
    if (targetId == null || !world.entities.has(targetId)) return FAILURE;

    const carrying = getComponent(world, entityId, 'carrying');
    if (!carrying) return FAILURE;
    if (carrying.amount >= CARRY_CAPACITY) return FAILURE;

    const loose = getComponent(world, targetId, 'looseResource');
    if (!loose) return FAILURE;

    carrying.resource = 'ore';
    carrying.amount += loose.amount;
    destroyEntity(world, targetId);

    return SUCCESS;
  };
}

// Deposit resource at hub — called by workers
export function depositResource() {
  return (entityId, world) => {
    const carrying = getComponent(world, entityId, 'carrying');
    if (!carrying || carrying.amount <= 0) return FAILURE;

    const faction = getComponent(world, entityId, 'faction');
    if (!faction) return FAILURE;

    const factionState = world.factions.get(faction.id);
    if (!factionState) return FAILURE;

    factionState.resources += carrying.amount;

    // Emit event for scoring
    world.events.emit('resourceDelivered', {
      factionId: faction.id,
      amount: carrying.amount,
    });

    carrying.resource = null;
    carrying.amount = 0;

    return SUCCESS;
  };
}
