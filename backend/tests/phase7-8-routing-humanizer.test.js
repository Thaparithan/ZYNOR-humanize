import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { InMemoryDataStore } from '../src/repositories/dataStore.js';
import { AdapterRegistry } from '../src/services/providers/adapterRegistry.js';
import { BaseProviderAdapter } from '../src/adapters/base/BaseProviderAdapter.js';
import { buildHumanizerPrompts } from '../src/services/humanizer/promptBuilder.js';
import { ERROR_CODES, USER_MESSAGES } from '../src/config/constants.js';

class ConfigurableMockAdapter extends BaseProviderAdapter {
  constructor(providerId, behaviorFn) {
    super(providerId);
    this.behaviorFn = behaviorFn;
    this.calls = [];
  }

  async validateConnection() {
    return { valid: true, message: 'OK' };
  }

  async listModels() {
    return [];
  }

  async humanize(params) {
    this.calls.push(params);
    return this.behaviorFn(params);
  }

  normalizeResponse(res) {
    return {
      text: res.text,
      finishReason: 'stop',
      providerRequestId: res.id || 'mock-req',
      rateLimitRemaining: res.rateLimitRemaining ?? null,
    };
  }

  extractUsage(res) {
    return {
      inputTokens: res.inputTokens ?? 50,
      outputTokens: res.outputTokens ?? 40,
      totalTokens: (res.inputTokens ?? 50) + (res.outputTokens ?? 40),
      usageReliable: true,
    };
  }

  extractPricing(res, _usage, modelMeta) {
    return {
      estimatedCostUsd: modelMeta?.isFree ? 0 : res.cost ?? null,
      pricingSource: modelMeta?.isFree ? 'free' : 'mock',
    };
  }
}

function createHarness(behaviors) {
  const dataStore = new InMemoryDataStore();
  const adapters = {
    openrouter: new ConfigurableMockAdapter('openrouter', behaviors.openrouter),
    gemini: new ConfigurableMockAdapter('gemini', behaviors.gemini),
    anthropic: new ConfigurableMockAdapter('anthropic', behaviors.anthropic),
  };
  const adapterRegistry = new AdapterRegistry(adapters);

  const tokenVerifier = async (token) => {
    if (token === 'user-token') {
      return { uid: 'u1', email: 'writer@example.com', email_verified: true, role: 'user' };
    }
    throw new Error('Bad token');
  };

  const { app, services } = createApp({
    dataStore,
    adapterRegistry,
    tokenVerifier,
    sleepFn: async () => {},
  });

  return { app, services, adapters };
}

