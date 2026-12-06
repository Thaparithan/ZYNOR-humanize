import { BaseProviderAdapter } from '../base/BaseProviderAdapter.js';

const BASE_URL = 'https://api.anthropic.com/v1';
const ANTHROPIC_VERSION = '2023-06-01';

export class AnthropicAdapter extends BaseProviderAdapter {
  constructor() {
    super('anthropic');
  }

  _headers(apiKey) {
    return {
      'x-api-key': apiKey,
      'anthropic-version': ANTHROPIC_VERSION,
      'Content-Type': 'application/json',
    };
  }

  async validateConnection(apiKey) {
    try {
      await this._fetchWithTimeout(
        `${BASE_URL}/models?limit=5`,
        { method: 'GET', headers: this._headers(apiKey) },
        12000
      );
      return {
        valid: true,
        message: 'Anthropic Claude API key verified successfully (Paid API billing applies).',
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
    if (!apiKey) {
      return [
        {
          id: 'claude-3-5-haiku-latest',
          provider: 'anthropic',
          name: 'Claude 3.5 Haiku',
          description: 'Fast, responsive Anthropic Claude model (Paid API credits required).',
          contextLength: 200000,
          capabilities: ['writing', 'editorial', 'paid-tier'],
          isFree: false,
          availability: 'connect-key-to-refresh',
          pricing: null,
        },
        {
          id: 'claude-sonnet-4-20250514',
          provider: 'anthropic',
          name: 'Claude Sonnet 4',
          description: 'Flagship Anthropic editorial & writing clarity model (Paid API credits required).',
          contextLength: 200000,
          capabilities: ['writing', 'editorial', 'long-form', 'paid-tier'],
          isFree: false,
          availability: 'connect-key-to-refresh',
          pricing: null,
        },
      ];
    }

    const { json } = await this._fetchWithTimeout(
      `${BASE_URL}/models?limit=50`,
      { method: 'GET', headers: this._headers(apiKey) },
      15000
    );
    const models = Array.isArray(json?.data) ? json.data : [];

    // Anthropic API is strictly paid — NEVER mark as isFree: true
    return models.map((m) => ({
      id: m.id,
      provider: 'anthropic',
      name: m.display_name || m.id,
      description: 'Anthropic Claude model (Paid API credits required via Anthropic Console).',
      contextLength: 200000,
      capabilities: ['writing', 'editorial', 'paid-tier'],
      isFree: false,
      availability: 'available',
      pricing: null,
    }));
  }

  async humanize({ apiKey, modelId, systemPrompt, userPrompt, timeoutMs = 25000 }) {
    const { json, headers } = await this._fetchWithTimeout(
      `${BASE_URL}/messages`,
      {
        method: 'POST',
        headers: this._headers(apiKey),
        body: JSON.stringify({
          model: modelId,
          max_tokens: 4096,
          temperature: 0.65,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        }),
      },
      timeoutMs
    );

    return {
      raw: json,
      rateLimitRemaining: headers.get('anthropic-ratelimit-requests-remaining') || null,
    };
  }

  normalizeResponse(result) {
    const raw = result?.raw || result;
    const blocks = Array.isArray(raw?.content) ? raw.content : [];
    const text = blocks
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim();
    return {
      text,
      finishReason: raw?.stop_reason || 'end_turn',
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
    const inputTokens = Number(usage.input_tokens ?? 0);
    const outputTokens = Number(usage.output_tokens ?? 0);
    return {
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
      usageReliable: true,
    };
  }

  extractPricing() {
    // Anthropic API responses do not include dynamic USD pricing; avoid fabricating inaccurate costs
    return { estimatedCostUsd: null, pricingSource: 'unavailable' };
  }
}
