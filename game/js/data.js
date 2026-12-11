// Static tables: the nine regions, the gear, the foes and the quests.
// No logic here — generation and rules live in their own files.
export const MAP_W = 40;
export const MAP_H = 20;

export const REGIONS = [
  { n: 1, name: 'PINE GATE', terrain: 'trail', floor: '.', hazard: null, foe: 'bandit', gate: null, note: 'pines T, trail dust' },
  { n: 2, name: 'SCREE SLOPE', terrain: 'scree', floor: ',', hazard: 'slip', foe: 'goat', gate: null, note: 'loose scree , slips underfoot' },
  { n: 3, name: 'ICEFALL', terrain: 'ice', floor: '~', hazard: 'ice', foe: 'wisp', gate: 'crampons', note: 'ice ~, 2 HP a turn without crampons' },
  { n: 4, name: 'GOAT CRAG', terrain: 'ledge', floor: '.', hazard: 'chasm', foe: 'goat', gate: null, note: 'narrow ledge, chasm # below' },
  { n: 5, name: 'HOLLOW SHRINE', terrain: 'dark', floor: '.', hazard: 'dark', foe: 'wisp', gate: 'lantern', note: 'dark ., foes strike first without a lantern' },
  { n: 6, name: 'CHASM BRIDGE', terrain: 'bridge', floor: '=', hazard: 'bridge', foe: 'imp', gate: 'rope', note: 'bridge = over the chasm' },
  { n: 7, name: 'AVALANCHE FIELD', terrain: 'avalanche', floor: '^', hazard: 'storm', foe: 'bear', gate: 'storm-cloak', note: 'avalanche slope ^, storm costs HP' },
  { n: 8, name: 'THE CAIRN', terrain: 'cairn', floor: '.', hazard: null, foe: 'bear', gate: null, note: 'cairn & holds the carved clue' },
  { n: 9, name: 'THE SUMMIT', terrain: 'summit', floor: '.', hazard: null, foe: 'beast', gate: null, note: 'the quest target site' },
];

export const GEAR = [
  { id: 'crampons', name: 'crampons', glyph: 'c', desc: 'grip on ice' },
  { id: 'rope', name: 'rope', glyph: 'r', desc: 'cross the bridge' },
  { id: 'lantern', name: 'lantern', glyph: 'l', desc: 'light in the dark' },
  { id: 'storm-cloak', name: 'storm-cloak', glyph: 's', desc: 'stand in the storm' },
  { id: 'rations', name: 'rations', glyph: 'f', desc: 'food: eat to heal, toss to spare' },
  { id: 'iron-bell', name: 'iron bell', glyph: 'b', desc: 'rings the curse away' },
  { id: 'pick', name: 'pick', glyph: 'p', desc: 'breaks the rockfall' },
  { id: 'pelt', name: 'pelt', glyph: 'P', desc: 'trade good, warm and worth a toll' },
];

export const FOES = {
  goat: {
    id: 'goat', name: 'Cliff-Goat', glyph: 'g', hp: 3,
    telegraph: 'REARS — CHARGE → in a straight line',
    endings: [
      { key: 'A', verb: 'STRIKE', text: 'slay it, take 2 HP, keep the pelt' },
      { key: 'S', verb: 'SHOVE', text: 'it falls, no HP, no pelt, its body blocks the ledge' },
      { key: 'T', verb: 'TOSS FOOD', text: 'it leaves, safe passage, costs 1 ration' },
    ],
  },
  bear: {
    id: 'bear', name: 'Cave-Bear', glyph: 'B', hp: 6,
    telegraph: 'SLEEPING in its den — or SWIPE when woken',
    endings: [
      { key: 'A', verb: 'STRIKE ASLEEP', text: 'slay it silent, 0 HP — but loud death draws scavengers' },
      { key: 'T', verb: 'FEED IT', text: '1 ration, it leaves, take the den loot' },
      { key: 'S', verb: 'WAKE AND FIGHT', text: '3 HP, pelt + den loot' },
    ],
  },
  wisp: {
    id: 'wisp', name: 'Hollow-Wisp', glyph: 'w', hp: 2,
    telegraph: 'DRAINS LIGHT — the dark thickens around it',
    endings: [
      { key: 'A', verb: 'LANTERN BRIGHT', text: 'banish it, 0 HP, take its wisp-light' },
      { key: 'S', verb: 'DOUSE + SLIP PAST', text: '0 HP, no loot — it remembers you, free pass on return' },
      { key: 'T', verb: 'STRIKE BLIND', text: '2 HP, take its wisp-light' },
    ],
  },
  bandit: {
    id: 'bandit', name: 'Trail-Bandit', glyph: 'b', hp: 3,
    telegraph: 'DEMANDS TOLL — 2 rations to pass',
    endings: [
      { key: 'A', verb: 'PAY THE TOLL', text: 'safe passage, he is gone, costs 2 rations' },
      { key: 'S', verb: 'FIGHT', text: '2 HP, take his rope' },
      { key: 'T', verb: 'BLUFF WITH RELIC SHARD', text: '0 HP, he flees — returns with two friends on your way back' },
    ],
  },
  imp: {
    id: 'imp', name: 'Scree-Imp', glyph: 'i', hp: 2,
    telegraph: 'THROWS STONES from the high ground',
    endings: [
      { key: 'A', verb: 'CLIMB AT IT', text: '1 HP, it flees' },
      { key: 'S', verb: 'LURE TO THE SLOPE', text: '0 HP, buried in the avalanche, the slope is changed' },
      { key: 'T', verb: 'IGNORE IT', text: 'it follows, stones each turn until you leave' },
    ],
  },
  beast: {
    id: 'beast', name: 'The Mountain-Beast', glyph: 'M', hp: 8,
    telegraph: 'THE MOUNTAIN-BEAST — weakness: the true clue',
    endings: [
      { key: 'A', verb: 'FIGHT', text: '4 HP, take its pelt' },
      { key: 'S', verb: 'DRIVE OUT WITH THE CLUE', text: '0 HP, quest done, the den collapses' },
      { key: 'T', verb: 'LURE ONTO THE SLOPE', text: '1 HP, quest done, the slope is changed' },
    ],
  },
};

export const QUESTS = [
  {
    id: 'relic',
    title: 'RECOVER THE SUN DISK',
    targetWord: 'relic',
    intro: 'Bring the Sun Disk down from the shrine, then walk home alive.',
  },
  {
    id: 'curse',
    title: 'BREAK THE CURSE',
    targetWord: 'bell',
    intro: 'Ring the iron bell at the idol and break the mountain curse.',
  },
  {
    id: 'beast',
    title: 'DRIVE OUT THE BEAST',
    targetWord: 'beast',
    intro: 'Drive the Mountain-Beast from its den and end its reign.',
  },
];
