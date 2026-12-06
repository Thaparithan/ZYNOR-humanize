import { BaseProviderAdapter } from '../base/BaseProviderAdapter.js';
import { env } from '../../config/env.js';

const BASE_URL = 'https://openrouter.ai/api/v1';

export class OpenRouterAdapter extends BaseProviderAdapter {
  constructor() {
    super('openrouter');
  }

  _headers(apiKey, extra = {}) {
    return {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': env.APP_PUBLIC_URL || 'https://zynor-humanize.web.app',
      'X-Title': 'ZYNOR HUMANIZE',
      ...extra,
    };
  }

  async validateConnection(apiKey) {
    try {
      const { json } = await this._fetchWithTimeout(
        `${BASE_URL}/auth/key`,
        { method: 'GET', headers: this._headers(apiKey) },
        12000
      );
      const data = json?.data || {};
      return {
        valid: true,
        message: 'OpenRouter API key verified successfully.',
        accountMeta: {
          label: data.label || null,
          isFreeTier: Boolean(data.is_free_tier),
          limit: data.limit ?? null,
          limitRemaining: data.limit_remaining ?? null,
        },
      };
    } catch (err) {
      const classified = this.classifyError(err);
      return {
        valid: false,
        errorCode: classified.code,
        message: classified.userMessage,
      };
    }
  }

  async listModels(apiKey = null) {
    const headers = apiKey ? this._headers(apiKey) : { Accept: 'application/json' };
    const { json } = await this._fetchWithTimeout(`${BASE_URL}/models`, { method: 'GET', headers }, 15000);
    const items = Array.isArray(json?.data) ? json.data : [];

    return items.map((m) => {
      const promptPrice = Number(m.pricing?.prompt ?? NaN);
      const completionPrice = Number(m.pricing?.completion ?? NaN);
      const isZeroPriced =
        !Number.isNaN(promptPrice) &&
        !Number.isNaN(completionPrice) &&
        promptPrice === 0 &&
        completionPrice === 0;
      const isFree = Boolean(String(m.id || '').endsWith(':free') && isZeroPriced);

      return {
        id: m.id,
        provider: 'openrouter',
        name: m.name || m.id,
        description: m.description || '',
        contextLength: m.context_length || null,
        capabilities: ['writing', 'humanization', isFree ? 'free-tier' : 'paid-tier'],
        isFree,
        availability: 'available',
        pricing:
          !Number.isNaN(promptPrice) && !Number.isNaN(completionPrice)
            ? {
                promptPer1M: Number((promptPrice * 1_000_000).toFixed(4)),
                completionPer1M: Number((completionPrice * 1_000_000).toFixed(4)),
                promptPerToken: promptPrice,
                completionPerToken: completionPrice,
              }
            : null,
      };
    });
  }

  async humanize({ apiKey, modelId, systemPrompt, userPrompt, timeoutMs = 25000, idempotencyKey }) {
    const extraHeaders = idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {};
    const { json, headers } = await this._fetchWithTimeout(
      `${BASE_URL}/chat/completions`,
      {
        method: 'POST',
        headers: this._headers(apiKey, extraHeaders),
        body: JSON.stringify({
          model: modelId,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.65,
        }),
      },
      timeoutMs
    );

    return {
      raw: json,
      rateLimitRemaining: headers.get('x-ratelimit-remaining') || null,
    };
  }

  normalizeResponse(result) {
    const raw = result?.raw || result;
    const choice = raw?.choices?.[0];
    const text = choice?.message?.content?.trim() || '';
    return {
      text,
      finishReason: choice?.finish_reason || 'stop',
      providerRequestId: raw?.id || null,
      rateLimitRemaining: result?.rateLimitRemaining ?? null,
    };
  }

  extractUsage(result) {
    const raw = result?.raw || result;
    const usage = raw?.usage;
    if (!usage) {
      return { inputTokens: null, outputTokens: null, totalTokens: null, usageReliable: false };
    }
    const inputTokens = Number(usage.prompt_tokens ?? 0);
    const outputTokens = Number(usage.completion_tokens ?? 0);
    const totalTokens = Number(usage.total_tokens ?? inputTokens + outputTokens);
    return {
      inputTokens,
      outputTokens,
      totalTokens,
      usageReliable: true,
    };
  }

  extractPricing(result, usage, modelMeta) {
    if (modelMeta?.isFree || String(modelMeta?.id || '').endsWith(':free')) {
      return { estimatedCostUsd: 0, pricingSource: 'openrouter_free_model' };
    }
    const raw = result?.raw || result;
    if (raw?.usage?.cost != null) {
      return { estimatedCostUsd: Number(raw.usage.cost), pricingSource: 'provider_reported' };
    }
    if (usage?.usageReliable && modelMeta?.pricing?.promptPerToken != null) {
      const cost =
        usage.inputTokens * modelMeta.pricing.promptPerToken +
        usage.outputTokens * modelMeta.pricing.completionPerToken;
      return { estimatedCostUsd: Number(cost.toFixed(8)), pricingSource: 'catalog_estimate' };
    }
    return { estimatedCostUsd: null, pricingSource: 'unavailable' };
  }
}
