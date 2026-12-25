// Keyboard & mouse orbit input bindings for 3D traversal, route switching, World Atlas, and Time-of-Day lighting.

export function createInputController(canvas, handlers) {
  const state = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    orbitLeft: false,
    orbitRight: false,
  };

  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  function onKey(e, down) {
    if (down && handlers.onAnyInput) handlers.onAnyInput();

    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        state.forward = down;
        break;
      case 'KeyS':
      case 'ArrowDown':
        state.backward = down;
        break;
      case 'KeyA':
        state.left = down;
        break;
      case 'KeyD':
        state.right = down;
        break;
      case 'ArrowLeft':
        state.orbitLeft = down;
        break;
      case 'ArrowRight':
        state.orbitRight = down;
        break;
      case 'KeyQ':
        if (down && !e.repeat) handlers.onRotateSundial && handlers.onRotateSundial(-1);
        break;
      case 'KeyR':
        if (down && !e.repeat) handlers.onRotateSundial && handlers.onRotateSundial(1);
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        state.sprint = down;
        break;
      case 'Space':
        if (down && !e.repeat) {
          e.preventDefault();
          handlers.onSpace && handlers.onSpace();
        }
        break;
      case 'KeyE':
        if (down && !e.repeat) handlers.onInteract && handlers.onInteract();
        break;
      case 'Digit1':
        if (down && !e.repeat) handlers.onSelectRoute && handlers.onSelectRoute(0);
        break;
      case 'Digit2':
        if (down && !e.repeat) handlers.onSelectRoute && handlers.onSelectRoute(1);
        break;
      case 'Digit3':
        if (down && !e.repeat) handlers.onSelectRoute && handlers.onSelectRoute(2);
        break;
      case 'KeyV':
        if (down && !e.repeat) handlers.onSummonSkiff && handlers.onSummonSkiff();
        break;
      case 'KeyM':
        if (down && !e.repeat) handlers.onToggleAtlas && handlers.onToggleAtlas();
        break;
      case 'KeyT':
        if (down && !e.repeat) handlers.onCycleTime && handlers.onCycleTime();
        break;
      case 'Escape':
        if (down && !e.repeat) handlers.onEscape && handlers.onEscape();
        break;
      default:
        break;
    }
  }

  window.addEventListener('keydown', (e) => onKey(e, true));
  window.addEventListener('keyup', (e) => onKey(e, false));

  canvas.addEventListener('pointerdown', (e) => {
    if (handlers.onAnyInput) handlers.onAnyInput();
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = (e.clientX - lastX) * 0.0052;
    const dy = (e.clientY - lastY) * 0.0042;
    lastX = e.clientX;
    lastY = e.clientY;
    handlers.onOrbit && handlers.onOrbit(dx, dy);
  });

  const endDrag = () => {
    dragging = false;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  return {
    state,
    updateKeyboardOrbit(dt) {
      const rate = ((state.orbitRight ? 1 : 0) - (state.orbitLeft ? 1 : 0)) * 1.65 * dt;
      if (rate !== 0 && handlers.onOrbit) {
        handlers.onOrbit(rate, 0);
      }
    },
  };
}
