# AI Provider Integration & REST API Reference

## Unified Provider Adapter Contract

Every AI provider adapter extends `BaseProviderAdapter` (`backend/src/adapters/base/BaseProviderAdapter.js`) and implements:

1. `validateConnection(apiKey)` — verifies credentials against the provider's lightweight auth/models endpoint.
2. `listModels(apiKey)` — dynamically retrieves live models and normalizes capabilities, context length, and `isFree` status.
3. `getModelCapabilities(modelId, apiKey)` — returns context & capability details for a model.
4. `humanize({ apiKey, modelId, systemPrompt, userPrompt, timeoutMs, idempotencyKey })` — executes the completion request with bounded timeout.
5. `normalizeResponse(raw)` — extracts `{ text, finishReason, providerRequestId, rateLimitRemaining }`.
6. `extractUsage(raw)` — extracts provider-reported `{ inputTokens, outputTokens, totalTokens, usageReliable }` without fabricating counts.
7. `extractPricing(raw, usage, modelMeta)` — reports `$0` for verified free models, provider-reported cost if available, or `null` when unavailable.
8. `classifyError(err)` — normalizes HTTP and network errors into deterministic router codes.

---

## Supported Providers

| Provider | Adapter | Endpoints Used | Free Model Rules |
|---|---|---|---|
| **OpenRouter** (Primary) | `OpenRouterAdapter` | `GET /api/v1/auth/key`, `GET /api/v1/models`, `POST /api/v1/chat/completions` | Marked `FREE` only when `id.endsWith(':free')` AND `pricing.prompt === 0 && pricing.completion === 0`. |
| **Google Gemini** | `GeminiAdapter` | `GET /v1beta/models`, `POST /v1beta/models/{model}:generateContent` | Eligible Flash models flagged `free-tier-eligible` (actual quota depends on user's AI Studio billing tier). |
| **Anthropic Claude** | `AnthropicAdapter` | `GET /v1/models`, `POST /v1/messages` | Strictly `isFree: false` (Paid API credits required; never advertised as guaranteed free). |

---

## Backend REST API Endpoints (`/api/v1`)

### Public
- `GET /api/v1/health` — Backend & database health check
- `GET /api/v1/public/legal` — Editable Privacy Policy and Terms of Service overrides

### Authentication & User 2FA
- `POST /api/v1/auth/register-profile` — Initialize user profile and default `freeOnlyMode: true` preferences
- `GET /api/v1/auth/me` — Fetch verified profile, role, and 2FA verification state
- `POST /api/v1/auth/session-sync` — Record login timestamp & audit event
- `POST /api/v1/auth/logout` — Clear HTTP-only 2FA and ephemeral Session-Only key cookies
- `POST /api/v1/auth/2fa/{setup,enable,verify,disable}` — Optional User TOTP 2FA lifecycle

### User Workspace
- `GET/PUT /api/v1/preferences` — Routing safeguards (`freeOnlyMode`, `allowPaidFallback` + explicit consent, `autoFailover`) & writing defaults
- `GET/POST/DELETE /api/v1/api-keys` — Multi-key CRUD & revoke all
- `POST /api/v1/api-keys/test-raw` & `POST /api/v1/api-keys/:id/test` — Live provider validation
- `PUT /api/v1/api-keys/reorder` — Persist drag-and-drop routing priority
- `PATCH /api/v1/api-keys/:id` & `PUT /api/v1/api-keys/:id/secret` — Update metadata or rotate secret key
- `GET /api/v1/models?refresh=true` — Dynamic provider model discovery
- `POST /api/v1/humanize` — Run Humanizer Studio via Smart AI Router (`Idempotency-Key` supported)
- `GET /api/v1/usage?period={daily|weekly|monthly}` — Token & request analytics
- `GET /api/v1/routing-history` — Chronological failover audit log
- `GET/POST/PATCH/DELETE /api/v1/documents` — Private document history
- `GET/PATCH/POST /api/v1/notifications` — In-app notification center
- `PATCH /api/v1/user/profile`, `POST /api/v1/user/onboarding/complete`, `DELETE /api/v1/user/account`

### Owner Admin (Requires `role === 'admin'` Claim + Verified Mandatory 2FA Session)
- `POST /api/v1/admin/auth/initiate` & `POST /api/v1/admin/auth/verify-2fa`
- `POST /api/v1/admin/auth/regenerate-recovery-codes`
- `GET /api/v1/admin/{dashboard,users,usage,system,reports,announcements,security-logs,settings}`
- `PATCH /api/v1/admin/users/:uid/status` — Suspend / Reactivate user
- `POST/DELETE /api/v1/admin/announcements` — Platform-wide broadcasts
- `PUT /api/v1/admin/settings` — Platform timeout, limits, and maintenance controls
