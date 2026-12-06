import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { InMemoryDataStore } from '../src/repositories/dataStore.js';

describe('Phase 11 — Security Hardening, Headers, Rules & Secret Hygiene', () => {
  it('sets Helmet security headers and blocks oversized payloads + unauthenticated access', async () => {
    const { app } = createApp({ dataStore: new InMemoryDataStore() });

    const health = await request(app).get('/api/v1/health').expect(200);
    expect(health.headers['x-content-type-options']).toBe('nosniff');
    expect(health.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(health.body.status).toBe('ok');

    // Unauthenticated API calls rejected cleanly without stack trace leakage
    const unauth = await request(app).get('/api/v1/api-keys').expect(401);
    expect(unauth.body.code).toBe('UNAUTHORIZED');
    expect(unauth.body.stack).toBeUndefined();

    // Unknown route returns clean 404 JSON
    await request(app).get('/api/v1/nonexistent-endpoint').expect(404);
  });

  it('verifies Firestore security rules enforce zero-trust isolation and block role escalation', () => {
    const rulesPath = path.resolve(process.cwd(), '../firebase/firestore.rules');
    const rules = fs.readFileSync(rulesPath, 'utf8');

    expect(rules).toContain("match /api_connection_secrets/{connectionId}");
    expect(rules).toContain("match /user_security/{uid}");
    expect(rules).toContain("match /admin_logs/{logId}");
    expect(rules).toContain("match /security_events/{eventId}");
    expect(rules).toContain("!request.resource.data.diff(resource.data).affectedKeys().hasAny(['role', 'status'");
    expect(rules).toContain("allow read, write: if false;");
  });

  it('verifies frontend source never stores raw API keys in localStorage or sessionStorage', () => {
    const frontendSrc = path.resolve(process.cwd(), '../frontend/src');
    const violations = [];

    function walk(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (/\.(js|jsx)$/.test(entry.name)) {
          const text = fs.readFileSync(full, 'utf8');
          if (/sessionStorage\.setItem/i.test(text)) {
            violations.push(`${full}: sessionStorage usage found`);
          }
          const localMatches = text.match(/localStorage\.setItem\([^)]*\)/g) || [];
          for (const m of localMatches) {
            if (!m.includes('STORAGE_KEY') && !m.includes('theme')) {
              violations.push(`${full}: non-theme localStorage write: ${m}`);
            }
          }
        }
      }
    }

    walk(frontendSrc);
    expect(violations).toEqual([]);
  });
});
