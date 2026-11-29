/**
 * Game configuration, grid dimensions, color tokens, difficulty curves, and achievements.
 */

export const GRID = {
  COLS: 28,
  TOTAL_ROWS: 36,
  ROWS: 31,
  TILE_SIZE: 16,
  CANVAS_WIDTH: 28 * 16,  // 448px
  CANVAS_HEIGHT: 31 * 16, // 496px
};

export const COLORS = {
  BACKGROUND: '#000000',
  WALL: '#2121DE',
  PELLET: '#FFB897',
  PACMAN: '#FFFF00',
  GHOST_DOOR: '#FFB8FF',
  GHOSTS: {
    BLINKY: '#FF0000',
    PINKY: '#FFB8FF',
    INKY: '#00FFFF',
    CLYDE: '#FFB852',
    FRIGHTENED: '#0000DE',
    FRIGHTENED_FLASH: '#FFB897',
    FRIGHTENED_FACE: '#FFB897',
    FRIGHTENED_FACE_FLASH: '#FF0000',
    EYE_SCLERA: '#FFFFFF',
    EYE_PUPIL: '#2121DE',
  },
  POPUP_GHOST: '#00FFFF',
  POPUP_FRUIT: '#FFB897',
  POPUP_LIFE: '#00FF66',
};

export const DIR = {
  NONE:  { x: 0,  y: 0,  name: 'none' },
  UP:    { x: 0,  y: -1, name: 'up' },
  DOWN:  { x: 0,  y: 1,  name: 'down' },
  LEFT:  { x: -1, y: 0,  name: 'left' },
  RIGHT: { x: 1,  y: 0,  name: 'right' },
};

export const OPPOSITE_DIR = {
  up: DIR.DOWN,
  down: DIR.UP,
  left: DIR.RIGHT,
  right: DIR.LEFT,
  none: DIR.NONE,
};

export const TIMERS = {
  FIXED_STEP_MS: 1000 / 60,
  READY_FRAMES: 110,
  GHOST_FREEZE_FRAMES: 36,
  DEATH_FRAMES: 80,
  ROUND_CLEAR_FRAMES: 110,
  FRIGHTENED_FLASH_MS: 2200,
  FRUIT_FRAMES: 600,
};

export const DIFFICULTIES = {
  EASY: {
    label: 'EASY',
    pacmanScale: 1.0,
    ghostScale: 0.85,
    frightenedMs: 10000,
    scatterMs: 8000,
    chaseMs: 16000,
  },
  NORMAL: {
    label: 'NORMAL',
    pacmanScale: 1.0,
    ghostScale: 1.0,
    frightenedMs: 8000,
    scatterMs: 7000,
    chaseMs: 20000,
  },
  HARD: {
    label: 'HARD',
    pacmanScale: 1.05,
    ghostScale: 1.15,
    frightenedMs: 5500,
    scatterMs: 5000,
    chaseMs: 24000,
  },
};

export const EXTRA_LIFE_SCORE = 10000;

export const FRUITS = [
  { name: 'Cherry',     pts: 100,  color: '#FF0033', icon: '🍒' },
  { name: 'Strawberry', pts: 300,  color: '#FF3366', icon: '🍓' },
  { name: 'Orange',     pts: 500,  color: '#FFAA00', icon: '🍊' },
  { name: 'Apple',      pts: 700,  color: '#EE0000', icon: '🍎' },
  { name: 'Melon',      pts: 1000, color: '#44DD44', icon: '🍈' },
  { name: 'Galaxian',   pts: 2000, color: '#FFDD00', icon: '🚀' },
  { name: 'Bell',       pts: 3000, color: '#FFEE22', icon: '🔔' },
  { name: 'Key',        pts: 5000, color: '#00FFFF', icon: '🔑' },
];

export const ACHIEVEMENTS_CATALOG = [
  { id: 'FIRST_BITE',    title: 'First Bite',    desc: 'Eat your first pellet' },
  { id: 'POWER_UP',      title: 'Power Up!',     desc: 'Eat a Power Energizer' },
  { id: 'GHOST_HUNTER',  title: 'Ghost Hunter',  desc: 'Eat a frightened ghost' },
  { id: 'QUAD_COMBO',    title: 'Quad Combo',    desc: 'Eat 4 ghosts in one energizer' },
  { id: 'FRUIT_LOVER',   title: 'Fruit Lover',   desc: 'Collect a bonus fruit' },
  { id: 'EXTRA_LIFE',    title: '1UP!',          desc: 'Earn an extra life at 10,000 pts' },
  { id: 'STAGE_CLEARED', title: 'Maze Master',   desc: 'Clear a full round' },
];

export function getRoundConfig(round, difficultyKey = 'NORMAL') {
  const diff = DIFFICULTIES[difficultyKey] || DIFFICULTIES.NORMAL;
  const boost = Math.min((round - 1) * 0.07, 0.45);
  const frightenedDecay = Math.max(0.45, 1 - (round - 1) * 0.08);
  return {
    pacmanSpeed: (2.0 + boost * 0.55) * diff.pacmanScale,
    ghostNormalSpeed: (1.85 + boost) * diff.ghostScale,
    ghostFrightenedSpeed: (1.1 + boost * 0.25) * diff.ghostScale,
    ghostEatenSpeed: 3.6,
    frightenedMs: Math.round(diff.frightenedMs * frightenedDecay),
    scatterMs: Math.max(3500, diff.scatterMs - (round - 1) * 350),
    chaseMs: diff.chaseMs + (round - 1) * 1500,
  };
}
