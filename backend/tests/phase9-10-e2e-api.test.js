import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { InMemoryDataStore } from '../src/repositories/dataStore.js';
import { AdapterRegistry } from '../src/services/providers/adapterRegistry.js';
import { BaseProviderAdapter } from '../src/adapters/base/BaseProviderAdapter.js';
import { generateTotpSecret, generateCurrentTotpCode } from '../src/services/auth/totpService.js';
import { generateRecoveryCodes } from '../src/services/auth/recoveryCodeService.js';
import { COLLECTIONS, USER_MESSAGES } from '../src/config/constants.js';

class SimpleOkAdapter extends BaseProviderAdapter {
  constructor(id) {
    super(id);
  }
  async validateConnection() {
    return { valid: true, message: 'OK' };
  }
  async listModels() {
    return [
      {
        id: 'meta-llama/llama-3.3-70b-instruct:free',
        provider: this.providerId,
        name: 'Llama 3.3 Free',
        isFree: true,
        contextLength: 131072,
      },
    ];
  }
  async humanize() {
    return { text: 'Natural humanized text.' };
  }
  normalizeResponse(r) {
    return { text: r.text, finishReason: 'stop', providerRequestId: 'ok1', rateLimitRemaining: null };
  }
  extractUsage() {
    return { inputTokens: 60, outputTokens: 45, totalTokens: 105, usageReliable: true };
  }
  extractPricing(_r, _u, m) {
    return { estimatedCostUsd: m?.isFree ? 0 : null, pricingSource: 'free' };
  }
}

