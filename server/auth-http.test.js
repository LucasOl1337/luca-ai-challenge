import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import express from 'express';
import { createAuthService } from './auth.js';

test('fluxo HTTP protege API, impede auto-elevacao e libera admin somente para allowlist', async (context) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'luca-auth-http-'));
  const app = express();
  app.use(express.json());
  const auth = createAuthService({
    dataPath: path.join(directory, 'auth.json'),
    adminEmails: ['admin@luca.test'],
  });
  auth.registerRoutes(app);
  app.use('/api', auth.requireUser);
  auth.registerAdminRoutes(app);
  app.get('/api/private', (req, res) => res.json({ ok: true, userId: req.auth.user.id }));
  app.post('/api/admin-only-op', auth.requireAdmin, (_req, res) => res.json({ ok: true }));

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  context.after(() => {
    server.close();
    fs.rmSync(directory, { recursive: true, force: true });
  });
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const unauthorized = await fetch(`${baseUrl}/api/private`);
  assert.equal(unauthorized.status, 401);

  const crossSiteRegister = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://evil.example' },
    body: JSON.stringify({ email: 'evil@example.com', password: 'senha-segura-123' }),
  });
  assert.equal(crossSiteRegister.status, 403);

  const forwardedRegister = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'https://luca-ai.com.br',
      host: 'luca-ai.internal',
      'cf-ray': 'test-ray',
      'x-forwarded-host': 'luca-ai.com.br',
    },
    body: JSON.stringify({ name: 'Proxy', email: 'invalido', password: 'senha-segura-123' }),
  });
  assert.equal(forwardedRegister.status, 400);

  const registered = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Admin', email: 'admin@luca.test', password: 'senha-segura-123' }),
  });
  assert.equal(registered.status, 201);
  assert.equal((await registered.clone().json()).user.role, 'admin');
  const cookie = registered.headers.get('set-cookie').split(';')[0];

  const privateResponse = await fetch(`${baseUrl}/api/private`, { headers: { cookie } });
  assert.equal(privateResponse.status, 200);
  const usersResponse = await fetch(`${baseUrl}/api/admin/users`, { headers: { cookie } });
  assert.equal(usersResponse.status, 200);
  const usersPayload = await usersResponse.json();
  assert.equal(usersPayload.users.length, 1);
  // requestCount/promptCount só sobe em POST /api/luca-ai/persona-team/run: não em GET /api/private.
  assert.equal(usersPayload.users.find((user) => user.email === 'admin@luca.test').requestCount, 0);
  assert.equal(usersPayload.users.find((user) => user.email === 'admin@luca.test').promptCount ?? 0, 0);

  // Cria segunda conta e admin entra nela (suporte).
  const second = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Cliente', email: 'cliente@luca.test', password: 'senha-segura-456' }),
  });
  assert.equal(second.status, 201);
  const clientId = (await second.json()).user.id;

  const enter = await fetch(`${baseUrl}/api/admin/users/${clientId}/impersonate`, {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/json' },
    body: '{}',
  });
  assert.equal(enter.status, 200);
  const enterBody = await enter.json();
  assert.equal(enterBody.user.email, 'cliente@luca.test');
  assert.equal(enterBody.impersonation.active, true);
  const supportCookie = enter.headers.get('set-cookie').split(';')[0];

  const supportSession = await fetch(`${baseUrl}/api/auth/session`, { headers: { cookie: supportCookie } });
  const supportPayload = await supportSession.json();
  assert.equal(supportPayload.user.email, 'cliente@luca.test');
  assert.equal(supportPayload.impersonation.actor.email, 'admin@luca.test');

  // Conta de usuário não acessa admin enquanto em suporte.
  const adminWhileSupport = await fetch(`${baseUrl}/api/admin/users`, { headers: { cookie: supportCookie } });
  assert.equal(adminWhileSupport.status, 403);

  const stop = await fetch(`${baseUrl}/api/auth/stop-impersonation`, {
    method: 'POST',
    headers: { cookie: supportCookie, 'content-type': 'application/json' },
    body: '{}',
  });
  assert.equal(stop.status, 200);
  const adminCookie = stop.headers.get('set-cookie').split(';')[0];
  const back = await fetch(`${baseUrl}/api/auth/session`, { headers: { cookie: adminCookie } });
  const backPayload = await back.json();
  assert.equal(backPayload.user.email, 'admin@luca.test');
  assert.equal(backPayload.impersonation, null);

  const logout = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST', headers: { cookie: adminCookie, 'content-type': 'application/json' }, body: '{}' });
  assert.equal(logout.status, 200);
});

test('sem LUCA_ADMIN_EMAILS, primeira conta nao recebe papel admin e e recusada em rotas administrativas', async (context) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'luca-no-autoadmin-'));
  const app = express();
  app.use(express.json());
  const auth = createAuthService({ dataPath: path.join(directory, 'auth.json') });
  auth.registerRoutes(app);
  app.use('/api', auth.requireUser);
  auth.registerAdminRoutes(app);

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  context.after(() => {
    server.close();
    fs.rmSync(directory, { recursive: true, force: true });
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const first = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Primeiro', email: 'primeiro@luca.test', password: 'senha-segura-123' }),
  });
  assert.equal(first.status, 201);
  const firstBody = await first.json();
  assert.equal(firstBody.user.role, 'user');
  const cookie = first.headers.get('set-cookie').split(';')[0];

  const adminUsers = await fetch(`${baseUrl}/api/admin/users`, { headers: { cookie } });
  assert.equal(adminUsers.status, 403);
  assert.equal((await adminUsers.json()).error, 'admin_required');
});

