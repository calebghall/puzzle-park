# Puzzle Park

Ten daily logic puzzles in plain HTML, CSS and JavaScript. There is no build step and nothing to install.

## Games

| Page                   | Game              | How to play                                                                    |
|------------------------|-------------------|--------------------------------------------------------------------------------|
| lanterns.html          | Lanterns          | One lantern per row, column and coloured plot. None may touch.                 |
| path.html              | Path              | Draw one line through every square, passing the numbers in order.              |
| flower-patch.html      | Flower Patch      | Plant the bed in rectangles sized by the number each one holds.                |
| acorn-stash.html       | Acorn Stash       | Merge matching neighbours until a single number is left.                       |
| word-garden.html       | Word Garden       | Trace the hidden words that wind through and fill the grid.                    |
| number-playground.html | Number Playground | A mini sudoku: place 1 to 6 in every row, column and box of a 6×6 grid.        |
| water-works.html       | Water Works       | Run one pipe from inlet to drain, matching the count for every row and column. |
| pigeon-plotter.html    | Pigeon Plotter    | Perch pigeons evenly by row, column and region, guided by neighbour counts.    |
| pond-boats.html        | Pond Boats        | Find the hidden boats from the counts along each row and column.               |
| squirrel-tricks.html   | Squirrel Tricks   | Rebuild a trick-taking card game: follow suit, track voids, crown each winner. |
| campsite-control.html  | Campsite Control  | Balance fires, trees and canteens in every row and column, guided by who beats whom. |

`index.html` is the hub, and `print.html` prints today's set.

## Features

- **Daily puzzle:** the same for everyone each day. Earlier days open with `?date=YYYY-MM-DD` (or `?d=YYYYMMDD`); future dates are ignored.
- **New puzzles:** pick a size and a difficulty (Stroll, Walk or Jog).
- **Puzzle codes:** each puzzle has a code such as `WATER-2W-K3QF7X` that rebuilds it exactly. Open one with `?code=CODE` (or `?p=CODE`) or the code box.
- **Printing:** print daily puzzles for a chosen date or paste one puzzle code to print that puzzle alone. Choose one or four cards per Letter page, two per landscape Letter page, or four 3 × 4.25 in mini cards. Rules can be included or omitted; toner-saver styling is optional.
- **Hints:** each hint shows the next logical step. Hints add to the hint count, not the time.
- **Installable and offline:** a web app manifest and service worker let the site be installed and played without a connection.
- **Saving:** progress and stats are stored in the browser (localStorage). A daily puzzle left unfinished is saved as you left it (board, notes, time, hints and checks) and offered again with Resume or Start over; the hub shows it as In progress. Undo history is not kept, and unfinished days are dropped after 14 days. Pigeon Plotter's daily, the slowest to build, is built once in a background worker and saved, along with tomorrow's, so it opens at once.
- **Privacy and acknowledgements:** every page has footer links that open both dialogs. Saved data can be deleted from the Privacy dialog.

## Layout

| Folder      | Contents                                                              |
|-------------|-----------------------------------------------------------------------|
| (root)      | `index.html`, `print.html`, one page per game, `sw.js`, `manifest.webmanifest` |
| `css/`      | shared styles                                                         |
| `js/`       | shared scripts, the Pigeon Plotter core, worker and daily cache, dictionary |
| `images/`   | favicon and app icons                                                 |
| `data/`     | source word lists (not served)                                        |
| `tests/`    | Node checks                                                           |

## Run locally (from this folder)

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765.