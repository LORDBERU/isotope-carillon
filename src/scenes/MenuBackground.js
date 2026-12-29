// Futuristic reactor background scene with concentric rings & floating isotope particles

export class MenuBackgroundScene {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;

    // Floating particles
    const palette = ['#38bdf8', '#5eead4', '#a78bfa', '#f472b6'];
    this.particles = Array.from({ length: 68 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 20,
      vy: -8 - Math.random() * 22,
      radius: 1 + Math.random() * 2.4,
      alpha: 0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      color: palette[Math.floor(Math.random() * palette.length)],
    }));

    // Reactor rotating ring specs
    this.rings = [
      { radius: 115, width: 3, speed: 0.45, color: 'rgba(94, 234, 212, 0.55)', dashes: [38, 18, 12, 18] },
      { radius: 165, width: 2, speed: -0.28, color: 'rgba(56, 189, 248, 0.42)', dashes: [70, 26] },
      { radius: 225, width: 6, speed: 0.16, color: 'rgba(167, 139, 250, 0.28)', dashes: [110, 40, 22, 40] },
      { radius: 295, width: 1.5, speed: -0.1, color: 'rgba(56, 189, 248, 0.22)', dashes: [18, 14] },
      { radius: 370, width: 2, speed: 0.06, color: 'rgba(94, 234, 212, 0.14)', dashes: [140, 90] },
    ];
  }

  update(dt) {
    this.time += dt;
    for (const p of this.particles) {
      p.x += p.vx * dt + Math.sin(this.time * 1.1 + p.phase) * 8 * dt;
      p.y += p.vy * dt;
      if (p.y < -12) {
        p.y = this.height + 12;
        p.x = Math.random() * this.width;
      }
      if (p.x < -12) p.x = this.width + 12;
      if (p.x > this.width + 12) p.x = -12;
    }
  }

  render(ctx, eng) {
    const w = eng.width;
    const h = eng.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 1.8);

    // Deep space radial backdrop
    const bgGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, w * 0.72);
    bgGrad.addColorStop(0, '#10213a');
    bgGrad.addColorStop(0.45, '#0b1222');
    bgGrad.addColorStop(1, '#05070c');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle sci-fi perspective grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
    ctx.lineWidth = 1;
    const step = 64;
    for (let x = 0; x <= w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Core reactor energy halo
    const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, 240 + pulse * 45);
    halo.addColorStop(0, `rgba(94, 234, 212, ${0.28 + pulse * 0.14})`);
    halo.addColorStop(0.35, `rgba(56, 189, 248, ${0.14 + pulse * 0.06})`);
    halo.addColorStop(0.7, 'rgba(139, 92, 246, 0.05)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, 290, 0, Math.PI * 2);
    ctx.fill();

    // Rotating concentric reactor rings
    ctx.save();
    ctx.translate(cx, cy);
    for (const r of this.rings) {
      ctx.save();
      ctx.rotate(this.time * r.speed);
      ctx.beginPath();
      ctx.setLineDash(r.dashes);
      ctx.arc(0, 0, r.radius, 0, Math.PI * 2);
      ctx.lineWidth = r.width;
      ctx.strokeStyle = r.color;
      ctx.stroke();
      ctx.restore();
    }

    // Reactor core inner spokes
    ctx.rotate(-this.time * 0.18);
    ctx.setLineDash([]);
    ctx.strokeStyle = `rgba(94, 234, 212, ${0.18 + pulse * 0.1})`;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58);
      ctx.lineTo(Math.cos(a) * 108, Math.sin(a) * 108);
      ctx.stroke();
    }

    // Glowing inner isotope core
    const coreGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 52 + pulse * 10);
    coreGrad.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
    coreGrad.addColorStop(0.45, 'rgba(94, 234, 212, 0.45)');
    coreGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Floating particles
    for (const p of this.particles) {
      const twinkle = 0.7 + 0.3 * Math.sin(this.time * 2.4 + p.phase);
      ctx.globalAlpha = p.alpha * twinkle;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
