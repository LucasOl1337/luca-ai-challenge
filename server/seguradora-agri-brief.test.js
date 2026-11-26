import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SEGURADORA_AGRI_SCENARIOS,
  getSeguradoraAgriFrame,
  getSeguradoraAgriScenario,
} from '../shared/seguradora-agri-scenarios.js';
import {
  buildSeguradoraAgriRunBrief,
  createSeguradoraAgriSimulationSnapshot,
  getSeguradoraAgriEpisodePlan,
  getSeguradoraAgriOutcomes,
  getSeguradoraAgriTravelMeters,
  isSeguradoraAgriScenarioId,
} from '../shared/seguradora-agri-brief.js';
import { createSeguradoraSimulationSnapshot } from '../shared/seguradora-telemetry-simulator.js';

const observedAt = '2026-09-11T15:00:00.000Z';

test('desfechos agrícolas em lista ordenada com o padrão primeiro', () => {
  for (const scenario of Object.values(SEGURADORA_AGRI_SCENARIOS)) {
    const outcomes = getSeguradoraAgriOutcomes(scenario.scenarioId);
    assert.equal(outcomes.length, Object.keys(scenario.outcomes).length);
    assert.equal(outcomes[0].id, scenario.defaultOutcomeId);
    for (const outcome of outcomes) assert.ok(outcome.label.length > 0 && outcome.description.length > 0);
  }
  assert.equal(isSeguradoraAgriScenarioId('agri-harvest-dust'), true);
  assert.equal(isSeguradoraAgriScenarioId('normal'), false);
  assert.equal(isSeguradoraAgriScenarioId('__proto__'), false);
});

test('deslocamento agrícola em forma fechada bate com a integral numérica dos frames', () => {
  for (const scenario of Object.values(SEGURADORA_AGRI_SCENARIOS)) {
    for (const outcome of Object.values(scenario.outcomes)) {
      let numeric = 0;
      const stepMs = 20;
      for (let t = 0; t < scenario.totalMs; t += stepMs) {
        const a = getSeguradoraAgriFrame(scenario.scenarioId, t, outcome.id);
        const b = getSeguradoraAgriFrame(scenario.scenarioId, t + stepMs, outcome.id);
        numeric += ((a.speedKph * a.direction) + (b.speedKph * b.direction)) / 2 / 3.6 * (stepMs / 1000);
        const closed = getSeguradoraAgriTravelMeters(scenario.scenarioId, t + stepMs, outcome.id);
        assert.ok(
          Math.abs(closed - numeric) < 0.35,
          `${scenario.scenarioId}/${outcome.id} t=${t + stepMs}: ${closed} vs ${numeric}`,
        );
      }
    }
  }
  // A manobra no barracão anda de ré: deslocamento final negativo.
  assert.ok(getSeguradoraAgriTravelMeters('agri-barn-maneuver', 15_000, 'parked') < -4);
});

test('snapshot agrícola: proveniência correta, roll amplo e gravidade rotacionada', () => {
  const options = { elapsedMs: 10_000, observedAt };
  const rolled = createSeguradoraAgriSimulationSnapshot('agri-tractor-rollover', 'side-rollover', options);
  assert.deepEqual(rolled, createSeguradoraAgriSimulationSnapshot('agri-tractor-rollover', 'side-rollover', options));
  assert.equal(rolled.source.scenarioId, 'agri-tractor-rollover');
  assert.equal(rolled.source.outcomeId, 'side-rollover');
  assert.match(rolled.source.scenarioLabel, / · Tombamento lateral$/);
  assert.ok(Math.abs(rolled.readings.roll) > 70, 'roll do tombamento não é grampeado em ±25°');
  assert.ok(rolled.readings.acceleration.z < 3, 'gravidade sai do eixo Z quando o trator deita');
  assert.ok(Math.abs(rolled.readings.acceleration.y) > 8.5, 'gravidade aparece no eixo lateral');
  assert.deepEqual(rolled.risks, { collision: true, inclination: true }, 'cenário sem talhão não ganha campo do geofencing (módulo isolado)');
  assert.equal('geofence' in rolled, false);
  // Desfecho padrão mantém o rótulo simples do cenário.
  const clean = createSeguradoraAgriSimulationSnapshot('agri-harvest-dust', undefined, { elapsedMs: 5_000, observedAt });
  assert.equal(clean.source.scenarioLabel, getSeguradoraAgriScenario('agri-harvest-dust').label);
  assert.equal(clean.source.outcomeId, 'clean-pass');
  assert.equal(clean.source.kind, 'simulation');
  assert.equal(clean.source.distanceSensorPosition, 'front');
  assert.equal(clean.source.path, 'simulation://seguradora/colheitadeira/SIM-001/esp32');
  assert.equal(rolled.source.path, 'simulation://seguradora/trator/SIM-001/esp32');
  assert.equal(createSeguradoraAgriSimulationSnapshot('max-field-operation', undefined, options).source.path, 'simulation://seguradora/trator-max/SIM-001/esp32');
  assert.equal(createSeguradoraSimulationSnapshot({}, options).source.path, 'simulation://seguradora/caminhao/SIM-001/esp32', 'caminhão segue igual');
  const frame = getSeguradoraAgriFrame('agri-harvest-dust', 5_000, 'clean-pass');
  assert.equal(clean.risks.collision, frame.collisionRisk);
  assert.ok(Math.abs(clean.readings.pitch - frame.pitch) <= frame.roughness * 0.28 + 0.01);
});

