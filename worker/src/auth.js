const MIN_WORKER_TOKEN_LENGTH = 32;

function parseAllowedOrigins(raw = '') {
  return new Set(
    String(raw || '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  );
}

export function corsHeadersForRequest(request, env = {}) {
  const headers = {
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };
  const requestOrigin = String(request?.headers?.get?.('origin') || '').trim();
  if (!requestOrigin) return headers;
  const allowed = parseAllowedOrigins(env?.LUCA_WORKER_ALLOWED_ORIGINS);
  if (allowed.has(requestOrigin)) {
    headers['Access-Control-Allow-Origin'] = requestOrigin;
  }
  return headers;
}

async function sha256Bytes(value) {
  const encoded = new TextEncoder().encode(String(value || ''));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  return new Uint8Array(digest);
}

async function constantTimeEqual(left, right) {
  const [a, b] = await Promise.all([sha256Bytes(left), sha256Bytes(right)]);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export async function authorizeWorkerApiRequest(request, env = {}) {
  const configuredToken = String(env?.LUCA_WORKER_API_TOKEN || '').trim();
  if (configuredToken.length < MIN_WORKER_TOKEN_LENGTH) {
    return {
      ok: false,
      status: 503,
      error: 'worker_auth_not_configured',
    };
  }
  const authorization = String(request?.headers?.get?.('authorization') || '').trim();
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match || !match[1]) {
    return {
      ok: false,
      status: 401,
      error: 'unauthorized',
    };
  }
  const matched = await constantTimeEqual(match[1].trim(), configuredToken);
  if (!matched) {
    return {
      ok: false,
      status: 401,
      error: 'unauthorized',
    };
  }
  return {
    ok: true,
    principal: 'service',
  };
}
