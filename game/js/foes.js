// Foe types, telegraphed intents, and what a foe does on its turn.
// A foe acts after the player, once per turn, and only when it can reach.
import { FOES } from './data.js';

export function foeDef(type) {
  return FOES[type];
}

// The foe's next move, shown in plain text above its glyph.
export function telegraph(foe) {
  if (!foe || !foe.alive) return '';
  return foeDef(foe.type).telegraph;
}

// A foe's turn: it strikes when the player stands next to it.
export function foeTurn(state, foe) {
  if (!foe || !foe.alive) return null;
  const dx = Math.abs(state.player.x - foe.x);
  const dy = Math.abs(state.player.y - foe.y);
  if (dx + dy !== 1) return null;
  const def = foeDef(foe.type);
  if (foe.state === 'passed') return null;
  const dmg = def.id === 'bear' ? 2 : def.id === 'beast' ? 3 : 1;
  return { damage: dmg, text: `The ${def.name} strikes — ${dmg} HP.` };
}
