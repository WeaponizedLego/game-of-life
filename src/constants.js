// Timing
export const TICK_RATE = 4;
export const TICK_MS = 1000 / TICK_RATE;

// Rendering
export const SCALE = 4;
export const DEFAULT_ZOOM = 4;
export const MIN_ZOOM = 2;
export const MAX_ZOOM = 10;

// Map
export const MAP_WIDTH = 128;
export const MAP_HEIGHT = 128;
export const GRID_CELL_SIZE = 16;

// Building sizes (in game pixels)
export const HUB_SIZE = 10;
export const BARRACKS_SIZE = 6;
export const REFINERY_SIZE = 5;
export const WALL_SIZE = 3;

// Unit sizes (in game pixels)
export const WORKER_SIZE = 2;
export const MINER_SIZE = 2;
export const SOLDIER_SIZE = 3;
export const MEDIC_SIZE = 2;

// Unit speeds (tiles per tick)
export const WORKER_SPEED = 1.5;
export const MINER_SPEED = 1.0;
export const SOLDIER_SPEED = 2.0;
export const MEDIC_SPEED = 0.5;

// Combat
export const SOLDIER_DAMAGE = 10;
export const SOLDIER_RANGE = 4;
export const SOLDIER_ATTACK_COOLDOWN = 3; // ticks

// Health
export const HUB_HP = 200;
export const BARRACKS_HP = 100;
export const REFINERY_HP = 80;
export const WALL_HP = 150;
export const WORKER_HP = 30;
export const MINER_HP = 40;
export const SOLDIER_HP = 60;
export const MEDIC_HP = 35;

// Downed state
export const DOWNED_TIMER = 40; // seconds
export const REVIVE_HP_PERCENT = 0.5;

// Resources
export const MINE_RATE = 0.25; // resource per tick
export const CARRY_CAPACITY = 1;
export const DEPOSIT_MIN = 50;
export const DEPOSIT_MAX = 200;
export const RESOURCE_SPAWN_INTERVAL = 100; // ticks between new deposit spawns
export const STARTING_RESOURCES = 50;

// Spawning
export const SPAWN_INTERVAL = 20; // ticks between unit spawns

// Territory (building radius in tiles)
export const HUB_TERRITORY_RADIUS = 20;
export const BARRACKS_TERRITORY_RADIUS = 12;
export const REFINERY_TERRITORY_RADIUS = 10;
export const WALL_TERRITORY_RADIUS = 5;
export const TERRITORY_ALPHA = 0.12;

// Scoring
export const MILESTONE_TIMES = [60, 300, 600, 1800]; // seconds
export const MILESTONE_POINTS = [100, 500, 1500, 5000];
export const RESOURCE_DELIVER_POINTS = 10;
export const ENEMY_HUB_KILL_BONUS = 2000;

// Enemy progression
export const TIER_STAT_MULTIPLIER = 0.15;
export const MAP_EXPAND_AMOUNT = 64;

// Camera
export const PAN_SPEED = 8; // pixels per frame with arrow keys

// Colors
export const COLORS = {
  blue: { primary: '#4488ff', dark: '#2244aa', light: '#88bbff', territory: 'rgba(68,136,255,' },
  red: { primary: '#bb44ff', dark: '#7722aa', light: '#dd88ff', territory: 'rgba(187,68,255,' },
  ground: '#1a2a1a',
  groundAlt: '#1e2e1e',
  deposit: '#ffcc00',
  depositDark: '#cc9900',
  wall: '#666666',
  hub: '#ffffff',
  barracks: '#aa88cc',
  refinery: '#88ccaa',
  downed: '#666666',
  selection: '#ffffff',
  healthGreen: '#44ff44',
  healthRed: '#ff4444',
  healthBg: '#333333',
};

// Initial deposit count
export const INITIAL_DEPOSITS = 8;

// Hub placement offset from map edge
export const HUB_MARGIN = 20;
