export const SEGURADORA_TELEMETRY_PATH: '/trator/001/sensores';
export const SEGURADORA_MISSION_DOSSIER_DELIMITER: '--- DOSSIÊ TÉCNICO ---';

export function currentSeguradoraTelemetry(
  snapshot: SeguradoraTelemetrySnapshot | null | undefined,
  nowMs?: number,
): SeguradoraTelemetrySnapshot | null | undefined;

export type SeguradoraTelemetryFreshness = 'checking' | 'fresh' | 'stale';
export type SeguradoraTelemetryStatus = 'normal' | 'alert' | 'unknown';
export type SeguradoraTelemetryConnectionState = 'connecting' | 'live' | 'reconnecting' | 'stopped';
export type SeguradoraTelemetrySourceKind = 'firebase' | 'simulation';

export interface SeguradoraTelemetryVector {
  x: number | null;
  y: number | null;
  z: number | null;
  magnitude: number | null;
}

export interface SeguradoraTelemetrySnapshot {
  tractorId: string;
  observedAt: string;
  changedAt: string;
  unchangedForMs: number;
  freshness: SeguradoraTelemetryFreshness;
  connection: {
    state: SeguradoraTelemetryConnectionState;
    connectedAt: string | null;
    lastEventAt: string | null;
    retryAttempt: number;
  };
  deviceTimestamp: number | null;
  status: SeguradoraTelemetryStatus;
  risks: {
    collision: boolean | null;
    inclination: boolean | null;
    proximity?: boolean | null; // geofencing: faixa mais interna de um perigo alertável (água, ribanceira; não o declive) ou limite da máquina atingido
  };
  readings: {
    distance: number | null;
    temperature: number | null;
    humidity: number | null;
    pitch: number | null;
    roll: number | null;
    acceleration: SeguradoraTelemetryVector;
    rotation: SeguradoraTelemetryVector;
    speedKph?: number | null;
    wheelSpeedKph?: number | null;
  };
  source: {
    kind: SeguradoraTelemetrySourceKind;
    provider: string;
    path: string;
    scenarioId?: string;
    scenarioLabel?: string;
    outcomeId?: string;
    outcomeLabel?: string;
    distanceSensorPosition?: 'front' | 'rear';
  };
}

export interface SeguradoraTelemetryResponse {
  ok: boolean;
  telemetry: SeguradoraTelemetrySnapshot;
}

export interface SeguradoraTelemetryHistoryStat {
  min: number | null;
  max: number | null;
  avg: number | null;
}

export interface SeguradoraTelemetryHistorySample {
  id: number;
  episodeId?: number | null;
  tractorId: string;
  sourceKind: SeguradoraTelemetrySourceKind;
  scenarioLabel: string | null;
  deviceTimestamp: number | null;
  observedAt: string;
  observedMs: number;
  distancia: number | null;
  temperatura: number | null;
  umidade: number | null;
  pitch: number | null;
  roll: number | null;
  accX: number | null;
  accY: number | null;
  accZ: number | null;
  rotX: number | null;
  rotY: number | null;
  rotZ: number | null;
  riscoColisao: boolean;
  riscoInclinacao: boolean;
  velocidade?: number | null;
  velocidadeRoda?: number | null;
  /** Posição de cena do simulador (metros locais, sintética) e faixa do radar no instante; null sem posição. */
  posX?: number | null;
  posZ?: number | null;
  headingDeg?: number | null;
  geofenceHazard?: string | null;
  geofenceBand?: string | null;
}

export interface SeguradoraTelemetryFlagTransition {
  at: string;
  flag: 'riscoColisao' | 'riscoInclinacao';
  from: boolean;
  to: boolean;
}

