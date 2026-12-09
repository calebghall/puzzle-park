/* Run from the repo root: node tests/pollinator-parade.test.js
   Generated puzzles are unique, hints finish them, and every hint spells out its reasoning within the caps. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
global.window = global; global.location = { search: '', href: 'x' }; global.document = {};
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null, setItem() {} }, configurable: true, writable: true });
require('../js/common.js');

const html = fs.readFileSync(path.join(__dirname, '..', 'pollinator-parade.html'), 'utf8');
const src = html.slice(html.indexOf('/*GEN*/') + 7, html.indexOf('/*ENDGEN*/'));
assert.ok(src.length > 100, 'generator block exists');
const api = new Function('PZ', src + '\nreturn {makeParade,solveHex,humanStep,MAX_ELIM,MAX_CHAIN};')(PZ);
assert.strictEqual(api.MAX_ELIM, 2);
assert.strictEqual(api.MAX_CHAIN, 3);

for (const t of [
  { lvl: { r: 2, maxD: 5 }, want: 0, seed: 217 }, { lvl: { r: 2, maxD: 5 }, want: 2, seed: 819 },
  { lvl: { r: 3, maxD: 7 }, want: 0, seed: 1427 }, { lvl: { r: 3, maxD: 7 }, want: 2, seed: 3049 }
]) {
  const p = api.makeParade(t.lvl, PZ.rng(t.seed), t.want);
  assert.ok(p, 'puzzle generated');
  assert.strictEqual(api.solveHex(p.grid, p.playable, p.peers, p.maxD, p.givens, p.bedRules, 2).length, 1, 'unique solution');
  const vals = Array(p.grid.cells.length).fill(null);
  for (const [id, d] of p.givens) vals[id] = d;
  while (p.playable.some(id => vals[id] == null)) {
    const h = api.humanStep(p, vals);
    assert.ok(h, 'a hint exists for every incomplete board');
    assert.strictEqual(h.d, p.solVals[h.id], 'hint agrees with the unique solution');
    assert.ok((h.msg.match(/cannot be/g) || []).length <= api.MAX_ELIM + 1, 'eliminations stay within the cap');
    assert.ok(!/\.\./.test(h.msg) && !/\)\./.test(h.msg.replace(/\)\. So /g, '')), 'no doubled punctuation');
    vals[h.id] = h.d;
  }
}
console.log('pollinator-parade: ok');
