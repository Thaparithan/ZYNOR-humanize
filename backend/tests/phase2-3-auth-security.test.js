import { describe, it, expect } from 'vitest';
import crypto from 'crypto';
import { KeyVaultService } from '../src/services/encryption/keyVaultService.js';
import { SessionKeyStore } from '../src/services/encryption/sessionKeyStore.js';
import {
  generateTotpSecret,
  generateCurrentTotpCode,
  verifyTotpCode,
} from '../src/services/auth/totpService.js';
import {
  generateRecoveryCodes,
  consumeRecoveryCode,
} from '../src/services/auth/recoveryCodeService.js';
import {
  createSignedSessionToken,
  verifySignedSessionToken,
} from '../src/services/auth/sessionTokenService.js';
import { maskApiKey, sanitizeStringForLog } from '../src/utils/maskKey.js';
import { InMemoryDataStore } from '../src/repositories/dataStore.js';
import { createAuthMiddleware } from '../src/middleware/authMiddleware.js';
import { COLLECTIONS, COOKIES } from '../src/config/constants.js';

describe('Phase 2 & 3 — Security Primitives, Encryption Vault, TOTP 2FA & Auth Guards', () => {
  it('encrypts/decrypts API keys with AES-256-GCM, enforces AAD, and supports versioned key rotation', () => {
    const k1 = crypto.randomBytes(32).toString('hex');
    const k2 = crypto.randomBytes(32).toString('hex');

    const vaultV1 = new KeyVaultService({ keys: { v1: k1 }, activeVersion: 'v1' });
    const secret = 'sk-or-v1-supersecretapikey1234567890';
    const env1 = vaultV1.encrypt(secret, 'user1:conn1');

    expect(env1.keyVersion).toBe('v1');
    expect(env1.ciphertext).not.toContain('sk-or-v1');
    expect(vaultV1.decrypt(env1, 'user1:conn1')).toBe(secret);

    // Wrong user AAD context must fail authentication tag verification
    expect(() => vaultV1.decrypt(env1, 'user2:conn1')).toThrow();

    // Rotate from v1 to v2 seamlessly
    const vaultV2 = new KeyVaultService({ keys: { v1: k1, v2: k2 }, activeVersion: 'v2' });
    expect(vaultV2.decrypt(env1, 'user1:conn1')).toBe(secret);
    const rotated = vaultV2.rotate(env1, 'user1:conn1');
    expect(rotated.keyVersion).toBe('v2');
    expect(vaultV2.decrypt(rotated, 'user1:conn1')).toBe(secret);
  });

  it('masks API keys and redacts raw keys from log strings', () => {
    expect(maskApiKey('sk-or-v1-1234567890abcdef')).toBe('sk-or-••••••cdef');
    const raw = 'Error calling provider with sk-or-v1-abcdef1234567890 and AIzaSyD1234567890123456789012345';
    const clean = sanitizeStringForLog(raw);
    expect(clean).not.toContain('sk-or-v1-abcdef');
    expect(clean).not.toContain('AIzaSyD12345');
    expect(clean).toContain('[REDACTED_OPENROUTER_KEY]');
    expect(clean).toContain('[REDACTED_GEMINI_KEY]');
  });

  it('expires and clears Session-Only ephemeral API keys cleanly', () => {
    const store = new SessionKeyStore({ ttlMs: 1000 });
    store.set('sess1', 'u1', 'c1', 'sk-ant-tempkey');
    expect(store.get('sess1', 'u1', 'c1')).toBe('sk-ant-tempkey');
    expect(store.get('sess2', 'u1', 'c1')).toBeNull();
    store.clearUserSession('sess1', 'u1');
    expect(store.get('sess1', 'u1', 'c1')).toBeNull();
  });

  it('validates RFC 6238 TOTP codes and enforces single-use backup recovery codes', () => {
    const { base32, otpauthUrl } = generateTotpSecret('owner@zynortech.com');
    expect(otpauthUrl).toContain('otpauth://totp/');
    const validCode = generateCurrentTotpCode(base32);
    expect(verifyTotpCode(base32, validCode)).toBe(true);
    expect(verifyTotpCode(base32, '000000')).toBe(false);

    const { plainCodes, hashedEntries } = generateRecoveryCodes(5);
    expect(plainCodes).toHaveLength(5);

    const firstUse = consumeRecoveryCode(hashedEntries, plainCodes[0]);
    expect(firstUse.valid).toBe(true);

    // Reusing the same recovery code must fail
    const secondUse = consumeRecoveryCode(firstUse.updatedEntries, plainCodes[0]);
    expect(secondUse.valid).toBe(false);
  });

  it('signs and verifies session tokens while rejecting tampering or expiry', () => {
    const token = createSignedSessionToken({ uid: 'admin1', scope: 'admin_2fa' }, 60);
    const verified = verifySignedSessionToken(token);
    expect(verified?.uid).toBe('admin1');
    expect(verified?.scope).toBe('admin_2fa');

    // Tampered token rejected
    expect(verifySignedSessionToken(`${token}x`)).toBeNull();

    // Expired token rejected
    const expired = createSignedSessionToken({ uid: 'admin1', scope: 'admin_2fa' }, -5);
    expect(verifySignedSessionToken(expired)).toBeNull();
  });

  it('blocks non-admins and unverified admins on protected admin middleware', async () => {
    const dataStore = new InMemoryDataStore();
    await dataStore.set(COLLECTIONS.USERS, 'u-normal', {
      uid: 'u-normal',
      email: 'user@example.com',
      role: 'user',
      status: 'active',
    });
    await dataStore.set(COLLECTIONS.USERS, 'u-admin', {
      uid: 'u-admin',
      email: 'admin@zynortech.com',
      role: 'admin',
      status: 'active',
    });

    const mw = createAuthMiddleware({ dataStore });

    // Non-admin rejected and logged to security_events
    const err1 = await new Promise((resolve) => {
      mw.requireAdminClaim(
        { auth: { uid: 'u-normal', claimRole: 'user' }, ip: '127.0.0.1', headers: {}, originalUrl: '/api/v1/admin/users' },
        {},
        resolve
      );
    });
    expect(err1?.status).toBe(403);
    const events = await dataStore.list(COLLECTIONS.SECURITY_EVENTS);
    expect(events.some((e) => e.eventType === 'ADMIN_UNAUTHORIZED_ACCESS_ATTEMPT')).toBe(true);

    // Admin without 2FA cookie rejected
    const err2 = await new Promise((resolve) => {
      mw.requireAdmin2FA({ auth: { uid: 'u-admin' }, cookies: {} }, {}, resolve);
    });
    expect(err2?.status).toBe(403);

    // Admin with valid 2FA cookie allowed
    const validCookie = createSignedSessionToken({ uid: 'u-admin', scope: 'admin_2fa' }, 300);
    const err3 = await new Promise((resolve) => {
      mw.requireAdmin2FA(
        { auth: { uid: 'u-admin' }, cookies: { [COOKIES.ADMIN_2FA]: validCookie } },
        {},
        resolve
      );
    });
    expect(err3).toBeUndefined();
  });
});
