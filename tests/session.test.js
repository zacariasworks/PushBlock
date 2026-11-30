const test = require('node:test');
const assert = require('node:assert/strict');
const { createSession, unlockedKeys } = require('../session.js');
const { parseRoom } = require('../rules.js');

const R = { dir: 1, pull: false };
const MOLTEN = ['........', '1....2OO', '##^#####'];

test('undo at the start of a room does nothing', () => {
  const s = createSession(MOLTEN);
  assert.equal(s.undo(), false);
  assert.deepEqual(s.state(), parseRoom(MOLTEN));
});

test('a move where nothing changes is not counted', () => {
  const s = createSession(['....#...', '..12#.OO', '########']);
  assert.equal(s.apply(R).counted, false);
  assert.equal(s.steps(), 0);
  assert.equal(s.undo(), false);
});

test('undo after a death restart returns to the step before the mistake', () => {
  const s = createSession(MOLTEN);
  s.apply(R);
  const before = structuredClone(s.state());
  s.apply(R);
  assert.equal(s.state().status, 'lost');
  s.restart();
  assert.deepEqual(s.state(), parseRoom(MOLTEN));
  assert.equal(s.steps(), 0);
  assert.equal(s.undo(), true);
  assert.deepEqual(s.state(), before);
  assert.equal(s.steps(), 1);
  assert.deepEqual(s.stats(), { undos: 1, restarts: 0, deaths: 1 });
});

test('a manual restart can be undone', () => {
  const s = createSession(MOLTEN);
  s.apply(R);
  s.restart();
  assert.equal(s.stats().restarts, 1);
  s.undo();
  assert.equal(s.steps(), 1);
  assert.equal(s.state().robots.bump.x, 1);
});

test('input after a win is ignored', () => {
  const s = createSession(['........', '.12OO...', '########']);
  s.apply(R); s.apply(R);
  assert.equal(s.state().status, 'won');
  assert.equal(s.apply(R).counted, false);
});

test('keys unlock in their room and stay unlocked', () => {
  const levels = [null, null, 'pull', 'wait', null].map(newKey => ({ newKey }));
  assert.deepEqual(unlockedKeys(levels, 1), { pull: false, wait: false });
  assert.deepEqual(unlockedKeys(levels, 2), { pull: true, wait: false });
  assert.deepEqual(unlockedKeys(levels, 4), { pull: true, wait: true });
});
