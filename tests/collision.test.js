import assert from 'node:assert/strict';
import { Collision } from '../src/engine/Collision.js';

assert.equal(Collision.aabb({ x: 0, y: 0, width: 10, height: 10 }, { x: 5, y: 5, width: 10, height: 10 }), true);
assert.equal(Collision.aabb({ x: 0, y: 0, width: 10, height: 10 }, { x: 20, y: 20, width: 10, height: 10 }), false);
assert.equal(Collision.circle({ x: 0, y: 0, radius: 5 }, { x: 8, y: 0, radius: 5 }), true);
assert.equal(Collision.circleAABB({ x: 12, y: 5, radius: 3 }, { x: 0, y: 0, width: 10, height: 10 }), true);
assert.equal(Collision.pointInAABB(5, 5, { x: 0, y: 0, width: 10, height: 10 }), true);
assert.equal(Collision.pointInCircle(3, 4, { x: 0, y: 0, radius: 5 }), true);
console.log('collision.test.js passed');
