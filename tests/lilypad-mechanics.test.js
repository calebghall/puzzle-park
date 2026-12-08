/* Run from the repo root: node tests/lilypad-mechanics.test.js */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('lilypad-landing.html', 'utf8');
const match = html.match(/\/\*GEN\*\/([\s\S]*?)\/\*ENDGEN\*\//);
assert.ok(match, 'generator block exists');

const PZ = {
  rng(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 0x100000000;
    };
  },
  pick(items, random) {
    return items[Math.floor(random() * items.length)];
  },
  shuffle(items, random) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
};
const sandbox = { PZ, Math };
vm.runInNewContext(`${match[1]}\nglobalThis.mechanics = { moveOption, duckThreatens, solveBFS, makePond };`, sandbox);
const { moveOption, duckThreatens, solveBFS, makePond } = sandbox.mechanics;
const grid = fill => Array.from({ length: 10 }, () => Array(18).fill(fill));
const water = grid(true);
const pads = grid(false);
const ducks = grid(false);
const currents = grid(null).map(row => row.map(() => ({ dx: 0, dy: 0 })));

pads[1][2] = true;
let move = moveOption(water, currents, pads, ducks, { x: 1, y: 1, vx: 2, vy: 1 }, 0, 0);
assert.equal(move.x, 3, 'crossing a pad does not alter this move displacement');
assert.equal(move.vx, 1, 'crossing a pad reduces horizontal velocity by one');
assert.equal(move.vy, 0, 'crossing a pad reduces vertical velocity by one');

move = moveOption(water, currents, pads, ducks, { x: 1, y: 1, vx: 1, vy: 0 }, 0, 0);
assert.equal(move.vx, 0, 'landing on a pad reduces velocity once');
const reeds = grid(false);
reeds[2][4] = true;
move = moveOption(water, currents, reeds, ducks, { x: 3, y: 2, vx: 1, vy: 0 }, 0, 0);
assert.equal(move.vx, 0, 'landing on a cattail uses the same brake');

ducks[2][3] = true;
assert.equal(duckThreatens(ducks, 2, 1, 1, 1), true, 'diagonal adjacency is dangerous at slow speed');
assert.equal(duckThreatens(ducks, 2, 1, 2, 1), false, 'fast movement is not eaten');
assert.equal(duckThreatens(ducks, 3, 2, 0, 0), false, 'a duck does not threaten its own square');
move = moveOption(water, currents, pads, ducks, { x: 1, y: 2, vx: 1, vy: 0 }, 0, 0);
assert.equal(move.eaten, true, 'slow landing beside a duck is lethal');
water[2][3] = false;
move = moveOption(water, currents, pads, ducks, { x: 2, y: 2, vx: 1, vy: 0 }, 0, 0);
assert.equal(move.valid, false, 'the duck square itself blocks movement');

const solverWater = grid(true);
const solverPads = grid(false);
const solverDucks = grid(false);
const solverCurrents = grid(null).map(row => row.map(() => ({ dx: 0, dy: 0 })));
solverPads[1][3] = true;
solverDucks[2][3] = true;
solverWater[2][3] = false;
solverCurrents[1][2] = { dx: 1, dy: 0 };
const threatened = solveBFS(
  solverWater, solverCurrents, solverPads, solverDucks,
  { x: 2, y: 1, vx: 0, vy: 0 }, { x: 3, y: 1 }, true, 1
);
assert.equal(threatened.par, null, 'solver never uses a fatal duck-adjacent landing');

const generated = makePond(false, PZ.rng(4), 0);
assert.ok(generated, 'generator returns a valid pond');
for (const obstacle of generated.obstacles) {
  if (obstacle.kind === 'duck') {
    assert.equal(generated.ducks[obstacle.y][obstacle.x], true);
    assert.equal(generated.water[obstacle.y][obstacle.x], false);
  } else if (obstacle.kind === 'pad') {
    assert.equal(generated.pads[obstacle.y][obstacle.x], true);
    assert.equal(generated.slowTiles[obstacle.y][obstacle.x], true);
    assert.equal(generated.water[obstacle.y][obstacle.x], true);
  } else if (obstacle.kind === 'cattail') {
    assert.equal(generated.cattails[obstacle.y][obstacle.x], true);
    assert.equal(generated.slowTiles[obstacle.y][obstacle.x], true);
    assert.equal(generated.water[obstacle.y][obstacle.x], true);
    assert.ok(obstacle.variant >= 0 && obstacle.variant < 4, 'cattail variant is valid');
  } else {
    assert.equal(generated.water[obstacle.y][obstacle.x], false);
  }
}
assert.equal(generated.obstacles.filter(o => o.kind === 'duck').length, 1, 'fixed seed places one duck');

const paired = makePond(false, PZ.rng(11), 0).obstacles.filter(o => o.kind === 'duck');
assert.equal(paired.length, 2, 'fixed seed places a duck pair');
assert.equal(Math.max(Math.abs(paired[0].x - paired[1].x), Math.abs(paired[0].y - paired[1].y)), 1, 'paired ducks are adjacent, including diagonals');

console.log('lilypad-mechanics: ok');
