const STORAGE_KEY = 'pixel-factions-highscores';

export function loadHighscores() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveHighscore(entry) {
  const scores = loadHighscores();
  scores.push({
    score: entry.score,
    survivalTime: entry.survivalTime,
    enemyHubsDestroyed: entry.enemyHubsDestroyed,
    date: new Date().toISOString(),
  });
  // Keep top 10
  scores.sort((a, b) => b.score - a.score);
  scores.length = Math.min(scores.length, 10);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
  return scores;
}
