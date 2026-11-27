// Harvest Moon Run — keyboard and mouse input.
// Jump: ArrowUp / W / click / tap. Dash: Space or Shift (hold). Enter starts,
// R restarts, P pauses, M mutes. Edge-triggered "pressed" flags are consumed
// once per frame by the game loop, so a held key never double-jumps.
export function createInput(canvas) {
  const input = {
    jumpPressed: false,
    jumpHeld: false,
    dashHeld: false,
    startPressed: false,
    restartPressed: false,
    pausePressed: false,
    mutePressed: false,
    pointerX: 0,
    pointerY: 0,
  };

  function onKeyDown(event) {
    if (event.code === 'ArrowUp' || event.code === 'KeyW') {
      if (!event.repeat) input.jumpPressed = true;
      input.jumpHeld = true;
      event.preventDefault();
    } else if (event.code === 'Space' || event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      input.dashHeld = true;
      event.preventDefault();
    } else if (event.code === 'Enter') {
      input.startPressed = true;
      event.preventDefault();
    } else if (event.code === 'KeyR') {
      input.restartPressed = true;
    } else if (event.code === 'KeyP') {
      input.pausePressed = true;
    } else if (event.code === 'KeyM') {
      input.mutePressed = true;
    } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    if (event.code === 'ArrowUp' || event.code === 'KeyW') input.jumpHeld = false;
    if (event.code === 'Space' || event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      input.dashHeld = false;
    }
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    input.pointerX = event.clientX - rect.left;
    input.pointerY = event.clientY - rect.top;
    input.jumpPressed = true;
    input.jumpHeld = true;
    event.preventDefault();
  }

  function onPointerUp() {
    input.jumpHeld = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => {
    input.jumpHeld = false;
    input.dashHeld = false;
  });
  canvas.addEventListener('mousedown', onPointerDown);
  canvas.addEventListener('mouseup', onPointerUp);
  canvas.addEventListener('touchstart', onPointerDown, { passive: false });
  canvas.addEventListener('touchend', onPointerUp);

  // Called at the end of every frame: edge flags live for exactly one frame.
  input.consumeEdges = function consumeEdges() {
    input.jumpPressed = false;
    input.startPressed = false;
    input.restartPressed = false;
    input.pausePressed = false;
    input.mutePressed = false;
  };

  return input;
}
