import { describe, it, expect } from 'vitest';
import { InMemoryDataStore } from '../src/repositories/dataStore.js';
import { KeyVaultService } from '../src/services/encryption/keyVaultService.js';
import { SessionKeyStore } from '../src/services/encryption/sessionKeyStore.js';
import { AdapterRegistry } from '../src/services/providers/adapterRegistry.js';
import { ModelCatalogService } from '../src/services/providers/modelCatalogService.js';
import { ApiKeyService } from '../src/services/providers/apiKeyService.js';
import { NotificationService } from '../src/services/notifications/notificationService.js';
import { OpenRouterAdapter } from '../src/adapters/openrouter/OpenRouterAdapter.js';
import { GeminiAdapter } from '../src/adapters/gemini/GeminiAdapter.js';
import { AnthropicAdapter } from '../src/adapters/anthropic/AnthropicAdapter.js';
import { COLLECTIONS, ERROR_CODES } from '../src/config/constants.js';

describe('Phase 5 & 6 — Multi-API Key Vault & Provider Adapters', () => {
  function setup() {
    const dataStore = new InMemoryDataStore();
    const keyVault = new KeyVaultService();
    const sessionKeyStore = new SessionKeyStore();
    const mockOpenRouter = new OpenRouterAdapter();
    mockOpenRouter.validateConnection = async (k) =>
      k.startsWith('sk-or-valid')
        ? { valid: true, message: 'OK' }
        : { valid: false, errorCode: ERROR_CODES.INVALID_API_KEY, message: 'Invalid key' };

    const adapterRegistry = new AdapterRegistry({
      openrouter: mockOpenRouter,
      gemini: new GeminiAdapter(),
      anthropic: new AnthropicAdapter(),
    });
    const modelCatalog = new ModelCatalogService(adapterRegistry);
    const notificationService = new NotificationService(dataStore);
    const apiKeyService = new ApiKeyService({
      dataStore,
      keyVault,
      sessionKeyStore,
      adapterRegistry,
      modelCatalog,
      notificationService,
    });
    return { dataStore, keyVault, sessionKeyStore, apiKeyService, modelCatalog };
  }

  it('supports multiple keys across providers, encrypts at rest, masks outputs, and prevents duplicates', async () => {
    const { dataStore, apiKeyService } = setup();

    const k1 = await apiKeyService.addConnection('u1', {
      provider: 'openrouter',
      nickname: 'OR Key 01',
      apiKey: 'sk-or-valid-111111111111',
      selectedModel: 'meta-llama/llama-3.3-70b-instruct:free',
      storageMode: 'vault',
    });

    const k2 = await apiKeyService.addConnection('u1', {
      provider: 'openrouter',
      nickname: 'OR Key 02',
      apiKey: 'sk-or-valid-222222222222',
      selectedModel: 'mistralai/mistral-small-3.1-24b-instruct:free',
      storageMode: 'vault',
    });

    const k3 = await apiKeyService.addConnection('u1', {
      provider: 'anthropic',
      nickname: 'Claude Key 01',
      apiKey: 'sk-ant-api03-333333333333',
      selectedModel: 'claude-3-5-haiku-latest',
      storageMode: 'vault',
    });

    expect(k1.maskedKey).not.toContain('111111111');
    expect(k1.modelIsFree).toBe(true);
    expect(k3.modelIsFree).toBe(false); // Anthropic is strictly PAID

    // Verify encrypted vault isolation
    const secretDoc = await dataStore.get(COLLECTIONS.API_CONNECTION_SECRETS, k1.id);
    expect(secretDoc.ciphertext).toBeTruthy();
    expect(secretDoc.ciphertext).not.toContain('sk-or-valid');

    // Duplicate exact key+model rejected
    await expect(
      apiKeyService.addConnection('u1', {
        provider: 'openrouter',
        nickname: 'Duplicate',
        apiKey: 'sk-or-valid-111111111111',
        selectedModel: 'meta-llama/llama-3.3-70b-instruct:free',
      })
    ).rejects.toThrow(/already connected/i);

    // Reorder priority
    const reordered = await apiKeyService.reorderConnections('u1', [k3.id, k2.id, k1.id]);
    expect(reordered.map((c) => c.id)).toEqual([k3.id, k2.id, k1.id]);
    expect(reordered[0].priority).toBe(1);

    // Replace & Delete secret
    await apiKeyService.replaceSecret('u1', k1.id, 'sk-or-valid-999999999999');
    const resolved = await apiKeyService.resolveSecret('u1', k1);
    expect(resolved).toBe('sk-or-valid-999999999999');

    await apiKeyService.deleteConnection('u1', k1.id);
    expect(await dataStore.get(COLLECTIONS.API_CONNECTION_SECRETS, k1.id)).toBeNull();
  });

  it('stores session-only keys strictly in ephemeral memory without DB persistence', async () => {
    const { dataStore, apiKeyService } = setup();
    const conn = await apiKeyService.addConnection(
      'u1',
      {
        provider: 'openrouter',
        nickname: 'Ephemeral Key',
        apiKey: 'sk-or-valid-ephemeral9999',
        selectedModel: 'meta-llama/llama-3.3-70b-instruct:free',
        storageMode: 'session',
      },
      'sess-abc'
    );

    expect(await dataStore.get(COLLECTIONS.API_CONNECTION_SECRETS, conn.id)).toBeNull();
    expect(await apiKeyService.resolveSecret('u1', conn, 'sess-abc')).toBe('sk-or-valid-ephemeral9999');
    expect(await apiKeyService.resolveSecret('u1', conn, 'other-sess')).toBeNull();
  });

  it('normalizes provider responses, extracts usage accurately, and classifies all error classes', () => {
    const or = new OpenRouterAdapter();
    const gm = new GeminiAdapter();
    const an = new AnthropicAdapter();

    // OpenRouter normalization & usage
    const orRaw = {
      raw: {
        id: 'gen-1',
        choices: [{ message: { content: 'Clear natural prose.' }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 120, completion_tokens: 95, total_tokens: 215 },
      },
    };
    expect(or.normalizeResponse(orRaw).text).toBe('Clear natural prose.');
    expect(or.extractUsage(orRaw)).toEqual({
      inputTokens: 120,
      outputTokens: 95,
      totalTokens: 215,
      usageReliable: true,
    });
    expect(or.extractPricing(orRaw, or.extractUsage(orRaw), { isFree: true }).estimatedCostUsd).toBe(0);

    // Gemini normalization & usage
    const gmRaw = {
      raw: {
        candidates: [{ content: { parts: [{ text: 'Polished Gemini output.' }] }, finishReason: 'STOP' }],
        usageMetadata: { promptTokenCount: 80, candidatesTokenCount: 70, totalTokenCount: 150 },
      },
    };
    expect(gm.normalizeResponse(gmRaw).text).toBe('Polished Gemini output.');
    expect(gm.extractUsage(gmRaw).totalTokens).toBe(150);

    // Anthropic normalization & usage
    const anRaw = {
      raw: {
        id: 'msg_1',
        content: [{ type: 'text', text: 'Refined Claude prose.' }],
        stop_reason: 'end_turn',
        usage: { input_tokens: 100, output_tokens: 85 },
      },
    };
    expect(an.normalizeResponse(anRaw).text).toBe('Refined Claude prose.');
    expect(an.extractUsage(anRaw).totalTokens).toBe(185);
    expect(an.extractPricing(anRaw).estimatedCostUsd).toBeNull();

    // Error classification coverage
    expect(or.classifyError({ status: 401 }).code).toBe(ERROR_CODES.INVALID_API_KEY);
    expect(or.classifyError({ status: 403 }).code).toBe(ERROR_CODES.AUTH_FAILURE);
    expect(or.classifyError({ status: 402 }).code).toBe(ERROR_CODES.INSUFFICIENT_CREDITS);
    expect(or.classifyError({ status: 429, message: 'Rate limit exceeded' }).code).toBe(ERROR_CODES.RATE_LIMITED);
    expect(or.classifyError({ status: 429, message: 'Daily free quota exceeded' }).code).toBe(
      ERROR_CODES.FREE_QUOTA_EXHAUSTED
    );
    expect(or.classifyError({ status: 404, message: 'model not found' }).code).toBe(ERROR_CODES.MODEL_UNAVAILABLE);
    expect(or.classifyError({ status: 503 }).code).toBe(ERROR_CODES.PROVIDER_UNAVAILABLE);
    const timeoutErr = new Error('aborted');
    timeoutErr.name = 'AbortError';
    const timeoutClassified = or.classifyError(timeoutErr);
    expect(timeoutClassified.code).toBe(ERROR_CODES.UNCERTAIN_TIMEOUT);
    expect(timeoutClassified.uncertainOutcome).toBe(true);
    expect(timeoutClassified.retryable).toBe(false);
  });
});
