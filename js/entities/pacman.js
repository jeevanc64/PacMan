import { COLORS, DIR, GRID, OPPOSITE_DIR } from '../config.js';

const MOUTH_FRAMES = [0.04, 0.22, 0.40, 0.22];

export class Pacman {
  constructor() {
    this.speed = 2.0;
    this.reset(2.0);
  }

  reset(speed = 2.0) {
    const { TILE_SIZE } = GRID;
    this.x = 13.5 * TILE_SIZE;
    this.y = 23.5 * TILE_SIZE;
    this.dir = DIR.LEFT;
    this.nextDir = DIR.LEFT;
    this.speed = speed;
    this.mouthIndex = 1;
    this.mouthTick = 0;
  }

  setNextDir(dir) {
    this.nextDir = dir;
  }

  update(map, dtScale = 1) {
    const { TILE_SIZE, CANVAS_WIDTH } = GRID;
    const stepSpeed = this.speed * dtScale;

    if (this.nextDir !== this.dir) {
      if (this.nextDir === OPPOSITE_DIR[this.dir.name]) {
        this.dir = this.nextDir;
      } else {
        const snapX = Math.floor(this.x / TILE_SIZE) * TILE_SIZE + TILE_SIZE / 2;
        const snapY = Math.floor(this.y / TILE_SIZE) * TILE_SIZE + TILE_SIZE / 2;
        const nearX = Math.abs(this.x - snapX) <= stepSpeed + 1.5;
        const nearY = Math.abs(this.y - snapY) <= stepSpeed + 1.5;

        if (nearX && nearY && map.canMove(snapX, snapY, this.nextDir, false, false)) {
          this.x = snapX;
          this.y = snapY;
          this.dir = this.nextDir;
        } else if (map.canMove(this.x, this.y, this.nextDir, false, false)) {
          this.dir = this.nextDir;
        }
      }
    }

    if (map.canMove(this.x, this.y, this.dir, false, false, stepSpeed + 1)) {
      this.x += this.dir.x * stepSpeed;
      this.y += this.dir.y * stepSpeed;
      this.mouthTick++;
      if (this.mouthTick >= 4) {
        this.mouthTick = 0;
        this.mouthIndex = (this.mouthIndex + 1) % MOUTH_FRAMES.length;
      }
    }

    if (this.x < -TILE_SIZE / 2) {
      this.x = CANVAS_WIDTH + TILE_SIZE / 2;
    } else if (this.x > CANVAS_WIDTH + TILE_SIZE / 2) {
      this.x = -TILE_SIZE / 2;
    }
  }

  draw(ctx, isDead = false, deathProgress = 0) {
    const { TILE_SIZE } = GRID;
    ctx.save();
    ctx.translate(this.x, this.y);

    let angle = 0;
    if (this.dir === DIR.RIGHT) angle = 0;
    else if (this.dir === DIR.DOWN) angle = Math.PI / 2;
    else if (this.dir === DIR.LEFT) angle = Math.PI;
    else if (this.dir === DIR.UP) angle = -Math.PI / 2;
    ctx.rotate(angle);

    if (isDead) {
      const p = Math.min(1, deathProgress);
      const startAngle = p * Math.PI;
      const endAngle = Math.PI * 2 - startAngle;
      ctx.fillStyle = COLORS.PACMAN;
      ctx.beginPath();
      if (p < 0.95) {
        ctx.arc(0, 0, (1 - p * 0.5) * (TILE_SIZE / 2 - 1), startAngle, endAngle);
        ctx.lineTo(0, 0);
        ctx.fill();
      }
    } else {
      const mouth = MOUTH_FRAMES[this.mouthIndex];
      ctx.fillStyle = COLORS.PACMAN;
      ctx.beginPath();
      ctx.arc(0, 0, TILE_SIZE / 2 - 1, mouth * Math.PI, (2 - mouth) * Math.PI);
      ctx.lineTo(0, 0);
      ctx.fill();
    }

    ctx.restore();
  }
}
