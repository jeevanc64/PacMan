import { FRUITS } from './config.js';

export class GameUI {
  constructor() {
    this.screenMenu = document.getElementById('screen-menu');
    this.screenGame = document.getElementById('screen-game');

    this.scoreDisplay = document.getElementById('scoreDisplay');
    this.highScoreDisplay = document.getElementById('highScoreDisplay');
    this.roundDisplay = document.getElementById('roundDisplay');
    this.livesContainer = document.getElementById('livesContainer');
    this.fruitContainer = document.getElementById('fruitTrackContainer');
    this.frightenedBarContainer = document.getElementById('frightenedBarContainer');
    this.frightenedBar = document.getElementById('frightenedBar');
    this.frightenedTimerLabel = document.getElementById('frightenedTimerLabel');

    this.overlayReady = document.getElementById('overlayReady');
    this.overlayGameOver = document.getElementById('overlayGameOver');
    this.overlayVictory = document.getElementById('overlayVictory');

    this.finalScoreEl = document.getElementById('finalScore');
    this.finalHighScoreEl = document.getElementById('finalHighScore');
    this.finalRoundEl = document.getElementById('finalRound');
    this.newHighBadge = document.getElementById('newHighBadge');
    this.gameOverNameInput = document.getElementById('gameOverNameInput');

    this.pauseBtn = document.getElementById('pauseBtn');
    this.desktopPauseBtn = document.getElementById('desktopPauseBtn');
    this.soundIcon = document.getElementById('soundIcon');
    this.fpsCounter = document.getElementById('fpsCounter');
    this.desktopFpsCounter = document.getElementById('desktopFpsCounter');
    this.perfStatsEl = document.getElementById('perfStats');

    this.modalSettings = document.getElementById('modal-settings');
    this.modalLeaderboard = document.getElementById('modal-leaderboard');
    this.modalAchievements = document.getElementById('modal-achievements');
    this.achievementToast = document.getElementById('achievement-toast');

    this._lastLives = -1;
    this._lastRound = -1;
    this._toastTimer = null;
  }

  showScreen(name) {
    if (this.screenMenu) this.screenMenu.classList.toggle('app-screen--active', name === 'menu');
    if (this.screenGame) this.screenGame.classList.toggle('app-screen--active', name === 'game');
  }

  resetCache() {
    this._lastLives = -1;
    this._lastRound = -1;
  }

  update({ score, highScore, round, lives, frightenedTimer, frightenedMaxMs = 8000 }) {
    if (this.scoreDisplay) this.scoreDisplay.textContent = score.toString().padStart(2, '0');
    if (this.highScoreDisplay) this.highScoreDisplay.textContent = highScore.toString().padStart(2, '0');
    if (this.roundDisplay) this.roundDisplay.textContent = round.toString().padStart(2, '0');

    if (lives !== this._lastLives && this.livesContainer) {
      this._lastLives = lives;
      this.livesContainer.innerHTML = '';
      for (let i = 0; i < Math.max(0, lives); i++) {
        const div = document.createElement('div');
        div.className = 'life-icon';
        div.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 10 10l-10-3z"/></svg>`;
        this.livesContainer.appendChild(div);
      }
    }

    if (round !== this._lastRound && this.fruitContainer) {
      this._lastRound = round;
      this.fruitContainer.innerHTML = '';
      FRUITS.slice(0, Math.min(round, 7)).forEach((f) => {
        const span = document.createElement('span');
        span.className = 'fruit-badge';
        span.title = `${f.name} (${f.pts} pts)`;
        span.textContent = f.icon;
        this.fruitContainer.appendChild(span);
      });
    }

    if (this.frightenedBarContainer && this.frightenedBar) {
      if (frightenedTimer > 0) {
        this.frightenedBarContainer.style.opacity = '1';
        const pct = Math.max(0, Math.min(100, (frightenedTimer / frightenedMaxMs) * 100));
        this.frightenedBar.style.width = `${pct}%`;
        this.frightenedBar.classList.toggle('danger', frightenedTimer < 2200);
        if (this.frightenedTimerLabel) {
          this.frightenedTimerLabel.textContent = `${(frightenedTimer / 1000).toFixed(1)}s`;
        }
      } else {
        this.frightenedBarContainer.style.opacity = '0';
      }
    }
  }

