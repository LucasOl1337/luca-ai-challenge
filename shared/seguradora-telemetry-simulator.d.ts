import type { SeguradoraTelemetrySnapshot } from './seguradora-telemetry.js';

export type SeguradoraSimulationScenarioId =
  | 'normal' | 'obstacle' | 'inclination' | 'rough-road'
  | 'hard-braking' | 'steep-climb' | 'steep-descent'
  | 'yard-maneuver' | 'shifted-load' | 'hot-weather'
  | 'rollover' | 'tire-blowout' | 'animal-crossing' | 'aquaplaning' | 'brake-failure'
  | 'engine-fire' | 'tight-reverse' | 'bogged-down' | 'driver-drowsiness' | 'fast-corner';

export interface SeguradoraSimulationControls {
  scenarioId: SeguradoraSimulationScenarioId;
  outcomeId?: string;
  speedKph: number;
  distance: number;
  temperature: number;
  humidity: number;
  pitch: number;
  roll: number;
  roughness: number;
  collisionRisk: boolean;
  inclinationRisk: boolean;
}

export interface SeguradoraSimulationScenario extends SeguradoraSimulationControls {
  label: string;
  description: string;
}

/** Frame roteirizado externo (mesmo formato dos frames rurais) para catálogos como o agrícola. */
export interface SeguradoraExternalScriptFrame extends Omit<SeguradoraSimulationControls, 'scenarioId' | 'outcomeId'> {
  scenarioId?: string;
  accelerationX?: number;
  yawRate?: number;
  pitchRate?: number;
  rollRate?: number;
  lateralAcceleration?: number;
  [key: string]: unknown;
}

export interface SeguradoraSimulationSnapshotOptions {
  observedAt?: string;
  elapsedMs?: number;
  connectedAt?: string;
  scriptFrame?: SeguradoraExternalScriptFrame | null;
  sourceOverride?: {
    scenarioId?: string;
    scenarioLabel?: string;
    outcomeId?: string;
    outcomeLabel?: string;
  } | null;
}

export const SEGURADORA_SIMULATION_SCENARIOS: Readonly<Record<SeguradoraSimulationScenarioId, Readonly<SeguradoraSimulationScenario>>>;

export function getSeguradoraSimulationScenario(
  scenarioId?: SeguradoraSimulationScenarioId,
): SeguradoraSimulationScenario;

export function createSeguradoraSimulationSnapshot(
  controls?: Partial<SeguradoraSimulationControls>,
  options?: SeguradoraSimulationSnapshotOptions,
): SeguradoraTelemetrySnapshot;

export interface SeguradoraScenarioOutcome {
  id: string;
  label: string;
  description: string;
}

export const SEGURADORA_SCENARIO_OUTCOMES: Readonly<Record<SeguradoraSimulationScenarioId, readonly Readonly<SeguradoraScenarioOutcome>[]>>;

export function getSeguradoraScenarioOutcomes(scenarioId?: string): readonly Readonly<SeguradoraScenarioOutcome>[];

export interface SeguradoraEpisodePhase {
  readonly id: string;
  readonly label: string;
  readonly startMs: number;
  readonly endMs: number;
}

export interface SeguradoraEpisodeFrameMoment {
  readonly offsetMs: number;
  readonly fase: string;
  readonly label: string;
}

export interface SeguradoraEpisodePlan {
  readonly kind: 'roteiro';
  readonly catalog: 'rural' | 'agri';
  readonly scenarioId: string;
  readonly outcomeId: string;
  readonly outcomeLabel: string;
  readonly scenarioLabel: string;
  readonly totalMs: number;
  readonly sampleIntervalMs: number;
  readonly phases: readonly SeguradoraEpisodePhase[];
  readonly frameMoments: readonly SeguradoraEpisodeFrameMoment[];
}

export function seguradoraEpisodeFrameMoments(
  points: readonly { offsetMs: number; fase: string; label: string }[],
  totalMs: number,
  finalPhase: string,
  max?: number,
): SeguradoraEpisodeFrameMoment[];

