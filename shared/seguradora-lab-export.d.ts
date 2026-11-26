import type { LabManifest, LabSchema } from './lab-telemetry.js';

export const SEGURADORA_EXPORT_MAX_SAMPLES: number;
export const SEGURADORA_EXPORT_MAX_JSON_BYTES: number;
export function convertSeguradoraDataset(input: unknown): {
  csv: string;
  fileName: string;
  manifest: LabManifest;
  schema: LabSchema;
};
