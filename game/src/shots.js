// Feather Fury — deterministic screenshot scenes. Each `?shot=` value stages
// the world at a fixed seed and a fixed number of fixed steps, then the
// normal render loop draws exactly one frame. No randomness beyond the seed,
// no audio, no input: the same seed always renders the same screenshot.
import { STEP, startGame } from './game.js';
import { autopilotMove } from './autopilot.js';
import { turkeyStep, turkeyDash } from './turkey.js';
import { hazardsStep, ventHurts } from './hazards.js';
import { pickupsStep } from './pickups.js';

function runAuto(world, seconds) {
  const steps = Math.round(seconds / STEP);
  const events = [];
  for (let i = 0; i < steps; i++) {
    world.time += STEP;
    const mv = autopilotMove(world);
    if (mv.dash) turkeyDash(world.turkey, world.time);
    turkeyStep(world.turkey, mv.mx, mv.my, STEP, world.arena);
    hazardsStep(world.hazards, world.turkey, STEP, world.rng, world.wave, world.arena, events);
    pickupsStep(world.pickups, world.turkey, STEP, world.rng, world.wave, events);
    for (const v of world.arena.vents) {
      if (ventHurts(v, world.turkey) && world.turkey.invulnT <= 0) {
        world.lives -= 1; world.turkey.invulnT = 1.6;
      }
    }
    for (const ev of events.splice(0)) {
      if (ev.type === 'feed') { world.score += 100; world.feed += 1; world.feedTotal += 1; }
      if (ev.type === 'golden') { world.score += 500; world.turkey.speedBoostT = 3; }
    }
    world.waveTimeLeft -= STEP;
    if (world.lives <= 0) { world.phase = 'over'; break; }
    if (world.waveTimeLeft <= 0) break;
  }
}

export function stageShot(world, shot) {
  if (shot === 'title') {
    // Title screen with the turkey and farmer posed mid-chase.
    world.phase = 'title';
    world.turkey.x = 470; world.turkey.y = 560; world.turkey.face = 0.3;
    world.hazards.farmer.x = 300; world.hazards.farmer.y = 580;
    world.frozen = true;
    return;
  }
  if (shot === 'play') {
    // Wave 1, ~9 seconds of autopilot play: feed collected, dog prowling.
    startGame(world);
    runAuto(world, 9);
    world.phase = 'play';
    world.banner = null; world.bannerT = 0;
    world.frozen = true;
    return;
  }
  if (shot === 'chaos') {
    // Wave 4 at full tilt: farmer sweeping, dog charging, steam blasting,
    // knives in the air. Staged directly so the frame is busy.
    startGame(world);
    world.wave = 4;
    runAuto(world, 6);
    world.phase = 'play';
    world.banner = null; world.bannerT = 0;
    // Force the set pieces into frame for the screenshot.
    world.hazards.farmer.x = world.turkey.x - 120;
    world.hazards.farmer.y = world.turkey.y - 60;
    world.hazards.farmer.sweeping = 0.4;
    world.hazards.farmer.sweepAngle = Math.atan2(world.turkey.y - world.hazards.farmer.y, world.turkey.x - world.hazards.farmer.x);
    world.hazards.dog.state = 'aim';
    world.hazards.dog.x = world.turkey.x + 260;
    world.hazards.dog.y = world.turkey.y + 40;
    world.hazards.dog.ax = -1; world.hazards.dog.ay = 0;
    world.arena.vents[0].state = 'blast'; world.arena.vents[0].t = 0.8;
    world.arena.vents[3].state = 'warn'; world.arena.vents[3].t = 0.5;
    world.pickups.corn = { x: world.turkey.x + 150, y: world.turkey.y - 110, r: 17, bob: 0, ttl: 8 };
    world.score = 1450; world.feed = 9; world.feedTotal = 9;
    world.frozen = true;
    return;
  }
  if (shot === 'end') {
    // Caught end screen after a short doomed run.
    startGame(world);
    runAuto(world, 4);
    world.phase = 'over';
    world.lives = 0;
    world.score = 900; world.feedTotal = 6;
    world.frozen = true;
    return;
  }
  // Unknown shot: fall back to the title screen.
  world.phase = 'title';
}
