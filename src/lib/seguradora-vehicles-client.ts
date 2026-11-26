import type { SeguradoraVehicle } from '../../shared/seguradora-vehicles.js';

export type { SeguradoraVehicle };

export class SeguradoraVehicleRequestError extends Error {
  field?: string;
  constructor(message: string, field?: string) {
    super(message);
    this.field = field;
  }
}

async function vehicleRequest<T>(path: string, method: 'GET' | 'POST' | 'PUT' | 'DELETE', body?: unknown): Promise<T> {
  const response = await fetch(`/api/seguradora/vehicles${path}`, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new SeguradoraVehicleRequestError(
      payload.message || (response.status === 401 ? 'Entre novamente para ver os veículos da sua conta.' : 'Não foi possível acessar o cadastro de veículos. Tente novamente.'),
      payload.field,
    );
  }
  return payload as T;
}

export async function listSeguradoraVehicles() {
  return (await vehicleRequest<{ vehicles: SeguradoraVehicle[] }>('', 'GET')).vehicles;
}

export async function createSeguradoraVehicle(vehicle: Omit<SeguradoraVehicle, 'exemplo' | 'createdAt' | 'updatedAt'>) {
  return (await vehicleRequest<{ vehicle: SeguradoraVehicle }>('', 'POST', vehicle)).vehicle;
}

export async function updateSeguradoraVehicle(id: string, changes: Partial<Omit<SeguradoraVehicle, 'id' | 'exemplo' | 'createdAt' | 'updatedAt'>>) {
  return (await vehicleRequest<{ vehicle: SeguradoraVehicle }>(`/${encodeURIComponent(id)}`, 'PUT', changes)).vehicle;
}

export async function deleteSeguradoraVehicle(id: string) {
  return (await vehicleRequest<{ vehicle: SeguradoraVehicle }>(`/${encodeURIComponent(id)}`, 'DELETE')).vehicle;
}
