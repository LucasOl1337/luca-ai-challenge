import type { SeguradoraSimulationControls } from './seguradora-telemetry-simulator.js';

export type SeguradoraAgriEquipmentId = 'tractor' | 'harvester' | 'max-tractor';
export type SeguradoraAgriScenarioId =
  | 'agri-harvest-dust'
  | 'agri-tractor-rollover'
  | 'agri-hydraulic-failure'
  | 'agri-field-bogging'
  | 'agri-barn-maneuver'
  | 'agri-night-operation'
  | 'agri-geofencing'
  | 'agri-geofencing-operacao'
  | 'max-field-operation'
  | 'max-front-obstacle'
  | 'max-slope-rollover'
  | 'max-field-bogging'
  | 'max-barn-approach'
  | 'max-night-operation';
export type SeguradoraAgriEnvironmentId =
  | 'row-crop-field'
  | 'sloped-field'
  | 'muddy-field'
  | 'farm-barn'
  | 'row-crop-field-night'
  | 'geofence-field'
  | 'geofence-operacao';

export interface SeguradoraAgriEquipment {
  readonly id: SeguradoraAgriEquipmentId;
  readonly label: string;
  readonly assetUrl: string;
  readonly provenanceUrl: string;
  readonly nominalSizeM: Readonly<{ length: number; width: number; height: number }>;
  readonly forwardAxis: '+X';
}

export interface SeguradoraAgriPhase {
  readonly id: string;
  readonly label: string;
  readonly startMs: number;
  readonly endMs: number;
}

export interface SeguradoraAgriKeyframe extends Partial<SeguradoraAgriVisualFrame> {
  readonly atMs: number;
}

export interface SeguradoraAgriOutcome {
  readonly phases?: readonly Readonly<SeguradoraAgriPhase>[];
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly keyframes: readonly Readonly<SeguradoraAgriKeyframe>[];
  readonly phases?: readonly Readonly<SeguradoraAgriPhase>[];
}

export interface SeguradoraAgriScenario extends Omit<SeguradoraSimulationControls, 'scenarioId'> {
  readonly scenarioId: SeguradoraAgriScenarioId;
  readonly label: string;
  readonly description: string;
  readonly equipmentId: SeguradoraAgriEquipmentId;
  readonly environmentId: SeguradoraAgriEnvironmentId;
  readonly defaultOutcomeId: string;
  readonly totalMs: number;
  readonly sampleIntervalMs: number;
  readonly distanceSensorPosition: 'front' | 'rear';
  /** Origem em x declarada (metros de cena). Sem ela o percurso é centrado em x. */
  readonly startX?: number;
  /** Obstáculo parado à frente do sensor: posição inicial em metros a partir do emissor. */
  readonly obstacle?: Readonly<{ kind: 'hay-bale' | 'barn-back-wall'; startGapM: number }>;
  readonly phases: readonly Readonly<SeguradoraAgriPhase>[];
  readonly outcomes: Readonly<Record<string, Readonly<SeguradoraAgriOutcome>>>;
}

export interface SeguradoraAgriVisualFrame extends Omit<SeguradoraSimulationControls, 'scenarioId'> {
  scenarioId: SeguradoraAgriScenarioId;
  atMs: number;
  scenarioLabel: string;
  equipmentId: SeguradoraAgriEquipmentId;
  environmentId: SeguradoraAgriEnvironmentId;
  distanceSensorPosition: 'front' | 'rear';
  outcomeId: string;
  outcomeLabel: string;
  phaseId: string;
  phaseLabel: string;
  yaw: number;
  lateral: number;
  vertical: number;
  direction: number;
  wheelSpeedKph: number | null;
  dust: number;
  mud: number;
  sink: number;
  cropCut: number;
  headerSpeed: number;
  implementLift: number;
  implementRoll: number;
  implementYaw: number;
  hydraulicPressure: number;
  shudder: number;
  headlights: number;
  workLights: number;
  brakeLights: number;
  beacon: number;
  engineSmoke: number;
  accelerationX: number;
  yawRate: number;
  pitchRate: number;
  rollRate: number;
  implementLiftRate: number;
}

export const SEGURADORA_AGRI_EQUIPMENT: Readonly<Record<SeguradoraAgriEquipmentId, Readonly<SeguradoraAgriEquipment>>>;
export const SEGURADORA_AGRI_SCENARIOS: Readonly<Record<SeguradoraAgriScenarioId, Readonly<SeguradoraAgriScenario>>>;

export function isSeguradoraTractorLike(equipmentId: string): equipmentId is 'tractor' | 'max-tractor';
export function getSeguradoraAgriScenario(scenarioId?: string): Readonly<SeguradoraAgriScenario>;
export function getSeguradoraAgriOutcomePhases(scenario: Readonly<SeguradoraAgriScenario>, outcome?: Readonly<SeguradoraAgriOutcome>): readonly Readonly<SeguradoraAgriPhase>[];
export function getSeguradoraAgriFrame(scenarioId: string, elapsedMs?: number, outcomeId?: string): SeguradoraAgriVisualFrame;
export function toSeguradoraSimulationControls(frame: SeguradoraAgriVisualFrame): Omit<SeguradoraSimulationControls, 'scenarioId'> & { scenarioId: SeguradoraAgriScenarioId };
export function getSeguradoraAgriKeyframes(scenarioId: string, outcomeId?: string): readonly Readonly<SeguradoraAgriVisualFrame>[];
