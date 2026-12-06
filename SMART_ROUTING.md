# Smart AI Routing Engine Specification

The **Smart AI Router** (`backend/src/services/routing/smartAiRouter.js`) manages multiple API keys, multiple providers, and multiple models while enforcing strict BYOK cost safety and resilient automatic failover.

---

## Step-by-Step Routing Pipeline

1. **Idempotency Guard**: Checks `Idempotency-Key` header via `IdempotencyManager`. Identical retries within 5 minutes return the cached response without invoking the provider again.
2. **Load Connections & Preferences**: Reads the user's `api_connections` ordered by `priority ASC` and `provider_preferences` (`freeOnlyMode` defaults to `true`, `allowPaidFallback` defaults to `false`).
3. **Eligibility Filtering**:
   - Disabled connections are skipped.
   - Connections previously marked `invalid` (401/403) are skipped automatically without retry loops.
   - Paid models (any non-`:free` OpenRouter model, non-free-eligible Gemini model, or any Anthropic model) are **strictly skipped** whenever `freeOnlyMode === true` OR `allowPaidFallback !== true` (logged as `status: 'skipped'`, `failureCode: 'PAID_MODEL_BLOCKED'`).
   - Connections in an active cooldown period are skipped until `cooldownUntil` expires.
4. **Priority Execution with Bounded Failover**:
   - Calls the highest-priority eligible connection with a bounded timeout (`ROUTER_REQUEST_TIMEOUT_MS`, default 25s).
   - Validates non-empty normalized output before committing success.
   - Between failover hops, applies capped exponential backoff with jitter (`400ms * 2^(hop-2) + jitter`, capped at `3.2s`) up to `maxFailoverAttempts` (default `4`).
5. **Failure Classification & Safe Handling**:
   - `429 Rate Limited` → 90s cooldown, fail over to next eligible connection.
   - `429 Free Quota Exhausted` → 15m cooldown, emit warning notification, fail over.
   - `401 Invalid Key / 403 Auth Failure` → mark connection `invalid` (1h cooldown), never retry that key, fail over to next key.
   - `402 Insufficient Credits` → 30m cooldown, fail over.
   - `404 Model Unavailable` → 5m cooldown, fail over.
   - `5xx Provider Unavailable` → 60s cooldown, fail over.
   - `AbortError / Timeout` on a **paid model** → **STOP IMMEDIATELY** (`UNCERTAIN_TIMEOUT`, HTTP 504). Never blindly resubmit paid calls whose outcome is uncertain, preventing duplicate charges.
6. **Telemetry & Failover Transparency**:
   - Records exact provider-reported tokens in `usage_records` and every attempt (`success`, `failed`, `skipped`) in `routing_history` without ever storing raw API keys.
   - When failover succeeds on a backup connection, returns `failover.occurred = true` so Humanizer Studio displays the failover notice naming the actual winning provider and model.
   - When all connected free options are unavailable in Free-Only Mode, returns HTTP 503 with:
     > `"All your connected free AI options are currently unavailable. Add another free provider or wait for your quota to reset."`
