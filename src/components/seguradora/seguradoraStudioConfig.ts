export type SeguradoraLighting = 'day' | 'golden' | 'overcast';
export interface SeguradoraStudioConfig {
  version: 1;
  name: string;
  truck: 'modular' | 'generated';
  equipment: 'modular' | 'generated' | 'tractor' | 'harvester' | 'max-tractor';
  lighting: SeguradoraLighting;
  paint: string;
  cargo: string;
  roughness: number;
  exposure: number;
  wind: number;
  wireframe: boolean;
  exploded: number;
}

export const SEGURADORA_STUDIO_DEFAULT: SeguradoraStudioConfig = {
  version: 1, name: 'Frota rural · fim de tarde', truck: 'modular', equipment: 'modular', lighting: 'golden',
  paint: '#14213d', cargo: '#f3f1e8', roughness: 0.4, exposure: 1, wind: 0.65,
  wireframe: false, exploded: 0,
};
const KEY = 'luca:seguradora-studio:v2';
const clamp = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
const color = (value: unknown, fallback: string) => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value : fallback;

/** Only scene values cross the import boundary; never paths, scripts or asset URLs. */
export function parseSeguradoraStudioConfig(input: unknown): SeguradoraStudioConfig {
  if (!input || typeof input !== 'object' || (input as { version?: number }).version !== 1) throw new Error('Use um preset SEGURADORA versão 1.');
  const value = input as Partial<SeguradoraStudioConfig>;
  const base = SEGURADORA_STUDIO_DEFAULT;
  return {
    version: 1, name: typeof value.name === 'string' ? value.name.trim().slice(0, 70) || base.name : base.name,
    truck: value.truck === 'generated' ? 'generated' : 'modular',
    equipment: value.equipment === 'tractor' || value.equipment === 'harvester' || value.equipment === 'max-tractor' || value.equipment === 'generated' ? value.equipment : value.truck === 'generated' ? 'generated' : 'modular',
    lighting: value.lighting === 'day' || value.lighting === 'overcast' ? value.lighting : 'golden',
    paint: color(value.paint, base.paint), cargo: color(value.cargo, base.cargo),
    roughness: clamp(value.roughness, 0.2, 1, base.roughness), exposure: clamp(value.exposure, 0.65, 1.4, base.exposure),
    wind: clamp(value.wind, 0, 2, base.wind), wireframe: value.wireframe === true,
    exploded: clamp(value.exploded, 0, 1, 0),
  };
}
export function loadSeguradoraStudioConfig() {
  try { const data = localStorage.getItem(KEY); return data ? parseSeguradoraStudioConfig(JSON.parse(data)) : { ...SEGURADORA_STUDIO_DEFAULT }; }
  catch { return { ...SEGURADORA_STUDIO_DEFAULT }; }
}
export function saveSeguradoraStudioConfig(config: SeguradoraStudioConfig) { localStorage.setItem(KEY, JSON.stringify(config)); }

export interface SeguradoraRenderStats { fps: number; cpuMs: number; calls: number; triangles: number; geometries: number; textures: number; }

export function downloadSeguradoraFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
