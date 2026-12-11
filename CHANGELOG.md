# Changelog

## [0.6.0] - 2026-12-10

### Added
- Flower Patch: circled-number clues (a number with no shape or orientation; any rectangle fits). Their share rises with difficulty
  (none on Stroll, about 20% on Walk, 45% on Jog), and four new "Numbers" levels (5×5 to 8×8) use only circled numbers.
  Flower Patch codes and dailies change.
- Flower Patch puzzles now always include at least one circled-number clue.
- A "This week" panel on every game page: the weekly level and difficulty plan for Pigeon Plotter, Squirrel Tricks, Pollinator
  Parade and Lilypad Landing, and the fixed daily setting for the other games.
- Pollinator Parade tier 6 (deep forcing): tries a digit in a two-candidate hex and follows at most two forced moves, which may
  include flower-bed eliminations, looking for a contradiction (including a bed that can no longer be pollinated). Jog only.
- Reworked printing: choose a daily date or puzzle code, select one or four cards per Letter page, two per landscape Letter page, or four 3 × 4.25 in mini cards. Rules are optional and default off; toner-saver styling is available.
- Squirrel Tricks printouts now include a remaining-card bank, excluding starter cards and including Buck or Doe when used.

### Changed
- Pollinator Parade dailies are now built against the per-puzzle difficulty plan, with a difficulty for each weekday (Sun..Sat:
  Walk, Walk, Jog, Stroll, Jog, Stroll, Walk) that mirrors Pigeon Plotter's, so a hard day here is an easy day there and the reverse.
  Before, a daily took the first valid puzzle: 39% of the year's dailies had no flower-bed reasoning at all.
- Pollinator Parade is promoted to the main Puzzle Park hub and print menu; the hub and next-puzzle flow now put it before Squirrel Tricks and Lanterns.
- Pollinator Parade notes can be added even when a line already contains that digit; they remain visible until a digit is placed on that line, and undo/redo preserves them.
- Pollinator Parade flower-bed goals now rotate from a varied pool. Starting numbers cannot already meet a bed goal, and multiple beds must matter to hints. Codes and dailies change.
- Pollinator Parade: the "Hide invalid digits" toggle and the "N×" placement counts under the number buttons are gone, and a line
  conflict is no longer marked in red while playing. Red marks (line conflicts and digits that do not match the answer) now
  appear only after Check, count as a check that found mistakes, and clear on the next change to the board.
- Asking again for a hint already given on the same puzzle (for example after an undo) is free: only its first request adds to the hint count.
- Pollinator Parade board: selecting a hex no longer lights same-digit hexes or the sight-line hexes (the dotted guide lines stay);
  selecting a flower bed (hex or side card) shows its progress and highlights every trail touching it (green when it meets the rule,
  dashed amber when not, other trails dimmed); tapping the board outside any hex clears the selection; notes are no longer erased
  by placing or cycling digits (hidden under a digit, and hidden while a peer holds that digit, never deleted).
- Pollinator Parade: a "Row guides" checkbox hides the dotted row/column lines (remembered on the device); a selected flower bed
  shows no neighbor rings and instead rings every hex on a trail touching it (green once that trail meets the rule); board and
  side-card bed icons are larger.
- Pollinator Parade difficulty is now set per puzzle from its hint walk (`PLAN`): Stroll needs a little flower-bed reasoning,
  Walk more, Jog at least one tier 5-6 hint; every difficulty also needs tier 2-3 hints. Every Pollinator Parade code and daily changes.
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
