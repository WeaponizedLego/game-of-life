import { Selector, Sequence, Timeout, StuckDetector } from '../behavior-tree.js';
import {
  FindNearest, MoveToEntity, Wander, IsCarrying, IsCarryingEntity,
  isOwnFactionHub, isLooseResource, isConstructionSite,
  isDownedFriendlyOutsideTerritory,
} from '../leaves.js';
import { depositResource } from './actions/resource-actions.js';
import { pickUpResource } from './actions/resource-actions.js';
import { pickUpDowned, dropDowned } from './actions/rescue-actions.js';
import { buildAction } from './actions/build-actions.js';

export function createWorkerTree() {
  return Selector(
    // Priority 1: if carrying ore, deliver to hub
    Sequence(
      IsCarrying('ore'),
      FindNearest(isOwnFactionHub, 'depositTarget'),
      StuckDetector(12, 0.5, MoveToEntity('depositTarget', 3)),
      depositResource(),
    ),
    // Priority 1.5: if carrying a downed unit, deliver near hub
    Sequence(
      IsCarryingEntity(),
      FindNearest(isOwnFactionHub, 'dropTarget'),
      Timeout(120, StuckDetector(12, 0.5, MoveToEntity('dropTarget', 5))),
      dropDowned(),
    ),
    // Priority 2: rescue downed friendlies outside territory
    Timeout(120, Sequence(
      FindNearest(isDownedFriendlyOutsideTerritory, 'rescueTarget'),
      StuckDetector(12, 0.5, MoveToEntity('rescueTarget', 1.5)),
      pickUpDowned(),
      FindNearest(isOwnFactionHub, 'dropTarget'),
      StuckDetector(12, 0.5, MoveToEntity('dropTarget', 5)),
      dropDowned(),
    )),
    // Priority 3: pick up loose resources
    Sequence(
      FindNearest(isLooseResource, 'pickupTarget'),
      StuckDetector(12, 0.5, MoveToEntity('pickupTarget', 1.5)),
      pickUpResource(),
    ),
    // Priority 4: build construction sites
    Sequence(
      FindNearest(isConstructionSite, 'buildTarget'),
      StuckDetector(12, 0.5, MoveToEntity('buildTarget', 2)),
      buildAction(),
    ),
    // Priority 5: wander (has inline stuck reset)
    Wander(15),
  );
}
