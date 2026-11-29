import { COLORS, DIR, FRUITS, GRID } from './config.js';

export const TILE = {
  EMPTY: 0,
  PELLET: 1,
  ENERGIZER: 2,
  WALL: 3,
  HOUSE_WALL: 4,
  HOUSE_DOOR: 5,
  TUNNEL: 6,
};

/**
 * Classic 28x31 Midway Pac-Man tile layout
 */
export const MAP_BASE = [
  [3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3],
  [3,1,1,1,1,1,1,1,1,1,1,1,1,3,3,1,1,1,1,1,1,1,1,1,1,1,1,3],
  [3,1,3,3,3,3,1,3,3,3,3,3,1,3,3,1,3,3,3,3,3,1,3,3,3,3,1,3],
  [3,2,3,3,3,3,1,3,3,3,3,3,1,3,3,1,3,3,3,3,3,1,3,3,3,3,2,3],
  [3,1,3,3,3,3,1,3,3,3,3,3,1,3,3,1,3,3,3,3,3,1,3,3,3,3,1,3],
  [3,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,3],
  [3,1,3,3,3,3,1,3,3,1,3,3,3,3,3,3,3,3,1,3,3,1,3,3,3,3,1,3],
  [3,1,3,3,3,3,1,3,3,1,3,3,3,3,3,3,3,3,1,3,3,1,3,3,3,3,1,3],
  [3,1,1,1,1,1,1,3,3,1,1,1,1,3,3,1,1,1,1,3,3,1,1,1,1,1,1,3],
  [3,3,3,3,3,3,1,3,3,3,3,3,0,3,3,0,3,3,3,3,3,1,3,3,3,3,3,3],
  [0,0,0,0,0,3,1,3,3,3,3,3,0,3,3,0,3,3,3,3,3,1,3,0,0,0,0,0],
  [0,0,0,0,0,3,1,3,3,0,0,0,0,0,0,0,0,0,0,3,3,1,3,0,0,0,0,0],
  [0,0,0,0,0,3,1,3,3,0,4,4,4,5,5,4,4,4,0,3,3,1,3,0,0,0,0,0],
  [3,3,3,3,3,3,1,3,3,0,4,0,0,0,0,0,0,4,0,3,3,1,3,3,3,3,3,3],
  [6,0,0,0,0,0,1,0,0,0,4,0,0,0,0,0,0,4,0,0,0,1,0,0,0,0,0,6],
  [3,3,3,3,3,3,1,3,3,0,4,0,0,0,0,0,0,4,0,3,3,1,3,3,3,3,3,3],
  [0,0,0,0,0,3,1,3,3,0,4,4,4,4,4,4,4,4,0,3,3,1,3,0,0,0,0,0],
  [0,0,0,0,0,3,1,3,3,0,0,0,0,0,0,0,0,0,0,3,3,1,3,0,0,0,0,0],
  [0,0,0,0,0,3,1,3,3,0,3,3,3,3,3,3,3,3,0,3,3,1,3,0,0,0,0,0],
  [3,3,3,3,3,3,1,3,3,0,3,3,3,3,3,3,3,3,0,3,3,1,3,3,3,3,3,3],
  [3,1,1,1,1,1,1,1,1,1,1,1,1,3,3,1,1,1,1,1,1,1,1,1,1,1,1,3],
  [3,1,3,3,3,3,1,3,3,3,3,3,1,3,3,1,3,3,3,3,3,1,3,3,3,3,1,3],
  [3,1,3,3,3,3,1,3,3,3,3,3,1,3,3,1,3,3,3,3,3,1,3,3,3,3,1,3],
  [3,2,1,1,3,3,1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1,3,3,1,1,2,3],
  [3,3,3,1,3,3,1,3,3,1,3,3,3,3,3,3,3,3,1,3,3,1,3,3,1,3,3,3],
  [3,3,3,1,3,3,1,3,3,1,3,3,3,3,3,3,3,3,1,3,3,1,3,3,1,3,3,3],
  [3,1,1,1,1,1,1,3,3,1,1,1,1,3,3,1,1,1,1,3,3,1,1,1,1,1,1,3],
  [3,1,3,3,3,3,3,3,3,3,3,3,1,3,3,1,3,3,3,3,3,3,3,3,3,3,1,3],
  [3,1,3,3,3,3,3,3,3,3,3,3,1,3,3,1,3,3,3,3,3,3,3,3,3,3,1,3],
  [3,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,3],
  [3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3],
];

export class GameMap {
  constructor() {
    this.grid = [];
    this.totalPellets = 0;
    this.eatenPellets = 0;
    this.reset();
  }

