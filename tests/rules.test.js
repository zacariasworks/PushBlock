const test = require('node:test');
const assert = require('node:assert/strict');
const { parseRoom, step, inputFromChar } = require('../rules.js');

const R = { dir: 1, pull: false }, L = { dir: -1, pull: false };
const RP = { dir: 1, pull: true }, WAIT = { dir: 0, pull: false };
const run = (map, inputs) => inputs.reduce((s, i) => step(s, i).state, parseRoom(map));

test('parseRoom reads size, robots, exits and walls', () => {
  const s = parseRoom(['........', '12....OO', '########']);
  assert.equal(s.w, 8); assert.equal(s.h, 3);
  assert.deepEqual(s.robots.bump, { x: 0, y: 1, alive: true });
  assert.deepEqual(s.robots.tug, { x: 1, y: 1, alive: true });
  assert.deepEqual(s.exits, [{ x: 6, y: 1 }, { x: 7, y: 1 }]);
  assert.equal(s.cells[0], '#');
  assert.equal(s.status, 'playing');
});

test('parseRoom rejects a room without two exits', () => {
  assert.throws(() => parseRoom(['12.O', '####']));
});

test('both robots move right, the front one first', () => {
  const r = step(parseRoom(['........', '12....OO', '########']), R);
  assert.deepEqual([r.state.robots.bump.x, r.state.robots.tug.x], [1, 2]);
  assert.equal(r.moved, true);
});

test('a two tile wall stops one robot while the other walks on', () => {
  const map = ['..#.....', '1.#.2.OO', '########'];
  const r = step(run(map, [R]), R);
  assert.deepEqual(r.state.robots.bump, { x: 1, y: 1, alive: true });
  assert.equal(r.state.robots.tug.x, 6);
  assert.ok(r.events.some(e => e.type === 'blocked' && e.who === 'bump'));
});

test('a robot climbs a step one tile high', () => {
  const s = run(['........', '1.#..2OO', '########'], [R, R]);
  assert.deepEqual([s.robots.bump.x, s.robots.bump.y], [2, 2]);
});

test('Bump pushes a crate and push wins over climb', () => {
  const r = step(parseRoom(['........', '1B...2OO', '########']), R);
  assert.deepEqual([r.state.robots.bump.x, r.state.robots.bump.y], [1, 1]);
  assert.deepEqual(r.state.crates[0], { id: 0, x: 2, y: 1 });
  assert.ok(r.events.some(e => e.type === 'push' && e.crate === 0 && e.to.x === 2));
});

test('Bump climbs a crate that cannot move', () => {
  const s = run(['........', '1BB..2OO', '########'], [R]);
  assert.deepEqual([s.robots.bump.x, s.robots.bump.y], [1, 2]);
  assert.deepEqual(s.crates.map(c => c.x), [1, 2]);
});

test('Tug cannot push, it climbs the crate', () => {
  const s = run(['........', '2B...1OO', '########'], [R]);
  assert.deepEqual([s.robots.tug.x, s.robots.tug.y], [1, 2]);
  assert.deepEqual([s.crates[0].x, s.crates[0].y], [1, 1]);
});

test('Tug pulls the crate behind it only while pull is held', () => {
  const map = ['........', '..B2.1OO', '########'];
  assert.equal(run(map, [RP]).crates[0].x, 3);
  assert.equal(run(map, [RP]).robots.tug.x, 4);
  assert.equal(run(map, [R]).crates[0].x, 2);
});

test('pull with nothing behind Tug is a plain move', () => {
  const r = step(parseRoom(['........', '...2.1OO', '########']), RP);
  assert.equal(r.state.robots.tug.x, 4);
  assert.ok(!r.events.some(e => e.type === 'pull'));
});

test('pull does nothing to Bump', () => {
  const s = run(['........', '..B1.2OO', '########'], [RP]);
  assert.equal(s.robots.bump.x, 4);
  assert.equal(s.crates[0].x, 2);
});

test('a robot never climbs onto its partner', () => {
  const r = step(parseRoom(['....#...', '..12#.OO', '########']), R);
  assert.deepEqual([r.state.robots.bump.x, r.state.robots.bump.y], [2, 1]);
  assert.equal(r.moved, false);
});

test('a robot cannot walk onto its partner\'s head', () => {
  const r = step(parseRoom(['........', '.1.#....', '.B2#..OO', '########']), R);
  assert.deepEqual(r.state.robots.bump, { x: 1, y: 2, alive: true });
  assert.deepEqual(r.state.robots.tug, { x: 2, y: 1, alive: true });
  assert.ok(r.events.some(e => e.type === 'blocked' && e.who === 'bump'));
});

