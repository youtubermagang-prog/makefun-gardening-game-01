// TERAS KEBUN — input. Keyboard (WASD/arrows to walk, Space to tend the nearest plot,
// 1/2/3 to pick a seed, B to buy the picked seed, R to refill at the well, P pause,
// M mute) and mouse (click a plot to tend it, click anywhere else to walk there).
// Actions are edge-triggered and consumed on read.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const MOUSE_ACTIVE_MS = 2500;

export function createInput(canvas, onGesture) {
  const keys = new Set();
  let actions = 0;
  let actionEdge = false; // Space or a click: tend the plot (edge, consumed by take())
  let buyEdge = false; // B: buy one of the picked seed
  let seedPick = -1; // 0/1/2 when 1/2/3 was pressed (edge, consumed by take())
  let mouse = null; // {x, y, at, clicked} in canvas coordinates
  let mouseDown = false;
  let gestured = false;

  function gesture() {
    if (!gestured) {
      gestured = true;
      if (onGesture) onGesture();
    }
  }

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    gesture();
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
      actionEdge = true;
    }
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    if (event.code === 'KeyM') actions |= ACTION_MUTE;
    if (event.code === 'Digit1') seedPick = 0;
    if (event.code === 'Digit2') seedPick = 1;
    if (event.code === 'Digit3') seedPick = 2;
    if (event.code === 'KeyB') buyEdge = true;
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (event) => {
    gesture();
    const p = toCanvas(event);
    mouse = { x: p.x, y: p.y, at: performance.now(), clicked: mouse ? mouse.clicked : false };
  });
  canvas.addEventListener('pointerdown', (event) => {
    gesture();
    const p = toCanvas(event);
    mouse = { x: p.x, y: p.y, at: performance.now(), clicked: true };
    mouseDown = true;
    actions |= ACTION_CONFIRM;
    actionEdge = true;
  });
  window.addEventListener('pointerup', () => {
    mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  function direction() {
    let ax = 0;
    let ay = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) ax -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) ax += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) ay -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) ay += 1;
    if (ax !== 0 && ay !== 0) {
      ax *= Math.SQRT1_2;
      ay *= Math.SQRT1_2;
    }
    return { ax, ay };
  }

  function mouseTarget() {
    if (!mouse) return null;
    if (performance.now() - mouse.at > MOUSE_ACTIVE_MS) return null;
    return { x: mouse.x, y: mouse.y, clicked: mouse.clicked };
  }

  function clearClick() {
    if (mouse) mouse.clicked = false;
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  // Edge-triggered garden commands, consumed on read.
  function takeGarden() {
    const taken = { action: actionEdge, buy: buyEdge, seed: seedPick };
    actionEdge = false;
    buyEdge = false;
    seedPick = -1;
    return taken;
  }

  return { direction, mouseTarget, takeActions, takeGarden, clearClick };
}