  reset() {
    this.grid = MAP_BASE.map((row) => [...row]);
    this.totalPellets = 0;
    this.eatenPellets = 0;
    for (let r = 0; r < GRID.ROWS; r++) {
      for (let c = 0; c < GRID.COLS; c++) {
        if (this.grid[r][c] === TILE.PELLET || this.grid[r][c] === TILE.ENERGIZER) {
          this.totalPellets++;
        }
      }
    }
  }

  isWall(col, row, isGhost = false, ghostEaten = false) {
    if (row < 0 || row >= GRID.ROWS) return true;
    if (col < 0 || col >= GRID.COLS) return row !== 14;
    const tile = this.grid[row][col];
    if (tile === TILE.WALL) return true;
    if (tile === TILE.HOUSE_WALL) return !isGhost;
    if (tile === TILE.HOUSE_DOOR) {
      if (!isGhost) return true;
      return !ghostEaten;
    }
    return false;
  }

  canMove(x, y, direction, isGhost = false, ghostEaten = false, step = 4) {
    if (!direction || direction === DIR.NONE) return true;
    const { TILE_SIZE, COLS } = GRID;
    const testX = x + direction.x * step;
    const testY = y + direction.y * step;

    const padding = 2;
    const leftCol = Math.floor((testX - TILE_SIZE / 2 + padding) / TILE_SIZE);
    const rightCol = Math.floor((testX + TILE_SIZE / 2 - padding) / TILE_SIZE);
    const topRow = Math.floor((testY - TILE_SIZE / 2 + padding) / TILE_SIZE);
    const bottomRow = Math.floor((testY + TILE_SIZE / 2 - padding) / TILE_SIZE);

    for (let r = topRow; r <= bottomRow; r++) {
      for (let c = leftCol; c <= rightCol; c++) {
        if (r === 14 && (c < 0 || c >= COLS)) continue;
        if (this.isWall(c, r, isGhost, ghostEaten)) return false;
      }
    }
    return true;
  }

  consumeTile(col, row) {
    if (row < 0 || row >= GRID.ROWS || col < 0 || col >= GRID.COLS) {
      return TILE.EMPTY;
    }
    const tile = this.grid[row][col];
    if (tile === TILE.PELLET || tile === TILE.ENERGIZER) {
      this.grid[row][col] = TILE.EMPTY;
      this.eatenPellets++;
      return tile;
    }
    return TILE.EMPTY;
  }

  draw(ctx, fruitActive, round) {
    const { TILE_SIZE, CANVAS_WIDTH, CANVAS_HEIGHT, ROWS, COLS } = GRID;
    ctx.fillStyle = COLORS.BACKGROUND;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const energizerBlink = Math.floor(Date.now() / 250) % 2 === 0;

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const tile = this.grid[r][c];
        const px = c * TILE_SIZE;
        const py = r * TILE_SIZE;

        if (tile === TILE.WALL) {
          ctx.strokeStyle = COLORS.WALL;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          ctx.strokeRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
        } else if (tile === TILE.HOUSE_WALL) {
          ctx.strokeStyle = COLORS.WALL;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        } else if (tile === TILE.HOUSE_DOOR) {
          ctx.fillStyle = COLORS.GHOST_DOOR;
          ctx.fillRect(px, py + TILE_SIZE / 2 - 2, TILE_SIZE, 4);
        } else if (tile === TILE.PELLET) {
          ctx.fillStyle = COLORS.PELLET;
          ctx.fillRect(px + 6, py + 6, 4, 4);
        } else if (tile === TILE.ENERGIZER && energizerBlink) {
          ctx.fillStyle = COLORS.PELLET;
          ctx.beginPath();
          ctx.arc(px + 8, py + 8, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    if (fruitActive) {
      this.drawFruit(ctx, 13.5 * TILE_SIZE, 17.5 * TILE_SIZE, Math.min(round - 1, FRUITS.length - 1));
    }
  }

  drawFruit(ctx, x, y, fruitIdx) {
    const fruit = FRUITS[fruitIdx];
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = fruit.color;
    ctx.beginPath();
    ctx.arc(-3, 2, 4, 0, Math.PI * 2);
    ctx.arc(4, 2, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#885522';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-3, -1);
    ctx.quadraticCurveTo(0, -7, 2, -7);
    ctx.moveTo(4, -1);
    ctx.quadraticCurveTo(0, -7, 2, -7);
    ctx.stroke();

    ctx.fillStyle = '#00FF00';
    ctx.fillRect(2, -8, 3, 2);

    ctx.restore();
  }
}
