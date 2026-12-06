import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { createApp } from './app.js';

const { app } = createApp();

app.listen(env.PORT, () => {
  logger.info(
    { port: env.PORT, env: env.NODE_ENV, dataStoreMode: env.DATA_STORE_MODE },
    'ZYNOR HUMANIZE API server listening'
  );
});
