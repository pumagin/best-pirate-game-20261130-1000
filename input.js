// input.js — keyboard, mouse and touch: what the captain's hands do.
// Keys are read as a live set; the game asks it each frame.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 640, y: 400, down: false, clicked: false },
    touch: { active: false, x: 0, y: 0 },
  };

  function canvasPos(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * 1280,
      y: ((clientY - r.top) / r.height) * 800,
    };
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    input.keys.add(k);
    if (k === ' ') input.spacePressed = true;
    if (k === 'enter') input.enterPressed = true;
    if (k === 'e') input.ePressed = true;
    if (k === 'p' || k === 'escape') input.pausePressed = true;
    if (k === 'r') input.rPressed = true;
    if (k === 'm') input.mutePressed = true;
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPos(e.clientX, e.clientY);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = canvasPos(e.clientX, e.clientY);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Touch: drag to steer toward the finger, tap to fire.
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const p = canvasPos(t.clientX, t.clientY);
    input.touch.active = true;
    input.touch.x = p.x;
    input.touch.y = p.y;
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.clicked = true;
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const p = canvasPos(t.clientX, t.clientY);
    input.touch.x = p.x;
    input.touch.y = p.y;
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  }, { passive: false });
  canvas.addEventListener('touchend', () => { input.touch.active = false; });

  // Edge-triggered presses are consumed by the game once a frame.
  input.consume = function () {
    const pressed = {
      space: !!this.spacePressed,
      enter: !!this.enterPressed,
      e: !!this.ePressed,
      pause: !!this.pausePressed,
      r: !!this.rPressed,
      mute: !!this.mutePressed,
      click: !!this.mouse.clicked,
    };
    this.spacePressed = false;
    this.enterPressed = false;
    this.ePressed = false;
    this.pausePressed = false;
    this.rPressed = false;
    this.mutePressed = false;
    this.mouse.clicked = false;
    return pressed;
  };

  input.steer = function () {
    let rudder = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) rudder -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) rudder += 1;
    return rudder;
  };

  input.sailChange = function () {
    if (this.keys.has('w') || this.keys.has('arrowup')) return 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) return -1;
    return 0;
  };

  return input;
}