test('allowPublicRegister=false bloqueia auto-cadastro sem impedir login de conta existente', async (context) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'luca-closed-reg-'));
  const app = express();
  app.use(express.json());
  const auth = createAuthService({
    dataPath: path.join(directory, 'auth.json'),
    allowPublicRegister: false,
  });
  auth.store.register({ name: 'Titular', email: 'titular@luca.test', password: 'senha-segura-123' });
  auth.registerRoutes(app);

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  context.after(() => {
    server.close();
    fs.rmSync(directory, { recursive: true, force: true });
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const reg = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Visitante', email: 'visitante@luca.test', password: 'senha-segura-123' }),
  });
  assert.equal(reg.status, 403);
  assert.equal((await reg.json()).error, 'registration_disabled');

  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'titular@luca.test', password: 'senha-segura-123' }),
  });
  assert.equal(login.status, 200);
});

test('modo painel pessoal tailnet abre sem senha extra para identidade autorizada e bloqueia fora do tailnet', async (context) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'luca-tailnet-personal-'));
  const app = express();
  app.use(express.json());
  const auth = createAuthService({
    dataPath: path.join(directory, 'auth.json'),
    adminEmails: ['owner@tailnet.test'],
    tailnetPersonalMode: true,
    tailnetAllowedLogins: ['owner@tailnet.test'],
  });
  auth.registerRoutes(app);
  app.use('/api', auth.requireUser);
  auth.registerAdminRoutes(app);
  app.get('/api/private', (req, res) => res.json({ ok: true, user: req.auth.user.email, role: req.auth.user.role }));

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  context.after(() => {
    server.close();
    fs.rmSync(directory, { recursive: true, force: true });
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  // Sem identidade Tailscale (mesmo forjando X-Forwarded-For na faixa CGNAT): bloqueado.
  const spoofedIp = await fetch(`${baseUrl}/api/private`, {
    headers: { 'x-forwarded-for': '100.64.0.10' },
  });
  assert.equal(spoofedIp.status, 403);
  assert.equal((await spoofedIp.json()).error, 'tailnet_access_required');

  // Com cabeçalho de borda publica (Cloudflare): bloqueado mesmo com Tailscale-User-Login.
  const publicEdge = await fetch(`${baseUrl}/api/private`, {
    headers: { 'tailscale-user-login': 'owner@tailnet.test', 'cf-ray': 'public-ray-1' },
  });
  assert.equal(publicEdge.status, 403);

  // Login por senha nao e aceito como alternativa publica ao tailnet.
  const loginAttempt = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'owner@tailnet.test', password: 'senha-segura-123' }),
  });
  assert.equal(loginAttempt.status, 403);
  assert.equal((await loginAttempt.json()).error, 'tailnet_access_required');

  // Identidade nao autorizada: bloqueada.
  const wrongUser = await fetch(`${baseUrl}/api/private`, {
    headers: { 'tailscale-user-login': 'intruso@tailnet.test' },
  });
  assert.equal(wrongUser.status, 403);

  // Dispositivo autorizado do nosso tailnet via tailscale serve local: abre direto SEM senha web extra.
  const sessionRes = await fetch(`${baseUrl}/api/auth/session`, {
    headers: { 'tailscale-user-login': 'owner@tailnet.test', 'tailscale-user-name': 'Titular' },
  });
  assert.equal(sessionRes.status, 200);
  const sessionBody = await sessionRes.json();
  assert.equal(sessionBody.user.email, 'owner@tailnet.test');
  assert.equal(sessionBody.user.role, 'admin');
  assert.equal(sessionBody.authMethod, 'tailnet');

  const privateRes = await fetch(`${baseUrl}/api/private`, {
    headers: { 'tailscale-user-login': 'owner@tailnet.test' },
  });
  assert.equal(privateRes.status, 200);
  assert.equal((await privateRes.json()).role, 'admin');

  const adminRes = await fetch(`${baseUrl}/api/admin/users`, {
    headers: { 'tailscale-user-login': 'owner@tailnet.test' },
  });
  assert.equal(adminRes.status, 200);
});

test('modo painel pessoal tailnet falha fechado (503) quando allowlist esta vazia', async (context) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'luca-tailnet-empty-'));
  const app = express();
  app.use(express.json());
  const auth = createAuthService({
    dataPath: path.join(directory, 'auth.json'),
    tailnetPersonalMode: true,
    tailnetAllowedLogins: [],
  });
  auth.registerRoutes(app);
  app.use('/api', auth.requireUser);
  app.get('/api/private', (_req, res) => res.json({ ok: true }));

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  context.after(() => {
    server.close();
    fs.rmSync(directory, { recursive: true, force: true });
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const res = await fetch(`${baseUrl}/api/private`, {
    headers: { 'tailscale-user-login': 'owner@tailnet.test' },
  });
  assert.equal(res.status, 503);
  assert.equal((await res.json()).error, 'tailnet_allowlist_not_configured');
});
