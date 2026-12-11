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
  const BINGO = 50;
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
  function init(dict) {
    if (L.ready) return;
    const words = TWO_LIST.concat(String(dict).split(' ').filter(w => w.length >= 3));
    for (const w of words) {
      L.set.add(w);
      (L.byLen[w.length] = L.byLen[w.length] || []).push(w);
      const seen = L.byLenLetter[w.length] = L.byLenLetter[w.length] || {};
      for (const ch of new Set(w)) (seen[ch] = seen[ch] || []).push(w);
      const g = sigOf(w), a = L.sig.get(g);
      if (a) a.push(w); else L.sig.set(g, [w]);
    }
    L.ready = true;
  }
  const isWord = w => L.set.has(w);

  /* ---- grid helpers: d 0 = across (line is the row), d 1 = down (line is the column) ---- */
  const at = (d, line, k) => d === 0 ? line * N + k : k * N + line;
  const row = i => (i / N) | 0, col = i => i % N;
  setBoard(15);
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
    let count = 0, first = -1;
    for (let i = 0; i < NN; i++) if (cells[i]) { count++; if (first < 0) first = i; if (cells[i].ch === '?') unassigned.push(i); }
    for (const r of rs) { for (const i of r.cells) inRun[i] = 1; if (!isWord(r.word)) bad.push(r); }
    const lone = [];
    for (let i = 0; i < NN; i++) if (cells[i] && !inRun[i]) lone.push(i);
    const disc = [];
    if (first >= 0) {
      const seen = new Uint8Array(NN), q = [first]; seen[first] = 1;
      while (q.length) { const i = q.pop(); for (const j of NBR[i]) if (cells[j] && !seen[j]) { seen[j] = 1; q.push(j); } }
      for (let i = 0; i < NN; i++) if (cells[i] && !seen[i]) disc.push(i);
    }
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
     A tile is "live" when it came from the rack (from -1) or now rests on a square other than the one it started on.
     Words identical to the starting board (same letters, same squares) score nothing. */
  function score(start, cells, rackStart, rackPlayed) {
    const was = new Set(); for (const r of runs(start)) was.add(r.d + ':' + r.cells[0] + ':' + r.word);
    const words = []; let total = 0;
    for (const r of runs(cells)) {
      if (was.has(r.d + ':' + r.cells[0] + ':' + r.word)) continue;
      let sum = 0, wm = 1;
      for (const i of r.cells) {
        const t = cells[i], live = t.from !== i, m = MUL[i];
        sum += (t.blank ? 0 : VAL[t.ch]) * (live ? m[0] : 1);
        if (live) wm *= m[1];
      }
      const pts = sum * wm; total += pts; words.push({ word: r.word, pts, cells: r.cells, d: r.d });
    }
    const bingo = rackStart === 7 && rackPlayed === 7;
    if (bingo) total += BINGO;
    return { total, words, bingo };
  }
  const MEDALS = [['Bronze', .6], ['Silver', .75], ['Gold', .9], ['Master', 1]];
  const thresholds = max => MEDALS.map(([name, f]) => ({ name, at: Math.max(1, Math.ceil(max * f - 1e-9)) }));
  const medalFor = (pts, max) => { let m = null; for (const t of thresholds(max)) if (pts >= t.at) m = t.name; return m; };

  /* ---- generation ---- */
  const LEVELS = [
    { name: 'Early Game', lo: 15, hi: 22, lens: [3, 3, 4, 4, 5, 5, 6, 7] },
    { name: 'Mid Game', lo: 30, hi: 40, lens: [2, 3, 3, 4, 4, 5, 5, 6] },
    { name: 'Late Game', lo: 50, hi: 65, lens: [2, 2, 3, 3, 3, 4, 4, 5] },
    { name: 'Quick 9×9', n: 9, lo: 10, hi: 16, lens: [2, 3, 3, 4, 4, 5, 5, 6] },
    { name: 'Travel 11×11', n: 11, lo: 16, hi: 26, lens: [2, 3, 3, 4, 4, 5, 5, 6] }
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
      /* a seed word across or down through the centre */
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
  const BANDS = [[1.7, 2.35], [2.35, 3.0], [3.4, 4.05], [1.7, 2.45], [1.95, 2.75]];
  const classOf = (lv, raw) => raw < BANDS[lv][0] ? 0 : raw < BANDS[lv][1] ? 1 : 2;

  function makePuzzle(lvIndex, r) {
    const lvl = LEVELS[lvIndex]; setBoard(lvl.n || 15);
    const b = buildBoard(lvl, r);
    if (!b) return null;
    const rack = drawRack(b.left, r), m = metrics(b.cells, rack);
    const quick = solve(b.cells, rack, { depth: 1, beam: 1, keep: 1 });
    if (!quick || quick.best < (lvIndex === 0 ? 10 : 8)) return null;
    return { lv: lvIndex, level: lvl.name, n: N, cells: b.cells, rack, metrics: m, diff: classOf(lvIndex, m.raw) };
  }

  /* ---- solver: beam search over "line rewrites" ----
     A move picks a stretch of a row or column bounded by empty squares (or the edge) and rewrites it as one dictionary word, made
     from the tiles already in the stretch plus rack tiles for its empty squares (blanks stand for any letter). Every side word must
     stay valid. Moves compose, so the search also finds extensions, hooks, anagrams and two-word plays; the final board is scored
     with the real scorer against the starting board. The result is a score the puzzle can reach (the medals' MaxScore), not a proof of the best. */
  function subsetsOf(rack) {
    const out = [[]], seen = new Set();
    for (let mask = 1; mask < (1 << rack.length); mask++) {
      const idx = []; for (let j = 0; j < rack.length; j++) if (mask >> j & 1) idx.push(j);
      const key = idx.map(j => rack[j].ch).sort().join('');
      if (seen.has(key)) continue; seen.add(key);
      let sum = 0, blanks = 0; for (const j of idx) { if (rack[j].blank && rack[j].ch === '?') blanks++; else sum += Z[rack[j].ch]; }
      (out[idx.length] = out[idx.length] || []).push({ idx, sum, blanks });
    }
    return out;
  }
  const premiumRank = (i) => MUL[i][0] * 2 + MUL[i][1] * 5;
  function applyRewrite(st, d, line, a, b, w, winTiles, sub) {
    const len = b - a + 1, cells = st.cells.slice(), pool = [];
    for (const t of winTiles) pool.push(t);
    const blanks = [];
    for (const j of sub.idx) { const t = st.rack[j]; if (t.ch === '?') blanks.push(t); else pool.push(t); }
    const byCh = {};
    for (const t of pool) (byCh[t.ch] = byCh[t.ch] || []).push(t);
    const want = {}; for (let k = 0; k < len; k++) { (want[w[k]] = want[w[k]] || []).push(k); }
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
          cells[i] = t.from === -1 ? { ch: x, blank: false, from: -1 } : t;
        } else cells[i] = { ch: x, blank: true, from: -1 };
      }
    }
    return cells;
  }
  function expand(st, start, rackStart, subs, out) {
    const cells = st.cells, rl = st.rack.length;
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
            let sigs = [sw + sub.sum];
            for (let bl = 0; bl < sub.blanks; bl++) { const nx = []; for (const s0 of sigs) for (const ch of LETTERS) nx.push(s0 + Z[ch]); sigs = nx; }
            for (const sg of sigs) {
              const ws = L.sig.get(sg); if (!ws) continue;
              for (const w of ws) {
                if (w.length !== len) continue;
                const nc = applyRewrite(st, d, line, a, b, w, tiles, sub); if (!nc) continue;
                let ok = true;
                for (let k = 0; k < len && ok; k++) { const i = at(d, line, a + k), o = cells[i]; if (!o || o.ch !== nc[i].ch) ok = crossOk(nc, i, d, nc[i].ch); }
                if (!ok) continue;
                const used = new Set(sub.idx), rack = st.rack.filter((_, j) => !used.has(j));
                const played = rackStart - rack.length;
                if (!changed(start, nc, played)) continue;
                const sc = score(start, nc, rackStart, played).total;
                let key = ''; for (let i = 0; i < NN; i++) key += nc[i] ? nc[i].ch + (nc[i].from === i ? '' : '*') : '.';
                out.push({ cells: nc, rack, score: sc, key, steps: st.steps.concat([{ d, line, a, b, word: w, rackUsed: sub.idx.map(j => st.rack[j].ch === '?' ? '?' : st.rack[j].ch) }]) });
              }
            }
          }
        }
      }
    }
  }
  /* opts: depth (moves in a row), beam (states kept per round), keep (successors kept per state) */
  function solve(start, rack, opts) {
    const o = Object.assign({ depth: 4, beam: 8, keep: 24 }, opts || {}), rackStart = rack.length;
    let front = [{ cells: start, rack, score: 0, key: '', steps: [] }], best = null;
    const seen = new Set();
    for (let dd = 0; dd < o.depth; dd++) {
      const next = [];
      for (const st of front) {
        const subs = subsetsOf(st.rack), out = [];
        expand(st, start, rackStart, subs, out);
        out.sort((x, y) => y.score - x.score || (x.key < y.key ? -1 : x.key > y.key ? 1 : 0));
        let kept = 0;
        for (const s of out) { if (seen.has(s.key + '|' + s.rack.length)) continue; seen.add(s.key + '|' + s.rack.length); next.push(s); if (++kept >= o.keep) break; }
      }
      if (!next.length) break;
      next.sort((x, y) => y.score - x.score || (x.key < y.key ? -1 : x.key > y.key ? 1 : 0));
      for (const s of next) if (!best || s.score > best.score) best = s;
      front = next.slice(0, o.beam);
    }
    return best ? { best: best.score, cells: best.cells, steps: best.steps, used: rackStart - best.rack.length } : null;
  }

  return { get N() { return N; }, get NN() { return NN; }, get CENTER() { return CENTER; }, get MUL() { return MUL; }, get PREMIUM() { return PREMIUM; }, get NBR() { return NBR; }, setBoard, VAL, DIST, LEVELS, BANDS, BINGO, MEDALS, TWO_LIST, init, isWord, at, row, col, runs, validate, changed, score, thresholds, medalFor, buildBoard, drawRack, metrics, classOf, makePuzzle, solve, mkTile, LETTERS, VOWELS, HARD };
});
