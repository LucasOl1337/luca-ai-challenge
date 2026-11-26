import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import test from 'node:test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const layout = readFileSync(new URL('../src/components/Layout.tsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const seguradoraPage = readFileSync(new URL('../src/pages/SeguradoraPage.tsx', import.meta.url), 'utf8');
const seguradoraTelemetryPanel = readFileSync(new URL('../src/components/SeguradoraTelemetryPanel.tsx', import.meta.url), 'utf8');
const seguradoraSimulator = ['../src/components/SeguradoraTruckSimulator.tsx', '../src/components/seguradora/createSeguradoraRuralStage.ts', '../src/components/seguradora/seguradoraStage.ts']
  .map(path => readFileSync(new URL(path, import.meta.url), 'utf8')).join('\n');
const seguradoraTruckModel = readFileSync(new URL('../src/components/seguradora/createSeguradoraTruckModel.ts', import.meta.url), 'utf8');
const packageJson = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
const seguradoraCases = readFileSync(new URL('../src/lib/seguradora-cases.ts', import.meta.url), 'utf8');
const seguradoraCss = readFileSync(new URL('../src/seguradora-page.css', import.meta.url), 'utf8');
const lucaAiPage = readFileSync(new URL('../src/pages/LucaAiPage.tsx', import.meta.url), 'utf8');
const api = readFileSync(new URL('../src/lib/api.ts', import.meta.url), 'utf8');
const serverIndex = readFileSync(new URL('./index.js', import.meta.url), 'utf8');
const seguradoraSource = readFileSync(new URL('./seguradora-telemetry-source.js', import.meta.url), 'utf8');
const lucaStateHook = readFileSync(new URL('../src/hooks/useLucaState.tsx', import.meta.url), 'utf8');

test('SEGURADORA aparece na navegação e no App', () => {
  assert.match(layout, /id: 'seguradora'/);
  assert.match(layout, /label: 'SEGURADORA'/);
  assert.match(layout, /Wheat/);
  assert.match(app, /SeguradoraPage/);
  assert.match(app, /case 'seguradora'/);
  assert.match(app, /'seguradora'/);
});

test('página SEGURADORA escolhe caso + equipe e dispara run', () => {
  assert.match(seguradoraPage, /SEGURADORA · campo \+ agentes/);
  assert.match(seguradoraPage, /queueSeguradoraLaunch/);
  assert.match(seguradoraPage, /Rodar avaliação na bancada/);
  assert.match(seguradoraPage, /teamMode/);
  assert.match(seguradoraPage, /listTeamTemplates/);
  assert.match(seguradoraPage, /createSession/);
  assert.match(seguradoraPage, /SEGURADORA_EXAMPLE_CASES/);
  assert.match(seguradoraPage, /Equipe/);
  assert.match(seguradoraPage, /Individual/);
});