test('wait moves no robot', () => {
  assert.equal(step(parseRoom(['........', '12....OO', '########']), WAIT).moved, false);
});

test('step never mutates its input', () => {
  const s = parseRoom(['........', '1B...2OO', '########']);
  const copy = structuredClone(s);
  step(s, R);
  assert.deepEqual(s, copy);
});

test('inputFromChar reads solution letters', () => {
  assert.deepEqual(inputFromChar('r'), { dir: 1, pull: true });
  assert.deepEqual(inputFromChar('W'), { dir: 0, pull: false });
});

test('a robot walks off a ledge and falls to the floor', () => {
  const map = ['1.......', '##......', '.....2OO', '########'];
  const r = step(run(map, [R]), R);
  assert.deepEqual([r.state.robots.bump.x, r.state.robots.bump.y], [2, 1]);
  assert.ok(r.events.some(e => e.type === 'fall' && e.id === 'bump' && e.from.y === 3 && e.to.y === 1));
});

test('design example, a crate pushed into the hole fills the molten metal', () => {
  const map = ['.1.B......', '#####.####', '..........', '2.......OO', '#####^####'];
  const r = step(run(map, [R, R]), R);
  assert.equal(r.state.crates.length, 0);
  assert.equal(r.state.cells[0 * 10 + 5], '=');
  assert.ok(r.events.some(e => e.type === 'fill' && e.at.x === 5 && e.at.y === 0));
  const s4 = step(r.state, R).state;
  assert.deepEqual(s4.robots.bump, { x: 5, y: 1, alive: true });
});

test('a robot walking over molten metal is destroyed', () => {
  const r = step(run(['........', '1....2OO', '##^#####'], [R]), R);
  assert.equal(r.state.robots.bump.alive, false);
  assert.ok(r.events.some(e => e.type === 'destroyed' && e.who === 'bump' && e.cause === 'metal'));
});

test('a falling crate crushes a guard drone and lands', () => {
  const r = step(parseRoom(['1B......', '##.#####', '..G..2OO', '########']), R);
  assert.equal(r.state.drones[0].alive, false);
  assert.deepEqual([r.state.crates[0].x, r.state.crates[0].y], [2, 1]);
  assert.ok(r.events.some(e => e.type === 'crush' && e.drone === 0 && e.crate === 0));
});

test('a crate rests on a robot and falls when the robot leaves', () => {
  const map = ['1B......', '##.#####', '..2#..OO', '########'];
  const s1 = run(map, [R]);
  assert.deepEqual([s1.crates[0].x, s1.crates[0].y], [2, 2]);
  assert.equal(s1.robots.tug.alive, true);
  const s2 = step(s1, L).state;
  assert.deepEqual([s2.crates[0].x, s2.crates[0].y], [2, 1]);
});

const WAIT4 = [WAIT, WAIT, WAIT, WAIT];

test('a patrol moves one tile per step and turns at walls', () => {
  let s = parseRoom(['..........', '12OO.#.P.#', '##########']);
  const xs = WAIT4.map(i => (s = step(s, i).state).drones[0].x);
  assert.deepEqual(xs, [6, 7, 8, 7]);
});

test('a patrol turns at a floor edge', () => {
  const s = step(parseRoom(['.........', '12OO..P..', '#####.###']), WAIT).state;
  assert.deepEqual([s.drones[0].x, s.drones[0].dir], [7, 1]);
});

test('walking into a drone destroys the robot and loses the room', () => {
  const r = step(parseRoom(['........', '1G...2OO', '########']), R);
  assert.equal(r.state.status, 'lost');
  assert.ok(r.events.some(e => e.type === 'destroyed' && e.who === 'bump' && e.cause === 'drone'));
});

test('a patrol walking into a robot destroys it', () => {
  const s = run(['........', '1.P..2OO', '########'], [WAIT, WAIT]);
  assert.equal(s.robots.bump.alive, false);
  assert.equal(s.status, 'lost');
});

test('one robot on an exit is not a win', () => {
  assert.equal(run(['........', '1....O2O', '########'], [R]).status, 'playing');
});

test('design example room is won in 8 steps', () => {
  const map = ['.1.B......', '#####.####', '..........', '2.......OO', '#####^####'];
  const r = step(run(map, Array(7).fill(R)), R);
  assert.equal(r.state.status, 'won');
  assert.equal(r.events.at(-1).type, 'win');
});
