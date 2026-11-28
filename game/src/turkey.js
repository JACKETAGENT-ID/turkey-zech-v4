// Feather Fury — the turkey. A plump bird with a short dash: the dash is
// the skill move — a burst of speed with a sliver of invulnerability, on a
// cooldown you must manage when the farmer closes in.
import { clamp } from './rng.js';
import { clampToArena, resolveBale } from './arena.js';

export const TURKEY_R = 19;
export const TURKEY_SPEED = 268;
export const DASH_SPEED = 640;
export const DASH_TIME = 0.18;
export const DASH_COOLDOWN = 1.15;

export function makeTurkey() {
  return {
    x: 640, y: 560, r: TURKEY_R,
    vx: 0, vy: 0, face: -Math.PI / 2,
    dashT: 0, dashCd: 0, invulnT: 0,
    waddle: 0, speedBoostT: 0,
  };
}

export function turkeyDash(t, now) {
  if (t.dashCd > 0 || t.dashT > 0) return false;
  t.dashT = DASH_TIME;
  t.dashCd = DASH_COOLDOWN;
  t.invulnT = Math.max(t.invulnT, DASH_TIME + 0.06);
  return true;
}

// Steer with a unit vector (mx, my) — from keys, pointer or autopilot.
export function turkeyStep(t, mx, my, dt, arena) {
  const speed = TURKEY_SPEED * (t.speedBoostT > 0 ? 1.35 : 1);
  const mag = Math.hypot(mx, my);
  let vx = 0, vy = 0;
  if (mag > 0.001) {
    vx = (mx / mag) * speed;
    vy = (my / mag) * speed;
    t.face = Math.atan2(vy, vx);
  }
  if (t.dashT > 0) {
    t.dashT -= dt;
    vx = Math.cos(t.face) * DASH_SPEED;
    vy = Math.sin(t.face) * DASH_SPEED;
  }
  t.x += vx * dt;
  t.y += vy * dt;
  t.vx = vx; t.vy = vy;
  t.dashCd = Math.max(0, t.dashCd - dt);
  t.invulnT = Math.max(0, t.invulnT - dt);
  t.speedBoostT = Math.max(0, t.speedBoostT - dt);
  t.waddle += dt * (mag > 0.001 ? 14 : 4);
  clampToArena(t);
  for (const b of arena.bales) resolveBale(t, b);
  t.x = clamp(t.x, 0, 1280); t.y = clamp(t.y, 0, 720);
}