test('snapshot da manobra no barracão identifica o sensor traseiro', () => {
  const contact = createSeguradoraAgriSimulationSnapshot('agri-barn-maneuver', 'post-contact', { elapsedMs: 6_900, observedAt });
  assert.equal(contact.source.distanceSensorPosition, 'rear');
  assert.equal(contact.readings.distance, 5.75);
});

test('resumo do ensaio agrícola no contrato da bancada; nulo para id desconhecido', () => {
  const brief = buildSeguradoraAgriRunBrief('agri-barn-maneuver', 'post-contact', 15_000);
  assert.equal(brief.scripted, true);
  assert.equal(brief.completed, true);
  assert.equal(brief.outcomeLabel, 'Contato com pilar');
  assert.equal(brief.phases.length, 3);
  assert.ok(brief.phases.every((phase) => typeof phase.label === 'string' && Number.isFinite(phase.atMs)));
  assert.ok(brief.flagTransitions.some((item) => item.flag === 'riscoColisao' && item.to === true));
  assert.ok(brief.travelMeters < 0, 'ré articulada percorre metros negativos');
  assert.equal(buildSeguradoraAgriRunBrief('normal', 'x', 0), null);
  assert.equal(buildSeguradoraAgriRunBrief('__proto__', 'x', 0), null);
});

test('plano de episódio agrícola: todo desfecho é roteirizado e capturável', () => {
  for (const scenario of Object.values(SEGURADORA_AGRI_SCENARIOS)) {
    for (const outcome of getSeguradoraAgriOutcomes(scenario.scenarioId)) {
      const plan = getSeguradoraAgriEpisodePlan(scenario.scenarioId, outcome.id);
      assert.ok(plan, `${scenario.scenarioId}/${outcome.id}: plano presente`);
      assert.equal(plan.kind, 'roteiro');
      assert.equal(plan.catalog, 'agri');
      assert.equal(plan.scenarioId, scenario.scenarioId);
      assert.equal(plan.outcomeId, outcome.id);
      assert.equal(plan.totalMs, scenario.totalMs);
      const scriptedOutcome = scenario.outcomes[outcome.id];
      assert.equal(plan.phases, scriptedOutcome.phases ?? scenario.phases);
      assert.ok(plan.frameMoments.length >= 2 && plan.frameMoments.length <= 5);
      for (const moment of plan.frameMoments) {
        assert.ok(moment.offsetMs >= 0 && moment.offsetMs < scenario.totalMs);
        assert.ok(plan.phases.some((phase) => phase.id === moment.fase));
      }
    }
  }
  assert.equal(getSeguradoraAgriEpisodePlan('normal', 'x'), null, 'cenário rural não entra no catálogo agrícola');
  assert.equal(getSeguradoraAgriEpisodePlan('cenario-inexistente', 'x'), null);
  // Desfecho desconhecido cai no padrão, como no relógio do palco.
  const first = Object.values(SEGURADORA_AGRI_SCENARIOS)[0];
  assert.equal(getSeguradoraAgriEpisodePlan(first.scenarioId, 'desfecho-inexistente').outcomeId, first.defaultOutcomeId);
});
