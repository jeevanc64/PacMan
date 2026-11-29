import { ACHIEVEMENTS_CATALOG, EXTRA_LIFE_SCORE } from './config.js';

const STORAGE_KEYS = {
  HIGH_SCORE: 'pacman_high_score_v1',
  LEADERBOARD: 'pacman_leaderboard_v1',
  ACHIEVEMENTS: 'pacman_achievements_v1',
  SETTINGS: 'pacman_settings_v1',
  PLAYER_NAME: 'pacman_player_name_v1',
};

function safeReadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore storage quota errors */
  }
}

/**
 * Centralized game state & progression store.
 */
export class GameStore {
  constructor() {
    this.settings = {
      volume: 0.7,
      muted: false,
      vibration: true,
      difficulty: 'NORMAL',
      startRound: 1,
      ...safeReadJSON(STORAGE_KEYS.SETTINGS, {}),
    };

    this.playerName = safeReadJSON(STORAGE_KEYS.PLAYER_NAME, 'PLAYER 1');
    this.highScore = Number(safeReadJSON(STORAGE_KEYS.HIGH_SCORE, 10000)) || 10000;
    this.leaderboard = safeReadJSON(STORAGE_KEYS.LEADERBOARD, [
      { name: 'PAC-ACE', score: 10000, round: 3, difficulty: 'NORMAL', date: '1980-05-22' },
    ]);
    this.unlockedAchievements = new Set(safeReadJSON(STORAGE_KEYS.ACHIEVEMENTS, []));

    this.resetSession();
  }

  resetSession() {
    this.gameState = 'MENU'; // 'MENU' | 'READY' | 'PLAYING' | 'GHOST_FREEZE' | 'DEATH' | 'ROUND_CLEAR' | 'GAMEOVER'
    this.score = 0;
    this.lives = 3;
    this.round = this.settings.startRound || 1;
    this.extraLifeAwarded = false;
    this.stateTimer = 0;
    this.frightenedTimer = 0;
    this.frightenedMaxMs = 8000;
    this.ghostsEatenInStreak = 0;
    this.totalGhostsEaten = 0;
    this.fruitActive = false;
    this.fruitTimer = 0;
    this.isPaused = false;
    this.newHighScoreReached = false;
  }

  updateSettings(partial) {
    this.settings = { ...this.settings, ...partial };
    safeWriteJSON(STORAGE_KEYS.SETTINGS, this.settings);
  }

  setPlayerName(name) {
    const cleaned = (name || 'PLAYER 1').toUpperCase().trim().slice(0, 12) || 'PLAYER 1';
    this.playerName = cleaned;
    safeWriteJSON(STORAGE_KEYS.PLAYER_NAME, cleaned);
    return cleaned;
  }

  addScore(points) {
    this.score += points;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.newHighScoreReached = true;
      safeWriteJSON(STORAGE_KEYS.HIGH_SCORE, this.highScore);
    }

    if (!this.extraLifeAwarded && this.score >= EXTRA_LIFE_SCORE) {
      this.extraLifeAwarded = true;
      this.lives++;
      return { extraLife: true };
    }
    return { extraLife: false };
  }

  unlockAchievement(id) {
    if (this.unlockedAchievements.has(id)) return null;
    const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === id);
    if (!def) return null;
    this.unlockedAchievements.add(id);
    safeWriteJSON(STORAGE_KEYS.ACHIEVEMENTS, [...this.unlockedAchievements]);
    return def;
  }

  getAchievementsList() {
    return ACHIEVEMENTS_CATALOG.map((a) => ({
      ...a,
      unlocked: this.unlockedAchievements.has(a.id),
    }));
  }

  saveLeaderboardEntry(nameOverride) {
    const name = this.setPlayerName(nameOverride || this.playerName);
    const entry = {
      name,
      score: this.score,
      round: this.round,
      difficulty: this.settings.difficulty,
      date: new Date().toISOString().slice(0, 10),
    };
    this.leaderboard.push(entry);
    this.leaderboard.sort((a, b) => b.score - a.score);
    this.leaderboard = this.leaderboard.slice(0, 10);
    safeWriteJSON(STORAGE_KEYS.LEADERBOARD, this.leaderboard);
    return this.leaderboard;
  }
}
