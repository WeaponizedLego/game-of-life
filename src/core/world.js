import { createEventBus } from './events.js';
import { STARTING_RESOURCES } from '../constants.js';

export function createWorld() {
  return {
    entities: new Set(),
    components: new Map(),
    factions: new Map([
      ['blue', createFactionState('blue')],
      ['red', createFactionState('red')],
    ]),
    tick: 0,
    time: 0, // elapsed seconds
    gameOver: false,
    playerMode: 'auto', // 'auto' or 'manual'
    selectedEntity: null,
    events: createEventBus(),
    // These get set during init
    mapWidth: 0,
    mapHeight: 0,
    tilemap: null,
    territoryMap: null, // computed per tick
  };
}

function createFactionState(id) {
  return {
    id,
    resources: STARTING_RESOURCES,
    hubEntityId: null,
    tier: 0,
    strategy: 'aggressive', // 'aggressive' | 'defensive' | 'gather'
    spawnPriority: 'worker',
    buildQueue: [],
    unitCounts: { worker: 0, miner: 0, soldier: 0, medic: 0 },
  };
}
