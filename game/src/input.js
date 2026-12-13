// Keyboard and pointer input, collected between frames. Clicks are queued and drained by the loop;
// discrete key actions are OR-ed into a bitmask and a digit is held separately.
export const ACTION_CONFIRM = 1;
export const ACTION_BACK = 2;
export const ACTION_END_TURN = 4;

export function createInput(canvas) {
  let actions = 0;
  let digit = 0;
  const clicks = [];

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
      actions |= ACTION_CONFIRM;
      e.preventDefault();
    } else if (e.code === 'Escape' || e.code === 'Backspace') {
      actions |= ACTION_BACK;
      e.preventDefault();
    } else if (e.key === 'e' || e.key === 'E') {
      actions |= ACTION_END_TURN;
    } else if (/^[1-9]$/.test(e.key)) {
      digit = Number(e.key);
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    clicks.push({ clientX: e.clientX, clientY: e.clientY });
  });

  return {
    takeActions() { const a = actions; actions = 0; return a; },
    takeDigit() { const d = digit; digit = 0; return d; },
    takeClick() { return clicks.shift() || null; },
  };
}
