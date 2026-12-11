// State machine: title → play → run-end report; one turn per keypress;
// foes act after the player; death ends the run and reports its outcome.
import { MAP_W, MAP_H, FOES } from './data.js';
import { generatePass, cellAt, isWalkable } from './pass.js';
import { pickQuest } from './quests.js';
import { gateCost, addGear, hasGear, countGear } from './gear.js';
import { foeTurn } from './foes.js';
import { resolveEncounter, encounterChoices } from './encounters.js';
import { applyReturnChange } from './return.js';

export function createGame(seedText) {
  const questInfo = pickQuest(seedText);
  const pass = generatePass(seedText, questInfo);
  const state = {
    seed: seedText, pass, questInfo,
    regionIndex: 0, region: pass.regions[0],
    player: { x: 20, y: 17, hp: 10, maxHp: 10, inv: ['rope', 'rations', 'rations'], turns: 0 },
    screen: 'title', encounter: null, log: [], banner: null,
    questDone: false, questTaken: false, regionsCrossed: 1, maxRegion: 0,
    endInfo: null, flags: {}, lastDamage: null, helpOn: false,
  };
  state.log.push(`Seed ${seedText}. The pass waits.`);
  state.log.push(`Quest: ${questInfo.quest.title} — ${questInfo.quest.intro}`);
  return state;
}

function log(state, line) {
  state.log.push(line);
}

function regionByIndex(state, i) {
  return state.pass.regions[i];
}

function foeAt(state, x, y) {
  const region = state.region;
  if (region.foe && region.foe.alive && region.foe.x === x && region.foe.y === y) return region.foe;
  if (region.extraFoes) {
    const extra = region.extraFoes.find((f) => f.alive && f.x === x && f.y === y);
    if (extra) return extra;
  }
  return null;
}

function startRun(state) {
  state.screen = 'play';
  log(state, `You step onto the trail. The elder's words: “${state.questInfo.clue}”`);
  const gate = gateCost(state.region.def, state.player.inv);
  if (gate.note) log(state, gate.note);
}

function die(state, cause, detail) {
  state.screen = 'end';
  state.encounter = null;
  state.endInfo = {
    heading: 'THE RUN ENDS',
    cause: `${cause}, REGION ${state.region.def.n}`,
    questDone: state.questDone,
    regionsCrossed: state.regionsCrossed,
    turns: state.player.turns,
    detail: detail || `The mountain keeps its dead.`,
  };
  log(state, `You died — ${cause}.`);
}

function winRun(state) {
  state.screen = 'end';
  state.encounter = null;
  state.endInfo = {
    heading: 'THE QUEST IS DONE',
    cause: 'YOU WALKED HOME ALIVE',
    questDone: true,
    regionsCrossed: state.regionsCrossed,
    turns: state.player.turns,
    detail: 'The relic is home. The mountain lets you go — this time.',
  };
  log(state, 'You walk home alive. The quest is done.');
}

function endTurn(state) {
  if (state.screen !== 'play') return;
  state.player.turns += 1;
  // Hazard of the region you stand in.
  const gate = gateCost(state.region.def, state.player.inv);
  if (gate.hp > 0) {
    state.player.hp -= gate.hp;
    state.lastDamage = { source: state.region.def.name, text: gate.note };
    log(state, `${gate.note} (${gate.hp} HP)`);
  }
  // A foe you ignored keeps throwing stones.
  const follower = state.region.extraFoes?.find((f) => f.alive && f.state === 'following');
  if (follower) {
    state.player.hp -= 1;
    state.lastDamage = { source: 'Scree-Imp', text: 'stones from the high ground' };
    log(state, 'The imp you ignored throws stones — 1 HP.');
  }
  // Every adjacent foe acts.
  const foes = [];
  if (state.region.foe && state.region.foe.alive) foes.push(state.region.foe);
  if (state.region.extraFoes) foes.push(...state.region.extraFoes.filter((f) => f.alive));
  for (const foe of foes) {
    const hit = foeTurn(state, foe);
    if (hit) {
      state.player.hp -= hit.damage;
      state.lastDamage = { source: FOES[foe.type].name, text: hit.text };
      log(state, hit.text);
    }
  }
  if (state.player.hp <= 0) {
    state.player.hp = 0;
    const src = state.lastDamage?.source || 'the mountain';
    die(state, `SLAIN BY ${String(src).toUpperCase()}`, state.lastDamage?.text || '');
    return;
  }
  if (state.questDone && state.regionIndex === 0) winRun(state);
}

