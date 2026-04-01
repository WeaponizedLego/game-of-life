// Faction-level AI: decides spawn priority based on strategy mode
// Runs once per tick per faction

export function runFactionCommander(factionId, world) {
  const faction = world.factions.get(factionId);
  if (!faction) return;

  const { unitCounts, resources, strategy } = faction;
  const total = unitCounts.worker + unitCounts.miner + unitCounts.soldier + unitCounts.medic;

  // Bootstrap: need at least 1 of each core type
  if (total < 3) {
    if (unitCounts.worker < 1) { faction.spawnPriority = 'worker'; return; }
    if (unitCounts.miner < 1) { faction.spawnPriority = 'miner'; return; }
    faction.spawnPriority = 'soldier';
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

// Aggressive: soldiers are the default, economy is bare minimum
function runAggressive(faction, total) {
  const { unitCounts } = faction;

  // Critical floors only — 1 miner, 1 worker, 1 medic
  if (unitCounts.miner < 1) { faction.spawnPriority = 'miner'; return; }
  if (unitCounts.worker < 1) { faction.spawnPriority = 'worker'; return; }
  if (unitCounts.medic < 1 && total > 5) { faction.spawnPriority = 'medic'; return; }

  // Soft floor: if economy is collapsing, get 1 more miner
  if (unitCounts.miner < 2 && faction.resources < 10) { faction.spawnPriority = 'miner'; return; }

  // Default: pump soldiers
  faction.spawnPriority = 'soldier';
}

// Defensive: medics and workers are the priority, soldiers fill in
function runDefensive(faction, total) {
  const { unitCounts } = faction;

  // Need at least 1 miner for income
  if (unitCounts.miner < 1) { faction.spawnPriority = 'miner'; return; }

  // Medics are the signature — keep ratio high
  if (unitCounts.medic < 1) { faction.spawnPriority = 'medic'; return; }
  if (unitCounts.medic / total < 0.20) { faction.spawnPriority = 'medic'; return; }

  // Workers for building and resource hauling
  if (unitCounts.worker / total < 0.22) { faction.spawnPriority = 'worker'; return; }

  // Miners for steady income
  if (unitCounts.miner / total < 0.18) { faction.spawnPriority = 'miner'; return; }

  // Soldiers to defend
  if (unitCounts.soldier / total < 0.25) { faction.spawnPriority = 'soldier'; return; }

  // Default: alternate medics and workers
  faction.spawnPriority = unitCounts.medic <= unitCounts.worker ? 'medic' : 'worker';
}

// Gather: miners and workers are the priority, soldiers guard
function runGather(faction, total) {
  const { unitCounts } = faction;

  // Need at least 1 soldier for protection
  if (unitCounts.soldier < 1) { faction.spawnPriority = 'soldier'; return; }

  // Miners are the signature — keep ratio very high
  if (unitCounts.miner / total < 0.35) { faction.spawnPriority = 'miner'; return; }

  // Workers to haul resources
  if (unitCounts.worker / total < 0.25) { faction.spawnPriority = 'worker'; return; }

  // 1 medic once we have some economy
  if (unitCounts.medic < 1 && total > 6) { faction.spawnPriority = 'medic'; return; }

  // Some soldiers for deposit guarding
  if (unitCounts.soldier / total < 0.15) { faction.spawnPriority = 'soldier'; return; }

  // Default: more miners and workers
  faction.spawnPriority = unitCounts.miner <= unitCounts.worker * 1.5 ? 'miner' : 'worker';
}
