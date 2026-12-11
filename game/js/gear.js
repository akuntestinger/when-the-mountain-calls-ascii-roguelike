// Inventory, the 6-slot carry limit, and gear-gating checks.
// Gear shapes decisions: the panel always names what the next region needs.
export const CARRY_LIMIT = 6;

export function createInventory(startGear) {
  return [...startGear];
}

export function hasGear(inv, id) {
  return inv.includes(id);
}

export function addGear(inv, id) {
  if (inv.includes(id)) return { ok: false, reason: 'already carried' };
  if (inv.length >= CARRY_LIMIT) return { ok: false, reason: 'carry is full (6)' };
  inv.push(id);
  return { ok: true };
}

export function removeGear(inv, id) {
  const i = inv.indexOf(id);
  if (i < 0) return false;
  inv.splice(i, 1);
  return true;
}

export function countGear(inv, id) {
  return inv.filter((g) => g === id).length;
}

// What it costs to walk a region without its required gear.
// Returns { hp, blocked, note } — blocked means the way is shut.
export function gateCost(regionDef, inv) {
  if (!regionDef.gate) return { hp: 0, blocked: false, note: '' };
  if (hasGear(inv, regionDef.gate)) return { hp: 0, blocked: false, note: '' };
  switch (regionDef.gate) {
    case 'crampons': return { hp: 2, blocked: false, note: 'No crampons: the ice bites, 2 HP a turn.' };
    case 'lantern': return { hp: 0, blocked: false, note: 'No lantern: foes strike first in the dark.' };
    case 'rope': return { hp: 0, blocked: true, note: 'No rope: the bridge cannot be crossed.' };
    case 'storm-cloak': return { hp: 1, blocked: false, note: 'No storm-cloak: the storm bites, 1 HP a turn.' };
    default: return { hp: 0, blocked: false, note: '' };
  }
}
