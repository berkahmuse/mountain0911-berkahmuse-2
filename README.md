# Ember Pass — When the Mountain Calls

![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)
![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/berkahmuse/mountain0911-berkahmuse-2/rank.svg)
![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/berkahmuse/mountain0911-berkahmuse-2/reward.svg)

Entry for the make.fun bounty [When the Mountain Calls: The ASCII Roguelike](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890).

An original desktop-browser ASCII roguelike. A seeded volcanic pass of nine
connected regions holds one `@` adventurer and exactly one quest per seed:
recover the Ember Relic, break the Ash Curse, or drive out the Crown Beast.
A true clue names the quest region and where the gear waits. Ember Boots make
lava a road; rope and pitons cross the chasm and its half-cut bridge. Every
foe telegraphs its next attack in red, so an ordinary encounter is a real
choice: step off the line, shove the foe into lava, brace for half damage, or
blast it back from a steam vent. Finishing the quest changes the pass — cracks
flood with lava, the bridge drops, hounds wake — and you must walk home
through it. Death ends the run and reports the outcome.

## Play

Open `game/index.html` in a desktop browser (offline, no network), or serve it:

```
node serve.ts   # http://localhost:8912
```

Move with arrows/WASD, `.` waits, Space braces, Shift+move shoves, `G` blasts
from a steam vent, `Q` drinks a flask, `R` restarts the seed, `N` rolls a new
mountain. Add `?seed=ember-97` for a fixed pass.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `dossier.json` with the vendored make.fun game library:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Art: original ASCII glyphs drawn in code by the maker; no external asset pack used.
