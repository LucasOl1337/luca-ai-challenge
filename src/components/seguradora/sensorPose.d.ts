export type SeguradoraEulerOrder = 'YZX';

export interface SeguradoraAxisCalibration {
  invertPitch: boolean;
  invertRoll: boolean;
  invertYaw: boolean;
  swapPitchRoll: boolean;
}

export interface SeguradoraSensorPoseReading {
  pitch?: number | null;
  roll?: number | null;
  yawRate?: number | null;
  currentHeading?: number;
  deltaSeconds?: number;
}

export interface SeguradoraSensorPose {
  rotationX: number;
  rotationY: number;
  rotationZ: number;
  order: SeguradoraEulerOrder;
}

export const SEGURADORA_EULER_ORDER: SeguradoraEulerOrder;
export const SEGURADORA_YAW_NOISE_FLOOR_DPS: number;
export const DEFAULT_SEGURADORA_AXIS_CALIBRATION: Readonly<SeguradoraAxisCalibration>;
export function sensorReadingToPose(
  reading: SeguradoraSensorPoseReading,
  calibration?: SeguradoraAxisCalibration,
): SeguradoraSensorPose;
