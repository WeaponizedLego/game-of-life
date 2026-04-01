// Behavior tree node types
// Each node: (entityId, world) => 'SUCCESS' | 'FAILURE' | 'RUNNING'

import { getComponent } from '../core/entity.js';

export const SUCCESS = 'SUCCESS';
export const FAILURE = 'FAILURE';
export const RUNNING = 'RUNNING';

// Composites

export function Sequence(...children) {
  return (entityId, world) => {
    for (const child of children) {
      const result = child(entityId, world);
      if (result !== SUCCESS) return result;
    }
    return SUCCESS;
  };
}

export function Selector(...children) {
  return (entityId, world) => {
    for (const child of children) {
      const result = child(entityId, world);
      if (result !== FAILURE) return result;
    }
    return FAILURE;
  };
}

// Decorators

export function Inverter(child) {
  return (entityId, world) => {
    const result = child(entityId, world);
    if (result === SUCCESS) return FAILURE;
    if (result === FAILURE) return SUCCESS;
    return RUNNING;
  };
}

export function AlwaysSucceed(child) {
  return (entityId, world) => {
    child(entityId, world);
    return SUCCESS;
  };
}

// --- Safety decorators ---

let _timeoutId = 0;

// Returns FAILURE after maxTicks consecutive ticks of RUNNING from child.
export function Timeout(maxTicks, child) {
  const key = `_bt_timeout_${_timeoutId++}`;
  return (entityId, world) => {
    const bb = getComponent(world, entityId, 'aiState')?.blackboard;
    if (!bb) return child(entityId, world);

    const result = child(entityId, world);
    if (result === RUNNING) {
      bb[key] = (bb[key] || 0) + 1;
      if (bb[key] >= maxTicks) {
        bb[key] = 0;
        return FAILURE; // timed out
      }
      return RUNNING;
    }
    bb[key] = 0;
    return result;
  };
}

let _stuckId = 0;

// Returns FAILURE if position hasn't moved distThreshold tiles after tickThreshold ticks of RUNNING.
export function StuckDetector(tickThreshold, distThreshold, child) {
  const key = `_bt_stuck_${_stuckId++}`;
  return (entityId, world) => {
    const bb = getComponent(world, entityId, 'aiState')?.blackboard;
    const pos = getComponent(world, entityId, 'position');
    if (!bb || !pos) return child(entityId, world);

    const result = child(entityId, world);
    if (result === RUNNING) {
      if (!bb[key]) {
        bb[key] = { sx: pos.x, sy: pos.y, t: 0 };
      }
      bb[key].t++;
      if (bb[key].t >= tickThreshold) {
        const dx = pos.x - bb[key].sx;
        const dy = pos.y - bb[key].sy;
        if (Math.sqrt(dx * dx + dy * dy) < distThreshold) {
          bb[key] = null;
          return FAILURE; // stuck — not making progress
        }
        // Has moved, reset sliding window
        bb[key] = { sx: pos.x, sy: pos.y, t: 0 };
      }
      return RUNNING;
    }
    bb[key] = null;
    return result;
  };
}

let _cooldownId = 0;

// After child returns FAILURE, returns FAILURE for cooldownTicks without re-evaluating.
export function CooldownOnFail(cooldownTicks, child) {
  const key = `_bt_cd_${_cooldownId++}`;
  return (entityId, world) => {
    const bb = getComponent(world, entityId, 'aiState')?.blackboard;
    if (!bb) return child(entityId, world);

    if (bb[key] && bb[key] > 0) {
      bb[key]--;
      return FAILURE; // still cooling down
    }
    const result = child(entityId, world);
    if (result === FAILURE) {
      bb[key] = cooldownTicks;
    }
    return result;
  };
}

// Leaf node helpers

export function Condition(fn) {
  return (entityId, world) => {
    return fn(entityId, world) ? SUCCESS : FAILURE;
  };
}

export function Action(fn) {
  return fn;
}
