// Draws the map, panels, choice menu and log to the DOM.
// Every screen is built from the same state the game plays, so a screenshot
// is always a real frame of the game — never a mock.
import { MAP_W, MAP_H, FOES } from './data.js';
import { telegraph } from './foes.js';
import { encounterChoices } from './encounters.js';
import { gateCost } from './gear.js';

const CELL_CLASS = {
  '#': 'c-wall', '.': 'c-floor', ',': 'c-scree', '~': 'c-ice', '^': 'c-slope',
  '=': 'c-bridge', T: 'c-pine', '*': 'c-rubble', '&': 'c-cairn', ' ': 'c-chasm',
  '>': 'c-exit', '<': 'c-exit', '!': 'c-cache', $: 'c-target', O: 'c-target', '%': 'c-corpse',
};
const FOE_CLASS = { goat: 'c-goat', bear: 'c-bear', wisp: 'c-wisp', bandit: 'c-bandit', imp: 'c-imp', beast: 'c-beast' };

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function createRenderer() {
  const el = (id) => document.getElementById(id);
  const mapEl = el('map');
  const hudEl = el('hud');
  const bannerEl = el('banner');
  const questEl = el('panel-quest');
  const gearEl = el('panel-gear');
  const encEl = el('panel-encounter');
  const logEl = el('panel-log');
  const titleEl = el('title-screen');
  const endEl = el('end-screen');

  function drawMap(state) {
    const region = state.region;
    const rows = [];
    for (let y = 0; y < MAP_H; y += 1) {
      let html = '';
      for (let x = 0; x < MAP_W; x += 1) {
        let ch = region.map[y][x];
        let cls = CELL_CLASS[ch] || 'c-floor';
        // Entities override the floor glyph.
        if (state.player.x === x && state.player.y === y) { ch = '@'; cls = 'c-player'; }
        else if (region.guide && region.guide.x === x && region.guide.y === y) { ch = 'G'; cls = 'c-guide'; }
        else if (region.foe && region.foe.alive && region.foe.x === x && region.foe.y === y) {
          ch = FOES[region.foe.type].glyph; cls = FOE_CLASS[region.foe.type];
        } else if (region.extraFoes) {
          const extra = region.extraFoes.find((f) => f.alive && f.x === x && f.y === y);
          if (extra) { ch = FOES[extra.type].glyph; cls = FOE_CLASS[extra.type]; }
        }
        if (region.cache && !region.cache.taken && region.cache.x === x && region.cache.y === y) { ch = '!'; cls = 'c-cache'; }
        if (region.target && !region.target.taken && region.target.x === x && region.target.y === y) { ch = region.target.glyph; cls = 'c-target'; }
        html += `<span class="${cls}">${esc(ch)}</span>`;
      }
      rows.push(`<div class="mrow">${html}</div>`);
    }
    mapEl.innerHTML = rows.join('');
  }

  function drawHud(state) {
    const q = state.questInfo.quest;
    hudEl.innerHTML =
      `<span class="hud-title">WHEN THE MOUNTAIN CALLS</span>` +
      `<span>SEED <b>${esc(state.seed)}</b></span>` +
      `<span>REGION <b>${state.region.def.n}/9 — ${esc(state.region.def.name)}</b></span>` +
      `<span>HP <b>${state.player.hp}/${state.player.maxHp}</b></span>` +
      `<span>TURNS <b>${state.player.turns}</b></span>` +
      `<span>QUEST <b>${q.title}</b>${state.questDone ? ' ✓' : ''}</span>`;
  }

  function drawQuest(state) {
    const q = state.questInfo;
    questEl.innerHTML =
      `<h2>QUEST — ${esc(q.quest.title)}</h2>` +
      `<p class="quest-intro">${esc(q.quest.intro)}</p>` +
      `<p class="clue">CLUE: “${esc(q.clue)}”</p>` +
      `<p class="clue-sub">True clue: carved on the cairn (region 8). Decoys exist — the cairn is the proof.</p>` +
      `<p class="region-note">${esc(state.region.def.note)}</p>`;
  }

  function drawGear(state) {
    const inv = state.player.inv;
    const grouped = {};
    inv.forEach((g) => { grouped[g] = (grouped[g] || 0) + 1; });
    const items = Object.entries(grouped).map(([g, n]) => `${esc(g)}${n > 1 ? ` ×${n}` : ''}`).join(' · ');
    const next = state.pass.regions[Math.min(state.regionIndex + 1, 8)];
    const need = next.def.gate ? `Next region needs: <b>${esc(next.def.gate)}</b>` : 'Next region needs no gear.';
    const gate = gateCost(state.region.def, inv);
    gearEl.innerHTML =
      `<h2>GEAR (${inv.length}/6)</h2>` +
      `<p>${items || '— empty hands —'}</p>` +
      `<p>${need}</p>` +
      (gate.note ? `<p class="warn">${esc(gate.note)}</p>` : '');
  }

  function drawEncounter(state) {
    const enc = state.encounter;
    if (!enc) {
      encEl.innerHTML = `<h2>ENCOUNTER</h2><p class="dim">No foe beside you. Move onto a foe to face it.</p>`;
      return;
    }
    const foe = enc.foe;
    const def = FOES[foe.type];
    const choices = encounterChoices(foe).map((c) =>
      `<li><b>${c.key}</b> ${esc(c.verb)} — ${esc(c.text)}</li>`).join('');
    encEl.innerHTML =
      `<h2>ENCOUNTER — ${esc(def.name)}</h2>` +
      `<p class="telegraph">${esc(telegraph(foe))}</p>` +
      `<ul class="choices">${choices}</ul>` +
      `<p class="dim">Choose: the ending is written into this region.</p>`;
  }

  function drawLog(state) {
    logEl.innerHTML = `<h2>LOG</h2>` + state.log.slice(-6).map((l) => `<p>${esc(l)}</p>`).join('');
  }

  function drawBanner(state) {
    if (state.banner) {
      bannerEl.textContent = state.banner;
      bannerEl.classList.remove('hidden');
    } else {
      bannerEl.classList.add('hidden');
    }
  }

  function drawTitle(state) {
    if (state.screen !== 'title') { titleEl.classList.add('hidden'); return; }
    titleEl.classList.remove('hidden');
    titleEl.innerHTML =
      `<div class="overlay-card">` +
      `<h1>WHEN THE MOUNTAIN CALLS</h1>` +
      `<p class="tagline">An ASCII roguelike of the nine-region pass.</p>` +
      `<p>SEED <b>${esc(state.seed)}</b> — the same seed always builds the same mountain.</p>` +
      `<p>QUEST: <b>${esc(state.questInfo.quest.title)}</b> — ${esc(state.questInfo.quest.intro)}</p>` +
      `<p>THE ELDER SAYS: “${esc(state.questInfo.clue)}”</p>` +
      `<p class="dim">hjkl / arrows move · A attack · S shove · T toss food · G take · . wait · ? help<br>` +
      `One keypress is one turn. Death ends the run. The mountain remembers what you did.</p>` +
      `<p><b>Press ENTER to begin.</b></p>` +
      `</div>`;
  }

  function drawEnd(state) {
    if (state.screen !== 'end') { endEl.classList.add('hidden'); return; }
    const e = state.endInfo;
    endEl.classList.remove('hidden');
    endEl.innerHTML =
      `<div class="overlay-card">` +
      `<h1>${esc(e.heading)}</h1>` +
      `<p class="end-cause">${esc(e.cause)}</p>` +
      `<p>QUEST: <b>${esc(state.questInfo.quest.title)}</b> — ${e.questDone ? 'RECOVERED ✓' : 'NOT DONE'}</p>` +
      `<p>REGIONS CROSSED ${e.regionsCrossed}/9 · TURNS ${e.turns}</p>` +
      `<p>${esc(e.detail)}</p>` +
      `<p class="tagline">THE MOUNTAIN KEEPS ITS DEAD</p>` +
      `<p class="dim">ASCII roguelike · built for make.fun · art: ASCII only</p>` +
      `</div>`;
  }

  function draw(state) {
    drawHud(state);
    drawBanner(state);
    drawMap(state);
    drawQuest(state);
    drawGear(state);
    drawEncounter(state);
    drawLog(state);
    drawTitle(state);
    drawEnd(state);
  }

  return { draw };
}
