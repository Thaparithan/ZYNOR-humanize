export const COLLECTIONS = {
  USERS: 'users',
  USER_SECURITY: 'user_security',
  API_CONNECTIONS: 'api_connections',
  API_CONNECTION_SECRETS: 'api_connection_secrets',
  PROVIDER_PREFERENCES: 'provider_preferences',
  MODEL_PREFERENCES: 'model_preferences',
  DOCUMENTS: 'documents',
  USAGE_RECORDS: 'usage_records',
  ROUTING_HISTORY: 'routing_history',
  SUBSCRIPTIONS: 'subscriptions',
  NOTIFICATIONS: 'notifications',
  SYSTEM_SETTINGS: 'system_settings',
  ADMIN_LOGS: 'admin_logs',
  SECURITY_EVENTS: 'security_events',
  ANNOUNCEMENTS: 'announcements',
};

export const SUPPORTED_PROVIDERS = ['openrouter', 'gemini', 'anthropic'];

export const WRITING_STYLES = [
  'Professional',
  'Academic',
  'Conversational',
  'Casual',
  'Simple English',
  'Creative',
  'Concise',
];

export const LENGTH_PREFERENCES = ['Shorter', 'Similar', 'Longer'];

export const ERROR_CODES = {
  INVALID_API_KEY: 'INVALID_API_KEY',
  AUTH_FAILURE: 'AUTH_FAILURE',
  RATE_LIMITED: 'RATE_LIMITED',
  FREE_QUOTA_EXHAUSTED: 'FREE_QUOTA_EXHAUSTED',
  INSUFFICIENT_CREDITS: 'INSUFFICIENT_CREDITS',
  PROVIDER_UNAVAILABLE: 'PROVIDER_UNAVAILABLE',
  MODEL_UNAVAILABLE: 'MODEL_UNAVAILABLE',
  TEMPORARY_ERROR: 'TEMPORARY_ERROR',
  UNCERTAIN_TIMEOUT: 'UNCERTAIN_TIMEOUT',
  NO_ELIGIBLE_MODEL: 'NO_ELIGIBLE_MODEL',
  ALL_FREE_EXHAUSTED: 'ALL_FREE_EXHAUSTED',
  PAID_MODEL_BLOCKED: 'PAID_MODEL_BLOCKED',
};

// Standardized user-safe messages (Section 30 & Section 16)
export const USER_MESSAGES = {
  INVALID_API_KEY: 'Your API key is invalid. Please check your provider settings.',
  AUTH_FAILURE: 'Authentication failed with your API provider. Please verify your API key permissions.',
  RATE_LIMITED: 'This model has reached its current request limit. Trying another eligible connection.',
  FREE_QUOTA_EXHAUSTED: 'This free model is currently unavailable because its usage allowance has been reached.',
  INSUFFICIENT_CREDITS: 'This API connection has insufficient credits on the provider account.',
  PROVIDER_UNAVAILABLE: 'The selected AI provider is temporarily unavailable.',
  MODEL_UNAVAILABLE: 'The selected AI model is currently unavailable on this provider.',
  TEMPORARY_ERROR: 'A temporary provider error occurred. Trying another eligible connection.',
  UNCERTAIN_TIMEOUT:
    'The provider timed out before confirming completion. To prevent duplicate processing or unexpected charges, please retry manually.',
  NO_ELIGIBLE_MODEL: 'No available AI model matches your current settings.',
  ALL_FREE_EXHAUSTED:
    'All your connected free AI options are currently unavailable. Add another free provider or wait for your quota to reset.',
  PAID_MODEL_BLOCKED: 'This model requires paid usage, but paid model fallback is disabled.',
  QUOTA_UNAVAILABLE: 'Remaining quota unavailable from provider.',
};

export const COOKIES = {
  USER_2FA: 'zynor_u2fa',
  ADMIN_2FA: 'zynor_a2fa',
  TRUSTED_ADMIN_DEVICE: 'zynor_atrust',
  EPHEMERAL_SESSION: 'zynor_esess',
};
