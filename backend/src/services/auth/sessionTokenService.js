import crypto from 'crypto';
import { env } from '../../config/env.js';

function signPayload(base64Payload, secret = env.sessionSigningSecret) {
  return crypto.createHmac('sha256', secret).update(base64Payload).digest('base64url');
}

export function createSignedSessionToken(payload, ttlSeconds, secret = env.sessionSigningSecret) {
  const nowSec = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: nowSec,
    exp: nowSec + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = signPayload(encoded, secret);
  return `${encoded}.${sig}`;
}

export function verifySignedSessionToken(token, secret = env.sessionSigningSecret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expected = signPayload(encoded, secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed.exp || Math.floor(Date.now() / 1000) > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function cookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.isProduction ? 'strict' : 'lax',
    path: '/',
    maxAge: maxAgeMs,
  };
}
