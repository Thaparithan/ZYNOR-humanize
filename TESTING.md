# Testing & Quality Assurance Guide

## Automated Test Commands

```bash
# Run Backend Suite (Vitest + Supertest)
npm run test:backend

# Run Frontend Suite (Vitest + React Testing Library + jsdom)
npm run test:frontend

# Production Bundle Build Verification
npm run build
```

---

## Automated Test Matrix (29 Passing Tests)

### Backend (`backend/tests/` — 5 files, 19 tests)
1. **`phase2-3-auth-security.test.js`** (6 tests)
   - AES-256-GCM encryption/decryption, AAD cross-user tamper rejection, key version rotation (`v1` → `v2`)
   - API key masking and log string redaction (`sk-or-*`, `AIza*`)
   - Ephemeral `SessionKeyStore` isolation and clearing
   - RFC 6238 TOTP validation and single-use backup recovery code enforcement
   - Signed HTTP-only session token verification, tamper rejection, and expiry rejection
   - Admin RBAC middleware rejection, `security_events` logging, and mandatory Admin 2FA gate
2. **`phase5-6-keys-adapters.test.js`** (3 tests)
   - Multiple API keys across OpenRouter, Gemini, and Anthropic; encrypted storage; duplicate connection rejection; priority reorder; secret replacement & purge
   - Session-only key mode with zero database secret persistence
   - OpenRouter, Gemini, and Anthropic response normalization, usage extraction, `FREE` vs `PAID` accuracy, and 8-class error classification
3. **`phase7-8-routing-humanizer.test.js`** (5 tests)
   - Free-Only Mode skips paid Anthropic P1, fails over across OpenRouter 429 + 503 to Gemini P4, records full `routing_history` with zero raw keys, and deduplicates `Idempotency-Key` retries
   - All-free exhaustion returns exact Section 16 user message
   - Paid model authorization requires explicit consent; uncertain timeout on paid model aborts immediately without duplicate retry
   - Permanent 401 invalid API key marked `invalid` and skipped on subsequent calls
   - Humanizer prompt builder enforces all 12 editorial rules (incl. Tamil/Sinhala) and rejects empty input
4. **`phase9-10-e2e-api.test.js`** (2 tests)
   - Token usage attribution, OpenRouter `:free` daily request count, honest `"Remaining quota unavailable from provider."` display, document CRUD cross-user isolation, and full account deletion purge
   - Full Admin E2E: non-admin `403`, unverified admin `403`, real TOTP login → Dashboard, aggregate Usage (zero raw keys), Announcements broadcast to user notifications, User suspension, and immutable `admin_logs`
5. **`phase11-security-hardening.test.js`** (3 tests)
   - Helmet security headers, unauthenticated `401` without stack leakage, clean `404`
   - Firestore zero-trust rules verification (secret vaults denied, role escalation blocked)
   - Static frontend audit verifying zero API key persistence in `localStorage`/`sessionStorage`

### Frontend (`frontend/src/tests/` — 2 files, 10 tests)
1. **`publicPages.test.jsx`** (7 tests)
   - Landing Page headline, interactive Studio preview style switching, zero detector-bypass claims
   - Pricing BYOK disclosure & tiers
   - FAQ accordion interaction
   - Privacy Policy third-party provider processing disclosure
   - Terms of Service subscription vs API credit clarity
   - Auth guard redirect (`/app/dashboard` → `/login`) and Admin guard redirect (`/admin/dashboard` → `/admin/login`)
2. **`appFlows.test.jsx`** (3 tests)
   - Humanizer Studio sample loading, humanization submit, automatic failover banner, and live token telemetry
   - API Learning Centre 12-step OpenRouter guide, spending warning, and Anthropic paid disclosure tab
   - Settings Paid Model Fallback explicit consent modal and Dark/Light theme toggle

---

## Responsive Layout Verification Checklist
Verify zero horizontal overflow and adaptive layout at:
- `360px` & `390px` (Mobile: slide-over menu, single-column stacked Studio editor, touch-friendly controls)
- `768px` & `1024px` (Tablet: collapsible drawer, responsive grids)
- `1440px` & `1920px` (Desktop: full fixed sidebar, spacious dashboard, two-column Studio editor)
