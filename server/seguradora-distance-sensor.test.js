import assert from 'node:assert/strict';
import test from 'node:test';

import { seguradoraDistanceSensorCopy } from '../shared/seguradora-distance-sensor.js';

test('rótulo de distância acompanha a posição física do sensor', () => {
  assert.deepEqual(seguradoraDistanceSensorCopy('rear'), { label: 'Distância traseira', relative: 'atrás' });
  assert.deepEqual(seguradoraDistanceSensorCopy('front'), { label: 'Distância frontal', relative: 'à frente' });
  assert.deepEqual(seguradoraDistanceSensorCopy(undefined), { label: 'Distância frontal', relative: 'à frente' });
});
