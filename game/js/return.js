// Return-journey transforms: when a region is re-entered from the far side,
// its encounter endings rewrite it. One state object, one transform —
// the change must be readable in a screenshot, not only in code.
import { MAP_W, MAP_H } from './data.js';
export function applyReturnChange(state, region) {
  if (region.returned) return null;
  region.returned = true;
  region.changed = true;
  const lines = [];
  const flags = region.flags;

  const addScavenger = () => {
    const x = 10 + ((region.def.n * 7) % 18);
    const y = 6 + ((region.def.n * 3) % 8);
    if (!region.extraFoes) region.extraFoes = [];
    region.extraFoes.push({ type: 'imp', x, y, alive: true, state: 'scavenger' });
  };
  const addRubble = (x, y) => {
    if (region.map[y] && region.map[y][x] === region.def.floor) region.map[y][x] = '*';
  };

  if (flags.goat === 'shoved') {
    region.map[8][21] = '%';
    lines.push('The goat’s body blocks the ledge. You must cross the scree.');
    addScavenger();
    lines.push('Something stirs in the scree — drawn by the smell.');
  } else if (flags.goat === 'spared') {
    region.guide = { x: 21, y: 5 };
    lines.push('The goat you spared waits at the rockfall and leads you around it.');
  } else if (flags.goat === 'slain') {
    addRubble(12, 8);
    lines.push('The ledge is quiet where the goat died. Rubble has slid across the path.');
  }
  if (flags.bear === 'silent-kill' || flags.bear === 'fought') {
    addScavenger();
    lines.push('Carrion draws scavengers to the den.');
  }
  if (flags.bear === 'fed') {
    lines.push('The den is empty — the fed bear has moved on.');
  }
  if (flags.wisp === 'passed') {
    lines.push('The wisp remembers you and lets you pass free.');
  }
  if (flags.wisp === 'banished' || flags.wisp === 'slain') {
    lines.push('The dark is thinner here now that the wisp is gone.');
  }
  if (flags.bandit === 'bluffed') {
    if (!region.extraFoes) region.extraFoes = [];
    region.extraFoes.push({ type: 'bandit', x: 12, y: 8, alive: true, state: 'returned' });
    region.extraFoes.push({ type: 'bandit', x: 14, y: 12, alive: true, state: 'returned' });
    lines.push('The bandit you bluffed returns — with two friends.');
  }
  if (flags.bandit === 'paid') {
    lines.push('The toll post stands empty. He is gone for good.');
  }
  if (flags.imp === 'buried') {
    addRubble(15, 10);
    addRubble(16, 10);
    lines.push('The avalanche slope has shifted where the imp was buried.');
  }
  if (flags.imp === 'ignored') {
    lines.push('The imp is gone — but the stones it threw still litter the slope.');
  }
  if (flags.beast === 'driven' || flags.beast === 'lured' || flags.beast === 'slain') {
    addRubble(18, 9);
    lines.push('The den has collapsed. The mountain keeps its dead.');
  }
  if (state.flags.curseBroken && region.def.n === 5) {
    for (let y = 2; y < MAP_H - 2; y += 1) {
      for (let x = 2; x < MAP_W - 2; x += 1) {
        if (region.map[y][x] === '.') region.map[y][x] = '~';
      }
    }
    lines.push('The Hollow has flooded — the curse is broken, and the water is knee-deep.');
  }
  if (lines.length === 0) {
    // No encounter happened here: the pass still changes, a little.
    addRubble(8, 6);
    lines.push('The wind has shifted the pass. A new cairn stands where none was.');
  }
  return { banner: 'THE PASS HAS CHANGED', lines };
}
