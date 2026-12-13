# Ironvigil — Hold the Pass

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/lucky25muse/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/lucky25muse/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

An entry for the [make.fun](https://make.fun) bounty *Make the best turn-based tactics game*.

A turn-based tactics skirmish that runs entirely in the browser (a `game/` folder of plain HTML, CSS
and ES modules, no libraries, no network). You command a three-soldier squad — a **Vanguard**, a
**Ranger** and a **Warden** — holding a narrow pass against a squad of Brutes, Archers and a Captain.

## How to play

- **Click a soldier** to select it. Blue tiles show where it can move; red tiles mark foes it can
  strike; green tiles mark allies the Warden can mend.
- **Move** (once per soldier per turn) onto any reachable tile, then **strike** a foe in range — or
  strike without moving.
- **Cover matters:** a soldier standing on a gabion-wall tile takes 2 less damage from every hit.
  Rocks and water block movement; use the choke in the middle of the map to fight one foe at a time.
- The **Ranger** hits at range 3 but is fragile; the **Vanguard** has the armour to hold the line; the
  **Warden** heals an adjacent ally instead of attacking.
- **End Turn** (or press `E`) hands the phase to the enemy. Win by routing every foe; lose if your
  whole squad falls.

Keys: `Space`/`Enter` begin or restart, `1`/`2`/`3` select a soldier, `E` end turn, `Esc` deselect.

## Run it locally

```
node serve.ts            # serves game/ on http://localhost:8080
```

Then open http://localhost:8080. `main.ts` is the entry the grader runs: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

## Layout

- `game/index.html` — the page; `game/src/` — `config`, `random`, `battle` (simulation),
  `render` (canvas drawing), `input`, `shots` (deterministic screenshot scenes), `main` (boot/loop).
- `screenshots/` — four captures: the title, a mid-battle with move range shown, a vanguard strike,
  and the victory screen.
- `vendor/makefun-game.ts` — the shared dossier builder.

A `?seed=N` query fixes the battlefield deterministically; `?shot=cover|battle|strike|victory` stages
a screenshot scene.