describe('Phase 9 & 10 — Usage Attribution, Document Isolation, Admin 2FA E2E & Account Purge', () => {
  async function setupE2E() {
    const dataStore = new InMemoryDataStore();
    const adapterRegistry = new AdapterRegistry({
      openrouter: new SimpleOkAdapter('openrouter'),
      gemini: new SimpleOkAdapter('gemini'),
      anthropic: new SimpleOkAdapter('anthropic'),
    });

    const tokenVerifier = async (token) => {
      if (token === 'user-a') return { uid: 'uA', email: 'a@example.com', email_verified: true, role: 'user' };
      if (token === 'user-b') return { uid: 'uB', email: 'b@example.com', email_verified: true, role: 'user' };
      if (token === 'admin-owner') {
        return { uid: 'admin1', email: 'owner@zynortech.com', email_verified: true, role: 'admin' };
      }
      throw new Error('Unauthorized');
    };

    const { app, services } = createApp({
      dataStore,
      adapterRegistry,
      tokenVerifier,
      sleepFn: async () => {},
    });

    // Provision Owner Admin with mandatory TOTP 2FA (just like scripts/bootstrap-admin.js)
    const { base32 } = generateTotpSecret('owner@zynortech.com');
    const { plainCodes, hashedEntries } = generateRecoveryCodes(5);
    await dataStore.set(COLLECTIONS.USERS, 'admin1', {
      uid: 'admin1',
      email: 'owner@zynortech.com',
      fullName: 'ZYNOR Owner',
      role: 'admin',
      status: 'active',
      emailVerified: true,
      createdAt: new Date().toISOString(),
    });
    await dataStore.set(COLLECTIONS.USER_SECURITY, 'admin1', {
      uid: 'admin1',
      totpEnabled: true,
      totpSecretEncrypted: services.keyVault.encrypt(base32, 'admin1:totp'),
      recoveryCodeHashes: hashedEntries,
      failedAttempts: 0,
      lockoutUntil: null,
    });

    return { app, services, dataStore, adminSecret: base32, adminRecoveryCodes: plainCodes };
  }

  it('tracks accurate usage attribution, enforces document user isolation, and purges data on account delete', async () => {
    const { app, dataStore } = await setupE2E();

    // User A registers, adds a key, runs humanization, and saves a document
    await request(app)
      .post('/api/v1/auth/register-profile')
      .set('Authorization', 'Bearer user-a')
      .send({ fullName: 'Alice', acceptedTerms: true })
      .expect(201);

    const keyRes = await request(app)
      .post('/api/v1/api-keys')
      .set('Authorization', 'Bearer user-a')
      .send({
        provider: 'openrouter',
        nickname: 'Alice OR Key',
        apiKey: 'sk-or-v1-alice-secret-9999999',
        selectedModel: 'meta-llama/llama-3.3-70b-instruct:free',
      })
      .expect(201);

    await request(app)
      .post('/api/v1/humanize')
      .set('Authorization', 'Bearer user-a')
      .send({ text: 'Alice original draft text.' })
      .expect(200);

    // Usage monitor verifies token totals, free daily request counter, and honest quota message
    const usageRes = await request(app)
      .get('/api/v1/usage?period=weekly')
      .set('Authorization', 'Bearer user-a')
      .expect(200);
    expect(usageRes.body.summary.inputTokens).toBe(60);
    expect(usageRes.body.summary.outputTokens).toBe(45);
    expect(usageRes.body.summary.totalTokens).toBe(105);
    expect(usageRes.body.summary.freeRequestsToday).toBe(1);
    expect(usageRes.body.summary.quotaStatusNote).toBe(USER_MESSAGES.QUOTA_UNAVAILABLE);
    expect(usageRes.body.byConnection[0].connectionNickname).toBe('Alice OR Key');

    // Document CRUD & cross-tenant isolation
    const docRes = await request(app)
      .post('/api/v1/documents')
      .set('Authorization', 'Bearer user-a')
      .send({
        title: 'Alice Private Essay',
        originalText: 'Original essay',
        humanizedText: 'Natural humanized essay',
        style: 'Academic',
        provider: 'openrouter',
        model: 'meta-llama/llama-3.3-70b-instruct:free',
        connectionId: keyRes.body.connection.id,
      })
      .expect(201);

    const docId = docRes.body.document.id;

    // User B MUST NOT see, edit, or delete User A's document or API key
    await request(app)
      .post('/api/v1/auth/register-profile')
      .set('Authorization', 'Bearer user-b')
      .send({ fullName: 'Bob', acceptedTerms: true })
      .expect(201);

    const bobDocs = await request(app)
      .get('/api/v1/documents')
      .set('Authorization', 'Bearer user-b')
      .expect(200);
    expect(bobDocs.body.documents).toHaveLength(0);

    await request(app)
      .patch(`/api/v1/documents/${docId}`)
      .set('Authorization', 'Bearer user-b')
      .send({ title: 'Hacked' })
      .expect(404);

    await request(app)
      .delete(`/api/v1/api-keys/${keyRes.body.connection.id}`)
      .set('Authorization', 'Bearer user-b')
      .expect(404);

    // User A deletes account -> profile, documents, and encrypted key vault secrets purged
    await request(app)
      .delete('/api/v1/user/account')
      .set('Authorization', 'Bearer user-a')
      .expect(200);

    expect(await dataStore.get(COLLECTIONS.USERS, 'uA')).toBeNull();
    expect(await dataStore.get(COLLECTIONS.API_CONNECTION_SECRETS, keyRes.body.connection.id)).toBeNull();
    expect(await dataStore.get(COLLECTIONS.DOCUMENTS, docId)).toBeNull();
  });

  it('enforces mandatory Admin 2FA, broadcasts announcements, suspends users, and never exposes raw keys to admin', async () => {
    const { app, adminSecret } = await setupE2E();
    const agent = request.agent(app);

    // Create normal user with an API key
    await request(app)
      .post('/api/v1/auth/register-profile')
      .set('Authorization', 'Bearer user-a')
      .send({ fullName: 'Alice', acceptedTerms: true })
      .expect(201);

    await request(app)
      .post('/api/v1/api-keys')
      .set('Authorization', 'Bearer user-a')
      .send({
        provider: 'openrouter',
        nickname: 'Secret Key',
        apiKey: 'sk-or-v1-ultra-private-user-key',
        selectedModel: 'meta-llama/llama-3.3-70b-instruct:free',
      })
      .expect(201);

    // Normal user blocked from admin routes
    await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', 'Bearer user-a')
      .expect(403);

    // Admin WITHOUT verified 2FA session cookie is blocked
    await agent
      .get('/api/v1/admin/dashboard')
      .set('Authorization', 'Bearer admin-owner')
      .expect(403);

    // Admin completes Step 1 + Step 2 TOTP verification
    await agent
      .post('/api/v1/admin/auth/initiate')
      .set('Authorization', 'Bearer admin-owner')
      .expect(200);

    const totpCode = generateCurrentTotpCode(adminSecret);
    await agent
      .post('/api/v1/admin/auth/verify-2fa')
      .set('Authorization', 'Bearer admin-owner')
      .send({ code: totpCode, trustDevice: true })
      .expect(200);

    // Now Admin endpoints succeed
    const dash = await agent
      .get('/api/v1/admin/dashboard')
      .set('Authorization', 'Bearer admin-owner')
      .expect(200);
    expect(dash.body.totalUsers).toBe(2);

    const adminUsage = await agent
      .get('/api/v1/admin/usage')
      .set('Authorization', 'Bearer admin-owner')
      .expect(200);
    expect(JSON.stringify(adminUsage.body)).not.toContain('sk-or-v1-ultra-private');

    // Broadcast announcement -> delivered to user-a notifications
    await agent
      .post('/api/v1/admin/announcements')
      .set('Authorization', 'Bearer admin-owner')
      .send({
        title: 'Scheduled Maintenance',
        message: 'Brief upgrade window tonight.',
        severity: 'info',
      })
      .expect(201);

    const userNotifs = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', 'Bearer user-a')
      .expect(200);
    expect(userNotifs.body.notifications.some((n) => n.title === 'Scheduled Maintenance')).toBe(true);

    // Suspend user-a -> immediately blocked on API calls + recorded in admin_logs
    await agent
      .patch('/api/v1/admin/users/uA/status')
      .set('Authorization', 'Bearer admin-owner')
      .send({ status: 'suspended' })
      .expect(200);

    await request(app)
      .get('/api/v1/documents')
      .set('Authorization', 'Bearer user-a')
      .expect(403);

    const logs = await agent
      .get('/api/v1/admin/security-logs')
      .set('Authorization', 'Bearer admin-owner')
      .expect(200);
    expect(logs.body.adminLogs.some((l) => l.action === 'SUSPEND_USER')).toBe(true);
  });
});
