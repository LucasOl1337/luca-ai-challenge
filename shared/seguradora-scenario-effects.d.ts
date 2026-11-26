import type { SeguradoraSimulationScenarioId } from './seguradora-telemetry-simulator.js';
export type SeguradoraVisualEffect = 'road-dust' | 'running-lights' | 'hazard-lights' | 'brake-lights' | 'sensor-warning' | 'shoulder-dust' | 'cargo-strain' | 'gravel' | 'tire-smoke' | 'skid-marks' | 'exhaust' | 'brake-glow' | 'brake-smoke' | 'reverse-lights' | 'maneuver-guides' | 'cargo-shift' | 'heat-haze' | 'engine-steam' | 'impact-dust' | 'impact-dust-rear' | 'debris' | 'tire-damage' | 'rubber-shards' | 'blowout-dust' | 'animal' | 'wheel-spray' | 'rain' | 'engine-smoke' | 'engine-fire' | 'mud-spray' | 'mud-ruts';
export interface SeguradoraEffectTrack {
  readonly effect: SeguradoraVisualEffect;
  readonly startMs: number;
  readonly endMs: number | null;
  readonly strength: number;
  readonly attackMs: number;
}
export interface SeguradoraEffectScene {
  readonly surface: 'asphalt' | 'gravel' | 'wet' | 'mud';
  readonly setting: 'road' | 'yard';
  readonly focusX: number;
  readonly tracks: readonly SeguradoraEffectTrack[];
}
export interface SeguradoraEffectCue extends SeguradoraEffectTrack { ageMs: number; intensity: number }
export interface SeguradoraEffectFrame {
  surface: SeguradoraEffectScene['surface'];
  setting: SeguradoraEffectScene['setting'];
  focusX: number;
  cues: SeguradoraEffectCue[];
}
export const SEGURADORA_SCENARIO_EFFECTS: Readonly<Record<SeguradoraSimulationScenarioId, SeguradoraEffectScene>>;
export const SEGURADORA_SCENARIO_OUTCOME_EFFECTS: Readonly<Partial<Record<SeguradoraSimulationScenarioId, Readonly<Record<string, SeguradoraEffectScene>>>>>;
export function getSeguradoraScenarioEffects(scenarioId: string, elapsedMs?: number, outcomeId?: string): SeguradoraEffectFrame;
export function getSeguradoraAnimalPose(animalZ: number, elapsedMs?: number, visibleUntilMs?: number | null): {
  x: number; z: number; yaw: number; visible: boolean; length: number; height: number; width: number;
};
