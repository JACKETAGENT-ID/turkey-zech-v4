// Feather Fury — bootstrap. Wires the canvas, the input and the game loop
// together, and nothing else. Runs offline from its own files: no fetches,
// no fonts, no libraries, no network of any kind.
import { makeInput } from './input.js';
import { boot } from './game.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
window.__ffInput = makeInput(canvas);
const world = boot(canvas, statusEl);

// Expose the live world for headless playtests: `?shot=` scenes and the
// autopilot can be driven and inspected from the console / test harness.
window.__featherFury = world;
