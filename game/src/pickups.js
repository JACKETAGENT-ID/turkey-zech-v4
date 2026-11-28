// Feather Fury — pickups. Feed sacks are the score: grab them to finish a
// wave. Golden corn is rare, worth five sacks, and gives a short speed boost.
import { dist2, range } from './rng.js';

export function makePickups(rng) {
  const p = { sacks: [], corn: null, cornTimer: 9, sackTimer: 0 };
  for (let i = 0; i < 4; i++) p.sacks.push(spawnSack(rng));
  return p;
}

function spawnSack(rng) {
  return {
    x: range(rng, 110, 1170), y: range(rng, 110, 610),
    r: 15, bob: rng() * Math.PI * 2, fresh: 0,
  };
}

export function pickupsStep(p, turkey, dt, rng, wave, events) {
  p.sackTimer -= dt;
  // Keep the arena stocked: a new sack drifts in every couple of seconds.
  if (p.sackTimer <= 0 && p.sacks.length < 4 + Math.min(2, wave)) {
    p.sacks.push(spawnSack(rng));
    p.sackTimer = 2.2;
  }
  p.cornTimer -= dt;
  if (!p.corn && p.cornTimer <= 0) {
    p.corn = { x: range(rng, 130, 1150), y: range(rng, 130, 590), r: 17, bob: 0, ttl: 8 };
    p.cornTimer = 14 + rng() * 6;
  }
  if (p.corn) {
    p.corn.ttl -= dt;
    if (p.corn.ttl <= 0) p.corn = null;
  }
  for (const s of p.sacks) {
    s.bob += dt * 3;
    if (dist2(s.x, s.y, turkey.x, turkey.y) < (s.r + 19) * (s.r + 19)) {
      s.dead = true;
      events.push({ type: 'feed', x: s.x, y: s.y });
    }
  }
  p.sacks = p.sacks.filter((s) => !s.dead);
  if (p.corn && dist2(p.corn.x, p.corn.y, turkey.x, turkey.y) < (p.corn.r + 19) * (p.corn.r + 19)) {
    events.push({ type: 'golden', x: p.corn.x, y: p.corn.y });
    p.corn = null;
  }
}
