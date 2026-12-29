// Glowing Carillon Bell entity with unique musical pitch, ripple waves, and strike animation

const NOTE_FREQS = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
};

export class Bell {
  constructor(def) {
    this.id = def.id;
    this.baseX = def.x;
    this.baseY = def.y;
    this.x = def.x;
    this.y = def.y;
    this.radius = def.radius || 22;
    this.note = def.note || 'C5';
    this.freq = NOTE_FREQS[this.note] || 523.25;
    this.color = def.color || '#38bdf8';
    this.label = def.label || def.id;
    this.movePath = def.movePath || null; // { dx, dy, speed, phase }

    this.pulse = 0; // 0..1 animation when struck
    this.errorFlash = 0;
    this.hover = false;
    this.ripples = [];
  }

  update(dt, time) {
    if (this.movePath) {
      const m = this.movePath;
      const t = Math.sin(time * m.speed + (m.phase || 0));
      this.x = this.baseX + (m.dx || 0) * t;
      this.y = this.baseY + (m.dy || 0) * t;
    }

    this.pulse = Math.max(0, this.pulse - dt * 2.2);
    this.errorFlash = Math.max(0, this.errorFlash - dt * 3.0);

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      this.ripples[i].life -= dt * 1.4;
      this.ripples[i].r += dt * 110;
      if (this.ripples[i].life <= 0) {
        this.ripples.splice(i, 1);
      }
    }
  }

  strike() {
    this.pulse = 1;
    this.ripples.push({ r: this.radius, life: 1 });
  }

  flashError() {
    this.errorFlash = 1;
  }

  render(ctx, showHint = false) {
    ctx.save();

    // Expanding harmonic wave ripples
    for (const rip of this.ripples) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, rip.r, 0, Math.PI * 2);
      ctx.strokeStyle = this.color;
      ctx.globalAlpha = rip.life * 0.7;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Hover / proximity highlight
    if (showHint || this.hover) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 9, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Outer glow
    ctx.shadowColor = this.errorFlash > 0 ? '#ef4444' : this.color;
    ctx.shadowBlur = 14 + this.pulse * 22;

    const r = this.radius + this.pulse * 5;
    // Futuristic bell housing
    ctx.beginPath();
    ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
    ctx.fillStyle = this.errorFlash > 0 ? 'rgba(239, 68, 68, 0.35)' : 'rgba(10, 18, 36, 0.82)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = this.errorFlash > 0 ? '#f87171' : this.color;
    ctx.stroke();

    // Inner resonant core
    ctx.beginPath();
    ctx.arc(this.x, this.y, r * 0.48, 0, Math.PI * 2);
    ctx.fillStyle = this.errorFlash > 0 ? '#fca5a5' : this.color;
    ctx.fill();

    // Note / ID label
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#05070c';
    ctx.font = 'bold 12px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(this.label), this.x, this.y + 0.5);

    // Subtle pitch label below
    ctx.fillStyle = 'rgba(230, 240, 255, 0.75)';
    ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(this.note, this.x, this.y + this.radius + 14);

    ctx.restore();
  }
}
