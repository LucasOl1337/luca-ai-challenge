import test from 'node:test';
import assert from 'node:assert/strict';
import { SEGURADORA_MAX_TRACTOR_AGRI_PARITY, SEGURADORA_MAX_TRACTOR_TRUCK_PARITY } from '../shared/seguradora-max-tractor-scenarios.js';
import { SEGURADORA_SIMULATION_SCENARIOS } from '../shared/seguradora-telemetry-simulator.js';
import { createSeguradoraMotionPath } from '../shared/seguradora-motion.js';
import {
  SEGURADORA_AGRI_EQUIPMENT,
  SEGURADORA_AGRI_SCENARIOS,
  getSeguradoraAgriFrame,
  getSeguradoraAgriScenario,
  toSeguradoraSimulationControls,
} from '../shared/seguradora-agri-scenarios.js';

const EXPECTED = [
  'agri-barn-maneuver',
  'agri-field-bogging',
  'agri-geofencing',
  'agri-geofencing-operacao',
  'agri-harvest-dust',
  'agri-hydraulic-failure',
  'agri-night-operation',
  'agri-tractor-rollover',
  'max-barn-approach',
  'max-field-bogging',
  'max-field-operation',
  'max-front-obstacle',
  'max-night-operation',
  'max-slope-rollover',
];

test('catálogo agrícola cobre as operações, os seis cases do MAX e os três equipamentos', () => {
  assert.deepEqual(Object.keys(SEGURADORA_AGRI_SCENARIOS).sort(), EXPECTED);
  assert.deepEqual(Object.keys(SEGURADORA_AGRI_EQUIPMENT).sort(), ['harvester', 'max-tractor', 'tractor']);
  assert.match(SEGURADORA_AGRI_EQUIPMENT['max-tractor'].assetUrl, /max-tractor\.glb$/);
  assert.match(SEGURADORA_AGRI_EQUIPMENT.tractor.assetUrl, /generated-agri-tractor\.glb$/);
  assert.match(SEGURADORA_AGRI_EQUIPMENT.harvester.assetUrl, /generated-agri-harvester\.glb$/);
});

test('fases e desfechos são explícitos, contínuos e congelados', () => {
  for (const [scenarioId, scenario] of Object.entries(SEGURADORA_AGRI_SCENARIOS)) {
    assert.ok(Object.isFrozen(scenario), `${scenarioId}: cenário congelado`);
    assert.ok(Object.isFrozen(scenario.phases), `${scenarioId}: fases congeladas`);
    assert.equal(scenario.phases[0].startMs, 0);
    assert.equal(scenario.phases.at(-1).endMs, scenario.totalMs);
    scenario.phases.forEach((item, index) => {
      assert.equal(item.startMs, index ? scenario.phases[index - 1].endMs : 0, `${scenarioId}: fases contíguas`);
      assert.ok(item.endMs > item.startMs, `${scenarioId}: fase não vazia`);
    });
    assert.ok(Object.hasOwn(scenario.outcomes, scenario.defaultOutcomeId));
    assert.ok(Object.keys(scenario.outcomes).length >= 2, `${scenarioId}: múltiplos desfechos`);
    for (const selectedOutcome of Object.values(scenario.outcomes)) {
      assert.equal(selectedOutcome.keyframes[0].atMs, 0, `${scenarioId}/${selectedOutcome.id}: começa em zero`);
      assert.equal(selectedOutcome.keyframes.at(-1).atMs, scenario.totalMs, `${scenarioId}/${selectedOutcome.id}: estado final explícito`);
      assert.ok(selectedOutcome.keyframes.every((frame, index) => !index || frame.atMs > selectedOutcome.keyframes[index - 1].atMs));
      if (selectedOutcome.phases) {
        assert.ok(Object.isFrozen(selectedOutcome.phases), `${scenarioId}/${selectedOutcome.id}: fases do desfecho congeladas`);
        assert.equal(selectedOutcome.phases[0].startMs, 0);
        assert.equal(selectedOutcome.phases.at(-1).endMs, scenario.totalMs);
        selectedOutcome.phases.forEach((item, index) => {
          assert.equal(item.startMs, index ? selectedOutcome.phases[index - 1].endMs : 0, `${scenarioId}/${selectedOutcome.id}: fases contíguas`);
          assert.ok(item.endMs > item.startMs, `${scenarioId}/${selectedOutcome.id}: fase não vazia`);
        });
      }
    }
  }
});

