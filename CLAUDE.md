# CLAUDE.md

Puzzle Park: static HTML puzzle hub, published as a multi-file claude.ai artifact (index.html + `files` map).

## Layout
Pages and the files the browser needs at fixed addresses stay in the root; everything else is grouped by type. Paths below are relative to the root.
- Root: `index.html` hub, `print.html` print set, one page per game, `sw.js` and `manifest.webmanifest` (must stay in the root: their scope is the whole site), `README.md`, `CLAUDE.md`, `LICENSE`.
- `css/` — `common.css` (shared theme, purple night; Fraunces + Figtree) and `print.css`.
- `js/` — `common.js` (shared `PZ` API: seeded RNG, `boot(cfg)`, clock, start veil, hints, puzzle codes, difficulty, print cards), `legal.js` (Privacy and Acknowledgements dialogs, footer links, "Delete saved data"; add any new localStorage key to its `KEYS` list and update its text if data handling changes: fonts, storage, network calls), `pwa.js`, `wordgarden-dict.js`, and the Pigeon Plotter files below.
- `images/` — `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (regenerate the PNGs from `favicon.svg`). Every page links the favicons in its head.
- `data/` — source word lists (`words.txt`, `SCOWL-60-US.txt`). Not loaded by any page and not in `SHELL`; do not publish them.
- `tests/` — Node checks (`node tests/pigeon-core.test.js`).
- One page per game; `lanterns.html` has its own boot code and inline copies of the shared CSS.
- Every game uses its name everywhere: page file, game id (`cfg.key`), storage keys, code identifiers and CSS. Ids match the page file: `path`, `flower-patch`, `acorn-stash`, `word-garden`, `number-playground`, `water-works`, `pigeon-plotter`, `pond-boats`, `squirrel-tricks`, `lanterns`. Never use the old working names.
- Controls: undo / redo / clear are icon buttons in the top bar; Check and Hint sit in the top side panel. Check is free (`C.checked`), Hint adds to the hint count. Shortcuts: Cmd/Ctrl+Z, Cmd/Ctrl+Shift+Z or Ctrl+Y, H, C; arrows/Space per game via `cfg.keys`.
- PWA: `manifest.webmanifest`, `sw.js` (precaches the shell, stale-while-revalidate), `js/pwa.js` (registers the worker, syncs `theme-color` with day/night, footer "Install app" link). Every page links the manifest and loads `js/pwa.js` after `js/legal.js`. Add any new page or asset to `SHELL` in `sw.js` and bump `VERSION` on every release or installed copies stay stale.
- Win polish: Flower Patch gives each colour its own wildflower print (`SPECIES`, same order as `COLORS`) and a bloom/petal/butterfly scene (`garden()`); Lanterns plant each lantern on a lamp-post (`LAN`, `.won .lan` keyframes); Path walks footprints along the solved route (`footsteps()`). Both respect `prefers-reduced-motion`.
- Day mode: shared tokens live in `css/common.css` (`html.day`); each game page has its own `html.day` overrides, and the hub thumbnails use `--t-*` variables in `index.html`. Check every change in both modes.

## Pigeon Plotter daily (built in the browser, never shipped)
Daily puzzles are never pre-built or shipped: every one is computed in the player's browser from `(date, level, seed)`. Pigeon Plotter's takes about 0.05–0.8 s on a desktop (0.5–5 s before the solver was optimised) and several times that on a phone, so it is built once and saved:
- `js/pigeon-core.js` — generator, hints, rating, `LEVELS`, the weekly plan (`dayLevel`), `pack`/`unpack` and `VER`. No DOM, so it loads in a page, a Worker (`importScripts`) or Node. Its copies of `rng`, `shuffle`, `pick` and `nb` must stay identical to `common.js` (`tests/pigeon-core.test.js` checks `rng`). `VER` is a hash of the generator source and tables, so any edit to them invalidates saved dailies by itself; no manual bump.
- `js/pigeon-worker.js` — builds a day off the main thread. `js/pigeon-daily.js` — storage key `pigeon-plotter-daily` (newest 6 days, about 300 bytes each), worker handling, `ensure(day)` / `warm(days)`. It repeats the seed formula of `common.js` (`day*13 + hash(key)%9973`); the page refuses a saved or built puzzle if the two disagree.
- `index.html` builds today's (unless solved) and then tomorrow's after load. The game page uses `cfg.savedDaily` (`get` = saved copy, `build` = worker, else the old on-page build) and builds tomorrow's 1.5 s after load. `unpack` re-checks every group and clue against the saved answer and refuses a damaged copy.
- Changing the generator changes every Pigeon Plotter code and daily (as before); it now also rebuilds everyone's saved copies once.
- Speed work must not change any puzzle. `solveC`'s search order and node cap decide which clues are kept, and `pigeonStep`'s tiers decide the difficulty rating, so both are kept exactly: only the cost per node or step may change (bit sets for the counting rules, running counts in `solveC`, per-puzzle rule cache, bucket index in `group`). `tests/pigeon-core.test.js` holds golden hashes of seven dailies taken from the unoptimised code; compare any change against the previous version step by step (`pigeonStep` output for every board along a walk, `solveC` results including aborted searches) as well.
- Other games stay as they are: their dailies build in about 0.1 s, so a worker and cache would add code for no visible gain. Add `cfg.savedDaily` (and a core/worker pair) to another game only if its build time grows.
- A service worker cannot host the build: it cannot start Workers, and a multi-second synchronous build would block every fetch, navigation included. A build running in the hub stops if the player leaves the hub before it finishes; the game page then builds it itself in its own worker. (A `SharedWorker` could carry a build across pages; not used.)

## Conventions
- Difficulty words are Stroll / Walk / Jog only. Never use other difficulty labels.
- Game pages give `boot` `make(lvl,r,want)`, `rate(p)` (returns 0–2) and `use(p)`; `cfg.start` is the fallback.
- Puzzles must be reproducible from `(level, difficulty, seed)`; codes are `TAG-<level><S|W|J>-<5 base32><check>`.
- Hints must be logical next steps (`C.hint(h,g)` with reason and target cells); they add to the hint count, not to time.
- Check is free and never blocks a best time. A Check that finds mistakes adds to a separate "checks" count (`api.checked`, saved as `dailyChecks`/`pastChecks`), shown beside the hint count and on the hub and share card. The hub also sums the day's solved times.
- Word Garden follows these rules: every letter used once; word lengths all different where the cell count allows (`composition()` repeats as few lengths as possible); the answer words come from `POOL`, which drops plurals and plain inflections of another list word; and each garden is picked from up to 24 candidates for the lowest look-alike score: SCOWL words (`wordgarden-dict.js`, size 60, 3–7 letters) other than the answers that can be traced in the grid, a word counting its length minus 2 (`falseWords()`). `js/wordgarden-dict.js` is frozen data: editing it changes every Word Garden code and daily. It must stay in `SHELL` in `sw.js`. Changing any of these changes every Word Garden code and daily.
- Best times record only hint-free solves of random (non-daily) puzzles. Daily puzzles change difficulty each day, so they never record or show a best time; the hub card shows the day's solve time instead.
- Squirrel Tricks (`squirrel-tricks.html`, tag `SQUIRREL`): 4×4 and 5×5 only; the weekend daily is 5×5. Rows are tricks, columns are players, ♠ is trump and the 5×5 deck adds one high joker (counts as a ♠). The generator deals and plays a legal hand, then adds starter cards until `solveSquirrelTricks` finds exactly one grid, then prunes clues for the difficulty (`make(lvl,r,want)` sets `p.d=want`, which `rate` returns). The hint engine (`computeStep`) only places cards that follow from the board, falls back to a contradiction look-ahead, and never to a guess on the verified puzzles; it must always agree with `P.sol`. Keyboard: 1–4 pick the suit then a rank key (H and C stay hint and check). Changing the generator, solver or clue pruning changes every Squirrel Tricks code and daily.
- Game names in `index.html`, `print.html` and the `ORDER` list in `common.js` must match.

## Testing
- Serve from this folder: `python3 -m http.server 8765`.
- `node tests/pigeon-core.test.js` after any change to the Pigeon Plotter generator or `common.js` helpers.
- Node harness: set `global.window=global; global.location={search:''}; global.document={};` before `require('./js/common.js')`.
- Check in the browser: start veil, difficulty picker, a code rebuilds the same puzzle, hints, print page builds 9 cards, a Pigeon Plotter daily opens at once on a second visit (and with `Worker` removed it still builds), no console errors.
