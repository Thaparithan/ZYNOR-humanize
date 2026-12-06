export function maskApiKey(rawKey) {
  if (!rawKey || typeof rawKey !== 'string') return '••••••••';
  const trimmed = rawKey.trim();
  if (trimmed.length <= 8) return '••••••••';
  const prefix = trimmed.slice(0, Math.min(7, Math.floor(trimmed.length / 4)));
  const suffix = trimmed.slice(-4);
  return `${prefix}••••••${suffix}`;
}

export function sanitizeStringForLog(str) {
  if (typeof str !== 'string') return str;
  // Redact common API key prefixes (OpenRouter sk-or-, Anthropic sk-ant-, OpenAI sk-, Google AIza)
  return str
    .replace(/sk-or-[a-zA-Z0-9_-]{8,}/g, '[REDACTED_OPENROUTER_KEY]')
    .replace(/sk-ant-[a-zA-Z0-9_-]{8,}/g, '[REDACTED_ANTHROPIC_KEY]')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_GEMINI_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9._-]{12,}/gi, 'Bearer [REDACTED_TOKEN]');
}
