import { v4 as uuidv4 } from 'uuid';
import { COLLECTIONS, ERROR_CODES, USER_MESSAGES } from '../../config/constants.js';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/errors.js';

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function countWords(text) {
  const trimmed = String(text || '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/**
 * SMART AI ROUTER (Sections 15, 16, 17, 21)
 * Independent routing & failover engine decoupled from any single AI provider's response format.
 */
export class SmartAiRouter {
  constructor({
    dataStore,
    apiKeyService,
    adapterRegistry,
    idempotencyManager,
    notificationService,
    sleepFn = defaultSleep,
    maxAttempts = env.ROUTER_MAX_FAILOVER_ATTEMPTS,
    timeoutMs = env.ROUTER_REQUEST_TIMEOUT_MS,
  }) {
    this.dataStore = dataStore;
    this.apiKeyService = apiKeyService;
    this.adapterRegistry = adapterRegistry;
    this.idempotencyManager = idempotencyManager;
    this.notificationService = notificationService;
    this.sleepFn = sleepFn;
    this.maxAttempts = maxAttempts;
    this.timeoutMs = timeoutMs;
  }

  async routeHumanization({
    uid,
    sessionId = null,
    idempotencyKey = null,
    systemPrompt,
    userPrompt,
    originalText,
    preferredConnectionId = null,
  }) {
    return this.idempotencyManager.run(uid, idempotencyKey, () =>
      this._executeRouting({
        uid,
        sessionId,
        idempotencyKey,
        systemPrompt,
        userPrompt,
        originalText,
        preferredConnectionId,
      })
    );
  }

  async _executeRouting({
    uid,
    sessionId,
    idempotencyKey,
    systemPrompt,
    userPrompt,
    originalText,
    preferredConnectionId,
  }) {
    const requestId = uuidv4();
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    const [connections, rawPrefs] = await Promise.all([
      this.dataStore.list(COLLECTIONS.API_CONNECTIONS, {
        where: [['uid', '==', uid]],
        orderBy: { field: 'priority', direction: 'asc' },
      }),
      this.dataStore.get(COLLECTIONS.PROVIDER_PREFERENCES, uid),
    ]);

    const prefs = {
      freeOnlyMode: rawPrefs?.freeOnlyMode !== undefined ? Boolean(rawPrefs.freeOnlyMode) : true,
      allowPaidFallback: Boolean(rawPrefs?.allowPaidFallback),
      autoFailover: rawPrefs?.autoFailover !== undefined ? Boolean(rawPrefs.autoFailover) : true,
      maxFailoverAttempts: Math.min(rawPrefs?.maxFailoverAttempts || this.maxAttempts, 8),
    };

    // Order connections: preferredConnectionId first (if explicitly chosen), then user priority
    let ordered = [...connections];
    if (preferredConnectionId) {
      const idx = ordered.findIndex((c) => c.id === preferredConnectionId);
      if (idx > 0) {
        const [picked] = ordered.splice(idx, 1);
        ordered.unshift(picked);
      }
    }

    const attempts = [];
    const eligible = [];
    let blockedPaidCount = 0;
    let cooldownFreeCount = 0;

    for (const conn of ordered) {
      if (!conn.enabled) {
        continue;
      }

      // Skip invalid keys automatically (do not retry permanent auth failures)
      if (conn.status === 'invalid') {
        attempts.push({
          connectionId: conn.id,
          nickname: conn.nickname,
          provider: conn.provider,
          model: conn.selectedModel,
          status: 'skipped',
          failureCode: ERROR_CODES.INVALID_API_KEY,
          reason: 'Connection marked invalid; replace or test API key.',
          timestamp: new Date().toISOString(),
        });
        continue;
      }

      // Enforce Free-Only Mode and Paid-Model Permission strictly
      const isPaidModel = !conn.modelIsFree || conn.provider === 'anthropic';
      if (isPaidModel && (prefs.freeOnlyMode || !prefs.allowPaidFallback)) {
        blockedPaidCount += 1;
        attempts.push({
          connectionId: conn.id,
          nickname: conn.nickname,
          provider: conn.provider,
          model: conn.selectedModel,
          status: 'skipped',
          failureCode: ERROR_CODES.PAID_MODEL_BLOCKED,
          reason: USER_MESSAGES.PAID_MODEL_BLOCKED,
          timestamp: new Date().toISOString(),
        });
        continue;
      }

      // Enforce active cooldown periods
      if (conn.cooldownUntil && nowMs < new Date(conn.cooldownUntil).getTime()) {
        if (!isPaidModel) cooldownFreeCount += 1;
        attempts.push({
          connectionId: conn.id,
          nickname: conn.nickname,
          provider: conn.provider,
          model: conn.selectedModel,
          status: 'skipped',
          failureCode: ERROR_CODES.RATE_LIMITED,
          reason: `In temporary cooldown until ${new Date(conn.cooldownUntil).toLocaleTimeString()}.`,
          timestamp: new Date().toISOString(),
        });
        continue;
      }

      eligible.push(conn);
    }

    if (eligible.length === 0) {
      let code = ERROR_CODES.NO_ELIGIBLE_MODEL;
      let message = USER_MESSAGES.NO_ELIGIBLE_MODEL;

      if (prefs.freeOnlyMode && (cooldownFreeCount > 0 || connections.some((c) => c.enabled && c.modelIsFree))) {
        code = ERROR_CODES.ALL_FREE_EXHAUSTED;
        message = USER_MESSAGES.ALL_FREE_EXHAUSTED;
      } else if (blockedPaidCount > 0 && connections.filter((c) => c.enabled).length === blockedPaidCount) {
        code = ERROR_CODES.PAID_MODEL_BLOCKED;
        message = USER_MESSAGES.PAID_MODEL_BLOCKED;
      }

      await this._saveRoutingHistory({
        requestId,
        uid,
        idempotencyKey,
        finalStatus: 'failed',
        successfulProvider: null,
        successfulModel: null,
        totalAttempts: attempts.length,
        failoverOccurred: false,
        attempts,
        inputTokens: 0,
        outputTokens: 0,
        estimatedCostUsd: null,
        createdAt: nowIso,
      });

      if (code === ERROR_CODES.ALL_FREE_EXHAUSTED) {
        await this.notificationService.notifyUser(uid, {
          type: 'all_free_unavailable',
          severity: 'warning',
          title: 'All Free AI Options Unavailable',
          message: USER_MESSAGES.ALL_FREE_EXHAUSTED,
        });
      }

      throw new AppError(message, { status: 503, code });
    }

    const attemptLimit = prefs.autoFailover ? Math.min(prefs.maxFailoverAttempts, eligible.length) : 1;
    let lastError = null;
    let executions = 0;

    for (let i = 0; i < eligible.length && executions < attemptLimit; i += 1) {
      const conn = eligible[i];
      executions += 1;
      const attemptStart = Date.now();

      // Exponential backoff with jitter between failover hops (not before first attempt)
      if (executions > 1) {
        const baseDelay = Math.min(400 * 2 ** (executions - 2), 3200);
        const jitter = Math.floor(Math.random() * 150);
        await this.sleepFn(baseDelay + jitter);
      }

      const rawKey = await this.apiKeyService.resolveSecret(uid, conn, sessionId);
      if (!rawKey) {
        attempts.push({
          connectionId: conn.id,
          nickname: conn.nickname,
          provider: conn.provider,
          model: conn.selectedModel,
          status: 'skipped',
          failureCode: ERROR_CODES.INVALID_API_KEY,
          reason: 'Session-only API key is no longer active in this session.',
          timestamp: new Date().toISOString(),
        });
        continue;
      }

      const adapter = this.adapterRegistry.get(conn.provider);

      try {
        const providerResult = await adapter.humanize({
          apiKey: rawKey,
          modelId: conn.selectedModel,
          systemPrompt,
          userPrompt,
          timeoutMs: this.timeoutMs,
          idempotencyKey: idempotencyKey ? `${idempotencyKey}-${conn.id}` : undefined,
        });

        const normalized = adapter.normalizeResponse(providerResult);
        if (!normalized.text) {
          const emptyErr = new Error('Provider returned an empty response.');
          emptyErr.status = 502;
          throw emptyErr;
        }

        const usage = adapter.extractUsage(providerResult);
        const pricing = adapter.extractPricing(providerResult, usage, {
          id: conn.selectedModel,
          isFree: conn.modelIsFree,
        });

        const latencyMs = Date.now() - attemptStart;
        const successTs = new Date().toISOString();

        attempts.push({
          connectionId: conn.id,
          nickname: conn.nickname,
          provider: conn.provider,
          model: conn.selectedModel,
          status: 'success',
          failureCode: null,
          reason: 'Completed successfully',
          latencyMs,
          timestamp: successTs,
        });

        const failoverOccurred = attempts.some((a) => a.status === 'failed' || a.status === 'skipped');

        // Update connection health metadata
        await this.dataStore.update(COLLECTIONS.API_CONNECTIONS, conn.id, {
          status: 'connected',
          cooldownUntil: null,
          lastUsedAt: successTs,
          updatedAt: successTs,
        });

        // Record immutable usage telemetry (honest provider-reported metadata only)
        const dateBucket = successTs.slice(0, 10);
        await this.dataStore.create(COLLECTIONS.USAGE_RECORDS, {
          uid,
          requestId,
          connectionId: conn.id,
          connectionNickname: conn.nickname,
          provider: conn.provider,
          model: conn.selectedModel,
          isFreeModel: Boolean(conn.modelIsFree),
          inputTokens: usage.inputTokens ?? 0,
          outputTokens: usage.outputTokens ?? 0,
          totalTokens: usage.totalTokens ?? 0,
          usageReliable: usage.usageReliable,
          estimatedCostUsd: pricing.estimatedCostUsd,
          pricingSource: pricing.pricingSource,
          wordsProcessed: countWords(normalized.text),
          rateLimitRemaining: normalized.rateLimitRemaining,
          quotaNote: normalized.rateLimitRemaining
            ? `Remaining requests reported: ${normalized.rateLimitRemaining}`
            : USER_MESSAGES.QUOTA_UNAVAILABLE,
          dateBucket,
          createdAt: successTs,
        });

        await this._saveRoutingHistory({
          requestId,
          uid,
          idempotencyKey,
          finalStatus: 'success',
          successfulProvider: conn.provider,
          successfulModel: conn.selectedModel,
          totalAttempts: attempts.length,
          failoverOccurred,
          attempts,
          inputTokens: usage.inputTokens ?? 0,
          outputTokens: usage.outputTokens ?? 0,
          estimatedCostUsd: pricing.estimatedCostUsd,
          createdAt: successTs,
        });

        if (failoverOccurred) {
          await this.notificationService.notifyUser(uid, {
            type: 'automatic_model_switch',
            severity: 'info',
            title: 'Automatic AI Model Switch',
            message: `Previous connection was unavailable. Switched to ${conn.provider} (${conn.selectedModel}).`,
            metadata: { requestId, provider: conn.provider, model: conn.selectedModel },
          });
        }

        return {
          requestId,
          humanizedText: normalized.text,
          provider: conn.provider,
          model: conn.selectedModel,
          connectionId: conn.id,
          connectionNickname: conn.nickname,
          usage,
          estimatedCostUsd: pricing.estimatedCostUsd,
          pricingSource: pricing.pricingSource,
          quotaNote: normalized.rateLimitRemaining
            ? `Remaining requests reported: ${normalized.rateLimitRemaining}`
            : USER_MESSAGES.QUOTA_UNAVAILABLE,
          failover: {
            occurred: failoverOccurred,
            totalAttempts: attempts.length,
            message: failoverOccurred
              ? 'Your previous AI connection became temporarily unavailable. ZYNOR HUMANIZE switched to your next eligible model.'
              : null,
          },
          wordsOriginal: countWords(originalText),
          wordsOutput: countWords(normalized.text),
        };
      } catch (err) {
        const classified = adapter.classifyError(err);
        const latencyMs = Date.now() - attemptStart;
        lastError = classified;

        attempts.push({
          connectionId: conn.id,
          nickname: conn.nickname,
          provider: conn.provider,
          model: conn.selectedModel,
          status: 'failed',
          failureCode: classified.code,
          reason: classified.userMessage,
          latencyMs,
          timestamp: new Date().toISOString(),
        });

        // Update connection cooldown / invalid status
        const connPatch = { updatedAt: new Date().toISOString() };
        if (classified.markConnectionStatus) {
          connPatch.status = classified.markConnectionStatus;
        }
        if (classified.cooldownSeconds) {
          connPatch.cooldownUntil = new Date(Date.now() + classified.cooldownSeconds * 1000).toISOString();
        }
        await this.dataStore.update(COLLECTIONS.API_CONNECTIONS, conn.id, connPatch);

        if (classified.code === ERROR_CODES.FREE_QUOTA_EXHAUSTED) {
          await this.notificationService.notifyUser(uid, {
            type: 'free_quota_exhausted',
            severity: 'warning',
            title: 'Free Model Quota Reached',
            message: `${conn.nickname} (${conn.selectedModel}) reached its free allowance.`,
            metadata: { connectionId: conn.id },
          });
        }

        // CRITICAL SAFETY: Do NOT blindly retry uncertain timeout outcomes on paid models
        // to prevent duplicate processing and unexpected charges!
        const isPaid = !conn.modelIsFree || conn.provider === 'anthropic';
        if (classified.uncertainOutcome && isPaid) {
          await this._saveRoutingHistory({
            requestId,
            uid,
            idempotencyKey,
            finalStatus: 'failed',
            successfulProvider: null,
            successfulModel: null,
            totalAttempts: attempts.length,
            failoverOccurred: false,
            attempts,
            inputTokens: 0,
            outputTokens: 0,
            estimatedCostUsd: null,
            createdAt: new Date().toISOString(),
          });
          throw new AppError(USER_MESSAGES.UNCERTAIN_TIMEOUT, {
            status: 504,
            code: ERROR_CODES.UNCERTAIN_TIMEOUT,
          });
        }

        if (!prefs.autoFailover || !classified.retryable) {
          break;
        }
      }
    }

    // All attempted connections failed
    await this._saveRoutingHistory({
      requestId,
      uid,
      idempotencyKey,
      finalStatus: 'failed',
      successfulProvider: null,
      successfulModel: null,
      totalAttempts: attempts.length,
      failoverOccurred: attempts.length > 1,
      attempts,
      inputTokens: 0,
      outputTokens: 0,
      estimatedCostUsd: null,
      createdAt: new Date().toISOString(),
    });

    if (prefs.freeOnlyMode) {
      await this.notificationService.notifyUser(uid, {
        type: 'all_free_unavailable',
        severity: 'warning',
        title: 'All Free AI Connections Unavailable',
        message: USER_MESSAGES.ALL_FREE_EXHAUSTED,
      });
      throw new AppError(USER_MESSAGES.ALL_FREE_EXHAUSTED, {
        status: 503,
        code: ERROR_CODES.ALL_FREE_EXHAUSTED,
      });
    }

    throw new AppError(lastError?.userMessage || USER_MESSAGES.PROVIDER_UNAVAILABLE, {
      status: 503,
      code: lastError?.code || ERROR_CODES.PROVIDER_UNAVAILABLE,
    });
  }

  async _saveRoutingHistory(entry) {
    // Strictly never store raw API keys in routing history
    return this.dataStore.create(COLLECTIONS.ROUTING_HISTORY, entry);
  }
}
