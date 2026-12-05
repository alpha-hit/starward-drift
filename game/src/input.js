// Keyboard and mouse flight controls for Starward Drift.
// Held keys form a thrust vector each frame; one-shot presses (scan,
// confirm, pause) are queued as flags and consumed exactly once.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;

const KEYMAP = {
  up: new Set(['ArrowUp', 'KeyW']),
  down: new Set(['ArrowDown', 'KeyS']),
  left: new Set(['ArrowLeft', 'KeyA']),
  right: new Set(['ArrowRight', 'KeyD']),
  boost: new Set(['ShiftLeft', 'ShiftRight']),
  scan: new Set(['KeyE', 'Space']),
  confirm: new Set(['Enter', 'Space']),
  pause: new Set(['KeyP', 'Escape']),
};

export function createInput(target) {
  const held = { up: false, down: false, left: false, right: false, boost: false };
  let actions = 0;
  let pointer = { x: 0, y: 0, down: false };

  function directionFor(code) {
    for (const name of Object.keys(KEYMAP)) {
      if (KEYMAP[name].has(code)) return name;
    }
    return '';
  }

  window.addEventListener('keydown', (event) => {
    const name = directionFor(event.code);
    if (name === 'up' || name === 'down' || name === 'left' || name === 'right' || name === 'boost') {
      held[name] = true;
    } else if (name === 'scan') {
      if (!event.repeat) actions |= ACTION_SCAN;
    } else if (name === 'pause') {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'Enter') {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else {
      return;
    }
    if (event.code === 'Space' && !event.repeat) actions |= ACTION_CONFIRM | ACTION_SCAN;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    const name = directionFor(event.code);
    if (name in held) held[name] = false;
  });
  window.addEventListener('blur', () => {
    held.up = false; held.down = false; held.left = false; held.right = false; held.boost = false;
    pointer.down = false;
  });
  target.addEventListener('pointermove', (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });
  target.addEventListener('pointerdown', (event) => {
    pointer.down = true;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointerup', () => { pointer.down = false; });

  return {
    control() {
      return {
        x: (held.right ? 1 : 0) - (held.left ? 1 : 0),
        y: (held.down ? 1 : 0) - (held.up ? 1 : 0),
        boost: held.boost,
        scan: false,
      };
    },
    pointer() { return pointer; },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
