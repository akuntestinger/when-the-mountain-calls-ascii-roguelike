// The heart: turns one player choice into one of 3+ endings that differ in
// kind, and writes the ending into the region's state. An ending that only
// changes HP is a failure — every ending below rewrites what the region
// becomes on the way back.
import { FOES } from './data.js';
import { countGear, hasGear, removeGear } from './gear.js';

function needRations(state, n, lines) {
  if (countGear(state.player.inv, 'rations') < n) {
    lines.push(`You have no rations to spend — the choice is gone.`);
    return false;
  }
  for (let i = 0; i < n; i += 1) removeGear(state.player.inv, 'rations');
  return true;
}

function gain(state, id) {
  if (!state.player.inv.includes(id)) state.player.inv.push(id);
}

export function encounterChoices(foe) {
  if (!foe || !foe.alive) return [];
  return FOES[foe.type].endings;
}

// Resolve one choice (key 'A' | 'S' | 'T') against the foe beside the player.
// Returns { ok, ending, lines } — ending is the kind of ending, e.g. 'slain'.
export function resolveEncounter(state, foe, key) {
  const region = state.region;
  const lines = [];
  const def = FOES[foe.type];
  const choice = def.endings.find((e) => e.key === key);
  if (!choice) return { ok: false, lines: ['No such choice.'] };
  const hp = (n) => {
    state.player.hp -= n;
    if (n > 0) lines.push(`You take ${n} HP.`);
  };

  switch (foe.type) {
    case 'goat': {
      if (key === 'A') {
        hp(2); gain(state, 'pelt'); foe.alive = false;
        region.flags.goat = 'slain';
        lines.push('You strike the goat down and keep its pelt.');
        return { ok: true, ending: 'slain', lines };
      }
      if (key === 'S') {
        foe.alive = false;
        region.flags.goat = 'shoved';
        lines.push('You shove the goat off the ledge. It falls — no HP lost, no pelt.');
        lines.push('Its body will block the narrow way home.');
        return { ok: true, ending: 'shoved', lines };
      }
      if (!needRations(state, 1, lines)) return { ok: false, lines };
      foe.alive = false; foe.state = 'spared';
      region.flags.goat = 'spared';
      lines.push('You toss a ration. The goat takes it and leaves — safe passage.');
      lines.push('It watches you go, and remembers the food.');
      return { ok: true, ending: 'spared', lines };
    }
    case 'bear': {
      if (key === 'A') {
        foe.alive = false;
        region.flags.bear = 'silent-kill';
        lines.push('You strike while it sleeps. It never wakes — but the death cry carries.');
        lines.push('Carrion will draw scavengers to this den on your way back.');
        return { ok: true, ending: 'slain-silent', lines };
      }
      if (key === 'T') {
        if (!needRations(state, 1, lines)) return { ok: false, lines };
        foe.alive = false; foe.state = 'fed';
        region.flags.bear = 'fed';
        gain(state, 'pelt'); gain(state, 'rations');
        lines.push('You feed the bear. It leaves, and you take the den loot.');
        return { ok: true, ending: 'fed', lines };
      }
      hp(3); gain(state, 'pelt'); foe.alive = false;
      region.flags.bear = 'fought';
      lines.push('You wake it and fight. Three HP for a pelt and the den loot.');
      return { ok: true, ending: 'fought', lines };
    }
    case 'wisp': {
      if (key === 'A') {
        if (!hasGear(state.player.inv, 'lantern')) {
          lines.push('You need a lantern to burn it bright.');
          return { ok: false, lines };
        }
        foe.alive = false;
        region.flags.wisp = 'banished';
        gain(state, 'wisp-light');
        lines.push('Your lantern flares. The wisp is banished — you keep its light.');
        return { ok: true, ending: 'banished', lines };
      }
      if (key === 'S') {
        foe.alive = false; foe.state = 'passed';
        region.flags.wisp = 'passed';
        lines.push('You douse your lantern and slip past in the dark.');
        lines.push('The wisp remembers you. It will let you pass free on the return.');
        return { ok: true, ending: 'slipped-past', lines };
      }
      hp(2); foe.alive = false;
      region.flags.wisp = 'slain';
      gain(state, 'wisp-light');
      lines.push('You strike blind through the dark. 2 HP for its light.');
      return { ok: true, ending: 'slain', lines };
    }
    case 'bandit': {
      if (key === 'A') {
        if (!needRations(state, 2, lines)) return { ok: false, lines };
        foe.alive = false; foe.state = 'paid';
        region.flags.bandit = 'paid';
        lines.push('You pay the toll. He pockets the rations and is gone.');
        return { ok: true, ending: 'paid', lines };
      }
      if (key === 'S') {
        hp(2); foe.alive = false;
        region.flags.bandit = 'fought';
        gain(state, 'rope');
        lines.push('You fight him off — 2 HP — and take his rope.');
        return { ok: true, ending: 'fought', lines };
      }
      foe.alive = false; foe.state = 'bluffed';
      region.flags.bandit = 'bluffed';
      lines.push('You show the relic shard and call his bluff. He flees.');
      lines.push('He will remember this — and he will not come back alone.');
      return { ok: true, ending: 'bluffed', lines };
    }
    case 'imp': {
      if (key === 'A') {
        hp(1); foe.alive = false;
        region.flags.imp = 'chased';
        lines.push('You climb at it, stones grazing you — 1 HP — and it flees.');
        return { ok: true, ending: 'chased', lines };
      }
      if (key === 'S') {
        foe.alive = false;
        region.flags.imp = 'buried';
        lines.push('You lure it onto the avalanche slope. The snow takes it.');
        lines.push('The slope itself is changed by the slide.');
        return { ok: true, ending: 'buried', lines };
      }
      foe.state = 'following';
      region.flags.imp = 'ignored';
      lines.push('You ignore it. It follows, throwing stones each turn until you leave.');
      return { ok: true, ending: 'ignored', lines };
    }
    case 'beast': {
      if (key === 'A') {
        hp(4); foe.alive = false;
        region.flags.beast = 'slain';
        gain(state, 'pelt');
        state.questDone = true;
        lines.push('You fight the Beast head-on — 4 HP — and take its pelt. Quest done.');
        return { ok: true, ending: 'slain', lines };
      }
      if (key === 'S') {
        foe.alive = false;
        region.flags.beast = 'driven';
        state.questDone = true;
        lines.push('You drive it out with the clue’s weakness. The den collapses. Quest done.');
        return { ok: true, ending: 'driven-out', lines };
      }
      hp(1); foe.alive = false;
      region.flags.beast = 'lured';
      state.questDone = true;
      lines.push('You lure it onto the avalanche slope. The snow buries it. Quest done.');
      return { ok: true, ending: 'lured', lines };
    }
    default:
      return { ok: false, lines: ['Nothing stirs.'] };
  }
}
