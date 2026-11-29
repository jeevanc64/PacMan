import { COLORS, DIR, GRID, OPPOSITE_DIR } from '../config.js';

const ORDERED_DIRS = [DIR.UP, DIR.LEFT, DIR.DOWN, DIR.RIGHT];

// BFS to find shortest path direction from (startX,startY) to (targetX,targetY)
function bfsDirection(map, startCol, startRow, targetCol, targetRow, isEaten) {
  const { COLS, ROWS } = GRID;
  const key = (c, r) => r * COLS + c;
  const visited = new Set([key(startCol, startRow)]);
  const queue = [{ c: startCol, r: startRow, firstDir: null }];

  while (queue.length) {
    const cur = queue.shift();
    for (const d of ORDERED_DIRS) {
      const nc = cur.c + d.x;
      const nr = cur.r + d.y;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      if (map.isWall(nc, nr, true, isEaten)) continue;
      if (visited.has(key(nc, nr))) continue;
      visited.add(key(nc, nr));
      const firstDir = cur.firstDir || d;
      if (nc === targetCol && nr === targetRow) return firstDir;
      queue.push({ c: nc, r: nr, firstDir });
    }
  }
  return null; // no path
}

const GHOST_ARCHETYPES = [
  { name: 'Blinky', color: COLORS.GHOSTS.BLINKY, scatterX: 25, scatterY: 0,  homeX: 13.5, homeY: 11.5, inHouse: false, exitDelay: 0 },
  { name: 'Pinky',  color: COLORS.GHOSTS.PINKY,  scatterX: 2,  scatterY: 0,  homeX: 13.5, homeY: 14.5, inHouse: true,  exitDelay: 2000 },
  { name: 'Inky',   color: COLORS.GHOSTS.INKY,   scatterX: 27, scatterY: 30, homeX: 11.5, homeY: 14.5, inHouse: true,  exitDelay: 5000 },
  { name: 'Clyde',  color: COLORS.GHOSTS.CLYDE,  scatterX: 0,  scatterY: 30, homeX: 15.5, homeY: 14.5, inHouse: true,  exitDelay: 8000 },
];

export class Ghost {
  constructor(archetype, cfg) {
    this.archetype = archetype;
    this.name = archetype.name;
    this.color = archetype.color;
    this.scatterX = archetype.scatterX;
    this.scatterY = archetype.scatterY;
    this.reset(cfg);
  }

  reset(cfg) {
    const { TILE_SIZE } = GRID;
    this.x = this.archetype.homeX * TILE_SIZE;
    this.y = this.archetype.homeY * TILE_SIZE;
    this.dir = this.archetype.inHouse ? DIR.UP : DIR.LEFT;
    this.mode = 'SCATTER';
    this.cfg = cfg;
    this.inHouse = this.archetype.inHouse;
    this.spawnTimer = this.archetype.exitDelay;
    this.walkFrame = 0;
    this.stuckTimer = 0;
    this.lastCol = -1;
    this.lastRow = -1;
    this.lastDecisionTile = null;
    this.stuckFrames = 0;
  }

  reverseDirection() {
    const opp = OPPOSITE_DIR[this.dir.name];
    if (opp && opp !== DIR.NONE) this.dir = opp;
  }

  _getTargetTile(pacman, blinky) {
    const { TILE_SIZE } = GRID;
    if (this.mode === 'EATEN') {
      // Return to the ghost-house interior. The only entrance is through
      // the door at row 12, which GameMap allows EATEN ghosts to cross.
      return { tc: 13, tr: 14 };
    }
    if (this.mode === 'SCATTER') {
      return { tc: this.scatterX, tr: this.scatterY };
    }
    if (this.mode === 'FRIGHTENED') {
      return { tc: Math.floor(Math.random() * GRID.COLS), tr: Math.floor(Math.random() * GRID.ROWS) };
    }
    // CHASE personality targeting
    const pc = Math.floor(pacman.x / TILE_SIZE);
    const pr = Math.floor(pacman.y / TILE_SIZE);
    if (this.name === 'Blinky') {
      return { tc: pc, tr: pr };
    }
    if (this.name === 'Pinky') {
      return { tc: pc + pacman.dir.x * 4, tr: pr + pacman.dir.y * 4 };
    }
    if (this.name === 'Inky') {
      const ax = pc + pacman.dir.x * 2;
      const ay = pr + pacman.dir.y * 2;
      const bc = blinky ? Math.floor(blinky.x / TILE_SIZE) : pc;
      const br = blinky ? Math.floor(blinky.y / TILE_SIZE) : pr;
      return { tc: ax + (ax - bc), tr: ay + (ay - br) };
    }
    if (this.name === 'Clyde') {
      const dist = Math.hypot(this.x - pacman.x, this.y - pacman.y);
      if (dist < TILE_SIZE * 8) return { tc: this.scatterX, tr: this.scatterY };
      return { tc: pc, tr: pr };
    }
    return { tc: pc, tr: pr };
  }

