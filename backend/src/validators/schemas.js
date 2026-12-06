import { z } from 'zod';
import { SUPPORTED_PROVIDERS, WRITING_STYLES, LENGTH_PREFERENCES } from '../config/constants.js';
import { env } from '../config/env.js';

export const registerProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  acceptedTerms: z.boolean().refine((v) => v === true, 'Terms acceptance is required.'),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  avatarUrl: z.string().trim().url().or(z.literal('')).optional().default(''),
});

export const totpCodeSchema = z.object({
  code: z.string().trim().min(4).max(20),
  isRecoveryCode: z.boolean().optional().default(false),
  trustDevice: z.boolean().optional().default(false),
});

export const addApiKeySchema = z.object({
  provider: z.enum(SUPPORTED_PROVIDERS),
  nickname: z.string().trim().min(1).max(80),
  apiKey: z.string().trim().min(10).max(512),
  selectedModel: z.string().trim().min(2).max(160),
  modelIsFree: z.boolean().optional(),
  storageMode: z.enum(['vault', 'session']).optional().default('vault'),
});

export const testRawKeySchema = z.object({
  provider: z.enum(SUPPORTED_PROVIDERS),
  apiKey: z.string().trim().min(10).max(512),
});

export const updateApiKeySchema = z.object({
  nickname: z.string().trim().min(1).max(80).optional(),
  selectedModel: z.string().trim().min(2).max(160).optional(),
  modelIsFree: z.boolean().optional(),
  enabled: z.boolean().optional(),
});

export const replaceSecretSchema = z.object({
  apiKey: z.string().trim().min(10).max(512),
});

export const reorderKeysSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1).max(100),
});

export const updatePreferencesSchema = z.object({
  providerPreferences: z
    .object({
      freeOnlyMode: z.boolean().optional(),
      allowPaidFallback: z.boolean().optional(),
      paidConsentConfirmed: z.boolean().optional(),
      autoFailover: z.boolean().optional(),
      notificationsEnabled: z.boolean().optional(),
      maxFailoverAttempts: z.number().int().min(1).max(8).optional(),
    })
    .optional(),
  modelPreferences: z
    .object({
      defaultStyle: z.enum(WRITING_STYLES).optional(),
      defaultLanguage: z.string().trim().min(2).max(40).optional(),
      defaultLength: z.enum(LENGTH_PREFERENCES).optional(),
      preserveMeaningDefault: z.boolean().optional(),
      documentRetentionDays: z.number().int().min(0).max(3650).optional(),
    })
    .optional(),
});

export const humanizeRequestSchema = z.object({
  text: z.string().trim().min(1, 'Input text cannot be empty.').max(env.MAX_INPUT_CHARS),
  style: z.enum(WRITING_STYLES).default('Professional'),
  length: z.enum(LENGTH_PREFERENCES).default('Similar'),
  language: z.string().trim().min(2).max(40).default('English'),
  preserveMeaning: z.boolean().default(true),
  preferredConnectionId: z.string().trim().optional(),
  regenerate: z.boolean().optional().default(false),
});

export const createDocumentSchema = z.object({
  title: z.string().trim().min(1).max(180),
  originalText: z.string().min(1).max(env.MAX_INPUT_CHARS),
  humanizedText: z.string().min(1).max(env.MAX_INPUT_CHARS * 2),
  style: z.string().trim().max(40).default('Professional'),
  length: z.string().trim().max(20).default('Similar'),
  language: z.string().trim().max(40).default('English'),
  preserveMeaning: z.boolean().default(true),
  provider: z.string().trim().max(40).default('unknown'),
  model: z.string().trim().max(160).default('unknown'),
  connectionId: z.string().nullable().optional(),
});

export const updateDocumentSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  humanizedText: z.string().min(1).max(env.MAX_INPUT_CHARS * 2).optional(),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['active', 'suspended']),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(3).max(140),
  message: z.string().trim().min(5).max(1500),
  severity: z.enum(['info', 'success', 'warning']).default('info'),
});

export const adminSettingsSchema = z.object({
  adminSessionTimeoutMins: z.number().int().min(5).max(240).optional(),
  maxKeysPerFreeUser: z.number().int().min(1).max(50).optional(),
  maintenanceMode: z.boolean().optional(),
});
