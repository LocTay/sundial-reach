// Keyboard movement, route selection hotkeys (1/2/3), Windskiff/Glider controls, and mouse parallax drag.

export function createInputController(canvas, callbacks) {
  const keys = new Set();
  const state = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jumpPressed: false,
    interactPressed: false,
    summonPressed: false,
    lookPan: { x: 0, y: 0 },
    dragging: false,
  };

  let lastX = 0;
  let lastY = 0;

  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
    if (!keys.has(code)) {
      if (code === 'Space') state.jumpPressed = true;
      if (code === 'KeyE' || code === 'KeyF') state.interactPressed = true;
      if (code === 'KeyV') state.summonPressed = true;
      if (code === 'Digit1') callbacks.onSelectRoute?.(1);
      if (code === 'Digit2') callbacks.onSelectRoute?.(2);
      if (code === 'Digit3') callbacks.onSelectRoute?.(3);
      if (code === 'KeyM') callbacks.onToggleAtlas?.();
      if (code === 'KeyT') callbacks.onCycleTime?.();
    }
    keys.add(code);
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0 && e.button !== 2) return;
    state.dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener('mouseup', () => {
    state.dragging = false;
  });

  window.addEventListener('mousemove', (e) => {
    if (!state.dragging) return;
    const dx = (e.clientX - lastX) / Math.max(400, window.innerWidth);
    const dy = (e.clientY - lastY) / Math.max(300, window.innerHeight);
    lastX = e.clientX;
    lastY = e.clientY;
    state.lookPan.x = Math.max(-0.45, Math.min(0.45, state.lookPan.x + dx * 0.9));
    state.lookPan.y = Math.max(-0.35, Math.min(0.35, state.lookPan.y + dy * 0.9));
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function sampleFrame() {
    state.forward = keys.has('KeyW') || keys.has('ArrowUp');
    state.backward = keys.has('KeyS') || keys.has('ArrowDown');
    state.left = keys.has('KeyA') || keys.has('ArrowLeft');
    state.right = keys.has('KeyD') || keys.has('ArrowRight');
    state.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    return state;
  }

  function clearTransient() {
    state.jumpPressed = false;
    state.interactPressed = false;
    state.summonPressed = false;
  }

  return { sampleFrame, clearTransient };
}
