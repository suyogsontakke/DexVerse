import test from 'node:test';
import assert from 'node:assert/strict';
import { xpOf, progressOf, loadDiscoveries } from '../public/store.js';

const item = (module, name) => ({ id: name, module, name });

test('XP: new object, repeat and first module bonus', () => {
  assert.equal(xpOf([]), 0);
  assert.equal(xpOf([item('eco', 'Bottle')]), 75);
  assert.equal(xpOf([item('eco', 'Bottle'), item('eco', ' bottle ')]), 85);
  assert.equal(xpOf([item('eco', 'Bottle'), item('plant', 'Rose')]), 150);
});

test('level goes up every 300 XP', () => {
  const list = ['eco', 'civic', 'plant', 'food'].map((m) => item(m, m));
  assert.equal(progressOf(list.slice(0, 3)).level, 1);
  assert.equal(progressOf(list).level, 2);
  assert.equal(progressOf(list).inLevel, 0);
});

test('badges are earned only when the goal is reached', () => {
  const earned = (list) => progressOf(list).badges.filter((b) => b.earned).map((b) => b.id);
  assert.deepEqual(earned([]), []);
  assert.deepEqual(earned([item('eco', 'a'), item('eco', 'b'), item('eco', 'c')]), ['first', 'green']);
  assert.ok(earned(['eco', 'civic', 'plant', 'food', 'learn'].map((m) => item(m, m))).includes('master'));
});

test('damaged storage gives an empty list, not a crash', () => {
  assert.deepEqual(loadDiscoveries({ getItem: () => '{oops' }), []);
  assert.deepEqual(loadDiscoveries({ getItem: () => null }), []);
});
