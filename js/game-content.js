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
   printRules      Required. Array of strings for the "Print rules" option on print cards. Shorter and
                   plain text (a print card cannot show interactive wording such as "tap" or "drag").
                   May be a function of the puzzle, e.g. ({q,three})=>[...], when the text depends on the level.
   levelLabel      Optional. Heading of the level picker in the New puzzle fold (for example "Size").
                   Defaults to "Level" when levelTip is set, and to no heading otherwise.
   levelTip        Optional. Text of the "?" button beside the level heading, explaining what the levels
                   change. An empty string means no button.
   diffTip         Optional. Text of the "?" button beside Difficulty (Stroll / Walk / Jog), explaining what
                   makes this game's puzzles easier or harder. An empty string means no button.
*/
window.PZ_GAME_CONTENT = {
  'acorn-stash': {
    name: 'Acorn Stash',
    hubDescription: 'Group matching neighbors until a single number is left.',
    sub: 'Merge matching neighbours until a single number is left.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>Space</kbd> pick, then merge',
    intro: 'Tap one tile, then a matching neighbour, or drag between them.',
    rules: [
      'Drag a number onto a matching number directly adjacent to it -- up, down, left or right.',
      'The two numbers add together in the destination square. The square you moved from empties.',
      'Combine until there is just one number on the board -- a single stash of acorns! Order matters, so plan ahead.'
    ],
    printRules: [
      'Merge a number into an equal neighbor (up, down, left or right). It doubles there, and its old square empties.',
      'Keep merging until only one number is left. Order matters.',
      'Tip: write each merge as an arrow and number your moves.'
    ]
  },
  'wildlife-x-ing': { //TODO: review and revise wording
    name: 'Wildlife X-ing',
    winTitle: 'Safely across.',
    hubDescription: 'Shuffle woodland animals aside and get the fox across.',
    sub: 'Get the fox to the exit.',
    keys: '<kbd>←↑↓→</kbd> move the outlined animal · <kbd>Space</kbd> next animal',
    intro: 'Check tells you how many moves the exit is from here.',
    levelTip: 'Classic is sliding animals around rocks. Burrows adds paired burrows that carry animals across the board. Doves has burrows and a linked pair of turtle doves.',
    levelLabel: 'Mode',
    diffTip: 'Difficulty is the fewest moves needed: Stroll 5 to 7, Walk 8 to 11, Jog 12 or more.',
    rules: [
      'Get the fox (orange, white-tipped tail) out at the yellow arrow.',
      'Drag an animal, or select it and use the arrow keys. It moves only forward or back along its own lane and cannot pass through anything.',
      'Rocks never move.',
      'Moving one animal any distance one way counts as one move.',
      'Burrows and Doves: each burrow has one mouth and is paired with a matching burrow. An animal going into a mouth comes out of the other, heading the way that mouth opens. The other sides are solid.',
      'Two chevrons mark a straight pair: you come out heading the same way. A curled arrow marks a turning pair: you come out heading a different way.',
      'An animal goes through a burrow one square at a time, so it can be partly on each side, and it can back out. Drag either part to push or pull it.',
      'Doves: the two turtle doves move together or not at all, one square each, in any of four directions, relative to the way each faces. A burrow can turn one dove and change how the pair moves.'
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
    ]
  },
  'flower-patch': { //TODO: review and revise wording
    name: 'Flower Patch',
    winTitle: 'The patch is in bloom.',
    hubDescription: 'Plant the bed in rectangles sized by the number each one holds.',
    sub: 'Cut the grid into rectangles, each holding one number equal to its size.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>Space</kbd> start, then plant a patch · <kbd>Esc</kbd> cancel',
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
    rules: [
      'The board is a finished Scrabble position on a small 9×9 board, and the rack holds seven tiles. Drag tiles (or tap a tile, then a square) to rebuild the board however you like.',
      'Any tile on the board can be picked up and moved. No tile that began on the board may leave it, but rack tiles can go back to the rack. Drop a tile on another to swap them.',
      'When you finish, the center star must be covered, every tile joined in one group, and every run of two or more letters (across and down) a word. Words use the dictionary of 2 to 8 letter words.',
      'Only new or changed words score. A word with the same letters on the same squares as at the start scores nothing.',
      'A bonus square counts only under a tile that came from the rack or moved from another square. A tile left where it began switches its bonus square off. Letter bonuses apply first, then word bonuses. A blank scores 0.',
      "Master is the best score either of two solvers found; one improves the board line by line, the other tears the whole board down and rebuilds it, so Master asks for a bold full remeld. Master can be beaten. Bronze is the line solver's best, but never more than 60% of Master. Silver and Gold sit between them, each step the same factor. Press Submit once you reach a medal.",
      'Pin freezes board tiles so you can experiment elsewhere. Blank tiles take any letter: select one and choose its letter.',
      'Mid Game starts with one word locked in place and Late Game with two. A locked tile shows a padlock, cannot be moved, swapped or unpinned, and has no bonus square. The medal targets are measured with the locks in place.',
      'Live score (optional, remembered) shows a badge on the last tile of every word that scores, and a running tentative score. Tiles cut off from the main group are not counted; their letter values are listed separately (their words still get a lighter badge).'
    ]
  },
  'lanterns': { //TODO: review and revise wording
    name: 'Lanterns',
    winTitle: 'All lit.',
    hubDescription: 'One lantern per row, column and coloured plot. None may touch.',
    sub: 'Hang one lantern in every row, every column and every garden plot.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>Space</kbd> cycle',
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
    ]
  },
  'lilypad-landing': { //TODO: review and revise wording
    name: 'Lilypad Landing',
    hubDescription: 'Steer the tadpole across the pond using momentum and currents to reach the lilypad.',
    sub: 'Steer the tadpole across the pond using momentum and currents to reach the lilypad.',
    keys: '<kbd>Q W E</kbd> / <kbd>A S D</kbd> / <kbd>Z X C</kbd> steer · <kbd>Space</kbd> coast (0,0)',
    intro: 'Click a teal ring or use the 3×3 pad to steer.',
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
    ]
  },
  'number-playground': {
    name: 'Number Playground',
    hubDescription: 'A mini sudoku: place 1 to 6 in every row, column and box of a 6×6 grid.',
    sub: 'A mini sudoku: fill the grid so every row, column and box holds 1 to 6.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>1</kbd>–<kbd>6</kbd> place · <kbd>⌫</kbd> erase · <kbd>N</kbd> notes',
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
    ]
  },
  'path': { //TODO: review and revise wording
    name: 'Path',
    winTitle: 'Path complete.',
    hubDescription: 'Draw one line through every square, passing the numbers in order.',
    sub: 'Draw one unbroken line through every square, passing the numbers in order.',
    keys: '<kbd>←↑↓→</kbd> draw from the end of the line, or back along it to erase',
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
    ]
  },
  'pigeon-plotter': { //TODO: review and revise wording
    name: 'Pigeon Plotter',
    winTitle: 'Every pigeon has its perch.',
    hubDescription: 'Perch pigeons evenly by row, column and region, guided by neighbor counts.',
    sub: 'Place pigeons so every row, column and region holds three, guided by the counts around each clue.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>Space</kbd> cycle',
    weekNote: 'The daily plot is 9×9. Easy, medium and hard days take turns through the week.',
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
    }
  },
  'pollinator-parade': {
    name: 'Pollinator Parade',
    winTitle: 'All flower beds pollinated with zero line repeats!',
    hubDescription: 'Fill the hexagonal grid, and help the worker bees reach every flower bed.',
    sub: 'Fill the garden hexes without line repeats, guiding bee flight trails to each flower bed.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>1–7</kbd> place · <kbd>N</kbd> notes · <kbd>⌫</kbd> clear',
    weekNote: 'The Meadow is the daily on Sunday, Tuesday and Thursday; the Garden on the other days. Its hard days are Pigeon Plotter’s easy days, and the reverse.',
    intro: 'Every puzzle has exactly one solution. Tap a hex to begin.',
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
    ]
  },
  'pond-boats': { //TODO: review and revise wording
    name: 'Pond Boats',
    winTitle: 'Every boat found.',
    hubDescription: 'Find the hidden boats from the counts along each row and column.',
    sub: 'Find the hidden boats from the counts along each row and column.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>Space</kbd> cycle',
    intro: 'Every puzzle has exactly one solution. Gold pieces and waves are given.',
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
    ]
  },
  'water-works': { //TODO: review and revise wording
    name: 'Water Works',
    winTitle: 'The water is flowing.',
    hubDescription: 'Run one pipe from inlet to drain, matching the count for every row and column.',
    sub: 'Run one pipe from the inlet on the left to the drain at the bottom. The numbers count pipe squares in each row and column.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>⇧</kbd>+arrow lay or lift pipe · <kbd>Space</kbd> mark',
    levelTip: '',
    diffTip: '',
    rules: [
      'One pipe runs from the inlet on the left to the drain on the bottom, never branching or crossing itself. Shaded squares hold fixed pieces, and the pipe ends leading out of them are laid for you.',
      'Each number says how many squares in that row or column hold pipe. Water fills every piece joined to the inlet. Once a number turns gold, tap it to cross out the rest of its line.',
      'Drag across squares to lay pipe. Start a drag on an existing joint to lift pipe instead.',
      'Tap near a square’s edge to lay a single pipe end there, handy for guesses. Tap the middle of a square to join it to pipe ends pointing at it, or to cycle × (no pipe), ● (pipe here) and blank. Tap the middle again to clear its pipe. An amber band marks an open end that still needs a partner.'
    ],
    printRules: [
      'Draw one pipe from the arrow on the left to the arrow at the bottom, joining square centers.',
      'It never branches or crosses itself. Shaded pieces are already laid.',
      'Each number counts the squares holding pipe in its row or column.'
    ]
  },
  'word-garden': { //TODO: review and revise wording
    name: 'Word Garden',
    winTitle: 'Every word found.',
    hubDescription: 'Trace the hidden words that wind through and fill the grid.',
    sub: 'Find the hidden words that wind through the grid. Together they use every letter.',
    keys: '<kbd>←↑↓→</kbd> move · <kbd>Space</kbd> start or finish a word',
    intro: 'The blanks show each word’s length.',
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
    ]
  }
};
