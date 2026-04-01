import { Selector, Sequence, StuckDetector } from '../behavior-tree.js';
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
        Sequence(
          FindNearest(isEnemy, 'attackTarget'),
          StuckDetector(12, 0.5, MoveToEntity('attackTarget', 3)),
          attackAction(),
        ),
        Sequence(
          FindNearest(isEnemyBuilding, 'advanceTarget'),
          StuckDetector(12, 0.5, MoveToEntity('advanceTarget', 3)),
          attackAction(),
        ),
        Wander(30),
      ),
    ),

    // === DEFENSIVE: stay near base, only fight intruders ===
    Sequence(
      IsStrategy('defensive'),
      Selector(
        Sequence(
          FindNearest(isEnemyInTerritory, 'attackTarget'),
          StuckDetector(12, 0.5, MoveToEntity('attackTarget', 3)),
          attackAction(),
        ),
        Sequence(
          FindNearest(isEnemy, 'attackTarget'),
          StuckDetector(12, 0.5, MoveToEntity('attackTarget', 3)),
          attackAction(),
        ),
        PatrolBase(18),
      ),
    ),

    // === GATHER: guard resource deposits ===
    Sequence(
      IsStrategy('gather'),
      Selector(
        Sequence(
          FindNearest(isEnemyNearDeposit, 'attackTarget'),
          StuckDetector(12, 0.5, MoveToEntity('attackTarget', 3)),
          attackAction(),
        ),
        Sequence(
          FindNearest(isEnemy, 'attackTarget'),
          StuckDetector(12, 0.5, MoveToEntity('attackTarget', 3)),
          attackAction(),
        ),
        PatrolDeposits(12),
      ),
    ),

    // Fallback: default behavior if strategy unset
    Sequence(
      FindNearest(isEnemy, 'attackTarget'),
      StuckDetector(12, 0.5, MoveToEntity('attackTarget', 3)),
      attackAction(),
    ),
    Wander(20),
  );
}
