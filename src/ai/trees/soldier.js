import { Selector, Sequence } from '../behavior-tree.js';
import {
  FindNearest, MoveToEntity, Wander, IsStrategy,
  isEnemy, isEnemyBuilding, isEnemyInTerritory, isEnemyNearDeposit,
  PatrolDeposits, PatrolBase,
} from '../leaves.js';
import { attackAction } from './actions/combat-actions.js';

export function createSoldierTree() {
  return Selector(
    // === AGGRESSIVE: push toward enemy, attack everything ===
    Sequence(
      IsStrategy('aggressive'),
      Selector(
        // Attack nearest enemy (unit or building)
        Sequence(
          FindNearest(isEnemy, 'attackTarget'),
          MoveToEntity('attackTarget', 3),
          attackAction(),
        ),
        // Advance on enemy buildings specifically
        Sequence(
          FindNearest(isEnemyBuilding, 'advanceTarget'),
          MoveToEntity('advanceTarget', 3),
          attackAction(),
        ),
        // Wander far, toward enemy territory
        Wander(30),
      ),
    ),

    // === DEFENSIVE: stay near base, only fight intruders ===
    Sequence(
      IsStrategy('defensive'),
      Selector(
        // Attack enemies that are inside our territory (intruders)
        Sequence(
          FindNearest(isEnemyInTerritory, 'attackTarget'),
          MoveToEntity('attackTarget', 3),
          attackAction(),
        ),
        // Attack any enemy nearby (within normal find range)
        Sequence(
          FindNearest(isEnemy, 'attackTarget'),
          MoveToEntity('attackTarget', 3),
          attackAction(),
        ),
        // Patrol near base
        PatrolBase(18),
      ),
    ),

    // === GATHER: guard resource deposits ===
    Sequence(
      IsStrategy('gather'),
      Selector(
        // Attack enemies near deposits first
        Sequence(
          FindNearest(isEnemyNearDeposit, 'attackTarget'),
          MoveToEntity('attackTarget', 3),
          attackAction(),
        ),
        // Attack any nearby enemy
        Sequence(
          FindNearest(isEnemy, 'attackTarget'),
          MoveToEntity('attackTarget', 3),
          attackAction(),
        ),
        // Patrol near resource deposits
        PatrolDeposits(12),
      ),
    ),

    // Fallback: default aggressive behavior if strategy somehow unset
    Sequence(
      FindNearest(isEnemy, 'attackTarget'),
      MoveToEntity('attackTarget', 3),
      attackAction(),
    ),
    Wander(20),
  );
}
