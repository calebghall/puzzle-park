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
- **Copy debug details** button (top panel). Copies one puzzle, no history, so nothing repeats across pastes: a header line plus one fenced JSON block (`schema` 2, raw values plus a few ratios). Keys:
  - `build`, `lexicon` (word count), `playId` (random per session, tells two plays of one puzzle apart), `at`.
  - `puzzle`: `label`, `mode` (daily / custom), `requestedDifficulty` and `closestUsed` (custom only), `boardSize`, `difficulty`, `rawRating`, `rating` (`depth`, `friction`, `access`), `startTiles`, `lockedTiles`, `lockedWords`.
  - `M`, `lineSolverBest`, `rebuildBest`, `master`, `analysisMs`, `masterOver2_5M`, `masterOverLine`, `bronzeRule`, `medalTargets`.
  - `play`: `timer`, `secs`, `activeSecs` (gaps between actions, each capped at 30 s), `firstMoveAtSecs`, `resumed` (board restored from saved progress, so counters may be partial), `moves`, `undos`, `redos`, `resets`, `checks`, `undoDepth`, `pinnedTiles`, `liveScore`, `legalBoardsVisited`, `firstLegalAtSecs`, `legalTrace` (`[secs, score]` per new legal board, at most 60), peak fields, `secsToMedal` (first time each tier was reached), final fields, `submitted`, `submitAtSecs`, `boardTilesMoved`, `boardTilesPlaced`, `rackTilesLeft`.
  - `validation` (words the lexicon rejected on the board now, disconnected / lone / unassigned counts), `rejectedWords` (see below), `scoringWords` (current board, tentative if not legal), `peakScoringWords`, `startRack`, `startBoard`, `currentBoard`, `peakBoard`, `boardKey`, `device` (`type` touch / mouse, `os`, `browser`, `w`, `h`, `dpr`), `note`.
- `rejectedWords`: `[{word, checks, onBoardNow}]`. A word is added only when Check is pressed with it on the board (`checks` counts the presses), or when the debug text is made with it on the board (`checks` 0 if never checked). Use it to find lexicon gaps.
- The session numbers live in the page variable `SESS`, reset on every puzzle load. They are also kept in the saved daily progress (`jumble-gym-progress`) so a resumed puzzle keeps its counts; nothing else is stored and there is no log.
- Code to delete later: `DEBUG_TOOLS`, `BUILD`, `SESS`, `newSess`, `cleanSess`, `touch`, `checkLog`, `devInfo`, `track` (and its call in `render`), `secs`, `gridRows`, `rackText`, `debugObj`, `debugText`, `copyDebug`, the `api.req` line in `go` in `js/common.js`, `rb` in `analyze` and `lexSize` in the core, the `SESS` updates in `load`, `push` and the Submit handler, the `debug` button entry and its `onclick`. `BUILD` repeats `VERSION` from `sw.js`; keep them in step while the tools exist.

## What to ask testers for
After finishing, or after giving up, press **Copy debug details** and paste the text. Useful reading:
- **peakLegalScore / M** against the Bronze target (2.5 x M): shows where real players stall. If many stall below 2.5, lower `BRONZE_K`; if nearly all clear Bronze, raise it.
- **boardTilesMoved** against startTiles: tells whether a player really rebuilt or only added rack tiles.
- **finalScore / M and finalMedal** by board size and difficulty: shows whether Walk and Jog boards need different multipliers.
- Compare `lineSolverBest` and `master` with the player's score to see how often players pass the solvers.

## Re-measuring (Node)
`node tests/jumble-core.test.js` (about 4 s with `--quick`). The scripts used for the analysis (daily puzzles for two years, ratio of rebuild to line solver, medal ladders) are not kept in the repo; each calls `makePuzzle`, `withLocks`, `analyze` and `thresholds` per day with the seed `dayNumber * 13 + hash % 9973` used by `PZ.boot`.

## Player samples and the anchor solver (2026-12-22)

| Daily | Master then | Player scores | Notes |
|---|---|---|---|
| 2026-12-21 (old word list) | 168 | 117 (Silver) | 2:42, first legal board at 156 s |
| 2026-12-22 | 133 | 175, 188, 212 | two blanks in the rack |

The 212 (verified against the scorer): DETOXING 140, OX 24, DAG 18, GRAPE 13, REARS 10, NO 3, NO 2, AA 2; 8:04, first legal board at 227 s (177 points).
Neither earlier solver came close, so `anchorSolve` was added: Master for that daily is now 243. The medal formula has not been recalibrated against these higher Masters.

