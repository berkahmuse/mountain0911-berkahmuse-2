// Rendering: the ASCII map plus a side panel that names the seed, region,
// quest, true clue, gear and the tactical choice on offer right now.
import { W, H, REGION_NAMES, regionOf } from './world.js';
import { FOE_TYPES } from './foes.js';

const GLYPH_CLASS = {
  '#': 'wall', '.': 'floor', ',': 'crack', '~': 'lava', v: 'chasm', '=': 'bridge',
  g: 'vent', '<': 'gate', b: 'gear', r: 'gear', '*': 'goal', '&': 'goal',
  '+': 'flask', '@': 'hero', h: 'foe', a: 'foe', B: 'brute', M: 'brute',
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function renderMap(state) {
  const tele = new Set();
  for (const f of state.foes) if (f.tele) for (const t of f.tele) tele.add(t.x + ',' + t.y);
  const foeAt = new Map(state.foes.map((f) => [f.x + ',' + f.y, f]));
  let html = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let ch = state.world.grid[y][x];
      const foe = foeAt.get(x + ',' + y);
      if (foe) ch = foe.kind;
      if (x === state.player.x && y === state.player.y) ch = '@';
      const danger = tele.has(x + ',' + y) ? ' danger' : '';
      const band = (Math.floor(x / 19) + Math.floor(y / 9)) % 2 ? ' band' : '';
      html += `<span class="${GLYPH_CLASS[ch] || 'floor'}${band}${danger}">${esc(ch)}</span>`;
    }
    html += '\n';
  }
  return html;
}

function choiceLine(state) {
  const hot = state.foes.find((f) => f.tele);
  if (state.over) return state.over.win ? 'The pass lets you go. Press R to run it again.' : 'Death ends the run. Press R to try the seed again.';
  if (hot) {
    const t = FOE_TYPES[hot.kind];
    return `CHOICE: ${t.name} ${t.verb} next turn. Step off red, Shift+move to shove it, Space to brace (half damage), or G on a vent g to blast it back.`;
  }
  if (state.changed) return 'RETURN: lava flooded the cracks, the bridge fell. Rope crosses v, boots cross ~. Reach the gate < in Region 1.';
  return 'Bump a foe to strike (2 dmg). Shift+move shoves it 2 tiles: lava ~ and chasm v kill. Red tiles are next turn\u2019s attack.';
}

export function renderPanel(state) {
  const region = regionOf(state.player.x, state.player.y);
  const p = state.player;
  const hearts = '#'.repeat(Math.max(0, p.hp)) + '-'.repeat(Math.max(0, p.maxHp - p.hp));
  const gear = (has, label) => `${has ? '[x]' : '[ ]'} ${label}`;
  return `
  <h1>EMBER PASS</h1>
  <p class="sub">When the Mountain Calls: an ASCII roguelike</p>
  <p>Seed <b>${esc(state.seed)}</b> &middot; Turn ${state.turn}<br>
  Region <b>${region}/9 ${REGION_NAMES[region - 1]}</b></p>
  <p class="quest">QUEST: ${state.world.quest.title}${state.objectiveDone ? ' — DONE, get home' : ''}<br>
  <span class="clue">${state.world.quest.clue}</span></p>
  <p>HP [${hearts}] ${p.hp}/${p.maxHp} &middot; Flasks + x${p.flasks} (Q heals 6)</p>
  <p>${gear(p.boots, 'Ember Boots — walk lava ~ safely')}<br>
  ${gear(p.rope, 'Rope &amp; pitons — cross chasm v and bridge =')}</p>
  <p class="choice">${choiceLine(state)}</p>
  <p class="log">${state.log.slice(-3).map(esc).join('<br>')}</p>
  <p class="keys">Move: arrows / WASD &middot; . wait &middot; Space brace<br>
  Shift+move shove &middot; G vent blast &middot; Q flask &middot; R restart &middot; N new seed</p>
  <p class="legend">@ you &middot; h hound &middot; a archer &middot; B brute<br>
  ~ lava &middot; v chasm &middot; = rope bridge &middot; g steam vent<br>
  b boots &middot; r rope &middot; &lt; home gate &middot; red = telegraphed hit</p>
  <p class="credits">Art: original ASCII glyphs drawn in code by the maker; no external asset pack used.</p>`;
}

export function renderOutcome(state) {
  if (!state.over) return '';
  const o = state.over;
  return `<div class="outcome"><h2>${o.win ? 'YOU CAME HOME' : 'THE MOUNTAIN KEEPS YOU'}</h2>
  <p>${esc(o.text)}</p>
  <p>Seed ${esc(state.seed)} &middot; Quest: ${state.world.quest.title}<br>
  Turns ${state.turn} &middot; Foes felled ${state.kills} &middot; HP left ${Math.max(0, state.player.hp)}/${state.player.maxHp}<br>
  Gear: ${state.player.boots ? 'Ember Boots ' : ''}${state.player.rope ? 'Rope & pitons' : ''}${!state.player.boots && !state.player.rope ? 'none' : ''}</p>
  <p>Press R to run this seed again, N for a new mountain.</p></div>`;
}
