/* node tests/jumble-core.test.js [--quick]: Jumble Gym core checks (lexicon, validator, scorer, generator, solver, determinism) */
global.window = global;
const assert = require('assert');
require('../js/jumble-dict.js');
const J = require('../js/jumble-core.js');
J.init(window.JG_DICT, window.JG_DICT_X);
const quick = process.argv.includes('--quick');
const rng = seed => { let s = Math.abs(Math.floor(seed)) % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; };
const sd = k => ((k * 2654435761) % 33554432) + 1000003;
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

/* bag and board constants (the 15x15 layout is still supported; the hand-built examples below use it) */
J.setBoard(15);
ok(Object.values(J.DIST).reduce((a, b) => a + b, 0) === 100, 'bag has 100 tiles');
ok(J.TWO_LIST.length >= 100 && new Set(J.TWO_LIST).size === J.TWO_LIST.length, '2-letter list');
ok(J.PREMIUM.length === 8 + 17, 'TW + DW squares');
J.setBoard(9); ok(J.NN === 81 && J.CENTER === 40, 'default board is 9x9'); J.setBoard(15);
ok(J.MUL[112][1] === 2 && J.MUL[0][1] === 3 && J.MUL[1 * 15 + 5][0] === 3 && J.MUL[3][0] === 2, 'multiplier map');
ok(J.isWord('qi') && J.isWord('za') && !J.isWord('zz') && J.isWord('house') && !J.isWord('xqzv'), 'lexicon');
ok(J.isWord('betrayers') && J.isWord('absolutes') && !J.isWord('betrayerz'), 'nine-letter words fill a full row or column');
ok(['techs','blogs','emoji','selfie','online','google','hoover','taser'].every(J.isWord) && !['inc','adj','qty','gonna'].some(J.isWord), 'reviewed SCOWL additions are in; abbreviations are out');

/* scoring: hand-built example. start HI across on row 7 cols 7-8; add a tile to make HIT. */
const T = (ch, from, blank) => ({ ch, blank: !!blank, from });
const row7 = (w, from0) => { const c = new Array(225).fill(null); for (let k = 0; k < w.length; k++) c[7 * 15 + 7 + k] = T(w[k], from0 ? 7 * 15 + 7 + k : -1); return c; };
const start = row7('hi', true);
ok(J.validate(start).ok, 'start valid');
const fin = start.slice(); fin[7 * 15 + 9] = T('t', -1);
/* HIT: center (7,7) holds an unmoved H, so its DW is off: 4+1+1 = 6 */
ok(J.score(start, fin, 7, 1).total === 6, 'stationary center DW is inactive: ' + J.score(start, fin, 7, 1).total);
const fresh = new Array(225).fill(null); for (const [k, ch] of [...'cat'].entries()) fresh[7 * 15 + 6 + k] = T(ch, -1);
ok(J.score(new Array(225).fill(null), fresh, 7, 3).total === 10, 'CAT with live center DW');
/* blank scores 0 */
const bl = new Array(225).fill(null); bl[7 * 15 + 6] = T('c', -1); bl[7 * 15 + 7] = T('a', -1, true); bl[7 * 15 + 8] = T('t', -1);
ok(J.score(new Array(225).fill(null), bl, 7, 3).total === (3 + 0 + 1) * 2, 'blank is 0 points');
/* no bingo bonus: playing all seven tiles adds nothing extra */
ok(J.score(new Array(225).fill(null), fresh, 7, 7).total === J.score(new Array(225).fill(null), fresh, 7, 3).total, 'no bingo bonus');
ok(J.score(start, start, 7, 0).total === 0, 'unchanged words score 0');
/* an identical tile swapped in is the same tile: a rack H on the unmoved H's square stays unmoved (DW still off), and an H that moved away and back is unmoved too */
const swapped = start.slice(); swapped[7 * 15 + 7] = T('h', -1);
ok(J.score(start, swapped.map((t, i) => i === 7 * 15 + 9 ? T('t', -1) : t), 7, 2).total === 6, 'same letter from the rack on the same square scores as unmoved');
ok(J.isLive(start, T('h', -1), 7 * 15 + 7) === false && J.isLive(start, T('h', -1), 7 * 15 + 9) === true && J.isLive(start, T('x', -1), 7 * 15 + 7) === true && J.isLive(start, T('h', -1, true), 7 * 15 + 7) === true, 'isLive follows the square, not the tile history');
/* validator */
const bad = row7('hix', true); ok(!J.validate(bad).ok && J.validate(bad).bad.length === 1, 'invalid word found');
const off = row7('hi', true); off[0] = T('a', 0); off[1] = T('a', 1);
ok(J.validate(off).disc.length === 2, 'disconnected tiles found');
/* a stray tile earlier in reading order than the main group must not become the anchor */
ok(J.validate(off).disc.join() === '0,1', 'the group on the center is the main group, not the first tile');
const nocenter = new Array(225).fill(null); nocenter[0] = T('a', 0); nocenter[1] = T('h', 1);
ok(J.validate(nocenter).centerEmpty, 'center must be covered');
ok(J.medalFor(54, 90) === 'Bronze' && J.medalFor(53, 90) === null && J.medalFor(90, 90) === 'Master' && J.medalFor(77, 90) === 'Gold' && J.medalFor(64, 90) === 'Silver' && J.medalFor(95, 90) === 'Master' && J.medalFor(135, 90, 200) === 'Silver' && J.medalFor(180, 90, 200) === 'Gold', 'medals');

