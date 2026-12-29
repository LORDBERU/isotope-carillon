import assert from 'node:assert/strict';
import { Player } from '../src/entities/Player.js';
import { Bell } from '../src/entities/Bell.js';
import { ParticleSystem } from '../src/entities/Particles.js';

const player = new Player(10, 20);
player.triggerStrike();
player.updateAnimation(0.016);
assert.equal(player.state, 'strike');

const bell = new Bell({ id: '1', x: 100, y: 100, note: 'C5' });
bell.strike();
bell.update(0.016, 0.1);
assert.ok(bell.ripples.length >= 1);

const ps = new ParticleSystem();
ps.seedAmbient(12, 1280, 720);
ps.burst(100, 100, '#5eead4', 8, 120);
ps.update(0.016, 0.1, 1280, 720);
assert.ok(ps.ambient.length === 12 && ps.fx.length > 0);
console.log('entities.test.js passed');
