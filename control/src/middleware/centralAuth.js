import { createPublicKey } from 'node:crypto';
import jwt from 'jsonwebtoken';

// Short-lived RS256 tokens that Admin Controller obtains from the central sign-in server
// (audience "deployment-maintainer"). Enabled only when both SUPER_ADMIN_JWT_PUBLIC_KEY and
// SUPER_ADMIN_JWT_ISSUER are set.
export const PRODUCT = 'deployment-maintainer';
export const MAX_TOKEN_AGE_SECONDS = 300;
const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Accepts the PEM however the host mangled it: wrapped in quotes, literal \\n instead of newlines, or
// newlines collapsed to spaces. Returns a clean PEM, or the trimmed input when it is not a PEM.
function normalizePem(raw) {
  const text = String(raw ?? '').trim().replace(/^(['"])([\s\S]*)\1$/, '$2').replace(/\\r\\n|\\n|\\r/g, '\n').trim();
  const m = /-----BEGIN ([A-Z ]+)-----([\s\S]*?)-----END \1-----/.exec(text);
  if (!m) return text;
  const body = m[2].replace(/\s+/g, '');
  return `-----BEGIN ${m[1]}-----\n${(body.match(/.{1,64}/g) ?? []).join('\n')}\n-----END ${m[1]}-----\n`;
}

export function loadPublicKey(pem) {
  const value = normalizePem(pem);
  if (!value || !/^-----BEGIN (RSA )?PUBLIC KEY-----\n/.test(value)) return null;
  try {
    const key = createPublicKey(value);
    return key.asymmetricKeyType === 'rsa' && key.asymmetricKeyDetails?.modulusLength >= 2048 ? key : null;
  } catch {
    return null;
  }
}

export function bearerToken(req) {
  return req.get('Authorization')?.match(/^Bearer +([A-Za-z0-9._-]+)$/i)?.[1] ?? null;
}

// True when the token claims to be a central one (RS256 header). Such a token is never retried
// as a cookie session; anything else keeps the existing cookie behaviour.
function looksCentral(token) {
  try {
    const header = JSON.parse(Buffer.from(token.split('.')[0], 'base64url').toString('utf8'));
    return header?.alg === 'RS256';
  } catch {
    return false;
  }
}

// Returns { enabled, handles(req), authenticate(req) }. authenticate resolves
// { status, message } on failure or { auth } on success.
export function createCentralAuth(config) {
  const key = loadPublicKey(config.SUPER_ADMIN_JWT_PUBLIC_KEY);
  const issuer = config.SUPER_ADMIN_JWT_ISSUER?.trim();
  const enabled = Boolean(key && issuer);

  function authenticate(req) {
    let claims;
    try {
      claims = jwt.verify(bearerToken(req), key, {
        algorithms: ['RS256'],
        issuer,
        audience: PRODUCT,
        maxAge: MAX_TOKEN_AGE_SECONDS,
      clockTolerance: 30,
      });
    } catch {
      // Absent, malformed, bad-signature and expired tokens are all unauthenticated.
    }
    const now = Math.floor(Date.now() / 1000);
    if (
      !claims || claims.aud !== PRODUCT ||
      typeof claims.sub !== 'string' || !claims.sub.trim() ||
      !Number.isSafeInteger(claims.iat) || !Number.isSafeInteger(claims.exp) ||
      claims.iat > now + 30 ||
      claims.exp <= claims.iat || claims.exp - claims.iat > MAX_TOKEN_AGE_SECONDS
    ) {
      return { status: 401, message: 'Not authenticated' };
    }
    const action = READ_METHODS.has(req.method) ? 'read' : 'write';
    if (!Array.isArray(claims.permissions) || !claims.permissions.includes(`${PRODUCT}:${action}`)) {
      return { status: 403, message: `Your account does not have the ${PRODUCT}:${action} permission` };
    }
    return { auth: { source: 'central', id: claims.sub, permissions: claims.permissions } };
  }

  return {
    enabled,
    handles(req) {
      const token = enabled ? bearerToken(req) : null;
      return Boolean(token && looksCentral(token));
    },
    authenticate,
  };
}
