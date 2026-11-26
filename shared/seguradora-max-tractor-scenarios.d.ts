import type { SeguradoraAgriScenario } from './seguradora-agri-scenarios.js';

export type SeguradoraMaxTractorParity = Readonly<{ status: 'adaptado' | 'incompativel'; maxId?: string; outcomeId?: string; reason: string }>;

export const SEGURADORA_MAX_TRACTOR_EQUIPMENT_ID: 'max-tractor';
export const SEGURADORA_MAX_TRACTOR_AGRI_PARITY: Readonly<Record<string, SeguradoraMaxTractorParity>>;
export const SEGURADORA_MAX_TRACTOR_TRUCK_PARITY: Readonly<Record<string, SeguradoraMaxTractorParity>>;
export function createSeguradoraMaxTractorScenarios(base: Readonly<Record<string, Readonly<SeguradoraAgriScenario>>>): Record<string, Readonly<SeguradoraAgriScenario>>;
