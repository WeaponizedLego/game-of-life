import { TICK_MS, MAP_WIDTH, MAP_HEIGHT, HUB_MARGIN, INITIAL_DEPOSITS, SCALE } from './constants.js';
import { createWorld } from './core/world.js';
import { createEntity, addComponent, getComponent, resetEntityIds } from './core/entity.js';
import { createTilemap, getRandomDepositPositions, randomDepositAmount } from './map/tilemap.js';
import { createSpatialGrid } from './map/spatial-grid.js';
import { createCamera, setupCameraInput, updateCamera, worldToScreen } from './rendering/camera.js';
import { createRenderer, render } from './rendering/renderer.js';
import { getHubSprite, getDepositSprite } from './rendering/sprites.js';
import { BUILDING_DEFS } from './config/building-defs.js';
import { UNIT_DEFS } from './config/unit-defs.js';
import { STARTING_UNITS } from './config/faction-config.js';
import { updateMovement } from './systems/movement.js';
import { updateAI } from './systems/ai-runner.js';
import { updateFactionAI } from './systems/faction-ai.js';
import { updateSpawning } from './systems/spawning.js';
import { updateCleanup } from './systems/cleanup.js';
import { updateResources } from './systems/resource.js';
import { createScoreState, updateScore, setupScoreEvents } from './scoring/score.js';
import { saveHighscore, loadHighscores } from './scoring/highscore.js';
import { setupInputHandler, updateSelectionTooltip } from './input/input-handler.js';
import { setupCommandPanel } from './input/command-panel.js';
import { getConstructionSprite } from './rendering/sprites.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = createRenderer(canvas);
    this.camera = createCamera(canvas);
    this.world = null;
    this.scoreState = null;
    this.running = false;
    this.lastTime = 0;
    this.accumulator = 0;
    this.buildMode = null; // null or building type string
    this.cursorWorld = null;
    this.cursorScreen = null;
    this.paused = false;

    setupCameraInput(this.camera);
    setupInputHandler(this);
    setupCommandPanel(this);

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'p') {
        if (this.world && !this.world.gameOver) {
          this.paused = !this.paused;
          document.getElementById('pause-indicator').classList.toggle('visible', this.paused);
        }
      }
      // H = home / center on player hub
      if (e.key === 'h' && this.world) {
        const hubId = this.world.factions.get('blue').hubEntityId;
        if (hubId && this.world.entities.has(hubId)) {
          const pos = getComponent(this.world, hubId, 'position');
          const def = BUILDING_DEFS.hub;
          if (pos) {
            this.camera.x = pos.x + def.size / 2;
            this.camera.y = pos.y + def.size / 2;
          }
        }
      }
      // Escape = cancel build mode / deselect
      if (e.key === 'Escape') {
        this.buildMode = null;
        if (this.world) this.world.selectedEntity = null;
      }
    });

    // Restart button
    document.getElementById('restart-btn').addEventListener('click', () => {
      this.restart();
    });
  }

  init() {
    resetEntityIds();
    this.world = createWorld();
    this.world.mapWidth = MAP_WIDTH;
    this.world.mapHeight = MAP_HEIGHT;
    this.world.tilemap = createTilemap(MAP_WIDTH, MAP_HEIGHT);
    this.world.spatialGrid = createSpatialGrid(MAP_WIDTH, MAP_HEIGHT);
    this.world.territoryMap = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);

    this.scoreState = createScoreState();
    setupScoreEvents(this.world, this.scoreState);

    // Handle hub destruction
    this.world.events.on('hubDestroyed', (data) => {
      if (data.factionId === 'blue') {
        this.gameOver();
      } else if (data.factionId === 'red') {
        this.onEnemyHubDestroyed();
      }
    });

    // Place hubs
    this.spawnHub('blue', HUB_MARGIN, Math.floor(MAP_HEIGHT / 2));
    this.spawnHub('red', MAP_WIDTH - HUB_MARGIN - BUILDING_DEFS.hub.size, Math.floor(MAP_HEIGHT / 2));

    // Spawn starting units for each faction
    this.spawnStartingUnits('blue', HUB_MARGIN + BUILDING_DEFS.hub.size + 2, Math.floor(MAP_HEIGHT / 2));
    this.spawnStartingUnits('red', MAP_WIDTH - HUB_MARGIN - BUILDING_DEFS.hub.size - 6, Math.floor(MAP_HEIGHT / 2));

    // Place resource deposits
    const depositPositions = getRandomDepositPositions(MAP_WIDTH, MAP_HEIGHT, INITIAL_DEPOSITS);
    for (const pos of depositPositions) {
      this.spawnDeposit(pos.x, pos.y);
    }

    // Center camera on player hub
    const hubDef = BUILDING_DEFS.hub;
    this.camera.x = HUB_MARGIN + hubDef.size / 2;
    this.camera.y = MAP_HEIGHT / 2 + hubDef.size / 2;

    // Expose for debugging
    window.game = this;
  }

  spawnHub(factionId, x, y) {
    const def = BUILDING_DEFS.hub;
    const id = createEntity(this.world);
    addComponent(this.world, id, 'position', { x, y, prevX: x, prevY: y });
    addComponent(this.world, id, 'render', {
      sprite: def.getSprite(factionId),
      width: def.size,
      height: def.size,
      zIndex: def.zIndex,
    });
    addComponent(this.world, id, 'health', { current: def.hp, max: def.hp });
    addComponent(this.world, id, 'faction', { id: factionId });
    addComponent(this.world, id, 'buildingType', { type: 'hub' });
    addComponent(this.world, id, 'collidable', { width: def.size, height: def.size });
    if (def.canSpawn) {
      addComponent(this.world, id, 'spawner', {
        unitType: 'worker',
        interval: def.spawnInterval,
        timer: def.spawnInterval,
        rallyPoint: { x: x + def.size / 2, y: y + def.size + 2 },
      });
    }

    this.world.factions.get(factionId).hubEntityId = id;
    return id;
  }

  spawnUnit(type, factionId, x, y) {
    const def = UNIT_DEFS[type];
    const id = createEntity(this.world);
    addComponent(this.world, id, 'position', { x, y, prevX: x, prevY: y });
    addComponent(this.world, id, 'velocity', { vx: 0, vy: 0, speed: def.speed });
    addComponent(this.world, id, 'render', {
      sprite: def.getSprite(factionId),
      width: def.size,
      height: def.size,
      zIndex: def.zIndex,
    });
    addComponent(this.world, id, 'health', { current: def.hp, max: def.hp });
    addComponent(this.world, id, 'faction', { id: factionId });
    addComponent(this.world, id, 'unitType', { type });
    addComponent(this.world, id, 'collidable', { width: def.size, height: def.size });
    addComponent(this.world, id, 'aiState', { blackboard: {} });
    addComponent(this.world, id, 'target', { point: null, entityId: null });

    if (type === 'soldier') {
      addComponent(this.world, id, 'combat', {
        damage: def.damage,
        range: def.range,
        cooldown: def.attackCooldown,
        cooldownTimer: 0,
      });
    }
    if (type === 'miner') {
      addComponent(this.world, id, 'mining', {
        rate: def.mineRate,
        progress: 0,
        targetDeposit: null,
      });
    }
    if (type === 'worker') {
      addComponent(this.world, id, 'carrying', { resource: null, amount: 0, carriedEntity: null });
    }

    // Update faction unit counts
    const faction = this.world.factions.get(factionId);
    if (faction.unitCounts[type] !== undefined) {
      faction.unitCounts[type]++;
    }

    return id;
  }

  spawnStartingUnits(factionId, baseX, baseY) {
    const units = STARTING_UNITS[factionId];
    let offset = 0;
    for (const [type, count] of Object.entries(units)) {
      for (let i = 0; i < count; i++) {
        const x = baseX + (offset % 4) * 4;
        const y = baseY - 6 + Math.floor(offset / 4) * 4;
        this.spawnUnit(type, factionId, x, y);
        offset++;
      }
    }
  }

  spawnDeposit(x, y) {
    const id = createEntity(this.world);
    addComponent(this.world, id, 'position', { x, y, prevX: x, prevY: y });
    addComponent(this.world, id, 'render', {
      sprite: getDepositSprite(),
      width: 3,
      height: 3,
      zIndex: 2,
    });
    addComponent(this.world, id, 'resourceDeposit', {
      amount: randomDepositAmount(),
      maxAmount: 200,
    });
    addComponent(this.world, id, 'collidable', { width: 3, height: 3 });
    return id;
  }

  start() {
    this.running = true;
    this.lastTime = performance.now();
    this.accumulator = 0;
    requestAnimationFrame((t) => this.loop(t));
  }

  stop() {
    this.running = false;
  }

  loop(timestamp) {
    if (!this.running) return;

    const dt = timestamp - this.lastTime;
    this.lastTime = timestamp;
    this.accumulator += dt;

    // Fixed timestep updates (skip if paused)
    if (!this.paused) {
      while (this.accumulator >= TICK_MS) {
        this.update();
        this.accumulator -= TICK_MS;
      }
    } else {
      this.accumulator = 0;
    }

    // Render with interpolation alpha
    const alpha = this.accumulator / TICK_MS;
    updateCamera(this.camera, this.world.mapWidth, this.world.mapHeight);
    render(this.renderer, this.world, this.camera, alpha);
    this.renderBuildGhost();
    this.updateHUD();
    updateSelectionTooltip(this);

    requestAnimationFrame((t) => this.loop(t));
  }

  update() {
    if (this.world.gameOver) return;

    this.world.tick++;
    this.world.time = this.world.tick / 4; // 4 ticks per second

    // Save previous positions for interpolation
    const positions = this.world.components.get('position');
    if (positions) {
      for (const [, pos] of positions) {
        pos.prevX = pos.x;
        pos.prevY = pos.y;
      }
    }

    // System execution order:
    // 1. Territory
    this.updateTerritoryMap();
    // 2. Faction AI
    updateFactionAI(this.world);
    // 3. Spawning
    updateSpawning(this.world, this);
    // 4. Behavior tree evaluation
    updateAI(this.world);
    // 5. Resource spawning
    updateResources(this.world, this);
    // 6. Movement
    updateMovement(this.world);
    // 7. Cleanup (downed timers, dead buildings, carried units)
    updateCleanup(this.world);
    // 8. Scoring
    updateScore(this.world, this.scoreState);
  }

  updateTerritoryMap() {
    const map = this.world.territoryMap;
    map.fill(0);

    const buildings = this.world.components.get('buildingType');
    if (!buildings) return;

    for (const [entityId, building] of buildings) {
      const pos = this.world.components.get('position')?.get(entityId);
      const faction = this.world.components.get('faction')?.get(entityId);
      if (!pos || !faction) continue;

      const def = BUILDING_DEFS[building.type];
      if (!def) continue;

      const radius = def.territoryRadius;
      const cx = pos.x + def.size / 2;
      const cy = pos.y + def.size / 2;
      const bit = faction.id === 'blue' ? 1 : 2;

      const r2 = radius * radius;
      const minX = Math.max(0, Math.floor(cx - radius));
      const maxX = Math.min(this.world.mapWidth - 1, Math.ceil(cx + radius));
      const minY = Math.max(0, Math.floor(cy - radius));
      const maxY = Math.min(this.world.mapHeight - 1, Math.ceil(cy + radius));

      for (let ty = minY; ty <= maxY; ty++) {
        for (let tx = minX; tx <= maxX; tx++) {
          const dx = tx - cx;
          const dy = ty - cy;
          if (dx * dx + dy * dy <= r2) {
            map[ty * this.world.mapWidth + tx] |= bit;
          }
        }
      }
    }
  }

  updateHUD() {
    const blue = this.world.factions.get('blue');
    const el = (id) => document.getElementById(id);

    el('ui-score').textContent = this.scoreState.score;
    const mins = Math.floor(this.world.time / 60);
    const secs = Math.floor(this.world.time % 60);
    el('ui-time').textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
    el('ui-resources').textContent = Math.floor(blue.resources);
    el('ui-workers').textContent = blue.unitCounts.worker;
    el('ui-miners').textContent = blue.unitCounts.miner;
    el('ui-soldiers').textContent = blue.unitCounts.soldier;
    el('ui-medics').textContent = blue.unitCounts.medic;
    el('ui-mode').textContent = this.world.playerMode.toUpperCase();
    el('ui-tier').textContent = this.world.factions.get('red').tier;
    const stratLabels = { aggressive: 'AGG', defensive: 'DEF', gather: 'GTH' };
    el('ui-enemy-strat').textContent = stratLabels[this.world.factions.get('red').strategy] || '?';
  }

  renderBuildGhost() {
    if (!this.buildMode || !this.cursorWorld) return;
    const def = BUILDING_DEFS[this.buildMode];
    if (!def) return;

    const { ctx } = this.renderer;
    const pixelSize = SCALE * this.camera.zoom;
    const x = Math.floor(this.cursorWorld.x);
    const y = Math.floor(this.cursorWorld.y);

    const screen = worldToScreen(this.camera, x, y);

    const w = def.size * pixelSize;
    const h = def.size * pixelSize;

    // Check if placement is valid
    const blue = this.world.factions.get('blue');
    const inTerritory = this.isInBlueTerritory(x + Math.floor(def.size / 2), y + Math.floor(def.size / 2));
    const canAfford = blue.resources >= def.cost;
    const valid = inTerritory && canAfford;

    ctx.globalAlpha = 0.5;
    ctx.fillStyle = valid ? 'rgba(68,136,255,0.3)' : 'rgba(255,68,68,0.3)';
    ctx.fillRect(screen.x, screen.y, w, h);
    ctx.strokeStyle = valid ? '#4488ff' : '#ff4444';
    ctx.lineWidth = 2;
    ctx.strokeRect(screen.x, screen.y, w, h);
    ctx.globalAlpha = 1;
  }

  isInBlueTerritory(tx, ty) {
    if (tx < 0 || tx >= this.world.mapWidth || ty < 0 || ty >= this.world.mapHeight) return false;
    return !!(this.world.territoryMap[ty * this.world.mapWidth + tx] & 1);
  }

  tryPlaceBuilding(wx, wy) {
    if (!this.buildMode) return;
    const def = BUILDING_DEFS[this.buildMode];
    if (!def) return;

    const blue = this.world.factions.get('blue');
    if (blue.resources < def.cost) return; // can't afford

    // Snap to grid
    const x = Math.floor(wx);
    const y = Math.floor(wy);

    // Check bounds
    if (x < 0 || y < 0 || x + def.size >= this.world.mapWidth || y + def.size >= this.world.mapHeight) return;

    // Check territory (must be in blue territory)
    const bit = 1; // blue
    const cx = x + Math.floor(def.size / 2);
    const cy = y + Math.floor(def.size / 2);
    if (cx >= 0 && cx < this.world.mapWidth && cy >= 0 && cy < this.world.mapHeight) {
      if (!(this.world.territoryMap[cy * this.world.mapWidth + cx] & bit)) return; // not in territory
    }

    // Deduct cost
    blue.resources -= def.cost;

    // Create construction site
    const id = createEntity(this.world);
    addComponent(this.world, id, 'position', { x, y, prevX: x, prevY: y });
    addComponent(this.world, id, 'render', {
      sprite: getConstructionSprite(def.size),
      width: def.size,
      height: def.size,
      zIndex: def.zIndex,
    });
    addComponent(this.world, id, 'health', { current: def.hp, max: def.hp });
    addComponent(this.world, id, 'faction', { id: 'blue' });
    addComponent(this.world, id, 'buildingType', { type: this.buildMode });
    addComponent(this.world, id, 'collidable', { width: def.size, height: def.size });
    addComponent(this.world, id, 'constructable', {
      buildTime: def.buildTime,
      progress: 0,
      complete: false,
    });

    // Listen for build completion to update sprite and add spawner
    const buildType = this.buildMode;
    const factionId = 'blue';
    this.world.events.on('buildingComplete', (data) => {
      if (data.entityId !== id) return;
      const ren = getComponent(this.world, id, 'render');
      if (ren) {
        ren.sprite = def.getSprite(factionId);
      }
      if (def.canSpawn) {
        addComponent(this.world, id, 'spawner', {
          unitType: blue.spawnPriority,
          interval: def.spawnInterval,
          timer: def.spawnInterval,
          rallyPoint: { x: x + def.size / 2, y: y + def.size + 2 },
        });
      }
    });

    // Clear build mode after placing
    this.buildMode = null;
  }

  gameOver() {
    this.world.gameOver = true;
    const scores = saveHighscore({
      score: this.scoreState.score,
      survivalTime: this.world.time,
      enemyHubsDestroyed: this.scoreState.enemyHubsDestroyed,
    });

    const overlay = document.getElementById('game-over-overlay');
    overlay.classList.add('visible');
    document.getElementById('go-score').textContent = `Score: ${this.scoreState.score}`;
    const mins = Math.floor(this.world.time / 60);
    const secs = Math.floor(this.world.time % 60);
    document.getElementById('go-time').textContent = `Survived: ${mins}:${secs.toString().padStart(2, '0')}`;

    let hsHtml = '<h3 style="margin-top:20px;">High Scores</h3><ol>';
    for (const s of scores) {
      const m = Math.floor(s.survivalTime / 60);
      const ss = Math.floor(s.survivalTime % 60);
      hsHtml += `<li>${s.score} pts - ${m}:${ss.toString().padStart(2, '0')}</li>`;
    }
    hsHtml += '</ol>';
    document.getElementById('go-highscores').innerHTML = hsHtml;
  }

  restart() {
    document.getElementById('game-over-overlay').classList.remove('visible');
    document.getElementById('pause-indicator').classList.remove('visible');
    this.paused = false;
    this.buildMode = null;
    this.init();
  }

  onEnemyHubDestroyed() {
    // For now, just spawn a new enemy hub further away
    // Map expansion will come in a later phase
    const red = this.world.factions.get('red');
    red.tier++;

    // Spawn new hub in upper-right area
    const x = this.world.mapWidth - HUB_MARGIN - BUILDING_DEFS.hub.size;
    const y = HUB_MARGIN + Math.random() * (this.world.mapHeight - HUB_MARGIN * 2);
    this.spawnHub('red', x, Math.floor(y));

    // Give the new enemy some starting units
    this.spawnStartingUnits('red', x - 8, Math.floor(y));

    // Give bonus resources
    red.resources += 100 * red.tier;
  }
}
