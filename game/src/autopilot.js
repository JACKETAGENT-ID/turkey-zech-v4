// Feather Fury — autopilot (self-play). Steers the turkey with the same
// inputs a human has: it flees the farmer's net, sidesteps a charging dog,
// keeps clear of warning/blasting vents and incoming knives, and otherwise
// runs to the nearest feed sack. Deterministic: same seed, same flight.
// Used by `?auto=1` and by the screenshot scenes, and as a demo on the
// title screen so the game shows itself off before you press a key.
import { dist2, len } from './rng.js';

export function autopilotMove(world) {
  const t = world.turkey;
  const h = world.hazards;
  let fx = 0, fy = 0; // flee vector (away from danger)
  let danger = 0;

  function flee(x, y, radius, weight) {
    const d2 = dist2(t.x, t.y, x, y);
    const rr = radius * radius;
    if (d2 >= rr) return;
    const d = Math.sqrt(d2) || 1;
    const w = weight * (1 - d / radius);
    fx += ((t.x - x) / d) * w;
    fy += ((t.y - y) / d) * w;
    danger = Math.max(danger, w);
  }

  // Farmer: keep out of net range, extra fear while he is winding up.
  flee(h.farmer.x, h.farmer.y, h.farmer.sweeping > 0 ? 150 : 105, h.farmer.sweeping > 0 ? 3.2 : 1.6);
  // Dog: a charging dog is a line, not a point — flee perpendicular to it.
  if (h.dog.state === 'charge' || h.dog.state === 'aim') {
    const px = t.x - h.dog.x, py = t.y - h.dog.y;
    const along = px * h.dog.ax + py * h.dog.ay;
    const perpX = -h.dog.ay, perpY = h.dog.ax;
    const side = (px * perpX + py * perpY) >= 0 ? 1 : -1;
    const near = Math.abs(px * perpX + py * perpY) < 70 && along > -40 && along < 420;
    if (near) { fx += perpX * side * 2.6; fy += perpY * side * 2.6; danger = 2.6; }
    flee(h.dog.x, h.dog.y, 90, 1.2);
  } else {
    flee(h.dog.x, h.dog.y, 80, 0.9);
  }
  // Vents: warn and blast are both no-go zones.
  for (const v of world.arena.vents) {
    if (v.state === 'warn') flee(v.x, v.y, v.r + 55, 1.8);
    if (v.state === 'blast') flee(v.x, v.y, v.r + 70, 2.8);
  }
  // Knives: dodge sideways from the nearest incoming blade.
  for (const k of h.knives) {
    const d2 = dist2(t.x, t.y, k.x, k.y);
    if (d2 > 260 * 260) continue;
    const kd = Math.sqrt(d2) || 1;
    const w = 2.2 * (1 - kd / 260);
    // Sidestep perpendicular to the knife's flight.
    const kl = len(k.vx, k.vy) || 1;
    const px = -k.vy / kl, py = k.vx / kl;
    const side = ((t.x - k.x) * px + (t.y - k.y) * py) >= 0 ? 1 : -1;
    fx += px * side * w; fy += py * side * w;
    danger = Math.max(danger, w);
  }

  // Seek the nearest feed sack (golden corn first — it is worth the risk).
  let tx = null, ty = null, best = Infinity;
  const targets = [];
  if (world.pickups.corn) targets.push(world.pickups.corn);
  for (const s of world.pickups.sacks) targets.push(s);
  for (const s of targets) {
    const d2 = dist2(t.x, t.y, s.x, s.y);
    if (d2 < best) { best = d2; tx = s.x; ty = s.y; }
  }

  let mx = 0, my = 0;
  if (danger > 0.7) {
    // Danger first: pure flee, with a pull toward the arena centre so the
    // turkey never pins itself in a corner.
    mx = fx; my = fy;
    mx += (640 - t.x) * 0.0012; my += (360 - t.y) * 0.0012;
  } else if (tx !== null) {
    mx = tx - t.x; my = ty - t.y;
    // Blend in a little flee so it does not stroll into a vent.
    mx += fx * 0.4; my += fy * 0.4;
  }
  const m = len(mx, my);
  const dash = danger > 2.0 && t.dashCd <= 0;
  return { mx: m > 0.001 ? mx / m : 0, my: m > 0.001 ? my / m : 0, dash };
}