export function seguradoraEpisodeSampleOffsets(lastMs: number, elapsedMs: number, intervalMs: number, totalMs: number): number[];

export function getSeguradoraEpisodePlan(scenarioId: string, outcomeId?: string | null): SeguradoraEpisodePlan | null;

export interface SeguradoraScenarioRunBriefPhase {
  atMs: number;
  label: string;
  speedKph: number | null;
  distance: number | null;
  collisionRisk: boolean;
  inclinationRisk: boolean;
}

export interface SeguradoraScenarioRunBrief {
  scenarioId: SeguradoraSimulationScenarioId;
  scenarioLabel: string;
  outcomeId: string;
  outcomeLabel: string;
  outcomeDescription: string;
  elapsedMs: number;
  scripted: boolean;
  totalMs: number | null;
  completed: boolean | null;
  travelMeters: number | null;
  phases: SeguradoraScenarioRunBriefPhase[];
  flagTransitions: { atMs: number; flag: 'riscoColisao' | 'riscoInclinacao'; from: boolean; to: boolean }[];
}

export function buildSeguradoraScenarioRunBrief(
  scenarioId: string,
  outcomeId?: string | null,
  elapsedMs?: number,
): SeguradoraScenarioRunBrief | null;

export type SeguradoraBrakingScriptPhaseId = 'deslocamento' | 'frenagem' | 'repouso';

export const SEGURADORA_BRAKING_SCRIPT: Readonly<{
  scenarioId: 'hard-braking';
  totalMs: number;
  phases: readonly Readonly<{
    id: SeguradoraBrakingScriptPhaseId;
    label: string;
    startMs: number;
    endMs: number;
  }>[];
}>;

export interface SeguradoraBrakingScriptState {
  phaseId: SeguradoraBrakingScriptPhaseId;
  phaseLabel: string;
  speedKph: number;
  accelerationX: number;
  pitchOffset: number;
  pitchRate: number;
}

export function getSeguradoraBrakingScriptState(
  elapsedMs: number,
  initialSpeedKph?: number,
): SeguradoraBrakingScriptState;

export interface SeguradoraRuralFrame extends SeguradoraSimulationScenario {
  atMs: number;
  phaseLabel: string;
  yaw: number;
  lateral: number;
  rain: number;
  smoke: number;
  sink: number;
  animalZ: number;
  wheelSpeedKph: number | null;
  direction: number;
  accelerationX: number;
  yawRate: number;
  lateralRate: number;
  animalRate: number;
  pitchRate: number;
  rollRate: number;
  lateralAcceleration: number;
}
export const SEGURADORA_RURAL_SCRIPTS: Readonly<Partial<Record<SeguradoraSimulationScenarioId, Readonly<{
  scenarioId: SeguradoraSimulationScenarioId;
  totalMs: number;
  keyframes: readonly Readonly<Omit<SeguradoraRuralFrame, 'accelerationX' | 'yawRate' | 'lateralRate' | 'pitchRate' | 'rollRate' | 'lateralAcceleration' | 'animalRate'>>[];
}>>>>;
export function getSeguradoraRuralFrame(scenarioId: string, elapsedMs?: number, outcomeId?: string): SeguradoraRuralFrame | null;

export interface SeguradoraRuralScript {
  scenarioId: SeguradoraSimulationScenarioId;
  totalMs: number;
  keyframes: readonly Readonly<Omit<SeguradoraRuralFrame, 'accelerationX' | 'yawRate' | 'lateralRate' | 'pitchRate' | 'rollRate' | 'lateralAcceleration' | 'animalRate'>>[];
}

export function getSeguradoraScenarioScript(scenarioId: string, outcomeId?: string | null): Readonly<SeguradoraRuralScript> | null;

export function getSeguradoraRuralTravelMeters(scenarioId: string, elapsedMs?: number, outcomeId?: string | null): number | null;

export function getSeguradoraBrakingTravelMeters(elapsedMs?: number, initialSpeedKph?: number): number;
