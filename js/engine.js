import { COLORS, DIR, FRUITS, GRID, TIMERS, getRoundConfig } from './config.js';
import { GameStore } from './state.js';
import { GameMap, TILE } from './map.js';
import { Pacman } from './entities/pacman.js';
import { GhostManager } from './entities/ghost.js';
import { ArcadeAudio } from './audio.js';
import { Renderer, vibrate } from './renderer.js';
import { GameUI } from './ui.js';

export class GameEngine {
  constructor() {
    this.store = new GameStore();
    this.sound = new ArcadeAudio();
    this.sound.setVolume(this.store.settings.volume);
    this.sound.setMuted(this.store.settings.muted);

    this.ui = new GameUI();
    this.ui.setSoundEnabled(!this.store.settings.muted);

    this.canvas = document.getElementById('pacmanCanvas');
    this.renderer = new Renderer(this.canvas);
    this.map = new GameMap();
    this.roundCfg = getRoundConfig(this.store.round, this.store.settings.difficulty);
    this.pacman = new Pacman();
    this.ghostManager = new GhostManager(this.roundCfg);

    // Fixed-timestep & profiler state
    this.accumulator = 0;
    this.lastTime = performance.now();
    this.frameCount = 0;
    this.lastFpsUpdate = performance.now();
    this.profile = {
      fps: 60,
      updateMs: 0,
      renderMs: 0,
      heapUsedMB: null,
    };

    this.bindMenuAndModals();
    this.bindGameInputs();
    this.syncMenuControls();
    this.ui.showScreen('menu');

    requestAnimationFrame((t) => this.loop(t));
  }

  syncMenuControls() {
    const nameInput = document.getElementById('menuPlayerName');
    if (nameInput) nameInput.value = this.store.playerName;

    const levelSelect = document.getElementById('menuLevelSelect');
    if (levelSelect) levelSelect.value = String(this.store.settings.startRound || 1);

    document.querySelectorAll('[data-difficulty]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.difficulty === this.store.settings.difficulty);
    });

    const volSlider = document.getElementById('volumeSlider');
    const volLabel = document.getElementById('volumeValue');
    if (volSlider) volSlider.value = String(Math.round(this.store.settings.volume * 100));
    if (volLabel) volLabel.textContent = `${Math.round(this.store.settings.volume * 100)}%`;

    const muteToggle = document.getElementById('settingsMuteToggle');
    if (muteToggle) muteToggle.checked = Boolean(this.store.settings.muted);

    const vibToggle = document.getElementById('settingsVibrationToggle');
    if (vibToggle) vibToggle.checked = Boolean(this.store.settings.vibration);

