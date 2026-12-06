import { OpenRouterAdapter } from '../../adapters/openrouter/OpenRouterAdapter.js';
import { GeminiAdapter } from '../../adapters/gemini/GeminiAdapter.js';
import { AnthropicAdapter } from '../../adapters/anthropic/AnthropicAdapter.js';
import { badRequest } from '../../utils/errors.js';

export class AdapterRegistry {
  constructor(customAdapters = null) {
    this.adapters = new Map();
    const initial = customAdapters || {
      openrouter: new OpenRouterAdapter(),
      gemini: new GeminiAdapter(),
      anthropic: new AnthropicAdapter(),
    };
    for (const [key, adapter] of Object.entries(initial)) {
      this.adapters.set(key, adapter);
    }
  }

  get(providerId) {
    const adapter = this.adapters.get(providerId);
    if (!adapter) {
      throw badRequest(`Unsupported AI provider: ${providerId}`, 'UNSUPPORTED_PROVIDER');
    }
    return adapter;
  }

  listProviderIds() {
    return Array.from(this.adapters.keys());
  }
}
