# Changelog

## [0.12.1] - 2027-01-01

### Changed
- Jumble Gym shows the score details above the saved score and saved boards. Build pp-v1.4.105.

## [0.12.0] - 2027-01-01

### Changed
- Jumble Gym saves a medal board by itself whenever it beats the saved score, and play goes on. Submit is replaced by Finish, which stops the clock; Keep improving returns to the best board. Puzzles opened by code keep their best score too.

### Added
- Jumble Gym saved boards: reload the best board, and keep up to three save slots, legal or not. Build pp-v1.4.104.

## [0.11.0] - 2027-01-01

### Added
- A Calendar button at the bottom of the hub replaces its date field. It shows how many puzzles were solved each day and opens any day up to today.

### Fixed
- The date field on game pages starts at yesterday, so the Android picker no longer opens in January 2000. Build pp-v1.4.103.

## [0.10.4] - 2026-12-31

### Fixed
- On an earlier day, the hub's Share and Print buttons name that day, and Print opens that day's set. The date line shows the date alone.
- A puzzle solved on its own day now still shows as solved on later days. Each solved day is kept in one small record; the last same-day solve per game is carried over. Build pp-v1.4.102.

## [0.10.3] - 2026-12-31

### Fixed
- Picking an earlier day now waits for Go (or Enter), so typing or scrolling a date no longer reloads the page partway through.
- "All puzzles" on a game page returns to the day being played, not today, so earlier solves stay in view. The link names that day, and the hub has a Back to today button at the top.
- A game page left open, or brought back with Back, no longer overwrites results saved since it loaded; the hub reloads when brought back. Build pp-v1.4.101.

## [0.10.2] - 2026-12-26

- Walkthrough slides now use the games' own art, moved to the shared `js/art.js`; added the `slides.html` preview. Game art unchanged. Build pp-v1.4.100.
- Added game walkthroughs and blocked double-tap zoom on boards. Build pp-v1.4.94.

## [0.10.1] - 2026-12-26

### Changed
- Wildlife X-ing: every Burrows and Doves board on Walk and Jog now has a pair of stumps with two animals on their track, and on about two in three of
  them another animal has to go through. Existing Burrows and Doves Walk and Jog codes give different puzzles. The
  Burrows daily now draws Stroll, Walk or Jog evenly. On Doves Walk and Jog, about two boards in three need a dove to go through a burrow; on the rest
  an animal has to, and a dove can only at the cost of extra moves. Faster solver. Build pp-v1.4.92.
- Wildlife X-ing: burrow pairs are now straight or turning, marked on the board, for mounds and stumps alike. With straight mounds the fox leaves by the
  right edge on another row. All Burrows and Doves codes, Stroll included, give different puzzles; Classic is unchanged.

## [0.10.0] - 2026-12-24

### Added
- Wildlife X-ing, a test puzzle listed under Test puzzles: a 6×6 sliding-block puzzle with blocky woodland animals. It has three modes. Classic is standard
  sliding-block rules with fixed rocks. Burrows adds paired one-mouth burrows on the board squares, which carry an animal across and can turn it. Doves has
  burrows and two linked turtle doves that move relative to the way each faces; a burrow can turn one and change the link. Some Burrows and Doves boards have a second burrow pair. Puzzles are built in the browser from the
  seed, with XING codes, Stroll / Walk / Jog by fewest moves, Check (moves to the exit) and Hint. It is not in the daily set, the
  hub or the print page. Build pp-v1.4.88.

## [0.9.4] - 2026-12-22

### Added
- Jumble Gym: a submitted daily can be tried again with **Try again**, starting from your best board. Your highest score is kept. Other games keep first-take results. Build pp-v1.4.87.

## [0.9.3] - 2026-12-22

### Changed
- Jumble Gym medal targets are much higher: a third solver looks for a long high-scoring word first and builds the board around it. In a 102-puzzle sample Master rose by a median of 42%. Boards, racks and codes are unchanged. Targets are now worked out in the background. Build pp-v1.4.85.
- Jumble Gym: a blank tile in the rack is now a solid yellow tile instead of a faint outline. Build pp-v1.4.86.

### Fixed
- Jumble Gym: the solver could turn a blank it had already placed into a real letter and count its points.

## [0.9.2] - 2026-12-21

