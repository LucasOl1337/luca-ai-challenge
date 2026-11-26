export type SeguradoraVehicleType = 'Caminhão' | 'Trator';
export type SeguradoraVehicleModel3dId = 'caminhao-seguradora' | 'trator-max';

export interface SeguradoraVehicle {
  id: string;
  veiculo: SeguradoraVehicleType;
  placa: string;
  modelo: string;
  modelo3d: SeguradoraVehicleModel3dId;
  /** ID do ESP32 no feed físico (ex. 001); vazio ou ausente = sem dispositivo. */
  dispositivo?: string;
  exemplo?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SeguradoraVehicleModel3d {
  readonly id: SeguradoraVehicleModel3dId;
  readonly label: string;
  readonly vehicleType: SeguradoraVehicleType;
}

export const SEGURADORA_VEHICLE_TYPES: readonly SeguradoraVehicleType[];
export const SEGURADORA_VEHICLE_MODELS_3D: Readonly<Record<SeguradoraVehicleModel3dId, SeguradoraVehicleModel3d>>;
export const SEGURADORA_VEHICLE_ID_PATTERN: RegExp;
export const SEGURADORA_VEHICLE_PLATE_MAX: number;
export const SEGURADORA_VEHICLE_MODEL_MAX: number;
export const SEGURADORA_VEHICLE_DEVICE_PATTERN: RegExp;
export const SEGURADORA_VEHICLE_SEED: readonly Readonly<SeguradoraVehicle>[];
export function defaultModel3dFor(veiculo: string): SeguradoraVehicleModel3dId;
export function validateSeguradoraVehicle(input: unknown, options?: { partial?: boolean }):
  | { ok: true; vehicle: Partial<SeguradoraVehicle> }
  | { ok: false; field: string; message: string };
export function checkSeguradoraVehicleModel(vehicle: Pick<SeguradoraVehicle, 'veiculo' | 'modelo3d'>):
  | { ok: true }
  | { ok: false; field: string; message: string };
export function pickActiveSeguradoraVehicle<T extends Pick<SeguradoraVehicle, 'id' | 'modelo3d'>>(
  vehicles: readonly T[],
  options?: { requestedId?: string; preferModel3d?: SeguradoraVehicleModel3dId },
): { vehicle: T | null; missingId: string };
export function findSeguradoraVehicleByDevice<T extends Pick<SeguradoraVehicle, 'dispositivo'>>(vehicles: readonly T[], deviceId: string | null | undefined): T | null;
