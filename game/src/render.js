// Feather Fury — all drawing. One canvas, hand-drawn vector art: a plump
// autumn barnyard (fence, hay, fallen leaves, the cookhouse), the turkey,
// the farmer with his net, the farm dog, steam vents and spinning knives.
// Every screen (title / play / wave clear / caught / escaped) is drawn here,
// so the screenshots are renders of the real game, nothing composited.
import { ARENA } from './arena.js';

const W = 1280, H = 720;
const CREAM = '#f7ead0', BROWN = '#7a4a21', DARK = '#241a10';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}

function text(ctx, s, x, y, size, color, align, weight, font) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 700} ${size}px ${font || 'Trebuchet MS, Verdana, sans-serif'}`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// --- scenery ----------------------------------------------------------------
function drawGround(ctx, world) {
  ctx.fillStyle = '#c98f4e'; ctx.fillRect(0, 0, W, H);
  // Mown-grass stripes.
  ctx.fillStyle = '#bd8346';
  for (let i = 0; i < 9; i++) if (i % 2 === 0) ctx.fillRect(0, i * 80, W, 40);
  // Scattered autumn leaves (seeded positions, drawn from world.leaves).
  for (const lf of world.leaves) {
    ctx.save(); ctx.translate(lf.x, lf.y); ctx.rotate(lf.rot);
    ctx.fillStyle = lf.color;
    ellipse(ctx, 0, 0, 7, 4);
    ctx.restore();
  }
  // Straw patches near the bales.
  ctx.fillStyle = '#e0b96a';
  for (const b of world.arena.bales) {
    ctx.save(); ctx.globalAlpha = 0.5;
    ellipse(ctx, b.x, b.y + b.h / 2 + 8, b.w / 2 + 14, 10);
    ctx.restore();
  }
}

function drawFence(ctx) {
  const m = ARENA.wall;
  ctx.strokeStyle = '#8a5a28'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.strokeRect(m - 14, m - 14, W - 2 * m + 28, H - 2 * m + 28);
  ctx.fillStyle = '#a06a32';
  for (let x = m; x <= W - m; x += 64) {
    ctx.fillRect(x - 4, m - 22, 8, 16); ctx.fillRect(x - 4, H - m + 6, 8, 16);
  }
  for (let y = m; y <= H - m; y += 64) {
    ctx.fillRect(m - 22, y - 4, 16, 8); ctx.fillRect(W - m + 6, y - 4, 16, 8);
  }
}

function drawCookhouse(ctx, arena) {
  const c = arena.cookhouse;
  ctx.fillStyle = '#5d3a1a'; rr(ctx, c.x - c.w / 2 - 8, 8, c.w + 16, 44, 8); ctx.fill();
  ctx.fillStyle = '#2c1c0d'; rr(ctx, c.x - c.w / 2, 14, c.w, 34, 6); ctx.fill();
  text(ctx, 'COOKHOUSE', c.x, 31, 17, '#ffb347', 'center', 800);
  // Warm light spilling from the door.
  ctx.fillStyle = 'rgba(255,176,66,0.25)';
  ctx.beginPath(); ctx.moveTo(c.x - 70, 48); ctx.lineTo(c.x + 70, 48);
  ctx.lineTo(c.x + 120, 130); ctx.lineTo(c.x - 120, 130); ctx.closePath(); ctx.fill();
}

function drawBales(ctx, arena) {
  for (const b of arena.bales) {
    ctx.fillStyle = '#d9a441'; rr(ctx, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 12); ctx.fill();
    ctx.strokeStyle = '#a67c2e'; ctx.lineWidth = 3;
    rr(ctx, b.x - b.w / 2 + 5, b.y - b.h / 2 + 5, b.w - 10, b.h - 10, 8); ctx.stroke();
    ctx.strokeStyle = '#c08a2e'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x - b.w / 2 + 8, b.y); ctx.lineTo(b.x + b.w / 2 - 8, b.y);
    ctx.moveTo(b.x, b.y - b.h / 2 + 8); ctx.lineTo(b.x, b.y + b.h / 2 - 8);
    ctx.stroke();
  }
}

function drawVents(ctx, arena, time) {
  for (const v of arena.vents) {
    // Grate.
    ctx.fillStyle = '#3d3d3d';
    ctx.beginPath(); ctx.arc(v.x, v.y, v.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#181818'; ctx.lineWidth = 4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(v.x - 30, v.y + i * 12); ctx.lineTo(v.x + 30, v.y + i * 12); ctx.stroke();
    }
    if (v.state === 'warn') {
      const pulse = 0.5 + 0.5 * Math.sin(time * 22);
      ctx.strokeStyle = `rgba(255,80,40,${0.5 + pulse * 0.5})`; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(v.x, v.y, v.r + 8 + pulse * 6, 0, Math.PI * 2); ctx.stroke();
      text(ctx, '!', v.x, v.y - v.r - 16, 26, '#ff5030');
    }
    if (v.state === 'blast') {
      const a = 0.55 + 0.15 * Math.sin(time * 30);
      ctx.fillStyle = `rgba(240,240,235,${a})`;
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 + time * 2;
        ellipse(ctx, v.x + Math.cos(ang) * 18, v.y + Math.sin(ang) * 18 - 10, 26, 30);
      }
      ellipse(ctx, v.x, v.y - 12, 30, 34);
      ctx.fillStyle = 'rgba(255,120,60,0.5)';
      ellipse(ctx, v.x, v.y, v.r - 6, v.r - 10);
    }
  }
}

// --- actors -----------------------------------------------------------------
function drawTurkey(ctx, t, time) {
  const bob = Math.sin(t.waddle) * 2;
  const blink = t.invulnT > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(t.x, t.y);
  if (blink) ctx.globalAlpha = 0.45;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, 0, 16, 20, 7);
  // Tail feathers fanning behind.
  ctx.save(); ctx.rotate(t.face + Math.PI);
  for (let i = -2; i <= 2; i++) {
    ctx.save(); ctx.rotate(i * 0.32);
    ctx.fillStyle = i === 0 ? '#8a4b1f' : '#a05a24';
    ellipse(ctx, -26, 0, 16, 6);
    ctx.restore();
  }
  ctx.restore();
  // Body.
  ctx.fillStyle = '#8a5a2b';
  ellipse(ctx, 0, bob * 0.4, 20, 17);
  ctx.fillStyle = '#a06a32';
  ellipse(ctx, 2, bob * 0.4 + 2, 15, 12);
  // Wing.
  ctx.fillStyle = '#6e451f';
  ellipse(ctx, -3, bob * 0.4 + 3, 10, 7);
  // Head + beak, facing the run direction.
  const hx = Math.cos(t.face) * 14, hy = Math.sin(t.face) * 14 + bob * 0.4 - 4;
  ctx.fillStyle = '#c98d5f';
  ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath();
  ctx.moveTo(hx + Math.cos(t.face) * 8, hy + Math.sin(t.face) * 8);
  ctx.lineTo(hx + Math.cos(t.face) * 18, hy + Math.sin(t.face) * 18 + 3);
  ctx.lineTo(hx + Math.cos(t.face) * 18, hy + Math.sin(t.face) * 18 - 3);
  ctx.closePath(); ctx.fill();
  // Wattle.
  ctx.fillStyle = '#d23b2e';
  ellipse(ctx, hx + Math.cos(t.face) * 8, hy + Math.sin(t.face) * 8 + 7, 3, 5);
  // Eye.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(hx + Math.cos(t.face) * 3 - 2, hy - 3, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Dash cooldown ring.
  if (t.dashCd > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 27, -Math.PI / 2, -Math.PI / 2 + (1 - t.dashCd / 1.15) * Math.PI * 2);
    ctx.stroke();
  }
}

function drawFarmer(ctx, f, time) {
  ctx.save(); ctx.translate(f.x, f.y);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ellipse(ctx, 0, 20, 24, 8);
  // Overalls.
  ctx.fillStyle = '#2f5d8a'; rr(ctx, -16, -6, 32, 34, 8); ctx.fill();
  // Shirt.
  ctx.fillStyle = '#c94f3d'; rr(ctx, -18, -22, 36, 22, 8); ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#e8b98a'; ctx.beginPath(); ctx.arc(0, -28, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c33c';
  ellipse(ctx, 0, -34, 20, 5);
  ctx.beginPath(); ctx.arc(0, -36, 11, Math.PI, 0); ctx.fill();
  // Beard.
  ctx.fillStyle = '#f0e0c0'; ellipse(ctx, 0, -20, 8, 5);
  // Net: raised and flashing while sweeping.
  const sweeping = f.sweeping > 0;
  const ang = sweeping ? f.sweepAngle + Math.sin(time * 30) * 0.4 : -0.9;
  ctx.save(); ctx.rotate(ang);
  ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(52, 0); ctx.stroke();
  ctx.strokeStyle = sweeping ? '#ff5030' : '#d8d8d8'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(62, 0, 15, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    ctx.moveTo(62 - 12 + i * 12, -12); ctx.lineTo(62 - 12 + i * 12, 12);
    ctx.moveTo(50, -12 + i * 12); ctx.lineTo(74, -12 + i * 12);
  }
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  if (sweeping) {
    ctx.strokeStyle = 'rgba(255,80,48,0.75)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r + 74, f.sweepAngle - 0.9, f.sweepAngle + 0.9); ctx.stroke();
  }
}

function drawDog(ctx, dog, time) {
  ctx.save(); ctx.translate(dog.x, dog.y);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ellipse(ctx, 0, 14, 20, 6);
  const charging = dog.state === 'charge';
  const aiming = dog.state === 'aim';
  const ang = aiming || charging ? Math.atan2(dog.ay, dog.ax) : Math.sin(time * 1.5) * 0.3;
  ctx.rotate(ang);
  const stretch = charging ? 1.25 : aiming ? 0.82 : 1;
  ctx.scale(stretch, 1);
  // Body, head, ears, tail.
  ctx.fillStyle = '#7a4a21'; ellipse(ctx, 0, 0, 22, 12);
  ctx.fillStyle = '#8a5a2b'; ctx.beginPath(); ctx.arc(20, -2, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d3a1a';
  ctx.beginPath(); ctx.moveTo(16, -10); ctx.lineTo(20, -20); ctx.lineTo(24, -10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c1c0d'; ellipse(ctx, 29, 0, 5, 4);
  ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-20, 0); ctx.quadraticCurveTo(-32, -10 - (charging ? 4 : 0), -30, -16); ctx.stroke();
  // Legs (blur when charging).
  ctx.strokeStyle = '#5d3a1a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  const run = charging ? Math.sin(time * 26) * 6 : Math.sin(time * 6) * 2;
  ctx.beginPath();
  ctx.moveTo(-10, 8); ctx.lineTo(-12 + run, 15);
  ctx.moveTo(10, 8); ctx.lineTo(12 - run, 15);
  ctx.stroke();
  ctx.restore();
  if (aiming) {
    // Warning line: the charge path, so the player can juke.
    ctx.save();
    ctx.strokeStyle = 'rgba(255,60,40,0.65)'; ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(dog.x, dog.y);
    ctx.lineTo(dog.x + dog.ax * 320, dog.y + dog.ay * 320); ctx.stroke();
    ctx.restore();
    text(ctx, '!', dog.x, dog.y - 34, 26, '#ff3c28');
  }
  if (dog.state === 'rest') text(ctx, 'Zzz', dog.x, dog.y - 30, 18, '#fff');
}

function drawKnives(ctx, knives) {
  for (const k of knives) {
    ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.rot);
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -5); ctx.lineTo(-14, 0); ctx.lineTo(-8, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a2c14'; rr(ctx, -26, -4, 12, 8, 3); ctx.fill();
    ctx.restore();
  }
}

function drawPickups(ctx, pickups, time) {
  for (const s of pickups.sacks) {
    const bobY = Math.sin(s.bob) * 3;
    ctx.save(); ctx.translate(s.x, s.y + bobY);
    ctx.fillStyle = '#b98a3e'; rr(ctx, -13, -11, 26, 22, 6); ctx.fill();
    ctx.strokeStyle = '#8a6428'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.stroke();
    ctx.fillStyle = '#e8c33c';
    for (let i = -1; i <= 1; i++) ellipse(ctx, i * 7, -4, 2.5, 4);
    ctx.restore();
  }
  const c = pickups.corn;
  if (c) {
    const pulse = 1 + 0.12 * Math.sin(time * 6);
    ctx.save(); ctx.translate(c.x, c.y); ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(255,215,80,0.35)';
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd94d'; ellipse(ctx, 0, 0, 9, 16);
    ctx.fillStyle = '#3d7a2e';
    ctx.beginPath(); ctx.moveTo(-9, -8); ctx.lineTo(-20, -20); ctx.lineTo(-4, -14); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, -8); ctx.lineTo(20, -20); ctx.lineTo(4, -14); ctx.closePath(); ctx.fill();
    ctx.restore();
    text(ctx, '+500', c.x, c.y - 34, 15, '#ffd94d');
  }
}

// --- HUD ----------------------------------------------------------------------
function drawHUD(ctx, world) {
  const g = world;
  ctx.fillStyle = 'rgba(20,12,6,0.72)'; rr(ctx, 14, 12, 300, 92, 12); ctx.fill();
  text(ctx, `SCORE  ${g.score}`, 30, 36, 24, '#ffe9b0', 'left', 800);
  text(ctx, `WAVE ${g.wave} / 5    FEED ${g.feed}`, 30, 66, 17, '#ffb347', 'left', 700);
  // Lives as hearts.
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 30, y = 92;
    ctx.fillStyle = i < g.lives ? '#e8452e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.bezierCurveTo(x - 9, y - 3, x - 5, y - 10, x, y - 4);
    ctx.bezierCurveTo(x + 5, y - 10, x + 9, y - 3, x, y + 6);
    ctx.fill();
  }
  // Wave timer bar.
  ctx.fillStyle = 'rgba(20,12,6,0.72)'; rr(ctx, W - 314, 12, 300, 52, 12); ctx.fill();
  const frac = Math.max(0, g.waveTimeLeft / g.waveDuration);
  ctx.fillStyle = '#3d7a2e'; rr(ctx, W - 300, 26, 272 * frac, 12, 6); ctx.fill();
  text(ctx, `WAVE ENDS IN ${Math.ceil(Math.max(0, g.waveTimeLeft))}s`, W - 164, 52, 14, '#ffe9b0');
  // Dash hint / mute.
  text(ctx, 'WASD / arrows — move    SPACE / click — dash    M — mute', W / 2, H - 18, 14, 'rgba(255,233,176,0.75)');
  // Floating score popups.
  for (const p of g.popups) {
    ctx.globalAlpha = Math.max(0, p.ttl);
    text(ctx, p.label, p.x, p.y, 20, '#ffe9b0', 'center', 800);
    ctx.globalAlpha = 1;
  }
  if (world.banner) {
    ctx.fillStyle = 'rgba(20,12,6,0.55)'; ctx.fillRect(0, H / 2 - 52, W, 104);
    text(ctx, world.banner, W / 2, H / 2, 44, '#ffd94d', 'center', 900);
  }
}

// --- screens ------------------------------------------------------------------
function panel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(20,12,6,0.78)';
  rr(ctx, W / 2 - 330, H / 2 - 190, 660, 380, 18); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 3;
  rr(ctx, W / 2 - 330, H / 2 - 190, 660, 380, 18); ctx.stroke();
  text(ctx, title, W / 2, H / 2 - 140, 46, accent, 'center', 900);
  lines.forEach((ln, i) => text(ctx, ln[0], W / 2, H / 2 - 76 + i * 34, ln[1] || 20, ln[2] || '#f7ead0', 'center', ln[3] || 600));
}

export function render(ctx, world) {
  const time = world.time;
  drawGround(ctx, world);
  drawCookhouse(ctx, world.arena);
  drawBales(ctx, world.arena);
  drawVents(ctx, world.arena, time);
  drawPickups(ctx, world.pickups, time);
  drawKnives(ctx, world.hazards.knives);
  drawDog(ctx, world.hazards.dog, time);
  drawFarmer(ctx, world.hazards.farmer, time);
  if (world.phase === 'play' || world.phase === 'clear' || world.phase === 'over' || world.phase === 'win') {
    drawTurkey(ctx, world.turkey, time);
  }
  if (world.phase === 'play' || world.phase === 'clear') drawHUD(ctx, world);

  if (world.phase === 'title') {
    ctx.fillStyle = 'rgba(20,12,6,0.45)'; ctx.fillRect(0, 0, W, H);
    // Demo turkey running from the farmer on the title screen.
    drawTurkey(ctx, world.turkey, time);
    drawFarmer(ctx, world.hazards.farmer, time);
    text(ctx, 'FEATHER FURY', W / 2, 150, 84, '#ffd94d', 'center', 900);
    text(ctx, 'A TURKEY ESCAPE ARENA', W / 2, 212, 26, '#ffb347', 'center', 800);
    text(ctx, 'Thanksgiving is coming. The farmer wants you for dinner.', W / 2, 258, 20, CREAM);
    text(ctx, 'Dodge his net, outrun the farm dog, mind the oven steam', W / 2, 288, 20, CREAM);
    text(ctx, 'and the knives from the cookhouse. Grab feed. Survive 5 waves.', W / 2, 318, 20, CREAM);
    ctx.fillStyle = world.blinkOn ? '#ffd94d' : '#f7ead0';
    ctx.font = '800 26px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PRESS ENTER OR CLICK TO PLAY', W / 2, 420);
    text(ctx, 'WASD / arrows to run  •  SPACE / click to dash  •  M to mute  •  A to watch autopilot', W / 2, 470, 16, 'rgba(247,234,208,0.8)');
    text(ctx, '3 lives  •  feed sacks +100  •  golden corn +500  •  escape after wave 5', W / 2, 500, 16, 'rgba(247,234,208,0.8)');
  }
  if (world.phase === 'clear') {
    panel(ctx, `WAVE ${world.wave} CLEAR!`, [
      [`Bonus +${world.lastBonus}  •  Score ${world.score}`, 22, '#ffd94d', 800],
      ['The farmer sharpens his knives… next wave is faster.', 18, CREAM],
      ['Get ready — wave ' + (world.wave + 1) + ' starts soon.', 18, CREAM],
    ], '#7ac74f');
  }
  if (world.phase === 'over') {
    panel(ctx, 'CAUGHT!', [
      [`The farmer got you on wave ${world.wave}.`, 22, CREAM],
      [`Final score ${world.score}  •  Feed collected ${world.feedTotal}`, 20, '#ffd94d', 700],
      ['Thanksgiving dinner is served… unless you try again.', 18, CREAM],
      ['Press R or click to run again', 20, '#7ac74f', 800],
    ], '#e8452e');
  }
  if (world.phase === 'win') {
    panel(ctx, 'ESCAPED!', [
      ['Five waves survived — you flew the coop for good!', 22, CREAM],
      [`Final score ${world.score}  •  Feed collected ${world.feedTotal}`, 20, '#ffd94d', 700],
      ['The turkey lives to gobble another day.', 18, CREAM],
      ['Press R or click to play again', 20, '#7ac74f', 800],
    ], '#7ac74f');
  }
  if (world.phase === 'auto') {
    drawHUD(ctx, world);
    ctx.fillStyle = 'rgba(20,12,6,0.55)'; ctx.fillRect(0, 12, W, 34);
    text(ctx, 'AUTOPILOT — press any key to take over', W / 2, 30, 18, '#ffd94d', 'center', 800);
  }
}
