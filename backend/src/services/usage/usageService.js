import { COLLECTIONS, USER_MESSAGES } from '../../config/constants.js';

function getWindowStartMs(period) {
  const now = Date.now();
  if (period === 'daily') return now - 24 * 60 * 60 * 1000;
  if (period === 'monthly') return now - 30 * 24 * 60 * 60 * 1000;
  return now - 7 * 24 * 60 * 60 * 1000; // weekly default
}

export class UsageService {
  constructor(dataStore) {
    this.dataStore = dataStore;
  }

  async getUserUsageReport(uid, { period = 'weekly', connectionId = null } = {}) {
    const where = [['uid', '==', uid]];
    if (connectionId) where.push(['connectionId', '==', connectionId]);

    const allRecords = await this.dataStore.list(COLLECTIONS.USAGE_RECORDS, {
      where,
      orderBy: { field: 'createdAt', direction: 'desc' },
    });

    const cutoffMs = getWindowStartMs(period);
    const todayBucket = new Date().toISOString().slice(0, 10);

    const inPeriod = allRecords.filter(
      (r) => r.createdAt && new Date(r.createdAt).getTime() >= cutoffMs
    );

    let inputTokens = 0;
    let outputTokens = 0;
    let totalTokens = 0;
    let wordsProcessed = 0;
    let estimatedCostUsd = 0;
    let hasReliableCost = false;
    let freeRequestsToday = 0;
    let latestQuotaNote = USER_MESSAGES.QUOTA_UNAVAILABLE;

    const seriesMap = new Map();
    const providerMap = new Map();
    const modelMap = new Map();
    const connMap = new Map();

    for (const r of allRecords) {
      if (r.isFreeModel && r.dateBucket === todayBucket) {
        freeRequestsToday += 1;
      }
    }

    for (const r of inPeriod) {
      inputTokens += r.inputTokens || 0;
      outputTokens += r.outputTokens || 0;
      totalTokens += r.totalTokens || 0;
      wordsProcessed += r.wordsProcessed || 0;

      if (r.estimatedCostUsd != null) {
        estimatedCostUsd += Number(r.estimatedCostUsd);
        hasReliableCost = true;
      }
      if (r.quotaNote && r.quotaNote !== USER_MESSAGES.QUOTA_UNAVAILABLE && latestQuotaNote === USER_MESSAGES.QUOTA_UNAVAILABLE) {
        latestQuotaNote = r.quotaNote;
      }

      const bucket = r.dateBucket || (r.createdAt ? r.createdAt.slice(0, 10) : 'unknown');
      const sPrev = seriesMap.get(bucket) || {
        label: bucket,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        requests: 0,
      };
      sPrev.inputTokens += r.inputTokens || 0;
      sPrev.outputTokens += r.outputTokens || 0;
      sPrev.totalTokens += r.totalTokens || 0;
      sPrev.requests += 1;
      seriesMap.set(bucket, sPrev);

      const pPrev = providerMap.get(r.provider) || {
        provider: r.provider,
        requests: 0,
        totalTokens: 0,
      };
      pPrev.requests += 1;
      pPrev.totalTokens += r.totalTokens || 0;
      providerMap.set(r.provider, pPrev);

      const mKey = `${r.provider}::${r.model}`;
      const mPrev = modelMap.get(mKey) || {
        provider: r.provider,
        model: r.model,
        requests: 0,
        totalTokens: 0,
        estimatedCostUsd: r.isFreeModel ? 0 : null,
      };
      mPrev.requests += 1;
      mPrev.totalTokens += r.totalTokens || 0;
      if (r.estimatedCostUsd != null) {
        mPrev.estimatedCostUsd = Number(((mPrev.estimatedCostUsd || 0) + Number(r.estimatedCostUsd)).toFixed(8));
      }
      modelMap.set(mKey, mPrev);

      const cKey = r.connectionId || r.connectionNickname || 'unknown';
      const cPrev = connMap.get(cKey) || {
        connectionId: r.connectionId,
        connectionNickname: r.connectionNickname || 'Unknown Key',
        provider: r.provider,
        requests: 0,
        totalTokens: 0,
        lastUsedAt: r.createdAt,
      };
      cPrev.requests += 1;
      cPrev.totalTokens += r.totalTokens || 0;
      if (r.createdAt && (!cPrev.lastUsedAt || r.createdAt > cPrev.lastUsedAt)) {
        cPrev.lastUsedAt = r.createdAt;
      }
      connMap.set(cKey, cPrev);
    }

    const series = Array.from(seriesMap.values()).sort((a, b) => a.label.localeCompare(b.label));

    return {
      period,
      summary: {
        inputTokens,
        outputTokens,
        totalTokens,
        totalRequests: inPeriod.length,
        freeRequestsToday,
        wordsProcessed,
        estimatedCostUsd: hasReliableCost ? Number(estimatedCostUsd.toFixed(6)) : null,
        quotaStatusNote: latestQuotaNote,
      },
      series,
      byProvider: Array.from(providerMap.values()),
      byModel: Array.from(modelMap.values()).sort((a, b) => b.totalTokens - a.totalTokens),
      byConnection: Array.from(connMap.values()).sort((a, b) => b.totalTokens - a.totalTokens),
    };
  }

  async getRoutingHistory(uid, { limit = 50 } = {}) {
    return this.dataStore.list(COLLECTIONS.ROUTING_HISTORY, {
      where: [['uid', '==', uid]],
      orderBy: { field: 'createdAt', direction: 'desc' },
      limit,
    });
  }
}
