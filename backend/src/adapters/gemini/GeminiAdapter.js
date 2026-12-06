import { BaseProviderAdapter } from '../base/BaseProviderAdapter.js';

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

// Gemini free-tier eligible Flash / Flash-Lite families (actual billing depends on user's AI Studio project tier)
const FREE_ELIGIBLE_PATTERNS = ['gemini-2.0-flash', 'gemini-2.5-flash', 'gemini-1.5-flash'];

function isGeminiFreeEligible(modelId) {
  const clean = String(modelId || '').replace(/^models\//, '').toLowerCase();
  return FREE_ELIGIBLE_PATTERNS.some((p) => clean.startsWith(p));
}

export class GeminiAdapter extends BaseProviderAdapter {
  constructor() {
    super('gemini');
  }

  async validateConnection(apiKey) {
    try {
      await this._fetchWithTimeout(
        `${BASE_URL}/models?pageSize=5`,
        {
          method: 'GET',
          headers: { 'x-goog-api-key': apiKey },
        },
        12000
      );
      return {
        valid: true,
        message: 'Google Gemini API key verified successfully.',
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
      // Honest minimal discovery reference when no user Gemini key is present yet
      return [
        {
          id: 'gemini-2.0-flash',
          provider: 'gemini',
          name: 'Gemini 2.0 Flash',
          description: 'Fast, multilingual Google Gemini model eligible on AI Studio free tier (quota limited).',
          contextLength: 1048576,
          capabilities: ['writing', 'multilingual', 'free-tier-eligible'],
          isFree: true,
          availability: 'connect-key-to-refresh',
          pricing: null,
        },
        {
          id: 'gemini-2.5-flash',
          provider: 'gemini',
          name: 'Gemini 2.5 Flash',
          description: 'Next-generation balanced Gemini Flash model eligible on AI Studio free tier.',
          contextLength: 1048576,
          capabilities: ['writing', 'multilingual', 'free-tier-eligible'],
          isFree: true,
          availability: 'connect-key-to-refresh',
          pricing: null,
        },
        {
          id: 'gemini-2.5-pro',
          provider: 'gemini',
          name: 'Gemini 2.5 Pro',
          description: 'High-precision Gemini Pro model for nuanced editorial rewriting (check AI Studio billing).',
          contextLength: 1048576,
          capabilities: ['writing', 'editorial', 'paid-tier'],
          isFree: false,
          availability: 'connect-key-to-refresh',
          pricing: null,
        },
      ];
    }

    const { json } = await this._fetchWithTimeout(
      `${BASE_URL}/models?pageSize=100`,
      {
        method: 'GET',
        headers: { 'x-goog-api-key': apiKey },
      },
      15000
    );

    const models = Array.isArray(json?.models) ? json.models : [];
    return models
      .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => {
        const cleanId = String(m.name || '').replace(/^models\//, '');
        const isFree = isGeminiFreeEligible(cleanId);
        return {
          id: cleanId,
          provider: 'gemini',
          name: m.displayName || cleanId,
          description: m.description || '',
          contextLength: m.inputTokenLimit || null,
          capabilities: ['writing', 'multilingual', isFree ? 'free-tier-eligible' : 'paid-tier'],
          isFree,
          availability: 'available',
          pricing: null, // Gemini models API does not return live USD pricing per token
        };
      });
  }

  async humanize({ apiKey, modelId, systemPrompt, userPrompt, timeoutMs = 25000 }) {
    const cleanModel = String(modelId).replace(/^models\//, '');
    const { json } = await this._fetchWithTimeout(
      `${BASE_URL}/models/${encodeURIComponent(cleanModel)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: { temperature: 0.65 },
        }),
      },
      timeoutMs
    );
    return { raw: json };
  }

  normalizeResponse(result) {
    const raw = result?.raw || result;
    const candidate = raw?.candidates?.[0];
    const parts = candidate?.content?.parts || [];
    const text = parts
      .map((p) => p.text || '')
      .join('')
      .trim();
    return {
      text,
      finishReason: candidate?.finishReason || 'STOP',
      providerRequestId: raw?.responseId || null,
      rateLimitRemaining: null,
    };
  }

  extractUsage(result) {
    const raw = result?.raw || result;
    const meta = raw?.usageMetadata;
    if (!meta) {
      return { inputTokens: null, outputTokens: null, totalTokens: null, usageReliable: false };
    }
    const inputTokens = Number(meta.promptTokenCount ?? 0);
    const outputTokens = Number(meta.candidatesTokenCount ?? 0);
    const totalTokens = Number(meta.totalTokenCount ?? inputTokens + outputTokens);
    return {
      inputTokens,
      outputTokens,
      totalTokens,
      usageReliable: true,
    };
  }

  extractPricing(_result, _usage, modelMeta) {
    if (modelMeta?.isFree) {
      return { estimatedCostUsd: 0, pricingSource: 'gemini_free_tier_eligible' };
    }
    return { estimatedCostUsd: null, pricingSource: 'unavailable' };
  }
}