### Changed
- Jumble Gym was paused while its word list was cleaned up, and is back with the new list. Build pp-v1.4.84.
- Jumble Gym lexicon rebuilt from Re-Enable and SCOWL v2 without vulgar or offensive words, fetched at pinned commits. The hardcoded word filter and the copied raw lists are removed. All earlier Jumble Gym codes and dailies now give different puzzles.

## [0.9.1] - 2026-12-19

### Changed
- Jumble Gym debug JSON is schema 2: validation reasons, rejected words (logged only on Check or when the text is made with them on the board), rating components, rebuild score and gap ratios, undo / redo / reset / check counts, active time, legal-board trace, time to each medal, submit time, parsed device, play id and lexicon size. Build pp-v1.4.81.
- Jumble Gym lexicon: 877 reviewed words from SCOWL 60 that ENABLE lacks (techs, blogs, emoji, selfie, online, webcam, ...) are now valid. Only the validator and solvers use them, so puzzle codes are unchanged; some medal targets move.

### Fixed
- Jumble Gym: nine-letter words are now valid. The lexicon stopped at 8 letters although the board is 9 wide, so a full row or column such as BETRAYERS was rejected (the 2026-12-19 daily). All 24,873 nine-letter ENABLE words are in the validator tier only; board generation, codes and dailies are unchanged, but the solvers can now use them, so some medal targets rise (the 2026-12-19 daily's Master was 128; that board alone scores 183).
- Jumble Gym: a tile counts as unmoved when the start board had the same letter on that square, whatever tile it is. Swapping a rack I for the board's own I no longer switches the square's bonus on (JUMBLE-2J-37LF25 scored 149 with the board's I and 157 with a rack I in the same place). The page's live/unmoved tile colouring uses the same rule (`J.isLive`). The solvers score by the same rule, so about a third of sampled medal targets move by a few points.

## [0.9.0] - 2026-12-17

### Added
- Print several of one game: the print page now has three modes. Daily set (as before), Several of one game (pick a game, a level or
  all levels mixed, a difficulty and 1 to 24 puzzles; New set draws fresh random puzzles, and each card carries its own code) and
  From puzzle codes (paste any number of codes, from any games, one per line). Page size, Toner saver and Print rules apply to all three.
  The puzzle codes of a finished batch are listed under the Print button so the same set can be printed again.
- Every puzzle page has a Print button in the top bar (the puzzle on screen, blank, one per page) and a Print several of this game link
  under New puzzle that opens the print page on that game and level. Links of the form `print.html?game=path&level=1&diff=1&n=8` and
  `print.html?code=CODE1,CODE2` work too.
- Copy score: the win banner of every game now has a Copy score button. It copies the game, the puzzle (daily date or puzzle code),
  level, difficulty, time, hints and checks, plus a link that opens that exact puzzle, for a daily, an earlier day or a random puzzle.
  A solved daily keeps the button when it reopens on its saved result. The hub's Share today's score button is unchanged.

## [0.8.0] - 2026-12-15

### Added
- Unfinished daily puzzles are now saved. Leave a daily part way (close the tab, reload, follow a link, or lose the page on a phone)
  and it comes back as you left it, with the board, notes, clock, hints and checks, behind a Resume button. Start over discards it.
  This covers today's puzzle and earlier days, in every game including Jumble Gym and Lilypad Landing. Undo history is not kept,
  and a day left unfinished is forgotten after 14 days. The puzzle hub shows these as In progress with the time so far.

### Changed
- Spelling is now American throughout: the Pigeon Plotter level is Centers, and the center star, squares and rules text match. Your
  best time for that 9×9 level carries over.
- Lilypad Landing's saved data is now included in Delete saved data.
- Lilypad Landing has all-new artwork: shaded lilypads with veins and a pink water lily on the goal, lumpy mossy rocks, leafy cattail
  clumps, side-view ducks with a stern brow, a glossy tadpole with bulging eyes that turns to face its heading, and a new win scene: the tadpole
  tucks under the goal pad, then a splash throws a frog onto it. The win banner waits for the scene to finish (no scene or
  delay with reduced motion). Sprites sit on the water with soft shadows and ripples in both day and night modes,
  and the pond is drawn at twice the resolution so it stays sharp on every screen. Puzzles and codes are unchanged.

## [0.7.0] - 2026-12-15

### Added
- Campsite Control: a balance puzzle with three icons: a campfire, an evergreen tree and a canteen. Every row and column holds the
  same number of each, an = between two squares means the same icon, and an arrow points from the winner to the loser (the canteen
  douses the fire, the fire burns the tree, the tree soaks up the water). Two sizes: Campsite (6×6, two of each) and Campground
  (9×9, three of each, where no more than two of the same icon may sit side by side). Hints explain the counting, clue or
  whole-line reasoning behind each square, and notes let you pencil in what a square could be.
- Review: a solved daily puzzle now has a Review button beside the Next button. It replays the same puzzle with no clock, so you can
  try it again without changing your result.

### Changed
- Your first solve of a day's puzzle now sets that day's time, hints and checks, and replaying it never replaces them. This applies
  to earlier days too, which used to keep your better result.
- Opening a daily puzzle you have already solved shows your saved result right away, over the blurred board, with Review and Next.
- Lanterns now has the same start screen, saved results and Review as the other games. Its Auto-mark setting and your best times
  carry over.
- Lanterns: today's daily puzzle is different from before, and so are earlier-day links. Lanterns puzzle codes you saved still open
  the same puzzles.
- Every game page now takes its names, rules and subtitles from one shared place, so wording and game names stay consistent across
  the hub, print page and games. Nothing you see changes.

## [0.6.1] - 2026-12-13

### Added
- Jumble Gym (a test puzzle, with its own page under Test puzzles): a solitaire Scrabble board with Rummikub-style remelding.
  Rebuild a valid board using a 7-tile rack under Scrabble bonus-square rules (a bonus square counts only under a tile from your rack
  or one you moved), then Submit for a Bronze, Silver, Gold or Master medal. Early, Mid and Late Game boards (8-12, 14-20 and 22-30
  starting tiles on a 9×9 board), live word checking, tile pinning, undo and redo, hints and puzzle codes.
- Jumble Gym: locked words on Mid and Late Game. One word is fixed in place on Mid and two on Late, and a locked tile shows a padlock.
  The same puzzle always locks the same words.
- Jumble Gym: a Live score option (on by default) that puts a points badge on each scoring word and shows your score so far, even
  before the board is fully legal. Tiles cut off from the main group are listed separately.
- Jumble Gym: board size (Early, Mid, Late Game) and Difficulty (Stroll, Walk, Jog) are now separate settings, each with a "?"
  explanation.
- Jumble Gym: the word list is now the public-domain ENABLE list (about 80,000 words of 3-8 letters plus the two-letter words),
  while starting boards use only its more common words so they stay readable.

### Changed
- Jumble Gym: medal targets are now fairer across boards, with even steps between them. Master is the best score either of the two built-in
  solvers found (you can beat it), Bronze scales with the tiles on the board and in your rack, and Silver and Gold sit between Bronze
  and Master at equal steps.
- Jumble Gym: there is no Hint button, Check no longer counts against you, and the 50-point bingo bonus is gone.
- Jumble Gym's daily is Early Game on Thursday and Saturday, the park's heaviest days, and Late Game on Sunday.
- Jumble Gym codes from earlier test builds no longer open the same puzzles.

### Fixed
- Jumble Gym: the board keeps equal rows and columns, so a row can no longer shrink on some Android phones.

## [0.6.0] - 2026-12-10

### Added
- Flower Patch: circled-number clues (a number with no shape or orientation; any rectangle fits), with a growing share on harder
  puzzles (none on Stroll, about 20% on Walk, 45% on Jog). Every puzzle includes at least one, and four new "Numbers" levels
  (5×5 to 8×8) use only circled numbers. Flower Patch codes and dailies change.
- A "This week" panel on every game page: the weekly level and difficulty plan for Pigeon Plotter, Squirrel Tricks, Pollinator
  Parade and Lilypad Landing, and the fixed daily setting for the other games.
- Pollinator Parade Jog puzzles can now need a deeper "what if" step: try a digit in a hex with two candidates and follow up to two
  forced moves until something contradicts, including a flower bed that can no longer be pollinated.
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
- Updated Pigeon Plotter’s daily rotation to move Shaded to Saturday and Centers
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
