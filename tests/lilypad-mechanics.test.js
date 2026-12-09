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
vm.runInNewContext(`${match[1]}\nglobalThis.mechanics = { moveOption, duckThreatens, solveBFS, makePond, displayVelocity, formatVelocity, moveMarker };`, sandbox);
const { moveOption, duckThreatens, solveBFS, makePond, displayVelocity, formatVelocity, moveMarker } = sandbox.mechanics;
assert.equal(displayVelocity(0, -2).y, 2, 'upward velocity is positive on the displayed Y axis');
assert.equal(displayVelocity(0, 2).y, -2, 'downward velocity is negative on the displayed Y axis');
assert.equal(formatVelocity(2, -1), '→ 2, ↑ 1', 'callout shows rightward and upward velocity');
assert.equal(formatVelocity(-2, 1), '← 2, ↓ 1', 'callout shows leftward and downward velocity');
assert.equal(formatVelocity(0, 0), '0, 0', 'zero velocity has no direction arrow');
assert.equal(moveMarker({ valid: true }), '○', 'valid keypad moves use the board circle');
assert.equal(moveMarker({ valid: false }), '✕', 'invalid keypad moves use the board cross');
assert.equal(moveMarker(null), '✕', 'unavailable keypad moves use the board cross');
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
let cattailCount = 0;
for (const obstacle of generated.obstacles) {
  if (obstacle.kind === 'duck') {
    assert.equal(generated.ducks[obstacle.y][obstacle.x], true);
    assert.equal(generated.water[obstacle.y][obstacle.x], false);
  } else if (obstacle.kind === 'pad') {
    assert.equal(generated.pads[obstacle.y][obstacle.x], true);
    assert.equal(generated.slowTiles[obstacle.y][obstacle.x], true);
    assert.equal(generated.water[obstacle.y][obstacle.x], true);
  } else if (obstacle.kind === 'cattail') {
    cattailCount++;
    assert.equal(generated.cattails[obstacle.y][obstacle.x], true);
    assert.equal(generated.slowTiles[obstacle.y][obstacle.x], true);
    assert.equal(generated.water[obstacle.y][obstacle.x], true);
    assert.ok(obstacle.variant >= 0 && obstacle.variant < 4, 'cattail variant is valid');
    assert.ok(obstacle.x !== generated.start.x || obstacle.y !== generated.start.y, 'cattails do not cover the start');
    assert.ok(obstacle.x !== generated.goal.x || obstacle.y !== generated.goal.y, 'cattails do not cover the goal');
    assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) =>
      obstacle.x + dx < 0 || obstacle.x + dx >= 18 ||
      obstacle.y + dy < 0 || obstacle.y + dy >= 10 ||
      !generated.pondMask[obstacle.y + dy][obstacle.x + dx]
    ), 'cattails grow at the pond edge');
  } else {
    assert.equal(generated.water[obstacle.y][obstacle.x], false);
  }
}
assert.ok(cattailCount >= 12, 'pond edges have a generous cattail border');
const shapes = new Set([generated.shape]);
const shapeCounts = { oval: 0, horseshoe: 0, arch: 0, L: 0 };
shapeCounts[generated.shape]++;
const routes = new Set([generated.routeAxis]);
const directions = new Set();
const horseshoeOrientations = new Set();
const archOrientations = new Set();
const lOrientations = new Set();
let hasDuckPair = generated.obstacles.filter(o => o.kind === 'duck').length === 2;
for (let seed = 1; seed <= 100; seed++) {
  const pond = makePond(false, PZ.rng(seed), null);
  assert.ok(pond, `generator returns a valid pond for seed ${seed}`);
  shapes.add(pond.shape);
  shapeCounts[pond.shape]++;
  routes.add(pond.routeAxis);
  directions.add(pond.start[pond.routeAxis] < pond.goal[pond.routeAxis] ? 'forward' : 'reverse');
  if (pond.shape === 'horseshoe') {
    horseshoeOrientations.add(pond.shapeOrientation);
    if (pond.shapeOrientation === 0) {
      for (let y = 5; y < pond.pondMask.length; y++) {
        assert.equal(pond.pondMask[y][8], false, 'downward horseshoe opening cuts through the inner ring');
        assert.equal(pond.pondMask[y][9], false, 'downward horseshoe opening has no straight bridge');
      }
    } else if (pond.shapeOrientation === 1) {
      for (let x = 0; x < 9; x++) {
        assert.equal(pond.pondMask[4][x], false, 'left horseshoe opening cuts through the inner ring');
        assert.equal(pond.pondMask[5][x], false, 'left horseshoe opening has no straight bridge');
      }
    } else if (pond.shapeOrientation === 2) {
      for (let y = 0; y < 5; y++) {
        assert.equal(pond.pondMask[y][8], false, 'upward horseshoe opening cuts through the inner ring');
        assert.equal(pond.pondMask[y][9], false, 'upward horseshoe opening has no straight bridge');
      }
    } else {
      for (let x = 9; x < pond.pondMask[0].length; x++) {
        assert.equal(pond.pondMask[4][x], false, 'right horseshoe opening cuts through the inner ring');
        assert.equal(pond.pondMask[5][x], false, 'right horseshoe opening has no straight bridge');
      }
    }
  } else if (pond.shape === 'arch') {
    archOrientations.add(pond.shapeOrientation);
  } else if (pond.shape === 'L') {
    lOrientations.add(pond.shapeOrientation);
  }
  const paired = pond.obstacles.filter(o => o.kind === 'duck');
  if (paired.length === 2) {
    hasDuckPair = true;
    assert.equal(Math.max(Math.abs(paired[0].x - paired[1].x), Math.abs(paired[0].y - paired[1].y)), 1, 'paired ducks are adjacent, including diagonals');
  }
}
assert.ok(shapes.size >= 3, 'generated ponds use multiple course shapes');
assert.ok(shapes.has('horseshoe'), 'generator can make horseshoe ponds');
assert.ok(shapes.has('arch'), 'generator can make arched ponds');
assert.ok(shapes.has('L'), 'generator can make L-shaped ponds');
assert.ok(shapeCounts.oval > Math.max(shapeCounts.horseshoe, shapeCounts.arch, shapeCounts.L), 'ovals are the most common generated shape');
assert.equal(horseshoeOrientations.size, 4, 'horseshoe openings use all four directions');
assert.equal(archOrientations.size, 4, 'arches use all four directions');
assert.equal(lOrientations.size, 4, 'L ponds use all four orientations');
assert.equal(routes.size, 2, 'courses can run horizontally or vertically');
assert.equal(directions.size, 2, 'start and goal can swap ends');
assert.ok(hasDuckPair, 'generator can place an adjacent duck pair');

