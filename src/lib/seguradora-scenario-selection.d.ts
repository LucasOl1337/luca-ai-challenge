export function seguradoraRequestedScenarioKey(scenarioId?: string, outcomeId?: string): string;

export type SeguradoraRequestedScenarioAction =
  | { type: 'idle' }
  | { type: 'honor'; key: string }
  | { type: 'apply'; key: string; scenarioId: string; outcomeId?: string };

export function seguradoraRequestedScenarioAction(input: {
  requested: { scenarioId?: string; outcomeId?: string };
  current: { scenarioId?: string; outcomeId?: string };
  lastHonoredKey: string;
}): SeguradoraRequestedScenarioAction;

export function seguradoraActiveStoryKeys(input: {
  liveScenarioId?: string;
  liveOutcomeId?: string;
  urlScenarioId?: string;
  urlOutcomeId?: string;
}): { scenarioId: string; outcomeId: string };
