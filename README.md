# Ironvigil — Hold the Pass

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/lucky25muse/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/lucky25muse/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**A turn-based tactics skirmish in the browser.** Command a Vanguard, a Ranger and a Warden holding a
narrow pass against Brutes, Archers and a Captain. Move, strike, mend, and use cover to break the line.
Plain HTML/CSS/ES modules — no library, no network, no install.

**How a fight goes:** click a soldier → blue tiles show its move → click a red tile to strike (damage
hangs over the hit) → the Warden clicks a green ally to heal 8 → rout every foe to hold the pass.
Your squad: **Vanguard** 34 HP, ATK 11, holds the line; **Ranger** 26 HP, ATK 10, range 3, fragile;
**Warden** 28 HP, ATK 6, heals 8 instead of attacking. Position matters: **cover cuts 2 damage** from
every hit, rocks and water block movement, and the choke in the middle lets you fight one foe at a
time. Win by routing all three foes; lose if the squad falls.

## Play it

```
node serve.ts            # serves game/ on http://localhost:8080
```

Then open http://localhost:8080. Keys: `Space`/`Enter` begin or restart, `1`/`2`/`3` select a
soldier, `E` end turn, `Esc` deselect. A `?seed=N` query fixes the battlefield deterministically;
`?shot=advance|strike|heal|victory` stages one beat of the match for a screenshot.

## Screenshots

`screenshots/` holds four frames of one match, in order: `1-advance` (move range at the wall),
`2-strike` (a hit for 8, damage shown), `3-heal` (the Warden mending for 8), `4-victory` (the held
pass). They are captured from the live game over CDP, so the stills and the played game are the same
renderer.

## Layout

- `game/index.html` — the page; `game/src/` — `config` (tuning), `random` (seeded), `battle`
  (simulation), `render` (canvas), `input` (mouse/keys), `shots` (screenshot scenes), `main` (boot).
- `main.ts` — the entry the grader runs: copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the shared dossier builder.

An entry for the [make.fun](https://make.fun) bounty *Make the best turn-based tactics game*.