// Full playable GameScene for Isotope Carillon (all 10 levels & mechanics)

import { Collision } from '../engine/Collision.js';
import { Player } from '../entities/Player.js';
import { Bell } from '../entities/Bell.js';
import { Gate } from '../entities/Gate.js';
import { ParticleSystem } from '../entities/Particles.js';

export class GameScene {
  /**
   * @param {Object} options
   * @param {Object} options.levelData
   * @param {import('../audio/AudioManager.js').AudioManager} options.audio
   * @param {(result: { level: number, score: number, stars: number, elapsed: number }) => void} options.onLevelComplete
   */
  constructor({ levelData, audio, onLevelComplete }) {
    this.levelData = levelData;
    this.audio = audio;
    this.onLevelComplete = onLevelComplete;

    this.time = 0;
    this.elapsed = 0;
    this.paused = false;
    this.completed = false;
    this.echoTimer = 0;
    this.portalCooldown = 0;
    this.gravCooldown = 0;
    this.errors = 0;
    this.damageTaken = 0;
    this.message = '';
    this.messageTimer = 0;

    this.player = new Player(levelData.spawn.x, levelData.spawn.y);
    this.bells = levelData.bells.map((b) => new Bell(b));
    this.gates = levelData.gates.map((g) => new Gate(g));
    this.particles = new ParticleSystem();
    this.particles.seedAmbient(
      levelData.ambientMode === 'snow' ? 75 : 46,
      1280,
      720,
      levelData.ambientColor,
      levelData.ambientMode
    );
    (levelData.hazards || []).forEach((h) => this.particles.spawnHazard(h));

    // Clone platforms with runtime positions
    this.platforms = levelData.platforms.map((p) => ({
      ...p,
      baseX: p.x,
      baseY: p.y,
      dx: 0,
      dy: 0,
    }));

    this.audio.setLevelTheme(levelData.theme || 0);
  }

  restart() {
    this.time = 0;
    this.elapsed = 0;
    this.completed = false;
    this.echoTimer = 0;
    this.errors = 0;
    this.damageTaken = 0;
    this.player.reset(this.levelData.spawn.x, this.levelData.spawn.y);
    this.bells = this.levelData.bells.map((b) => new Bell(b));
    this.gates = this.levelData.gates.map((g) => new Gate(g));
    this.particles.clear();
    this.particles.seedAmbient(
      this.levelData.ambientMode === 'snow' ? 75 : 46,
      1280,
      720,
      this.levelData.ambientColor,
      this.levelData.ambientMode
    );
    (this.levelData.hazards || []).forEach((h) => this.particles.spawnHazard(h));
  }

  showMessage(text, duration = 2.0) {
    this.message = text;
    this.messageTimer = duration;
  }

  strikeBell(bell) {
    if (this.player.carillonEnergy < 12) {
      this.showMessage('LOW CARILLON ENERGY', 1.2);
      this.audio.playError();
      return;
    }
    this.player.carillonEnergy = Math.max(0, this.player.carillonEnergy - 12);
    this.player.triggerStrike();
    bell.strike();
    this.audio.playBell(bell.freq);
    this.particles.burst(bell.x, bell.y, bell.color, 14, 140);

    // Reveal sound-activated echo platforms
    this.echoTimer = 5.5;

    let anyUnlock = false;
    let anyError = false;
    for (const gate of this.gates) {
      const res = gate.handleBell(bell.id);
      if (res === 'unlock') {
        anyUnlock = true;
        this.particles.burst(gate.x + gate.width / 2, gate.y + gate.height / 2, '#4ade80', 22, 180);
      } else if (res === 'error') {
        anyError = true;
      }
    }

    if (anyUnlock) {
      this.audio.playGateUnlock();
      this.showMessage('ACOUSTIC GATE UNLOCKED', 2.2);
    } else if (anyError) {
      this.errors++;
      bell.flashError();
      this.audio.playError();
      this.showMessage('SEQUENCE RESET', 1.2);
    }
  }

