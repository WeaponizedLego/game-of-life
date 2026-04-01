import { Selector, Sequence } from '../behavior-tree.js';
import {
  FindNearest, MoveToEntity, Wander, IsHealthBelow,
  isResourceDeposit,
} from '../leaves.js';
import { mineAction } from './actions/resource-actions.js';
import { fleeAction } from './actions/combat-actions.js';

export function createMinerTree() {
  return Selector(
    // Priority 1: flee if low health
    Sequence(
      IsHealthBelow(0.3),
      fleeAction(),
    ),
    // Priority 2: mine nearest deposit
    Sequence(
      FindNearest(isResourceDeposit, 'mineTarget'),
      MoveToEntity('mineTarget', 2),
      mineAction(),
    ),
    // Priority 3: wander
    Wander(12),
  );
}
