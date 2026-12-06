import dotenv from 'dotenv';
import { z } from 'zod';
import crypto from 'crypto';

dotenv.config();

const DEFAULT_DEV_KEY = crypto.createHash('sha256').update('zynor-humanize-dev-only-key-v1').digest('hex');

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),
  DATA_STORE_MODE: z.enum(['firestore', 'memory']).default('firestore'),
  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_SERVICE_ACCOUNT_BASE64: z.string().optional(),
  GOOGLE_APPLICATION_CREDENTIALS: z.string().optional(),
  ACTIVE_ENCRYPTION_KEY_VERSION: z.string().default('v1'),
  ENCRYPTION_KEYS_JSON: z.string().optional(),
  SESSION_SIGNING_SECRET: z.string().optional(),
  COOKIE_SECURE: z.string().optional(),
  ROUTER_MAX_FAILOVER_ATTEMPTS: z.coerce.number().int().min(1).max(10).default(4),
  ROUTER_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(3000).max(120000).default(25000),
  MAX_INPUT_CHARS: z.coerce.number().int().min(1000).max(100000).default(25000),
  ADMIN_SESSION_TIMEOUT_MINS: z.coerce.number().int().min(5).max(240).default(30),
  APP_PUBLIC_URL: z.string().default('https://zynor-humanize.web.app'),
});

const parsed = EnvSchema.parse(process.env);

// Security enforcement in production
if (parsed.NODE_ENV === 'production') {
  if (parsed.DATA_STORE_MODE !== 'firestore') {
    throw new Error('SECURITY VIOLATION: DATA_STORE_MODE must be "firestore" in production.');
  }
  if (!parsed.ENCRYPTION_KEYS_JSON) {
    throw new Error('SECURITY VIOLATION: ENCRYPTION_KEYS_JSON is required in production.');
  }
  if (!parsed.SESSION_SIGNING_SECRET || parsed.SESSION_SIGNING_SECRET.length < 32) {
    throw new Error('SECURITY VIOLATION: SESSION_SIGNING_SECRET (>= 32 chars) is required in production.');
  }
}

let encryptionKeys;
if (parsed.ENCRYPTION_KEYS_JSON) {
  encryptionKeys = JSON.parse(parsed.ENCRYPTION_KEYS_JSON);
} else {
  encryptionKeys = { v1: DEFAULT_DEV_KEY };
}

export const env = {
  ...parsed,
  isProduction: parsed.NODE_ENV === 'production',
  isTest: parsed.NODE_ENV === 'test',
  corsOrigins: parsed.CORS_ORIGINS.split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  encryptionKeys,
  sessionSigningSecret:
    parsed.SESSION_SIGNING_SECRET || 'zynor-dev-only-signing-secret-do-not-use-in-prod-32+',
  cookieSecure: parsed.NODE_ENV === 'production' || parsed.COOKIE_SECURE === 'true',
};
