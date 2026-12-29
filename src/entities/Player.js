// AXION — Futuristic astronaut player character with animated visor, limbs, dash, and bell strike

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 34;
    this.height = 50;

    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left

    // Physics state
    this.grounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.gravityDir = 1; // 1 = normal, -1 = inverted

    // Dash state
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashDir = 1;

    // Strike animation
    this.strikeTimer = 0;

    // Animation state
    this.animTime = 0;
    this.state = 'idle'; // idle | run | jump | fall | dash | strike
    this.hurtTimer = 0;
    this.squash = 1; // 1 = normal, <1 = squashed, >1 = stretched

    // Dual Batteries
    this.moveEnergy = 100;
    this.maxMoveEnergy = 100;
    this.carillonEnergy = 100;
    this.maxCarillonEnergy = 100;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.gravityDir = 1;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.strikeTimer = 0;
    this.hurtTimer = 0;
    this.moveEnergy = this.maxMoveEnergy;
    this.carillonEnergy = this.maxCarillonEnergy;
    this.squash = 1;
    this.state = 'idle';
  }

  get centerX() {
    return this.x + this.width / 2;
  }

  get centerY() {
    return this.y + this.height / 2;
  }

  triggerStrike() {
    this.strikeTimer = 0.24;
    this.squash = 1.1;
  }

  updateAnimation(dt) {
    this.animTime += dt;
    this.squash += (1 - this.squash) * Math.min(1, dt * 12);
    if (this.strikeTimer > 0) this.strikeTimer -= dt;
    if (this.hurtTimer > 0) this.hurtTimer -= dt;

    if (this.dashTimer > 0) {
      this.state = 'dash';
    } else if (this.strikeTimer > 0) {
      this.state = 'strike';
    } else if (!this.grounded) {
      this.state = this.vy * this.gravityDir < 0 ? 'jump' : 'fall';
    } else if (Math.abs(this.vx) > 18) {
      this.state = 'run';
    } else {
      this.state = 'idle';
    }
  }

  render(ctx) {
    const cx = this.centerX;
    const cy = this.centerY;

    ctx.save();
    ctx.translate(cx, cy);

    // Flip vertically when gravity is inverted
    ctx.scale(this.facing, this.gravityDir);

    // Squash & stretch
    const sx = 2 - this.squash;
    const sy = this.squash;
    ctx.scale(sx, sy);

    // Hurt flash
    if (this.hurtTimer > 0 && Math.floor(this.hurtTimer * 20) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // Idle bob or run swing
    const runCycle = this.state === 'run' ? Math.sin(this.animTime * 14) : 0;
    const bob = this.state === 'idle' ? Math.sin(this.animTime * 3.2) * 1.6 : 0;

    ctx.translate(0, bob);

    // Dash energy afterglow
    if (this.state === 'dash') {
      ctx.shadowColor = '#5eead4';
      ctx.shadowBlur = 22;
      ctx.fillStyle = 'rgba(94, 234, 212, 0.25)';
      ctx.fillRect(-26, -24, 30, 48);
    }

    // Jetpack / Battery backpack
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-17, -8, 9, 22);
    ctx.strokeRect(-17, -8, 9, 22);

    // Backpack glowing energy bar
    const ePct = this.moveEnergy / this.maxMoveEnergy;
    ctx.fillStyle = ePct < 0.25 ? '#f87171' : '#5eead4';
    ctx.fillRect(-15, 11 - 15 * ePct, 5, 15 * ePct);

    // Legs
    ctx.fillStyle = '#cbd5e1';
    const leftLegAngle = runCycle * 0.55;
    const rightLegAngle = -runCycle * 0.55;

    ctx.save();
    ctx.translate(-5, 12);
    ctx.rotate(this.state === 'jump' ? -0.35 : leftLegAngle);
    ctx.fillRect(-4, 0, 8, 13);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-4, 10, 9, 4);
    ctx.restore();

    ctx.save();
    ctx.translate(5, 12);
    ctx.rotate(this.state === 'fall' ? 0.35 : rightLegAngle);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-4, 0, 8, 13);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-4, 10, 9, 4);
    ctx.restore();

    // Torso (futuristic spacesuit)
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-10, -8, 20, 22, 5);
    ctx.fill();
    ctx.stroke();

    // Chest reactor emblem
    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.arc(2, 2, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Arm (with bell-striking swing)
    ctx.save();
    ctx.translate(6, -3);
    let armAngle = -runCycle * 0.45;
    if (this.state === 'strike') armAngle = -1.2;
    else if (this.state === 'dash') armAngle = -0.6;
    ctx.rotate(armAngle);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-3, 0, 6, 14);
    // Resonance striker wand during strike
    if (this.state === 'strike') {
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(14, 22);
      ctx.stroke();
    }
    ctx.restore();

    // Helmet
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -16, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing Cyan Visor
    ctx.save();
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    ctx.roundRect(0, -21, 11.5, 10, 4);
    ctx.fill();
    // Visor highlight
    ctx.fillStyle = '#cffafe';
    ctx.beginPath();
    ctx.roundRect(3, -19.5, 6, 3, 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }
}
