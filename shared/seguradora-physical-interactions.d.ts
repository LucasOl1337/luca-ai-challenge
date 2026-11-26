import type { SeguradoraTelemetrySnapshot } from './seguradora-telemetry.js';
export interface SeguradoraCargoLimits { temperature: number; humidity: number }
export const SEGURADORA_CARGO_LIMITS: SeguradoraCargoLimits;
export interface PhysicalInteractionState {
  live: boolean; distance: number | null; angle: number; proximity: number;
  collision: boolean; inclination: boolean; shock: number; cargo: boolean;
  heat: boolean; damp: boolean; labels: string[];
  severity: 'offline' | 'danger' | 'attention' | 'clear';
}
export const SEGURADORA_PANEL_BANDS: Readonly<{ attentionCm: number; dangerCm: number; inclinationDeg: number }>;
export interface PhysicalRiskInput {
  distance?: number | null; pitch?: number | null; roll?: number | null;
  collisionFlag?: boolean | null; inclinationFlag?: boolean | null;
}
export interface PhysicalRiskBands {
  distance: number | null; angle: number; proximity: number;
  collision: boolean; inclination: boolean;
  proximityLevel: 'unavailable' | 'clear' | 'attention' | 'danger';
}
export function physicalRiskBands(input?: PhysicalRiskInput): PhysicalRiskBands;
export interface PhysicalFrame { at: number; snapshot: SeguradoraTelemetrySnapshot; effects: PhysicalInteractionState }
export function physicalInteractionState(snapshot?: SeguradoraTelemetrySnapshot | null, previous?: SeguradoraTelemetrySnapshot | null, limits?: SeguradoraCargoLimits): PhysicalInteractionState;
export function appendPhysicalFrame(frames: PhysicalFrame[], frame: PhysicalFrame): PhysicalFrame[];
export function physicalReplayFrame(frames: PhysicalFrame[], offsetMs: number): PhysicalFrame | null;