  update(dt, eng) {
    if (this.paused || this.completed) return;

    this.time += dt;
    this.elapsed += dt;
    if (this.echoTimer > 0) this.echoTimer -= dt;
    if (this.portalCooldown > 0) this.portalCooldown -= dt;
    if (this.gravCooldown > 0) this.gravCooldown -= dt;
    if (this.messageTimer > 0) this.messageTimer -= dt;

    // Update moving platforms
    for (const plat of this.platforms) {
      const prevX = plat.x;
      const prevY = plat.y;
      if (plat.movePath) {
        const m = plat.movePath;
        const s = Math.sin(this.time * m.speed + (m.phase || 0));
        plat.x = plat.baseX + (m.dx || 0) * s;
        plat.y = plat.baseY + (m.dy || 0) * s;
      }
      plat.dx = plat.x - prevX;
      plat.dy = plat.y - prevY;
    }

    // Update bells, gates, particles
    this.bells.forEach((b) => {
      b.update(dt, this.time);
      b.hover = Collision.pointInCircle(eng.input.mouse.x, eng.input.mouse.y, b);
    });
    this.gates.forEach((g) => g.update(dt));
    this.particles.update(dt, this.time, eng.width, eng.height);

    // Player controls & physics
    const p = this.player;
    const input = eng.input;
    const moveSpeed = 300;
    const accel = this.levelData.friction > 0.9 ? 1100 : 2600;
    const grav = this.levelData.gravity * p.gravityDir;

    // Battery regeneration
    p.moveEnergy = Math.min(p.maxMoveEnergy, p.moveEnergy + dt * 11);
    p.carillonEnergy = Math.min(p.maxCarillonEnergy, p.carillonEnergy + dt * 9);

    // Energy restoration stations
    for (const st of this.levelData.stations || []) {
      const dist = Math.hypot(p.centerX - st.x, p.centerY - st.y);
      if (dist < st.radius + 32) {
        p.moveEnergy = Math.min(p.maxMoveEnergy, p.moveEnergy + dt * 65);
        p.carillonEnergy = Math.min(p.maxCarillonEnergy, p.carillonEnergy + dt * 65);
      }
    }

    // Horizontal movement
    const left = input.isKeyDown('KeyA') || input.isKeyDown('ArrowLeft');
    const right = input.isKeyDown('KeyD') || input.isKeyDown('ArrowRight');
    const dir = (right ? 1 : 0) - (left ? 1 : 0);

    if (p.dashCooldown > 0) p.dashCooldown -= dt;

    // Dash input (Shift / K)
    if ((input.isKeyPressed('ShiftLeft') || input.isKeyPressed('ShiftRight') || input.isKeyPressed('KeyK')) && p.dashCooldown <= 0) {
      if (p.moveEnergy >= 25) {
        p.moveEnergy -= 25;
        p.dashTimer = 0.16;
        p.dashCooldown = 0.45;
        p.dashDir = dir !== 0 ? dir : p.facing;
        p.vy = 0;
        this.audio.playDash();
        this.particles.burst(p.centerX, p.centerY, '#5eead4', 8, 120);
      } else {
        this.showMessage('LOW MOVE ENERGY', 1.0);
      }
    }

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.vx = p.dashDir * 680;
      this.particles.spawnTrail(p.centerX, p.centerY, '#5eead4', 5);
    } else {
      if (dir !== 0) {
        p.vx += dir * accel * dt;
        p.vx = Math.max(-moveSpeed, Math.min(moveSpeed, p.vx));
        p.facing = dir;
        if (p.grounded && Math.random() < 0.25) {
          this.particles.spawnTrail(p.centerX, p.y + p.height - 4, this.levelData.accent, 2.5);
        }
      } else {
        p.vx *= Math.pow(this.levelData.friction, dt * 60);
        if (Math.abs(p.vx) < 4) p.vx = 0;
      }
      // Gravity
      p.vy += grav * dt;
      p.vy = Math.max(-850, Math.min(850, p.vy));
    }

