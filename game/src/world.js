// World generation: nine connected regions of a volcanic pass, one quest,
// gear that gates the lava and the chasm, and a pass that changes on return.
import { makeRng } from './rng.js';

export const W = 57;
export const H = 27;
export const REGION_NAMES = [
  'Gate Ashes', 'Boot Hollow', 'Cinder Steps',
  'Steam Terraces', 'Rope Shrine', 'Lava Ford',
  'Basalt Teeth', 'Howling Shelf', 'Ember Crown',
];
const QUESTS = [
  { kind: 'relic', title: 'Recover the Ember Relic', mark: '*',
    clue: 'True clue: the relic glows in Region 9. Boots wait in R2, rope in R5.' },
  { kind: 'curse', title: 'Break the Ash Curse', mark: '&',
    clue: 'True clue: the curse shrine stands in Region 9. Boots in R2, rope in R5.' },
  { kind: 'beast', title: 'Drive out the Crown Beast', mark: 'M',
    clue: 'True clue: the beast dens in Region 9. Boots in R2, rope in R5.' },
];

export const regionOf = (x, y) =>
  Math.min(2, Math.floor(y / 9)) * 3 + Math.min(2, Math.floor(x / 19)) + 1;
export const centerOf = (region) => ({
  x: ((region - 1) % 3) * 19 + 9,
  y: Math.floor((region - 1) / 3) * 9 + 4,
});

export function buildWorld(seedText) {
  const rng = makeRng(seedText);
  const quest = QUESTS[rng.int(0, 2)];
  const grid = Array.from({ length: H }, () => Array(W).fill('#'));
  const set = (x, y, ch) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1) grid[y][x] = ch; };

  // Carve one irregular chamber per region.
  for (let r = 1; r <= 9; r++) {
    const c = centerOf(r);
    const hw = rng.int(6, 8), hh = rng.int(2, 3);
    for (let y = c.y - hh; y <= c.y + hh; y++)
      for (let x = c.x - hw; x <= c.x + hw; x++)
        if (!(Math.abs(x - c.x) === hw && Math.abs(y - c.y) === hh && rng.chance(0.7)))
          set(x, y, rng.chance(0.12) ? ',' : '.');
  }
  // Connect the regions in a snake so all nine are reachable on foot.
  const snake = [1, 2, 3, 6, 5, 4, 7, 8, 9];
  for (let i = 0; i < snake.length - 1; i++) {
    let { x, y } = centerOf(snake[i]);
    const end = centerOf(snake[i + 1]);
    while (x !== end.x) { set(x, y, '.'); x += Math.sign(end.x - x); }
    while (y !== end.y) { set(x, y, '.'); y += Math.sign(end.y - y); }
    set(x, y, '.');
  }
  // Steam vents and decorative cracks (cracks become lava on the return).
  for (let i = 0; i < 7; i++) {
    const c = centerOf(rng.int(1, 9));
    set(c.x + rng.int(-5, 5), c.y + rng.int(-2, 2), 'g');
  }
  // Gear gates: a lava ford before Region 6, a chasm before Region 9.
  const ford = centerOf(6), chasm = centerOf(9);
  for (let y = ford.y - 3; y <= ford.y + 3; y++) set(ford.x - 6, y, '~');
  set(ford.x - 6, ford.y, '~');
  for (let y = chasm.y - 3; y <= chasm.y + 3; y++) set(chasm.x - 6, y, 'v');
  set(chasm.x - 6, chasm.y, '=');
  // A lava pool in the Crown and one in the Ford for shoving foes into.
  for (const r of [6, 9]) {
    const c = centerOf(r);
    set(c.x + 4, c.y - 2, '~'); set(c.x + 5, c.y - 2, '~'); set(c.x + 4, c.y - 1, '~');
  }
  const start = centerOf(1);
  set(start.x - 4, start.y, '<');
  const bootsAt = centerOf(2), ropeAt = centerOf(5), goalAt = centerOf(9);
  set(bootsAt.x, bootsAt.y - 2, 'b');
  set(ropeAt.x, ropeAt.y - 2, 'r');
  set(goalAt.x + 2, goalAt.y, quest.mark);
  set(centerOf(4).x, centerOf(4).y + 2, '+');
  set(centerOf(7).x, centerOf(7).y + 2, '+');
  return { grid, quest, start, goalAt, rng };
}

// The return journey: cracks flood with lava, the bridge drops, ash falls.
export function changePass(world) {
  let flooded = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (world.grid[y][x] === ',') { world.grid[y][x] = '~'; flooded++; }
      if (world.grid[y][x] === '=') world.grid[y][x] = 'v';
    }
  return flooded;
}
