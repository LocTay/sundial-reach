// Keyboard, mouse drag/pointer-lock orbit, scroll zoom, and one-shot action inputs.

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
    lookDx: 0,
    lookDy: 0,
    wheelDelta: 0,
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
      if (code === 'KeyE') state.interactPressed = true;
      if (code === 'KeyV') state.summonPressed = true;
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
    if (document.pointerLockElement === canvas) {
      state.lookDx += e.movementX;
      state.lookDy += e.movementY;
    } else if (state.dragging) {
      state.lookDx += e.clientX - lastX;
      state.lookDy += e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
    }
  });

  canvas.addEventListener(
    'wheel',
    (e) => {
      state.wheelDelta += e.deltaY;
    },
    { passive: true }
  );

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
    state.lookDx = 0;
    state.lookDy = 0;
    state.wheelDelta = 0;
  }

  return { sampleFrame, clearTransient };
}
