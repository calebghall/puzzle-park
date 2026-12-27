/* Jumble Gym core: board, lexicon, validator, scoring, puzzle generator, solver and rating. No DOM: runs in a page or in Node.
   One lexicon (init(dict) + the 2-letter list below) feeds the generator, the solver and the live validator, so they can never disagree.
   Its `rng` contract is PZ.rng: make(level, r) takes a function r() -> [0,1). Changing the generator, the solver caps or the rating
   bands changes every Jumble Gym code and daily. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.JumbleCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  let N = 15, NN = 225, CENTER = 112;
  const VAL = { a: 1, b: 3, c: 3, d: 2, e: 1, f: 4, g: 2, h: 4, i: 1, j: 8, k: 5, l: 1, m: 3, n: 1, o: 1, p: 3, q: 10, r: 1, s: 1, t: 1, u: 1, v: 4, w: 4, x: 8, y: 4, z: 10, '?': 0 };
  const DIST = { a: 9, b: 2, c: 2, d: 4, e: 12, f: 2, g: 3, h: 2, i: 9, j: 1, k: 1, l: 4, m: 2, n: 6, o: 8, p: 2, q: 1, r: 6, s: 4, t: 6, u: 4, v: 2, w: 2, x: 1, y: 2, z: 1, '?': 2 };
  const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
  const VOWELS = 'aeiou';
  const HARD = 'qzjxvkw';
  /* the standard North American tournament 2-letter words; every other word comes from the dictionary string given to init() */
  const TWO_LIST = 'aa ab ad ae ag ah ai al am an ar as at aw ax ay ba be bi bo by da de do ed ef eh el em en er es ew ex fa fe gi go ha he hi hm ho id if in is it jo ka ki la li lo ma me mi mm mo mu my na ne no nu od oe of oh oi ok om on op or os ow ox oy pa pe pi po qi re sh si so ta te ti to uh um un up us ut we wo xi xu ya ye yo za'.split(' ');

  /* ---- multiplier map: [letter, word] per square, row-major ---- */
  /* ---- boards: the standard 15x15 plus two smaller ones with scaled bonus layouts (row, column; all symmetric) ---- */
  const LAYOUTS = {
    15: { tw: [[0, 0], [0, 7], [0, 14], [7, 0], [7, 14], [14, 0], [14, 7], [14, 14]],
      dw: [[1, 1], [2, 2], [3, 3], [4, 4], [10, 10], [11, 11], [12, 12], [13, 13], [1, 13], [2, 12], [3, 11], [4, 10], [13, 1], [12, 2], [11, 3], [10, 4], [7, 7]],
      tl: [[1, 5], [1, 9], [5, 1], [5, 5], [5, 9], [5, 13], [9, 1], [9, 5], [9, 9], [9, 13], [13, 5], [13, 9]],
      dl: [[0, 3], [0, 11], [2, 6], [2, 8], [3, 0], [3, 7], [3, 14], [6, 2], [6, 6], [6, 8], [6, 12], [7, 3], [7, 11], [8, 2], [8, 6], [8, 8], [8, 12], [11, 0], [11, 7], [11, 14], [12, 6], [12, 8], [14, 3], [14, 11]] },
    11: { tw: [[0, 0], [0, 5], [0, 10], [5, 0], [5, 10], [10, 0], [10, 5], [10, 10]],
      dw: [[1, 1], [2, 2], [3, 3], [1, 9], [2, 8], [3, 7], [9, 1], [8, 2], [7, 3], [9, 9], [8, 8], [7, 7], [5, 5]],
      tl: [[1, 4], [1, 6], [4, 1], [6, 1], [4, 9], [6, 9], [9, 4], [9, 6]],
      dl: [[0, 3], [0, 7], [3, 0], [7, 0], [3, 10], [7, 10], [10, 3], [10, 7], [2, 5], [5, 2], [5, 8], [8, 5], [4, 4], [4, 6], [6, 4], [6, 6]] },
    9: { tw: [[0, 0], [0, 8], [8, 0], [8, 8]],
      dw: [[1, 1], [2, 2], [1, 7], [2, 6], [7, 1], [6, 2], [7, 7], [6, 6], [4, 4]],
      tl: [[1, 3], [1, 5], [3, 1], [5, 1], [3, 7], [5, 7], [7, 3], [7, 5]],
      dl: [[0, 4], [4, 0], [4, 8], [8, 4], [2, 4], [4, 2], [4, 6], [6, 4], [3, 3], [3, 5], [5, 3], [5, 5]] }
  };
  let MUL = [], PREMIUM = [], NBR = [];
  function setBoard(n) {
    const lay = LAYOUTS[n]; if (!lay) throw new Error('no ' + n + 'x' + n + ' board');
    N = n; NN = n * n; CENTER = (n >> 1) * n + (n >> 1);
    MUL = Array.from({ length: NN }, () => [1, 1]);
    const put = (list, l, w) => { for (const [r, c] of list) MUL[r * N + c] = [l, w]; };
    put(lay.tw, 1, 3); put(lay.dw, 1, 2); put(lay.tl, 3, 1); put(lay.dl, 2, 1);
    PREMIUM = []; for (let i = 0; i < NN; i++) if (MUL[i][1] > 1) PREMIUM.push(i);
    NBR = Array.from({ length: NN }, (_, i) => { const r = (i / N) | 0, c = i % N, o = []; if (r > 0) o.push(i - N); if (r < N - 1) o.push(i + N); if (c > 0) o.push(i - 1); if (c < N - 1) o.push(i + 1); return o; });
  }

  /* ---- lexicon ---- */
  const Z = {};
  { let s = 0x9e3779b9, t = 0x7f4a7c15;
    for (const ch of LETTERS) {
      s = Math.imul(s ^ (s >>> 15), 0x85ebca6b) >>> 0; s = Math.imul(s ^ (s >>> 13), 0xc2b2ae35) >>> 0; s = (s ^ (s >>> 16)) >>> 0;
      t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d) >>> 0; t = Math.imul(t ^ (t >>> 12), 0x297a2d39) >>> 0; t = (t ^ (t >>> 15)) >>> 0;
      Z[ch] = (s >>> 12) * 67108864 + (t >>> 6);
    } }
  const sigOf = w => { let s = 0; for (let i = 0; i < w.length; i++) s += Z[w[i]]; return s; };
  const L = { set: new Set(), byLen: [], byLenLetter: [], sig: new Map(), ready: false };
  /* Two tiers: `dict` (common words) feeds the generator lists byLen / byLenLetter; `extra` (the rest of Re-Enable and the listed SCOWL additions) joins them only in the full lexicon (set, sig) that the validator and both solvers use. */
  function init(dict, extra) {
    if (L.ready) return;
    const split = d => String(d || '').split(' ').filter(w => w.length >= 3);
    const common = TWO_LIST.concat(split(dict)), more = split(extra);
    const addSig = w => { const g = sigOf(w), a = L.sig.get(g); if (a) a.push(w); else L.sig.set(g, [w]); };
    for (const w of common) {
      L.set.add(w);
      (L.byLen[w.length] = L.byLen[w.length] || []).push(w);
      const seen = L.byLenLetter[w.length] = L.byLenLetter[w.length] || {};
      for (const ch of new Set(w)) (seen[ch] = seen[ch] || []).push(w);
      addSig(w);
    }
    for (const w of more) if (!L.set.has(w)) { L.set.add(w); addSig(w); }
    L.ready = true;
  }
  const isWord = w => L.set.has(w);

  /* ---- grid helpers: d 0 = across (line is the row), d 1 = down (line is the column) ---- */
  const at = (d, line, k) => d === 0 ? line * N + k : k * N + line;
  const row = i => (i / N) | 0, col = i => i % N;
  setBoard(9);
  /* every run of two or more tiles: {d, line, a (first k), len, word, cells} */
  function runs(cells) {
    const out = [];
    for (let d = 0; d < 2; d++) for (let line = 0; line < N; line++) {
      let k = 0;
      while (k < N) {
        if (!cells[at(d, line, k)]) { k++; continue; }
        const a = k; let w = '', idx = [];
        while (k < N && cells[at(d, line, k)]) { const i = at(d, line, k); w += cells[i].ch; idx.push(i); k++; }
        if (k - a >= 2) out.push({ d, line, a, len: k - a, word: w, cells: idx });
      }
    }
    return out;
  }
  /* the live validator: every rule of the end-of-turn check */
  function validate(cells) {
    const rs = runs(cells), bad = [], inRun = new Uint8Array(NN), unassigned = [];
    let count = 0;
    for (let i = 0; i < NN; i++) if (cells[i]) { count++; if (cells[i].ch === '?') unassigned.push(i); }
    for (const r of rs) { for (const i of r.cells) inRun[i] = 1; if (!isWord(r.word)) bad.push(r); }
    const lone = [];
    for (let i = 0; i < NN; i++) if (cells[i] && !inRun[i]) lone.push(i);
    /* main group = the one holding the center square, else the largest; every other tile is disconnected */
    const seen = new Uint8Array(NN), groups = [];
    for (let s = 0; s < NN; s++) if (cells[s] && !seen[s]) {
      const g = [], q = [s]; seen[s] = 1;
      while (q.length) { const i = q.pop(); g.push(i); for (const j of NBR[i]) if (cells[j] && !seen[j]) { seen[j] = 1; q.push(j); } }
      groups.push(g);
    }
    const main = groups.find(g => g.includes(CENTER)) || groups.slice().sort((a, b) => b.length - a.length)[0];
    const disc = groups.filter(g => g !== main).flat().sort((a, b) => a - b);
    const centerEmpty = !cells[CENTER];
    const badCells = new Set(); for (const r of bad) for (const i of r.cells) badCells.add(i);
    return { ok: count > 0 && !centerEmpty && !bad.length && !disc.length && !lone.length && !unassigned.length, count, bad, badCells, disc, lone, unassigned, centerEmpty };
  }
  /* a turn needs a rack tile played or a changed board */
  function changed(start, cells, rackPlayed) {
    if (rackPlayed > 0) return true;
    for (let i = 0; i < NN; i++) { const a = start[i], b = cells[i]; if (!a !== !b || (a && b && (a.ch !== b.ch || a.blank !== b.blank))) return true; }
    return false;
  }
  /* ---- scoring (spec section 4) ----
     A tile is "live" unless the start board held the same letter on its square (see isLive); rack tiles and tiles on a new square or letter are live.
     Words identical to the starting board (same letters, same squares) score nothing. */
  /* "Live" is judged by the square, not by the tile's history: a tile is unmoved when the start board held the same letter (blank for blank) on that square, so an identical tile swapped in (a rack I for the board's I) changes nothing. */
  const isLive = (start, t, i) => { const s = start[i]; return !s || s.ch !== t.ch || !!s.blank !== !!t.blank; };
  const WAS = new WeakMap();
  function score(start, cells, rackStart, rackPlayed) {
    let was = WAS.get(start);
    if (!was) { was = new Set(); for (const r of runs(start)) was.add(r.d + ':' + r.cells[0] + ':' + r.word); WAS.set(start, was); }
    const words = []; let total = 0;
    for (const r of runs(cells)) {
      if (was.has(r.d + ':' + r.cells[0] + ':' + r.word)) continue;
      let sum = 0, wm = 1;
      for (const i of r.cells) {
        const t = cells[i], live = isLive(start, t, i), m = MUL[i];
        sum += (t.blank ? 0 : VAL[t.ch]) * (live ? m[0] : 1);
        if (live) wm *= m[1];
      }
      const pts = sum * wm; total += pts; words.push({ word: r.word, pts, cells: r.cells, d: r.d });
    }
    return { total, words };
  }
  const MEDALS = [['Bronze', .6], ['Silver', .75], ['Gold', .9], ['Master', 1]];
  /* Bronze and Silver follow the line-by-line solver (low); Gold and Master follow the best of that and the full-rebuild solver (high) */
  /* M, the material value of a puzzle: face values of every unlocked board tile plus the rack (blanks 0). Bonus squares are left out on purpose: tiles move, so where they start predicts little. Solver scores run about 3 to 6 times M. */
  const material = (cells, rack) => { let m = 0; for (const t of cells) if (t && !t.lock && !t.blank) m += VAL[t.ch]; for (const t of rack) if (!t.blank) m += VAL[t.ch]; return m; };
  const BRONZE_K = 2.5;
  const thresholds = (low, high, mat) => {
    high = Math.max(low, high || low);
    /* Master is the best score either solver found (`high`); a player can beat it. Bronze is 2.5 x M (see `material`), never above the line solver's own best (`low`) or 60% of Master (without M it is `low` capped at 60%). Silver and Gold sit between Bronze and Master at equal ratios, so every step up is the same factor whatever the board */
    const master = Math.max(4, Math.ceil(high - 1e-9)), bronze = Math.max(1, Math.min(Math.ceil(low - 1e-9), Math.ceil(master * .6 - 1e-9), mat == null ? Infinity : Math.ceil(BRONZE_K * mat - 1e-9)));
    const at = f => Math.round(bronze * Math.pow(master / bronze, f));
    const gold = Math.min(master - 1, Math.max(bronze + 2, at(2 / 3))), silver = Math.min(gold - 1, Math.max(bronze + 1, at(1 / 3)));
    return [bronze, silver, gold, master].map((v, k) => ({ name: MEDALS[k][0], at: v }));
  };
  const medalFor = (pts, low, high, mat) => { let m = null; for (const t of thresholds(low, high, mat)) if (pts >= t.at) m = t.name; return m; };

  /* ---- generation ---- */
  /* every level is the 9x9 board; the 11x11 and 15x15 layouts above stay available to setBoard() but no level uses them */
  const LEVELS = [
    { name: 'Early Game', n: 9, locks: 0, lo: 8, hi: 12, lens: [3, 3, 4, 4, 5, 5, 6] },
    { name: 'Mid Game', n: 9, locks: 1, lo: 14, hi: 20, lens: [2, 3, 3, 4, 4, 5, 5] },
    { name: 'Late Game', n: 9, locks: 2, lo: 22, hi: 30, lens: [2, 2, 3, 3, 3, 4, 4] }
  ];

  const pickFrom = (a, r) => a[Math.floor(r() * a.length)];
  const mkTile = (ch, from) => ({ ch, blank: false, from });

  function crossOk(cells, i, d, ch) {
    /* the run perpendicular to direction d through square i, with letter ch put there, must be a word if it has 2+ letters */
    const line = d === 0 ? col(i) : row(i), k = d === 0 ? row(i) : col(i);
    let a = k, b = k;
    while (a > 0 && cells[at(1 - d, line, a - 1)]) a--;
    while (b < N - 1 && cells[at(1 - d, line, b + 1)]) b++;
    if (a === b) return true;
    let w = '';
    for (let j = a; j <= b; j++) w += j === k ? ch : cells[at(1 - d, line, j)].ch;
    return isWord(w);
  }
  /* try to lay one new word through an existing tile; returns the number of tiles added, or 0 */
  function tryPlace(cells, occ, left, r, lvl, room) {
    const anchor = occ[Math.floor(r() * occ.length)], ch = cells[anchor].ch, d = r() < .5 ? 0 : 1;
    const line = d === 0 ? row(anchor) : col(anchor), ak = d === 0 ? col(anchor) : row(anchor);
    if ((ak > 0 && cells[at(d, line, ak - 1)]) || (ak < N - 1 && cells[at(d, line, ak + 1)])) return 0;
    const len = pickFrom(lvl.lens, r), list = L.byLenLetter[len] && L.byLenLetter[len][ch];
    if (!list) return 0;
    const w = pickFrom(list, r), ps = []; for (let j = 0; j < len; j++) if (w[j] === ch) ps.push(j);
    const a = ak - pickFrom(ps, r);
    if (a < 0 || a + len > N) return 0;
    if ((a > 0 && cells[at(d, line, a - 1)]) || (a + len < N && cells[at(d, line, a + len)])) return 0;
    const use = {}; let add = 0;
    for (let j = 0; j < len; j++) {
      const i = at(d, line, a + j);
      if (cells[i]) { if (cells[i].ch !== w[j]) return 0; continue; }
      use[w[j]] = (use[w[j]] || 0) + 1; if (use[w[j]] > left[w[j]]) return 0;
      if (!crossOk(cells, i, d, w[j])) return 0;
      add++;
    }
    if (!add || add > room) return 0;
    for (let j = 0; j < len; j++) { const i = at(d, line, a + j); if (!cells[i]) { cells[i] = mkTile(w[j], i); left[w[j]]--; occ.push(i); } }
    return add;
  }
  function freshLeft() { const o = {}; for (const k in DIST) o[k] = DIST[k]; return o; }
  /* one starting board of lvl.lo..lvl.hi tiles, or null; every board passes validate() */
  function buildBoard(lvl, r) {
    for (let tries = 0; tries < 4; tries++) {
      const cells = new Array(NN).fill(null), left = freshLeft(), occ = [];
      const target = lvl.lo + Math.floor(r() * (lvl.hi - lvl.lo + 1));
      /* a seed word across or down through the center */
      const sd = r() < .5 ? 0 : 1, sl = 4 + Math.floor(r() * 4), pool = L.byLen[sl];
      let seed = null;
      for (let k = 0; k < 300 && !seed; k++) { const w = pickFrom(pool, r), u = {}; let ok = true; for (const c of w) { u[c] = (u[c] || 0) + 1; if (u[c] > left[c]) { ok = false; break; } } if (ok) seed = w; }
      if (!seed) continue;
      const mid = N >> 1, lo = Math.max(0, mid - (sl - 1)), hi = Math.min(mid, N - sl), a = lo + Math.floor(r() * (hi - lo + 1));
      for (let j = 0; j < sl; j++) { const i = at(sd, mid, a + j); cells[i] = mkTile(seed[j], i); left[seed[j]]--; occ.push(i); }
      let n = sl;
      for (let att = 0; att < 6000 && n < target; att++) n += tryPlace(cells, occ, left, r, lvl, Math.min(lvl.hi, target + 3) - n);
      if (n >= lvl.lo && n <= lvl.hi && validate(cells).ok) return { cells, left };
    }
    return null;
  }
  function drawRack(left, r) {
    const bag = []; for (const k in left) for (let j = 0; j < left[k]; j++) bag.push(k);
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    return bag.slice(0, 7).map(ch => ({ ch, blank: ch === '?', from: -1 }));
  }

  /* ---- rating (spec 5.4): intersection depth, rack friction, multiplier accessibility ---- */
  function metrics(cells, rack) {
    const across = new Uint8Array(NN), down = new Uint8Array(NN);
    for (const r of runs(cells)) for (const i of r.cells) (r.d === 0 ? across : down)[i] = 1;
    let tiles = 0, both = 0; const occ = [];
    for (let i = 0; i < NN; i++) if (cells[i]) { tiles++; occ.push(i); if (across[i] && down[i]) both++; }
    const depth = tiles ? both / tiles : 0;
    let friction = 0, vow = 0, blanks = 0; const cnt = {};
    for (const t of rack) { if (t.blank) { blanks++; continue; } cnt[t.ch] = (cnt[t.ch] || 0) + 1; if (HARD.includes(t.ch)) friction++; if (VOWELS.includes(t.ch)) vow++; }
    if (cnt.q && !cnt.u) friction++;
    for (const k in cnt) if (cnt[k] > 2) friction += cnt[k] - 2;
    const real = rack.length - blanks;
    if (real >= 5 && (vow <= 1 || vow >= real - 1)) friction += 1.5; else if (vow === 0 || vow === real) friction += 3; else if (vow <= 1 || vow >= real - 1) friction += .75;
    friction = Math.max(0, friction - 1.5 * blanks);
    const ds = [];
    for (const p of PREMIUM) { if (cells[p]) continue; let m = 99; for (const o of occ) { const v = Math.abs(row(o) - row(p)) + Math.abs(col(o) - col(p)); if (v < m) m = v; } ds.push(m); }
    ds.sort((x, y) => x - y);
    const access = ds.length ? (ds[0] + (ds[1] === undefined ? ds[0] : ds[1]) + (ds[2] === undefined ? ds[0] : ds[2])) / 3 : 6;
    return { tiles, depth, friction, access, raw: 4 * depth + .5 * friction + .35 * access };
  }
  /* raw-rating cut points per level (Stroll below the first, Jog above the second), from batches of 300 puzzles per level */
  const BANDS = [[1.4, 2.0], [2.0, 2.85], [3.2, 4.0]];
  const classOf = (lv, raw) => raw < BANDS[lv][0] ? 0 : raw < BANDS[lv][1] ? 1 : 2;

  function makePuzzle(lvIndex, r) {
    const lvl = LEVELS[lvIndex]; setBoard(lvl.n || 15);
    const b = buildBoard(lvl, r);
    if (!b) return null;
    const rack = drawRack(b.left, r), m = metrics(b.cells, rack);
    const quick = solve(b.cells, rack, { depth: 1, beam: 1, keep: 1, lifts: 0 });
    if (!quick || quick.best < (lvIndex === 0 ? 10 : 8)) return null;
    return { lv: lvIndex, level: lvl.name, n: N, cells: b.cells, rack, metrics: m, diff: classOf(lvIndex, m.raw) };
  }

  /* ---- solver: beam search over "line rewrites" ----
     A move picks a stretch of a row or column bounded by empty squares (or the edge) and rewrites it as one dictionary word, made
     from the tiles already in the stretch plus rack tiles for its empty squares (blanks stand for any letter). Every side word must
     stay valid. A "lift" first takes one board tile off (the board must stay legal without it) and the same move puts it back down in
     the rewrite, which is how tiles migrate from one word to another. Moves compose, so the search also finds extensions, hooks, anagrams and two-word plays; the final board is scored
     with the real scorer against the starting board. The result is a score the puzzle can reach (the medals' MaxScore), not a proof of the best. */
  function subsetsOf(rack) {
    const out = [[]], seen = new Set();
    for (let mask = 1; mask < (1 << rack.length); mask++) {
      const idx = []; for (let j = 0; j < rack.length; j++) if (mask >> j & 1) idx.push(j);
      const key = idx.map(j => rack[j].ch + (rack[j].lift ? '!' : '')).sort().join('');
      if (seen.has(key)) continue; seen.add(key);
      let sum = 0, blanks = 0; for (const j of idx) { if (rack[j].blank && rack[j].ch === '?') blanks++; else sum += Z[rack[j].ch]; }
      (out[idx.length] = out[idx.length] || []).push({ idx, sum, blanks, mask: idx.reduce((m, j) => m | 1 << j, 0) });
    }
    return out;
  }
  const premiumRank = (i) => MUL[i][0] * 2 + MUL[i][1] * 5;
  function applyRewrite(st, d, line, a, b, w, winTiles, sub) {
    const len = b - a + 1, cells = st.cells.slice(), pool = [];
    for (const t of winTiles) if (!t.lock) pool.push(t);
    const blanks = [];
    for (const j of sub.idx) { const t = st.rack[j]; if (t.ch === '?') blanks.push(t); else pool.push(t); }
    const byCh = {};
    for (const t of pool) (byCh[t.ch] = byCh[t.ch] || []).push(t);
    const want = {};
    for (let k = 0; k < len; k++) { const o = cells[at(d, line, a + k)]; if (o && o.lock) { if (o.ch !== w[k]) return null; continue; } (want[w[k]] = want[w[k]] || []).push(k); }
    let blanksNeeded = 0;
    for (const x in want) { const have = (byCh[x] || []).length; if (have > want[x].length) return null; blanksNeeded += want[x].length - have; }
    for (const x in byCh) if (!want[x]) return null;
    if (blanksNeeded !== blanks.length) return null;
    for (const x in want) {
      const pos = want[x].slice().sort((p, q) => premiumRank(at(d, line, a + q)) - premiumRank(at(d, line, a + p)) || p - q), tiles = (byCh[x] || []).slice();
      for (const p of pos) {
        const i = at(d, line, a + p);
        if (tiles.length) {
          let bi = 0, bs = -1;
          for (let t = 0; t < tiles.length; t++) { const s = tiles[t].from === -1 ? 2 : tiles[t].from !== i ? 1 : 0; if (s > bs) { bs = s; bi = t; } }
          const t = tiles.splice(bi, 1)[0];
          cells[i] = t.from === -1 ? { ch: x, blank: !!t.blank, from: -1 } : t;
        } else cells[i] = { ch: x, blank: true, from: -1 };
      }
    }
    return cells;
  }
  const SIG = new Float64Array(400), ZA = [...LETTERS].map(c => Z[c]);
  function expand(st, start, rackStart, subs, out) {
    const cells = st.cells, rl = st.rack.length, must = st.must || 0;
    if (must) subs = subs.map(list => list && list.filter(sub => (sub.mask & must) === must));
    for (let d = 0; d < 2; d++) for (let line = 0; line < N; line++) {
      for (let a = 0; a < N - 1; a++) {
        if (a > 0 && cells[at(d, line, a - 1)]) continue;
        let m = 0, sw = 0; const tiles = [];
        const t0 = cells[at(d, line, a)]; if (t0) { m++; sw += Z[t0.ch]; tiles.push(t0); }
        for (let b = a + 1; b < N && b <= a + 7; b++) {
          const t = cells[at(d, line, b)]; if (t) { m++; sw += Z[t.ch]; tiles.push(t); }
          if (b < N - 1 && cells[at(d, line, b + 1)]) continue;
          const len = b - a + 1, e = len - m;
          if (e > rl || (e === 0 && m < 2)) continue;
          if (m === 0) { let adj = false; for (let k = a; k <= b && !adj; k++) { const i = at(d, line, k); for (const j of NBR[i]) if (cells[j]) { adj = true; break; } } if (!adj) continue; }
          const cand = subs[e]; if (!cand) continue;
          for (const sub of cand) {
            const base = sw + sub.sum;
            let ns = 1; SIG[0] = base;
            if (sub.blanks === 1) { ns = 26; for (let q = 0; q < 26; q++) SIG[q] = base + ZA[q]; }
            else if (sub.blanks === 2) { ns = 0; for (let q = 0; q < 26; q++) for (let q2 = q; q2 < 26; q2++) SIG[ns++] = base + ZA[q] + ZA[q2]; }
            for (let si = 0; si < ns; si++) {
              const sg = SIG[si];
              const ws = L.sig.get(sg); if (!ws) continue;
              for (const w of ws) {
                if (w.length !== len) continue;
                let ok = true;
                for (let k = 0; k < len && ok; k++) { const o = cells[at(d, line, a + k)]; if (o && o.lock) { if (o.ch !== w[k]) ok = false; } else if (!o || o.ch !== w[k]) ok = crossOk(cells, at(d, line, a + k), d, w[k]); }
                if (!ok) continue;
                const nc = applyRewrite(st, d, line, a, b, w, tiles, sub); if (!nc) continue;
                const used = new Set(sub.idx), rack = st.rack.filter((_, j) => !used.has(j));
                const played = rackStart - rack.filter(t => t.from === -1).length;
                if (!changed(start, nc, played)) continue;
                const sc = score(start, nc, rackStart, played).total;
                out.push({ cells: nc, rack, score: sc, ev: sc, steps: st.steps.concat([{ d, line, a, b, word: w, rackUsed: sub.idx.map(j => st.rack[j].ch === '?' ? '?' : st.rack[j].ch), lift: st.lift == null ? null : st.lift }]) });
              }
            }
          }
        }
      }
    }
  }
  /* opts: depth (moves in a row), beam (states kept per round), keep (successors kept per state) */
  const keyOf = c => { let k = ''; for (let i = 0; i < NN; i++) k += c[i] ? c[i].ch + (c[i].from === i ? '' : '*') : '.'; return k; };
  function solve(start, rack, opts) {
    const o = Object.assign({ depth: 6, beam: 20, keep: 30, lifts: 2, liftDepth: 3 }, opts || {}), rackStart = rack.length;
    let front = [{ cells: start, rack, score: 0, ev: 0, key: '', steps: [] }], best = null;
    const seen = new Set();
    for (let dd = 0; dd < o.depth; dd++) {
      const next = [];
      let fi = -1;
      for (const st of front) {
        fi++;
        const subs = subsetsOf(st.rack), out = [];
        expand(st, start, rackStart, subs, out);
        /* lift moves: take one board tile off (the board must stay legal without it) and place it again in the same move */
        if (dd < o.liftDepth && fi < o.lifts) {
          for (let i = 0; i < NN; i++) {
            const t = st.cells[i]; if (!t || t.from < 0 || t.lock) continue;
            const c2 = st.cells.slice(); c2[i] = null;
            if (!validate(c2).ok) continue;
            const rk = st.rack.concat([{ ch: t.ch, blank: !!t.blank, from: t.from, lift: true }]);
            expand({ cells: c2, rack: rk, steps: st.steps, must: 1 << (rk.length - 1), lift: i }, start, rackStart, subsetsOf(rk), out);
          }
        }
        out.sort((x, y) => y.ev - x.ev);
        let kept = 0;
        for (const s of out) { s.key = keyOf(s.cells); const kk = s.key + '|' + s.rack.length; if (seen.has(kk)) continue; seen.add(kk); next.push(s); if (++kept >= o.keep) break; }
      }
      if (!next.length) break;
      next.sort((x, y) => y.ev - x.ev);
      for (const s of next) if (!best || s.score > best.score) best = s;
      front = next.slice(0, o.beam);
    }
    return best ? { best: best.score, cells: best.cells, steps: best.steps, used: best.cells.filter(t => t && t.from === -1).length } : null;
  }


  /* ---- rebuild solver: tear the whole board down and build a new one from every board tile plus some rack tiles ----
     Random restarts of a greedy crossword builder (best of a sample of crossing words each step, favouring words that use up
     board tiles), then a short beam search to place any board tiles left over. Every tile ends up "live", so every bonus square
     counts. It succeeds only when every board tile fits, so it is a bonus to the beam search, never a replacement. */
  const liveScore = (grid, idx) => { let sum = 0, wm = 1; for (const i of idx) { const t = grid[i], m = MUL[i]; sum += (t.blank ? 0 : VAL[t.ch]) * m[0]; wm *= m[1]; } return sum * wm; };
  const runThrough = (grid, i, d) => {
    const line = d === 0 ? row(i) : col(i); let k = d === 0 ? col(i) : row(i), a = k, b = k;
    while (a > 0 && grid[at(d, line, a - 1)]) a--;
    while (b < N - 1 && grid[at(d, line, b + 1)]) b++;
    const out = []; for (let j = a; j <= b; j++) out.push(at(d, line, j)); return out;
  };
  function rebuildOnce(start, rack, o, rnd, anchor) {
    /* `anchor` (optional): a word laid first. o.wild lets the builder spend blanks; without it they stay in the rack. */
    const wilds = rack.filter(t => t.blank && t.ch === '?');
    let spare = o.wild ? wilds.length : 0;
    const boardAvail = {}, rackAvail = {}; let reqLeft = 0;
    const grid = new Array(NN).fill(null), occ = [];
    for (let i = 0; i < NN; i++) if (start[i]) { if (start[i].lock) { grid[i] = start[i]; occ.push(i); continue; } (boardAvail[start[i].ch] = boardAvail[start[i].ch] || []).push(start[i]); reqLeft++; }
    for (const t of rack) if (!(t.blank && t.ch === '?')) (rackAvail[t.ch] = rackAvail[t.ch] || []).push(t);
    const have = ch => (boardAvail[ch] ? boardAvail[ch].length : 0) + (rackAvail[ch] ? rackAvail[ch].length : 0);
    const take = (ch, sq) => {
      if (!have(ch)) { spare--; return { ch, blank: true, from: -1 }; }
      const bl = boardAvail[ch];
      if (bl && bl.length) { let bi = 0; for (let k = 0; k < bl.length; k++) if (bl[k].from !== sq) { bi = k; break; } reqLeft--; return bl.splice(bi, 1)[0]; }
      return { ch, blank: false, from: -1, _r: rackAvail[ch].pop() };
    };
    const pick = a => a[Math.floor(rnd() * a.length)];
    /* candidate: lay word w along (d, line) from k = a, through at least one tile already down (or the center for the seed) */
    const evalCand = (d, line, a, w, seed) => {
      const use = {}, newIdx = []; let req = 0, short = 0;
      for (let j = 0; j < w.length; j++) {
        const i = at(d, line, a + j);
        if (grid[i]) { if (grid[i].ch !== w[j]) return null; continue; }
        use[w[j]] = (use[w[j]] || 0) + 1; if (use[w[j]] > have(w[j]) && ++short > spare) return null;
        if (!seed && !crossOk(grid, i, d, w[j])) return null;
        newIdx.push(i);
      }
      if (!newIdx.length) return null;
      for (const i of newIdx) { const k = w[(d === 0 ? col(i) : row(i)) - a]; grid[i] = { ch: k, blank: false, from: -2 }; }
      let sc = liveScore(grid, runThrough(grid, newIdx[0], d));
      for (const i of newIdx) { const r2 = runThrough(grid, i, 1 - d); if (r2.length > 1) sc += liveScore(grid, r2); }
      for (const i of newIdx) grid[i] = null;
      for (const ch in use) { const bl = boardAvail[ch] ? boardAvail[ch].length : 0; req += Math.min(use[ch], bl); }
      return { d, line, a, w, newIdx, score: sc + 7 * req + rnd() * 5 };
    };
    const commit = c => { for (const i of c.newIdx) { const t = take(c.w[(c.d === 0 ? col(i) : row(i)) - c.a], i); grid[i] = t; occ.push(i); } };
    /* seed through the center */
    let seedBest = null;
    if (anchor) {
      const newIdx = [];
      for (let j = 0; j < anchor.w.length; j++) { const i = at(anchor.d, anchor.line, anchor.a + j); if (!grid[i]) newIdx.push(i); }
      seedBest = Object.assign({ newIdx }, anchor);
    }
    for (let n = 0; n < (occ.length || anchor ? 0 : o.sample); n++) {
      const len = 4 + Math.floor(rnd() * 5), w = pick(L.byLen[len]), d = rnd() < .5 ? 0 : 1, mid = N >> 1;
      if (len > N) continue;
      const lo = Math.max(0, mid - (len - 1)), hi = Math.min(mid, N - len), a = lo + Math.floor(rnd() * (hi - lo + 1));
      const c = evalCand(d, mid, a, w, true); if (c && (!seedBest || c.score > seedBest.score)) seedBest = c;
    }
    if (!seedBest && !occ.length) return null;
    if (seedBest) commit(seedBest);
    const lens = [2, 3, 3, 4, 4, 5, 5, 6, 7];
    /* with an anchor, a word that joins two separate groups (the anchor and a locked word) comes first */
    const groupsNow = () => { const seen = new Set(), of = new Map(); let g = 0; for (const s0 of occ) if (!seen.has(s0)) { const q = [s0]; seen.add(s0); while (q.length) { const x = q.pop(); of.set(x, g); for (const y of NBR[x]) if (grid[y] && !seen.has(y)) { seen.add(y); q.push(y); } } g++; } return { n: g, of }; };
    const joins = (c, gr) => { const hit = new Set(); for (const i of c.newIdx) for (const y of NBR[i]) if (gr.of.has(y)) hit.add(gr.of.get(y)); for (let j = 0; j < c.w.length; j++) { const i = at(c.d, c.line, c.a + j); if (gr.of.has(i)) hit.add(gr.of.get(i)); } return hit.size > 1; };
    for (let iter = 0; iter < o.iters; iter++) {
      let bc = null;
      const gr = anchor ? groupsNow() : null;
      for (let n = 0; n < o.sample; n++) {
        const an = pick(occ), ch = grid[an].ch, d = rnd() < .5 ? 0 : 1, line = d === 0 ? row(an) : col(an), ak = d === 0 ? col(an) : row(an);
        if ((ak > 0 && grid[at(d, line, ak - 1)]) || (ak < N - 1 && grid[at(d, line, ak + 1)])) continue;
        const len = pick(lens), list = L.byLenLetter[len] && L.byLenLetter[len][ch]; if (!list) continue;
        const w = pick(list), ps = []; for (let j = 0; j < len; j++) if (w[j] === ch) ps.push(j);
        const a = ak - pick(ps); if (a < 0 || a + len > N) continue;
        if ((a > 0 && grid[at(d, line, a - 1)]) || (a + len < N && grid[at(d, line, a + len)])) continue;
        const c = evalCand(d, line, a, w, false); if (c && gr && gr.n > 1 && joins(c, gr)) c.score += 1000; if (c && (!bc || c.score > bc.score)) bc = c;
      }
      if (!bc) break;
      commit(bc);
    }
    for (const i of occ) if (grid[i]._r) { grid[i] = { ch: grid[i].ch, blank: false, from: -1 }; }
    const rackLeft = []; for (const ch in rackAvail) for (const t of rackAvail[ch]) rackLeft.push(t);
    const boardLeft = []; for (const ch in boardAvail) for (const t of boardAvail[ch]) boardLeft.push(t);
    /* blanks still unspent go to the repair search too */
    if (o.wild) rackLeft.push(...wilds.slice(wilds.length - spare));
    const finish = cells => {
      if (!validate(cells).ok) return null;
      const played = cells.filter(t => t && t.from === -1).length;
      return { score: score(start, cells, rack.length, played).total, cells, played };
    };
    if (!boardLeft.length) return finish(grid);
    if (boardLeft.length > o.repairMax) return null;
    /* place the leftovers with a short beam of line rewrites; blanks stay in the rack */
    let front = [{ cells: grid, rack: boardLeft.concat(rackLeft), score: 0, ev: 0, steps: [] }], bestEnd = null;
    for (let dd = 0; dd < 5 && front.length; dd++) {
      const next = [];
      for (const st of front) {
        const out = []; expand(st, start, rack.length, subsetsOf(st.rack), out);
        for (const x of out) { x.left = x.rack.filter(t => t.from >= 0).length; x.ev = x.score - 45 * x.left; next.push(x); }
      }
      next.sort((x, y) => y.ev - x.ev);
      for (const x of next) if (!x.left) { const f = finish(x.cells); if (f && (!bestEnd || f.score > bestEnd.score)) bestEnd = f; break; }
      front = next.slice(0, o.repairBeam);
    }
    return bestEnd;
  }
  function rebuild(start, rack, opts) {
    const o = Object.assign({ tries: 10, sample: 150, repairMax: 10, repairBeam: 10, iters: 300 }, opts || {});
    let hsh = 2166136261; for (const ch of keyOf(start) + rack.map(t => t.ch).join('')) hsh = Math.imul(hsh ^ ch.charCodeAt(0), 16777619) >>> 0;
    const rnd = () => { hsh = (hsh + 0x6D2B79F5) >>> 0; let t = hsh; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    let best = null, ok = 0;
    for (let k = 0; k < o.tries; k++) { const r = rebuildOnce(start, rack, o, rnd); if (r) { ok++; if (!best || r.score > best.score) best = r; } }
    return best ? { best: best.score, cells: best.cells, used: best.played, ok } : null;
  }

  /* ---- anchor solver: lay one long, high-scoring word first, then build the other board tiles around it ----
     Works from the torn-down board (locked tiles stay). Every word of 6 to 9 letters that the movable board tiles, the rack and
     the blanks can spell is tried on every line; the best o.keep placements each get o.tries runs of the rebuild builder, and the
     rack tiles still unused are then placed by a short line-rewrite beam. Deterministic (seeded from the board). */
  function anchorPlacements(start, rack, o) {
    const have = {}; let wild = 0;
    for (const t of rack) if (t.blank) wild++; else have[t.ch] = (have[t.ch] || 0) + 1;
    for (const t of start) if (t && !t.lock) { if (t.blank) wild++; else have[t.ch] = (have[t.ch] || 0) + 1; }
    const lockedCh = {}; for (const t of start) if (t && t.lock) lockedCh[t.ch] = (lockedCh[t.ch] || 0) + 1;
    const spellable = w => { const u = {}; let short = 0; for (const c of w) { u[c] = (u[c] || 0) + 1; if (u[c] > (have[c] || 0) + (lockedCh[c] || 0) && ++short > wild) return false; } return true; };
    const words = [];
    for (const w of (o.common ? [6, 7, 8].flatMap(n => L.byLen[n] || []) : L.set)) if (w.length >= 6 && w.length <= N && spellable(w)) words.push(w);
    const found = new Map();
    for (let d = 0; d < 2; d++) for (let line = 0; line < N; line++) for (let len = 6; len <= N; len++) for (let a = 0; a + len <= N; a++) {
      const sq = []; for (let j = 0; j < len; j++) sq.push(at(d, line, a + j));
      if ((a > 0 && start[at(d, line, a - 1)] && start[at(d, line, a - 1)].lock) || (a + len < N && start[at(d, line, a + len)] && start[at(d, line, a + len)].lock)) continue;
      const fixed = sq.map(i => start[i] && start[i].lock ? start[i] : null);
      if (fixed.every(Boolean)) continue;
      const grid = start.map(t => t && t.lock ? t : null);
      let wm = 1; for (let j = 0; j < len; j++) if (!fixed[j]) wm *= MUL[sq[j]][1];
      if (wm < 2) continue;
      for (const w of words) {
        if (w.length !== len) continue;
        const u = {}, short = []; let ok = true, pts = 0;
        for (let j = 0; j < len && ok; j++) {
          const c = w[j];
          if (fixed[j]) { ok = fixed[j].ch === c; pts += fixed[j].blank ? 0 : VAL[c]; continue; }
          u[c] = (u[c] || 0) + 1; pts += VAL[c] * MUL[sq[j]][0];
          if (u[c] > (have[c] || 0)) short.push(c);
          if (short.length > wild) ok = false;
          else ok = crossOk(grid, sq[j], d, c);
        }
        if (!ok) continue;
        /* a blank goes where its letter is worth least */
        for (const c of short) { let low = Infinity; for (let j = 0; j < len; j++) if (!fixed[j] && w[j] === c) low = Math.min(low, VAL[c] * MUL[sq[j]][0]); pts -= low; }
        const est = pts * wm, prev = found.get(w);
        if (!prev || est > prev.est) found.set(w, { d, line, a, w, est });
      }
    }
    return [...found.values()].sort((x, y) => y.est - x.est || (x.w < y.w ? -1 : 1)).slice(0, o.keep);
  }
  function extend(start, rack, built, o) {
    const onBoard = built.cells.filter(t => t && t.from === -1);
    const left = rack.slice();
    for (const t of onBoard) { const k = left.findIndex(u => t.blank ? u.blank : !u.blank && u.ch === t.ch); if (k >= 0) left.splice(k, 1); }
    let front = [{ cells: built.cells, rack: left, score: built.score, ev: built.score, steps: [] }], best = built;
    for (let dd = 0; dd < o.depth && front.length; dd++) {
      const next = [], seen = new Set();
      for (const st of front) {
        const out = []; expand(st, start, rack.length, subsetsOf(st.rack), out);
        out.sort((x, y) => y.ev - x.ev);
        for (const x of out.slice(0, o.beam)) { const k = keyOf(x.cells); if (!seen.has(k)) { seen.add(k); next.push(x); } }
      }
      next.sort((x, y) => y.ev - x.ev);
      for (const x of next) if (x.score > best.score) best = x;
      front = next.slice(0, o.beam);
    }
    return { score: best.score, cells: best.cells };
  }
  function anchorSolve(start, rack, opts) {
    /* Late Game boards (22+ start tiles) take far longer per build, so they get a smaller budget */
    const late = start.filter(Boolean).length >= 22;
    const o = Object.assign({ common: true, keep: late ? 16 : 50, tries: late ? 3 : 4, sample: 120, repairMax: 10, repairBeam: 8, iters: 40, wild: true, polish: 8, depth: 4, beam: 6 }, opts || {});
    let hsh = 2166136261; for (const ch of keyOf(start) + rack.map(t => t.ch).join('')) hsh = Math.imul(hsh ^ ch.charCodeAt(0), 16777619) >>> 0;
    const rnd = () => { hsh = (hsh + 0x6D2B79F5) >>> 0; let t = hsh; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const built = [];
    for (const an of anchorPlacements(start, rack, o)) {
      let top = null;
      for (let k = 0; k < o.tries; k++) { const r = rebuildOnce(start, rack, o, rnd, an); if (r && (!top || r.score > top.score)) top = r; }
      if (top) built.push(Object.assign(top, { anchor: an.w }));
    }
    built.sort((x, y) => y.score - x.score);
    let best = null;
    for (const b of built.slice(0, o.polish)) { const x = extend(start, rack, b, o); if (!best || x.score > best.score) best = Object.assign(x, { anchor: b.anchor }); }
    return best ? { best: best.score, cells: best.cells, anchor: best.anchor, built: built.length } : null;
  }

  /* ---- locked words (optional mode) ----
     A locked tile is a start tile with lock: true. It can never move, lift or be rewritten, so its bonus square stays off for every
     solver and player. The first locked word is the longest run through the center star; a second (Late Game) is a run of 3+ tiles
     elsewhere, picked by a hash of the board, so the same board always locks the same words. Locking never changes the board or rack. */
  function lockWords(cells, n) {
    if (!n) return { cells, locked: [] };
    const rs = runs(cells).filter(r => r.cells.length >= 2), chosen = [];
    const thru = rs.filter(r => r.cells.includes(CENTER)).sort((x, y) => y.cells.length - x.cells.length || x.d - y.d)[0];
    if (thru) chosen.push(thru);
    if (n > 1) {
      let h = 2166136261; for (const ch of keyOf(cells)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
      const used = new Set(thru ? thru.cells : []);
      const pool = rs.filter(r => r !== thru && r.cells.length >= 3 && !r.cells.includes(CENTER) && !r.cells.some(i => used.has(i)));
      const long = pool.filter(r => r.cells.length >= 4), from = long.length ? long : pool;
      if (from.length) chosen.push(from[h % from.length]);
    }
    const locked = [...new Set(chosen.flatMap(r => r.cells))].sort((x, y) => x - y), out = cells.slice();
    for (const i of locked) out[i] = Object.assign({}, cells[i], { lock: true });
    return { cells: out, locked };
  }
  /* a copy of a puzzle with locked words (n words; the level's own count when n is omitted); drops a lock if the board would have no play left */
  function withLocks(p, n) {
    setBoard(p.n || 15);
    for (let k = n == null ? LEVELS[p.lv].locks || 0 : n; k > 0; k--) {
      const L2 = lockWords(p.cells, k);
      const q = solve(L2.cells, p.rack, { depth: 1, beam: 1, keep: 1, lifts: 0 });
      if (q && q.best >= 8) return Object.assign({}, p, { cells: L2.cells, locked: L2.locked, locks: k, par: null });
    }
    return Object.assign({}, p, { locked: [], locks: 0, par: null });
  }
  /* all three solvers: `best` is the beam-search score, `high` the best of that, the rebuild score and the anchor score; `steps` is the beam line used for hints */
  function analyze(start, rack) {
    const a = solve(start, rack) || { best: 1, steps: [], cells: null, used: 0 }, b = rebuild(start, rack), c = anchorSolve(start, rack);
    return { best: a.best, high: Math.max(a.best, b ? b.best : 0, c ? c.best : 0), rb: b ? b.best : 0, an: c ? c.best : 0, mat: material(start, rack), steps: a.steps, cells: a.cells, rebuilt: b ? b.cells : null };
  }
  return { anchorSolve, get lexSize() { return L.set.size; }, get N() { return N; }, get NN() { return NN; }, get CENTER() { return CENTER; }, get MUL() { return MUL; }, get PREMIUM() { return PREMIUM; }, get NBR() { return NBR; }, setBoard, material, BRONZE_K, VAL, DIST, LEVELS, BANDS, MEDALS, TWO_LIST, init, isWord, at, row, col, runs, validate, changed, score, isLive, thresholds, medalFor, buildBoard, drawRack, metrics, classOf, makePuzzle, lockWords, withLocks, solve, rebuild, analyze, mkTile, LETTERS, VOWELS, HARD };
});
