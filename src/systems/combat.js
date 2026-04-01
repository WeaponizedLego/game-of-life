import { query, getComponent, hasComponent } from '../core/entity.js';

// Combat damage is handled directly in the soldier behavior tree's attackAction
// This system handles cooldown ticking for all combat units
export function updateCombat(world) {
  // Combat cooldown ticking is handled in the attack action itself
  // This system is reserved for future combat features (area damage, projectiles, etc.)
}