  setOverlay(state, { score = 0, highScore = 0, round = 1, newHigh = false, playerName = 'PLAYER 1' } = {}) {
    if (this.overlayReady) this.overlayReady.classList.toggle('hidden', state !== 'READY');
    if (this.overlayGameOver) this.overlayGameOver.classList.toggle('hidden', state !== 'GAMEOVER');
    if (this.overlayVictory) this.overlayVictory.classList.toggle('hidden', state !== 'ROUND_CLEAR');

    if (state === 'GAMEOVER') {
      if (this.finalScoreEl) this.finalScoreEl.textContent = score.toString().padStart(6, '0');
      if (this.finalHighScoreEl) this.finalHighScoreEl.textContent = highScore.toString().padStart(6, '0');
      if (this.finalRoundEl) this.finalRoundEl.textContent = round.toString().padStart(2, '0');
      if (this.newHighBadge) this.newHighBadge.classList.toggle('hidden', !newHigh);
      if (this.gameOverNameInput) this.gameOverNameInput.value = playerName;
    }
  }

  setPaused(isPaused) {
    const label = isPaused ? 'RESUME' : 'PAUSE';
    if (this.pauseBtn) {
      this.pauseBtn.textContent = label;
      this.pauseBtn.classList.toggle('paused', isPaused);
    }
    if (this.desktopPauseBtn) {
      this.desktopPauseBtn.textContent = label;
      this.desktopPauseBtn.classList.toggle('paused', isPaused);
    }
  }

  setSoundEnabled(enabled) {
    if (this.soundIcon) this.soundIcon.textContent = enabled ? '🔊' : '🔇';
  }

  setProfiler(profile) {
    const fpsText = `${profile.fps} FPS`;
    if (this.fpsCounter) this.fpsCounter.textContent = fpsText;
    if (this.desktopFpsCounter) this.desktopFpsCounter.textContent = fpsText;
    if (this.perfStatsEl) {
      const mem = profile.heapUsedMB != null ? ` | ${profile.heapUsedMB} MB` : '';
      this.perfStatsEl.textContent = `UPD ${profile.updateMs.toFixed(2)}ms | RND ${profile.renderMs.toFixed(2)}ms${mem}`;
    }
  }

  renderLeaderboard(entries) {
    const tbody = document.getElementById('leaderboardBody');
    if (!tbody) return;
    tbody.innerHTML = entries
      .map(
        (e, i) => `
      <tr>
        <td>#${i + 1}</td>
        <td>${e.name}</td>
        <td>${e.score}</td>
        <td>R${String(e.round).padStart(2, '0')}</td>
        <td>${e.difficulty}</td>
      </tr>`
      )
      .join('');
  }

  renderAchievements(list) {
    const grid = document.getElementById('achievementsGrid');
    if (!grid) return;
    grid.innerHTML = list
      .map(
        (a) => `
      <div class="ach-card ${a.unlocked ? 'ach-card--unlocked' : 'ach-card--locked'}">
        <div class="ach-icon">${a.unlocked ? '🏆' : '🔒'}</div>
        <div class="ach-title">${a.title}</div>
        <div class="ach-desc">${a.desc}</div>
      </div>`
      )
      .join('');
  }

  openModal(modalName) {
    this.closeModals();
    if (modalName === 'settings' && this.modalSettings) this.modalSettings.classList.remove('hidden');
    if (modalName === 'leaderboard' && this.modalLeaderboard) this.modalLeaderboard.classList.remove('hidden');
    if (modalName === 'achievements' && this.modalAchievements) this.modalAchievements.classList.remove('hidden');
  }

  closeModals() {
    this.modalSettings?.classList.add('hidden');
    this.modalLeaderboard?.classList.add('hidden');
    this.modalAchievements?.classList.add('hidden');
  }

  showAchievementToast(achievement) {
    if (!this.achievementToast) return;
    clearTimeout(this._toastTimer);
    this.achievementToast.innerHTML = `
      <div class="toast-icon">🏆</div>
      <div class="toast-body">
        <div class="toast-label">ACHIEVEMENT UNLOCKED</div>
        <div class="toast-title">${achievement.title}</div>
        <div class="toast-desc">${achievement.desc}</div>
      </div>`;
    this.achievementToast.classList.add('visible');
    this._toastTimer = setTimeout(() => {
      this.achievementToast.classList.remove('visible');
    }, 3500);
  }
}
