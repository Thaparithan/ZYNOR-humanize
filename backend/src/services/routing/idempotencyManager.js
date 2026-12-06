/**
 * Prevents duplicate AI requests and accidental double provider charges
 * when clients retry with the same Idempotency-Key header.
 */
export class IdempotencyManager {
  constructor({ ttlMs = 5 * 60 * 1000 } = {}) {
    this.ttlMs = ttlMs;
    this.completed = new Map(); // `${uid}:${key}` -> { result, expiresAt }
    this.inFlight = new Map(); // `${uid}:${key}` -> Promise
  }

  _k(uid, key) {
    return `${uid}:${key}`;
  }

  async run(uid, key, executor) {
    if (!key) {
      return executor();
    }

    const cacheKey = this._k(uid, key);
    const cached = this.completed.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return { ...cached.result, idempotentReplay: true };
    }

    if (this.inFlight.has(cacheKey)) {
      return this.inFlight.get(cacheKey);
    }

    const promise = (async () => {
      try {
        const result = await executor();
        this.completed.set(cacheKey, { result, expiresAt: Date.now() + this.ttlMs });
        return result;
      } finally {
        this.inFlight.delete(cacheKey);
      }
    })();

    this.inFlight.set(cacheKey, promise);
    return promise;
  }
}
