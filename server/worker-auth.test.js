import assert from 'node:assert/strict';
import module from 'node:module';
import test from 'node:test';

import { authorizeWorkerApiRequest, corsHeadersForRequest } from '../worker/src/auth.js';

// Permite importar worker/src/index.js diretamente no Node.js com um duble sintetico de cloudflare:workers.
const hooks = module.registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'cloudflare:workers') {
      return { shortCircuit: true, url: 'cloudflare-workers-mock://stub' };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === 'cloudflare-workers-mock://stub') {
      return {
        shortCircuit: true,
        format: 'module',
        source: 'export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }',
      };
    }
    return nextLoad(url, context);
  },
});

const { default: worker } = await import('../worker/src/index.js');

function syntheticEnv(overrides = {}) {
  const goals = [];
  const runtimeStub = {
    async getState() {
      return { ok: true, mode: 'cloud', agents: [], goals };
    },
    async listGoals() {
      return goals;
    },
    async createGoal(body) {
      const created = { id: 'goal-1', title: String(body?.title || 'Meta'), status: 'queued' };
      goals.push(created);
      return created;
    },
    async resetState() {
      return { ok: true, reset: true };
    },
    async heartbeat(action) {
      return { ok: true, action };
    },
    async listEvents() {
      return [];
    },
  };
  return {
    LUCA_RUNTIME: {
      idFromName: (name) => name,
      get: () => runtimeStub,
      getByName: () => runtimeStub,
    },
    ASSETS: {
      fetch: async () => new Response('<html>public spa</html>', { status: 200 }),
    },
    ...overrides,
  };
}

const VALID_TOKEN = 'synthetic-worker-service-token-0123456789abcdef';

test('worker /api/health segue publico e nao expoe estado de segredos', async () => {
  const env = syntheticEnv({ GLM_API_KEY: 'dummy-unused-key' });
  const res = await worker.fetch(new Request('https://app.luca-ai.test/api/health'), env, {});
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.service, 'luca-ai-cloud');
  assert.equal('hasGlmKey' in body, false);
  assert.equal(res.headers.get('access-control-allow-origin'), null);
});

test('worker falha fechado (503) em rotas privadas quando LUCA_WORKER_API_TOKEN falta ou e curto', async () => {
  for (const token of ['', 'curto-demais']) {
    const env = syntheticEnv({ LUCA_WORKER_API_TOKEN: token });
    for (const [method, pathname] of [
      ['GET', '/api/state'],
      ['GET', '/api/goals'],
      ['GET', '/api/events'],
      ['POST', '/api/goals'],
      ['POST', '/api/mission/activate'],
      ['POST', '/api/mission/reset'],
      ['POST', '/api/heartbeat/start'],
    ]) {
      const req = new Request(`https://app.luca-ai.test${pathname}`, {
        method,
        headers: { 'content-type': 'application/json', authorization: `Bearer ${VALID_TOKEN}` },
        body: method === 'POST' ? '{}' : undefined,
      });
      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 503, `${method} ${pathname} deve falhar fechado sem token configurado`);
      assert.equal((await res.json()).error, 'worker_auth_not_configured');
    }
  }
});

test('worker recusa (401) chamadas anonimas ou com token invalido e libera servico autenticado', async () => {
  const env = syntheticEnv({
    LUCA_WORKER_API_TOKEN: VALID_TOKEN,
    LUCA_WORKER_ALLOWED_ORIGINS: 'https://luca-ai.com.br',
  });

  const anonState = await worker.fetch(new Request('https://app.luca-ai.test/api/state'), env, {});
  assert.equal(anonState.status, 401);
  assert.equal(anonState.headers.get('www-authenticate'), 'Bearer');
  assert.equal((await anonState.json()).error, 'unauthorized');

  const wrongToken = await worker.fetch(
    new Request('https://app.luca-ai.test/api/mission/reset', {
      method: 'POST',
      headers: { authorization: 'Bearer wrong-token-value-0000000000000000000000' },
    }),
    env,
    {},
  );
  assert.equal(wrongToken.status, 401);

  const okState = await worker.fetch(
    new Request('https://app.luca-ai.test/api/state', {
      headers: {
        authorization: `Bearer ${VALID_TOKEN}`,
        origin: 'https://luca-ai.com.br',
      },
    }),
    env,
    {},
  );
  assert.equal(okState.status, 200);
  assert.equal(okState.headers.get('access-control-allow-origin'), 'https://luca-ai.com.br');
  assert.equal(okState.headers.get('vary'), 'Origin');

  const okGoal = await worker.fetch(
    new Request('https://app.luca-ai.test/api/goals', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${VALID_TOKEN}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ title: 'Meta autorizada' }),
    }),
    env,
    {},
  );
  assert.equal(okGoal.status, 201);
});

test('CORS do worker nao emite wildcard e espelha apenas origens explicitamente autorizadas', async () => {
  const env = { LUCA_WORKER_ALLOWED_ORIGINS: 'https://luca-ai.com.br' };
  const evilHeaders = corsHeadersForRequest(new Request('https://app.luca-ai.test/api/state', {
    headers: { origin: 'https://evil.example' },
  }), env);
  assert.equal(evilHeaders['Access-Control-Allow-Origin'], undefined);

  const okHeaders = corsHeadersForRequest(new Request('https://app.luca-ai.test/api/state', {
    headers: { origin: 'https://luca-ai.com.br' },
  }), env);
  assert.equal(okHeaders['Access-Control-Allow-Origin'], 'https://luca-ai.com.br');
  assert.equal(okHeaders.Vary, 'Origin');

  const authOk = await authorizeWorkerApiRequest(
    new Request('https://app.luca-ai.test/api/state', {
      headers: { authorization: `Bearer ${VALID_TOKEN}` },
    }),
    { LUCA_WORKER_API_TOKEN: VALID_TOKEN },
  );
  assert.equal(authOk.ok, true);
});

test.after(() => {
  hooks.deregister();
});
