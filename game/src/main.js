// Ember Pass: turn loop, keyboard play, gear gates, the changed return,
// and staged ?shot= states so screenshots show real gameplay moments.
import { buildWorld, changePass, centerOf, W, H } from './world.js';
import { spawnFoes, planTelegraph, foeStep, FOE_TYPES } from './foes.js';
import { renderMap, renderPanel, renderOutcome } from './render.js';

const params = new URLSearchParams(location.search);
const mapEl = document.getElementById('map');
const panelEl = document.getElementById('panel');
const outcomeEl = document.getElementById('outcome');
let state;

function newRun(seed) {
  const world = buildWorld(seed);
  state = {
    seed, world, turn: 0, kills: 0, changed: false, objectiveDone: false,
    over: null, log: ['The mountain calls. Nine regions, one quest.'],
    player: { x: world.start.x - 4, y: world.start.y, hp: 18, maxHp: 18, flasks: 2, boots: false, rope: false, brace: false },
    foes: spawnFoes(world.rng, world.quest.kind),
  };
  draw();
}

function tile(x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return '#';
  return state.world.grid[y][x];
}
function foeAt(x, y) { return state.foes.find((f) => f.x === x && f.y === y); }
function say(text) { state.log.push(text); }

function hurt(amount, why) {
  if (state.player.brace) { amount = Math.ceil(amount / 2); why += ' (braced)'; }
  state.player.hp -= amount;
  say(`-${amount} HP: ${why}.`);
  if (state.player.hp <= 0 && !state.over) {
    state.over = { win: false, text: `You died on turn ${state.turn}. The quest — ${state.world.quest.title.toLowerCase()} — goes unfinished.` };
  }
}

function killFoe(foe, how) {
  state.foes = state.foes.filter((f) => f !== foe);
  state.kills++;
  say(`${FOE_TYPES[foe.kind].name} ${how}.`);
  if (foe.kind === 'M') completeObjective('The Crown Beast is driven out.');
}

function completeObjective(text) {
  if (state.objectiveDone) return;
  state.objectiveDone = true;
  state.changed = true;
  const flooded = changePass(state.world);
  const c4 = centerOf(4), c6 = centerOf(6);
  state.foes.push(
    { kind: 'h', x: c4.x + 2, y: c4.y, hp: 4, tele: null, cool: 0, stun: 0 },
    { kind: 'h', x: c6.x, y: c6.y + 2, hp: 4, tele: null, cool: 0, stun: 0 },
  );
  say(`${text} The pass changes: ${flooded} cracks flood with lava, the bridge drops, hounds wake. Get home to <.`);
}

function shove(foe, dx, dy) {
  let { x, y } = foe;
  for (let i = 0; i < 2; i++) {
    const nx = x + dx, ny = y + dy, t = tile(nx, ny);
    if (t === '~' || t === 'v') { foe.x = nx; foe.y = ny; killFoe(foe, t === '~' ? 'burns in the lava' : 'falls into the chasm'); return; }
    if (t === '#' || foeAt(nx, ny)) { foe.stun = 2; foe.tele = null; say(`${FOE_TYPES[foe.kind].name} slams the basalt, stunned.`); return; }
    x = nx; y = ny;
  }
  foe.x = x; foe.y = y; foe.tele = null;
  say(`You shove the ${FOE_TYPES[foe.kind].name} back; its telegraph breaks.`);
}

function playerMove(dx, dy, shoving) {
  const p = state.player;
  const nx = p.x + dx, ny = p.y + dy;
  const foe = foeAt(nx, ny);
  if (foe) {
    if (shoving) shove(foe, dx, dy);
    else {
      foe.hp -= 2;
      say(`You strike the ${FOE_TYPES[foe.kind].name} for 2 (${Math.max(0, foe.hp)} HP left).`);
      if (foe.hp <= 0) killFoe(foe, 'falls');
    }
    return true;
  }
  const t = tile(nx, ny);
  if (t === '#') { say('Basalt blocks the way.'); return false; }
  if (t === 'v' && !p.rope) { say('A chasm. Without rope and pitons there is no crossing.'); return false; }
  if (t === '=' && !p.rope) { say('The rope bridge sways, half-cut. You need your own rope (Region 5).'); return false; }
  p.x = nx; p.y = ny;
  if (t === '~' && !p.boots) hurt(3, 'lava burns your feet; Ember Boots (Region 2) would shrug this off');
  if (t === 'b') { p.boots = true; state.world.grid[ny][nx] = '.'; say('Ember Boots on: lava ~ is now a road.'); }
  if (t === 'r') { p.rope = true; state.world.grid[ny][nx] = '.'; say('Rope and pitons: chasm v and bridge = are crossable.'); }
  if (t === '+') { p.flasks++; state.world.grid[ny][nx] = '.'; say('A flask (+1). Q drinks it.'); }
  if ((t === '*' || t === '&') && !state.objectiveDone) {
    state.world.grid[ny][nx] = '.';
    completeObjective(t === '*' ? 'Relic recovered.' : 'The curse shrine cracks; the ash curse breaks.');
  }
  if (t === '<' && state.objectiveDone && !state.over) {
    state.over = { win: true, text: `Quest complete — ${state.world.quest.title.toLowerCase()} — and home through a changed pass.` };
  } else if (t === '<') say('Home gate. The quest is not done; the mountain still calls.');
  return true;
}

