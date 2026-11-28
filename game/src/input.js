// Feather Fury — keyboard + mouse input. WASD or arrows to run, Space or
// click to dash, R to restart, M to mute, Enter to start. Also tracks the
// pointer so the turkey can be steered by holding the mouse button.
export function makeInput(canvas) {
  const keys = new Set();
  const state = {
    up: false, down: false, left: false, right: false,
    dashQueued: false, restartQueued: false, startQueued: false,
    autoQueued: false, muteQueued: false, pointerDown: false, pointerX: 640, pointerY: 360,
    pointerActive: false,
  };

  function refresh() {
    state.up = keys.has('arrowup') || keys.has('w');
    state.down = keys.has('arrowdown') || keys.has('s');
    state.left = keys.has('arrowleft') || keys.has('a');
    state.right = keys.has('arrowright') || keys.has('d');
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === ' ' || k === 'shift') state.dashQueued = true;
    if (k === 'r') state.restartQueued = true;
    if (k === 'enter') state.startQueued = true;
    if (k === 'a') state.autoQueued = true;
    if (k === 'm') state.muteQueued = true;
    refresh();
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.key.toLowerCase()); refresh(); });
  window.addEventListener('blur', () => { keys.clear(); refresh(); });

  function pointerPos(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  }
  canvas.addEventListener('pointerdown', (e) => {
    const p = pointerPos(e);
    state.pointerDown = true; state.pointerActive = true;
    state.pointerX = p.x; state.pointerY = p.y;
    state.dashQueued = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!state.pointerDown) return;
    const p = pointerPos(e);
    state.pointerX = p.x; state.pointerY = p.y;
  });
  window.addEventListener('pointerup', () => { state.pointerDown = false; });

  return state;
}

// Consume a one-shot queued flag (dash / restart / start / mute) exactly once.
export function consume(state, flag) {
  if (!state[flag]) return false;
  state[flag] = false;
  return true;
}
