// Feather Fury — the barnyard arena: fence bounds, hay-bale cover, the four
// oven vents in the floor and the cookhouse door in the north wall that
// throws knives. Layout is fixed; only the vent cycle timing is seeded.
export const ARENA = { w: 1280, h: 720, wall: 46 };

export function makeArena(rng) {
  // Four oven vents set into the floor, staggered so no safe lane is free.
  const vents = [
    { x: 300, y: 230, r: 44, phase: rng() * 2.4, state: 'idle', t: 0 },
    { x: 980, y: 230, r: 44, phase: rng() * 2.4, state: 'idle', t: 0 },
    { x: 300, y: 520, r: 44, phase: rng() * 2.4, state: 'idle', t: 0 },
    { x: 980, y: 520, r: 44, phase: rng() * 2.4, state: 'idle', t: 0 },
  ];
  // Hay bales block movement and line of sight for the dog's charge.
  const bales = [
    { x: 640, y: 190, w: 110, h: 64 },
    { x: 640, y: 540, w: 110, h: 64 },
    { x: 150, y: 375, w: 64, h: 110 },
    { x: 1130, y: 375, w: 64, h: 110 },
  ];
  // The cookhouse door: knives fly out of it from the north wall.
  const cookhouse = { x: 640, y: 46, w: 190, h: 26 };
  return { vents, bales, cookhouse };
}

// Push a circle out of a hay bale (axis-aligned box) if it overlaps.
export function resolveBale(entity, bale) {
  const nx = Math.max(bale.x - bale.w / 2, Math.min(entity.x, bale.x + bale.w / 2));
  const ny = Math.max(bale.y - bale.h / 2, Math.min(entity.y, bale.y + bale.h / 2));
  const dx = entity.x - nx, dy = entity.y - ny;
  const d2 = dx * dx + dy * dy;
  if (d2 >= entity.r * entity.r) return;
  if (d2 < 0.0001) { entity.y = bale.y - bale.h / 2 - entity.r; return; }
  const d = Math.sqrt(d2);
  entity.x = nx + (dx / d) * entity.r;
  entity.y = ny + (dy / d) * entity.r;
}

export function clampToArena(entity) {
  const m = ARENA.wall + entity.r;
  entity.x = Math.max(m, Math.min(ARENA.w - m, entity.x));
  entity.y = Math.max(m, Math.min(ARENA.h - m, entity.y));
}
