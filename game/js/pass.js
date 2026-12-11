// Seeded pass generation: nine region maps, exits, gear caches, foes and
// the quest target, all placed from the seed stream. Same seed, same pass.
import { MAP_W, MAP_H, REGIONS } from './data.js';
import { createRng } from './rng.js';

function blankMap(floor) {
  const map = [];
  for (let y = 0; y < MAP_H; y += 1) {
    const row = [];
    for (let x = 0; x < MAP_W; x += 1) {
      row.push(x === 0 || x === MAP_W - 1 || y === 0 || y === MAP_H - 1 ? '#' : floor);
    }
    map.push(row);
  }
  return map;
}

function scatter(map, rng, glyph, count, avoid) {
  let placed = 0;
  let guard = 0;
  while (placed < count && guard < 400) {
    guard += 1;
    const x = rng.int(2, MAP_W - 3);
    const y = rng.int(2, MAP_H - 3);
    if (avoid(x, y)) continue;
    if (map[y][x] === '#') continue;
    map[y][x] = glyph;
    placed += 1;
  }
}

function buildRegion(def, rng, questInfo) {
  const map = blankMap(def.floor);
  // Exits: north (deeper) at the top centre, south (back) at the bottom centre.
  map[0][20] = '>';
  map[MAP_H - 1][20] = '<';
  const taken = new Set(['20,0', `20,${MAP_H - 1}`]);
  const avoid = (x, y) => taken.has(`${x},${y}`);

  if (def.terrain === 'trail') scatter(map, rng, 'T', 9, avoid);
  if (def.terrain === 'scree') scatter(map, rng, '*', 7, avoid);
  if (def.terrain === 'ice') scatter(map, rng, '.', 12, avoid);
  if (def.terrain === 'dark') scatter(map, rng, '.', 6, avoid);
  if (def.terrain === 'avalanche') scatter(map, rng, '*', 8, avoid);
  if (def.terrain === 'cairn') {
    map[10][20] = '&';
    taken.add('20,10');
  }
  if (def.terrain === 'ledge') {
    // A chasm band down the middle; a two-wide ledge crosses it.
    for (let y = 2; y < MAP_H - 2; y += 1) {
      map[y][18] = ' ';
      map[y][19] = ' ';
      map[y][20] = ' ';
    }
    for (let y = 2; y < MAP_H - 2; y += 1) map[y][21] = '.';
    taken.add('18,5'); taken.add('19,5'); taken.add('20,5');
    scatter(map, rng, '*', 6, avoid);
  }
  if (def.terrain === 'bridge') {
    for (let y = 2; y < MAP_H - 2; y += 1) {
      for (let x = 10; x < 30; x += 1) map[y][x] = ' ';
    }
    for (let x = 10; x < 30; x += 1) map[10][x] = '=';
    taken.add('20,10');
  }
  if (def.terrain === 'summit') scatter(map, rng, '*', 5, avoid);

  // Gear cache, seeded position away from exits.
  let cache = null;
  let guard = 0;
  while (!cache && guard < 200) {
    guard += 1;
    const x = rng.int(3, MAP_W - 4);
    const y = rng.int(3, MAP_H - 4);
    if (avoid(x, y) || map[y][x] !== def.floor) continue;
    cache = { x, y, gear: null };
    taken.add(`${x},${y}`);
  }

  // One foe, seeded position.
  let foe = null;
  guard = 0;
  while (!foe && guard < 200) {
    guard += 1;
    const x = rng.int(3, MAP_W - 4);
    const y = rng.int(3, MAP_H - 4);
    if (avoid(x, y) || map[y][x] !== def.floor) continue;
    foe = { type: def.foe, x, y, alive: true, state: 'waiting' };
    taken.add(`${x},${y}`);
  }
  if (def.terrain === 'ledge' && foe) {
    // The goat stands on the ledge beside the chasm, where the shove works.
    foe.x = 21;
    foe.y = 8;
  }

  // Quest target, only in the clue-named region.
  let target = null;
  if (def.n === questInfo.targetRegion) {
    const glyph = questInfo.quest.id === 'relic' ? '$' : questInfo.quest.id === 'curse' ? 'O' : 'M';
    let placed = false;
    guard = 0;
    while (!placed && guard < 200) {
      guard += 1;
      const x = rng.int(5, MAP_W - 6);
      const y = rng.int(4, MAP_H - 5);
      if (avoid(x, y) || map[y][x] !== def.floor) continue;
      target = { x, y, glyph, taken: false };
      placed = true;
    }
    if (questInfo.quest.id === 'beast' && foe) {
      foe.type = 'beast';
      if (target) { foe.x = target.x; foe.y = target.y; }
    }
  }

  return { def, map, cache, foe, target, flags: {}, returned: false, changed: false };
}

export function generatePass(seedText, questInfo) {
  const rng = createRng(seedText);
  const regions = REGIONS.map((def) => buildRegion(def, rng, questInfo));
  // Gear caches: one piece per region, seeded from the region's own need.
  const cacheGear = ['rope', 'crampons', 'lantern', 'rations', 'storm-cloak', 'iron-bell', 'pick', 'rations', 'rations'];
  regions.forEach((region, i) => {
    if (region.cache) region.cache.gear = cacheGear[i % cacheGear.length];
  });
  return { seed: seedText, regions, questInfo };
}

export function cellAt(region, x, y) {
  if (x < 0 || x >= MAP_W || y < 0 || y >= MAP_H) return '#';
  return region.map[y][x];
}

export function isWalkable(region, x, y) {
  const c = cellAt(region, x, y);
  return c !== '#' && c !== ' ' && c !== '&';
}
