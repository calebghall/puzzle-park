# CLAUDE.md

Puzzle Park: static HTML puzzle hub, published as a multi-file claude.ai artifact (index.html + `files` map).

## Layout
- `legal.js` — Privacy and Acknowledgements dialogs, footer links and "Delete saved data". Loaded by every page. Add any new localStorage key to its `KEYS` list and update its text if data handling changes (fonts, storage, network calls).
- `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` — site icon, linked in every page head.
- `common.js` — shared `PZ` API: seeded RNG, `boot(cfg)`, clock, start veil, hints, puzzle codes, difficulty, print cards.
- `common.css` — shared theme (purple night; Fraunces + Figtree).
- One page per game; `lanterns.html` has its own boot code and inline copies of the shared CSS.
- Every game uses its name everywhere: page file, game id (`cfg.key`), storage keys, code identifiers and CSS. Ids match the page file: `path`, `flower-patch`, `acorn-stash`, `word-garden`, `number-playground`, `water-works`, `pigeon-plotter`, `pond-boats`, `lanterns`. Never use the old working names.
- Controls: undo / redo / clear are icon buttons in the top bar; Check and Hint sit in the top side panel. Check is free (`C.checked`), Hint adds to the hint count. Shortcuts: Cmd/Ctrl+Z, Cmd/Ctrl+Shift+Z or Ctrl+Y, H, C; arrows/Space per game via `cfg.keys`.
- `index.html` hub, `print.html` print set.
- PWA: `manifest.webmanifest`, `sw.js` (precaches the shell, stale-while-revalidate), `pwa.js` (registers the worker, syncs `theme-color` with day/night, footer "Install app" link), `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (regenerate from `favicon.svg`). Every page links the manifest and loads `pwa.js` after `legal.js`. Add any new page or asset to `SHELL` in `sw.js` and bump `VERSION` on every release or installed copies stay stale.
- Win polish: Flower Patch gives each colour its own wildflower print (`SPECIES`, same order as `COLORS`) and a bloom/petal/butterfly scene (`garden()`); Lanterns plant each lantern on a lamp-post (`LAN`, `.won .lan` keyframes); Path walks footprints along the solved route (`footsteps()`). Both respect `prefers-reduced-motion`.
- Day mode: shared tokens live in `common.css` (`html.day`); each game page has its own `html.day` overrides, and the hub thumbnails use `--t-*` variables in `index.html`. Check every change in both modes.

## Conventions
- Difficulty words are Stroll / Walk / Jog only. Never use other difficulty labels.
- Game pages give `boot` `make(lvl,r,want)`, `rate(p)` (returns 0–2) and `use(p)`; `cfg.start` is the fallback.
- Puzzles must be reproducible from `(level, difficulty, seed)`; codes are `TAG-<level><S|W|J>-<5 base32><check>`.
- Hints must be logical next steps (`C.hint(h,g)` with reason and target cells); they add to the hint count, not to time.
- Check is free and never blocks a best time. A Check that finds mistakes adds to a separate "checks" count (`api.checked`, saved as `dailyChecks`/`pastChecks`), shown beside the hint count and on the hub and share card. The hub also sums the day's solved times.
- Word Garden follows these rules: every letter used once; word lengths all different where the cell count allows (`composition()` repeats as few lengths as possible); the answer words come from `POOL`, which drops plurals and plain inflections of another list word; and each garden is picked from up to 24 candidates for the lowest look-alike score: SCOWL words (`wordgarden-dict.js`, size 60, 3–7 letters) other than the answers that can be traced in the grid, a word counting its length minus 2 (`falseWords()`). `wordgarden-dict.js` is frozen data: editing it changes every Word Garden code and daily. It must stay in `SHELL` in `sw.js`. Changing any of these changes every Word Garden code and daily.
- Best times record only hint-free solves of random (non-daily) puzzles. Daily puzzles change difficulty each day, so they never record or show a best time; the hub card shows the day's solve time instead.
- Game names in `index.html`, `print.html` and the `ORDER` list in `common.js` must match.

## Testing
- Serve from this folder: `python3 -m http.server 8765`.
- Node harness: set `global.window=global; global.location={search:''}; global.document={};` before `require('./common.js')`.
- Check in the browser: start veil, difficulty picker, a code rebuilds the same puzzle, hints, print page builds 9 cards, no console errors.