test('modo SEGURADORA Telemetria assina o Firebase em tempo real e fecha snapshot para a bancada', () => {
  assert.match(seguradoraTelemetryPanel, /data-seguradora-telemetry/);
  assert.match(seguradoraPage, /getSeguradoraTelemetry/);
  assert.doesNotMatch(seguradoraPage, /TELEMETRY_POLL_MS|loadTelemetry\('poll'\)/);
  assert.match(seguradoraPage, /streamedTelemetry/);
  assert.match(seguradoraPage, /buildSeguradoraTelemetryMission/);
  assert.match(seguradoraPage, /data-seguradora-telemetry-run/);
  assert.match(seguradoraTelemetryPanel, /risks\.collision/);
  assert.match(seguradoraTelemetryPanel, /risks\.inclination/);
  assert.match(api, /\/api\/seguradora\/telemetry/);
  assert.match(api, /\/api\/seguradora\/telemetry\/history/);
  assert.match(api, /\/api\/seguradora\/telemetry\/simulation/);
  assert.match(serverIndex, /createSeguradoraTelemetryHttpHandler/);
  assert.match(serverIndex, /createSeguradoraTelemetryHistoryHttpHandler/);
  assert.match(serverIndex, /createSeguradoraTelemetrySimulationHttpHandler/);
  assert.match(serverIndex, /seguradoraTelemetrySource\.start\(\)/);
  assert.match(serverIndex, /kind: 'seguradora\.telemetry'/);
  assert.match(serverIndex, /app\.get\('\/api\/seguradora\/telemetry'/);
  assert.match(serverIndex, /app\.get\('\/api\/seguradora\/telemetry\/history'/);
  assert.match(serverIndex, /app\.post\('\/api\/seguradora\/telemetry\/simulation'/);
  assert.match(seguradoraPage, /getSeguradoraTelemetryHistory/);
  assert.match(seguradoraPage, /janelaMin: 15/);
  assert.match(seguradoraSource, /text\/event-stream/);
  assert.match(seguradoraSource, /eventName === 'put'/);
  assert.match(seguradoraSource, /eventName !== 'patch'/);
  assert.match(lucaStateHook, /payload\.kind === 'seguradora\.telemetry'/);
  assert.match(seguradoraCss, /\.seguradora-telemetry/);
  assert.match(seguradoraCss, /\.seguradora-risk-grid/);
  assert.match(seguradoraCss, /\.seguradora-sensor-grid/);
});

test('modo SEGURADORA abre no simulador 3.2 local e mantém o Firebase como fonte secundária explícita', () => {
  assert.match(seguradoraPage, /TelemetrySourceMode = 'firebase' \| 'simulation'/);
  // '' (padrão) ou 'simulacao' (legado) = simulador; só 'firebase' escolhe o físico.
  assert.match(seguradoraPage, /location\.fonte === 'firebase' \? 'firebase' : 'simulation'/);
  assert.match(seguradoraPage, /navigate\(\{ fonte: 'firebase' \}/);
  assert.match(seguradoraPage, /telemetrySourceMode === 'simulation' \? simulatedTelemetry : firebaseTelemetry/);
  assert.match(seguradoraPage, /lazy\(\(\) => import\('@\/components\/SeguradoraTruckSimulator'\)\)/);
  assert.match(seguradoraPage, /Simulador 3\.2/);
  assert.match(seguradoraPage, /setSimulatedTelemetry/);
  assert.match(seguradoraSimulator, /from 'three'/);
  assert.match(seguradoraSimulator, /OrbitControls/);
  assert.match(seguradoraSimulator, /data-seguradora-simulator/);
  assert.match(seguradoraSimulator, /ESP32 VIRTUAL/);
  assert.match(seguradoraSimulator, /Telemetria sintética/);
  assert.match(seguradoraSimulator, /renderer\.dispose\(\)/);
  assert.match(seguradoraSimulator, /cancelAnimationFrame/);
  assert.match(seguradoraSimulator, /prefers-reduced-motion/);
  assert.match(seguradoraSimulator, /postSeguradoraTelemetrySimulation/);
  assert.match(seguradoraSimulator, /histórico offline/);
  assert.match(seguradoraTelemetryPanel, /source\.kind === 'simulation'/);
  assert.match(seguradoraTelemetryPanel, /simulation \? 'off' : 'polite'/);
  assert.match(seguradoraCss, /\.seguradora-simulator-workspace/);
  assert.match(packageJson, /"three":/);
  assert.doesNotMatch(seguradoraSimulator, /firebaseio|setSeguradoraTelemetry/);
});

test('modo Firebase acopla o snapshot em tempo real ao gêmeo 3D sem outro canal', () => {
  assert.match(seguradoraPage, /source="firebase"/);
  assert.match(seguradoraPage, /telemetry=\{firebaseTelemetry\}/);
  assert.match(seguradoraSimulator, /data-seguradora-simulator-source=\{source\}/);
  assert.match(seguradoraSimulator, /usePhysicalTwin\(telemetry, isFirebase\)/);
  assert.match(seguradoraSimulator, /previewRef\.current = physicalTwin\.snapshot/);
  assert.match(seguradoraSimulator, /snapshot\.readings\.pitch/);
  assert.match(seguradoraSimulator, /snapshot\.readings\.roll/);
  assert.match(seguradoraSimulator, /snapshot\.readings\.rotation\?\.z/);
  assert.match(seguradoraSimulator, /snapshot\.readings\.distance/);
  assert.match(seguradoraSimulator, /ESP32 FÍSICO/);
  assert.match(seguradoraSimulator, /Gêmeo digital/);
  assert.doesNotMatch(seguradoraSimulator, /firebaseio|new WebSocket/);
});

test('gêmeo 3D gira pelo centro e permanece acima do piso até de ponta-cabeça', () => {
  assert.match(seguradoraSimulator, /const truckPoseGroup = new THREE\.Group\(\)/);
  assert.match(seguradoraSimulator, /truckGroup\.position\.y = -SEGURADORA_TRUCK_PIVOT_Y/);
  assert.match(seguradoraSimulator, /truckGroundHeight\(truckPoseGroup\.rotation[,)]/);
  assert.match(seguradoraSimulator, /Math\.atan2\(Math\.sin\(target - current\), Math\.cos\(target - current\)\)/);
  assert.match(seguradoraSimulator, /truckPoseGroup\.rotation\.z = dampAngle/);
  assert.match(seguradoraSimulator, /truckPoseGroup\.rotation\.x = dampAngle/);
  assert.match(seguradoraSimulator, /cameraShift\.copy\(focusPoint\)\.sub\(orbit\.target\)/);
  assert.match(seguradoraSimulator, /camera\.position\.add\(cameraShift\)/);
  assert.match(seguradoraSimulator, /sensorGroup\.getWorldPosition\(focusPoint\)/);
  assert.doesNotMatch(seguradoraSimulator, /truckGroup\.rotation\.[xz] = THREE\.MathUtils\.lerp/);
});

test('Firebase e simulador compartilham o caminhão físico azul como um único modelo 3D', () => {
  assert.match(seguradoraSimulator, /createSeguradoraTruckModel\(/);
  assert.match(seguradoraTruckModel, /paintedBlue/);
  assert.match(seguradoraTruckModel, /cargo-horizontal-corrugation/);
  assert.match(seguradoraTruckModel, /ultrasonic-sensor-assembly/);
  assert.match(seguradoraTruckModel, /ultrasonic-transducer/);
  assert.match(seguradoraTruckModel, /root\.userData\.sculptRuntime/);
  assert.doesNotMatch(seguradoraSimulator, /const gold = new THREE\.MeshStandardMaterial/);
});

test('página SEGURADORA usa grade com imagem e launch focado sem painel lateral fixo', () => {
  assert.match(seguradoraPage, /seguradora-page\.css/);
  assert.match(seguradoraPage, /seguradora-case-card/);
  assert.match(seguradoraPage, /seguradora-launch/);
  assert.match(seguradoraPage, /SEGURADORA_PAGE_BACKGROUND/);
  assert.match(seguradoraPage, /item\.image/);
  assert.match(seguradoraPage, /openCase/);
  assert.match(seguradoraPage, /closeLaunch/);
  assert.match(seguradoraCss, /\.seguradora-page-bg/);
  assert.match(seguradoraCss, /\.seguradora-grid/);
  assert.match(seguradoraCss, /\.seguradora-launch-panel/);
});

test('catálogo de casos cobre clima, ZARC, penhor e renovação', () => {
  assert.match(seguradoraCases, /seca-milho-safrinha-pr/);
  assert.match(seguradoraCases, /granizo-soja-rs/);
  assert.match(seguradoraCases, /geada-trigo-sc/);
  assert.match(seguradoraCases, /chuva-replantio-mt/);
  assert.match(seguradoraCases, /zarc-fora-janela/);
  assert.match(seguradoraCases, /penhor-trator-incendio/);
  assert.match(seguradoraCases, /carteira-renovacao-cooperativa/);
  assert.match(seguradoraCases, /buildSeguradoraCaseMission/);
  assert.match(seguradoraCases, /queueSeguradoraLaunch/);
  assert.match(seguradoraCases, /consumeSeguradoraLaunch/);
  assert.match(seguradoraCases, /autoRun/);
});

test('cada caso SEGURADORA tem cover image em public/seguradora', () => {
  assert.match(seguradoraCases, /image: string/);
  assert.match(seguradoraCases, /SEGURADORA_PAGE_BACKGROUND/);
  const caseIds = [
    'seca-milho-safrinha-pr',
    'granizo-soja-rs',
    'geada-trigo-sc',
    'chuva-replantio-mt',
    'zarc-fora-janela',
    'penhor-trator-incendio',
    'irrigacao-alagamento-aurora',
    'carteira-renovacao-cooperativa',
  ];
  for (const id of caseIds) {
    assert.match(seguradoraCases, new RegExp(`image: '/seguradora/${id}\\.jpg'`));
    assert.ok(existsSync(path.join(root, 'public', 'seguradora', `${id}.jpg`)), `missing public/seguradora/${id}.jpg`);
  }
  assert.ok(existsSync(path.join(root, 'public', 'seguradora', 'bg-agro.jpg')), 'missing public/seguradora/bg-agro.jpg');
});

test('bancada consome launch SEGURADORA e auto-run', () => {
  assert.match(lucaAiPage, /consumeSeguradoraLaunch/);
  assert.match(lucaAiPage, /pendingSeguradoraLaunchRef/);
  assert.match(lucaAiPage, /seguradoraAutoRunArmedRef/);
  assert.match(lucaAiPage, /applyIndividualPreset/);
  assert.match(lucaAiPage, /applyTeamPreset/);
});
