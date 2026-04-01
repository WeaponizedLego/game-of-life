import { TIER_STAT_MULTIPLIER } from '../constants.js';

export function getTierMultiplier(tier) {
  return 1 + tier * TIER_STAT_MULTIPLIER;
}

export const STARTING_UNITS = {
  blue: { worker: 3, miner: 2, soldier: 1, medic: 1 },
  red: { worker: 3, miner: 2, soldier: 1, medic: 1 },
};
