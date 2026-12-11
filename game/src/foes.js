// Foes with telegraphed attacks: every ordinary encounter is a choice —
// step off the red tiles, shove the foe, brace, or spend a vent blast.
import { centerOf } from './world.js';

export const FOE_TYPES = {
  h: { name: 'Cinder Hound', hp: 4, dmg: 4, verb: 'lunges along the red line' },
  a: { name: 'Ash Archer', hp: 3, dmg: 3, verb: 'shoots along the red line' },
  B: { name: 'Basalt Brute', hp: 8, dmg: 5, verb: 'slams the red 3x3' },
  M: { name: 'Crown Beast', hp: 12, dmg: 5, verb: 'slams the red 3x3' },
};

export function spawnFoes(rng, questKind) {
  const foes = [];
  const plan = [[2, 'h'], [3, 'a'], [4, 'h'], [5, 'B'], [6, 'a'], [7, 'h'], [8, 'B'], [8, 'a']];
  for (const [region, kind] of plan) {
    const c = centerOf(region);
    foes.push({
      kind, x: c.x + rng.int(-3, 3), y: c.y + rng.int(-1, 1),
      hp: FOE_TYPES[kind].hp, tele: null, cool: 0, stun: 0,
    });
  }
  if (questKind === 'beast') {
    const c = centerOf(9);
    foes.push({ kind: 'M', x: c.x + 2, y: c.y, hp: 12, tele: null, cool: 0, stun: 0 });
  }
  return foes;
}

const aligned = (f, p) => f.x === p.x || f.y === p.y;
const dist = (f, p) => Math.abs(f.x - p.x) + Math.abs(f.y - p.y);

function lineTiles(f, p) {
  const tiles = [];
  const dx = Math.sign(p.x - f.x), dy = Math.sign(p.y - f.y);
  let x = f.x, y = f.y;
  for (let i = 0; i < 6; i++) {
    x += dx; y += dy;
    tiles.push({ x, y });
    if (x === p.x && y === p.y) break;
  }
  return tiles;
}

// Decide a foe's telegraph for next turn, or null if it should just move.
export function planTelegraph(foe, player) {
  if (foe.cool > 0 || foe.stun > 0) return null;
  if ((foe.kind === 'h' || foe.kind === 'a') && aligned(foe, player) && dist(foe, player) >= 2 && dist(foe, player) <= 6)
    return lineTiles(foe, player);
  if ((foe.kind === 'B' || foe.kind === 'M') && dist(foe, player) <= 2) {
    const tiles = [];
    for (let y = player.y - 1; y <= player.y + 1; y++)
      for (let x = player.x - 1; x <= player.x + 1; x++) tiles.push({ x, y });
    return tiles;
  }
  return null;
}

export function foeStep(foe, player, blocked) {
  if (foe.stun > 0) { foe.stun--; return; }
  if (dist(foe, player) > 8 || dist(foe, player) <= 1) return;
  const dx = Math.sign(player.x - foe.x), dy = Math.sign(player.y - foe.y);
  const tries = Math.abs(player.x - foe.x) > Math.abs(player.y - foe.y)
    ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
  for (const [mx, my] of tries)
    if ((mx || my) && !blocked(foe.x + mx, foe.y + my)) { foe.x += mx; foe.y += my; return; }
}
