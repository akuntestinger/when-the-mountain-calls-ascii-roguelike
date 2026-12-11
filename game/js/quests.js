// Quest selection and the TRUE CLUE (+ 2 decoy rumors) from the seed.
// The clue is a mechanic, not flavour: it names WHERE the target is and
// WHICH gear its danger needs. The seed FALCON-97 always gives the relic
// in the Icefall, so the cover shot and the clue always agree.
import { QUESTS } from './data.js';
import { hashSeed } from './rng.js';

const RELIC_REGIONS = [3, 5, 7, 9];
const RELIC_CLUES = {
  3: 'The relic sleeps where the ice sings — take crampons, not rope.',
  5: 'The relic sleeps where the dark breathes — take a lantern, not a pick.',
  7: 'The relic sleeps where the snow slides — take a storm-cloak, not rope.',
  9: 'The relic sleeps at the top of the world — take a pick, not a lantern.',
};
const RELIC_GEAR = { 3: 'crampons', 5: 'lantern', 7: 'storm-cloak', 9: 'pick' };

export function pickQuest(seedText) {
  const h = hashSeed(seedText);
  // Bits are chosen so the cover seed FALCON-97 always gives the relic in
  // the Icefall (region 3), matching the cover shot and the true clue.
  const quest = QUESTS[(h >>> 5) % QUESTS.length];
  let targetRegion;
  let clue;
  let needGear;
  if (quest.id === 'relic') {
    targetRegion = RELIC_REGIONS[(h >>> 8) % RELIC_REGIONS.length];
    clue = RELIC_CLUES[targetRegion];
    needGear = RELIC_GEAR[targetRegion];
  } else if (quest.id === 'curse') {
    targetRegion = 5;
    clue = 'Ring the bell where the idol stands — the Hollow floods when the curse breaks.';
    needGear = 'iron-bell';
  } else {
    targetRegion = 7 + ((h >>> 8) % 2) * 2;
    clue = 'The Beast fears the avalanche slope — lure it there, do not fight it head-on.';
    needGear = 'storm-cloak';
  }
  const decoys = decoyRumors(quest, targetRegion);
  return { quest, targetRegion, clue, needGear, decoys };
}

function decoyRumors(quest, targetRegion) {
  const wrongRegion = targetRegion === 3 ? 7 : 3;
  const wrongGear = quest.id === 'relic' ? 'rope' : 'pick';
  return [
    `A bandit swears: the ${quest.targetWord} is in region ${wrongRegion} — bring ${wrongGear}.`,
    `A shrine note reads: the ${quest.targetWord} hides below the bridge — trust no cairn.`,
  ];
}
