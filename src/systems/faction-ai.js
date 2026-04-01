import { runFactionCommander } from '../ai/trees/faction-commander.js';
import { query, getComponent } from '../core/entity.js';

export function updateFactionAI(world) {
  for (const [factionId] of world.factions) {
    // In manual mode, skip the player faction's commander
    if (world.playerMode === 'manual' && factionId === 'blue') continue;

    // Enemy NPC: dynamically evaluate and switch strategy
    if (factionId === 'red') {
      evaluateEnemyStrategy(world);
    }

    runFactionCommander(factionId, world);
  }
}

// Evaluate map control and pick the best strategy for the enemy
// Runs every 20 ticks (~5 seconds) to avoid jittery switching
function evaluateEnemyStrategy(world) {
  if (world.tick % 20 !== 0) return;

  const red = world.factions.get('red');
  const blue = world.factions.get('blue');
  if (!red || !blue) return;

  const redTotal = red.unitCounts.worker + red.unitCounts.miner + red.unitCounts.soldier + red.unitCounts.medic;
  const blueTotal = blue.unitCounts.worker + blue.unitCounts.miner + blue.unitCounts.soldier + blue.unitCounts.medic;

  // Count buildings per faction
  let redBuildings = 0;
  let blueBuildings = 0;
  const buildings = query(world, 'buildingType', 'faction');
  for (const id of buildings) {
    const faction = getComponent(world, id, 'faction');
    if (faction.id === 'red') redBuildings++;
    else if (faction.id === 'blue') blueBuildings++;
  }

  // Count territory control (sample every 8th tile for performance)
  let redTerritory = 0;
  let blueTerritory = 0;
  if (world.territoryMap) {
    const step = 8;
    for (let i = 0; i < world.territoryMap.length; i += step) {
      if (world.territoryMap[i] & 2) redTerritory++;
      if (world.territoryMap[i] & 1) blueTerritory++;
    }
  }

  // Compute strength score for red faction
  // Higher = stronger position
  const armyStrength = red.unitCounts.soldier * 3 + red.unitCounts.medic * 2;
  const economyStrength = red.resources / 20 + red.unitCounts.miner * 2 + red.unitCounts.worker;
  const territoryStrength = (redTerritory / Math.max(1, redTerritory + blueTerritory)) * 10;
  const buildingStrength = redBuildings * 3;
  const unitAdvantage = (redTotal - blueTotal) * 2;

  const totalStrength = armyStrength + economyStrength + territoryStrength + buildingStrength + unitAdvantage;

  // Thresholds for strategy switching
  if (totalStrength < 15) {
    // Weak position: focus on defense and survival
    red.strategy = 'defensive';
  } else if (totalStrength < 30) {
    // Moderate: build up economy
    red.strategy = 'gather';
  } else {
    // Strong: go on the offensive
    red.strategy = 'aggressive';
  }
}
