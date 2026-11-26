import type { SeguradoraTelemetrySnapshot } from './seguradora-telemetry.js';
export interface SeguradoraRiskContext { operation?: string; region?: string; incidents?: number; }
export interface SeguradoraRiskAssessment {
  version: string; limitation: string; missing: string[]; score: number | null; level: string;
  factors: { label: string; value: string | number; points: number; weight: number; contribution: number }[];
  context: SeguradoraRiskContext; observedAt: string | null; sourceKind: string | null;
}
export const SEGURADORA_RISK_VERSION: string;
export const SEGURADORA_RISK_LIMITATION: string;
export function assessSeguradoraRisk(snapshot: SeguradoraTelemetrySnapshot | null, context?: SeguradoraRiskContext): SeguradoraRiskAssessment;
export function seguradoraRiskBriefing(assessment: SeguradoraRiskAssessment): string;
