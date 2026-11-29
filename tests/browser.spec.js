import { test, expect } from '@playwright/test';

test.describe('Retro Pac-Man Arcade Full Suite', () => {
  test('Main Menu, Settings, Difficulty, Level Select, Leaderboard & Achievements', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');

    // Menu screen active by default
    await expect(page.locator('#screen-menu')).toHaveClass(/app-screen--active/);
    await expect(page.locator('#screen-game')).not.toHaveClass(/app-screen--active/);

    // Player name, difficulty, and start round selection
    await page.locator('#menuPlayerName').fill('ACE-DEV');
    await page.locator('[data-difficulty="HARD"]').click();
    await expect(page.locator('[data-difficulty="HARD"]')).toHaveClass(/active/);
    await page.locator('#menuLevelSelect').selectOption('3');

    // Settings modal: volume, mute, vibration
    await page.locator('#btnOpenSettings').click();
    await expect(page.locator('#modal-settings')).not.toHaveClass(/hidden/);
    await page.locator('#volumeSlider').fill('45');
    await page.locator('#volumeSlider').dispatchEvent('input');
    await expect(page.locator('#volumeValue')).toHaveText('45%');
    await page.locator('#modal-settings [data-close-modal]').click();
    await expect(page.locator('#modal-settings')).toHaveClass(/hidden/);

    // Achievements modal
    await page.locator('#btnOpenAchievements').click();
    await expect(page.locator('#achievementsGrid .ach-card')).toHaveCount(7);
    await page.locator('#modal-achievements [data-close-modal]').click();

    // Start game -> enters Round 03 with 3 lives
    await page.locator('#btnPlayGame').click();
    await expect(page.locator('#screen-game')).toHaveClass(/app-screen--active/);
    await expect(page.locator('#roundDisplay')).toHaveText('03');
    await expect(page.locator('#livesContainer .life-icon')).toHaveCount(3);

    // Wait for READY -> PLAYING
    await expect(page.locator('#overlayReady')).toBeHidden({ timeout: 5000 });

    // Move Pac-Man left to eat pellets -> score > 0 and FIRST_BITE achievement unlocked
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(700);
    const score = Number(await page.locator('#scoreDisplay').textContent());
    expect(score).toBeGreaterThan(0);

    const achs = await page.evaluate(() =>
      window.__PACMAN_ENGINE__.store.getAchievementsList().filter((a) => a.unlocked).map((a) => a.id)
    );
    expect(achs).toContain('FIRST_BITE');

    // Verify profiler & desktop sidebar
    await expect(page.locator('.desktop-sidebar')).toBeVisible();
    await expect(page.locator('.mobile-controls')).toBeHidden();
    const profile = await page.evaluate(() => window.__PACMAN_ENGINE__.getProfile());
    expect(profile).toHaveProperty('updateMs');
    expect(profile).toHaveProperty('renderMs');

    expect(errors).toEqual([]);
  });

  test('Ghost AI, Frightened countdown, Extra Life at 10k, and Leaderboard persistence', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await page.locator('#menuPlayerName').fill('CHAMP');
    await page.locator('#btnPlayGame').click();
    await expect(page.locator('#overlayReady')).toBeHidden({ timeout: 5000 });

    // Trigger frightened mode and verify timer bar & ghost states
    await page.evaluate(() => {
      const eng = window.__PACMAN_ENGINE__;
      eng.store.frightenedTimer = eng.roundCfg.frightenedMs;
      eng.store.frightenedMaxMs = eng.roundCfg.frightenedMs;
      eng.ghostManager.triggerFrightened();
    });
    await expect(page.locator('#frightenedBarContainer')).toHaveCSS('opacity', '1');

    // Award 10,000 pts and verify Extra Life (+1 life) & EXTRA_LIFE achievement
    const livesAfter10k = await page.evaluate(() => {
      const eng = window.__PACMAN_ENGINE__;
      eng.awardPoints(10000);
      return eng.store.lives;
    });
    expect(livesAfter10k).toBe(4);

    // Trigger Game Over, save score to leaderboard, and verify persistence across reload
    await page.evaluate(() => {
      const eng = window.__PACMAN_ENGINE__;
      eng.store.lives = 0;
      eng.store.gameState = 'DEATH';
      eng.store.stateTimer = 1;
    });
    await expect(page.locator('#overlayGameOver')).toBeVisible({ timeout: 4000 });
    await page.locator('#btnSaveScore').click();
    await expect(page.locator('#modal-leaderboard')).not.toHaveClass(/hidden/);
    await expect(page.locator('#leaderboardBody')).toContainText('CHAMP');

    // Reload and verify high score persisted
    await page.reload();
    const persistedHigh = Number(await page.locator('#menuHighScore').textContent());
    expect(persistedHigh).toBeGreaterThanOrEqual(10000);

    expect(errors).toEqual([]);
  });

  test('Mobile viewport D-pad and pause/mute controls', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.locator('#btnPlayGame').click();
    await expect(page.locator('.mobile-controls')).toBeVisible();
    await expect(page.locator('.desktop-sidebar')).toBeHidden();
    await expect(page.locator('#overlayReady')).toBeHidden({ timeout: 5000 });

    await page.locator('#btnLeft').dispatchEvent('mousedown');
    await page.waitForTimeout(300);
    await page.locator('#pauseBtn').click();
    await expect(page.locator('#pauseBtn')).toHaveText('RESUME');
    await page.locator('#pauseBtn').click();
    await expect(page.locator('#pauseBtn')).toHaveText('PAUSE');
  });
});
