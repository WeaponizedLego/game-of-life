// Faction-level AI: decides spawn priority based on strategy mode
// Runs once per tick per faction

export function runFactionCommander(factionId, world) {
  const faction = world.factions.get(factionId);
  if (!faction) return;

  const { unitCounts, resources, strategy } = faction;
  const total = unitCounts.worker + unitCounts.miner + unitCounts.soldier + unitCounts.medic;

  // Early game: bootstrap minimum economy regardless of strategy
  if (total < 4) {
    if (unitCounts.miner < 1) { faction.spawnPriority = 'miner'; return; }
    if (unitCounts.worker < 1) { faction.spawnPriority = 'worker'; return; }
    if (unitCounts.soldier < 1) { faction.spawnPriority = 'soldier'; return; }
    faction.spawnPriority = 'miner';
    return;
  }

  // Ensure at least 1 medic always
  if (unitCounts.medic < 1) {
    faction.spawnPriority = 'medic';
    return;
  }

  switch (strategy) {
    case 'aggressive':
      runAggressive(faction, total);
      break;
    case 'defensive':
      runDefensive(faction, total);
      break;
    case 'gather':
      runGather(faction, total);
      break;
    default:
      runAggressive(faction, total);
  }
}

// Aggressive: heavy soldiers, push toward enemy
// Target ratio: soldiers 50%, miners 20%, workers 15%, medics 15%
function runAggressive(faction, total) {
  const { unitCounts } = faction;
  const soldierRatio = unitCounts.soldier / total;
  const minerRatio = unitCounts.miner / total;
  const workerRatio = unitCounts.worker / total;

  // Keep minimum economy running
  if (minerRatio < 0.15) {
    faction.spawnPriority = 'miner';
  } else if (workerRatio < 0.12) {
    faction.spawnPriority = 'worker';
  } else if (unitCounts.medic < 2 && total > 10) {
    faction.spawnPriority = 'medic';
  } else {
    // Pump soldiers
    faction.spawnPriority = 'soldier';
  }
}

// Defensive: build up base, medics, walls; soldiers defend
// Target ratio: soldiers 30%, miners 20%, workers 25%, medics 25%
function runDefensive(faction, total) {
  const { unitCounts } = faction;
  const medicRatio = unitCounts.medic / total;
  const workerRatio = unitCounts.worker / total;
  const minerRatio = unitCounts.miner / total;
  const soldierRatio = unitCounts.soldier / total;

  if (minerRatio < 0.18) {
    faction.spawnPriority = 'miner';
  } else if (workerRatio < 0.22) {
    faction.spawnPriority = 'worker';
  } else if (medicRatio < 0.18) {
    faction.spawnPriority = 'medic';
  } else if (soldierRatio < 0.28) {
    faction.spawnPriority = 'soldier';
  } else {
    // Cycle between medics and workers for defense
    faction.spawnPriority = unitCounts.medic <= unitCounts.worker ? 'medic' : 'worker';
  }
}

// Gather: heavy miners and workers, soldiers guard deposits
// Target ratio: miners 35%, workers 25%, soldiers 25%, medics 15%
function runGather(faction, total) {
  const { unitCounts } = faction;
  const minerRatio = unitCounts.miner / total;
  const workerRatio = unitCounts.worker / total;
  const soldierRatio = unitCounts.soldier / total;

  if (minerRatio < 0.30) {
    faction.spawnPriority = 'miner';
  } else if (workerRatio < 0.22) {
    faction.spawnPriority = 'worker';
  } else if (soldierRatio < 0.20) {
    faction.spawnPriority = 'soldier';
  } else if (unitCounts.medic < 2) {
    faction.spawnPriority = 'medic';
  } else {
    // More miners and workers
    faction.spawnPriority = unitCounts.miner <= unitCounts.worker ? 'miner' : 'worker';
  }
}