const walkShapes = { oval: 0, horseshoe: 0, arch: 0, L: 0 };
for (let seed = 0; seed < 80; seed++) {
  const pond = makePond(false, PZ.rng(9100000 + seed * 7919), 1);
  assert.ok(pond, `generator returns a Walk pond for seed ${seed}`);
  assert.equal(pond.diff, 1, 'Walk generation returns the requested difficulty');
  walkShapes[pond.shape]++;
}
assert.ok(walkShapes.oval > Math.max(walkShapes.horseshoe, walkShapes.arch, walkShapes.L), 'ovals are most common for Walk puzzles');

const swirlWalkShapes = { oval: 0, horseshoe: 0, arch: 0, L: 0 };
for (let seed = 0; seed < 80; seed++) {
  const pond = makePond(true, PZ.rng(13100000 + seed * 7919), 1);
  assert.ok(pond, `generator returns a Swirling Currents Walk pond for seed ${seed}`);
  assert.equal(pond.diff, 1, 'Swirling Currents generation returns the requested difficulty');
  swirlWalkShapes[pond.shape]++;
}
assert.ok(swirlWalkShapes.oval > Math.max(swirlWalkShapes.horseshoe, swirlWalkShapes.arch, swirlWalkShapes.L), 'ovals remain the most common shape in Swirling Currents');

const underPar = solveBFS(
  generated.water, generated.currents, generated.slowTiles, generated.ducks,
  generated.start, generated.goal, true, generated.parSoft - 1
);
assert.equal(underPar.par, null, 'a generated puzzle cannot be solved in fewer than its par');
const beginnerPar = solveBFS(
  generated.water, generated.currents, generated.slowTiles, generated.ducks,
  generated.start, generated.goal, false, 12
).par;
assert.ok(beginnerPar, 'beginner mode has a computed par');
const beginnerUnderPar = solveBFS(
  generated.water, generated.currents, generated.slowTiles, generated.ducks,
  generated.start, generated.goal, false, beginnerPar - 1
);
assert.equal(beginnerUnderPar.par, null, 'beginner mode par is also the shortest possible solve');

console.log('lilypad-mechanics: ok');
