// Keyboard: one turn per keypress, action keys, help overlay.
// No mouse is required to play — every move and choice is a key.
const MOVES = {
  h: [-1, 0], j: [0, 1], k: [0, -1], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
  ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1], ArrowRight: [1, 0],
};

export function createInput(onKey) {
  function handler(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (MOVES[key]) {
      event.preventDefault();
      onKey({ type: 'move', dx: MOVES[key][0], dy: MOVES[key][1] });
      return;
    }
    const lower = key.length === 1 ? key.toLowerCase() : key;
    if (lower === 'enter') { onKey({ type: 'confirm' }); return; }
    if (lower === '.') { onKey({ type: 'wait' }); return; }
    if (lower === 'g') { onKey({ type: 'take' }); return; }
    if (lower === '?') { onKey({ type: 'help' }); return; }
    if (lower === 'escape') { onKey({ type: 'cancel' }); return; }
    if (['a', 's', 't'].includes(lower)) { onKey({ type: 'choice', key: lower.toUpperCase() }); }
  }
  document.addEventListener('keydown', handler);
  return { detach() { document.removeEventListener('keydown', handler); } };
}
