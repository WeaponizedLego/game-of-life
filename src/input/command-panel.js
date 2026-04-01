import { BUILDING_DEFS } from '../config/building-defs.js';

export function setupCommandPanel(game) {
  const panel = document.getElementById('ui-panel');

  // Strategy section (visible in both auto and manual mode)
  const strategySection = document.createElement('div');
  strategySection.id = 'strategy-section';
  strategySection.innerHTML = `
    <div class="divider"></div>
    <div style="margin-bottom:4px;color:#fff;font-size:12px;">STRATEGY</div>
    <div id="strategy-buttons" style="display:flex;gap:4px;"></div>
  `;
  panel.appendChild(strategySection);

  const strategyContainer = strategySection.querySelector('#strategy-buttons');
  const strategies = [
    { id: 'aggressive', label: 'AGG', title: 'Aggressive: push soldiers toward enemy' },
    { id: 'defensive', label: 'DEF', title: 'Defensive: protect base, build defenses' },
    { id: 'gather', label: 'GTH', title: 'Gather: secure deposits, build economy' },
  ];
  for (const strat of strategies) {
    const btn = document.createElement('button');
    btn.textContent = strat.label;
    btn.title = strat.title;
    btn.dataset.type = strat.id;
    btn.style.cssText = 'background:#333;color:#ccc;border:1px solid #555;padding:2px 6px;cursor:pointer;font-family:inherit;font-size:11px;border-radius:3px;flex:1;';
    btn.addEventListener('click', () => {
      const faction = game.world.factions.get('blue');
      faction.strategy = strat.id;
      updateHighlight(strategyContainer, strat.id);
    });
    strategyContainer.appendChild(btn);
  }
  // Highlight default
  updateHighlight(strategyContainer, 'aggressive');

  // Add manual mode controls container
  const controls = document.createElement('div');
  controls.id = 'manual-controls';
  controls.style.display = 'none';
  controls.innerHTML = `
    <div class="divider"></div>
    <div style="margin-bottom:4px;color:#fff;font-size:12px;">BUILD</div>
    <div id="build-buttons" style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;"></div>
    <div style="margin-bottom:4px;color:#fff;font-size:12px;">SPAWN PRIORITY</div>
    <div id="spawn-buttons" style="display:flex;gap:4px;"></div>
  `;
  panel.appendChild(controls);

  // Build buttons
  const buildContainer = controls.querySelector('#build-buttons');
  const buildableTypes = ['barracks', 'refinery', 'wall'];
  for (const type of buildableTypes) {
    const def = BUILDING_DEFS[type];
    const btn = document.createElement('button');
    btn.textContent = `${type} (${def.cost})`;
    btn.style.cssText = 'background:#333;color:#ccc;border:1px solid #555;padding:2px 6px;cursor:pointer;font-family:inherit;font-size:11px;border-radius:3px;';
    btn.addEventListener('click', () => {
      if (game.buildMode === type) {
        game.buildMode = null;
        btn.style.borderColor = '#555';
      } else {
        game.buildMode = type;
        for (const b of buildContainer.children) b.style.borderColor = '#555';
        btn.style.borderColor = '#88bbff';
      }
    });
    buildContainer.appendChild(btn);
  }

  // Spawn priority buttons
  const spawnContainer = controls.querySelector('#spawn-buttons');
  const spawnTypes = ['worker', 'miner', 'soldier', 'medic'];
  for (const type of spawnTypes) {
    const btn = document.createElement('button');
    btn.textContent = type;
    btn.dataset.type = type;
    btn.style.cssText = 'background:#333;color:#ccc;border:1px solid #555;padding:2px 6px;cursor:pointer;font-family:inherit;font-size:11px;border-radius:3px;';
    btn.addEventListener('click', () => {
      const faction = game.world.factions.get('blue');
      faction.spawnPriority = type;
      updateHighlight(spawnContainer, type);
    });
    spawnContainer.appendChild(btn);
  }

  // Mode toggle button
  const modeBtn = document.createElement('button');
  modeBtn.id = 'mode-toggle';
  modeBtn.textContent = 'Switch to MANUAL';
  modeBtn.style.cssText = 'background:#333;color:#ccc;border:1px solid #555;padding:4px 8px;cursor:pointer;font-family:inherit;font-size:11px;border-radius:3px;margin-top:6px;width:100%;';
  modeBtn.addEventListener('click', () => {
    if (game.world.playerMode === 'auto') {
      game.world.playerMode = 'manual';
      modeBtn.textContent = 'Switch to AUTO';
      controls.style.display = 'block';
      updateHighlight(spawnContainer, game.world.factions.get('blue').spawnPriority);
    } else {
      game.world.playerMode = 'auto';
      modeBtn.textContent = 'Switch to MANUAL';
      controls.style.display = 'none';
      game.buildMode = null;
    }
  });

  panel.appendChild(modeBtn);
}

function updateHighlight(container, activeType) {
  for (const btn of container.children) {
    btn.style.borderColor = btn.dataset.type === activeType ? '#88bbff' : '#555';
  }
}
