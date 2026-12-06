/**
 * Ephemeral server-side memory store for Session-Only API keys.
 * Keys in Session-Only mode are NEVER persisted to Firestore, NEVER stored in browser storage,
 * and are bound to a signed HTTP-only session ID + user UID with automatic TTL expiry.
 */
export class SessionKeyStore {
  constructor({ ttlMs = 4 * 60 * 60 * 1000 } = {}) {
    this.ttlMs = ttlMs;
    this.store = new Map(); // key: `${sessionId}:${uid}:${connectionId}` -> { apiKey, expiresAt }
  }

  _compoundKey(sessionId, uid, connectionId) {
    return `${sessionId}:${uid}:${connectionId}`;
  }

  set(sessionId, uid, connectionId, apiKey) {
    if (!sessionId || !uid || !connectionId || !apiKey) return;
    this.store.set(this._compoundKey(sessionId, uid, connectionId), {
      apiKey,
      expiresAt: Date.now() + this.ttlMs,
    });
  }

  get(sessionId, uid, connectionId) {
    if (!sessionId || !uid || !connectionId) return null;
    const key = this._compoundKey(sessionId, uid, connectionId);
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.apiKey;
  }

  delete(sessionId, uid, connectionId) {
    if (!sessionId || !uid || !connectionId) return;
    this.store.delete(this._compoundKey(sessionId, uid, connectionId));
  }

  clearUserSession(sessionId, uid) {
    const prefix = `${sessionId}:${uid}:`;
    for (const k of this.store.keys()) {
      if (k.startsWith(prefix)) this.store.delete(k);
    }
  }

  clearAllForUser(uid) {
    const needle = `:${uid}:`;
    for (const k of this.store.keys()) {
      if (k.includes(needle)) this.store.delete(k);
    }
  }
}

export const defaultSessionKeyStore = new SessionKeyStore();
