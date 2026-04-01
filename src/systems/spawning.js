import { query, getComponent, hasComponent } from '../core/entity.js';
import { UNIT_DEFS } from '../config/unit-defs.js';

export function updateSpawning(world, game) {
  const spawners = query(world, 'spawner', 'faction', 'position', 'buildingType');

  for (const id of spawners) {
    // Skip construction sites
    const constructable = getComponent(world, id, 'constructable');
    if (constructable && !constructable.complete) continue;

    const spawner = getComponent(world, id, 'spawner');
    const faction = getComponent(world, id, 'faction');
    const pos = getComponent(world, id, 'position');
    const building = getComponent(world, id, 'buildingType');

    spawner.timer--;

    if (spawner.timer <= 0) {
      spawner.timer = spawner.interval;

      const factionState = world.factions.get(faction.id);
      const unitType = factionState.spawnPriority || 'worker';
      const def = UNIT_DEFS[unitType];

      if (!def) continue;

      // Check if faction can afford the unit
      if (factionState.resources < def.cost) continue;

      factionState.resources -= def.cost;

      // Spawn near rally point
      const rx = spawner.rallyPoint.x + (Math.random() - 0.5) * 4;
      const ry = spawner.rallyPoint.y + (Math.random() - 0.5) * 4;

      game.spawnUnit(unitType, faction.id, rx, ry);
    }
  }
}