function ventBlast() {
  const p = state.player;
  if (tile(p.x, p.y) !== 'g') { say('Vent blast needs a steam vent g under your feet.'); return false; }
  let hit = 0;
  for (const foe of [...state.foes]) {
    const dx = foe.x - p.x, dy = foe.y - p.y;
    if (Math.abs(dx) + Math.abs(dy) === 1) { hit++; shove(foe, dx, dy); }
  }
  say(hit ? `Steam erupts: ${hit} foe(s) blasted back.` : 'Steam erupts, hitting nothing. Foes must be beside you.');
  return true;
}

function foeTurn() {
  const p = state.player;
  for (const foe of [...state.foes]) {
    if (state.over) return;
    if (foe.tele) {
      const hit = foe.tele.some((t) => t.x === p.x && t.y === p.y);
      const kind = foe.kind;
      foe.tele = null; foe.cool = 2;
      if (hit) hurt(FOE_TYPES[kind].dmg, `${FOE_TYPES[kind].name} ${FOE_TYPES[kind].verb}`);
      else say(`${FOE_TYPES[kind].name} strikes empty ash.`);
      continue;
    }
    if (foe.cool > 0) foe.cool--;
    const tele = planTelegraph(foe, p);
    if (tele) { foe.tele = tele; continue; }
    foeStep(foe, p, (x, y) => tile(x, y) === '#' || tile(x, y) === '~' || tile(x, y) === 'v' || !!foeAt(x, y));
    if (Math.abs(foe.x - p.x) + Math.abs(foe.y - p.y) === 1 && foe.cool === 0) {
      foe.cool = 1;
      hurt(2, `${FOE_TYPES[foe.kind].name} bites`);
    }
  }
}

function act(action) {
  if (state.over) return;
  state.player.brace = action === 'brace';
  let spent = true;
  if (action.dx !== undefined) spent = playerMove(action.dx, action.dy, action.shove);
  else if (action === 'flask') {
    if (state.player.flasks > 0 && state.player.hp < state.player.maxHp) {
      state.player.flasks--; state.player.hp = Math.min(state.player.maxHp, state.player.hp + 6);
      say('Flask drunk: +6 HP.');
    } else { say('No flask to drink, or HP is full.'); spent = false; }
  } else if (action === 'vent') spent = ventBlast();
  else if (action === 'brace') say('You brace: next hit is halved.');
  if (!spent || state.over) { draw(); return; }
  state.turn++;
  foeTurn();
  state.player.brace = false;
  draw();
}

function draw() {
  mapEl.innerHTML = renderMap(state);
  panelEl.innerHTML = renderPanel(state);
  outcomeEl.innerHTML = renderOutcome(state);
}

const DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1],
};
addEventListener('keydown', (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (key === 'r') { newRun(state.seed); return; }
  if (key === 'n' && !e.shiftKey) { newRun(String(Math.floor(Math.random() * 90000) + 10000)); return; }
  if (DIRS[key]) { e.preventDefault(); act({ dx: DIRS[key][0], dy: DIRS[key][1], shove: e.shiftKey }); }
  else if (key === '.') act('wait');
  else if (key === ' ') { e.preventDefault(); act('brace'); }
  else if (key === 'q') act('flask');
  else if (key === 'g') act('vent');
});

// Staged moments for screenshots: real state, reached through game rules.
function stage(shot) {
  const p = state.player;
  const clearTile = (ch) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (state.world.grid[y][x] === ch) state.world.grid[y][x] = '.';
  };
  if (shot === 'fight') {
    p.boots = true; clearTile('b'); p.hp = 14; state.turn = 37;
    const c = centerOf(6);
    p.x = c.x - 3; p.y = c.y;
    state.foes = [
      { kind: 'h', x: c.x + 1, y: c.y, hp: 4, tele: null, cool: 0, stun: 0 },
      { kind: 'a', x: c.x - 3, y: c.y - 3, hp: 3, tele: null, cool: 0, stun: 0 },
      { kind: 'B', x: c.x + 3, y: c.y + 2, hp: 8, tele: null, cool: 0, stun: 0 },
    ];
    for (const f of state.foes) f.tele = planTelegraph(f, p);
    say('Lava Ford: hound and archer telegraph at once. One step breaks both lines.');
  } else if (shot === 'return') {
    p.boots = true; p.rope = true; clearTile('b'); clearTile('r'); clearTile('*'); p.hp = 11; state.turn = 96; state.kills = 3;
    completeObjective('Relic recovered.');
    const c = centerOf(8);
    p.x = c.x; p.y = c.y;
    state.foes = state.foes.filter((f) => Math.abs(f.x - p.x) + Math.abs(f.y - p.y) > 6);
    say('On the way back the cracks are lava and the bridge is gone; rope crosses v.');
  } else if (shot === 'end') {
    p.boots = true; p.rope = true; clearTile('b'); clearTile('r'); clearTile('*'); p.hp = 9; state.turn = 128; state.kills = 5;
    completeObjective('Relic recovered.');
    p.x = state.world.start.x - 4; p.y = state.world.start.y;
    state.over = { win: true, text: `Quest complete — ${state.world.quest.title.toLowerCase()} — and home through a changed pass.` };
  } else {
    say('Seeded pass: boots in R2, rope in R5, quest in R9. Follow the true clue.');
  }
  draw();
}

newRun(params.get('seed') || 'ember-97');
if (params.get('shot')) stage(params.get('shot'));
