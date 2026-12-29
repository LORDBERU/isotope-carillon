import assert from 'node:assert/strict';
import { LEVELS } from '../src/levels/LevelData.js';

assert.equal(LEVELS.length, 10, 'Expected exactly 10 levels');
for (const lvl of LEVELS) {
  assert.ok(lvl.id && lvl.name, 'Level missing id/name');
  assert.ok(lvl.platforms.length > 0, 'Level ' + lvl.id + ' has no platforms');
  assert.ok(lvl.bells.length > 0, 'Level ' + lvl.id + ' has no bells');
  assert.ok(lvl.gates.length > 0, 'Level ' + lvl.id + ' has no gates');
  assert.ok(lvl.exit, 'Level ' + lvl.id + ' missing exit');
}
console.log('levels.test.js passed');
