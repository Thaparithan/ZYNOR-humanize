import { logger } from '../../utils/logger.js';

const CACHE_TTL_MS = 15 * 60 * 1000;

// Fallback OpenRouter :free baseline ONLY if outbound live catalog fetch is temporarily unreachable
const FALLBACK_OPENROUTER_MODELS = [
  {
    id: 'meta-llama/llama-3.3-70b-instruct:free',
    provider: 'openrouter',
    name: 'Meta: Llama 3.3 70B Instruct (free)',
    description: 'High-fluency instruction model on OpenRouter :free tier (live availability refreshed on demand).',
    contextLength: 131072,
    capabilities: ['writing', 'humanization', 'free-tier'],
    isFree: true,
    availability: 'cached-fallback',
    pricing: { promptPer1M: 0, completionPer1M: 0, promptPerToken: 0, completionPerToken: 0 },
  },
  {
    id: 'mistralai/mistral-small-3.1-24b-instruct:free',
    provider: 'openrouter',
    name: 'Mistral: Mistral Small 3.1 24B Instruct (free)',
    description: 'Fast, natural phrasing model available on OpenRouter :free tier.',
    contextLength: 96000,
    capabilities: ['writing', 'humanization', 'free-tier'],
    isFree: true,
    availability: 'cached-fallback',
    pricing: { promptPer1M: 0, completionPer1M: 0, promptPerToken: 0, completionPerToken: 0 },
  },
  {
    id: 'google/gemma-3-27b-it:free',
    provider: 'openrouter',
    name: 'Google: Gemma 3 27B IT (free)',
    description: 'Strong multilingual & clarity model available on OpenRouter :free tier.',
    contextLength: 96000,
    capabilities: ['writing', 'multilingual', 'free-tier'],
    isFree: true,
    availability: 'cached-fallback',
    pricing: { promptPer1M: 0, completionPer1M: 0, promptPerToken: 0, completionPerToken: 0 },
  },
];

export class ModelCatalogService {
  constructor(adapterRegistry) {
    this.adapterRegistry = adapterRegistry;
    this.cache = new Map(); // providerId -> { models, fetchedAt }
  }

  async getModelsForProvider(providerId, { apiKey = null, forceRefresh = false } = {}) {
    const cacheKey = `${providerId}:${apiKey ? 'authed' : 'public'}`;
    const cached = this.cache.get(cacheKey);
    if (!forceRefresh && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
      return cached.models;
    }

    const adapter = this.adapterRegistry.get(providerId);
    try {
      const models = await adapter.listModels(apiKey);
      this.cache.set(cacheKey, { models, fetchedAt: Date.now() });
      return models;
    } catch (err) {
      logger.warn({ providerId, err: err.message }, 'Failed to fetch live model catalogue; using fallback');
      if (cached) return cached.models;
      if (providerId === 'openrouter') return FALLBACK_OPENROUTER_MODELS;
      return adapter.listModels(null).catch(() => []);
    }
  }

  async getAllModels({ providerKeys = {}, forceRefresh = false } = {}) {
    const providerIds = this.adapterRegistry.listProviderIds();
    const lists = await Promise.all(
      providerIds.map((pid) =>
        this.getModelsForProvider(pid, { apiKey: providerKeys[pid] || null, forceRefresh })
      )
    );
    return lists.flat();
  }

  inferModelIsFree(providerId, modelId, explicitFlag = undefined) {
    if (providerId === 'anthropic') return false; // Anthropic is strictly paid
    if (providerId === 'openrouter') {
      return String(modelId || '').endsWith(':free');
    }
    if (typeof explicitFlag === 'boolean') return explicitFlag;
    if (providerId === 'gemini') {
      const clean = String(modelId || '').toLowerCase();
      return clean.includes('flash');
    }
    return false;
  }
}
