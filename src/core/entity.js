let nextId = 1;

export function createEntity(world) {
  const id = nextId++;
  world.entities.add(id);
  return id;
}

export function addComponent(world, entityId, name, data) {
  if (!world.components.has(name)) {
    world.components.set(name, new Map());
  }
  world.components.get(name).set(entityId, data);
}

export function removeComponent(world, entityId, name) {
  const store = world.components.get(name);
  if (store) store.delete(entityId);
}

export function getComponent(world, entityId, name) {
  const store = world.components.get(name);
  return store ? store.get(entityId) : undefined;
}

export function hasComponent(world, entityId, name) {
  const store = world.components.get(name);
  return store ? store.has(entityId) : false;
}

export function destroyEntity(world, entityId) {
  world.entities.delete(entityId);
  for (const store of world.components.values()) {
    store.delete(entityId);
  }
}

export function query(world, ...componentNames) {
  const results = [];
  // Use the smallest component store as the base for iteration
  let smallest = null;
  let smallestSize = Infinity;
  for (const name of componentNames) {
    const store = world.components.get(name);
    if (!store || store.size === 0) return results;
    if (store.size < smallestSize) {
      smallest = store;
      smallestSize = store.size;
    }
  }
  for (const entityId of smallest.keys()) {
    if (!world.entities.has(entityId)) continue;
    let hasAll = true;
    for (const name of componentNames) {
      if (!world.components.get(name).has(entityId)) {
        hasAll = false;
        break;
      }
    }
    if (hasAll) results.push(entityId);
  }
  return results;
}

export function resetEntityIds() {
  nextId = 1;
}
