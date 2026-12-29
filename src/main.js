// Entry point for Isotope Carillon — Phase 2 (Main Menu + Reactor Background + Sandbox)

import { CONFIG } from './config.js';
import { Engine } from './engine/Engine.js';
import { Collision } from './engine/Collision.js';
import { AudioManager } from './audio/AudioManager.js';
import { MenuBackgroundScene } from './scenes/MenuBackground.js';
import { MenuController } from './ui/MenuController.js';

const canvas = document.getElementById('game-canvas');
const engine = new Engine({
  canvas,
  width: CONFIG.width,
  height: CONFIG.height,
  backgroundColor: CONFIG.backgroundColor,
  maxDeltaTime: CONFIG.maxDeltaTime,
});

const audio = new AudioManager();
const menuBgScene = new MenuBackgroundScene(CONFIG.width, CONFIG.height);

function createPlayScene(level) {
  return {
    level,
    player: { x: 200, y: 330, width: 48, height: 48, speed: 320 },
    bell: { x: 640, y: 360, radius: 42 },
    hits: 0,
    wasColliding: false,
    pulse: 0,

    update(dt, eng) {
      const p = this.player;
      const input = eng.input;

      let dx = 0;
      let dy = 0;
      if (input.isKeyDown('KeyW') || input.isKeyDown('ArrowUp')) dy -= 1;
      if (input.isKeyDown('KeyS') || input.isKeyDown('ArrowDown')) dy += 1;
      if (input.isKeyDown('KeyA') || input.isKeyDown('ArrowLeft')) dx -= 1;
      if (input.isKeyDown('KeyD') || input.isKeyDown('ArrowRight')) dx += 1;

      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        p.x += (dx / len) * p.speed * dt;
        p.y += (dy / len) * p.speed * dt;
      }

      if (input.mouse.pressed) {
        this.bell.x = input.mouse.x;
        this.bell.y = input.mouse.y;
      }

      Collision.clampToBounds(p, eng.width, eng.height);

      const colliding = Collision.circleAABB(this.bell, p);
      if (colliding && !this.wasColliding) {
        this.hits++;
        this.pulse = 1;
        audio.playClick();
      }
      this.wasColliding = colliding;
      this.pulse = Math.max(0, this.pulse - dt * 2.5);
    },

    render(ctx, eng) {
      // Background grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= eng.width; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, eng.height);
        ctx.stroke();
      }
      for (let y = 0; y <= eng.height; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(eng.width, y);
        ctx.stroke();
      }

      const b = this.bell;
      const colliding = this.wasColliding;
      if (this.pulse > 0) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius + (1 - this.pulse) * 60, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(94, 234, 212, ${this.pulse * 0.7})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = colliding ? '#5eead4' : '#38bdf8';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#e0f2fe';
      ctx.stroke();

      const p = this.player;
      ctx.fillStyle = colliding ? '#f59e0b' : '#a78bfa';
      ctx.fillRect(p.x, p.y, p.width, p.height);
      ctx.strokeStyle = '#f5f3ff';
      ctx.strokeRect(p.x, p.y, p.width, p.height);

      ctx.font = '15px ui-monospace, SFMono-Regular, monospace';
      ctx.fillStyle = 'rgba(230, 240, 255, 0.8)';
      ctx.fillText(
        `LVL ${this.level}  |  FPS: ${eng.loop.fps}  |  Hits: ${this.hits}  |  Collision: ${colliding ? 'YES' : 'NO'}`,
        28,
        eng.height - 28
      );
    },
  };
}

new MenuController({
  audio,
  onStartLevel: (level) => engine.setScene(createPlayScene(level)),
  onReturnToMenu: () => engine.setScene(menuBgScene),
});

engine.setScene(menuBgScene);
engine.start();