    // Coyote time & jump buffer
    if (p.grounded) p.coyoteTimer = 0.12;
    else p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

    const jumpPressed =
      input.isKeyPressed('KeyW') || input.isKeyPressed('ArrowUp') || input.isKeyPressed('Space');
    if (jumpPressed) p.jumpBufferTimer = 0.12;
    else p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);

    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
      p.vy = -560 * p.gravityDir;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.squash = 1.22;
      this.audio.playJump();
      this.particles.burst(p.centerX, p.gravityDir > 0 ? p.y + p.height : p.y, '#e0f2fe', 5, 70);
    }

    const wasGrounded = p.grounded;
    p.grounded = false;

    // Collect solid colliders
    const solids = this.platforms.filter((pl) => !pl.echo || this.echoTimer > 0);
    for (const g of this.gates) {
      if (g.collider) solids.push(g.collider);
    }

    // Move X & resolve
    p.x += p.vx * dt;
    for (const s of solids) {
      if (Collision.aabb(p, s)) {
        if (p.vx > 0) p.x = s.x - p.width;
        else if (p.vx < 0) p.x = s.x + s.width;
        p.vx = 0;
      }
    }

    // Move Y & resolve
    p.y += p.vy * dt;
    for (const s of solids) {
      if (Collision.aabb(p, s)) {
        if (p.vy > 0) {
          p.y = s.y - p.height;
          if (p.gravityDir > 0) {
            p.grounded = true;
            if (s.dx) p.x += s.dx;
          }
        } else if (p.vy < 0) {
          p.y = s.y + s.height;
          if (p.gravityDir < 0) {
            p.grounded = true;
            if (s.dx) p.x += s.dx;
          }
        }
        p.vy = 0;
      }
    }

    if (!wasGrounded && p.grounded) {
      p.squash = 0.78;
      this.audio.playLand();
      this.particles.burst(p.centerX, p.gravityDir > 0 ? p.y + p.height : p.y, '#cbd5e1', 5, 65);
    }

    // Keep within horizontal bounds; respawn if fallen off world
    p.x = Math.max(0, Math.min(p.x, eng.width - p.width));
    if (p.y > eng.height + 120 || p.y < -140) {
      this.audio.playHurt();
      this.damageTaken++;
      p.reset(this.levelData.spawn.x, this.levelData.spawn.y);
      this.showMessage('RESPAWNED', 1.2);
    }

    // Bell striking: E key near bell OR click on bell
    if (input.isKeyPressed('KeyE') || input.isKeyPressed('KeyF')) {
      const near = this.bells.find((b) => Math.hypot(p.centerX - b.x, p.centerY - b.y) < b.radius + 70);
      if (near) this.strikeBell(near);
    }
    if (input.mouse.pressed) {
      const clicked = this.bells.find((b) => Collision.pointInCircle(input.mouse.x, input.mouse.y, b));
      if (clicked) this.strikeBell(clicked);
    }

    // Portals
    if (this.portalCooldown <= 0) {
      for (const portal of this.levelData.portals || []) {
        if (Math.hypot(p.centerX - portal.x, p.centerY - portal.y) < portal.radius + 16) {
          p.x = portal.targetX - p.width / 2;
          p.y = portal.targetY - p.height / 2;
          this.portalCooldown = 0.8;
          this.audio.playPortal();
          this.particles.burst(portal.targetX, portal.targetY, portal.color, 18, 150);
          break;
        }
      }
    }

    // Gravity switches
    if (this.gravCooldown <= 0) {
      for (const gs of this.levelData.gravSwitches || []) {
        if (Math.hypot(p.centerX - gs.x, p.centerY - gs.y) < gs.radius + 18) {
          p.gravityDir *= -1;
          p.vy = -120 * p.gravityDir;
          this.gravCooldown = 0.9;
          this.audio.playGravityFlip();
          this.showMessage(p.gravityDir < 0 ? 'GRAVITY INVERTED' : 'GRAVITY NORMAL', 1.5);
          this.particles.burst(gs.x, gs.y, '#22d3ee', 14, 130);
          break;
        }
      }
    }

    // Radioactive hazard collisions
    if (p.hurtTimer <= 0) {
      for (const h of this.particles.hazards) {
        if (Collision.circleAABB(h, p)) {
          p.hurtTimer = 1.0;
          this.damageTaken++;
          p.moveEnergy = Math.max(0, p.moveEnergy - 20);
          this.audio.playHurt();
          this.particles.burst(h.x, h.y, h.color, 16, 150);
          this.showMessage('RADIATION HIT!', 1.2);
          break;
        }
      }
      for (const rz of this.levelData.radZones || []) {
        if (Collision.aabb(p, rz)) {
          p.hurtTimer = 0.8;
          this.damageTaken++;
          p.moveEnergy = Math.max(0, p.moveEnergy - 15);
          this.audio.playHurt();
          this.showMessage('TOXIC ZONE!', 1.0);
          break;
        }
      }
    }

    p.updateAnimation(dt);

    // Exit check
    if (Collision.aabb(p, this.levelData.exit)) {
      this.completed = true;
      this.audio.playVictory();
      this.particles.burst(
        this.levelData.exit.x + this.levelData.exit.width / 2,
        this.levelData.exit.y + this.levelData.exit.height / 2,
        '#4ade80',
        28,
        220
      );
      const stars = this.damageTaken === 0 && this.errors === 0 ? 3 : this.damageTaken <= 2 ? 2 : 1;
      const score = Math.max(100, Math.round(1200 - this.elapsed * 8 - this.damageTaken * 120 - this.errors * 80));
      this.onLevelComplete({ level: this.levelData.id, score, stars, elapsed: this.elapsed });
    }
  }

  _renderBackground(ctx, w, h) {
    const ld = this.levelData;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, ld.bgTop);
    grad.addColorStop(1, ld.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle sci-fi grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Level-specific ambient architecture
    ctx.save();
    if (ld.decor === 'observatory') {
      ctx.fillStyle = 'rgba(192, 132, 252, 0.16)';
      ctx.beginPath();
      ctx.arc(980, 180, 120, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(233, 213, 255, 0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(980, 180, 180, 32, -0.25, 0, Math.PI * 2);
      ctx.stroke();
    } else if (ld.decor === 'clockwork' || ld.decor === 'finale') {
      ctx.translate(640, 360);
      ctx.rotate(this.time * 0.15);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.14)';
      ctx.lineWidth = 16;
      ctx.setLineDash([28, 20]);
      ctx.beginPath();
      ctx.arc(0, 0, 210, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (ld.decor === 'cyclotron' || ld.decor === 'chromatic') {
      ctx.translate(640, 360);
      ctx.rotate(-this.time * 0.22);
      ctx.strokeStyle = ld.accent;
      ctx.globalAlpha = 0.14;
      ctx.lineWidth = 4;
      ctx.setLineDash([60, 30]);
      ctx.beginPath();
      ctx.arc(0, 0, 240, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  render(ctx, eng) {
    this._renderBackground(ctx, eng.width, eng.height);

    // Radiation zones
    for (const rz of this.levelData.radZones || []) {
      ctx.fillStyle = rz.color;
      ctx.fillRect(rz.x, rz.y, rz.width, rz.height);
      ctx.strokeStyle = '#a3e635';
      ctx.lineWidth = 2;
      ctx.strokeRect(rz.x, rz.y, rz.width, rz.height);
    }

    // Platforms
    for (const pl of this.platforms) {
      if (pl.echo) {
        if (this.echoTimer <= 0) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
          ctx.setLineDash([6, 6]);
          ctx.strokeRect(pl.x, pl.y, pl.width, pl.height);
          ctx.setLineDash([]);
          continue;
        }
        ctx.globalAlpha = Math.min(1, this.echoTimer);
      }
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(pl.x, pl.y, pl.width, pl.height);
      ctx.fillStyle = this.levelData.accent;
      ctx.fillRect(pl.x, pl.y, pl.width, 3);
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(pl.x, pl.y, pl.width, pl.height);
      ctx.globalAlpha = 1;
    }

    // Energy restoration stations
    for (const st of this.levelData.stations || []) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 4);
      ctx.save();
      ctx.shadowColor = '#5eead4';
      ctx.shadowBlur = 12 + pulse * 10;
      ctx.fillStyle = 'rgba(20, 184, 166, 0.25)';
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚡', st.x, st.y + 1);
      ctx.restore();
    }

    // Portals
    for (const portal of this.levelData.portals || []) {
      ctx.save();
      ctx.translate(portal.x, portal.y);
      ctx.rotate(this.time * 2.4);
      ctx.strokeStyle = portal.color;
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, portal.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = portal.color;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(0, 0, portal.radius - 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Gravity switches
    for (const gs of this.levelData.gravSwitches || []) {
      ctx.save();
      ctx.strokeStyle = '#f87171';
      ctx.fillStyle = 'rgba(248, 113, 113, 0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gs.x, gs.y, gs.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⇅', gs.x, gs.y);
      ctx.restore();
    }

    // Exit portal
    const ex = this.levelData.exit;
    const exPulse = 0.5 + 0.5 * Math.sin(this.time * 3);
    ctx.save();
    ctx.shadowColor = '#4ade80';
    ctx.shadowBlur = 18 + exPulse * 14;
    ctx.fillStyle = 'rgba(74, 222, 128, 0.22)';
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(ex.x, ex.y, ex.width, ex.height, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dcfce7';
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', ex.x + ex.width / 2, ex.y + ex.height / 2 + 4);
    ctx.restore();

    // Bells & Gates
    this.bells.forEach((b) => {
      const near = Math.hypot(this.player.centerX - b.x, this.player.centerY - b.y) < b.radius + 70;
      b.render(ctx, near);
    });
    this.gates.forEach((g) => g.render(ctx));

    // Particles & AXION player
    this.particles.render(ctx);
    this.player.render(ctx);

    // Dual Battery HUD (bottom-left)
    this._renderHUD(ctx, eng);
  }

  _renderHUD(ctx, eng) {
    const p = this.player;
    const x = 24;
    const y = eng.height - 72;

    const drawBar = (label, value, max, color, offsetY) => {
      const pct = Math.max(0, Math.min(1, value / max));
      const low = pct < 0.25;
      ctx.fillStyle = 'rgba(10, 18, 36, 0.78)';
      ctx.fillRect(x, y + offsetY, 178, 18);
      ctx.fillStyle = low ? '#ef4444' : color;
      ctx.fillRect(x + 2, y + offsetY + 2, 174 * pct, 14);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y + offsetY, 178, 18);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${label} ${Math.round(pct * 100)}%`, x + 8, y + offsetY + 12.5);
    };

    drawBar('MOVE', p.moveEnergy, p.maxMoveEnergy, '#5eead4', 0);
    drawBar('CARILLON', p.carillonEnergy, p.maxCarillonEnergy, '#a78bfa', 24);

    // Controls hint
    ctx.fillStyle = 'rgba(230, 240, 255, 0.65)';
    ctx.font = '12px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      `MOVE: A/D  JUMP: W/SPACE  DASH: SHIFT  BELL: E / CLICK   |   ${eng.loop.fps} FPS`,
      eng.width - 24,
      eng.height - 26
    );

    // Floating event message
    if (this.messageTimer > 0 && this.message) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.messageTimer);
      ctx.fillStyle = '#e0f2fe';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = this.levelData.accent;
      ctx.shadowBlur = 12;
      ctx.fillText(this.message, eng.width / 2, 68);
      ctx.restore();
    }
  }
}