    const menuHigh = document.getElementById('menuHighScore');
    if (menuHigh) menuHigh.textContent = String(this.store.highScore).padStart(5, '0');
  }

  bindMenuAndModals() {
    document.getElementById('btnPlayGame')?.addEventListener('click', () => {
      this.sound.init();
      this.startGame();
    });

    document.getElementById('menuPlayerName')?.addEventListener('input', (e) => {
      this.store.setPlayerName(e.target.value);
    });

    document.getElementById('menuLevelSelect')?.addEventListener('change', (e) => {
      this.store.updateSettings({ startRound: Number(e.target.value) || 1 });
    });

    document.querySelectorAll('[data-difficulty]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.store.updateSettings({ difficulty: btn.dataset.difficulty });
        this.syncMenuControls();
      });
    });

    document.getElementById('btnOpenSettings')?.addEventListener('click', () => {
      this.syncMenuControls();
      this.ui.openModal('settings');
    });

    document.getElementById('btnOpenLeaderboard')?.addEventListener('click', () => {
      this.ui.renderLeaderboard(this.store.leaderboard);
      this.ui.openModal('leaderboard');
    });

    document.getElementById('btnOpenAchievements')?.addEventListener('click', () => {
      this.ui.renderAchievements(this.store.getAchievementsList());
      this.ui.openModal('achievements');
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => this.ui.closeModals());
    });

    document.getElementById('volumeSlider')?.addEventListener('input', (e) => {
      const vol = Number(e.target.value) / 100;
      this.sound.init();
      this.sound.setVolume(vol);
      this.store.updateSettings({ volume: vol });
      const volLabel = document.getElementById('volumeValue');
      if (volLabel) volLabel.textContent = `${e.target.value}%`;
    });

    document.getElementById('settingsMuteToggle')?.addEventListener('change', (e) => {
      this.sound.init();
      this.sound.setMuted(e.target.checked);
      this.store.updateSettings({ muted: e.target.checked });
      this.ui.setSoundEnabled(!e.target.checked);
    });

    document.getElementById('settingsVibrationToggle')?.addEventListener('change', (e) => {
      this.store.updateSettings({ vibration: e.target.checked });
    });

    document.getElementById('btnFullscreenMenu')?.addEventListener('click', () => this.toggleFullscreen());
    document.getElementById('btnFullscreenGame')?.addEventListener('click', () => this.toggleFullscreen());
  }

  bindGameInputs() {
    document.getElementById('soundToggleBtn')?.addEventListener('click', () => {
      this.sound.init();
      const enabled = this.sound.toggle();
      this.store.updateSettings({ muted: !enabled });
      this.ui.setSoundEnabled(enabled);
    });

    document.getElementById('restartBtn')?.addEventListener('click', () => this.startGame());
    document.getElementById('btnSaveScore')?.addEventListener('click', () => {
      const nameInput = document.getElementById('gameOverNameInput');
      const entries = this.store.saveLeaderboardEntry(nameInput?.value);
      this.ui.renderLeaderboard(entries);
      this.ui.openModal('leaderboard');
    });
    document.getElementById('btnGameOverMenu')?.addEventListener('click', () => this.returnToMenu());
    document.getElementById('btnBackToMenu')?.addEventListener('click', () => this.returnToMenu());
    document.getElementById('desktopMenuBtn')?.addEventListener('click', () => this.returnToMenu());

    document.getElementById('pauseBtn')?.addEventListener('click', () => this.togglePause());
    document.getElementById('desktopPauseBtn')?.addEventListener('click', () => this.togglePause());
    document.getElementById('desktopNewGameBtn')?.addEventListener('click', () => this.startGame());

    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          this.setDesiredDir(DIR.UP);
          e.preventDefault();
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          this.setDesiredDir(DIR.DOWN);
          e.preventDefault();
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          this.setDesiredDir(DIR.LEFT);
          e.preventDefault();
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          this.setDesiredDir(DIR.RIGHT);
          e.preventDefault();
          break;
        case 'p':
        case 'P':
          if (this.store.gameState !== 'MENU') this.togglePause();
          break;
        case 'm':
        case 'M': {
          this.sound.init();
          const enabled = this.sound.toggle();
          this.store.updateSettings({ muted: !enabled });
          this.ui.setSoundEnabled(enabled);
          break;
        }
        case 'f':
        case 'F':
          this.toggleFullscreen();
          break;
        case 'Enter':
        case ' ':
          if (this.store.gameState === 'GAMEOVER') {
            this.startGame();
            e.preventDefault();
          }
          break;
      }
    });

    const bindBtn = (id, dir) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      const trigger = (e) => {
        e.preventDefault();
        this.setDesiredDir(dir);
        btn.classList.add('active');
        setTimeout(() => btn.classList.remove('active'), 120);
      };
      btn.addEventListener('touchstart', trigger, { passive: false });
      btn.addEventListener('mousedown', trigger);
    };
    bindBtn('btnUp', DIR.UP);
    bindBtn('btnDown', DIR.DOWN);
    bindBtn('btnLeft', DIR.LEFT);
    bindBtn('btnRight', DIR.RIGHT);

    let touchStartX = 0;
    let touchStartY = 0;
    this.canvas.addEventListener(
      'touchstart',
      (e) => {
        this.sound.init();
        const t = e.touches[0];
        touchStartX = t.clientX;
        touchStartY = t.clientY;
      },
      { passive: true }
    );

    this.canvas.addEventListener(
      'touchend',
      (e) => {
        const t = e.changedTouches[0];
        const dx = t.clientX - touchStartX;
        const dy = t.clientY - touchStartY;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 20) {
          if (Math.abs(dx) > Math.abs(dy)) {
            this.setDesiredDir(dx > 0 ? DIR.RIGHT : DIR.LEFT);
          } else {
            this.setDesiredDir(dy > 0 ? DIR.DOWN : DIR.UP);
          }
        }
      },
      { passive: true }
    );
  }

  toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch {}
  }

  setDesiredDir(dir) {
    this.sound.init();
    this.pacman.setNextDir(dir);
  }

  togglePause() {
    this.store.isPaused = !this.store.isPaused;
    this.ui.setPaused(this.store.isPaused);
  }

  returnToMenu() {
    this.store.gameState = 'MENU';
    this.store.isPaused = false;
    this.ui.setPaused(false);
    this.ui.closeModals();
    this.syncMenuControls();
    this.ui.showScreen('menu');
  }

  startGame() {
    const nameInput = document.getElementById('menuPlayerName');
    if (nameInput) this.store.setPlayerName(nameInput.value);
    this.store.resetSession();
    this.ui.resetCache();
    this.ui.setPaused(false);
    this.ui.closeModals();
    this.ui.showScreen('game');
    this.map.reset();
    this.renderer.clear();
    this.startRound(false);
  }

  startRound(isNewLevel = false) {
    if (isNewLevel) {
      this.map.reset();
    }
    this.roundCfg = getRoundConfig(this.store.round, this.store.settings.difficulty);
    this.pacman.reset(this.roundCfg.pacmanSpeed);
    this.ghostManager.reset(this.roundCfg);
    this.store.frightenedTimer = 0;
    this.store.frightenedMaxMs = this.roundCfg.frightenedMs;
    this.store.fruitActive = false;
    this.store.gameState = 'READY';
    this.store.stateTimer = TIMERS.READY_FRAMES;
    this.ui.setOverlay('READY');
    this.sound.playIntro();
    this.syncUI();
  }

  syncUI() {
    this.ui.update({
      score: this.store.score,
      highScore: this.store.highScore,
      round: this.store.round,
      lives: this.store.lives,
      frightenedTimer: this.store.frightenedTimer,
      frightenedMaxMs: this.store.frightenedMaxMs,
    });
  }

  unlock(id) {
    const ach = this.store.unlockAchievement(id);
    if (ach) this.ui.showAchievementToast(ach);
  }

  awardPoints(points) {
    const res = this.store.addScore(points);
    if (res.extraLife) {
      this.sound.playExtraLife();
      this.renderer.addPopup('+1UP!', this.pacman.x, this.pacman.y - 10, COLORS.POPUP_LIFE);
      vibrate([60, 40, 60], this.store.settings.vibration);
      this.unlock('EXTRA_LIFE');
    }
  }

  handlePelletCollision() {
    const col = Math.floor(this.pacman.x / GRID.TILE_SIZE);
    const row = Math.floor(this.pacman.y / GRID.TILE_SIZE);
    const consumed = this.map.consumeTile(col, row);

    if (consumed === TILE.PELLET) {
      this.awardPoints(10);
      this.sound.playWaka();
      this.unlock('FIRST_BITE');
      this.checkPelletMilestones();
    } else if (consumed === TILE.ENERGIZER) {
      this.awardPoints(50);
      this.sound.playWaka();
      this.unlock('POWER_UP');
      vibrate(30, this.store.settings.vibration);
      this.store.frightenedTimer = this.roundCfg.frightenedMs;
      this.store.frightenedMaxMs = this.roundCfg.frightenedMs;
      this.store.ghostsEatenInStreak = 0;
      this.ghostManager.triggerFrightened();
      this.checkPelletMilestones();
    }

    if (this.store.fruitActive) {
      const dist = Math.hypot(
        this.pacman.x - 13.5 * GRID.TILE_SIZE,
        this.pacman.y - 17.5 * GRID.TILE_SIZE
      );
      if (dist < 12) {
        const fruit = FRUITS[Math.min(this.store.round - 1, FRUITS.length - 1)];
        this.awardPoints(fruit.pts);
        this.renderer.addPopup(
          `+${fruit.pts}`,
          13.5 * GRID.TILE_SIZE,
          17.5 * GRID.TILE_SIZE,
          COLORS.POPUP_FRUIT
        );
        this.renderer.addParticles(13.5 * GRID.TILE_SIZE, 17.5 * GRID.TILE_SIZE, fruit.color, 10);
        this.store.fruitActive = false;
        this.sound.playFruit();
        vibrate(40, this.store.settings.vibration);
        this.unlock('FRUIT_LOVER');
      }
    }
  }

  checkPelletMilestones() {
    if (this.map.eatenPellets === 70 || this.map.eatenPellets === 170) {
      this.store.fruitActive = true;
      this.store.fruitTimer = TIMERS.FRUIT_FRAMES;
    }
    if (this.map.eatenPellets >= this.map.totalPellets) {
      this.store.gameState = 'ROUND_CLEAR';
      this.store.stateTimer = TIMERS.ROUND_CLEAR_FRAMES;
      this.ui.setOverlay('ROUND_CLEAR');
      this.sound.playStageClear();
      this.unlock('STAGE_CLEARED');
    }
  }

  checkGhostCollisions(previousPacman, previousGhosts) {
    const collisionRadius = GRID.TILE_SIZE * 0.84;
    const collisionRadiusSq = collisionRadius * collisionRadius;

    for (let i = 0; i < this.ghostManager.ghosts.length; i++) {
      const ghost = this.ghostManager.ghosts[i];
      const previousGhost = previousGhosts?.[i] ?? { x: ghost.x, y: ghost.y };
      const previousPlayer = previousPacman ?? { x: this.pacman.x, y: this.pacman.y };

      // Relative motion lets us detect two actors crossing between frames.
      const startX = previousGhost.x - previousPlayer.x;
      const startY = previousGhost.y - previousPlayer.y;
      const endX = ghost.x - this.pacman.x;
      const endY = ghost.y - this.pacman.y;

      const ghostWrapped = Math.abs(ghost.x - previousGhost.x) > GRID.CANVAS_WIDTH / 2;
      const playerWrapped = Math.abs(this.pacman.x - previousPlayer.x) > GRID.CANVAS_WIDTH / 2;

      let distanceSq;
      if (ghostWrapped || playerWrapped) {
        // Across the tunnel, compare the shortest horizontal distance.
        let dx = Math.abs(ghost.x - this.pacman.x) % GRID.CANVAS_WIDTH;
        dx = Math.min(dx, GRID.CANVAS_WIDTH - dx);
        const dy = ghost.y - this.pacman.y;
        distanceSq = dx * dx + dy * dy;
      } else {
        const vx = endX - startX;
        const vy = endY - startY;
        const lengthSq = vx * vx + vy * vy;
        const t = lengthSq === 0
          ? 0
          : Math.max(0, Math.min(1, -(startX * vx + startY * vy) / lengthSq));
        const closestX = startX + t * vx;
        const closestY = startY + t * vy;
        distanceSq = closestX * closestX + closestY * closestY;
      }

      if (distanceSq < collisionRadiusSq) {
        if (ghost.mode === 'FRIGHTENED') {
          ghost.mode = 'EATEN';
          this.store.ghostsEatenInStreak++;
          this.store.totalGhostsEaten++;
          const points = Math.pow(2, this.store.ghostsEatenInStreak) * 100;
          this.awardPoints(points);
          this.renderer.addPopup(`${points}`, ghost.x, ghost.y, COLORS.POPUP_GHOST);
          this.renderer.addParticles(ghost.x, ghost.y, COLORS.POPUP_GHOST, 10);
          this.sound.playEatGhost();
          vibrate(50, this.store.settings.vibration);
          this.unlock('GHOST_HUNTER');
          if (this.store.ghostsEatenInStreak >= 4) {
            this.unlock('QUAD_COMBO');
          }
          this.store.gameState = 'GHOST_FREEZE';
          this.store.stateTimer = TIMERS.GHOST_FREEZE_FRAMES;
          break;
        } else if (ghost.mode === 'CHASE' || ghost.mode === 'SCATTER') {
          this.store.gameState = 'DEATH';
          this.store.stateTimer = TIMERS.DEATH_FRAMES;
          this.sound.playDeath();
          vibrate([120, 60, 120], this.store.settings.vibration);
          break;
        }
      }
    }
  }

  updateFixed(dtMs) {
    const dtScale = dtMs / TIMERS.FIXED_STEP_MS;
    switch (this.store.gameState) {
      case 'READY':
        this.store.stateTimer--;
        if (this.store.stateTimer <= 0) {
          this.store.gameState = 'PLAYING';
          this.ui.setOverlay('PLAYING');
        }
        break;

      case 'PLAYING': {
        const previousPacman = { x: this.pacman.x, y: this.pacman.y };
        this.pacman.update(this.map, dtScale);
        this.handlePelletCollision();
        if (this.store.gameState === 'PLAYING') {
          const previousGhosts = this.ghostManager.ghosts.map(ghost => ({
            x: ghost.x,
            y: ghost.y,
          }));

          this.ghostManager.update(dtMs, this.map, this.pacman);
          this.checkGhostCollisions(previousPacman, previousGhosts);
        }
        if (this.store.fruitActive) {
          this.store.fruitTimer--;
          if (this.store.fruitTimer <= 0) this.store.fruitActive = false;
        }
        if (this.store.frightenedTimer > 0) {
          this.store.frightenedTimer -= dtMs;
          if (this.store.frightenedTimer <= 0) {
            this.store.frightenedTimer = 0;
            this.ghostManager.endFrightened();
          }
        }
        break;
      }

      case 'GHOST_FREEZE':
        this.store.stateTimer--;
        if (this.store.stateTimer <= 0) {
          this.store.gameState = 'PLAYING';
        }
        break;

      case 'DEATH':
        this.store.stateTimer--;
        if (this.store.stateTimer <= 0) {
          this.store.lives = Math.max(0, this.store.lives - 1);
          if (this.store.lives <= 0) {
            this.store.gameState = 'GAMEOVER';
            this.ui.setOverlay('GAMEOVER', {
              score: this.store.score,
              highScore: this.store.highScore,
              round: this.store.round,
              newHigh: this.store.newHighScoreReached,
              playerName: this.store.playerName,
            });
          } else {
            this.pacman.reset(this.roundCfg.pacmanSpeed);
            this.ghostManager.reset(this.roundCfg);
            this.store.gameState = 'READY';
            this.store.stateTimer = 90;
            this.ui.setOverlay('READY');
          }
        }
        break;

      case 'ROUND_CLEAR':
        this.store.stateTimer--;
        if (this.store.stateTimer <= 0) {
          this.store.round++;
          this.startRound(true);
        }
        break;
    }
  }

  getProfile() {
    return { ...this.profile };
  }

  loop(now) {
    const rawDt = Math.min(now - this.lastTime, 100);
    this.lastTime = now;

    this.frameCount++;
    if (now - this.lastFpsUpdate >= 1000) {
      this.profile.fps = this.frameCount;
      if (performance.memory && performance.memory.usedJSHeapSize) {
        this.profile.heapUsedMB = Number(
          (performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1)
        );
      }
      this.ui.setProfiler(this.profile);
      this.frameCount = 0;
      this.lastFpsUpdate = now;
    }

    if (this.store.gameState !== 'MENU' && !this.store.isPaused) {
      const t0 = performance.now();
      this.accumulator += rawDt;
      let steps = 0;
      while (this.accumulator >= TIMERS.FIXED_STEP_MS && steps < 5) {
        this.updateFixed(TIMERS.FIXED_STEP_MS);
        this.accumulator -= TIMERS.FIXED_STEP_MS;
        steps++;
      }
      const t1 = performance.now();
      this.profile.updateMs = t1 - t0;

      const deathProgress =
        this.store.gameState === 'DEATH'
          ? (TIMERS.DEATH_FRAMES - this.store.stateTimer) / 65
          : 0;

      this.renderer.renderFrame({
        map: this.map,
        pacman: this.pacman,
        ghostManager: this.ghostManager,
        store: this.store,
        deathProgress,
      });
      this.profile.renderMs = performance.now() - t1;
      this.syncUI();
    }

    requestAnimationFrame((t) => this.loop(t));
  }
}

window.__PACMAN_ENGINE__ = new GameEngine();
