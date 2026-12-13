# Jumble Gym: medal targets and the debug tools

Not loaded by any page and not in `SHELL` in `sw.js`; do not publish it. Written for whoever tunes the medals next.

## Two settings, two meanings
- **Board size** (Early / Mid / Late Game): how many tiles start on the board (8-12 / 14-20 / 22-30) and how many words are locked (0 / 1 / 2). The weekly plan (`WEEK` in `jumble-gym.html`) picks it for the daily.
- **Difficulty** (Stroll / Walk / Jog): a rating measured on the generated board, not requested. `metrics().raw` = 4 x intersection depth + 0.5 x rack friction + 0.35 x bonus-square distance, cut by `BANDS` per board size, so each size has its own easier, middle and harder third. The two settings overlap: about a quarter of random Early boards rate harder than a random Mid board.
- Both are explained to players by the "?" buttons beside Board size and Difficulty in the New puzzle panel (`cfg.levelTip`, `cfg.diffTip`, shared code in `js/common.js`: `cfg.levelLabel`, `cfg.levelTip`, `cfg.diffTip`).

## How the medal targets are calculated
Per puzzle, with locks already in place (`js/jumble-core.js`, `analyze` and `thresholds`):
- `low` = best score of the line solver (`solve`, beam search over one-line rewrites).
- `high` = the better of `low` and the rebuild solver (`rebuild`, ten greedy full rebuilds that reuse every unlocked tile).
- `M` = face value of every **unlocked** board tile plus the 7 rack tiles, blanks 0 (`material`). Bonus squares are ignored on purpose: tiles move, so where they start predicts little (tested: it correlated worse with the best score).
- **Master** = `high`. A player can beat it.
- **Bronze** = `min(2.5 x M, low, 60% of Master)`, rounded up. Constant `BRONZE_K = 2.5`.
- **Silver, Gold**: one and two thirds of the way from Bronze to Master on a log scale, so every step up is the same factor.

Why: Bronze used to follow the line solver (about 60% of Master), which came out at about 3.2 x M on Mid boards. Players reported rebuilding every unlocked tile and still missing Bronze. Anchoring Bronze to M makes it independent of solver luck and tracks the rack (a Z or X raises it, a rack of ones lowers it).

Evidence behind 2.5 (solver data, not player data):
- Solver scores run about 3 to 5 times M; the best score is 4.8 to 5.6 x M on average.
- The weakest of the rebuild's ten random restarts, each a legal board using every unlocked tile, scored about 2.5 (Early), 3.0 (Mid) and 3.7 (Late) x M, median over 100 puzzles. A hand reshuffle that is not optimised should land at or below that.
- The first tester scored 3.9 x M on a Mid board and felt Silver was right; at 2.5 x M that board is Silver too (targets 90 / 116 / 150 / 194).
- With locks on, the 730 daily puzzles from 2026-12-12 average Bronze 80 / 85 / 106 and Master 157 / 188 / 218 (Early / Mid / Late), step factor about 1.25 to 1.30.

2.5 is a first setting. Tune it from player data (below).

## Temporary debug tools (remove when calibrated)
In `jumble-gym.html`, controlled by `DEBUG_TOOLS` (set to `false` to hide everything):
- **Copy debug details** button (top panel). Copies plain text to the clipboard: build, puzzle code and label, board size and difficulty (with the raw rating), timer, undo steps, M and 2.5 x M, line solver best, Master, the four medal targets, the current score, medal and points / M, whether the board is legal, scoring words, unplayed rack tiles, how many board tiles moved, start rack, start board and current board (grids: uppercase letter, lowercase = locked, `.` empty, `?` blank), device and viewport, and the last 15 finished puzzles on that device.
- **Finished-puzzle log**: each Submit that wins appends one JSON line to `localStorage['jumble-gym-log']` (newest 40: time, puzzle, score, medal, M, line, high, targets, start tiles, locked tiles, rack). The key is in `legal.js` `KEYS`, so "Delete saved data" clears it.
- Code to delete later: `DEBUG_TOOLS`, `BUILD`, `LOGKEY`, `readLog`, `logRun`, `gridText`, `rackText`, `debugText`, `copyDebug`, the `logRun(med)` call in the Submit handler, the `debug` button entry and its `onclick`, and the `jumble-gym-log` entry in `legal.js`. `BUILD` repeats `VERSION` from `sw.js`; keep them in step while the tools exist.

## What to ask testers for
After finishing, or after giving up, press **Copy debug details** and paste the text. Useful reading:
- **points / M at the moment of giving up** against the Bronze target (2.5 x M): shows where real players stall. If many stall below 2.5, lower `BRONZE_K`; if nearly all clear Bronze, raise it.
- **board tiles moved** against start tiles: tells whether a player really rebuilt or only added rack tiles.
- **Medal and points / M of finished puzzles** by board size and difficulty: shows whether Walk and Jog boards need different multipliers.
- Compare `line` and `high` with the player's score to see how often players pass the solvers.

## Re-measuring (Node)
`node tests/jumble-core.test.js` (about 4 s with `--quick`). The scripts used for the analysis (daily puzzles for two years, ratio of rebuild to line solver, medal ladders) are not kept in the repo; each calls `makePuzzle`, `withLocks`, `analyze` and `thresholds` per day with the seed `dayNumber * 13 + hash % 9973` used by `PZ.boot`.
