// Editable legal content defaults — can also be overridden by Admin Settings in Firestore (system_settings).

export const DEFAULT_PRIVACY_POLICY = {
  lastUpdated: 'December 2026',
  sections: [
    {
      title: '1. Overview & Data Controller',
      body: 'ZYNOR HUMANIZE ("the Platform") is operated by ZYNOR TECH. We are committed to transparent data practices and protecting your privacy while helping you improve clarity, flow, and tone in your writing.',
    },
    {
      title: '2. Information We Collect',
      body: 'We collect account registration details (full name, email address, optional avatar, authentication provider metadata), API connection metadata (provider name, nickname, masked key suffix, selected model, priority, usage statistics), writing documents you choose to save, routing/failover telemetry, and security audit records (login timestamps, 2FA status).',
    },
    {
      title: '3. Encrypted API Credential Storage',
      body: 'ZYNOR HUMANIZE uses a Bring Your Own API Key (BYOK) architecture. When you choose to remember an API key, it is encrypted on our trusted backend using authenticated AES-256-GCM encryption with versioned key management and stored in an isolated server-only credential vault. Raw API keys are never stored in browser localStorage or sessionStorage, never returned to the browser, never visible to platform administrators, and never written to application logs. You may alternatively select Session-Only mode so keys exist solely in ephemeral server memory for your current session.',
    },
    {
      title: '4. Third-Party AI Provider Processing (Important Disclosure)',
      body: 'When you submit text for humanization, ZYNOR HUMANIZE transmits that text over HTTPS directly from our secure backend to the third-party AI provider you selected and configured (such as OpenRouter, Google Gemini, or Anthropic Claude) using your own API key. Processing of your submitted text by that provider is governed by your agreement and that provider’s privacy policy and terms of service.',
    },
    {
      title: '5. Document Retention & User Controls',
      body: 'Documents saved in your Document History remain private to your account. You can configure document retention preferences, edit or delete individual documents at any time, delete individual or all saved API keys immediately, and permanently delete your entire account and associated data from Settings.',
    },
    {
      title: '6. Security Measures',
      body: 'We employ HTTPS transport encryption, Firebase Authentication with server-side token verification, optional user two-factor authentication (TOTP), mandatory administrator two-factor authentication, strict Firestore security rules, API rate limiting, and sensitive log redaction.',
    },
    {
      title: '7. Contact & Legal Updates',
      body: 'This Privacy Policy may be updated as ZYNOR HUMANIZE evolves or to meet regulatory requirements. Material updates will be communicated via in-app notifications. For privacy inquiries or data deletion assistance, contact ZYNOR TECH support.',
    },
  ],
};

export const DEFAULT_TERMS_OF_SERVICE = {
  lastUpdated: 'December 2026',
  sections: [
    {
      title: '1. Acceptance of Terms',
      body: 'By creating an account or using ZYNOR HUMANIZE, operated by ZYNOR TECH, you agree to these Terms of Service and our Privacy Policy.',
    },
    {
      title: '2. Platform Purpose & Ethical Use',
      body: 'ZYNOR HUMANIZE is an AI-powered writing improvement platform designed to transform awkward, repetitive, or robotic prose into clear, natural, and engaging text while preserving original meaning. The Platform does NOT promise AI detector bypass, guaranteed undetectability, or assistance with academic misconduct or plagiarism. You remain solely responsible for ensuring your writing complies with institutional, academic, employer, and legal policies.',
    },
    {
      title: '3. Bring Your Own API Key (BYOK) & Third-Party Billing',
      body: 'You connect and supply your own API keys from third-party AI providers (including OpenRouter, Google Gemini, and Anthropic). ZYNOR TECH does not sell or supply shared third-party AI usage credits. All AI API charges, quotas, rate limits, and billing obligations are strictly between you and your chosen AI provider. Consumer chat subscriptions (such as ChatGPT Plus, Claude Pro, or Gemini Advanced) are not equivalent to developer API credits.',
    },
    {
      title: '4. Free-Only Mode & Paid Model Safeguards',
      body: 'ZYNOR HUMANIZE enables Free Mode Only by default and disables paid model fallback unless you explicitly enable paid model permission. While we enforce safeguards to avoid unintended paid calls, you are responsible for configuring spending limits and monitoring usage directly inside your AI provider consoles.',
    },
    {
      title: '5. Compliance with Third-Party Provider Terms',
      body: 'You agree to abide by the acceptable use policies, quota limits, and terms of service of every AI provider you connect. Adding multiple keys from the same provider account may still share the provider’s underlying account quota; do not attempt to abuse or circumvent provider terms.',
    },
    {
      title: '6. Platform Subscriptions & Limitations',
      body: 'Optional platform subscription tiers (Pro, Premium) cover platform productivity features only and never include third-party AI API usage. Service availability depends in part on third-party AI provider uptime and quotas.',
    },
    {
      title: '7. Account Security & Termination',
      body: 'You are responsible for safeguarding your account credentials and enabling two-factor authentication where appropriate. ZYNOR TECH may suspend or terminate accounts that violate these Terms, abuse platform APIs, or compromise system security. You may delete your account and saved API keys at any time.',
    },
  ],
};
