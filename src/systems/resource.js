import { RESOURCE_SPAWN_INTERVAL } from '../constants.js';

let spawnTimer = RESOURCE_SPAWN_INTERVAL;

export function updateResources(world, game) {
  // Periodically spawn new resource deposits
  spawnTimer--;
  if (spawnTimer <= 0) {
    spawnTimer = RESOURCE_SPAWN_INTERVAL;

    const x = 10 + Math.random() * (world.mapWidth - 20);
    const y = 10 + Math.random() * (world.mapHeight - 20);
    game.spawnDeposit(Math.floor(x), Math.floor(y));
  }
}

export function resetResourceTimer() {
  spawnTimer = RESOURCE_SPAWN_INTERVAL;
}
