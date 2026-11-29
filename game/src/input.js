// Keyboard + mouse input. Keys are tracked by code so layouts do not matter;
// attack keys fire on keydown (edge) while movement keys are held (level).
import { CONTROLS } from './config.js';

export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set(); // edge-triggered, cleared once per frame
    this.onMenuKey = null; // (code) => void, set by the game for menus
    this.onAnyKey = null;
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.pressed.add(e.code);
        if (this.onAnyKey) this.onAnyKey(e.code);
        if (this.onMenuKey) this.onMenuKey(e.code);
      }
      this.held.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => { this.held.clear(); this.pressed.clear(); });
  }

  endFrame() { this.pressed.clear(); }

  playerState(which) {
    const c = CONTROLS[which];
    const edge = (code) => this.pressed.has(code);
    return {
      left: this.held.has(c.left),
      right: this.held.has(c.right),
      jump: edge(c.jump),
      crouch: this.held.has(c.crouch),
      jab: edge(c.jab),
      kick: edge(c.kick),
      special: edge(c.special),
    };
  }

  // Clickable rectangles for the menus; the game registers them each frame.
  static hitTest(buttons, x, y) {
    for (const b of buttons) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
    }
    return null;
  }
}
