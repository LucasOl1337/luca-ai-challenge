/**
 * Compat: briefing legado Santa Aurora + reexport do catálogo de casos SEGURADORA.
 */
export {
  SEGURADORA_EXAMPLE_CASES,
  SEGURADORA_INDUSTRY_CONTEXT,
  buildSeguradoraCaseMission,
  queueSeguradoraCaseForLuca,
  queueSeguradoraLaunch,
  consumeSeguradoraLaunch,
  consumePendingSeguradoraMission,
  consumePendingSeguradoraPresetId,
  SEGURADORA_LAUNCH_KEY,
  SEGURADORA_PENDING_MISSION_KEY,
  SEGURADORA_PENDING_PRESET_KEY,
  SEGURADORA_ENTRY_MODE_KEY,
  type SeguradoraExampleCase,
  type SeguradoraLaunchPayload,
  type SeguradoraLaunchMode,
} from './seguradora-cases';

export const SEGURADORA_CASE_PROMPT =
  'Caso Seguradora Sprint 2 - Fazenda Santa Aurora. CSV de sinistros fornecido no briefing: alagamento 12 eventos, falha de irrigacao 7 eventos, pragas 5 eventos. Telemetria atual: talhao norte com umidade acima do limite operacional; previsao de chuva 42mm nas proximas 24h; sensor de vazao da irrigacao leste oscilando. Gere um canvas executivo para a Seguradora com riscos priorizados, premissas explicitas, lacunas de dados, plano preventivo, valor para seguradora e criterio de sucesso. Nao invente dados financeiros; marque como pendente quando faltar. Nao use linguagem de material ficticio.';