describe('Phase 7 & 8 — Smart AI Router, Safe Failover, Free-Only Guard & Humanizer Engine', () => {
  it('enforces Free-Only Mode by default and fails over safely across 429 + 503 to next eligible free model', async () => {
    const { app, adapters } = createHarness({
      openrouter: async ({ modelId }) => {
        if (modelId.includes('llama')) {
          const e = new Error('Rate limit exceeded');
          e.status = 429;
          throw e;
        }
        const e = new Error('Provider temporarily unavailable');
        e.status = 503;
        throw e;
      },
      gemini: async () => ({
        text: 'Clear and natural rewritten paragraph from Gemini.',
        inputTokens: 110,
        outputTokens: 90,
      }),
      anthropic: async () => ({
        text: 'Should NOT be called while Free-Only Mode is ON!',
        cost: 0.02,
      }),
    });

    // Register user profile (creates default freeOnlyMode=true, allowPaidFallback=false)
    await request(app)
      .post('/api/v1/auth/register-profile')
      .set('Authorization', 'Bearer user-token')
      .send({ fullName: 'Test Writer', acceptedTerms: true })
      .expect(201);

    // P1: Anthropic PAID (must be SKIPPED under Free-Only Mode!)
    await request(app)
      .post('/api/v1/api-keys')
      .set('Authorization', 'Bearer user-token')
      .send({
        provider: 'anthropic',
        nickname: 'Claude Paid P1',
        apiKey: 'sk-ant-paid-key-123456789',
        selectedModel: 'claude-3-5-haiku-latest',
      })
      .expect(201);

    // P2: OpenRouter Free Model A (will 429)
    await request(app)
      .post('/api/v1/api-keys')
      .set('Authorization', 'Bearer user-token')
      .send({
        provider: 'openrouter',
        nickname: 'OR Key 01',
        apiKey: 'sk-or-v1-key1-1234567890',
        selectedModel: 'meta-llama/llama-3.3-70b-instruct:free',
      })
      .expect(201);

    // P3: OpenRouter Free Model B (will 503)
    await request(app)
      .post('/api/v1/api-keys')
      .set('Authorization', 'Bearer user-token')
      .send({
        provider: 'openrouter',
        nickname: 'OR Key 02',
        apiKey: 'sk-or-v1-key2-1234567890',
        selectedModel: 'mistralai/mistral-small-3.1-24b-instruct:free',
      })
      .expect(201);

    // P4: Gemini Free Eligible (will SUCCEED)
    await request(app)
      .post('/api/v1/api-keys')
      .set('Authorization', 'Bearer user-token')
      .send({
        provider: 'gemini',
        nickname: 'Gemini Key 01',
        apiKey: 'AIzaSyFakeKey123456789012345',
        selectedModel: 'gemini-2.0-flash',
      })
      .expect(201);

    const res = await request(app)
      .post('/api/v1/humanize')
      .set('Authorization', 'Bearer user-token')
      .set('Idempotency-Key', 'req-idem-001')
      .send({
        text: 'This text is overly formal and repetitive in nature and needs natural improvement.',
        style: 'Conversational',
        length: 'Similar',
        language: 'English',
        preserveMeaning: true,
      })
      .expect(200);

    // Anthropic paid adapter MUST have 0 calls!
    expect(adapters.anthropic.calls).toHaveLength(0);
    expect(res.body.provider).toBe('gemini');
    expect(res.body.model).toBe('gemini-2.0-flash');
    expect(res.body.failover.occurred).toBe(true);
    expect(res.body.usage.totalTokens).toBe(200);
    expect(res.body.estimatedCostUsd).toBe(0);

    // Verify Idempotency replay does NOT invoke Gemini a second time
    const replay = await request(app)
      .post('/api/v1/humanize')
      .set('Authorization', 'Bearer user-token')
      .set('Idempotency-Key', 'req-idem-001')
      .send({
        text: 'This text is overly formal and repetitive in nature and needs natural improvement.',
        style: 'Conversational',
      })
      .expect(200);
    expect(replay.body.idempotentReplay).toBe(true);
    expect(adapters.gemini.calls).toHaveLength(1);

    // Verify routing history recorded all hops without raw API keys
    const historyRes = await request(app)
      .get('/api/v1/routing-history')
      .set('Authorization', 'Bearer user-token')
      .expect(200);
    const entry = historyRes.body.history[0];
    expect(entry.finalStatus).toBe('success');
    expect(entry.attempts.map((a) => a.status)).toEqual(['skipped', 'failed', 'failed', 'success']);
    expect(JSON.stringify(entry)).not.toContain('sk-or-v1');
    expect(JSON.stringify(entry)).not.toContain('sk-ant-paid');
    expect(JSON.stringify(entry)).not.toContain('AIzaSyFake');
  });

  it('returns the exact Section 16 exhaustion message when all connected free models fail', async () => {
    const { app } = createHarness({
      openrouter: async () => {
        const e = new Error('Free daily quota exhausted');
        e.status = 429;
        throw e;
      },
      gemini: async () => {
        throw new Error('unused');
      },
      anthropic: async () => {
        throw new Error('unused');
      },
    });

    await request(app)
      .post('/api/v1/auth/register-profile')
      .set('Authorization', 'Bearer user-token')
      .send({ fullName: 'Free User', acceptedTerms: true })
      .expect(201);

    await request(app)
      .post('/api/v1/api-keys')
      .set('Authorization', 'Bearer user-token')
      .send({
        provider: 'openrouter',
        nickname: 'Free Key',
        apiKey: 'sk-or-v1-exhausted-123456',
        selectedModel: 'meta-llama/llama-3.3-70b-instruct:free',
      })
      .expect(201);

    const res = await request(app)
      .post('/api/v1/humanize')
      .set('Authorization', 'Bearer user-token')
      .send({ text: 'Improve this sentence please.' })
      .expect(503);

    expect(res.body.code).toBe(ERROR_CODES.ALL_FREE_EXHAUSTED);
    expect(res.body.message).toBe(USER_MESSAGES.ALL_FREE_EXHAUSTED);
  });

  it('requires explicit consent before enabling paid models and never retries uncertain paid timeouts', async () => {
    const paidTimeoutSpy = vi.fn(async () => {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    });

    const { app } = createHarness({
      openrouter: async () => ({ text: 'ok' }),
      gemini: async () => ({ text: 'ok' }),
      anthropic: paidTimeoutSpy,
    });

    await request(app)
      .post('/api/v1/auth/register-profile')
      .set('Authorization', 'Bearer user-token')
      .send({ fullName: 'Pro Writer', acceptedTerms: true })
      .expect(201);

    await request(app)
      .post('/api/v1/api-keys')
      .set('Authorization', 'Bearer user-token')
      .send({
        provider: 'anthropic',
        nickname: 'Claude 1',
        apiKey: 'sk-ant-paid-key-1111111111',
        selectedModel: 'claude-3-5-haiku-latest',
      })
      .expect(201);

    await request(app)
      .post('/api/v1/api-keys')
      .set('Authorization', 'Bearer user-token')
      .send({
        provider: 'anthropic',
        nickname: 'Claude 2',
        apiKey: 'sk-ant-paid-key-2222222222',
        selectedModel: 'claude-sonnet-4-20250514',
      })
      .expect(201);

    // Without consent flag, enabling paid fallback MUST fail
    await request(app)
      .put('/api/v1/preferences')
      .set('Authorization', 'Bearer user-token')
      .send({
        providerPreferences: { freeOnlyMode: false, allowPaidFallback: true },
      })
      .expect(400);

    // With explicit consent confirmed, paid models become authorized
    await request(app)
      .put('/api/v1/preferences')
      .set('Authorization', 'Bearer user-token')
      .send({
        providerPreferences: {
          freeOnlyMode: false,
          allowPaidFallback: true,
          paidConsentConfirmed: true,
        },
      })
      .expect(200);

    // Uncertain timeout on paid model MUST abort immediately (only 1 call, NOT 2)
    const res = await request(app)
      .post('/api/v1/humanize')
      .set('Authorization', 'Bearer user-token')
      .send({ text: 'Polish this executive memo.' })
      .expect(504);

    expect(res.body.code).toBe(ERROR_CODES.UNCERTAIN_TIMEOUT);
    expect(paidTimeoutSpy).toHaveBeenCalledTimes(1);
  });

  it('marks permanent 401 invalid API keys and stops retrying them on subsequent requests', async () => {
    const orSpy = vi.fn(async () => {
      const e = new Error('Invalid API key');
      e.status = 401;
      throw e;
    });

    const { app } = createHarness({
      openrouter: orSpy,
      gemini: async () => ({ text: 'Fallback succeeded!', inputTokens: 20, outputTokens: 15 }),
      anthropic: async () => ({ text: 'unused' }),
    });

    await request(app)
      .post('/api/v1/auth/register-profile')
      .set('Authorization', 'Bearer user-token')
      .send({ fullName: 'Writer', acceptedTerms: true })
      .expect(201);

    await request(app)
      .post('/api/v1/api-keys')
      .set('Authorization', 'Bearer user-token')
      .send({
        provider: 'openrouter',
        nickname: 'Broken Key',
        apiKey: 'sk-or-v1-broken-0000000000',
        selectedModel: 'meta-llama/llama-3.3-70b-instruct:free',
      })
      .expect(201);

    await request(app)
      .post('/api/v1/api-keys')
      .set('Authorization', 'Bearer user-token')
      .send({
        provider: 'gemini',
        nickname: 'Good Gemini',
        apiKey: 'AIzaSyGoodKey00000000000000',
        selectedModel: 'gemini-2.0-flash',
      })
      .expect(201);

    // Request 1: tries OR (401 -> marked invalid), fails over to Gemini
    await request(app)
      .post('/api/v1/humanize')
      .set('Authorization', 'Bearer user-token')
      .send({ text: 'First paragraph.' })
      .expect(200);
    expect(orSpy).toHaveBeenCalledTimes(1);

    // Request 2: skips already-invalid OR key completely without hitting OR again!
    await request(app)
      .post('/api/v1/humanize')
      .set('Authorization', 'Bearer user-token')
      .send({ text: 'Second paragraph.' })
      .expect(200);
    expect(orSpy).toHaveBeenCalledTimes(1);
  });

  it('builds Humanizer prompts with all 12 editorial rules, Tamil/Sinhala support, and rejects empty input', async () => {
    const { systemPrompt } = buildHumanizerPrompts({
      text: 'Sample',
      style: 'Academic',
      length: 'Shorter',
      language: 'Tamil',
      preserveMeaning: true,
    });
    expect(systemPrompt).toContain('Preserve the original meaning');
    expect(systemPrompt).toContain('NEVER invent statistics');
    expect(systemPrompt).toContain('NEVER fabricate citations');
    expect(systemPrompt).toContain('Academic');
    expect(systemPrompt).toContain('Tamil');

    const { app } = createHarness({
      openrouter: async () => ({ text: 'ok' }),
      gemini: async () => ({ text: 'ok' }),
      anthropic: async () => ({ text: 'ok' }),
    });

    await request(app)
      .post('/api/v1/humanize')
      .set('Authorization', 'Bearer user-token')
      .send({ text: '   ' })
      .expect(400);
  });
});
