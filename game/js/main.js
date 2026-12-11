// Boot: seed entry, ?shot= hooks, wiring.
// ?seed=FALCON-97 fixes the mountain. ?shot=1..4 stages a screenshot state
// instead of the title screen, paints it twice and sets window.__shotReady.
import { createGame, handleKey } from './game.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = params.get('seed') || 'FALCON-97';
const shot = params.get('shot');

const state = createGame(seed);
const renderer = createRenderer();

if (shot) {
  stageShot(shot, state);
  renderer.draw(state);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    window.__shotReady = true;
  }));
} else {
  createInput((action) => {
    handleKey(state, action);
    renderer.draw(state);
  });
  renderer.draw(state);
}
