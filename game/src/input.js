// Keyboard and mouse input, read once a frame as edge-triggered actions plus
// held keys. Space / W / ArrowUp jumps, S / ArrowDown ducks, Shift dashes,
// P / Escape pauses, R restarts from an end screen, Enter / Space confirms.

export const ACTION_JUMP = 1;
export const ACTION_DUCK = 2;
export const ACTION_DASH = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_PAUSE = 16;
export const ACTION_RESTART = 32;

const JUMP_KEYS = new Set(['Space', 'KeyW', 'ArrowUp']);
const DUCK_KEYS = new Set(['KeyS', 'ArrowDown']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyX']);
const CONFIRM_KEYS = new Set(['Enter', 'Space']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const RESTART_KEYS = new Set(['KeyR']);

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;

  function codeOf(event) {
    return event.code;
  }

  function onKeyDown(event) {
    const code = codeOf(event);
    if (JUMP_KEYS.has(code)) queued |= ACTION_JUMP;
    if (DUCK_KEYS.has(code)) queued |= ACTION_DUCK;
    if (DASH_KEYS.has(code)) queued |= ACTION_DASH;
    if (CONFIRM_KEYS.has(code)) queued |= ACTION_CONFIRM;
    if (PAUSE_KEYS.has(code)) queued |= ACTION_PAUSE;
    if (RESTART_KEYS.has(code)) queued |= ACTION_RESTART;
    if (JUMP_KEYS.has(code) || DUCK_KEYS.has(code) || DASH_KEYS.has(code)) {
      held.add(code);
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    held.delete(codeOf(event));
  }

  function onPointerDown() {
    // A click is a jump in play and a confirm on menus: the mouse plays too.
    queued |= ACTION_JUMP | ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  /** Edge-triggered actions queued since the last call (cleared by reading). */
  function takeActions() {
    const actions = queued;
    queued = 0;
    return actions;
  }

  /** Is the duck key held right now? */
  function duckHeld() {
    for (const code of DUCK_KEYS) if (held.has(code)) return true;
    return false;
  }

  /** Is a jump key held right now (for a higher jump while held)? */
  function jumpHeld() {
    for (const code of JUMP_KEYS) if (held.has(code)) return true;
    return false;
  }

  return { takeActions, duckHeld, jumpHeld };
}
