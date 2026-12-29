// Canvas game engine with DPR-aware responsive scaling

import { GameLoop } from './GameLoop.js';
import { Input } from './Input.js';

export class Engine {
  /**
   * @param {Object} options
   * @param {HTMLCanvasElement} options.canvas
   * @param {number} options.width   Logical width
   * @param {number} options.height  Logical height
   * @param {string} [options.backgroundColor='#0b0e17']
   * @param {number} [options.maxDeltaTime=0.05]
   */
  constructor({ canvas, width, height, backgroundColor = '#0b0e17', maxDeltaTime = 0.05 }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = width;
    this.height = height;
    this.backgroundColor = backgroundColor;

    // Responsive letterbox transform state (in CSS pixels)
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.dpr = 1;

    this.scene = null;

    this.input = new Input(canvas, () => ({
      scale: this.scale,
      offsetX: this.offsetX,
      offsetY: this.offsetY,
    }));

    this.loop = new GameLoop({
      onUpdate: (dt) => this._update(dt),
      onRender: () => this._render(),
      maxDeltaTime,
    });

    this._onResize = this.resize.bind(this);
    window.addEventListener('resize', this._onResize);
    this.resize();
  }

  setScene(scene) {
    this.scene = scene;
    if (this.scene && typeof this.scene.onAttach === 'function') {
      this.scene.onAttach(this);
    }
  }

  start() {
    this.loop.start();
  }

  stop() {
    this.loop.stop();
  }

  destroy() {
    this.stop();
    this.input.destroy();
    window.removeEventListener('resize', this._onResize);
  }

  resize() {
    const parent = this.canvas.parentElement || document.body;
    const viewW = parent.clientWidth || window.innerWidth;
    const viewH = parent.clientHeight || window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(viewW * this.dpr);
    this.canvas.height = Math.floor(viewH * this.dpr);
    this.canvas.style.width = `${viewW}px`;
    this.canvas.style.height = `${viewH}px`;

    const scaleX = viewW / this.width;
    const scaleY = viewH / this.height;
    this.scale = Math.min(scaleX, scaleY);

    this.offsetX = (viewW - this.width * this.scale) / 2;
    this.offsetY = (viewH - this.height * this.scale) / 2;
  }

  _update(dt) {
    if (this.scene && typeof this.scene.update === 'function') {
      this.scene.update(dt, this);
    }
    this.input.endFrame();
  }

  _render() {
    const ctx = this.ctx;
    ctx.save();

    // Clear full viewport (letterbox area)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#05070c';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Transform into logical coordinate space with DPR scaling
    ctx.setTransform(
      this.scale * this.dpr,
      0,
      0,
      this.scale * this.dpr,
      this.offsetX * this.dpr,
      this.offsetY * this.dpr
    );

    // Clip and fill logical game viewport
    ctx.beginPath();
    ctx.rect(0, 0, this.width, this.height);
    ctx.clip();

    ctx.fillStyle = this.backgroundColor;
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.scene && typeof this.scene.render === 'function') {
      this.scene.render(ctx, this);
    }

    ctx.restore();
  }
}
