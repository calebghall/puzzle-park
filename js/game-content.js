/* Player-facing text, one entry per game id (the same id as the page file and cfg.key).
   Pages read it as PZ_GAME_CONTENT[id]. boot() fills sub, keys, weekNote and intro from here
   unless the page's cfg gives its own value. Add a new game's text here, not in the page.

   name            Required. Display name: page title, hub card, print menu, "Next: ..." button and share text.
                   The only place a game's name is written; ORDER in common.js, GAMES in index.html and print.html
                   hold keys and files only.
   winTitle        Optional. Fixed heading of the win banner ("All lit."); the page then calls C.win() with no
                   argument. Omit it for the default "Solved.", or when the page builds the heading from the result
                   (Acorn Stash, Jumble Gym, Lilypad Landing pass it to C.win(text)).
   hubDescription  Required. One sentence on the game's card in index.html.
   sub             Required. Subtitle under the game title on the game page.
   intro           Optional. Line under the Check and Hint buttons when the page opens.
                   Omit it to get the shared default, "Every puzzle has exactly one solution."
                   Set it only when something else must be said (for example which squares are given).
   keys            Required. Contents of the Keyboard fold: arrow, Space and letter shortcuts specific to
                   this game. HTML string; use <kbd> for keys. Undo, redo, H (hint) and C (check) are
                   added by the shared page, so they are not listed here. Hidden on touch devices.
   weekNote        Optional. One line above the weekly table in the "This week" fold. Used only by games
                   with a weekly plan (cfg.week); other games show a fixed "always <level>" sentence instead.
   rules           Required. Array of strings, one per step, shown in the "How to play" fold. HTML allowed
                   (<b>). The page passes it to boot as cfg.rules.
   goal            Required. One-sentence win condition, shown first as "Goal:" above the visual walkthrough.
   printRules      Required. Array of strings for the "Print rules" option on print cards. Shorter and
                   plain text (a print card cannot show interactive wording such as "tap" or "drag").
                   May be a function of the puzzle, e.g. ({q,three})=>[...], when the text depends on the level.
   walkthrough     Required. Array of visual-newcomer slides, each with title, text and svg fields.
   levelLabel      Optional. Heading of the level picker in the New puzzle fold (for example "Size").
                   Defaults to "Level" when levelTip is set, and to no heading otherwise.
   levelTip        Optional. Text of the "?" button beside the level heading, explaining what the levels
                   change. An empty string means no button.
   diffTip         Optional. Text of the "?" button beside Difficulty (Stroll / Walk / Jog), explaining what
                   makes this game's puzzles easier or harder. An empty string means no button.
*/
/* ---- SVG helpers for visual walkthroughs ---- */
const S = (b, w = 220, h = 132) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${b}</svg>`;
const R = (x, y, w, h, f, ex = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${ex}/>`;
const T = (x, y, t, sz = 13, f = 'var(--ink)', ex = '') => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="Figtree,sans-serif" font-weight="800" font-size="${sz}" fill="${f}" ${ex}>${t}</text>`;
const badge = (x, y, ok) => `<circle cx="${x}" cy="${y}" r="8" fill="${ok ? '#1f7a3d' : '#c92238'}"/><text x="${x}" y="${y + 0.5}" text-anchor="middle" dominant-baseline="central" font-family="Figtree,sans-serif" font-weight="800" font-size="11" fill="#fff">${ok ? '✓' : '✕'}</text>`;
const grid = (ox, oy, n, s, fill = 'var(--cell)', stroke = 'var(--line)') => {
    let o = R(ox, oy, n * s, n * s, fill, `rx="4" stroke="${stroke}" stroke-width="2"`);
    for (let i = 1; i < n; i++) o += `<path d="M${ox + i * s} ${oy}v${n * s}M${ox} ${oy + i * s}h${n * s}" stroke="${stroke}" stroke-width="1"/>`;
    return o;
};
const arrow = (x1, y1, x2, y2, c = 'var(--amber)') => {
    const a = Math.atan2(y2 - y1, x2 - x1), p = d => `${(x2 - 6 * Math.cos(a + d)).toFixed(1)} ${(y2 - 6 * Math.sin(a + d)).toFixed(1)}`;
    return `<path d="M${x1} ${y1}L${x2} ${y2}M${p(0.65)}L${x2} ${y2}L${p(-0.65)}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
};

/* ---- game pieces in slides: the art itself lives in js/art.js ----
   Each helper takes the top-left corner (x, y) and the size of the square the piece fills. */
const at = (x, y, size, box, body, ex = '') => `<g transform="translate(${x} ${y}) scale(${size / box})" ${ex}>${body}</g>`;
const turn = (body, quarters) => `<g transform="rotate(${quarters * 90} 50 50)">${body}</g>`;
/* Wildlife X-ing. Headings and mouth sides: 0 up, 1 right, 2 down, 3 left. */
const WX = () => PZ_ART.wildlife;
const animal = (kind, len, x, y, size, heading = 1) => {
    const { SPECIES, WIDTHS, R: rect } = WX(), sp = SPECIES[kind], coat = sp.b, w = WIDTHS[kind] || 52;
    let o = rect(50, (100 - w) / 2, (len - 1) * 100, w, coat);
    for (let k = 0; k < len; k++) o += `<g transform="translate(${k * 100} 0)">${k === len - 1 ? sp.head(coat) : k === 0 ? sp.tail(coat) : ''}</g>`;
    /* turn about the middle of the tail square, then shift so (x, y) is still the top-left square */
    const [dx, dy] = [[0, len - 1], [0, 0], [0, 0], [len - 1, 0]][heading];
    return at(x + dx * size, y + dy * size, size, 100, `<g transform="rotate(${(heading - 1) * 90} 50 50)">${o}</g>`);
};
const rock = (x, y, size) => at(x, y, size, 100, WX().ROCK);
const burrow = (kind, side, x, y, size) => at(x, y, size, 100, turn(WX().BURROWS[kind][1], side - 1));
const dove = (heading, x, y, size) => at(x, y, size, 100, turn(WX().DOVE, heading - 1));
/* Campsite Control: 0 fire, 1 tree, 2 canteen. */
const camp = (icon, x, y, size) => at(x, y, size, 100, PZ_ART.campsite.ICONS[icon]);
const campClue = (kind, x, y) => `<circle cx="${x}" cy="${y}" r="8" fill="#17132b" stroke="var(--amber)" stroke-width="1.5"/>` +
    at(x - 7, y - 7, 14, 20, PZ_ART.campsite.CLUE[kind], 'fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"');
/* Squirrel Tricks suits: 0 squirrel (trump), 1 duck, 2 rabbit, 3 raccoon. */
const suit = (n, x, y, size, color = n === 1 || n === 2 ? '#c92238' : '#1d1836') => at(x, y, size, 100, `<path d="${PZ_ART.squirrel.SUIT_PATHS[n]}" fill="${color}"/>`);
const special = (path, x, y, size, color) => at(x, y, size, 100, `<path d="${PZ_ART.squirrel[path]}" fill="${color}"/>`);
const pigeon = (cx, cy, size) => at(cx - size / 2, cy - size / 2, size, 40, PZ_ART.pigeon.BIRD);
const lantern = (cx, cy, height) => at(cx - height * 20 / 48, cy - height / 2, height, 48, PZ_ART.lantern.BODY);
const lanternDefs = () => `<defs>${PZ_ART.lantern.GRADIENTS}</defs>`;
/* Lilypad Landing art is drawn on a canvas, so it is rendered to an image in the current day or night colours.
   (x, y) is the centre; one board square is 32 units before scaling. */
const pond = (x, y, scale, draw) => {
    const c = document.createElement('canvas'), box = 48, dpr = 4;
    c.width = c.height = box * dpr;
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(PZ_ART.lily, ctx, box / 2, box / 2, PZ_ART.lily.POND_COLORS[document.documentElement.classList.contains('day') ? 'day' : 'night']);
    const w = box * scale;
    return `<image x="${x - w / 2}" y="${y - w / 2}" width="${w}" height="${w}" href="${c.toDataURL()}"/>`;
};

