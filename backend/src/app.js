import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { createDataStore } from './repositories/dataStore.js';
import { defaultKeyVault } from './services/encryption/keyVaultService.js';
import { defaultSessionKeyStore } from './services/encryption/sessionKeyStore.js';
import { AdapterRegistry } from './services/providers/adapterRegistry.js';
import { ModelCatalogService } from './services/providers/modelCatalogService.js';
import { ApiKeyService } from './services/providers/apiKeyService.js';
import { IdempotencyManager } from './services/routing/idempotencyManager.js';
import { SmartAiRouter } from './services/routing/smartAiRouter.js';
import { HumanizerService } from './services/humanizer/humanizerService.js';
import { UsageService } from './services/usage/usageService.js';
import { DocumentService } from './services/documents/documentService.js';
import { NotificationService } from './services/notifications/notificationService.js';
import { SecurityAuditService } from './services/admin/securityAuditService.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { globalLimiter } from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createAuthController } from './controllers/authController.js';
import { createUserController } from './controllers/userController.js';
import { createApiKeyController } from './controllers/apiKeyController.js';
import { createModelsController } from './controllers/modelsController.js';
import { createHumanizerController } from './controllers/humanizerController.js';
import { createUsageController } from './controllers/usageController.js';
import { createDocumentController } from './controllers/documentController.js';
import { createAdminController } from './controllers/adminController.js';
import { createV1Router } from './routes/v1Router.js';

export function createApp({
  dataStore = createDataStore(),
  keyVault = defaultKeyVault,
  sessionKeyStore = defaultSessionKeyStore,
  adapterRegistry = new AdapterRegistry(),
  tokenVerifier = null,
  sleepFn = undefined,
} = {}) {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // Strict CORS configuration
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (env.corsOrigins.includes(origin)) return callback(null, true);
        return callback(new Error('Origin not allowed by CORS policy'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '150kb' }));
  app.use(globalLimiter);

  if (!env.isTest) {
    app.use(pinoHttp({ logger }));
  }

  // Wire independent service graph
  const notificationService = new NotificationService(dataStore);
  const auditService = new SecurityAuditService(dataStore);
  const modelCatalog = new ModelCatalogService(adapterRegistry);
  const apiKeyService = new ApiKeyService({
    dataStore,
    keyVault,
    sessionKeyStore,
    adapterRegistry,
    modelCatalog,
    notificationService,
  });
  const idempotencyManager = new IdempotencyManager();
  const smartAiRouter = new SmartAiRouter({
    dataStore,
    apiKeyService,
    adapterRegistry,
    idempotencyManager,
    notificationService,
    ...(sleepFn ? { sleepFn } : {}),
  });
  const humanizerService = new HumanizerService({ smartAiRouter });
  const usageService = new UsageService(dataStore);
  const documentService = new DocumentService(dataStore);

  const authMiddleware = createAuthMiddleware({ dataStore, tokenVerifier });

  const controllers = {
    auth: createAuthController({
      dataStore,
      keyVault,
      sessionKeyStore,
      auditService,
      notificationService,
    }),
    user: createUserController({
      dataStore,
      sessionKeyStore,
      notificationService,
      auditService,
    }),
    apiKeys: createApiKeyController({ apiKeyService }),
    models: createModelsController({ modelCatalog, apiKeyService }),
    humanizer: createHumanizerController({ humanizerService, dataStore }),
    usage: createUsageController({ usageService }),
    documents: createDocumentController({ documentService }),
    admin: createAdminController({
      dataStore,
      keyVault,
      auditService,
      notificationService,
    }),
  };

  app.use('/api/v1', createV1Router({ dataStore, authMiddleware, controllers }));

  app.use((_req, res) => {
    res.status(404).json({ code: 'NOT_FOUND', message: 'API route not found.' });
  });

  app.use(errorHandler);

  return {
    app,
    services: {
      dataStore,
      keyVault,
      sessionKeyStore,
      adapterRegistry,
      modelCatalog,
      apiKeyService,
      smartAiRouter,
      humanizerService,
      usageService,
      documentService,
      notificationService,
      auditService,
    },
  };
}