function enterRegion(state, index, fromNorth) {
  state.regionIndex = index;
  state.region = regionByIndex(state, index);
  state.regionsCrossed = Math.max(state.regionsCrossed, index + 1);
  state.maxRegion = Math.max(state.maxRegion, index);
  state.player.x = 20;
  state.player.y = fromNorth ? MAP_H - 3 : 2;
  state.banner = null;
  const def = state.region.def;
  log(state, `REGION ${def.n}/9 — ${def.name}. ${def.note}`);
  if (!fromNorth) {
    const change = applyReturnChange(state, state.region);
    if (change) {
      state.banner = change.banner;
      change.lines.forEach((l) => log(state, l));
    }
  }
  const gate = gateCost(def, state.player.inv);
  if (gate.blocked) log(state, gate.note);
  else if (gate.note) log(state, gate.note);
}

function takeHere(state) {
  const region = state.region;
  const p = state.player;
  if (region.cache && !region.cache.taken && region.cache.x === p.x && region.cache.y === p.y) {
    const res = addGear(p.inv, region.cache.gear);
    if (!res.ok) { log(state, `The cache holds ${region.cache.gear}, but your ${res.reason}.`); return; }
    region.cache.taken = true;
    log(state, `You take the ${region.cache.gear} from the cache.`);
    endTurn(state);
    return;
  }
  if (region.target && !region.target.taken && region.target.x === p.x && region.target.y === p.y) {
    if (state.questInfo.quest.id === 'relic') {
      region.target.taken = true;
      state.questTaken = true;
      state.questDone = true;
      log(state, 'You take the Sun Disk. Now walk home alive.');
    } else if (state.questInfo.quest.id === 'curse') {
      if (!hasGear(p.inv, 'iron-bell')) { log(state, 'The idol needs the iron bell. You do not carry it.'); return; }
      region.target.taken = true;
      state.questDone = true;
      state.flags.curseBroken = true;
      log(state, 'You ring the iron bell. The curse breaks — the Hollow will flood on your return.');
    } else {
      log(state, 'The Beast’s den is here. Face it — the quest is the Beast itself.');
      return;
    }
    endTurn(state);
    return;
  }
  // The cairn (region 8) holds the carved clue.
  const nearCairn = [[0, 1], [0, -1], [1, 0], [-1, 0], [0, 0]].some(([dx, dy]) => cellAt(region, p.x + dx, p.y + dy) === '&');
  if (nearCairn) {
    log(state, `The cairn carving reads: “${state.questInfo.clue}”`);
    return;
  }
  log(state, 'Nothing to take here.');
}

function attemptMove(state, dx, dy) {
  const p = state.player;
  const nx = p.x + dx;
  const ny = p.y + dy;
  const region = state.region;
  const foe = foeAt(state, nx, ny);
  if (foe) {
    state.encounter = { foe };
    log(state, `A ${FOES[foe.type].name} blocks the way. ${FOES[foe.type].telegraph}`);
    return;
  }
  const cell = cellAt(region, nx, ny);
  if (cell === '>') {
    const next = regionByIndex(state, state.regionIndex + 1);
    if (!next) { log(state, 'The summit is the end of the pass.'); return; }
    const gate = gateCost(next.def, p.inv);
    if (gate.blocked) { log(state, gate.note); return; }
    enterRegion(state, state.regionIndex + 1, true);
    endTurn(state);
    return;
  }
  if (cell === '<') {
    if (state.regionIndex === 0) { log(state, 'The way home is behind you — the pass starts here.'); return; }
    enterRegion(state, state.regionIndex - 1, false);
    endTurn(state);
    return;
  }
  if (!isWalkable(region, nx, ny)) {
    log(state, 'The rock holds. No way through.');
    return;
  }
  p.x = nx;
  p.y = ny;
  endTurn(state);
}

export function handleKey(state, action) {
  if (state.screen === 'title') {
    if (action.type === 'confirm') startRun(state);
    return;
  }
  if (state.screen === 'end') {
    if (action.type === 'confirm') {
      const fresh = createGame(state.seed);
      Object.keys(state).forEach((k) => { state[k] = fresh[k]; });
      state.screen = 'title';
    }
    return;
  }
  if (state.encounter) {
    if (action.type === 'choice') {
      const res = resolveEncounter(state, state.encounter.foe, action.key);
      res.lines.forEach((l) => log(state, l));
      if (res.ok) {
        state.encounter = null;
        endTurn(state);
      }
    } else if (action.type === 'cancel') {
      state.encounter = null;
      log(state, 'You step back from the encounter.');
    }
    return;
  }
  switch (action.type) {
    case 'move': attemptMove(state, action.dx, action.dy); break;
    case 'wait': endTurn(state); break;
    case 'take': takeHere(state); break;
    case 'confirm': break;
    case 'help':
      log(state, 'hjkl/arrows move · A attack · S shove · T toss food · G take · . wait · ? help');
      log(state, `Quest: ${state.questInfo.quest.title}. Clue: “${state.questInfo.clue}”`);
      break;
    case 'cancel': break;
    default: break;
  }
}
