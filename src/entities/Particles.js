// Particle system: movement dust, sparks, explosions, snowfall, and radioactive half-life hazards

export class ParticleSystem {
  constructor() {
    this.fx = [];       // Short-lived visual particles
    this.hazards = [];  // Dangerous radioactive moving particles with half-life decay
    this.ambient = [];  // Ambient dust / snow / stars
  }

  clear() {
    this.fx = [];
    this.hazards = [];
    this.ambient = [];
  }

  seedAmbient(count, width, height, color = '#5eead4', mode = 'float') {
    this.ambient = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: mode === 'snow' ? (Math.random() - 0.5) * 28 : (Math.random() - 0.5) * 16,
      vy: mode === 'snow' ? 35 + Math.random() * 45 : -6 - Math.random() * 14,
      r: 1 + Math.random() * (mode === 'snow' ? 2.8 : 2),
      alpha: 0.25 + Math.random() * 0.55,
      color,
      phase: Math.random() * Math.PI * 2,
      mode,
    }));
  }

  spawnHazard(def) {
    this.hazards.push({
      x: def.x,
      y: def.y,
      baseX: def.x,
      baseY: def.y,
      dx: def.dx || 0,
      dy: def.dy || 0,
      speed: def.speed || 1.4,
      phase: def.phase || 0,
      radius: def.radius || 9,
      halfLife: def.halfLife || 8,
      age: 0,
      color: def.color || '#a3e635',
      trail: [],
    });
  }

  burst(x, y, color = '#5eead4', count = 12, speed = 150) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const s = speed * (0.4 + Math.random() * 0.7);
      this.fx.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        r: 2 + Math.random() * 3,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        color,
      });
    }
  }

  spawnTrail(x, y, color = '#5eead4', r = 3) {
    this.fx.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y + (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * 20,
      vy: (Math.random() - 0.5) * 20,
      r,
      life: 0.25,
      maxLife: 0.25,
      color,
    });
  }

  update(dt, time, width, height) {
    // Update short-lived FX
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const p = this.fx[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.fx.splice(i, 1);
    }

    // Update ambient
    for (const a of this.ambient) {
      a.x += a.vx * dt + Math.sin(time + a.phase) * 6 * dt;
      a.y += a.vy * dt;
      if (a.y < -10) {
        a.y = height + 10;
        a.x = Math.random() * width;
      } else if (a.y > height + 10) {
        a.y = -10;
        a.x = Math.random() * width;
      }
      if (a.x < -10) a.x = width + 10;
      if (a.x > width + 10) a.x = -10;
    }

    // Update radioactive hazards with half-life pulse decay/regeneration
    for (const h of this.hazards) {
      h.age += dt;
      const t = Math.sin(time * h.speed + h.phase);
      h.x = h.baseX + h.dx * t;
      h.y = h.baseY + h.dy * t;

      // Half-life decay factor (smoothly cycles for continuous gameplay)
      const cycle = (h.age % (h.halfLife * 2)) / h.halfLife;
      h.intensity = Math.max(0.35, Math.pow(0.5, cycle * 0.8));

      h.trail.push({ x: h.x, y: h.y });
      if (h.trail.length > 10) h.trail.shift();
    }
  }

  render(ctx) {
    // Ambient particles
    for (const a of this.ambient) {
      ctx.globalAlpha = a.alpha;
      ctx.fillStyle = a.color;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // FX particles
    for (const p of this.fx) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Radioactive hazards & glowing trails
    for (const h of this.hazards) {
      for (let i = 0; i < h.trail.length; i++) {
        const pt = h.trail[i];
        const frac = i / h.trail.length;
        ctx.globalAlpha = frac * 0.45 * (h.intensity || 1);
        ctx.fillStyle = h.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, h.radius * frac * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.shadowColor = h.color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = h.color;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius * (0.85 + 0.25 * (h.intensity || 1)), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.globalAlpha = 1;
  }
}