test('amostragem é determinística, segura em limites e compatível com controles existentes', () => {
  const numericFields = [
    'speedKph', 'distance', 'temperature', 'humidity', 'pitch', 'roll', 'roughness',
    'yaw', 'lateral', 'vertical', 'dust', 'mud', 'sink', 'cropCut', 'headerSpeed',
    'implementLift', 'implementRoll', 'implementYaw', 'hydraulicPressure',
    'headlights', 'workLights', 'accelerationX', 'yawRate', 'pitchRate', 'rollRate',
  ];
  for (const [scenarioId, scenario] of Object.entries(SEGURADORA_AGRI_SCENARIOS)) {
    for (const outcomeId of Object.keys(scenario.outcomes)) {
      for (const elapsedMs of [-1_000, 0, 3_333, scenario.totalMs, scenario.totalMs + 5_000]) {
        const first = getSeguradoraAgriFrame(scenarioId, elapsedMs, outcomeId);
        const second = getSeguradoraAgriFrame(scenarioId, elapsedMs, outcomeId);
        assert.deepEqual(first, second, `${scenarioId}/${outcomeId}/${elapsedMs}: puro`);
        for (const field of numericFields) assert.ok(Number.isFinite(first[field]), `${scenarioId}: ${field}`);
        assert.equal(first.outcomeId, outcomeId);
        assert.equal(first.equipmentId, scenario.equipmentId);
        const controls = toSeguradoraSimulationControls(first);
        assert.deepEqual(Object.keys(controls).sort(), [
          'collisionRisk', 'distance', 'humidity', 'inclinationRisk', 'pitch', 'roll',
          'roughness', 'scenarioId', 'speedKph', 'temperature',
        ]);
      }
    }
  }
});

test('desfechos abortivos rotulam a fase pelo estado real da máquina', () => {
  assert.equal(getSeguradoraAgriFrame('agri-harvest-dust', 14_000, 'header-blockage').phaseLabel, 'Parada no talhão');
  assert.equal(getSeguradoraAgriFrame('agri-harvest-dust', 8_000, 'header-blockage').phaseLabel, 'Embuchamento da plataforma');
  assert.equal(getSeguradoraAgriFrame('agri-harvest-dust', 14_000, 'clean-pass').phaseLabel, 'Saída para o carreador');
  assert.equal(getSeguradoraAgriFrame('agri-field-bogging', 15_000, 'deep-stall').phaseLabel, 'Imobilizado no talhão');
  assert.equal(getSeguradoraAgriFrame('agri-field-bogging', 9_000, 'deep-stall').phaseLabel, 'Patinagem e afundamento');
  assert.equal(getSeguradoraAgriFrame('agri-field-bogging', 15_000, 'assisted-recovery').phaseLabel, 'Recuo pela própria trilha');
  assert.equal(getSeguradoraAgriFrame('agri-night-operation', 12_000, 'work-light-failure').phaseLabel, 'Aguardando iluminação');
  assert.equal(getSeguradoraAgriFrame('agri-night-operation', 15_000, 'lit-pass').phaseLabel, 'Saída para o carreador');
});

test('desfechos felizes contam a prova: tracao volta, sinalizacao desde o inicio, sem flag', () => {
  const slipAt = (atMs) => {
    const frame = getSeguradoraAgriFrame('agri-field-bogging', atMs, 'assisted-recovery');
    return Math.abs(frame.wheelSpeedKph) - Math.abs(frame.speedKph);
  };
  assert.ok(slipAt(7_000) > 10, 'a recuperação ainda mostra o sufoco da patinagem');
  assert.ok(slipAt(12_000) < slipAt(7_000), 'slip cai quando a máquina engata a saída');
  assert.ok(slipAt(15_000) <= 1, 'tração de volta: rodado quase igual ao avanço');
  const recovered = getSeguradoraAgriFrame('agri-field-bogging', 16_000, 'assisted-recovery');
  assert.ok(recovered.roll <= 3.5 && recovered.sink <= 0.05, 'conjunto sai nivelado do atoleiro');
  const nightStart = getSeguradoraAgriFrame('agri-night-operation', 500, 'lit-pass');
  assert.ok(nightStart.headlights >= 0.5 && nightStart.workLights >= 0.4, 'farol e projetores ligados do início');
  assert.ok(nightStart.beacon >= 1, 'giroflex sinalizando desde a inspeção');
  for (const [scenarioId, outcomeId] of [
    ['agri-harvest-dust', 'clean-pass'],
    ['agri-field-bogging', 'assisted-recovery'],
    ['agri-night-operation', 'lit-pass'],
  ]) {
    const scenario = getSeguradoraAgriScenario(scenarioId);
    for (const atMs of [2_000, scenario.totalMs / 2, scenario.totalMs - 1]) {
      const frame = getSeguradoraAgriFrame(scenarioId, atMs, outcomeId);
      assert.equal(frame.collisionRisk, false, `${scenarioId}/${outcomeId}: sem alerta de colisão`);
      assert.equal(frame.inclinationRisk, false, `${scenarioId}/${outcomeId}: sem alerta de inclinação`);
    }
  }
});

