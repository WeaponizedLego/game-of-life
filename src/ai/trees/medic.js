import { Selector, Sequence } from '../behavior-tree.js';
import {
  FindNearest, MoveToEntity, Wander,
  isDownedFriendlyInTerritory,
} from '../leaves.js';
import { healAction } from './actions/medical-actions.js';

export function createMedicTree() {
  return Selector(
    // Priority 1: find and revive downed friendlies within territory
    Sequence(
      FindNearest(isDownedFriendlyInTerritory, 'healTarget'),
      MoveToEntity('healTarget', 1.5),
      healAction(),
    ),
    // Priority 2: wander within territory (movement system clamps to territory)
    Wander(8),
  );
}