export interface SeguradoraTelemetryHistorySummary {
  count: number;
  spanMs: number;
  first: SeguradoraTelemetryHistorySample | null;
  last: SeguradoraTelemetryHistorySample | null;
  stats: {
    distancia: SeguradoraTelemetryHistoryStat;
    temperatura: SeguradoraTelemetryHistoryStat;
    umidade: SeguradoraTelemetryHistoryStat;
    pitch: SeguradoraTelemetryHistoryStat;
    roll: SeguradoraTelemetryHistoryStat;
    accMagnitude: SeguradoraTelemetryHistoryStat;
    rotMagnitude: SeguradoraTelemetryHistoryStat;
  };
  flagTransitions: SeguradoraTelemetryFlagTransition[];
  keySamples: SeguradoraTelemetryHistorySample[];
}

export interface SeguradoraTelemetryHistory {
  samples: SeguradoraTelemetryHistorySample[];
  summary: SeguradoraTelemetryHistorySummary;
  windowMin?: number;
}

export interface SeguradoraTelemetryHistoryResponse extends SeguradoraTelemetryHistory {
  ok: boolean;
}

export interface SeguradoraTelemetrySimulationRecordResponse {
  ok: boolean;
  recorded: number;
  episodeId?: string;
}

export type SeguradoraTelemetryEpisodeKind = 'colisao' | 'roteiro';
export type SeguradoraTelemetryEpisodeStatus = 'recording' | 'complete' | 'aborted';
export type SeguradoraTelemetryEpisodePhaseId = 'aproximacao' | 'impacto' | 'pos-impacto';

export interface SeguradoraTelemetryEpisode {
  id: number;
  publicId: string;
  kind: string;
  tractorId: string | null;
  sourceKind: string | null;
  scenarioLabel: string | null;
  startedAt: string;
  startedMs: number;
  endedAt: string | null;
  endedMs: number | null;
  status: SeguradoraTelemetryEpisodeStatus;
  durationMs: number | null;
  /** Roteiro gravado (id do cenário e do desfecho); null nos episódios antigos. */
  scenarioId?: string | null;
  outcomeId?: string | null;
}

export interface SeguradoraTelemetryEpisodePhase {
  id: SeguradoraTelemetryEpisodePhaseId | string;
  label: string;
  startIndex: number;
  endIndex: number;
  sampleCount: number;
  startAt: string;
  endAt: string;
  startOffsetMs: number;
  endOffsetMs: number;
  durationMs: number;
  riscoColisao: boolean;
  riscoInclinacao: boolean;
  stats: {
    distancia: SeguradoraTelemetryHistoryStat;
    pitch: SeguradoraTelemetryHistoryStat;
    roll: SeguradoraTelemetryHistoryStat;
    accMagnitude: SeguradoraTelemetryHistoryStat;
  };
}

export interface SeguradoraTelemetryEpisodeImpact {
  index: number;
  at: string;
  offsetMs: number;
  accMagnitude: number | null;
}

export interface SeguradoraTelemetryEpisodeWheelDivergence {
  index: number;
  at: string;
  offsetMs: number;
  wheelKph: number;
  groundKph: number;
  diffKph: number;
}

export interface SeguradoraTelemetryEpisodeGeofenceEpisode {
  id: string;
  hazardKey: string;
  hazardLabel: string;
  bandId: string;
  bandLabel: string;
  bandMax: number;
  unit: 'm' | 'deg';
  alertable: boolean;
  startMs: number;
  endMs: number | null;
  observedMs: number;
  gapMs: number;
  minDistance: number | null;
  minDistanceAtMs: number;
  quality: 'observado' | 'com-lacuna' | 'aberto-no-fim';
}

/** Episódios de faixa do episódio gravado (computeGeofenceEpisodes sobre a série persistida); null sem talhão. */
export interface SeguradoraTelemetryEpisodeGeofence {
  notice: string;
  site: { environmentId: string; label: string; synthetic: true; version: number; scenarioId: string; outcomeId: string };
  machine: { equipmentId: string; label: string; maxRollDeg: number; synthetic: true };
  rules: { role: string; category: string | null; label: string; alertable: boolean; unit: 'm' | 'deg'; bands: { id: string; label: string; max: number }[]; justification: string | null }[];
  sampleIntervalMs: number;
  samplesWithPosition: number;
  recordedBandMismatches: number;
  alertSamples: number;
  alertMs: number;
  episodes: SeguradoraTelemetryEpisodeGeofenceEpisode[];
  affectedArea: { hazardKey: string; bandId: string; areaM2: number; shareOfAllowed: number; method: string }[];
  warnings: string[];
}

