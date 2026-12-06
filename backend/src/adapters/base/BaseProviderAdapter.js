import { ERROR_CODES, USER_MESSAGES } from '../../config/constants.js';

/**
 * BaseProviderAdapter defines the strict provider-agnostic contract (Section 29).
 * The Smart AI Router never relies on provider-specific response formats directly.
 */
export class BaseProviderAdapter {
  constructor(providerId) {
    this.providerId = providerId;
  }

  async validateConnection(_apiKey) {
    throw new Error('validateConnection() must be implemented by subclass.');
  }

  async listModels(_apiKey = null) {
    throw new Error('listModels() must be implemented by subclass.');
  }

  async getModelCapabilities(modelId, apiKey = null) {
    const models = await this.listModels(apiKey);
    return models.find((m) => m.id === modelId) || null;
  }

  async humanize(_params) {
    throw new Error('humanize() must be implemented by subclass.');
  }

  normalizeResponse(_raw) {
    throw new Error('normalizeResponse() must be implemented by subclass.');
  }

  extractUsage(_raw) {
    return {
      inputTokens: null,
      outputTokens: null,
      totalTokens: null,
      usageReliable: false,
    };
  }

  extractPricing(_raw, _usage, _modelMeta) {
    return {
      estimatedCostUsd: null,
      pricingSource: 'unavailable',
    };
  }

  classifyError(err) {
    if (err?.name === 'AbortError' || err?.code === 'ETIMEDOUT') {
      return {
        code: ERROR_CODES.UNCERTAIN_TIMEOUT,
        retryable: false,
        uncertainOutcome: true,
        cooldownSeconds: 60,
        userMessage: USER_MESSAGES.UNCERTAIN_TIMEOUT,
      };
    }

    const status = err?.status || err?.httpStatus || 0;
    const rawMsg = String(err?.providerMessage || err?.message || '').toLowerCase();

    if (status === 401 || rawMsg.includes('invalid api key') || rawMsg.includes('unauthorized')) {
      return {
        code: ERROR_CODES.INVALID_API_KEY,
        retryable: true, // Try next connection, NEVER retry this key
        disableRetryOnSameKey: true,
        markConnectionStatus: 'invalid',
        cooldownSeconds: 3600,
        userMessage: USER_MESSAGES.INVALID_API_KEY,
      };
    }

    if (status === 403 || rawMsg.includes('permission denied') || rawMsg.includes('forbidden')) {
      return {
        code: ERROR_CODES.AUTH_FAILURE,
        retryable: true,
        disableRetryOnSameKey: true,
        markConnectionStatus: 'invalid',
        cooldownSeconds: 3600,
        userMessage: USER_MESSAGES.AUTH_FAILURE,
      };
    }

    if (status === 402 || rawMsg.includes('insufficient') || rawMsg.includes('credit') || rawMsg.includes('billing')) {
      return {
        code: ERROR_CODES.INSUFFICIENT_CREDITS,
        retryable: true,
        disableRetryOnSameKey: true,
        markConnectionStatus: 'cooldown',
        cooldownSeconds: 1800,
        userMessage: USER_MESSAGES.INSUFFICIENT_CREDITS,
      };
    }

    if (
      status === 429 ||
      rawMsg.includes('rate limit') ||
      rawMsg.includes('quota') ||
      rawMsg.includes('resource_exhausted')
    ) {
      const isQuota = rawMsg.includes('quota') || rawMsg.includes('daily') || rawMsg.includes('free');
      return {
        code: isQuota ? ERROR_CODES.FREE_QUOTA_EXHAUSTED : ERROR_CODES.RATE_LIMITED,
        retryable: true,
        markConnectionStatus: 'rate_limited',
        cooldownSeconds: isQuota ? 900 : 90,
        userMessage: isQuota ? USER_MESSAGES.FREE_QUOTA_EXHAUSTED : USER_MESSAGES.RATE_LIMITED,
      };
    }

    if (status === 404 || rawMsg.includes('model not found') || rawMsg.includes('no endpoints found')) {
      return {
        code: ERROR_CODES.MODEL_UNAVAILABLE,
        retryable: true,
        markConnectionStatus: 'cooldown',
        cooldownSeconds: 300,
        userMessage: USER_MESSAGES.MODEL_UNAVAILABLE,
      };
    }

    if (status >= 500 && status <= 599) {
      return {
        code: ERROR_CODES.PROVIDER_UNAVAILABLE,
        retryable: true,
        markConnectionStatus: 'cooldown',
        cooldownSeconds: 60,
        userMessage: USER_MESSAGES.PROVIDER_UNAVAILABLE,
      };
    }

    return {
      code: ERROR_CODES.TEMPORARY_ERROR,
      retryable: true,
      markConnectionStatus: 'cooldown',
      cooldownSeconds: 60,
      userMessage: USER_MESSAGES.TEMPORARY_ERROR,
    };
  }

  async _fetchWithTimeout(url, options, timeoutMs = 25000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      const text = await response.text();
      let json = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = null;
      }

      if (!response.ok) {
        const providerMessage =
          json?.error?.message || json?.message || (typeof json?.error === 'string' ? json.error : '') || response.statusText;
        const err = new Error(providerMessage || `HTTP ${response.status}`);
        err.status = response.status;
        err.providerMessage = providerMessage;
        throw err;
      }

      return { json, headers: response.headers };
    } finally {
      clearTimeout(timer);
    }
  }
}
