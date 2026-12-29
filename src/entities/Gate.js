// Acoustic Security Gate unlocked by completing a linked harmonic bell sequence

export class Gate {
  constructor(def) {
    this.id = def.id || 'gate';
    this.x = def.x;
    this.y = def.y;
    this.width = def.width || 24;
    this.height = def.height || 120;
    this.sequence = def.sequence || []; // Array of bell IDs e.g. ['A', 'B', 'C']
    this.color = def.color || '#5eead4';
    this.style = def.style || 'acoustic'; // acoustic | radioactive | mechanical | frozen | dimensional

    this.unlocked = false;
    this.openProgress = 0; // 0 = closed, 1 = fully open
    this.progress = [];    // Current matched bell IDs
    this.errorFlash = 0;
    this.time = 0;
  }

  get collider() {
    if (this.openProgress > 0.75) return null;
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }

  /**
   * Process a bell strike. Returns 'match' | 'unlock' | 'error' | 'ignored'.
   */
  handleBell(bellId) {
    if (this.unlocked || this.sequence.length === 0) return 'ignored';
    const expected = this.sequence[this.progress.length];
    if (bellId === expected) {
      this.progress.push(bellId);
      if (this.progress.length >= this.sequence.length) {
        this.unlocked = true;
        return 'unlock';
      }
      return 'match';
    }
    this.progress = [];
    this.errorFlash = 1;
    // Allow starting the sequence immediately if the wrong note matches index 0
    if (bellId === this.sequence[0]) {
      this.progress.push(bellId);
      return 'match';
    }
    return 'error';
  }

  update(dt) {
    this.time += dt;
    if (this.unlocked && this.openProgress < 1) {
      this.openProgress = Math.min(1, this.openProgress + dt * 1.8);
    }
    this.errorFlash = Math.max(0, this.errorFlash - dt * 2.5);
  }

  render(ctx) {
    ctx.save();

    const slideOffset = this.openProgress * (this.height * 0.92);
    const activeColor = this.errorFlash > 0 ? '#ef4444' : this.unlocked ? '#4ade80' : this.color;

    // Frame posts
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(this.x - 4, this.y - 8, this.width + 8, 10);
    ctx.fillRect(this.x - 4, this.y + this.height - 2, this.width + 8, 10);

    // Energy barrier
    if (this.openProgress < 0.98) {
      const h = this.height - slideOffset;
      ctx.globalAlpha = 1 - this.openProgress * 0.65;
      ctx.shadowColor = activeColor;
      ctx.shadowBlur = 14;
      ctx.fillStyle = 'rgba(10, 20, 40, 0.72)';
      ctx.fillRect(this.x, this.y, this.width, h);

      ctx.strokeStyle = activeColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(this.x + 1, this.y + 1, this.width - 2, h - 2);

      // Animated energy scan bars
      const pulseY = ((this.time * 55) % Math.max(12, h));
      ctx.fillStyle = activeColor;
      ctx.globalAlpha = 0.45 * (1 - this.openProgress);
      ctx.fillRect(this.x + 3, this.y + pulseY, this.width - 6, 4);
    }

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // Sequence indicator pills above gate
    if (!this.unlocked && this.sequence.length > 0) {
      const pillW = 20;
      const gap = 4;
      const totalW = this.sequence.length * (pillW + gap) - gap;
      const startX = this.x + this.width / 2 - totalW / 2;
      const pillY = this.y - 26;

      this.sequence.forEach((id, idx) => {
        const done = idx < this.progress.length;
        ctx.fillStyle = done ? '#4ade80' : 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = done ? '#bbf7d0' : activeColor;
        ctx.lineWidth = 1.5;
        ctx.fillRect(startX + idx * (pillW + gap), pillY, pillW, 18);
        ctx.strokeRect(startX + idx * (pillW + gap), pillY, pillW, 18);
        ctx.fillStyle = done ? '#05070c' : '#e2e8f0';
        ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(id), startX + idx * (pillW + gap) + pillW / 2, pillY + 9);
      });
    }

    ctx.restore();
  }
}
