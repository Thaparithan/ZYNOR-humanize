export function createUsageController({ usageService }) {
  return {
    getUsage: async (req, res, next) => {
      try {
        const period = ['daily', 'weekly', 'monthly'].includes(req.query.period)
          ? req.query.period
          : 'weekly';
        const connectionId = req.query.connectionId ? String(req.query.connectionId) : null;
        const report = await usageService.getUserUsageReport(req.auth.uid, { period, connectionId });
        return res.json(report);
      } catch (err) {
        return next(err);
      }
    },

    getRoutingHistory: async (req, res, next) => {
      try {
        const limit = Math.min(Number(req.query.limit) || 50, 200);
        const history = await usageService.getRoutingHistory(req.auth.uid, { limit });
        return res.json({ history });
      } catch (err) {
        return next(err);
      }
    },
  };
}
