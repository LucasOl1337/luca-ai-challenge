import { useRef } from 'react';
import { Activity, ArrowRight, ArrowUpRight, CarFront, ChartColumn, Wheat, X } from 'lucide-react';
import { useAppLocation } from '@/hooks/useAppLocation';
import { SEGURADORA_EXAMPLE_CASES } from '@/lib/seguradora-cases';
import SeguradoraBrazilMap from './SeguradoraBrazilMap';
import SeguradoraStoryCards from './SeguradoraStoryCards';
import '@/seguradora-welcome.css';

const AREAS = [
  { aba: 'telemetria', icon: Activity, title: 'Telemetria', description: 'Sinais do equipamento e cenários de risco para apoiar a prevenção em tempo real.', detail: 'Sinais em tempo real' },
  { aba: 'casos', icon: Wheat, title: 'Casos agrícolas', description: 'Evidências e ocorrências analisadas com os agentes para reduzir perdas e custos.', detail: `${SEGURADORA_EXAMPLE_CASES.length} cenários de exemplo` },
  { aba: 'safra', icon: ChartColumn, title: 'Safra', description: 'Compare jornadas, alertas e episódios para decidir o que mudar na próxima safra.', detail: 'Desempenho da frota' },
  { aba: 'veiculos', icon: CarFront, title: 'Veículos', description: 'Cadastre caminhões e tratores da conta e escolha qual modelo 3D roda no simulador.', detail: 'Cadastro e modelo 3D' },
];

const MISSIONS = [
  { icon: Activity, title: 'Prevenir em tempo real', description: 'Sinais do equipamento e cenários de risco apoiam a ação antes que o dano aconteça.' },
  { icon: Wheat, title: 'Aprender com cada caso', description: 'Evidências viram decisões melhores e custos menores ao longo das safras.' },
];

export default function SeguradoraWelcome() {
  const { navigate } = useAppLocation();
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <section className="seguradora-welcome" aria-labelledby="seguradora-welcome-title">
      <div className="seguradora-welcome-inner">
        <header className="seguradora-welcome-brand">
          <span className="seguradora-welcome-wordmark"><Wheat aria-hidden="true" />SEGURADORA<span>Agrícola</span></span>
        </header>

        <div className="seguradora-welcome-stage">
          <div className="seguradora-welcome-copy">
            <p className="seguradora-welcome-eyebrow">Telemetria · Casos agrícolas · Safra</p>
            <h1 id="seguradora-welcome-title">Antecipar riscos.<br /><span>Proteger o agro.</span></h1>
            <p className="seguradora-welcome-lead">Sinais do campo orientam a prevenção em tempo real. Cada caso reúne inteligência para reduzir perdas e custos ao longo das safras.</p>
            <div className="seguradora-welcome-actions">
              <button className="seguradora-welcome-proceed" type="button" onClick={() => dialogRef.current?.showModal()} aria-haspopup="dialog">
                Prosseguir <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
          <SeguradoraBrazilMap />
        </div>

        <section className="seguradora-welcome-objectives" aria-label="Prevenção e inteligência agrícola">
          {MISSIONS.map(({ icon: Icon, title, description }) => (
            <article key={title}>
              <h2><Icon size={18} aria-hidden="true" />{title}</h2>
              <p>{description}</p>
            </article>
          ))}
        </section>
      </div>

      <SeguradoraStoryCards />

      <dialog className="seguradora-entry-dialog" ref={dialogRef} aria-labelledby="seguradora-entry-title" aria-describedby="seguradora-entry-description" onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}>
        <div className="seguradora-entry-content">
          <button type="button" className="seguradora-entry-close" aria-label="Fechar escolha de área" onClick={() => dialogRef.current?.close()}><X size={20} /></button>
          <h2 id="seguradora-entry-title">Por onde começar?</h2>
          <p id="seguradora-entry-description">Acompanhe o campo, analise um caso ou compare o desempenho da frota.</p>
          <div className="seguradora-entry-options">
            {AREAS.map(({ aba, icon: Icon, title, description, detail }) => (
              <a href={`/seguradora?aba=${aba}`} key={aba} className="seguradora-entry-option" onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                dialogRef.current?.close();
                navigate({ page: 'seguradora', aba, fonte: '', caso: '', produto: '', gravidade: '', busca: '' });
              }}>
                <Icon size={24} aria-hidden="true" />
                <h3>{title}</h3><p>{description}</p>
                <div className="seguradora-entry-option-bottom"><span>{detail}</span><ArrowUpRight size={18} aria-hidden="true" /></div>
              </a>
            ))}
          </div>
        </div>
      </dialog>
    </section>
  );
}
