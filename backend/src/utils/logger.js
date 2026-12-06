import pino from 'pino';
import { env } from '../config/env.js';

// Strict sensitive-field redaction — raw API keys, auth headers, cookies, TOTP secrets, and recovery codes are NEVER logged.
export const logger = pino({
  level: env.isTest ? 'silent' : env.isProduction ? 'info' : 'debug',
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.headers["x-api-key"]',
      'res.headers["set-cookie"]',
      '*.apiKey',
      '*.api_key',
      '*.secret',
      '*.totpSecret',
      '*.totpSecretEncrypted',
      '*.ciphertext',
      '*.password',
      '*.token',
      '*.recoveryCodes',
      'apiKey',
      'authorization',
      'cookie',
    ],
    censor: '[REDACTED]',
  },
  base: { service: 'zynor-humanize-api', version: '1.0.0' },
});
