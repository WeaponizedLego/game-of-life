import {
  WORKER_SIZE, MINER_SIZE, SOLDIER_SIZE, MEDIC_SIZE,
  WORKER_SPEED, MINER_SPEED, SOLDIER_SPEED, MEDIC_SPEED,
  WORKER_HP, MINER_HP, SOLDIER_HP, MEDIC_HP,
  SOLDIER_DAMAGE, SOLDIER_RANGE, SOLDIER_ATTACK_COOLDOWN,
  MINE_RATE, CARRY_CAPACITY,
} from '../constants.js';
import {
  getWorkerSprite, getMinerSprite, getSoldierSprite, getMedicSprite,
} from '../rendering/sprites.js';

export const UNIT_DEFS = {
  worker: {
    size: WORKER_SIZE,
    speed: WORKER_SPEED,
    hp: WORKER_HP,
    cost: 10,
    getSprite: getWorkerSprite,
    zIndex: 3,
  },
  miner: {
    size: MINER_SIZE,
    speed: MINER_SPEED,
    hp: MINER_HP,
    cost: 15,
    mineRate: MINE_RATE,
    getSprite: getMinerSprite,
    zIndex: 3,
  },
  soldier: {
    size: SOLDIER_SIZE,
    speed: SOLDIER_SPEED,
    hp: SOLDIER_HP,
    cost: 20,
    damage: SOLDIER_DAMAGE,
    range: SOLDIER_RANGE,
    attackCooldown: SOLDIER_ATTACK_COOLDOWN,
    getSprite: getSoldierSprite,
    zIndex: 4,
  },
  medic: {
    size: MEDIC_SIZE,
    speed: MEDIC_SPEED,
    hp: MEDIC_HP,
    cost: 25,
    getSprite: getMedicSprite,
    zIndex: 3,
  },
};