export interface SeguradoraTelemetryEpisodeSummary extends SeguradoraTelemetryHistorySummary {
  impact: SeguradoraTelemetryEpisodeImpact | null;
  phases: SeguradoraTelemetryEpisodePhase[];
  wheelDivergence?: SeguradoraTelemetryEpisodeWheelDivergence | null;
  geofence?: SeguradoraTelemetryEpisodeGeofence | null;
}

export interface SeguradoraTelemetryEpisodeFrame {
  seq: number;
  fase: string | null;
  label: string | null;
  offsetMs: number | null;
  mimeType: string;
  size: number;
  url: string;
}

/** Frame na missão: metadados + flag de anexado (false = registrado mas fora do orçamento de anexos). */
export interface SeguradoraTelemetryEpisodeMissionFrame {
  seq: number;
  fase?: string | null;
  label?: string | null;
  offsetMs?: number | null;
  attached?: boolean;
}

export interface SeguradoraTelemetryEpisodeStartResponse {
  ok: boolean;
  episode: SeguradoraTelemetryEpisode;
}

export interface SeguradoraTelemetryEpisodeFinishResponse {
  ok: boolean;
  episode: SeguradoraTelemetryEpisode;
  summary: SeguradoraTelemetryEpisodeSummary;
}

export interface SeguradoraTelemetryEpisodeResponse {
  ok: boolean;
  episode: SeguradoraTelemetryEpisode;
  samples: SeguradoraTelemetryHistorySample[];
  summary: SeguradoraTelemetryEpisodeSummary;
  frames: SeguradoraTelemetryEpisodeFrame[];
}

export interface SeguradoraTelemetryEpisodeFramesUploadResponse {
  ok: boolean;
  episode: SeguradoraTelemetryEpisode;
  frames: SeguradoraTelemetryEpisodeFrame[];
  added: number;
}

export function normalizeSeguradoraTelemetry(
  raw: Record<string, unknown>,
  options?: { observedAt?: string },
): SeguradoraTelemetrySnapshot;

export function buildSeguradoraTelemetryMission(
  snapshot: SeguradoraTelemetrySnapshot,
  teamLabel?: string,
  history?: SeguradoraTelemetryHistory | null,
  scenarioRun?: (Omit<import('./seguradora-telemetry-simulator.js').SeguradoraScenarioRunBrief, 'scenarioId'> & { scenarioId: string }) | null,
): string;

export function buildSeguradoraEpisodeMission(
  episode: SeguradoraTelemetryEpisode,
  samples: SeguradoraTelemetryHistorySample[],
  summary: SeguradoraTelemetryEpisodeSummary,
  teamLabel?: string,
  frames?: SeguradoraTelemetryEpisodeMissionFrame[],
  options?: { outcomeId?: string; outcomeLabel?: string },
): string;

export const SEGURADORA_EPISODE_VISUAL_DATA_MARKER: string;

/** Série compacta do episódio para a peça visual: [tMs, distanciaCm|null, accMs2|null]. */
export interface SeguradoraEpisodeVisualData {
  tipo: 'seguradora-episodio-roteiro' | 'seguradora-episodio-colisao';
  duracaoMs: number;
  impactoMs: number | null;
  picoAccMs2: number | null;
  flagMs: number | null;
  flagDesdeInicio: boolean;
  alertaColisaoEsperado: boolean;
  serie: [number, number | null, number | null][];
}

export function buildSeguradoraEpisodeVisualData(
  summary: SeguradoraTelemetryEpisodeSummary,
  options?: { collisionAlertExpected?: boolean },
): SeguradoraEpisodeVisualData | null;

export function parseSeguradoraEpisodeVisualData(
  missionText: string,
): SeguradoraEpisodeVisualData | null;
