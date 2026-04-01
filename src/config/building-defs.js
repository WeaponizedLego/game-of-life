import {
  HUB_SIZE, BARRACKS_SIZE, REFINERY_SIZE, WALL_SIZE,
  HUB_HP, BARRACKS_HP, REFINERY_HP, WALL_HP,
  HUB_TERRITORY_RADIUS, BARRACKS_TERRITORY_RADIUS,
  REFINERY_TERRITORY_RADIUS, WALL_TERRITORY_RADIUS,
  SPAWN_INTERVAL,
} from '../constants.js';
import {
  getHubSprite, getBarracksSprite, getRefinerySprite, getWallSprite,
} from '../rendering/sprites.js';

export const BUILDING_DEFS = {
  hub: {
    size: HUB_SIZE,
    hp: HUB_HP,
    cost: 0,
    buildTime: 0,
    territoryRadius: HUB_TERRITORY_RADIUS,
    getSprite: getHubSprite,
    zIndex: 1,
    canSpawn: true,
    spawnInterval: SPAWN_INTERVAL,
  },
  barracks: {
    size: BARRACKS_SIZE,
    hp: BARRACKS_HP,
    cost: 30,
    buildTime: 40, // ticks
    territoryRadius: BARRACKS_TERRITORY_RADIUS,
    getSprite: getBarracksSprite,
    zIndex: 1,
    canSpawn: true,
    spawnInterval: SPAWN_INTERVAL,
  },
  refinery: {
    size: REFINERY_SIZE,
    hp: REFINERY_HP,
    cost: 25,
    buildTime: 30,
    territoryRadius: REFINERY_TERRITORY_RADIUS,
    getSprite: getRefinerySprite,
    zIndex: 1,
    canSpawn: false,
  },
  wall: {
    size: WALL_SIZE,
    hp: WALL_HP,
    cost: 10,
    buildTime: 10,
    territoryRadius: WALL_TERRITORY_RADIUS,
    getSprite: getWallSprite,
    zIndex: 1,
    canSpawn: false,
  },
};