window.PZ_GAME_CONTENT = {
  'acorn-stash': {
    name: 'Acorn Stash',
    hubDescription: 'Group matching neighbors until a single number is left.',
    sub: 'Merge matching neighbours until a single number is left.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>Space</kbd> pick, then merge',
    intro: 'Tap one tile, then a matching neighbour, or drag between them.',
    goal: 'Combine every acorn tile into one number.',
    rules: [
      'Drag a number onto a matching number directly adjacent to it -- up, down, left or right.',
      'The two numbers add together in the destination square. The square you moved from empties.',
      'Combine until there is just one number on the board -- a single stash of acorns! Order matters, so plan ahead.'
    ],
    printRules: [
      'Merge a number into an equal neighbor (up, down, left or right). It doubles there, and its old square empties.',
      'Keep merging until only one number is left. Order matters.',
      'Tip: write each merge as an arrow and number your moves.'
    ],
    walkthrough: [
      {
        title: 'Merge down to one acorn',
        text: 'Merge matching numbers directly next to each other (up, down, left, or right) until <b>only one number</b> remains.',
        svg: S(
          grid(20, 20, 3, 28) +
          R(23, 23, 22, 22, '#e3e06a', 'rx="5"') + T(34, 34, '4', 12, '#2b1a0c') +
          R(51, 23, 22, 22, '#e3e06a', 'rx="5"') + T(62, 34, '4', 12, '#2b1a0c') +
          R(51, 51, 22, 22, '#f2c94c', 'rx="5"') + T(62, 62, '8', 12, '#2b1a0c') +
          arrow(112, 62, 130, 62) +
          grid(134, 20, 3, 28) +
          R(165, 23, 22, 22, '#f2c94c', 'rx="5"') + T(176, 34, '8', 12, '#2b1a0c') +
          R(165, 51, 22, 22, '#f2c94c', 'rx="5"') + T(176, 62, '8', 12, '#2b1a0c')
        )
      },
      {
        title: 'Direction matters',
        text: 'The combined number stays in the <b>destination</b> square while its old square empties. Merging the wrong way can strand a tile!',
        svg: S(
          grid(22, 18, 3, 24) +
          R(48, 20, 20, 20, '#c3df73', 'rx="4"') + T(58, 30, '2', 11, '#2b1a0c') +
          R(72, 20, 20, 20, '#c3df73', 'rx="4"') + T(82, 30, '2', 11, '#2b1a0c') +
          R(48, 44, 20, 20, '#e3e06a', 'rx="4"') + T(58, 54, '4', 11, '#2b1a0c') +
          arrow(77, 30, 63, 30, '#1f7a3d') + badge(58, 106, true) +
          grid(126, 18, 3, 24) +
          R(176, 20, 20, 20, '#e3e06a', 'rx="4"') + T(186, 30, '4', 11, '#2b1a0c') +
          R(152, 44, 20, 20, '#e3e06a', 'rx="4"') + T(162, 54, '4', 11, '#2b1a0c') +
          T(174, 42, '✕', 13, '#c92238') + badge(162, 106, false)
        )
      },
      {
        title: 'Controls & hints',
        text: 'Drag a tile onto a matching neighbour, or tap one then tap its partner. Use <b>Undo</b> or <b>Check</b> anytime to make sure the stash is still finishable.',
        svg: S(
          R(44, 34, 48, 48, '#e3e06a', 'rx="9" stroke="#fff" stroke-width="2.5"') + T(68, 58, '4', 20, '#2b1a0c') +
          R(128, 34, 48, 48, '#e3e06a', 'rx="9" stroke="#fff" stroke-width="2.5" stroke-dasharray="5 3"') + T(152, 58, '4', 20, '#2b1a0c') +
          arrow(96, 58, 124, 58) + T(110, 104, 'Drag or tap → tap to merge', 11, 'var(--mute)')
        )
      }
    ]
  },
  'wildlife-x-ing': { //TODO: review and revise wording
    name: 'Wildlife X-ing',
    winTitle: 'Safely across.',
    hubDescription: 'Shuffle woodland animals aside and get the fox across.',
    sub: 'Get the fox to the exit.',
    keys: '<kbd>←↑↓→</kbd> move the outlined animal · <kbd>Space</kbd> next animal',
    intro: 'Check tells you how many moves the exit is from here.',
    goal: 'Get the fox out through the yellow exit.',
    levelTip: 'Classic is sliding animals around rocks. Burrows adds paired burrows that carry animals across the board. Doves has burrows and a linked pair of turtle doves.',
    levelLabel: 'Mode',
    diffTip: 'Difficulty is the fewest moves needed: Stroll 5 to 7, Walk 8 to 11, Jog 12 or more.',
    rules: [
      'Get the fox (orange, white-tipped tail) out at the yellow arrow.',
      'Drag an animal, or select it and use the arrow keys. It moves only forward or back along its own lane and cannot pass through anything.',
      'Rocks never move.',
      'Moving one animal any distance one way counts as one move.',
      'Burrows and Doves: each burrow has one mouth and is paired with a matching burrow. An animal going into a mouth comes out of the other, heading the way that mouth opens. The other sides are solid.',
      'When two paired mouths face opposite ways, you come out heading the same way. Otherwise you come out heading a different way.',
      'An animal goes through a burrow one square at a time, so it can be partly on each side, and it can back out. Drag either part to push or pull it.',
      'Doves: the two turtle doves move together or not at all, one square each, in any of four directions, relative to the way each faces. A burrow can turn one dove and change how the pair moves.'
    ],
    walkthrough: [
      {
        title: 'Get the fox to the exit',
        text: 'Slide woodland animals forward or back along their lanes to clear a path for the <b>orange fox</b> to exit at the <b>yellow arrow</b>. Rocks never move. One animal moved any distance one way is one move.',
        svg: S(
          [0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => R(63 + c * 24, 9 + r * 24, 22, 22, 'var(--slot)', 'rx="3"')).join('')).join('') +
          animal('fox', 2, 62, 32, 24) + animal('bear', 3, 110, 8, 24, 2) + rock(86, 80, 24) +
          `<path d="M163 36l12 8-12 8z" fill="var(--exit)"/>` +
          T(110, 120, 'Move the bear to open the way', 11, 'var(--mute)')
        )
      },
      {
        title: 'Two kinds of burrow',
        text: 'In <b>Burrows</b> and <b>Doves</b>, going into one mouth brings an animal out of the paired burrow. If the mouths face <b>opposite ways</b>, it keeps its heading. Otherwise it <b>turns</b>.',
        svg: S(
          [16, 66, 118, 168].map(x => R(x, 30, 36, 36, 'var(--slot)', 'rx="4"')).join('') +
          burrow(0, 1, 16, 30, 36) + burrow(0, 3, 66, 30, 36) + burrow(1, 1, 118, 30, 36) + burrow(1, 0, 168, 30, 36) +
          T(59, 90, 'Straight', 12) + T(161, 90, 'Turning', 12) +
          T(110, 116, 'Each burrow has one open side', 11, 'var(--mute)')
        )
      },
      {
        title: 'Linked turtle doves',
        text: 'In <b>Doves</b>, the two doves move <b>together</b> (or not at all), relative to the way each faces. A turning burrow can turn one dove and change how the pair moves.',
        svg: S(
          R(30, 26, 62, 62, 'var(--slot)', 'rx="8" stroke="var(--amber)" stroke-width="2"') +
          dove(0, 36, 32, 50) + arrow(61, 22, 61, 6) +
          R(128, 26, 62, 62, 'var(--slot)', 'rx="8" stroke="var(--amber)" stroke-width="2" stroke-dasharray="5 3"') +
          dove(1, 134, 32, 50) + arrow(194, 57, 212, 57) +
          T(110, 104, 'Both step forward,', 11, 'var(--mute)') + T(110, 120, 'each its own way', 11, 'var(--mute)')
        )
      }
    ]
  },
  'campsite-control': { //TODO: review and revise wording
    name: 'Campsite Control',
    winTitle: 'Under control.',
    hubDescription: 'Balance fires, trees, and canteens in every row and column, guided by who beats whom.',
    sub: 'Keep the camp in balance: every row and column needs the same number of fires, trees and canteens, and the clues say who beats whom.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> or <kbd>F</kbd> <kbd>T</kbd> <kbd>W</kbd> fire, tree, canteen · <kbd>Space</kbd> next icon · <kbd>⌫</kbd> erase · <kbd>N</kbd> notes',
    weekNote: 'Size and difficulty change through the week; hard and easy days take turns.',
    intro: 'Every puzzle has exactly one solution. The darker squares are given.',
    levelLabel: 'Size',
    levelTip: 'Campsite is a 6×6 board with two of each icon in every row and column. Campground is 9×9 with three of each, and adds the rule that no three of the same icon may sit side by side.',
    diffTip: 'Stroll needs only counting and the clues beside filled squares. Walk and Jog also need you to weigh every way a row or column could be finished.',
    goal: 'Fill every row and column with the right mix of icons.',
    rules: [
      'Fill every square with a fire, a tree or a canteen. Every row and every column holds the same number of each: two of each on a Campsite (6×6), three of each on a Campground (9×9).',
      'A <b>=</b> between two squares means they hold the same icon.',
      'An arrow points from the icon that wins to the icon that loses: the canteen douses the fire, the fire burns the tree, and the tree soaks up the water.',
      'Campground only: no more than two of the same icon may sit side by side in a row or column.',
      'Some squares are given. Tap a square, then pick an icon below the board; tap a selected square again to step through the icons. Turn Notes on to pencil in what a square could be.'
    ],
    printRules: ({ q, three }) => [
      `Fill every square with a fire, a tree or a canteen. Every row and column holds ${q} of each.`,
      'A = between two squares means the same icon. An arrow points from the winning icon to the losing one.',
      ...(three ? ['No more than two of the same icon side by side.'] : [])
    ],
    walkthrough: [
      {
        title: 'Balance every row & column',
        text: 'Fill every square with a <b>fire</b>, <b>tree</b>, or <b>canteen</b> so each row and column holds the same number of each (2 each on 6×6; 3 each on 9×9).',
        svg: S(
          R(40, 20, 140, 40, '#f3ecdf', 'rx="6" stroke="#17132b" stroke-width="2"') +
          `<path d="M63 20v40M86 20v40M110 20v40M133 20v40M156 20v40" stroke="#b9ad96"/>` +
          [0, 1, 2, 0, 1, 2].map((n, i) => camp(n, 41.5 + i * 23.3, 30, 20)).join('') +
          T(110, 80, '6×6 Campsite: 2 of each', 11, 'var(--mute)') +
          T(110, 98, '9×9 Campground: 3 of each,', 11, 'var(--mute)') + T(110, 114, 'no 3 in a row', 11, 'var(--mute)')
        )
      },
      {
        title: 'Who beats whom',
        text: 'An <b>=</b> means the two neighbours match. An <b>arrow</b> points from winner to loser: <b>canteen</b> douses <b>fire</b>, <b>fire</b> burns <b>tree</b>, <b>tree</b> soaks up <b>canteen</b>.',
        svg: S(
          R(22, 34, 38, 38, '#f3ecdf', 'rx="6" stroke="#17132b" stroke-width="2"') + camp(2, 26, 38, 30) +
          R(72, 34, 38, 38, '#f3ecdf', 'rx="6" stroke="#17132b" stroke-width="2"') + camp(0, 76, 38, 30) +
          campClue(1, 66, 53) +
          R(124, 34, 38, 38, '#f3ecdf', 'rx="6" stroke="#17132b" stroke-width="2"') + camp(1, 128, 38, 30) +
          R(174, 34, 38, 38, '#f3ecdf', 'rx="6" stroke="#17132b" stroke-width="2"') + camp(1, 178, 38, 30) +
          campClue(0, 168, 53) +
          [2, 0, 1, 2].map((n, i) => camp(n, 50 + i * 33, 87, 22)).join('') +
          [0, 1, 2].map(i => arrow(73 + i * 33, 98, 82 + i * 33, 98)).join('')
        )
      },
      {
        title: 'Tap, cycle & Notes',
        text: 'Tap a square and pick an icon below (or tap a selected square again to cycle). Use <b>Notes</b> to mark candidates and <b>Hint</b> for a step-by-step deduction.',
        svg: S(
          R(46, 28, 36, 36, 'var(--amber)', 'rx="6"') + camp(0, 49, 31, 30) +
          arrow(90, 46, 114, 46) +
          R(122, 28, 52, 36, '#f3ecdf', 'rx="6" stroke="#17132b" stroke-width="2"') + camp(0, 126, 36, 20) + camp(2, 150, 36, 20) +
          T(110, 92, 'Keys: 1 / 2 / 3 (or F / T / W) · N for Notes', 11, 'var(--mute)')
        )
      }
    ]
  },
  'flower-patch': { //TODO: review and revise wording
    name: 'Flower Patch',
    winTitle: 'The patch is in bloom.',
    hubDescription: 'Plant the bed in rectangles sized by the number each one holds.',
    sub: 'Cut the grid into rectangles, each holding one number equal to its size.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>Space</kbd> start, then plant a patch · <kbd>Esc</kbd> cancel',
    goal: 'Tile the board with rectangles, following each clue per patch.',
    levelTip: '',
    diffTip: '',
    rules: [
      'Drag from corner to corner to lay a rectangular patch.',
      'Each patch covers exactly one clue. The number is how many squares it holds; a clue with no number can be any size.',
      'A clue’s outline gives the patch’s shape: square, wide or tall. A circled number gives no shape: the patch can be a square or either kind of rectangle.',
      'Cover every square with no overlaps; tap a patch to remove it. The Numbers levels have only circled numbers.'
    ],
    printRules: [
      'Cut the grid along the lines into rectangles, each holding exactly one clue.',
      'A number is the rectangle’s area; a clue with no number can be any size.',
      'The outline gives the shape: square, wide or tall. A circled number gives no shape.'
    ],
    walkthrough: [
      {
        title: 'Tile the bed into rectangles',
        text: 'Cover every square with rectangular patches. Each patch must contain <b>exactly one clue</b>.',
        svg: S(
          grid(26, 14, 4, 25) +
          R(28, 16, 46, 46, '#86acdf', 'rx="5"') + R(78, 16, 46, 46, '#e8a0b8', 'rx="5"') +
          R(28, 66, 21, 46, '#97cd9d', 'rx="5"') +
          R(53, 66, 71, 46, '#f1c787', 'rx="5"') +
          [[51, 39, '4'], [101, 39, '4'], [38, 89, '2'], [88, 89, '6']].map(([x, y, v]) =>
            `<circle cx="${x}" cy="${y}" r="8" fill="#f6efe2" stroke="#17132b" stroke-width="1.5"/>` + T(x, y, v, 10, '#17132b')
          ).join('') +
          T(174, 52, '1 clue per', 12) + T(174, 68, 'rectangle', 12)
        )
      },
      {
        title: 'Read the clue shapes',
        text: 'The outline tells you the shape: <b>square</b>, <b>wide</b>, <b>tall</b>, or a <b>circle</b> (any rectangle fits). A blank clue can be any size matching its shape.',
        svg: S(
          [[28, 4, 'Square'], [78, 1, 'Wide'], [128, 2, 'Tall'], [178, 3, 'Any']].map(([cx, k, lbl]) => {
            const sh = k === 4 ? R(cx - 13, 31, 26, 26, '#f6efe2', 'rx="4" stroke="#17132b" stroke-width="2"')
              : k === 1 ? R(cx - 17, 37, 34, 14, '#f6efe2', 'rx="4" stroke="#17132b" stroke-width="2"')
              : k === 2 ? R(cx - 10, 27, 20, 34, '#f6efe2', 'rx="4" stroke="#17132b" stroke-width="2"')
              : `<circle cx="${cx}" cy="44" r="14" fill="#f6efe2" stroke="#17132b" stroke-width="2"/>`;
            return sh + T(cx, 44, k === 1 ? '' : k === 3 ? '6' : '4', 12, '#17132b') + T(cx, 82, lbl, 11, 'var(--mute)');
          }).join('') +
          T(110, 102, 'Numbers = area in squares', 11, 'var(--mute)') + T(110, 118, 'Blank = any size', 11, 'var(--mute)')
        )
      },
      {
        title: 'Drag to plant, tap to lift',
        text: 'Drag from corner to corner to plant a patch. Tap an existing patch to remove it. Overlapping an old patch replaces it.',
        svg: S(
          grid(55, 16, 4, 25) +
          R(57, 18, 71, 46, 'rgba(255,195,90,.22)', 'rx="6" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="5 3"') +
          T(92, 41, '3×2 = 6', 12, 'var(--accent)')
        )
      }
    ]
  },
  'jumble-gym': { //TODO: review and revise wording
    name: 'Jumble Gym',
    hubDescription: 'Remake the Scrabble board with your rack, form words and score as high as you can.',
    sub: 'Scrabble scoring with Rummikub freedom: break up the board, rebuild it with your rack, and score as high as you can.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>Enter</kbd> pick up or put down · <kbd>1</kbd>–<kbd>7</kbd> pick a rack tile · <kbd>⌫</kbd> back to rack · <kbd>P</kbd> pin · <kbd>A</kbd>–<kbd>Z</kbd> set a blank',
    weekNote: 'The daily puzzle follows this plan. Its difficulty (Stroll, Walk or Jog) is measured from the board and the rack.',
    intro: 'Drag a rack tile onto the board, or rebuild the words already there.',
    levelLabel: 'Board size',
    levelTip: 'Board size sets how many tiles start on the board: Early Game 8 to 12, Mid Game 14 to 20, Late Game 22 to 30. Mid Game also locks one word in place and Late Game locks two. Locked tiles cannot be moved, so a bigger board gives you more to rebuild but also more fixed words to work around.',
    diffTip: 'Difficulty rates how tangled this particular board is, whatever its size: how many tiles cross, how awkward your rack letters are, and how far the bonus squares sit from the tiles. Stroll is the easier third of boards for the size you picked and Jog the harder third. Any lets the daily rotation decide.',
    goal: 'Build a valid, high-scoring board and reach Bronze or better.',
    rules: [
      'The board is a finished Scrabble position on a small 9×9 board, and the rack holds seven tiles. Drag tiles (or tap a tile, then a square) to rebuild the board however you like.',
      'Any tile on the board can be picked up and moved. No tile that began on the board may leave it, but rack tiles can go back to the rack. Drop a tile on another to swap them.',
      'When you finish, the center star must be covered, every tile joined in one group, and every run of two or more letters (across and down) a word. Words use the dictionary of 2 to 8 letter words.',
      'Only new or changed words score. A word with the same letters on the same squares as at the start scores nothing.',
      'A bonus square counts only under a tile that came from the rack or moved from another square. A tile left where it began switches its bonus square off. Letter bonuses apply first, then word bonuses. A blank scores 0.',
      "Master is the best score either of two solvers found; one improves the board line by line, the other tears the whole board down and rebuilds it, so Master asks for a bold full remeld. Master can be beaten. Bronze is the line solver's best, but never more than 60% of Master. Silver and Gold sit between them, each step the same factor. A board that reaches a medal is saved by itself, and only a higher score replaces it. Press Finish to stop the clock.",
      'Pin freezes board tiles so you can experiment elsewhere. Blank tiles take any letter: select one and choose its letter.',
      'Mid Game starts with one word locked in place and Late Game with two. A locked tile shows a padlock, cannot be moved, swapped or unpinned, and has no bonus square. The medal targets are measured with the locks in place.',
      'Live score (optional, remembered) shows a badge on the last tile of every word that scores, and a running tentative score. Tiles cut off from the main group are not counted; points from their words are noted separately (those words still show a badge).'
    ],
    walkthrough: [
      {
        title: 'Remeld the board with your rack',
        text: 'Rearrange the 9×9 board using your 7 rack tiles. Every tile must join into <b>one group</b> covering <b>★</b>, and every 2+ letter run across or down must be a valid word.',
        svg: S(
          grid(32, 16, 4, 22) +
          R(54, 16, 22, 22, '#e8909a') + T(65, 27, '★', 11, '#fff') +
          [[34, 18, 'C', 0], [56, 18, 'A', 1], [78, 18, 'T', 0], [56, 40, 'R', 1], [56, 62, 'E', 0]].map(([x, y, c, lv]) =>
            R(x, y, 18, 18, lv ? '#ffc35a' : '#d8cfb6', 'rx="3"') + T(x + 9, y + 9, c, 10, '#2a1b05')
          ).join('') +
          T(168, 42, 'Move board tiles', 11) + T(168, 58, '+ add rack tiles', 11, 'var(--accent)') + T(168, 76, 'to score big', 11, 'var(--mute)')
        )
      },
      {
        title: 'Live (yellow) vs. Unmoved (tan)',
        text: '<b>Yellow tiles</b> (moved or from your rack) switch bonus squares (DL, TL, DW, TW) on. <b>Tan tiles</b> left on their starting square—and <b>padlocked</b> tiles—keep bonuses off. Unchanged words score 0.',
        svg: S(
          R(36, 24, 52, 52, '#d8cfb6', 'rx="7"') + T(62, 50, 'T', 22, '#3a3320') + T(62, 94, 'Unmoved (off)', 10.5, 'var(--mute)') +
          R(132, 24, 52, 52, '#ffc35a', 'rx="7"') + T(158, 50, 'T', 22, '#2a1b05') + T(144, 34, 'DW', 8, '#9a2a00') + T(158, 94, 'Live (bonus on!)', 10.5, 'var(--accent)')
        )
      },
      {
        title: 'Medals & saving',
        text: 'Tiles that started on the board can’t go back to the rack. Drop one tile on another to swap them. Use <b>Pin</b> to freeze tiles while experimenting. Reach <b>Bronze or better</b> and your score saves by itself. Press <b>Finish</b> to stop the clock.',
        svg: S(
          ['Bronze', 'Silver', 'Gold', 'Master'].map((m, i) =>
            R(14 + i * 50, 40, 44, 30, i === 0 ? 'var(--amber)' : 'var(--btn)', 'rx="15" stroke="var(--edge2)"') +
            T(36 + i * 50, 55, m, 10, i === 0 ? '#2a1b05' : 'var(--ink)')
          ).join('') +
          T(110, 96, 'Saves from Bronze up', 11, 'var(--mute)')
        )
      }
    ]
  },
  'lanterns': { //TODO: review and revise wording
    name: 'Lanterns',
    winTitle: 'All lit.',
    hubDescription: 'One lantern per row, column and coloured plot. None may touch.',
    sub: 'Hang one lantern in every row, every column and every garden plot.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>Space</kbd> cycle',
    goal: 'Place one lantern in every row, column and plot.',
    levelTip: '',
    diffTip: '',
    rules: [
      'Each row, column and coloured plot holds exactly one lantern.',
      'Lanterns may not touch, not even at the corners.',
      'Tap once to mark ×, twice for a lantern, three times to clear. Drag across cells to mark many ×.'
    ],
    printRules: [
      'Place one lantern in every row, every column and every outlined plot.',
      'Lanterns never touch, not even at a corner.',
      'Tip: mark squares that cannot hold a lantern with a dot.'
    ],
    walkthrough: [
      {
        title: 'One lantern per row, column & plot',
        text: 'Place exactly <b>one lantern</b> in every row, every column, and every coloured garden plot.',
        svg: S(
          lanternDefs() + R(18, 12, 48, 48, '#86acdf', 'rx="4"') + R(66, 12, 48, 48, '#e8a0b8', 'rx="4"') +
          R(18, 60, 48, 48, '#97cd9d', 'rx="4"') + R(66, 60, 48, 48, '#c6a8ea', 'rx="4"') +
          grid(18, 12, 4, 24, 'none', '#17132b') +
          [[0, 1], [1, 3], [2, 0], [3, 2]].map(([r, c]) => lantern(30 + c * 24, 24 + r * 24, 22)).join('') +
          T(168, 40, '1 per row', 12) + T(168, 60, '1 per column', 12) + T(168, 80, '1 per plot', 12)
        )
      },
      {
        title: 'Lanterns never touch',
        text: 'No two lanterns may touch—not side-by-side and <b>not even at a corner</b>.',
        svg: S(
          lanternDefs() + grid(20, 16, 3, 26, '#e8a0b8') +
          lantern(33, 29, 23) +
          lantern(85, 55, 23) +
          badge(59, 108, true) +
          grid(122, 16, 3, 26, '#97cd9d') +
          lantern(135, 29, 23) +
          lantern(161, 55, 23) +
          `<path d="M141 35l14 14" stroke="#c92238" stroke-width="2.5" stroke-dasharray="3 2"/>` +
          badge(161, 108, false)
        )
      },
      {
        title: 'Controls & helper marks',
        text: 'Tap a square to cycle <b>empty → × → lantern</b>. Drag across empty squares to paint <b>×</b> marks quickly. <b>Check</b> is free and flags mistakes.',
        svg: S(
          lanternDefs() + R(22, 34, 44, 44, 'var(--cell)', 'rx="7" stroke="var(--edge2)" stroke-width="2"') +
          R(88, 34, 44, 44, 'var(--cell)', 'rx="7" stroke="var(--edge2)" stroke-width="2"') +
          R(154, 34, 44, 44, '#86acdf', 'rx="7" stroke="var(--edge2)" stroke-width="2"') +
          `<path d="M103 49l14 14m0-14l-14 14" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>` +
          lantern(176, 56, 36) +
          arrow(70, 56, 84, 56) + arrow(136, 56, 150, 56) +
          T(44, 96, '1. Empty', 11, 'var(--mute)') + T(110, 96, '2. Mark ×', 11, 'var(--mute)') + T(176, 96, '3. Lantern', 11, 'var(--mute)')
        )
      }
    ]
  },
  'lilypad-landing': { //TODO: review and revise wording
    name: 'Lilypad Landing',
    hubDescription: 'Steer the tadpole across the pond using momentum and currents to reach the lilypad.',
    sub: 'Steer the tadpole across the pond using momentum and currents to reach the lilypad.',
    keys: '<kbd>Q W E</kbd> / <kbd>A S D</kbd> / <kbd>Z X C</kbd> steer · <kbd>Space</kbd> coast (0,0)',
    intro: 'Click a teal ring or use the 3×3 pad to steer.',
    goal: 'Guide the tadpole to the goal within the move limit.',
    levelTip: '',
    diffTip: '',
    rules: [
      'Start at rest (0, 0) and reach the goal lilypad within the move limit.',
      'Velocity uses standard axes: +X points right and +Y points up.',
      'Each turn, your previous velocity carries over—shifted by +1 in the arrow direction if you start on a current tile—and you adjust X and Y speed by −1, 0, or +1.',
      'Rocks and ducks block their squares. Lily pads and cattails are passable; crossing or landing on one brakes each velocity component by 1 toward zero.',
      'Ducks sometimes appear alone or in a neighboring pair. They eat the tadpole if a move ends in one of the 8 surrounding squares with both velocity components at most 1.',
      'With Soft Landing enabled, you must end on the goal lilypad with |vx| ≤ 1 and |vy| ≤ 1.'
    ],
    printRules: ({ soft }) => [
      'Start on the black dot with velocity (0, 0). Each turn, adjust vx and vy by −1, 0, or +1.',
      'Arrows shift your starting velocity by +1 before you steer. Rocks and ducks block; lily pads and cattails slow both velocity components toward zero by 1.',
      'A slow tadpole ending in one of the 8 squares around a duck is eaten. Red-ring moves are fatal.',
      soft ? 'Land on the ringed lilypad with |vx| ≤ 1 and |vy| ≤ 1.' : 'Pass through or land on the ringed lilypad.'
    ],
    walkthrough: [
      {
        title: 'Fly across the pond with inertia',
        text: 'Reach the ringed flower pad within the move limit. Start still at <b>(0, 0)</b>; each turn your <b>previous velocity repeats</b>, and you nudge X and Y speed by <b>−1, 0, or +1</b>.',
        get svg() { return S(
          R(18, 18, 184, 96, 'var(--cell)', 'rx="10" stroke="var(--edge2)"') +
          `<path d="M44 90L86 64L142 36" fill="none" stroke="var(--amber)" stroke-width="2" stroke-dasharray="4 3"/>` +
          pond(44, 90, 0.9, (L, c, x, y, col) => L.drawTadpole(c, x, y, -0.55, col)) +
          `<circle cx="86" cy="64" r="5" fill="var(--accent)"/>` +
          `<circle cx="142" cy="36" r="11" fill="none" stroke="var(--amber)" stroke-width="1.5" stroke-dasharray="3 2"/>` +
          pond(142, 36, 0.8, (L, c, x, y, col) => L.drawLilypad(c, x, y, 13, col, { flower: true, seed: 7 })) +
          [[128, 22], [142, 22], [156, 22], [128, 36], [156, 36], [128, 50], [142, 50], [156, 50]].map(([x, y]) =>
            `<circle cx="${x}" cy="${y}" r="3.5" fill="none" stroke="#74d4e5" stroke-width="1.5"/>`
          ).join('') +
          T(110, 124, 'Teal rings: where you can land', 10.5, 'var(--mute)')
        ); }
      },
      {
        title: 'Currents, brakes & hungry ducks',
        text: '<b>Currents (➜)</b> add +1 to velocity before you steer. <b>Lily pads & cattails</b> slow each velocity component by 1. <b>Rocks & ducks</b> block—and a duck eats you if you stop slowly (|v| ≤ 1) beside it!',
        get svg() { return S(
          R(22, 24, 38, 38, '#28485d', 'rx="6" stroke="#5aa0b8"') + pond(41, 43, 1.3, (L, c, x, y, col) => L.drawCurrentArrow(c, x, y, 1, 0, '#b6e0e6')) + T(41, 78, 'Current +1', 10, 'var(--mute)') +
          R(90, 24, 38, 38, 'var(--cell)', 'rx="6" stroke="var(--edge2)"') + pond(109, 43, 1, (L, c, x, y, col) => L.drawLilypad(c, x, y, 13, col, { seed: 4 })) + T(109, 78, 'Pad slows −1', 10, 'var(--mute)') +
          R(158, 24, 38, 38, 'var(--cell)', 'rx="6" stroke="#ff7885" stroke-width="2"') + pond(177, 43, 0.95, (L, c, x, y, col) => L.drawDuck(c, x, y, col, 1)) + T(177, 78, 'Duck danger', 10, '#d6405a')
        ); }
      },
      {
        title: 'Soft Landing',
        text: 'With <b>Soft Landing</b> on, you must land right on the goal lilypad gently (<b>|vx| ≤ 1</b> and <b>|vy| ≤ 1</b>)—passing over it too fast won’t count!',
        get svg() { return S(
          `<circle cx="72" cy="56" r="20" fill="none" stroke="var(--amber)" stroke-width="2" stroke-dasharray="4 3"/>` +
          pond(72, 56, 1.3, (L, c, x, y, col) => L.drawLilypad(c, x, y, 14, col, { flower: true, seed: 7 })) +
          T(152, 46, 'Goal velocity:', 11.5) + T(152, 66, '|vx| ≤ 1, |vy| ≤ 1', 13, 'var(--accent)') +
          T(110, 98, 'Click a ring, use the 3×3 pad,', 10.5, 'var(--mute)') + T(110, 114, 'or keys QWE / ASD / ZXC', 10.5, 'var(--mute)')
        ); }
      }
    ]
  },
  'number-playground': {
    name: 'Number Playground',
    hubDescription: 'A mini sudoku: place 1 to 6 in every row, column and box of a 6×6 grid.',
    sub: 'A mini sudoku: fill the grid so every row, column and box holds 1 to 6.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>1</kbd>–<kbd>6</kbd> place · <kbd>⌫</kbd> erase · <kbd>N</kbd> notes',
    goal: 'Fill every row, column and box with 1 through 6 once.',
    levelTip: '',
    diffTip: '',
    rules: [
      'Every row and every column holds 1 to 6 exactly once.',
      'Every 2×3 box holds 1 to 6 exactly once.',
      'Select a cell, then tap a number or type it. Arrow keys move, Backspace erases, N toggles notes.'
    ],
    printRules: [
      'Fill every row and column with the numbers 1 to 6.',
      'Each outlined 2×3 box also holds 1 to 6.'
    ],
    walkthrough: [
      {
        title: '1 to 6 in every row, column & box',
        text: 'Fill the 6×6 grid so the numbers <b>1 through 6</b> appear once in every row, every column, and every outlined <b>2×3 box</b>.',
        svg: S(
          R(56, 12, 108, 108, '#f3ecdf', 'rx="4" stroke="#17132b" stroke-width="2"') +
          `<path d="M110 12V120M56 48H164M56 84H164" stroke="#17132b" stroke-width="2.5"/>` +
          `<path d="M74 12V120M92 12V120M128 12V120M146 12V120M56 30H164M56 66H164M56 102H164" stroke="#b9ad96" stroke-width=".8"/>` +
          R(56, 12, 54, 36, 'rgba(255,195,90,.28)') +
          T(65, 21, '1', 10, '#17132b') + T(83, 21, '4', 10, '#17132b') + T(101, 21, '6', 10, '#17132b') +
          T(65, 39, '2', 10, '#17132b') + T(83, 39, '5', 10, '#17132b') + T(101, 39, '3', 10, '#17132b')
        )
      },
      {
        title: 'Use Notes for candidates',
        text: 'Tap <b>Notes off → Notes on</b> (or press <b>N</b>) to pencil small candidate numbers into empty squares. Placing a number clears matching notes automatically.',
        svg: S(
          R(40, 26, 56, 56, '#f3ecdf', 'rx="6" stroke="var(--amber)" stroke-width="3"') +
          T(52, 42, '2', 11, '#574f73') + T(68, 42, '5', 11, '#574f73') + T(84, 68, '6', 11, '#574f73') +
          arrow(104, 54, 124, 54) +
          R(132, 26, 56, 56, '#e2d9c6', 'rx="6" stroke="#17132b" stroke-width="2"') + T(160, 54, '5', 24, '#17132b') +
          T(68, 102, 'Notes mode', 11, 'var(--mute)') + T(160, 102, 'Placed number', 11, 'var(--mute)')
        )
      },
      {
        title: 'Stuck? Check & Hint explain why',
        text: '<b>Check</b> is free and marks wrong numbers in red. <b>Hint</b> finds the next logical deduction and highlights the squares it used.',
        svg: S(
          R(48, 36, 56, 36, 'var(--btn)', 'rx="8" stroke="var(--edge2)"') + T(76, 54, 'Check', 12) +
          R(116, 36, 56, 36, 'var(--amber)', 'rx="8"') + T(144, 54, 'Hint', 12, '#2a1b05') +
          T(110, 98, 'A hint explains its logic', 11, 'var(--mute)')
        )
      }
    ]
  },
  'path': { //TODO: review and revise wording
    name: 'Path',
    winTitle: 'Path complete.',
    hubDescription: 'Draw one line through every square, passing the numbers in order.',
    sub: 'Draw one unbroken line through every square, passing the numbers in order.',
    keys: '<kbd>←↑↓→</kbd> draw from the end of the line, or back along it to erase',
    goal: 'Draw one line through every square from 1 to the last number.',
    levelTip: '',
    diffTip: '',
    rules: [
      'Start on 1 and draw through neighboring squares, up, down, left or right.',
      'Pass through the numbers in order and finish on the last one.',
      'Fill every square exactly once. The line cannot cross a wall.',
      'Drag back over your line to undo part of it.'
    ],
    printRules: [
      'Draw one line through every square, moving up, down, left or right.',
      'Start at 1, pass the numbers in order, and finish on the highest.',
      'The line never crosses itself or a thick wall.'
    ],
    walkthrough: [
      {
        title: 'Visit every square in order',
        text: 'Draw <b>one unbroken line</b> through every square on the board. Start on <b>1</b>, hit the numbers in order, and finish on the highest number.',
        svg: S(
          grid(58, 12, 4, 26) +
          `<path d="M71 25H149V51H71V77H149V103H71" fill="none" stroke="var(--amber)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` +
          [[71, 25, 1, 1], [97, 51, 2, 1], [123, 77, 3, 1], [71, 103, 4, 0]].map(([x, y, v, on]) =>
            `<circle cx="${x}" cy="${y}" r="9" fill="${on ? 'var(--amber)' : 'var(--bg)'}" stroke="var(--amber)" stroke-width="2"/>` +
            T(x, y, v, 11, on ? '#17132b' : 'var(--ink)')
          ).join('')
        )
      },
      {
        title: 'No skipping, crossing, or walls',
        text: 'Move up, down, left, or right only. The line cannot cross itself, leave empty squares, or pass through a <b>thick wall</b>.',
        svg: S(
          grid(20, 18, 3, 26) +
          `<path d="M33 31H85V57" fill="none" stroke="var(--amber)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="M46 44V70" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/>` +
          badge(59, 110, true) +
          grid(122, 18, 3, 26) +
          `<path d="M135 31H161V57H135" fill="none" stroke="var(--amber)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="M148 18V44" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/>` +
          T(161, 31, '✕', 14, '#c92238') +
          badge(161, 110, false)
        )
      },
      {
        title: 'Drag to draw or rewind',
        text: 'Drag from the end of your line to extend it. Drag back over any square already in your line to <b>rewind</b> to that spot.',
        svg: S(
          grid(42, 16, 3, 30) +
          `<path d="M57 31H117V61H87" fill="none" stroke="var(--amber)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<circle cx="57" cy="31" r="10" fill="var(--amber)"/>` + T(57, 31, '1', 12, '#17132b') +
          `<circle cx="87" cy="61" r="7" fill="#fff1c9"/>` +
          T(174, 52, 'Tap/drag back', 11, 'var(--mute)') + T(174, 68, 'to rewind', 11, 'var(--mute)')
        )
      }
    ]
  },
  'pigeon-plotter': { //TODO: review and revise wording
    name: 'Pigeon Plotter',
    winTitle: 'Every pigeon has its perch.',
    hubDescription: 'Perch pigeons evenly by row, column and region, guided by neighbor counts.',
    sub: 'Place pigeons so every row, column and region holds three, guided by the counts around each clue.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>Space</kbd> cycle',
    weekNote: 'The daily plot is 9×9. Easy, medium and hard days take turns through the week.',
    goal: 'Place pigeons to meet every row, column, region and clue.',
    levelTip: '',
    diffTip: '',
    rules: [
      'Every row, column and outlined region holds exactly three pigeons (two on the smaller grids).',
      'A number counts the pigeons in the eight squares around it, diagonals included. Numbered squares never hold a pigeon.',
      'Variants add regions: Diagonal adds both long diagonals, Shaded adds the four shaded windows, Centers adds one group made of the middle square of every box, and Pieces swaps the boxes for jigsaw pieces.',
      'Tap a number whose pigeons are all placed to dot the rest of its neighbors (see Options).',
      'Tap once for a dot meaning no pigeon, twice for a pigeon, three times to clear. Drag to dot many squares.'
    ],
    printRules: ({ k, diag, shaded, mid }) => {
      const rules = [
        `Mark ${k} pigeons in every row, column and outlined region.`,
        'A circled number counts the pigeons in the eight squares around it. Numbered squares hold no pigeon.'
      ];
      if (diag) rules.push(`Both dashed diagonals also hold ${k} pigeons.`);
      if (shaded) rules.push(mid
        ? `The nine grey middle squares also hold ${k} pigeons between them.`
        : `Each grey 3×3 window also holds ${k} pigeons.`);
      return rules;
    },
    walkthrough: [
      {
        title: 'Balance the pigeons',
        text: 'Place <b>3 pigeons</b> in every row, every column, and every thick-bordered region on 9×9 boards, and <b>2</b> on smaller ones.',
        svg: S(
          R(65, 6, 90, 90, '#efe8d8', 'rx="4" stroke="#17132b" stroke-width="2"') +
          `<path d="M110 6V96M65 36H155M65 66H155" stroke="#17132b" stroke-width="2.5"/>` +
          `<path d="M80 6V96M95 6V96M125 6V96M140 6V96M65 21H155M65 51H155M65 81H155" stroke="#b9ad96" stroke-width=".8"/>` +
          [[0, 0], [0, 3], [1, 2], [1, 5], [2, 1], [2, 4], [3, 0], [3, 3], [4, 2], [4, 5], [5, 1], [5, 4]].map(([r, c]) => pigeon(72.5 + c * 15, 13.5 + r * 15, 14)
          ).join('') +
          T(110, 116, '6×6: 2 per row, column & region', 10.5, 'var(--mute)')
        )
      },
      {
        title: 'Number clues count all 8 neighbours',
        text: 'A number counts pigeons in the <b>8 squares around it</b> (diagonals included). <b>Numbered squares never hold a pigeon.</b>',
        svg: S(
          R(34, 18, 84, 84, '#efe8d8', 'rx="4" stroke="#17132b" stroke-width="2"') +
          `<path d="M62 18V102M90 18V102M34 46H118M34 74H118" stroke="#b9ad96" stroke-width="1"/>` +
          R(62, 46, 28, 28, '#d6ccb6') + T(76, 60, '3', 15, '#17132b') +
          [[48, 32], [104, 32], [48, 88]].map(([x, y]) => pigeon(x, y, 24)).join('') +
          T(168, 46, '3 pigeons in', 11) + T(168, 62, 'surrounding 8', 11) + T(168, 78, '(incl. corners)', 10.5, 'var(--mute)')
        )
      },
      {
        title: 'Tap, drag dots & variants',
        text: 'Tap once for a <b>dot</b> (no pigeon), twice for a <b>pigeon</b>. Tap a satisfied clue number to dot its empty neighbours. Variants add Diagonal, Shaded, Centers, or Pieces.',
        svg: S(
          R(26, 32, 42, 42, '#efe8d8', 'rx="6"') + `<circle cx="47" cy="53" r="4" fill="#8f86a8"/>` +
          R(88, 32, 42, 42, '#efe8d8', 'rx="6"') + pigeon(109, 53, 34) +
          R(150, 32, 42, 42, '#dccbe9', 'rx="6" stroke="#17132b" stroke-width="1.5"') + T(171, 53, '2', 16, '#17132b') +
          T(47, 94, '1. Dot (empty)', 10.5, 'var(--mute)') + T(109, 94, '2. Pigeon', 10.5, 'var(--mute)') + T(171, 94, 'Tap met clue', 10.5, 'var(--mute)')
        )
      }
    ]
  },
  'pollinator-parade': {
    name: 'Pollinator Parade',
    winTitle: 'All flower beds pollinated with zero line repeats!',
    hubDescription: 'Fill the hexagonal grid, and help the worker bees reach every flower bed.',
    sub: 'Fill the garden hexes without line repeats, guiding bee flight trails to each flower bed.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>1–7</kbd> place · <kbd>N</kbd> notes · <kbd>⌫</kbd> clear',
    weekNote: 'The Meadow is the daily on Sunday, Tuesday and Thursday; the Garden on the other days. Its hard days are Pigeon Plotter’s easy days, and the reverse.',
    intro: 'Every puzzle has exactly one solution. Tap a hex to begin.',
    goal: 'Fill the garden and satisfy every flower bed pollination rule.',
    levelTip: '',
    diffTip: '',
    rules: [
      'No line repeats: fill every open hex with a digit (1–5 in the Garden, 1–7 in the Meadow). Digits cannot repeat along any straight line in all three directions (—, \\, /).',
      'Bee flight trails: adjacent numbers that differ by ±1 automatically link into a golden flight trail (e.g. 2–3-2-1).',
      'Flower beds hold no numbers. Every flower bed must meet its pollination rule. A rule asks for either a specific kind of flight trail touching the bed or something about the six hexes around it. Every puzzle gives its beds different rules, so read each card.'
    ],
    printRules: ({ maxD }) => [
      `Fill open hexes with numbers 1 to ${maxD}. Numbers cannot repeat along any straight line in all three directions (—, \\, /).`,
      'Adjacent numbers differing by ±1 link into flight trails. Grey squares are givens; black squares are Flower Beds.'
    ],
    walkthrough: [
      {
        title: 'No repeats on any hex line',
        text: 'Fill every open hex with <b>1–5</b> (Garden) or <b>1–7</b> (Meadow). Digits cannot repeat along any straight line in all three directions (<b>—, \\, /</b>).',
        svg: S(
          `<polygon points="110,16 146,36 146,76 110,96 74,76 74,36" fill="var(--cell)" stroke="var(--edge2)" stroke-width="2"/>` +
          `<path d="M54 56H166M82 22L138 90M138 22L82 90" stroke="#7aa4ff" stroke-width="2" stroke-dasharray="4 3"/>` +
          `<circle cx="110" cy="56" r="13" fill="var(--bg)" stroke="var(--accent)" stroke-width="2"/>` + T(110, 56, '3', 14, 'var(--accent)') +
          T(110, 114, 'Unique along all 3 line directions', 11, 'var(--mute)')
        )
      },
      {
        title: 'Golden flight trails (±1)',
        text: 'Touching hexes whose numbers differ by <b>1</b> (like 2–3–4 or 3–2–3) automatically link into a golden flight trail.',
        svg: S(
          [[52, 56, 2], [90, 56, 3], [128, 56, 4], [166, 56, 3]].map(([x, y, v]) =>
            `<polygon points="${x},${y - 20} ${x + 17},${y - 10} ${x + 17},${y + 10} ${x},${y + 20} ${x - 17},${y + 10} ${x - 17},${y - 10}" fill="var(--cell)" stroke="var(--edge2)" stroke-width="2"/>`
          ).join('') +
          `<path d="M52 56H166" stroke="var(--amber)" stroke-width="5" stroke-linecap="round"/>` +
          [[52, 56, 2], [90, 56, 3], [128, 56, 4], [166, 56, 3]].map(([x, y, v]) =>
            `<circle cx="${x}" cy="${y}" r="10" fill="var(--bg)"/>` + T(x, y, v, 12, 'var(--accent)')
          ).join('') +
          T(110, 102, 'Consecutive neighbours (±1) form trails', 11, 'var(--mute)')
        )
      },
      {
        title: 'Pollinate every flower bed',
        text: 'Coloured <b>flower beds</b> hold no numbers. Tap a flower bed (or its side card) to see its goal and highlight the trails or ring of 6 hexes around it.',
        svg: S(
          `<polygon points="74,32 94,44 94,68 74,80 54,68 54,44" fill="#d94b43" stroke="#991b1b" stroke-width="2"/>` +
          T(74, 56, '✿', 20, '#fff') +
          `<circle cx="94" cy="70" r="8" fill="#047857" stroke="#fff" stroke-width="1.5"/>` + T(94, 70, '✓', 10, '#fff') +
          R(116, 28, 86, 58, 'var(--bg2)', 'rx="8" stroke="var(--accent)" stroke-width="1.5"') +
          T(159, 46, 'Poppy Bed', 12, 'var(--ink)') +
          T(159, 66, 'Touches a trail', 10.5, 'var(--mute)') +
          T(159, 78, 'of Length 4+', 10.5, 'var(--accent)')
        )
      }
    ]
  },
  'pond-boats': { //TODO: review and revise wording
    name: 'Pond Boats',
    winTitle: 'Every boat found.',
    hubDescription: 'Find the hidden boats from the counts along each row and column.',
    sub: 'Find the hidden boats from the counts along each row and column.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>Space</kbd> cycle',
    intro: 'Every puzzle has exactly one solution. Gold pieces and waves are given.',
    goal: 'Place the listed fleet and match every row and column count.',
    levelTip: '',
    diffTip: '',
    rules: [
      'The boats listed below are hidden in the grid, each in a straight line.',
      'Numbers give how many boat squares sit in each row and column. Once a number turns gold, tap it to fill the rest of its line with water.',
      'Boats never touch, not even at a corner.',
      'Given squares show their shape: a round one-square boat, a square middle piece, or an end that is flat on the side its boat continues. A small square is part of a boat, shape unknown.',
      'Tap once for boat, twice for water, three times to clear; drag to paint water.'
    ],
    printRules: [
      'Hide every boat in the grid, each boat in a straight line across or down. Numbers count boat squares per row and column.',
      'Boats never touch, not even at a corner. Waves are water.',
      'Black pieces show their shape: circle = one-square boat, square = middle, flat side = the boat continues that way. A small square is a boat whose shape is unknown.'
    ],
    walkthrough: [
      {
        title: 'Find the hidden fleet',
        text: 'Place the listed boats in straight lines (across or down). Row and column numbers count how many <b>boat squares</b> belong in each line.',
        svg: S(
          T(66, 18, '1', 12) + T(90, 18, '1', 12) + T(114, 18, '0', 12) + T(138, 18, '3', 12, 'var(--accent)') +
          T(38, 40, '2', 12, 'var(--accent)') + T(38, 64, '1', 12) + T(38, 88, '1', 12) + T(38, 112, '1', 12) +
          grid(54, 28, 4, 24) +
          R(58, 32, 40, 16, 'var(--amber)', 'rx="8"') +
          R(130, 56, 16, 64, 'var(--ink)', 'rx="8"') +
          T(186, 62, '2-boat &', 11) + T(186, 78, '3-boat', 11)
        )
      },
      {
        title: 'Boats never touch',
        text: 'No two boats may touch each other—not side-by-side and <b>not even at a corner</b>.',
        svg: S(
          grid(20, 18, 3, 24) + R(24, 22, 40, 16, 'var(--ink)', 'rx="8"') + `<circle cx="80" cy="78" r="7" fill="var(--ink)"/>` + badge(56, 108, true) +
          grid(124, 18, 3, 24) + R(128, 22, 40, 16, 'var(--ink)', 'rx="8"') + `<circle cx="184" cy="54" r="7" fill="var(--ink)"/>` + T(172, 42, '✕', 13, '#c92238') + badge(160, 108, false)
        )
      },
      {
        title: 'Read the given shapes',
        text: '<b>Circle</b> = 1-square boat · <b>Rounded end</b> = flat side continues · <b>Square</b> = middle piece · <b>Small square</b> = boat, direction unknown. Tap a gold count to fill water.',
        svg: S(
          `<circle cx="38" cy="46" r="10" fill="var(--amber)"/>` + T(38, 76, '1-boat', 10.5, 'var(--mute)') +
          R(72, 36, 18, 20, 'var(--amber)', 'rx="9"') + R(81, 36, 12, 20, 'var(--amber)') + T(84, 76, 'End', 10.5, 'var(--mute)') +
          R(122, 36, 20, 20, 'var(--amber)', 'rx="2"') + T(132, 76, 'Middle', 10.5, 'var(--mute)') +
          R(170, 40, 12, 12, 'var(--amber)', 'rx="1"') + T(176, 76, 'Unknown', 10.5, 'var(--mute)')
        )
      }
    ]
  },
  'squirrel-tricks': { //TODO: review and revise wording
    name: 'Squirrel Tricks',
    winTitle: 'Hand reconstructed.',
    hubDescription: 'Rebuild a hand of trick-taking cards: follow suit, track voids, crown each winner.',
    sub: 'Rebuild a whole card game by pure deduction: follow suit, track voids and crown each trick’s winner.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>1</kbd>–<kbd>4</kbd> suit (<span data-sq-all></span>) then <kbd>J Q K A</kbd> card (<kbd>9</kbd> <kbd>0</kbd> in 5×5, <kbd>*</kbd> <span data-sq-jn></span><span data-sq-doekey></span>) · <kbd>N</kbd> notes · <kbd>⌫</kbd> erase',
    weekNote: 'Hard and easy days take turns through the week.',
    intro: 'Every puzzle has exactly one solution. Outlined squares are given.',
    goal: 'Reconstruct every card in a valid set of tricks.',
    levelTip: '',
    diffTip: '',
    rules: [
      'In the puzzle grid, each row is a trick (played top to bottom) and each column is a player’s hand. Every card in the deck appears once in the grid. Fill each square with the card played there—there is only one valid solution.',
      'Player Andy leads trick 1. After that, the winner of each trick leads the next trick.',
      'The lead card (indicated with "1st") sets the lead suit. A player holding that suit must play it; only a player with none left may play another suit, including trump.',
      'The trump suit is <span data-sq-t></span>. The highest <span data-sq-t></span> always wins the trick. With no trump played, the highest card of the lead suit wins (A &gt; K &gt; Q &gt; J, plus 10 &gt; 9 in 5×5). Other suits never win.',
      'In 5×5, the <span data-sq-j></span> is the highest trump card. It counts as a <span data-sq-t></span>: players can lead it, follow a <span data-sq-t></span> lead with it, or play it when void of the lead suit.',
      'Clues: a crown in the grid marks the player who won that trick, <b>Won w/</b> names the rank or suit of a trick’s winning card, <b>Void</b> is a suit missing from a hand, a count like <b><span data-sq-ex></span></b> is how many of that suit a hand holds, and <b>Tricks</b> is how many tricks a player wins. Outlined starter cards are given.',
      'Doe level (5×5): the <span data-sq-d></span> replaces the 9 of <span data-sq-t></span>. It has no suit and never wins. Any player may play it on any trick, even one who holds the led suit, so playing it shows no void. If it is led, the next player sets the led suit and plays freely. It does not count toward a Void or a suit count.',
      'To solve the puzzle, tap a square in the grid, then select a card from the deck. Turn on Notes to pencil in candidates.'
    ],
    printRules: ({ n, trumpLabel, buckLabel, doe }) => [
      'Each card appears once. Rows are tricks, top to bottom; columns are players. Grey squares are given.',
      'Andy leads T1; each trick’s winner leads the next. Follow the led suit if able.',
      `${trumpLabel} is trump; otherwise the highest led-suit card wins${n === 5 ? `. ${buckLabel} is highest trump and counts as ${trumpLabel}` : ''}.`,
      `Void = suit missing; 2 ${trumpLabel} = count held; Won = tricks won. Cross off cards as you place them.`,
      ...(doe ? ['Doe has no suit and never wins. Play it at any time, even while holding the led suit, without proving a void; if led, the next player chooses suit and plays freely.'] : [])
    ],
    walkthrough: [
      {
        title: 'Rebuild the card game',
        text: 'Each row is a <b>trick</b> (top to bottom) and each column is a <b>player’s hand</b>. Every card in the deck is used once. <b>Andy leads T1</b>; each trick’s winner leads the next.',
        svg: S(
          R(22, 16, 176, 92, 'var(--bg2)', 'rx="8" stroke="var(--edge2)"') +
          T(56, 28, 'Andy', 10.5) + T(96, 28, 'Bess', 10.5) + T(136, 28, 'Carl', 10.5) + T(176, 28, 'Dana', 10.5) +
          T(32, 52, 'T1', 10, 'var(--mute)') + T(32, 84, 'T2', 10, 'var(--mute)') +
          R(44, 38, 24, 26, '#f7f1e3', 'rx="4" stroke="var(--amber)" stroke-width="2"') + T(51, 51, 'Q', 10, '#c92238') + suit(1, 56, 45, 11) +
          R(84, 38, 24, 26, '#f7f1e3', 'rx="4"') + T(91, 51, 'K', 10, '#c92238') + suit(1, 96, 45, 11) +
          R(124, 38, 24, 26, '#f7f1e3', 'rx="4"') + T(131, 51, 'J', 10, '#c92238') + suit(1, 136, 45, 11) +
          R(164, 38, 24, 26, '#f7f1e3', 'rx="4"') + T(171, 51, 'A', 10, '#c92238') + suit(1, 176, 45, 11) +
          `<path d="M176 66L176 74" stroke="var(--amber)" stroke-width="2"/>` +
          R(164, 72, 24, 26, 'var(--cell)', 'rx="4" stroke="var(--amber)" stroke-width="1.5" stroke-dasharray="3 2"') + T(176, 85, '1st', 9, 'var(--accent)')
        )
      },
      {
        title: 'Follow suit & Squirrel trump',
        text: 'Players must <b>follow the led suit</b> if they hold it. Playing another suit proves they are <b>void</b> in the led suit! Highest <b>♠ Squirrel (trump)</b> wins; otherwise highest led suit wins.',
        svg: S(
          R(22, 20, 176, 48, 'var(--bg2)', 'rx="8" stroke="var(--edge2)"') +
          T(42, 44, 'Led:', 11, '#d6405a') + suit(1, 56, 37, 14, '#d6405a') +
          R(78, 30, 26, 28, '#f7f1e3', 'rx="4"') + T(86, 44, 'K', 11, '#c92238') + suit(1, 91, 38, 11) +
          R(114, 30, 26, 28, '#f7f1e3', 'rx="4"') + T(122, 44, 'J', 11, '#1d1836') + suit(0, 127, 38, 11) +
          R(150, 30, 34, 28, 'var(--btn)', 'rx="4" stroke="var(--amber)"') + T(167, 44, 'Wins!', 10, 'var(--accent)') +
          T(70, 88, 'Playing', 11, 'var(--mute)') + suit(0, 93, 81, 13, 'var(--mute)') + T(128, 88, 'on a', 11, 'var(--mute)') + suit(1, 144, 81, 13, 'var(--mute)') + T(170, 88, 'lead', 11, 'var(--mute)') +
          T(100, 108, 'means Void', 11, 'var(--mute)') + suit(1, 135, 101, 13, 'var(--mute)')
        )
      },
      {
        title: 'Hand & row clues',
        text: '<b>Crowns</b> show who won a trick. Bottom clues show <b>Void</b> suits, exact suit counts (<b>2♠</b>), and <b>Tricks</b> won. Row clues (<b>Won w/</b>) describe the winning card.',
        svg: S(
          R(24, 24, 52, 28, 'var(--btn)', 'rx="6" stroke="var(--edge2)"') + T(44, 38, 'Void', 11, '#d6405a') + suit(1, 59, 31, 14, '#d6405a') +
          R(84, 24, 52, 28, 'var(--btn)', 'rx="6" stroke="var(--edge2)"') + T(95, 38, '2', 11) + suit(0, 99, 31, 14, 'var(--ink)') + T(121, 38, '1', 11) + suit(3, 125, 31, 14, 'var(--ink)') +
          R(144, 24, 52, 28, 'var(--btn)', 'rx="6" stroke="var(--edge2)"') + T(170, 38, 'Tricks: 2', 10.5) +
          T(110, 80, 'Tap a square, then', 11, 'var(--mute)') + T(110, 96, 'a card in the deck below', 11, 'var(--mute)')
        )
      },
      {
        title: 'Special cards in 5×5 & Doe',
        text: 'In 5×5, the <b>Buck</b> is the highest trump (♠). On the <b>5×5 Doe</b> level, the <b>Doe</b> replaces 9♠, has no suit, never wins, and can be played anytime without proving a void.',
        svg: S(
          R(34, 26, 62, 54, '#ffe8aa', 'rx="8" stroke="#d89c28" stroke-width="2"') +
          special('BUCK_PATH', 49, 28, 32, '#6e3a00') + T(65, 68, 'Buck', 13, '#6e3a00') +
          T(58, 95, 'Top', 11, 'var(--mute)') + suit(0, 72, 88, 14, 'var(--mute)') +
          R(124, 26, 62, 54, '#dff1c9', 'rx="8" stroke="#7fb04f" stroke-width="2"') +
          special('DOE_PATH', 139, 28, 32, '#2c5b16') + T(155, 68, 'Doe', 13, '#2c5b16') +
          T(155, 95, 'No suit', 11, 'var(--mute)') +
          T(110, 117, 'Doe never wins & proves no void', 11, 'var(--mute)')
        )
      }
    ]
  },
  'water-works': { //TODO: review and revise wording
    name: 'Water Works',
    winTitle: 'The water is flowing.',
    hubDescription: 'Run one pipe from inlet to drain, matching the count for every row and column.',
    sub: 'Run one pipe from the inlet on the left to the drain at the bottom. The numbers count pipe squares in each row and column.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>⇧</kbd>+arrow lay or lift pipe · <kbd>Space</kbd> mark',
    goal: 'Build one continuous pipe from the inlet to the drain.',
    levelTip: '',
    diffTip: '',
    rules: [
      'One pipe runs from the inlet on the left to the drain on the bottom, never branching or crossing itself. Shaded squares hold fixed pieces, and the pipe ends leading out of them are laid for you.',
      'Each number says how many squares in that row or column hold pipe. Water fills every piece joined to the inlet. Once a number turns gold, tap it to cross out the rest of its line.',
      'Drag across squares to lay pipe. Start a drag on an existing joint to lift pipe instead.',
      'Tap near a square’s edge to lay a single pipe end there, handy for guesses. Tap a piece of pipe to remove it. Tap the middle of an empty square to join it to pipe ends pointing at it, or to cycle × (no pipe), ● (pipe here) and blank. An amber band marks an open end that still needs a partner.'
    ],
    printRules: [
      'Draw one pipe from the arrow on the left to the arrow at the bottom, joining square centers.',
      'It never branches or crosses itself. Shaded pieces are already laid.',
      'Each number counts the squares holding pipe in its row or column.'
    ],
    walkthrough: [
      {
        title: 'Connect inlet to drain',
        text: 'Run <b>one continuous pipe</b> from the inlet on the left to the drain at the bottom. No branches, closed loops, or dead ends.',
        svg: S(
          grid(42, 16, 4, 24) +
          at(42, 16, 24, 1, PZ_ART.water.pipes('<path d="M0 1.5H.5Q1 1.5 1 2Q1 3 1.5 3H2.5Q3 3 3 3.5V4"/>', '<path d="M0 1.5H.5Q1 1.5 1 2Q1 3 1.5 3H2.5Q3 3 3 3.5V4"/>', () => '')) +
          R(30, 44, 6, 16, 'var(--amber)', 'rx="2"') + R(106, 114, 16, 6, 'var(--amber)', 'rx="2"') +
          T(174, 48, 'Inlet → Drain', 12) + T(174, 68, '1 unbroken path', 11, 'var(--mute)')
        )
      },
      {
        title: 'Row & column counts',
        text: 'The numbers along the top and left count how many squares hold pipe in each row or column. Tap a <b>gold number</b> to cross out the remaining empty squares.',
        svg: S(
          T(66, 22, '1', 12) + T(90, 22, '1', 12) + T(114, 22, '3', 12, 'var(--accent)') +
          T(34, 44, '3', 12, 'var(--accent)') + T(34, 68, '1', 12) + T(34, 92, '1', 12) +
          grid(54, 32, 3, 24) +
          at(54, 32, 24, 1, PZ_ART.water.pipes('<path d="M0 .5H2.5V3"/>', '<path d="M0 .5H2.5V3"/>', () => '')) +
          T(168, 56, '3 pipe squares', 11) + T(168, 72, 'in top row ✓', 11, 'var(--accent)')
        )
      },
      {
        title: 'Drag, mark, or lay guess ends',
        text: 'Drag across squares to lay or lift pipe. Tap near a square’s <b>edge</b> to lay a single pipe end, or tap its <b>center</b> to cycle × / ● / clear.',
        svg: S(
          R(26, 32, 42, 42, 'var(--cell)', 'rx="7" stroke="var(--edge2)"') + at(26, 32, 42, 1, PZ_ART.water.pipes('<path d="M.5 .5H1"/>', '', () => '')) + R(63, 42, 4, 22, 'var(--amber)', 'rx="1"') +
          R(88, 32, 42, 42, 'var(--cell)', 'rx="7" stroke="var(--edge2)"') + `<path d="M103 47l12 12m0-12l-12 12" stroke="var(--mute)" stroke-width="2.5" stroke-linecap="round"/>` +
          R(150, 32, 42, 42, 'var(--cell)', 'rx="7" stroke="var(--edge2)"') + `<circle cx="171" cy="53" r="6" fill="none" stroke="var(--ink)" stroke-width="2.5"/>` +
          T(47, 94, 'Edge: open end', 10.5, 'var(--mute)') + T(109, 94, 'No pipe', 10.5, 'var(--mute)') + T(171, 94, 'Pipe here', 10.5, 'var(--mute)')
        )
      }
    ]
  },
  'word-garden': { //TODO: review and revise wording
    name: 'Word Garden',
    winTitle: 'Every word found.',
    hubDescription: 'Trace the hidden words that wind through and fill the grid.',
    sub: 'Find the hidden words that wind through the grid. Together they use every letter.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>Space</kbd> start or finish a word',
    intro: 'The blanks show each word’s length.',
    goal: 'Find the hidden words that use every letter exactly once.',
    levelTip: '',
    diffTip: '',
    rules: [
      'Drag through neighboring letters, up, down, left or right, to spell a word.',
      'Each letter belongs to exactly one word, and the words fill the whole grid.',
      'Tap a found word to release its letters. Hint traces the word that is easiest to pin down and says why.'
    ],
    printRules: [
      'Every letter belongs to exactly one hidden word; black squares are not used.',
      'Words wind through neighboring squares, up, down, left or right.',
      'The boxes give the length of each word.'
    ],
    walkthrough: [
      {
        title: 'Trace words to fill the grid',
        text: 'Connect neighbouring letters (up, down, left, or right) to spell the hidden words. Together they use <b>every letter</b> once.',
        svg: S(
          grid(20, 14, 4, 25, '#f3ecdf', '#17132b') +
          R(22, 16, 21, 21, '#86acdf', 'rx="4"') + R(47, 16, 21, 21, '#86acdf', 'rx="4"') +
          R(72, 16, 21, 21, '#86acdf', 'rx="4"') + R(97, 16, 21, 21, '#86acdf', 'rx="4"') +
          'FERNMOSSREEDLILY'.split('').map((ch, i) => T(32 + (i % 4) * 25, 26 + Math.floor(i / 4) * 25, ch, 12, '#17132b')).join('') +
          `<path d="M32 26H107" stroke="#17132b" stroke-width="3" opacity=".45" stroke-linecap="round"/>` +
          T(172, 46, 'No diagonals', 11) + T(172, 66, 'Bigger grids', 11, 'var(--mute)') + T(172, 80, 'have walls', 11, 'var(--mute)')
        )
      },
      {
        title: 'Watch the word lengths',
        text: 'The row boxes under <b>Hidden words</b> show every word’s length and fill in live as you drag through letters.',
        svg: S(
          [0, 1, 2, 3].map(i => R(34 + i * 30, 32, 26, 30, 'var(--amber)', 'rx="5"') + T(47 + i * 30, 47, 'FERN'[i], 14, '#17132b')).join('') +
          [0, 1, 2, 3, 4].map(i => R(34 + i * 30, 74, 26, 30, 'var(--cell)', 'rx="5" stroke="var(--edge2)"')).join('') +
          T(110, 18, 'Live match as you trace', 11, 'var(--mute)')
        )
      },
      {
        title: 'Tap a found word to release it',
        text: 'If a word uses letters needed elsewhere, <b>tap any square of that coloured word</b> to release it back to the board.',
        svg: S(
          [0, 1, 2, 3].map(i => R(50 + i * 30, 42, 26, 26, '#e8a0b8', 'rx="5"') + T(63 + i * 30, 55, 'MOSS'[i], 13, '#17132b')).join('') +
          T(110, 92, 'Tap any letter of a found word to undo it', 11, 'var(--mute)')
        )
      }
    ]
  }
};
