import { screenToWorld } from '../rendering/camera.js';
import { getComponent, hasComponent, query } from '../core/entity.js';

export function setupInputHandler(game) {
  const canvas = game.canvas;
  const camera = game.camera;

  // Left-click: minimap nav, place building, or select entity
  canvas.addEventListener('click', (e) => {
    if (e.button !== 0) return;
    if (camera.isPanning) return;

    // Check if click is on minimap (bottom-right corner)
    const mmSize = 140;
    const margin = 12;
    const mmX = canvas.width - mmSize - margin;
    const mmY = canvas.height - mmSize - margin;

    if (e.offsetX >= mmX && e.offsetX <= mmX + mmSize &&
        e.offsetY >= mmY && e.offsetY <= mmY + mmSize) {
      // Click on minimap: pan camera to that position
      const world = game.world;
      const relX = (e.offsetX - mmX) / mmSize;
      const relY = (e.offsetY - mmY) / mmSize;
      camera.x = relX * world.mapWidth;
      camera.y = relY * world.mapHeight;
      return;
    }

    const worldPos = screenToWorld(camera, e.offsetX, e.offsetY);

    // If in build mode, try to place building
    if (game.buildMode) {
      game.tryPlaceBuilding(worldPos.x, worldPos.y);
      return;
    }

    // Otherwise, try to select an entity
    selectEntityAt(game, worldPos.x, worldPos.y);
  });

  // Mouse move: update cursor world position for build ghost
  canvas.addEventListener('mousemove', (e) => {
    game.cursorScreen = { x: e.offsetX, y: e.offsetY };
    game.cursorWorld = screenToWorld(camera, e.offsetX, e.offsetY);
  });
}

function selectEntityAt(game, wx, wy) {
  const world = game.world;
  let bestId = null;
  let bestDist = Infinity;

  // Check all entities with position and render components
  const entities = query(world, 'position', 'render');
  for (const id of entities) {
    const pos = getComponent(world, id, 'position');
    const ren = getComponent(world, id, 'render');
    if (!pos || !ren) continue;

    // Check if click is within entity bounds
    if (wx >= pos.x && wx <= pos.x + ren.width &&
        wy >= pos.y && wy <= pos.y + ren.height) {
      const dx = wx - (pos.x + ren.width / 2);
      const dy = wy - (pos.y + ren.height / 2);
      const dist = dx * dx + dy * dy;
      if (dist < bestDist) {
        bestDist = dist;
        bestId = id;
      }
    }
  }

  world.selectedEntity = bestId;
  updateSelectionTooltip(game);
}

export function updateSelectionTooltip(game) {
  const tooltip = document.getElementById('selection-tooltip');
  const world = game.world;

  if (world.selectedEntity === null || !world.entities.has(world.selectedEntity)) {
    tooltip.classList.remove('visible');
    world.selectedEntity = null;
    return;
  }

  const id = world.selectedEntity;
  const health = getComponent(world, id, 'health');
  const faction = getComponent(world, id, 'faction');
  const unitType = getComponent(world, id, 'unitType');
  const buildingType = getComponent(world, id, 'buildingType');
  const downed = getComponent(world, id, 'downed');
  const carrying = getComponent(world, id, 'carrying');
  const mining = getComponent(world, id, 'mining');
  const deposit = getComponent(world, id, 'resourceDeposit');
  const spawner = getComponent(world, id, 'spawner');

  let lines = [];

  // Type and faction
  if (unitType) {
    const fLabel = faction ? faction.id.toUpperCase() : '?';
    lines.push(`<b>${unitType.type.toUpperCase()}</b> (${fLabel})`);
  } else if (buildingType) {
    const fLabel = faction ? faction.id.toUpperCase() : '?';
    lines.push(`<b>${buildingType.type.toUpperCase()}</b> (${fLabel})`);
  } else if (deposit) {
    lines.push(`<b>DEPOSIT</b>`);
  }

  // Health
  if (health) {
    const pct = Math.round((health.current / health.max) * 100);
    const color = pct > 50 ? '#44ff44' : '#ff4444';
    lines.push(`HP: <span style="color:${color}">${health.current}/${health.max}</span>`);
  }

  // Downed state
  if (downed) {
    lines.push(`<span style="color:#ff8844">DOWNED (${downed.timer.toFixed(1)}s)</span>`);
  }

  // Carrying
  if (carrying) {
    if (carrying.carriedEntity) {
      lines.push(`Carrying: downed unit`);
    } else if (carrying.amount > 0) {
      lines.push(`Carrying: ${carrying.amount} ${carrying.resource}`);
    }
  }

  // Mining
  if (mining && mining.targetDeposit) {
    lines.push(`Mining...`);
  }

  // Resource deposit
  if (deposit) {
    lines.push(`Remaining: ${deposit.amount}`);
  }

  // Spawner
  if (spawner) {
    lines.push(`Spawning: ${spawner.unitType} (${spawner.timer} ticks)`);
  }

  // Current action from blackboard
  if (unitType && !downed) {
    const aiState = getComponent(world, id, 'aiState');
    if (aiState && aiState.blackboard) {
      const bb = aiState.blackboard;
      if (bb.mineTarget) lines.push(`Action: Mining`);
      else if (bb.attackTarget) lines.push(`Action: Attacking`);
      else if (bb.pickupTarget) lines.push(`Action: Collecting`);
      else if (bb.depositTarget) lines.push(`Action: Delivering`);
      else if (bb.buildTarget) lines.push(`Action: Building`);
      else if (bb.healTarget) lines.push(`Action: Healing`);
      else if (bb.rescueTarget) lines.push(`Action: Rescuing`);
      else if (bb.wanderTarget) lines.push(`Action: Wandering`);
      else lines.push(`Action: Idle`);
    }
  }

  tooltip.innerHTML = lines.join('<br>');
  tooltip.classList.add('visible');

  // Position tooltip near the cursor
  if (game.cursorScreen) {
    tooltip.style.left = (game.cursorScreen.x + 20) + 'px';
    tooltip.style.top = (game.cursorScreen.y - 10) + 'px';
  }
}
