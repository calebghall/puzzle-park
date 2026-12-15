# Changelog

## [0.7.0] - 2026-12-14

### Changed
- Each game's display name and fixed win-banner heading now live in `js/game-content.js` (`name`, `winTitle`) instead of being repeated in `common.js`, `index.html`, `print.html` and every page. Names and banners are unchanged.
- Lanterns now runs on the shared page like every other game (shared clock, start veil, win banner, saved daily results and Review). Auto-mark is stored under `lanterns-opts`, and existing best times are carried over.
- Campsite Control: the canteen icon has a shorter lid, a taller body and a tether loop that returns to the cap.
- Daily puzzles: the first solve of a day sets its time, hints and checks, and a later solve never replaces it (earlier days too, which used to keep the better result). Reopening a solved daily shows its saved result banner over the blurred board, with a new Review button beside Next: Review replays the same puzzle with no clock and no record.
- Changes to Lanterns code means that daily puzzle differ from before. Other codes continue to match.
- Jumble Gym: Bronze is now 2.5 times the material value (face value of the unlocked board tiles plus the rack), never above the line solver's best or 60% of Master, so it follows the rack instead of the solver and drops by about 15-25% on average (Mid Game most). The New puzzle panel labels the size picker "Board size" and both it and Difficulty have a "?" explanation (new opt-in `levelLabel`, `levelTip`, `diffTip` in `boot`). Temporary: a Copy debug details button for calibrating the medals; see `docs/jumble-gym-medals.md`. It copies one puzzle as a JSON block (peak legal score and medal, legal boards visited, time to first legal board, start, current and peak boards) and stores nothing.
- Jumble Gym: Live score is on by default (button now Hide live score), the Hint button is gone, Check no longer counts toward the checks total, locked tiles show a single-colour padlock instead of the pin dot, and the weekly plan is Sun Late, Mon Mid, Tue Mid, Wed Mid, Thu Early, Fri Mid, Sat Early (Late Game moved off Thursday, one of the park's heaviest days). Shared `boot` gained `cfg.noHint` and `cfg.freeCheck`.
- Jumble Gym medals: Master is the best score either solver found (players can beat it), Bronze is the line solver's own best capped at 60% of Master, and Silver and Gold sit between them at equal ratios, so each step up is the same factor on every board.

### Fixed
- Jumble Gym: Silver is now the geometric mean of Bronze and Gold instead of 75% of the line solver's best, so the medal ladder no longer jumps from Silver to Gold (for example 144 then 306); each step is about the same ratio.
- Jumble Gym: the board uses fixed equal grid rows and columns (`minmax(0,1fr)`, square board), so a row can no longer shrink on Android.

### Added
- Campsite Control (`campsite-control.html`, tag `CAMPSITE`): a balance puzzle with three icons, a fire, an evergreen tree and a water canteen. Every row and column holds the same number of each, `=` clues join matching neighbours, and arrows point from the winner to the loser (the canteen douses the fire, the fire burns the tree, the tree soaks up the water). Two sizes: Campsite (6×6, two of each) and Campground (9×9, three of each, where no three of the same icon may sit side by side; on 6×6 the counts already forbid it, so the rule is not shown there). Stroll, Walk and Jog come from the hint walk; hints name the counting, clue or whole-line reasoning behind each square. Daily plan Sun..Sat: Campground Walk, Campsite Walk, Campground Stroll, Campsite Jog, Campsite Stroll, Campground Walk, Campsite Stroll. New `js/campsite-control-core.js` and `tests/campsite-control-core.test.js`.
- Jumble Gym: locked words on Mid and Late Game, always on (no toggle). One word is fixed in place on Mid and two on Late, the first through the centre star, chosen from the board so the same puzzle always locks the same words. Locked tiles cannot be moved, swapped or unpinned, keep their bonus squares off, and the medal targets are measured with them in place, which also narrows the gap between the line solver and the full-rebuild solver. Locked tiles show a padlock at the top-left and no bonus label.
- Jumble Gym: optional Live score button (remembered in `jumble-gym-opts`). It puts a points badge on the last tile of each scoring word (a second one at the bottom-left when across and down words end on the same tile) and shows a tentative score in the panel; tiles cut off from the main group are not counted in the total (their words still get a lighter badge) and are listed separately with their letter values.
- Jumble Gym: a tentative score (dimmed, with the scoring words so far) shows while the board is not yet legal; medals and Submit still need a legal board.
- Jumble Gym: the lexicon is now ENABLE (public domain, 3-8 letters, about 80,000 words) plus the two-letter list, used by the validator and both solvers; starting boards are generated only from the ENABLE words that are also in SCOWL 60 (about 40,000), so they stay readable. Rating bands for Mid and Late Game re-measured; earlier Jumble Gym codes no longer match. Source list `data/ENABLE-enable1.txt`; `js/jumble-dict.js` now defines `JG_DICT` (common) and `JG_DICT_X` (rest), built by `data/build-jumble-dict.py`.
- Jumble Gym (test puzzle, `jumble-gym.html`, tag `JUMBLE`): a solitaire Scrabble board with Rummikub-style remelding. Rebuild a valid
  15×15 board with a 7-tile rack under the Scrabble multiplier rules (a bonus square counts only under a rack or moved tile), then
  Submit for a Bronze, Silver, Gold or Master medal measured against a built-in solver. Early, Mid and Late Game boards, live
  validation, tile pinning, undo/redo, hints and puzzle codes. New files `js/jumble-core.js` and `js/jumble-dict.js`.
- Jumble Gym: two smaller boards, Quick 9×9 (10-16 starting tiles) and Travel 11×11 (16-26), with scaled bonus-square layouts, offered
  under New puzzle (the daily stays full size).
- Jumble Gym: the solver behind the medals now also lifts tiles off the board and re-places them (about 30-50% higher reference scores), so medal targets are harder than in the first version. Hints can ask for a tile to move from another word.
- Jumble Gym: Gold and Master are now measured against a second solver that tears the whole board down and rebuilds it with every tile live; Bronze and Silver stay with the line-by-line solver. Puzzle codes for the three original levels are unchanged.
- Jumble Gym: now a 9×9-only puzzle (Early / Mid / Late Game = 8-12 / 14-20 / 22-30 starting tiles) and the 50-point bingo bonus is removed. The 11×11 and 15×15 layouts stay in the code, unused. Puzzle codes from earlier test builds no longer match.

## [0.6.0] - 2026-12-10

### Added
- Flower Patch: circled-number clues (a number with no shape or orientation; any rectangle fits), with a growing share on harder
  puzzles (none on Stroll, about 20% on Walk, 45% on Jog). Every puzzle includes at least one, and four new "Numbers" levels
  (5×5 to 8×8) use only circled numbers. Flower Patch codes and dailies change.
- A "This week" panel on every game page: the weekly level and difficulty plan for Pigeon Plotter, Squirrel Tricks, Pollinator
  Parade and Lilypad Landing, and the fixed daily setting for the other games.
- Pollinator Parade tier 6 (deep forcing): tries a digit in a two-candidate hex and follows at most two forced moves, which may
  include flower-bed eliminations, looking for a contradiction (including a bed that can no longer be pollinated). Jog only.
- Reworked printing: choose a daily date or puzzle code, select one or four cards per Letter page, two per landscape Letter page, or four 3 × 4.25 in mini cards. Rules are optional and default off; toner-saver styling is available.
- Squirrel Tricks printouts now include a remaining-card bank, excluding starter cards and including Buck or Doe when used.

### Changed
- Pollinator Parade difficulty now comes from each puzzle's hint walk: Stroll needs some flower-bed reasoning, Walk needs more,
  and Jog needs at least one tier 5-6 hint. Dailies use that plan and follow weekday ratings (Sun..Sat: Walk, Walk, Jog,
  Stroll, Jog, Stroll, Walk), mirroring Pigeon Plotter's schedule. Every Pollinator Parade code and daily changes.
- Pollinator Parade is promoted to the main Puzzle Park hub and print menu; the hub and next-puzzle flow now put it before Squirrel Tricks and Lanterns.
- Pollinator Parade flower-bed goals now rotate from a varied pool, starting numbers cannot already meet a bed goal, and
  multiple beds must matter to hints. Codes and dailies change.
- Pollinator Parade notes can now be added even when a line already contains that digit, remain visible until a digit is placed
  on that line, and survive undo and redo.
- Pollinator Parade no longer shows invalid-digit counts or placement counts, and does not mark line conflicts while playing.
  Red marks for line conflicts and digits that differ from the answer now appear only after Check, count as a check that found
  mistakes, and clear on the next board change.
- Asking again for a hint already given on the same puzzle (for example after an undo) is free: only its first request adds to the hint count.
- Pollinator Parade board selection now highlights flower-bed trails instead of same-digit hexes or sight-line hexes. The
  selected bed shows progress (green when met, dashed amber when not), while the other trails dim. Tapping outside a hex clears
  the selection, notes are preserved, and a remembered "Row guides" setting controls the dotted lines. Board and side-card bed
  icons are larger.
- Pollinator Parade printouts now size the board to its actual hex bounds so edge hexes are not clipped, and arrange bed clues for easier reading.
- Improved printable card legends and layout, including labeled boat lengths for Pond Boats and a Puzzle Park source link.

## [0.5.0] - 2026-12-08

### Added
- Added a footer link to browse Puzzle Park’s changelog.

### Changed
- Rebalanced the weekly daily-puzzle schedule across Pigeon Plotter, Squirrel
  Tricks, Pollinator Parade, and Lilypad Landing to cap daily combined difficulty
  load and prevent back-to-back Jog days.
- Updated Pigeon Plotter’s daily rotation to move Shaded to Saturday and Centres
  to Monday, removed Diagonal variants from the weekly schedule (keeping them in
  the new-puzzle picker), and enforced target daily difficulty ratings.
- Refined Pigeon Plotter hints to restrict what-if chains to Jog puzzles with
  explicit step-by-step explanations, and removed unexplainable overlap and
  pattern hints.


## [0.4.0] - 2026-12-07

### Added

- Added Pollinator Parade and Lilypad Landing puzzle prototypes and a page for
  trying them.
- Added generation and validation tests for Lilypad Landing mechanics.

### Changed

- Improved Pollinator Parade generation and solvability.

## [0.3.0] - 2026-12-07

### Added

- Added Squirrel Tricks, including daily puzzles.
- Added Pigeon Plotter generator, solver, hint, and integrity tests, plus a
  daily-build benchmark.

### Changed

- Improved Pigeon Plotter generation, hints, and visuals.
- Refined Pond Boats hints and visuals, and added URL deep links to random
  games.
- Clarified game instructions and refined Squirrel Tricks visuals and controls.

## [0.2.0] - 2026-12-04

### Added

- Added day mode across the hub and game pages.
- Added install guidance for browsers that do not report install availability.
- Added a check counter and updated privacy and acknowledgements information.

### Changed

- Improved installable/offline app behavior and visual polish, including win
  animations.
- Improved Word Garden word selection with dictionary checks.

## [0.1.0] - 2026-12-03

### Added

- Added the initial Puzzle Park site snapshot.