test('ids desconhecidos têm fallback fechado e não escolhem desfecho ao acaso', () => {
  assert.equal(getSeguradoraAgriScenario('unknown').scenarioId, 'agri-harvest-dust');
  assert.equal(getSeguradoraAgriFrame('agri-tractor-rollover', 12_000, 'unknown').outcomeId, 'controlled-stop');
});

test('troca de direção só acontece entre pontas imobilizadas', () => {
  for (const [scenarioId, scenario] of Object.entries(SEGURADORA_AGRI_SCENARIOS)) {
    for (const selectedOutcome of Object.values(scenario.outcomes)) {
      let speedKph = scenario.speedKph;
      let direction = 1;
      for (const [index, keyframe] of selectedOutcome.keyframes.entries()) {
        const nextSpeedKph = keyframe.speedKph ?? speedKph;
        const nextDirection = keyframe.direction ?? direction;
        if (index > 0 && nextDirection !== direction) {
          assert.equal(speedKph, 0, `${scenarioId}/${selectedOutcome.id}: para antes de inverter`);
          assert.equal(nextSpeedKph, 0, `${scenarioId}/${selectedOutcome.id}: parte só após inverter`);
        }
        speedKph = nextSpeedKph;
        direction = nextDirection;
      }
    }
  }
});

test('Trator MAX: seis cases próprios, sem canais de implemento', () => {
  const max = Object.values(SEGURADORA_AGRI_SCENARIOS).filter((item) => item.equipmentId === 'max-tractor');
  assert.deepEqual(max.map((item) => item.scenarioId).sort(), ['max-barn-approach', 'max-field-bogging', 'max-field-operation', 'max-front-obstacle', 'max-night-operation', 'max-slope-rollover']);
  for (const item of max) {
    assert.equal(item.distanceSensorPosition, 'front', `${item.scenarioId}: HC-SR04 na frente`);
    for (const selectedOutcome of Object.values(item.outcomes)) {
      for (const keyframe of selectedOutcome.keyframes) {
        for (const key of ['implementLift', 'implementRoll', 'implementYaw', 'hydraulicPressure']) {
          assert.ok(!(key in keyframe), `${item.scenarioId}/${selectedOutcome.id}: sem ${key}`);
        }
      }
    }
  }
  // Reaproveitados: mesmo roteiro de movimento do trator agrícola.
  for (const [maxId, sourceId] of [['max-slope-rollover', 'agri-tractor-rollover'], ['max-field-bogging', 'agri-field-bogging']]) {
    for (const outcomeId of Object.keys(SEGURADORA_AGRI_SCENARIOS[sourceId].outcomes)) {
      for (const atMs of [0, 5_000, 9_000, 16_000]) {
        const a = getSeguradoraAgriFrame(maxId, atMs, outcomeId);
        const b = getSeguradoraAgriFrame(sourceId, atMs, outcomeId);
        for (const key of ['speedKph', 'wheelSpeedKph', 'yaw', 'roll', 'pitch', 'sink', 'lateral', 'vertical', 'collisionRisk', 'inclinationRisk']) {
          assert.equal(a[key], b[key], `${maxId}/${outcomeId}/${atMs}: ${key}`);
        }
      }
    }
  }
  for (const atMs of [0, 9_000, 17_999]) {
    const frame = getSeguradoraAgriFrame('max-field-operation', atMs, 'routine-pass');
    assert.equal(frame.collisionRisk, false);
    assert.equal(frame.inclinationRisk, false);
    assert.equal(frame.distance, 400, 'sem eco em alcance');
  }
  assert.equal(getSeguradoraAgriFrame('max-field-operation', 3_000).speedKph, 8);
  assert.equal(getSeguradoraAgriFrame('max-field-operation', 10_500).speedKph, 5);
});

