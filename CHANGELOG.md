# Changelog

## [Unreleased]

### Added
- Jumble Gym (test puzzle, `jumble-gym.html`, tag `JUMBLE`): a solitaire Scrabble board with Rummikub-style remelding. Rebuild a valid
  15×15 board with a 7-tile rack under the Scrabble multiplier rules (a bonus square counts only under a rack or moved tile), then
  Submit for a Bronze, Silver, Gold or Master medal measured against a built-in solver. Early, Mid and Late Game boards, live
  validation, tile pinning, undo/redo, hints and puzzle codes. New files `js/jumble-core.js` and `js/jumble-dict.js`.
- Jumble Gym: two smaller boards, Quick 9×9 (10-16 starting tiles) and Travel 11×11 (16-26), with scaled bonus-square layouts, offered
  under New puzzle (the daily stays full size). Puzzle codes for the three original levels are unchanged.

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
