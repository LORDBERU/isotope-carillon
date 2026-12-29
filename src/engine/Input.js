// Keyboard and mouse input manager mapped to logical canvas coordinates

export class Input {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {() => { scale: number, offsetX: number, offsetY: number }} getTransform
   */
  constructor(canvas, getTransform) {
    this.canvas = canvas;
    this.getTransform = getTransform;

    this.keys = new Set();
    this.keysPressed = new Set();
    this.keysReleased = new Set();

    this.mouse = {
      x: 0,
      y: 0,
      down: false,
      pressed: false,
      released: false,
      button: -1,
    };

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onMouseDown = this._onMouseDown.bind(this);
    this._onMouseUp = this._onMouseUp.bind(this);
    this._onContextMenu = (e) => e.preventDefault();

    this.attach();
  }

  attach() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.canvas.addEventListener('mousemove', this._onMouseMove);
    this.canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    this.canvas.addEventListener('contextmenu', this._onContextMenu);
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('mousemove', this._onMouseMove);
    this.canvas.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
    this.canvas.removeEventListener('contextmenu', this._onContextMenu);
  }

  isKeyDown(code) {
    return this.keys.has(code);
  }

  isKeyPressed(code) {
    return this.keysPressed.has(code);
  }

  isKeyReleased(code) {
    return this.keysReleased.has(code);
  }

  /** Call once at the end of each update tick to clear single-frame edge states. */
  endFrame() {
    this.keysPressed.clear();
    this.keysReleased.clear();
    this.mouse.pressed = false;
    this.mouse.released = false;
  }

  _onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!this.keys.has(e.code)) {
      this.keysPressed.add(e.code);
    }
    this.keys.add(e.code);
  }

  _onKeyUp(e) {
    this.keys.delete(e.code);
    this.keysReleased.add(e.code);
  }

  _updateMousePosition(e) {
    const rect = this.canvas.getBoundingClientRect();
    const { scale, offsetX, offsetY } = this.getTransform();
    const cssX = e.clientX - rect.left;
    const cssY = e.clientY - rect.top;
    this.mouse.x = (cssX - offsetX) / scale;
    this.mouse.y = (cssY - offsetY) / scale;
  }

  _onMouseMove(e) {
    this._updateMousePosition(e);
  }

  _onMouseDown(e) {
    this._updateMousePosition(e);
    this.mouse.down = true;
    this.mouse.pressed = true;
    this.mouse.button = e.button;
  }

  _onMouseUp(e) {
    this._updateMousePosition(e);
    this.mouse.down = false;
    this.mouse.released = true;
    this.mouse.button = e.button;
  }
}