test('Trator MAX: leitura do HC-SR04 bate com a distância geométrica até o fardo', () => {
  const scenario = getSeguradoraAgriScenario('max-front-obstacle');
  assert.equal(scenario.obstacle.kind, 'hay-bale');
  for (const [outcomeId, finalCm, tolerance] of [['safe-stop', 40, 6], ['light-touch', 8, 4]]) {
    const path = createSeguradoraMotionPath((atMs) => getSeguradoraAgriFrame('max-front-obstacle', atMs, outcomeId), scenario.totalMs);
    const point = { x: 0, z: 0 };
    for (let atMs = 0; atMs <= scenario.totalMs; atMs += 100) {
      const frame = getSeguradoraAgriFrame('max-front-obstacle', atMs, outcomeId);
      const gapCm = (scenario.obstacle.startGapM - path.sample(atMs, point).x) * 100;
      if (gapCm <= 390) assert.ok(Math.abs(frame.distance - gapCm) <= 10, `${outcomeId}/${atMs}: lido ${frame.distance}, geométrico ${gapCm.toFixed(1)}`);
      else assert.ok(frame.distance >= 380, `${outcomeId}/${atMs}: fora do alcance satura`);
      assert.ok(gapCm >= 0, `${outcomeId}/${atMs}: não atravessa o fardo`);
    }
    const end = getSeguradoraAgriFrame('max-front-obstacle', scenario.totalMs, outcomeId);
    assert.equal(end.speedKph, 0);
    assert.ok(Math.abs(end.distance - finalCm) <= tolerance, `${outcomeId}: final ${end.distance} cm`);
    const alert = getSeguradoraAgriFrame('max-front-obstacle', 7_000, outcomeId);
    assert.equal(alert.distance, 150, 'alerta a 150 cm');
    assert.equal(alert.collisionRisk, true);
    assert.equal(getSeguradoraAgriFrame('max-front-obstacle', 6_000, outcomeId).collisionRisk, false);
  }
});

test('todo case agrícola tem destino no Trator MAX, com motivo quando não vira case', () => {
  const sources = Object.values(SEGURADORA_AGRI_SCENARIOS).filter((item) => item.equipmentId !== 'max-tractor').map((item) => item.scenarioId);
  assert.deepEqual(Object.keys(SEGURADORA_MAX_TRACTOR_AGRI_PARITY).sort(), sources.sort());
  for (const [id, entry] of Object.entries(SEGURADORA_MAX_TRACTOR_AGRI_PARITY)) {
    if (entry.status === 'adaptado') assert.equal(SEGURADORA_AGRI_SCENARIOS[entry.maxId]?.equipmentId, 'max-tractor', id);
    else assert.ok(entry.reason?.length > 10, id);
  }
  assert.equal(SEGURADORA_MAX_TRACTOR_AGRI_PARITY['agri-hydraulic-failure'].status, 'incompativel');
  assert.ok(Object.values(SEGURADORA_MAX_TRACTOR_AGRI_PARITY).every((entry) => entry.status !== 'pendente'), 'nenhum case agrícola fica pendente');
});

