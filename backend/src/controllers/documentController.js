export function createDocumentController({ documentService }) {
  return {
    list: async (req, res, next) => {
      try {
        const limit = Math.min(Number(req.query.limit) || 100, 200);
        const result = await documentService.list(req.auth.uid, { limit });
        return res.json(result);
      } catch (err) {
        return next(err);
      }
    },

    create: async (req, res, next) => {
      try {
        const doc = await documentService.create(req.auth.uid, req.validatedBody);
        return res.status(201).json({ document: doc });
      } catch (err) {
        return next(err);
      }
    },

    update: async (req, res, next) => {
      try {
        const doc = await documentService.update(req.auth.uid, req.params.id, req.validatedBody);
        return res.json({ document: doc });
      } catch (err) {
        return next(err);
      }
    },

    remove: async (req, res, next) => {
      try {
        const result = await documentService.delete(req.auth.uid, req.params.id);
        return res.json(result);
      } catch (err) {
        return next(err);
      }
    },
  };
}
