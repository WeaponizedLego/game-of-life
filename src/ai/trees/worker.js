import { Selector, Sequence } from '../behavior-tree.js';
import {
  FindNearest, MoveToEntity, Wander, IsCarrying,
  isOwnFactionHub, isLooseResource, isConstructionSite,
  isDownedFriendlyOutsideTerritory,
} from '../leaves.js';
import { depositResource } from './actions/resource-actions.js';
import { pickUpResource } from './actions/resource-actions.js';
import { pickUpDowned, dropDowned } from './actions/rescue-actions.js';
import { buildAction } from './actions/build-actions.js';

export function createWorkerTree() {
  return Selector(
    // Priority 1: if carrying resource, deliver to hub
    Sequence(
      IsCarrying('ore'),
      FindNearest(isOwnFactionHub, 'depositTarget'),
      MoveToEntity('depositTarget', 3),
      depositResource(),
    ),
    // Priority 2: rescue downed friendlies outside territory
    Sequence(
      FindNearest(isDownedFriendlyOutsideTerritory, 'rescueTarget'),
      MoveToEntity('rescueTarget', 1.5),
      pickUpDowned(),
      FindNearest(isOwnFactionHub, 'dropTarget'),
      MoveToEntity('dropTarget', 5),
      dropDowned(),
    ),
    // Priority 3: pick up loose resources
    Sequence(
      FindNearest(isLooseResource, 'pickupTarget'),
      MoveToEntity('pickupTarget', 1.5),
      pickUpResource(),
    ),
    // Priority 4: build construction sites
    Sequence(
      FindNearest(isConstructionSite, 'buildTarget'),
      MoveToEntity('buildTarget', 2),
      buildAction(),
    ),
    // Priority 5: wander
    Wander(15),
  );
}
