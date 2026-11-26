import type { SeguradoraTelemetrySnapshot } from '../seguradora-telemetry.js';
import type { SeguradoraGeofenceResult } from './radar.js';
import type { GeofenceEpisode, LabGeofenceRules } from './engine.js';
import type { LabPolygon } from '../lab-telemetry.js';

export interface SeguradoraAgriPosition { x: number; z: number; headingDeg: number }
export type SeguradoraAgriGeofenceSnapshot = SeguradoraTelemetrySnapshot & {
  position: SeguradoraAgriPosition;
  geofence: SeguradoraGeofenceResult;
  risks: SeguradoraTelemetrySnapshot['risks'] & { proximity: boolean };
};
/** Snapshot que pode ou não ter passado pelo geofencing (cenário sem talhão sai intocado). */
export type SeguradoraAgriMaybeGeofenceSnapshot = SeguradoraTelemetrySnapshot & Partial<Pick<SeguradoraAgriGeofenceSnapshot, 'position' | 'geofence'>>;

export const SEGURADORA_GEOFENCE_TREND_STEP_MS: number;
export function getSeguradoraAgriStartX(scenarioId: string, outcomeId?: string): number;
export function getSeguradoraAgriPosition(scenarioId: string, elapsedMs?: number, outcomeId?: string): SeguradoraAgriPosition;
export function getSeguradoraAgriGeofenceSite(scenarioId: string, outcomeId?: string): { manifestRules: LabGeofenceRules; polygons: LabPolygon[]; label: string } | null;
export function hasSeguradoraAgriGeofence(scenarioId: string): boolean;
export function getSeguradoraAgriGeofenceEpisodes(scenarioId: string, outcomeId?: string, stepMs?: number): readonly GeofenceEpisode[];
export function seguradoraGeofenceProximity(geofence: SeguradoraGeofenceResult | null | undefined): boolean;
export function withSeguradoraAgriGeofence<T extends SeguradoraTelemetrySnapshot>(snapshot: T, scenarioId: string, outcomeId?: string, elapsedMs?: number): T | (T & SeguradoraAgriGeofenceSnapshot);
export function createSeguradoraAgriGeofenceSnapshot(
  scenarioId: string,
  outcomeId?: string,
  options?: { observedAt?: string; elapsedMs?: number; connectedAt?: string },
): SeguradoraAgriMaybeGeofenceSnapshot;
