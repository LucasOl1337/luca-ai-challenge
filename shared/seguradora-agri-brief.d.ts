import type { SeguradoraTelemetrySnapshot } from './seguradora-telemetry.js';
import type { SeguradoraEpisodePlan, SeguradoraScenarioOutcome, SeguradoraScenarioRunBrief } from './seguradora-telemetry-simulator.js';
import type { SeguradoraAgriScenarioId } from './seguradora-agri-scenarios.js';

export function isSeguradoraAgriScenarioId(scenarioId: unknown): scenarioId is SeguradoraAgriScenarioId;

export function getSeguradoraAgriOutcomes(scenarioId?: string): readonly Readonly<SeguradoraScenarioOutcome>[];

export function getSeguradoraAgriTravelMeters(
  scenarioId: string,
  elapsedMs?: number,
  outcomeId?: string,
): number;

export function createSeguradoraAgriSimulationSnapshot(
  scenarioId: string,
  outcomeId?: string,
  options?: { observedAt?: string; elapsedMs?: number; connectedAt?: string },
): SeguradoraTelemetrySnapshot;

export function getSeguradoraAgriEpisodePlan(
  scenarioId: string,
  outcomeId?: string | null,
): (Omit<SeguradoraEpisodePlan, 'catalog' | 'scenarioId'> & { catalog: 'agri'; scenarioId: SeguradoraAgriScenarioId }) | null;

export function buildSeguradoraAgriRunBrief(
  scenarioId: string,
  outcomeId?: string | null,
  elapsedMs?: number,
): (Omit<SeguradoraScenarioRunBrief, 'scenarioId'> & { scenarioId: SeguradoraAgriScenarioId }) | null;
