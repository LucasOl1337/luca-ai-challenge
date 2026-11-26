export interface SeguradoraMotionKeyframe { atMs: number; speedKph: number; direction?: number; wheelSpeedKph?: number | null; headerSpeed?: number; }
export function integrateSeguradoraMotion(frames: readonly SeguradoraMotionKeyframe[], elapsedMs: number, channel?: 'speedKph' | 'wheelSpeedKph' | 'headerSpeed', signed?: boolean): number;
export function seguradoraSteeringAngle(speedKph: number, direction: number, yawRate: number, wheelbase: number, rearSteer?: boolean): number;
export function createSeguradoraMotionPath(sample: (atMs: number) => { speedKph: number; direction: number; yaw: number }, totalMs: number): { sample<T extends { x: number; z: number }>(atMs: number, target: T): T };
