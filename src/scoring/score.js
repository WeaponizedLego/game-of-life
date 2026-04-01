import { MILESTONE_TIMES, MILESTONE_POINTS, RESOURCE_DELIVER_POINTS, ENEMY_HUB_KILL_BONUS } from '../constants.js';

export function createScoreState() {
  return {
    score: 0,
    milestoneIndex: 0,
    enemyHubsDestroyed: 0,
  };
}

export function updateScore(world, scoreState) {
  // Time-based milestones
  if (scoreState.milestoneIndex < MILESTONE_TIMES.length) {
    if (world.time >= MILESTONE_TIMES[scoreState.milestoneIndex]) {
      scoreState.score += MILESTONE_POINTS[scoreState.milestoneIndex];
      world.events.emit('milestone', {
        time: MILESTONE_TIMES[scoreState.milestoneIndex],
        points: MILESTONE_POINTS[scoreState.milestoneIndex],
      });
      scoreState.milestoneIndex++;
    }
  }
}

export function setupScoreEvents(world, scoreState) {
  world.events.on('resourceDelivered', (data) => {
    if (data.factionId === 'blue') {
      scoreState.score += RESOURCE_DELIVER_POINTS * data.amount;
    }
  });

  world.events.on('hubDestroyed', (data) => {
    if (data.factionId === 'red') {
      scoreState.score += ENEMY_HUB_KILL_BONUS;
      scoreState.enemyHubsDestroyed++;
    }
  });
}
