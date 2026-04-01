import { Selector, Sequence, Timeout, StuckDetector } from '../behavior-tree.js';
import {
  FindNearest, MoveToEntity, Wander,
  isDownedFriendlyInTerritory,
} from '../leaves.js';
import { healAction } from './actions/medical-actions.js';

export function createMedicTree() {
  return Selector(
    // Priority 1: find and revive downed friendlies within territory
    // Timeout at 15s catches medics stuck at territory edge
    Timeout(60, Sequence(
      FindNearest(isDownedFriendlyInTerritory, 'healTarget'),
      StuckDetector(8, 0.3, MoveToEntity('healTarget', 1.5)),
      healAction(),
    )),
    // Priority 2: wander within territory (movement system clamps to territory, has inline stuck reset)
    Wander(8),
  );
}
