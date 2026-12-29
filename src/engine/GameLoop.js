// Fixed/clamped delta-time game loop using requestAnimationFrame

export class GameLoop {
  /**
   * @param {Object} options
   * @param {(dt: number) => void} options.onUpdate
   * @param {(ctx?: CanvasRenderingContext2D) => void} options.onRender
   * @param {number} [options.maxDeltaTime=0.05]
   */
  constructor({ onUpdate, onRender, maxDeltaTime = 0.05 }) {
    this.onUpdate = onUpdate;
    this.onRender = onRender;
    this.maxDeltaTime = maxDeltaTime;

    this.running = false;
    this.rafId = null;
    this.lastTime = 0;

    // FPS tracking
    this.fps = 0;
    this._frameCount = 0;
    this._fpsTimer = 0;

    this._tick = this._tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _tick(now) {
    if (!this.running) return;

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), this.maxDeltaTime);

    this._frameCount++;
    this._fpsTimer += rawDt;
    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._frameCount / this._fpsTimer);
      this._frameCount = 0;
      this._fpsTimer = 0;
    }

    this.onUpdate(dt);
    this.onRender();

    this.rafId = requestAnimationFrame(this._tick);
  }
}
