// Entry point for Isotope Carillon — Phase 1 Sandbox Demo

import { CONFIG } from './config.js';
import { Engine } from './engine/Engine.js';
import { Collision } from './engine/Collision.js';

const canvas = document.getElementById('game-canvas');
const engine = new Engine({
  canvas,
  width: CONFIG.width,
  height: CONFIG.height,
  backgroundColor: CONFIG.backgroundColor,
  maxDeltaTime: CONFIG.maxDeltaTime,
});

// Simple Phase 1 test scene verifying game loop, input, scaling, and collision
const demoScene = {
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

    // Move bell on mouse click
    if (input.mouse.pressed) {
      this.bell.x = input.mouse.x;
      this.bell.y = input.mouse.y;
    }

    Collision.clampToBounds(p, eng.width, eng.height);

    const colliding = Collision.circleAABB(this.bell, p);
    if (colliding && !this.wasColliding) {
      this.hits++;
      this.pulse = 1;
    }
    this.wasColliding = colliding;
    this.pulse = Math.max(0, this.pulse - dt * 2.5);
  },

  render(ctx, eng) {
    // Subtle background grid
    ctx.strokeStyle = 'rgba(110, 160, 255, 0.08)';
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

    // Bell (circle collider)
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

    // Player (AABB collider)
    const p = this.player;
    ctx.fillStyle = colliding ? '#f59e0b' : '#a78bfa';
    ctx.fillRect(p.x, p.y, p.width, p.height);
    ctx.strokeStyle = '#f5f3ff';
    ctx.strokeRect(p.x, p.y, p.width, p.height);

    // HUD
    ctx.fillStyle = '#e6f0ff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('ISOTOPE CARILLON — Phase 1', 28, 42);

    ctx.font = '15px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = 'rgba(230, 240, 255, 0.8)';
    ctx.fillText(`FPS: ${eng.loop.fps}  |  Hits: ${this.hits}  |  Collision: ${colliding ? 'YES' : 'NO'}`, 28, 70);
    ctx.fillText('Move: WASD / Arrows  |  Relocate Bell: Click', 28, eng.height - 28);
  },
};

engine.setScene(demoScene);
engine.start();
