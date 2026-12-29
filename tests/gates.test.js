import assert from 'node:assert/strict';
import { LEVELS } from '../src/levels/LevelData.js';
import { Gate } from '../src/entities/Gate.js';

for (const lvl of LEVELS) {
  const bellIds = new Set(lvl.bells.map((b) => b.id));
  for (const gDef of lvl.gates) {
    const gate = new Gate(gDef);
    for (const id of gDef.sequence) {
      assert.ok(bellIds.has(id), 'Missing bell ' + id + ' in level ' + lvl.id);
      const res = gate.handleBell(id);
      assert.ok(res === 'match' || res === 'unlock');
    }
    assert.equal(gate.unlocked, true, 'Gate did not unlock in level ' + lvl.id);
  }
}
console.log('gates.test.js passed');
