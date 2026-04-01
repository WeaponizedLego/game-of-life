import { Selector, Sequence, Timeout, StuckDetector } from '../behavior-tree.js';
import {
  FindNearest, MoveToEntity, Wander, IsHealthBelow,
  isResourceDeposit,
} from '../leaves.js';
import { mineAction } from './actions/resource-actions.js';
import { fleeAction } from './actions/combat-actions.js';

export function createMinerTree() {
  return Selector(
    // Priority 1: flee if low health (capped at 10s)
    Sequence(
      IsHealthBelow(0.3),
      Timeout(40, fleeAction()),
    ),
    // Priority 2: mine nearest deposit
    Sequence(
      FindNearest(isResourceDeposit, 'mineTarget'),
      StuckDetector(12, 0.5, MoveToEntity('mineTarget', 2)),
      mineAction(),
    ),
    // Priority 3: wander (has inline stuck reset)
    Wander(12),
  );
}
