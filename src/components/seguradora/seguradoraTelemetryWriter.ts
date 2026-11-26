import { lucaApi } from '@/lib/api';
import { EMBUTIDO_NO_STAND } from '@/components/stand/executor/embutido';

/**
 * Única porta de escrita do simulador no servidor (histórico, episódio e quadros).
 * No totem a porta não existe: nem no kiosk do /stand, nem no /seguradora aberto pelo
 * modo Site dentro do iframe do /stand (ADR 0001). O /seguradora normal grava como antes.
 */
export type SeguradoraTelemetryWriter = Pick<
  typeof lucaApi,
  'postSeguradoraTelemetrySimulation' | 'postSeguradoraTelemetryEpisodeStart' | 'postSeguradoraTelemetryEpisodeFinish' | 'postSeguradoraTelemetryEpisodeFrames'
>;

const WRITER: SeguradoraTelemetryWriter = {
  postSeguradoraTelemetrySimulation: (...args) => lucaApi.postSeguradoraTelemetrySimulation(...args),
  postSeguradoraTelemetryEpisodeStart: (...args) => lucaApi.postSeguradoraTelemetryEpisodeStart(...args),
  postSeguradoraTelemetryEpisodeFinish: (...args) => lucaApi.postSeguradoraTelemetryEpisodeFinish(...args),
  postSeguradoraTelemetryEpisodeFrames: (...args) => lucaApi.postSeguradoraTelemetryEpisodeFrames(...args),
};

export function seguradoraTelemetryWriter({ kiosk, embutido = EMBUTIDO_NO_STAND }: { kiosk: boolean; embutido?: boolean }): SeguradoraTelemetryWriter | null {
  return kiosk || embutido ? null : WRITER;
}
