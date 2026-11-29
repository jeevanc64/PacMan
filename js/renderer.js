import { COLORS, GRID } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    canvas.width = GRID.CANVAS_WIDTH;
    canvas.height = GRID.CANVAS_HEIGHT;
    this.scorePopups = [];
    this.particles = [];
  }

  addPopup(text, x, y, color = COLORS.POPUP_GHOST) {
    this.scorePopups.push({ text, x, y, timer: 60, color });
  }

  addParticles(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * (1 + Math.random() * 2),
        vy: Math.sin(angle) * (1 + Math.random() * 2),
        life: 30 + Math.random() * 20,
        maxLife: 50,
        color,
        r: 2 + Math.random() * 2,
      });
    }
  }

  renderFrame({ map, pacman, ghostManager, store, deathProgress }) {
    map.draw(this.ctx, store.fruitActive, store.round);
    pacman.draw(this.ctx, store.gameState === 'DEATH', deathProgress);
    ghostManager.draw(this.ctx, store.frightenedTimer);
    this.drawPopups();
    this.drawParticles();
  }

  drawPopups() {
    for (let i = this.scorePopups.length - 1; i >= 0; i--) {
      const p = this.scorePopups[i];
      this.ctx.fillStyle = p.color;
      this.ctx.font = '8px "Press Start 2P", monospace';
      this.ctx.textAlign = 'center';
      this.ctx.globalAlpha = Math.min(1, p.timer / 20);
      this.ctx.fillText(p.text, p.x, p.y);
      p.y -= 0.4;
      p.timer--;
      if (p.timer <= 0) this.scorePopups.splice(i, 1);
    }
    this.ctx.globalAlpha = 1;
  }

  drawParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.9;
      p.vy *= 0.9;
      p.life--;
      this.ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      this.ctx.fill();
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    this.ctx.globalAlpha = 1;
  }

  clear() {
    this.scorePopups = [];
    this.particles = [];
  }
}

export function vibrate(pattern, enabled = true) {
  if (!enabled) return;
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {}
}
