/* Run from the repo root: node tests/pollinator-parade.test.js
   Checks that generated puzzles are unique and the hint deductions can finish them. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'pollinator-parade.html'), 'utf8');
const source = html.match(/\/\*GEN\*\/([\s\S]*?)\/\*ENDGEN\*\//);
assert.ok(source, 'generator block exists');

const PZ = {
  pick(values, rng) {
    return values[Math.floor(rng() * values.length)];
  },
  shuffle(values, rng) {
    for (let i = values.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [values[i], values[j]] = [values[j], values[i]];
    }
    return values;
  }
};
const context = { PZ };
vm.createContext(context);
vm.runInContext(`${source[1]}\nglobalThis.pollinator = { makeParade, solveHex, paradeStep, canSolveParade };`, context);

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

for (const testCase of [
  { r: 2, maxD: 5, difficulty: 0, seed: 217 },
  { r: 2, maxD: 5, difficulty: 2, seed: 819 },
  { r: 3, maxD: 7, difficulty: 0, seed: 1427 },
  { r: 3, maxD: 7, difficulty: 2, seed: 3049 }
]) {
  const p = context.pollinator.makeParade(
    { r: testCase.r, maxD: testCase.maxD },
    seeded(testCase.seed),
    testCase.difficulty
  );
  assert.ok(p, `generates ${testCase.r}-radius puzzle at difficulty ${testCase.difficulty}`);
  assert.strictEqual(
    context.pollinator.solveHex(p.grid, p.playable, p.peers, p.maxD, p.givens, p.bedRules, 2).length,
    1,
    'puzzle has exactly one solution'
  );
  assert.strictEqual(context.pollinator.canSolveParade(p), true, 'logical steps finish the puzzle');

  const vals = Array(p.grid.cells.length).fill(null);
  for (const [id, d] of p.givens) vals[id] = d;
  while (p.playable.some(id => vals[id] == null)) {
    const step = context.pollinator.paradeStep(p, vals);
    assert.ok(step, 'every incomplete position has a forced move');
    assert.strictEqual(step.d, p.solVals[step.id], 'each forced move agrees with the unique solution');
    vals[step.id] = step.d;
  }
}

console.log('pollinator-parade: ok');
