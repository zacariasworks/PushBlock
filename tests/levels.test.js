const test = require('node:test');
const assert = require('node:assert/strict');
const LEVELS = require('../level.js');
const { parseRoom, step, inputFromChar } = require('../rules.js');
const { unlockedKeys } = require('../session.js');
const { solve } = require('./solver.js');

const play = (map, solution) => {
  let s = parseRoom(map); const events = [];
  for (const ch of solution) { const r = step(s, inputFromChar(ch)); s = r.state; events.push(...r.events); }
  return { s, events };
};
const offset = s => s.robots.tug.x - s.robots.bump.x;

test('World 1 has the 5 rooms of the design, in order', () => {
  assert.deepEqual(LEVELS.map(l => l.name), ['One Signal', 'Bump', 'Tug', 'Drones', 'Final Test']);
  assert.deepEqual(LEVELS.map(l => l.newKey), [null, null, 'pull', 'wait', null]);
});

LEVELS.forEach((room, i) => {
  const keys = unlockedKeys(LEVELS, i);
  test(`room ${i + 1} fits one screen and parses`, () => {
    assert.ok(room.map.length <= 9 && room.map[0].length <= 16);
    parseRoom(room.map);
  });
  test(`room ${i + 1} solution uses only unlocked keys and wins`, () => {
    const allowed = 'RL' + (keys.pull ? 'rl' : '') + (keys.wait ? 'W' : '');
    assert.ok([...room.solution].every(ch => allowed.includes(ch)));
    assert.equal(play(room.map, room.solution).s.status, 'won');
  });
  test(`room ${i + 1} par is the shortest solution`, () => {
    assert.equal(room.par, room.solution.length);
    assert.equal(solve(room.map, keys).steps, room.par);
  });
});

test('room 1 has no hazards and needs the gap', () => {
  const r = LEVELS[0];
  assert.ok(!r.map.join('').match(/[\^GPB]/));
  assert.notEqual(offset(parseRoom(r.map)), offset(play(r.map, r.solution).s));
});

test('room 2 cannot be solved without a push, and needs the gap', () => {
  const r = LEVELS[1];
  assert.equal(solve(r.map, { pull: false, wait: false, forbid: ['push'] }), null);
  assert.notEqual(offset(parseRoom(r.map)), offset(play(r.map, r.solution).s));
  // The splitting wall: its stop tile is the only tile in row 1. Both robots
  // start before it and finish past it, the wall holds Bump on the way, and
  // without the stop tile the gap can never close.
  const wallX = r.map[1].indexOf('#');
  const start = parseRoom(r.map), run = play(r.map, r.solution);
  assert.ok(start.robots.bump.x < wallX && start.robots.tug.x < wallX);
  assert.ok(run.s.robots.bump.x > wallX && run.s.robots.tug.x > wallX);
  assert.ok(run.events.some(e => e.type === 'blocked' && e.who === 'bump'));
  const noStop = r.map.map((row, i) => (i === 1 ? row.replace('#', '.') : row));
  assert.equal(solve(noStop, { pull: false, wait: false }), null);
});

test('room 3 cannot be solved without a pull', () => {
  assert.equal(solve(LEVELS[2].map, { pull: false, wait: false }), null);
});

test('room 4 needs the wait key and a crush', () => {
  const r = LEVELS[3];
  assert.equal(solve(r.map, { pull: true, wait: false }), null);
  assert.ok(play(r.map, r.solution).events.some(e => e.type === 'crush'));
});

test('room 5 needs both push and pull, and starts on two heights', () => {
  const r = LEVELS[4];
  assert.equal(solve(r.map, { pull: false, wait: true }), null);
  assert.equal(solve(r.map, { pull: true, wait: true, forbid: ['push'] }), null);
  const s = parseRoom(r.map);
  assert.notEqual(s.robots.bump.y, s.robots.tug.y);
});