test('Trator MAX: galpão de frente mede a parede do fundo pela própria cinemática', () => {
  const scenario = getSeguradoraAgriScenario('max-barn-approach');
  assert.equal(scenario.environmentId, 'farm-barn');
  assert.equal(scenario.obstacle.kind, 'barn-back-wall');
  // Face interna do fundo a 11,91 m do vão: o emissor começa do lado de fora.
  assert.ok(scenario.obstacle.startGapM > 11.91 + 2, 'começa antes do vão');
  for (const [outcomeId, finalCm, tolerance] of [['parked', 60, 4], ['wall-contact', 2, 1]]) {
    const path = createSeguradoraMotionPath((atMs) => getSeguradoraAgriFrame('max-barn-approach', atMs, outcomeId), scenario.totalMs);
    const point = { x: 0, z: 0 };
    for (let atMs = 0; atMs <= scenario.totalMs; atMs += 100) {
      const frame = getSeguradoraAgriFrame('max-barn-approach', atMs, outcomeId);
      const gapCm = (scenario.obstacle.startGapM - path.sample(atMs, point).x) * 100;
      if (gapCm <= 390) assert.ok(Math.abs(frame.distance - Math.max(2, gapCm)) <= 10, `${outcomeId}/${atMs}: lido ${frame.distance}, geométrico ${gapCm.toFixed(1)}`);
      else assert.ok(frame.distance >= 380, `${outcomeId}/${atMs}: fora do alcance satura`);
      assert.ok(gapCm >= 0, `${outcomeId}/${atMs}: não atravessa a parede`);
    }
    const end = getSeguradoraAgriFrame('max-barn-approach', scenario.totalMs, outcomeId);
    assert.equal(end.speedKph, 0);
    assert.ok(Math.abs(end.distance - finalCm) <= tolerance, `${outcomeId}: final ${end.distance} cm`);
    const alert = getSeguradoraAgriFrame('max-barn-approach', 13_500, outcomeId);
    assert.ok(Math.abs(alert.distance - 150) <= 2, `alerta perto de 150 cm, lido ${alert.distance}`);
    assert.equal(alert.collisionRisk, true);
    assert.equal(getSeguradoraAgriFrame('max-barn-approach', 12_000, outcomeId).collisionRisk, false);
    assert.equal(getSeguradoraAgriFrame('max-barn-approach', 0, outcomeId).headlights, 1);
  }
});

test('Trator MAX: noite acende faróis e a falha apaga e para', () => {
  assert.equal(getSeguradoraAgriScenario('max-night-operation').environmentId, 'row-crop-field-night');
  const lit = getSeguradoraAgriFrame('max-night-operation', 8_000, 'lit-pass');
  assert.equal(lit.headlights, 1);
  assert.equal(lit.workLights, 1);
  assert.equal(lit.distance, 400);
  const dark = getSeguradoraAgriFrame('max-night-operation', 14_000, 'light-failure');
  assert.equal(dark.headlights, 0);
  assert.equal(dark.speedKph, 0);
  assert.equal(getSeguradoraAgriFrame('max-front-obstacle', 3_000, 'safe-stop').headlights, 1, 'obstáculo com farol aceso');
});

test('os 20 cases do caminhão têm destino no Trator MAX, com motivo', () => {
  assert.equal(Object.keys(SEGURADORA_SIMULATION_SCENARIOS).length, 20);
  assert.deepEqual(Object.keys(SEGURADORA_MAX_TRACTOR_TRUCK_PARITY).sort(), Object.keys(SEGURADORA_SIMULATION_SCENARIOS).sort());
  for (const [id, entry] of Object.entries(SEGURADORA_MAX_TRACTOR_TRUCK_PARITY)) {
    assert.ok(['adaptado', 'incompativel'].includes(entry.status), id);
    assert.ok(entry.reason.length > 20, `${id}: motivo`);
    if (entry.status === 'adaptado') {
      const target = SEGURADORA_AGRI_SCENARIOS[entry.maxId];
      assert.equal(target?.equipmentId, 'max-tractor', `${id}: aponta um case do MAX`);
      if (entry.outcomeId) assert.ok(target.outcomes[entry.outcomeId], `${id}: desfecho ${entry.outcomeId} existe`);
    } else assert.equal(entry.maxId, undefined, id);
  }
  // Velocidade de rodovia não vira case do MAX.
  for (const id of ['steep-descent', 'tire-blowout', 'aquaplaning', 'brake-failure', 'driver-drowsiness', 'fast-corner']) {
    assert.equal(SEGURADORA_MAX_TRACTOR_TRUCK_PARITY[id].status, 'incompativel', id);
  }
  // Calor: mesma temperatura ambiente do sensor, sem flag térmica.
  const hot = getSeguradoraAgriFrame('max-field-operation', 10_500, 'hot-weather');
  assert.equal(hot.temperature, 43);
  assert.equal(hot.collisionRisk, false);
  assert.equal(hot.inclinationRisk, false);
});
