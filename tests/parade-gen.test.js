/* Run from the repo root: node tests/parade-gen.test.js [--bench] [--quick]
   Evaluates the GEN block (between the GEN and ENDGEN marker comments) of pollinator-parade.html and checks
   every puzzle: unique solution, completes under the human-style solver at its tier cap,
   rating matches the walk, and Hint steps are always sound. */
const fs = require('fs'), assert = require('assert');
global.window = global; global.location = { search: '', href: 'x' }; global.document = {};
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null, setItem() {} }, configurable: true, writable: true });
require('../js/common.js');
const html = fs.readFileSync(__dirname + '/../pollinator-parade.html', 'utf8');
const src = html.slice(html.indexOf('/*GEN*/') + 7, html.indexOf('/*ENDGEN*/'));
const api = new Function('PZ', src + '\nreturn {makeParade,solveHex,solveHuman,humanStep,initHuman,findTrails,checkBedRules,PLAN,planMiss,rateProfile,hintProfile};')(PZ);
const LV = [{ r: 2, maxD: 5 }, { r: 3, maxD: 7 }];
const bench = process.argv.includes('--bench'), quick = process.argv.includes('--quick');
const N = [quick ? 4 : (bench ? 40 : 12), quick ? 2 : (bench ? 15 : 5)];
const stats = {};
for (let li = 0; li < 2; li++) for (let want = 0; want < 3; want++) {
  const s = stats[`R${LV[li].r} want${want}`] = { n: 0, hit: 0, ms: 0, givens: [], tiers: {}, fail: 0 };
  for (let seed = 1; seed <= N[li]; seed++) {
    const t0 = Date.now();
    const p = api.makeParade(LV[li], PZ.rng(seed * 7919 + want), want);
    s.ms += Date.now() - t0;
    if (!p) { s.fail++; continue; }
    s.n++; s.givens.push(p.givens.size); s.tiers[p.tier] = (s.tiers[p.tier] || 0) + 1;
    if (p.d === want) s.hit++;
    // invariants
    assert.strictEqual(api.solveHex(p.grid, p.playable, p.peers, p.maxD, p.givens, p.bedRules, 2).length, 1, 'unique');
    assert.ok(api.checkBedRules(p.grid, p.playable, p.solVals, p.bedRules), 'solution satisfies beds');
    assert.ok(api.solveHuman(p, p.givens, 6).solved, 'solvable at the top tier');
    // per-puzzle targets (not just pooled averages): every puzzle meets its plan and is rated as asked
    assert.strictEqual(api.planMiss(LV[li].r, want, p.prof), 0, `plan met ${JSON.stringify(p.prof)}`);
    assert.strictEqual(api.rateProfile(LV[li].r, p.prof), want, 'rating follows the hint profile');
    assert.strictEqual(p.d, want);
    // hint walk: every hint matches the solution and the walk finishes
    const vals = Array(p.grid.cells.length).fill(null);
    for (const [id, d] of p.givens) vals[id] = d;
    const seen = [0, 0, 0, 0, 0, 0, 0];
    for (let k = p.givens.size; k < p.playable.length; k++) {
      const h = api.humanStep(p, vals);
      assert.ok(h, 'hint available'); seen[h.tier]++; assert.strictEqual(h.d, p.solVals[h.id], 'hint correct'); assert.ok(h.msg.length > 10);
      vals[h.id] = h.d;
    }
    assert.deepStrictEqual(seen, p.prof, 'hint tiers match the generation profile');
    if (seen[6]) stats[`R${LV[li].r} want${want}`].t6 = (stats[`R${LV[li].r} want${want}`].t6 || 0) + 1;
  }
}
for (const [k, s] of Object.entries(stats)) {
  const g = s.givens.slice().sort((a, b) => a - b);
  console.log(k.padEnd(12), `n=${s.n} fail=${s.fail} hit=${s.hit}/${s.n} givens[${g[0]}..${g[g.length - 1]}] tiers=${JSON.stringify(s.tiers)} tier6Puzzles=${s.t6 || 0} avg=${(s.ms / Math.max(1, s.n)).toFixed(0)}ms`);
  assert.strictEqual(s.fail, 0, 'no failed builds');
}
console.log('parade-gen: ok');
