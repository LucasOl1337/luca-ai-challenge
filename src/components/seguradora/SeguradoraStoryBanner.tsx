import { useMemo } from 'react';
import { ArrowRight, ChevronRight, Play } from 'lucide-react';
import { getSeguradoraEpisodePlan, getSeguradoraRuralFrame } from '../../../shared/seguradora-telemetry-simulator.js';
import { getSeguradoraAgriFrame } from '../../../shared/seguradora-agri-scenarios.js';
import { getSeguradoraAgriEpisodePlan, isSeguradoraAgriScenarioId } from '../../../shared/seguradora-agri-brief.js';
import type { SeguradoraTelemetrySnapshot } from '@/lib/types';
import type { SeguradoraUserStory } from '@/lib/seguradora-stories';

interface SeguradoraStoryBannerProps {
  story: SeguradoraUserStory;
  telemetry: SeguradoraTelemetrySnapshot | null;
  onSelect: (scenarioId: string, outcomeId: string) => void;
}

/**
 * Faixa narrativa da user story ativa: mostra o problema, o desfecho que está
 * rodando e a timeline de fases do roteiro com o ponteiro seguindo a
 * telemetria (deviceTimestamp = elapsedMs do ensaio). A leitura de km/h vem
 * do mesmo frame que anima a cena: prova de que é simulador, não vídeo.
 */
export default function SeguradoraStoryBanner({ story, telemetry, onSelect }: SeguradoraStoryBannerProps) {
  const scenarioId = telemetry?.source?.scenarioId ?? story.lead.scenarioId;
  const outcomeId = telemetry?.source?.outcomeId ?? story.lead.outcomeId;
  const elapsedMs = Number.isFinite(telemetry?.deviceTimestamp) ? Number(telemetry?.deviceTimestamp) : 0;

  const plan = useMemo(() => (
    isSeguradoraAgriScenarioId(scenarioId)
      ? getSeguradoraAgriEpisodePlan(scenarioId, outcomeId)
      : getSeguradoraEpisodePlan(scenarioId, outcomeId)
  ), [scenarioId, outcomeId]);
  const frame = useMemo(() => (
    isSeguradoraAgriScenarioId(scenarioId)
      ? getSeguradoraAgriFrame(scenarioId, elapsedMs, outcomeId)
      : getSeguradoraRuralFrame(scenarioId, elapsedMs, outcomeId)
  ), [scenarioId, outcomeId, elapsedMs]);

  const currentPhase = plan?.phases.find((phase) => elapsedMs < phase.endMs)
    ?? (plan?.phases.length ? plan.phases[plan.phases.length - 1] : null)
    ?? null;
  const currentIndex = plan && currentPhase ? plan.phases.indexOf(currentPhase) : -1;
  const progress = plan ? Math.min(1, elapsedMs / plan.totalMs) : 0;
  const speedKph = frame && Number.isFinite(frame.speedKph) ? frame.speedKph : null;
  const direction = frame && 'direction' in frame ? frame.direction : 1;

  return (
    <section className="seguradora-story" aria-labelledby={`seguradora-story-${story.id}`} data-seguradora-story={story.id}>
      <div className="seguradora-story-head">
        <div className="seguradora-story-id">
          <span className="seguradora-story-kicker">{story.kicker}</span>
          <h3 id={`seguradora-story-${story.id}`}>{story.title}</h3>
          <p>{story.solution}</p>
        </div>
        <div className="seguradora-story-live" aria-label="Leitura ao vivo">
          <span className="seguradora-story-live-dot" aria-hidden="true" />
          <div>
            <strong>{speedKph != null ? `${Math.round(speedKph)} km/h${direction < 0 ? ' · ré' : ''}` : '-'}</strong>
            <span>{frame?.phaseLabel || currentPhase?.label || 'Roteiro livre'}</span>
          </div>
        </div>
      </div>

      {plan && (
        <div className="seguradora-story-timeline" role="list" aria-label="Fases do roteiro">
          <div className="seguradora-story-progress" style={{ '--seguradora-story-progress': progress } as React.CSSProperties} aria-hidden="true" />
          {plan.phases.map((phase, index) => (
            <div
              key={`${phase.id}-${index}`}
              role="listitem"
              className={`seguradora-story-phase${index === currentIndex ? ' is-current' : ''}${index < currentIndex ? ' is-done' : ''}`}
            >
              <span className="seguradora-story-dot" aria-hidden="true" />
              <span className="seguradora-story-phase-label">{phase.label}</span>
            </div>
          ))}
        </div>
      )}

      <div className="seguradora-story-foot">
        <div className="seguradora-story-metrics">
          {story.metrics.map((metric) => (
            <div key={metric.label} className="seguradora-story-metric">
              <strong>{metric.value}</strong>
              <span>{metric.label}</span>
            </div>
          ))}
        </div>
        <nav className="seguradora-story-nav" aria-label="Outros roteiros desta história">
          {story.scenarios.map((item) => {
            const active = item.scenarioId === scenarioId && item.outcomeId === outcomeId;
            return (
              <button
                key={`${item.scenarioId}-${item.outcomeId}`}
                type="button"
                className={`seguradora-story-chip${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => onSelect(item.scenarioId, item.outcomeId)}
              >
                {active ? <Play size={12} aria-hidden="true" /> : <ChevronRight size={12} aria-hidden="true" />}
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </section>
  );
}