  update(deltaMs, map, pacman, blinky, globalMode) {
    const { TILE_SIZE, CANVAS_WIDTH } = GRID;
    this.walkFrame = (this.walkFrame + 0.12) % 2;

    // --- Ghost house bounce & exit ---
    if (this.inHouse) {
      if (this.spawnTimer > 0) {
        this.spawnTimer -= deltaMs;
        this.y += Math.sin(Date.now() / 150) * 0.3;
        return;
      }
      const targetX = 13.5 * TILE_SIZE;
      const targetY = 11.5 * TILE_SIZE;
      if (Math.abs(this.x - targetX) > 1.2) this.x += this.x < targetX ? 1 : -1;
      else if (this.y > targetY) this.y -= 1.2;
      else {
        this.x = targetX; this.y = targetY;
        this.inHouse = false;
        this.dir = DIR.LEFT;
        if (this.mode !== 'FRIGHTENED') this.mode = globalMode;
      }
      return;
    }

    // --- Eaten: return to house ---
    if (this.mode === 'EATEN') {
      // All eaten ghosts return to the same interior respawn point.
      // Individual archetype home positions are spawn positions, not the
      // eaten-return destination (Blinky starts outside the house).
      const homeX = 13.5 * TILE_SIZE;
      const homeY = 14.5 * TILE_SIZE;
      if (Math.hypot(this.x - homeX, this.y - homeY) < 4) {
        this.x = homeX;
        this.y = homeY;
        this.mode = globalMode;
        this.inHouse = true;
        this.spawnTimer = 500; // short respawn delay
        this.lastDecisionTile = null;
        return;
      }
    }

    const speed = this.mode === 'FRIGHTENED'
      ? this.cfg.ghostFrightenedSpeed
      : this.mode === 'EATEN' ? this.cfg.ghostEatenSpeed
      : this.cfg.ghostNormalSpeed;

    const { tc, tr } = this._getTargetTile(pacman, blinky);
    // Positions are measured from tile centres, not tile top-left corners.
    // Rounding keeps pathfinding aligned with the actual maze grid.
    const col = Math.max(0, Math.min(GRID.COLS - 1,
      Math.round(this.x / TILE_SIZE - 0.5)));
    const row = Math.max(0, Math.min(GRID.ROWS - 1,
      Math.round(this.y / TILE_SIZE - 0.5)));

    // Track whether the ghost has genuinely reached a new tile centre.
    // Without this guard, a speed-sized snap tolerance can snap the ghost
    // back to the same centre on every frame and prevent it from moving.
    if (col === this.lastCol && row === this.lastRow) {
      this.stuckFrames++;
    } else {
      this.stuckFrames = 0;
      this.lastCol = col;
      this.lastRow = row;
    }

    const centerX = (col + 0.5) * TILE_SIZE;
    const centerY = (row + 0.5) * TILE_SIZE;
    const centerTolerance = Math.max(1, speed * 0.55);
    const isNearCenter =
      Math.abs(this.x - centerX) <= centerTolerance &&
      Math.abs(this.y - centerY) <= centerTolerance;
    const decisionKey = `${col},${row}`;

    // Recalculate direction once per tile centre, not on every update
    // while the ghost is still within the centre tolerance.
    const shouldChooseDirection =
      isNearCenter &&
      (this.lastDecisionTile !== decisionKey || this.stuckFrames > 90);

    if (shouldChooseDirection) {
      this.x = centerX;
      this.y = centerY;
      this.lastDecisionTile = decisionKey;

      const isEaten = this.mode === 'EATEN';
      const opposite = OPPOSITE_DIR[this.dir.name];

      // If blocked for too long, permit a reversal or another valid turn.
      if (this.stuckFrames > 90) {
        this.stuckFrames = 0;
        const escapeDirs = ORDERED_DIRS.filter(d =>
          map.canMove(this.x, this.y, d, true, isEaten)
        );
        if (escapeDirs.length) {
          this.dir = escapeDirs[Math.floor(Math.random() * escapeDirs.length)];
        }
      } else {
        // BFS operates on tile coordinates; targets are clamped to the map.
        const targetCol = Math.max(0, Math.min(GRID.COLS - 1, tc));
        const targetRow = Math.max(0, Math.min(GRID.ROWS - 1, tr));
        const bfsDir = bfsDirection(map, col, row, targetCol, targetRow, isEaten);
        const available = ORDERED_DIRS.filter(d =>
          d !== opposite && map.canMove(this.x, this.y, d, true, isEaten)
        );

        if (bfsDir && available.includes(bfsDir)) {
          this.dir = bfsDir;
        } else if (available.length > 0) {
          // Fallback: choose the available direction nearest to the target.
          let best = available[0];
          let bestD = Infinity;
          for (const d of available) {
            const nx = this.x + d.x * TILE_SIZE;
            const ny = this.y + d.y * TILE_SIZE;
            const dist = Math.hypot(nx - (tc + 0.5) * TILE_SIZE,
                                    ny - (tr + 0.5) * TILE_SIZE);
            if (dist < bestD) {
              bestD = dist;
              best = d;
            }
          }
          this.dir = best;
        } else if (map.canMove(this.x, this.y, opposite, true, isEaten)) {
          this.dir = opposite;
        }
      }
    }

    if (map.canMove(this.x, this.y, this.dir, true, this.mode === 'EATEN', speed + 1)) {
      this.x += this.dir.x * speed;
      this.y += this.dir.y * speed;
    }

    // Tunnel wrap
    if (this.x < -TILE_SIZE / 2) this.x = CANVAS_WIDTH + TILE_SIZE / 2;
    else if (this.x > CANVAS_WIDTH + TILE_SIZE / 2) this.x = -TILE_SIZE / 2;
  }

