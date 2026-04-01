// Behavior tree node types
// Each node: (entityId, world) => 'SUCCESS' | 'FAILURE' | 'RUNNING'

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

// Leaf node helpers

export function Condition(fn) {
  return (entityId, world) => {
    return fn(entityId, world) ? SUCCESS : FAILURE;
  };
}

export function Action(fn) {
  return fn;
}
