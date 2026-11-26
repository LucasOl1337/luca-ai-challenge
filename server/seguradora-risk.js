import { normalizeSeguradoraTelemetry } from '../shared/seguradora-telemetry.js';
import { assessSeguradoraRisk } from '../shared/seguradora-risk.js';

export function registerSeguradoraRiskRoutes(app, history, source) {
  app.get('/api/seguradora/risk', (req, res) => {
    res.json({ ok: true, assessments: history.listAssessments(req.auth.user.id, String(req.query.trator || '001'), req.query.fonte === 'simulacao' ? 'simulation' : 'firebase') });
  });
  app.post('/api/seguradora/risk', async (req, res) => {
    try {
      const { sourceKind, raw, context } = req.body || {};
      if (!['simulation', 'firebase'].includes(sourceKind) || !context || typeof context !== 'object' || Array.isArray(context)) return res.status(400).json({ error: 'seguradora_risk_invalid_input' });
      let snapshot;
      if (sourceKind === 'firebase') {
        // The browser cannot submit physical readings or freshness claims.
        snapshot = await source.read();
      } else {
        snapshot = normalizeSeguradoraTelemetry(raw);
        snapshot.source = { kind: 'simulation', provider: 'Simulação declarada pelo navegador', path: 'simulation://seguradora' };
        snapshot.freshness = 'fresh';
        snapshot.connection.state = 'live';
      }
      const declared = { operation: context.operation, region: context.region, incidents: context.incidents };
      const assessment = assessSeguradoraRisk(snapshot, declared);
      if (assessment.score === null) return res.status(422).json({ error: 'seguradora_risk_incomplete', message: `Avaliação indisponível: ${assessment.missing.join(', ')}`, assessment });
      const evidence = history.saveAssessment(req.auth.user.id, { snapshot, assessment, coverage: 'pending_no_policy', contextOrigin: 'user_declared' });
      res.status(201).json({ ok: true, evidence });
    } catch (error) {
      const invalid = String(error.message).startsWith('seguradora_telemetry_invalid') || String(error.message).startsWith('seguradora_telemetry_empty');
      res.status(invalid ? 400 : 503).json({ error: 'seguradora_risk_unavailable', message: 'Não foi possível registrar a avaliação. Confira a telemetria e tente novamente.' });
    }
  });
}