/* every board size: square, symmetric bonus layout, center is a double word, 3 or 4 triple words per side group */
for (const n of [9, 11, 15]) {
  J.setBoard(n);
  ok(J.NN === n * n && J.CENTER === (n >> 1) * n + (n >> 1) && J.MUL[J.CENTER][1] === 2, n + ': center DW');
  let sym = true;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const m = J.MUL[r * n + c]; for (const j of [c * n + r, r * n + (n - 1 - c), (n - 1 - r) * n + c]) if (J.MUL[j][0] !== m[0] || J.MUL[j][1] !== m[1]) sym = false;
  }
  ok(sym, n + ': bonus layout is symmetric');
  ok(J.MUL.filter(m => m[1] === 3).length >= 4, n + ': has triple word squares');
}
J.setBoard(15);

/* generator and solver, every level */
const per = quick ? 6 : 30, seen = new Set();
for (let lv = 0; lv < J.LEVELS.length; lv++) {
  const lvl = J.LEVELS[lv], diffs = [0, 0, 0];
  for (let k = 0; k < per; k++) {
    const p = J.makePuzzle(lv, rng(sd(k * 3 + lv)));
    ok(p, 'puzzle built');
    const v = J.validate(p.cells), tiles = p.cells.filter(Boolean).length;
    ok(v.ok, 'start board passes validateBoard with zero invalid words');
    ok(tiles >= lvl.lo && tiles <= lvl.hi, `tile count ${tiles} in ${lvl.name} range`);
    ok(p.rack.length === 7, 'rack of 7');
    const used = {}; for (const t of p.cells) if (t) used[t.ch] = (used[t.ch] || 0) + 1; for (const t of p.rack) used[t.ch] = (used[t.ch] || 0) + 1;
    for (const ch in used) ok(used[ch] <= J.DIST[ch], 'never more than the bag holds of ' + ch);
    ok(!p.cells.some(t => t && t.blank), 'no blanks on the starting board');
    const s = J.solve(p.cells, p.rack), fv = J.validate(s.cells);
    if (k < 4) {
      const rb = J.rebuild(p.cells, p.rack);
      if (rb) {
        ok(J.validate(rb.cells).ok, 'rebuilt board is legal');
        ok(rb.cells.filter(Boolean).length === tiles + rb.used, 'rebuild keeps every board tile');
        ok(J.score(p.cells, rb.cells, 7, rb.used).total === rb.best, 'rebuild score equals the real scorer');
      }
      const an = J.analyze(p.cells, p.rack), th = J.thresholds(an.best, an.high, an.mat);
      ok(an.high >= an.best && th.every((x, i) => !i || x.at > th[i - 1].at), 'medal thresholds rise');
    }
    ok(fv.ok, 'solver result is a legal board');
    const played = s.cells.filter(t => t && t.from === -1).length;
    ok(played === s.used, 'rack tiles played match');
    ok(J.score(p.cells, s.cells, 7, played).total === s.best, 'solver score equals the real scorer');
    /* every start tile is still on the board */
    ok(s.cells.filter(Boolean).length === tiles + played, 'no orphaned board tiles');
    diffs[p.diff]++;
    /* determinism */
    if (k < 3) {
      const q = J.makePuzzle(lv, rng(sd(k * 3 + lv)));
      ok(JSON.stringify(q.cells) === JSON.stringify(p.cells) && JSON.stringify(q.rack) === JSON.stringify(p.rack), 'same seed, same puzzle');
      ok(J.solve(q.cells, q.rack).best === s.best, 'same puzzle, same solver result');
    }
  }
  console.log(lvl.name.padEnd(11), 'Stroll/Walk/Jog', diffs.join('/'));
}
{ /* lexicon tiers */
  ok(J.isWord('zax') && J.isWord('qi') && J.isWord('za') && J.isWord('cwm'), 'ENABLE and two-letter words accepted');
  ok(!J.isWord('zzz') && !J.isWord('qzx'), 'non-words rejected');
  const common = new Set(window.JG_DICT.split(' ')), extra = window.JG_DICT_X.split(' ');
  ok(extra.length > 30000 && extra.every(w => J.isWord(w) && !common.has(w)), 'extra tier is valid and disjoint from the common tier');
}
{ /* material value and the Bronze rule */
  ok(J.material([null, { ch: 'q' }, { ch: 'a', lock: true }, { ch: 'z', blank: true }], [{ ch: 'e' }, { ch: '?', blank: true }]) === 11, 'material counts unlocked tiles and the rack, blanks 0');
  ok(J.thresholds(150, 200, 40).map(t => t.at).join() === '100,126,159,200', 'Bronze is 2.5 x M when that is the lowest cap');
  ok(J.thresholds(150, 200, 1000).map(t => t.at).join() === J.thresholds(150, 200).map(t => t.at).join(), 'a large M falls back to the old cap');
  ok(J.thresholds(60, 200, 40)[0].at === 60, 'Bronze never exceeds the line solver best');
  ok(J.medalFor(99, 150, 200, 40) === null && J.medalFor(100, 150, 200, 40) === 'Bronze' && J.medalFor(200, 150, 200, 40) === 'Master', 'medalFor passes M through');
}
{ /* locked words */
  for (const lv of [0, 1, 2]) for (let k = 0; k < (quick ? 3 : 8); k++) {
    const p = J.makePuzzle(lv, rng(sd(k * 7 + lv + 900))), q = J.withLocks(p);
    ok(q.locks <= J.LEVELS[lv].locks && q.locked.length === (q.locks ? q.locked.length : 0), 'lock count within the level setting');
    ok(JSON.stringify(q.rack) === JSON.stringify(p.rack) && q.cells.every((t, i) => !t === !p.cells[i] && (!t || t.ch === p.cells[i].ch)), 'locking never changes the letters or rack');
    ok(q.locked.every(i => q.cells[i].lock) && q.cells.every((t, i) => !t || !!t.lock === q.locked.includes(i)), 'only the locked squares carry lock');
    if (lv > 0) ok(q.locks >= 1 && q.locked.includes(J.CENTER), 'Mid and Late lock the center word');
    if (lv === 0) ok(q.locks === 0, 'Early Game has no locks');
    ok(JSON.stringify(J.withLocks(p).locked) === JSON.stringify(q.locked), 'locks are deterministic');
    for (const res of [J.solve(q.cells, q.rack), J.rebuild(q.cells, q.rack)]) {
      if (!res) continue;
      ok(J.validate(res.cells).ok, 'locked solver result is a legal board');
      ok(q.locked.every(i => res.cells[i] && res.cells[i].lock && res.cells[i].ch === q.cells[i].ch), 'solvers keep locked tiles on their squares');
    }
  }
}
/* every solver may use only the tiles the puzzle supplies (a blank stays a blank), and the anchor solver finds long plays */
{
  const inventory = cells => cells.filter(Boolean).reduce((m, t) => { const k = t.blank ? '?' : t.ch; m[k] = (m[k] || 0) + 1; return m; }, {});
  const supplied = (p, cells) => { const have = inventory(p.cells.concat(p.rack)), used = inventory(cells); return Object.keys(used).every(k => used[k] <= (have[k] || 0)); };
  /* the 2026-12-22 daily: two blanks in the rack, and a player scored 212 */
  const kh = [...'jumble-gym'].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7), r = rng(20261222 * 13 + Math.abs(kh) % 9973);
  let p = null; for (let k = 0; k < 8 && !p; k++) p = J.makePuzzle(1, r);
  p = J.withLocks(p);
  const found = { line: J.solve(p.cells, p.rack), wideLine: J.solve(p.cells, p.rack, { depth: 9, beam: 400, keep: 200, lifts: 3, liftDepth: 6 }), rebuild: J.rebuild(p.cells, p.rack), anchor: J.anchorSolve(p.cells, p.rack) };
  for (const [name, s] of Object.entries(found)) {
    ok(J.validate(s.cells).ok && supplied(p, s.cells), name + ' uses only supplied tiles');
    ok(p.cells.every((t, i) => !t || !t.lock || (s.cells[i] && s.cells[i].ch === t.ch)), name + ' keeps locked tiles');
    ok(J.score(p.cells, s.cells, 7, s.cells.filter(t => t && t.from === -1).length).total === s.best, name + ' score equals the real scorer');
  }
  ok(found.anchor.best >= 212, 'anchor solver reaches the player score: ' + found.anchor.best);
  ok(J.anchorSolve(p.cells, p.rack).best === found.anchor.best, 'anchor solver is deterministic');
}
console.log('jumble-core: ' + n + ' checks passed');
