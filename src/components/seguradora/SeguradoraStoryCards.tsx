import { ArrowRight } from 'lucide-react';
import { useAppLocation } from '@/hooks/useAppLocation';
import { SEGURADORA_USER_STORIES } from '@/lib/seguradora-stories';
import '@/seguradora-story-cards.css';

/**
 * Vitrine das user stories no welcome da página SEGURADORA: três problemas reais
 * da seguradora, cada um abrindo o simulador ao vivo no roteiro que prova.
 */
export default function SeguradoraStoryCards() {
  const { navigate } = useAppLocation();

  return (
    <section className="seguradora-stories" aria-labelledby="seguradora-stories-title">
      <header className="seguradora-stories-head">
        <p className="seguradora-stories-eyebrow">O que o LUCA resolve</p>
        <h2 id="seguradora-stories-title">Três problemas da seguradora, resolvidos ao vivo.</h2>
        <p>Cada história abre o simulador no roteiro real, com a telemetria correndo junto, não um vídeo.</p>
      </header>
      <div className="seguradora-stories-grid">
        {SEGURADORA_USER_STORIES.map((story) => (
          <article key={story.id} className="seguradora-story-card" data-story={story.id}>
            <figure className="seguradora-story-card-media" aria-hidden="true">
              <img src={story.image} alt="" loading="lazy" />
            </figure>
            <div className="seguradora-story-card-body">
              <span className="seguradora-story-card-kicker">{story.kicker}</span>
              <h3>{story.title}</h3>
              <p>{story.solution}</p>
              <div className="seguradora-story-card-foot">
                <span className="seguradora-story-card-product">{story.product}</span>
                <button
                  type="button"
                  className="seguradora-story-card-cta"
                  onClick={() => navigate({
                    page: 'seguradora',
                    aba: 'telemetria',
                    fonte: '',
                    cenario: story.lead.scenarioId,
                    desfecho: story.lead.outcomeId,
                  }, 'push')}
                >
                  Ver ao vivo <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