  draw(ctx, frightenedTimer, frightenedMaxMs) {
    const { TILE_SIZE, TIMERS } = { TILE_SIZE: GRID.TILE_SIZE };
    const flashMs = 2200;
    const isFlashing = frightenedTimer > 0 && frightenedTimer < flashMs && Math.floor(Date.now() / 180) % 2 === 0;
    const r = TILE_SIZE / 2 - 1;

    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.mode === 'EATEN') {
      this._drawEyes(ctx);
      ctx.restore();
      return;
    }

    ctx.fillStyle = this.mode === 'FRIGHTENED'
      ? (isFlashing ? COLORS.GHOSTS.FRIGHTENED_FLASH : COLORS.GHOSTS.FRIGHTENED)
      : this.color;

    ctx.beginPath();
    ctx.arc(0, -2, r, Math.PI, 0, false);
    ctx.lineTo(r, r - 2);
    const wave = Math.floor(this.walkFrame) === 0 ? 0 : 2;
    ctx.lineTo(r * 0.6, r - wave);
    ctx.lineTo(r * 0.2, r - (2 - wave));
    ctx.lineTo(-r * 0.2, r - wave);
    ctx.lineTo(-r * 0.6, r - (2 - wave));
    ctx.lineTo(-r, r - wave);
    ctx.closePath();
    ctx.fill();

    if (this.mode === 'FRIGHTENED') {
      const fc = isFlashing ? COLORS.GHOSTS.FRIGHTENED_FACE_FLASH : COLORS.GHOSTS.FRIGHTENED_FACE;
      ctx.fillStyle = fc;
      ctx.fillRect(-4, -4, 2, 2);
      ctx.fillRect(2, -4, 2, 2);
      ctx.strokeStyle = fc; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-5, 2); ctx.lineTo(-2, 0); ctx.lineTo(1, 2); ctx.lineTo(4, 0);
      ctx.stroke();
    } else {
      this._drawEyes(ctx);
    }

    ctx.restore();
  }

  _drawEyes(ctx) {
    let lx = 0, ly = 0;
    if (this.dir === DIR.LEFT) lx = -2;
    else if (this.dir === DIR.RIGHT) lx = 2;
    else if (this.dir === DIR.UP) ly = -2;
    else if (this.dir === DIR.DOWN) ly = 2;

    ctx.fillStyle = COLORS.GHOSTS.EYE_SCLERA;
    ctx.beginPath();
    ctx.arc(-3.5, -3, 3, 0, Math.PI * 2);
    ctx.arc(3.5, -3, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.GHOSTS.EYE_PUPIL;
    ctx.beginPath();
    ctx.arc(-3.5 + lx, -3 + ly, 1.6, 0, Math.PI * 2);
    ctx.arc(3.5 + lx, -3 + ly, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

export class GhostManager {
  constructor(cfg) {
    this.globalMode = 'SCATTER';
    this.modeTimer = cfg.scatterMs;
    this.cfg = cfg;
    this.ghosts = GHOST_ARCHETYPES.map(arc => new Ghost(arc, cfg));
  }

  reset(cfg) {
    this.cfg = cfg;
    this.globalMode = 'SCATTER';
    this.modeTimer = cfg.scatterMs;
    this.ghosts.forEach(g => g.reset(cfg));
  }

  triggerFrightened() {
    this.ghosts.forEach(g => {
      if (g.mode !== 'EATEN') {
        g.mode = 'FRIGHTENED';
        if (!g.inHouse) g.reverseDirection();
      }
    });
  }

  endFrightened() {
    this.ghosts.forEach(g => {
      if (g.mode === 'FRIGHTENED') g.mode = this.globalMode;
    });
  }

  update(deltaMs, map, pacman) {
    // Scatter/Chase mode rotation
    this.modeTimer -= deltaMs;
    if (this.modeTimer <= 0) {
      this.globalMode = this.globalMode === 'SCATTER' ? 'CHASE' : 'SCATTER';
      this.modeTimer = this.globalMode === 'SCATTER' ? this.cfg.scatterMs : this.cfg.chaseMs;
      this.ghosts.forEach(g => {
        if (g.mode === 'SCATTER' || g.mode === 'CHASE') {
          g.mode = this.globalMode;
          if (!g.inHouse) g.reverseDirection();
        }
      });
    }
    const blinky = this.ghosts[0];
    this.ghosts.forEach(g => g.update(deltaMs, map, pacman, blinky, this.globalMode));
  }

  draw(ctx, frightenedTimer, frightenedMaxMs) {
    this.ghosts.forEach(g => g.draw(ctx, frightenedTimer, frightenedMaxMs));
  }
}
