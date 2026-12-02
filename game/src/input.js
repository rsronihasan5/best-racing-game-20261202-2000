// input.js — keyboard + mouse state, shared by menus and driving.
// Arrow keys / WASD drive, Space is nitro, M mutes, P pauses, R respawns.

export function makeInput(canvas) {
  const keys = new Set();
  const state = {
    keys,
    mouse: { x: 0, y: 0, clicked: false, down: false },
    // Menu buttons register themselves here each frame; a click on one
    // returns its id through `consumeClick()`.
    buttons: [],
  };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'nitro',
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    if (KEYMAP[e.code]) keys.add(KEYMAP[e.code]);
    if (e.code === 'KeyM') state.muteToggle = true;
    if (e.code === 'KeyP') state.pauseToggle = true;
    if (e.code === 'KeyR') state.respawnKey = true;
    if (e.code === 'Enter') state.enterKey = true;
    if (e.code === 'Escape') state.escapeKey = true;
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (KEYMAP[e.code]) keys.delete(KEYMAP[e.code]);
  });
  window.addEventListener('blur', () => keys.clear());

  function mousePos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  }
  canvas.addEventListener('mousemove', (e) => { Object.assign(state.mouse, mousePos(e)); });
  canvas.addEventListener('mousedown', (e) => { Object.assign(state.mouse, mousePos(e)); state.mouse.down = true; state.mouse.clicked = true; });
  window.addEventListener('mouseup', () => { state.mouse.down = false; });

  // Driving input for one frame.
  state.drive = function () {
    return {
      throttle: (keys.has('up') ? 1 : 0) + (keys.has('down') ? -1 : 0),
      steer: (keys.has('left') ? -1 : 0) + (keys.has('right') ? 1 : 0),
      nitro: keys.has('nitro'),
    };
  };

  // Register a clickable rect for this frame; returns true if clicked.
  state.button = function (id, x, y, w, h) {
    const m = state.mouse;
    const hover = m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;
    state.buttons.push({ id, x, y, w, h, hover });
    return hover && m.clicked;
  };
  state.hover = function (x, y, w, h) {
    const m = state.mouse;
    return m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;
  };

  // Call at the end of each frame: clears one-shot flags.
  state.endFrame = function () {
    state.mouse.clicked = false;
    state.buttons.length = 0;
    state.muteToggle = false; state.pauseToggle = false;
    state.respawnKey = false; state.enterKey = false; state.escapeKey = false;
  };
  return state;
}
