// Deterministic screenshot states: fixed seed + scripted setups, so QC can
// reproduce every shot exactly. No hand-cropped or edited screenshots —
// each shot is the real game screen at a staged, reachable state.
import { handleKey } from './game.js';
import { applyReturnChange } from './return.js';

function start(state) {
  handleKey(state, { type: 'confirm' });
}

function setRegion(state, index, x, y, inv, hp, turns) {
  state.regionIndex = index;
  state.region = state.pass.regions[index];
  state.player.x = x;
  state.player.y = y;
  state.player.inv = inv;
  state.player.hp = hp;
  state.player.turns = turns;
  state.regionsCrossed = index + 1;
  state.maxRegion = Math.max(state.maxRegion, index);
}

export function stageShot(name, state) {
  start(state);
  if (name === '1') {
    // Cover: region 3/9 Icefall, the map at a glance, quest + clue + gear legible.
    setRegion(state, 2, 20, 12, ['crampons', 'rope', 'lantern'], 10, 47);
    state.log.length = 0;
    state.log.push('REGION 3/9 — ICEFALL. The ice sings under your boots.');
    state.log.push('The wisp drifts ahead. Your lantern holds the dark back.');
    state.log.push('The relic sleeps where the ice sings — take crampons, not rope.');
    return;
  }
  if (name === '2') {
    // The ordinary encounter mid-decision: goat on the ledge beside the chasm.
    setRegion(state, 3, 22, 8, ['crampons', 'rope', 'lantern', 'rations', 'rations'], 10, 63);
    const goat = state.region.foe;
    goat.x = 21;
    goat.y = 8;
    state.encounter = { foe: goat };
    state.log.length = 0;
    state.log.push('REGION 4/9 — GOAT CRAG. A narrow ledge, a chasm below.');
    state.log.push('A Cliff-Goat blocks the ledge. GOAT REARS — CHARGE →');
    state.log.push('Choose how this ends. The ending is written into this region.');
    return;
  }
  if (name === '3') {
    // The changed pass on the way back: the spared goat guides you around.
    setRegion(state, 3, 20, 2, ['crampons', 'rope', 'lantern', 'rations'], 8, 148);
    state.region.foe.alive = false;
    state.region.foe.state = 'spared';
    state.region.flags.goat = 'spared';
    const change = applyReturnChange(state, state.region);
    state.banner = change.banner;
    state.log.length = 0;
    state.log.push('REGION 4/9 — GOAT CRAG, from the far side.');
    change.lines.forEach((l) => state.log.push(l));
    state.log.push('The ledge is clear. You cross on the far side.');
    return;
  }
  if (name === '4') {
    // The run's end: slain on the return leg, quest already complete.
    setRegion(state, 3, 20, 10, ['crampons', 'rope', 'lantern'], 0, 214);
    state.questDone = true;
    state.questTaken = true;
    state.regionsCrossed = 9;
    state.screen = 'end';
    state.endInfo = {
      heading: 'THE RUN ENDS',
      cause: 'SLAIN BY SCAVENGERS, REGION 4',
      questDone: true,
      regionsCrossed: 9,
      turns: 214,
      detail: 'CAUSE: scavengers drawn by the loud kill in Region 3.',
    };
    return;
  }
  // Unknown shot: the cover.
  stageShot('1', state);
}
