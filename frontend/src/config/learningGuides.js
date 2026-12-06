// Verified official documentation URLs and structured BYOK onboarding guides (Section 12).

export const OPENROUTER_STEPS = [
  {
    step: 1,
    title: 'Create an OpenRouter account',
    detail: 'Visit openrouter.ai and register with your email or GitHub/Google sign-in.',
    link: 'https://openrouter.ai/',
    linkLabel: 'Open openrouter.ai',
  },
  {
    step: 2,
    title: 'Sign in to your account',
    detail: 'Complete email verification if prompted and sign into your OpenRouter dashboard.',
  },
  {
    step: 3,
    title: 'Open Workspace',
    detail: 'Select your default workspace from the top navigation menu.',
  },
  {
    step: 4,
    title: 'Open Keys',
    detail: 'Navigate directly to Workspace → Keys to manage your API keys.',
    link: 'https://openrouter.ai/workspaces/default/keys',
    linkLabel: 'OpenRouter Keys Console',
  },
  {
    step: 5,
    title: 'Select "Create Key" / "New Key"',
    detail: 'Click the button to generate a dedicated key strictly for ZYNOR HUMANIZE.',
  },
  {
    step: 6,
    title: 'Enter "ZYNOR-HUMANIZE" as the Name',
    detail: 'Naming keys per application lets you track usage clearly and revoke individual keys safely.',
  },
  {
    step: 7,
    title: 'Select an Expiration Date (Recommended)',
    detail: 'Choose an expiration window (e.g., 30 or 90 days) as a strong security hygiene habit.',
  },
  {
    step: 8,
    title: 'Configure a Spending / Credit Limit',
    detail: 'ALWAYS set a strict credit limit (e.g., $0 for free-only testing or a small monthly cap). Never leave spending limits unlimited.',
  },
  {
    step: 9,
    title: 'Configure Reset Options (Optional)',
    detail: 'If you set a small budget, configure daily, weekly, or monthly limit reset intervals.',
  },
  {
    step: 10,
    title: 'Create the Key',
    detail: 'Confirm key creation. OpenRouter will display your full secret key starting with sk-or-v1-...',
  },
  {
    step: 11,
    title: 'Copy the Key Securely',
    detail: 'Copy the key immediately—OpenRouter will not show the full secret again. Do not share it in screenshots or public repos.',
  },
  {
    step: 12,
    title: 'Return to ZYNOR HUMANIZE',
    detail: 'Paste your key into API Keys, select a model marked :free, test the connection, and start writing.',
  },
];

export const OPENROUTER_FIELD_GLOSSARY = [
  {
    field: 'Name',
    explanation: 'A human-friendly label (e.g., ZYNOR-HUMANIZE) so you know which app uses this key.',
  },
  {
    field: 'Credit Limit',
    explanation:
      'Maximum USD amount this key can spend. Warning: leaving this blank allows unlimited spending up to your account balance.',
  },
  {
    field: 'Limit Reset',
    explanation: 'Optional automatic schedule (daily, weekly, monthly) to reset the key’s credit counter.',
  },
  {
    field: 'Expiration',
    explanation: 'Date when the key automatically stops working, minimizing risk if a device is lost.',
  },
  {
    field: ':free Model Suffix',
    explanation:
      'Models ending in :free on OpenRouter incur $0 token charges but are subject to provider rate limits and daily request caps.',
  },
];

export const PROVIDER_GUIDES = [
  {
    id: 'openrouter',
    name: 'OpenRouter (Recommended Primary)',
    badge: 'Free Models Available',
    badgeVariant: 'free',
    summary:
      'Unified API gateway with an official Free Models collection (:free) plus hundreds of leading models under one key.',
    links: [
      { label: 'Official Website', url: 'https://openrouter.ai/' },
      { label: 'Free Models Collection', url: 'https://openrouter.ai/collections/free-models' },
      { label: 'Create API Key', url: 'https://openrouter.ai/workspaces/default/keys' },
      { label: 'Official Documentation', url: 'https://openrouter.ai/docs' },
    ],
    freeNotes: [
      'Select models explicitly marked with :free when using Free-Only Mode.',
      'Free endpoints enforce requests-per-minute and daily request quotas set by OpenRouter and upstream providers.',
      'Adding multiple keys from the same OpenRouter account may still share your underlying account quota.',
      'ZYNOR HUMANIZE will never silently switch your request to a paid model.',
    ],
  },
  {
    id: 'gemini',
    name: 'Google Gemini API',
    badge: 'Free Tier Eligible',
    badgeVariant: 'purple',
    summary:
      'Fast, high-quality Google Gemini models accessible through Google AI Studio with a generous free tier in supported regions.',
    links: [
      { label: 'Google AI Studio', url: 'https://aistudio.google.com/' },
      { label: 'Gemini API Pricing & Free Tier', url: 'https://ai.google.dev/gemini-api/docs/pricing' },
      { label: 'Gemini API Documentation', url: 'https://ai.google.dev/gemini-api/docs' },
    ],
    steps: [
      'Open Google AI Studio (aistudio.google.com) and sign in with your Google account.',
      'Click "Get API key" in the left navigation bar.',
      'Click "Create API key" in a new or existing Google Cloud project.',
      'Review the free tier vs. paid billing status on the Pricing page (note: consumer Google One / Gemini Advanced subscriptions are separate from API billing).',
      'Copy the generated key and add it inside ZYNOR HUMANIZE → API Keys.',
    ],
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude API',
    badge: 'Paid API Credits',
    badgeVariant: 'paid',
    summary:
      'Exceptional nuance, editorial precision, and long-form writing clarity via the Anthropic Developer Console.',
    links: [
      { label: 'Anthropic Console', url: 'https://console.anthropic.com/' },
      { label: 'Anthropic API Documentation', url: 'https://docs.anthropic.com/' },
    ],
    steps: [
      'Create a developer account at console.anthropic.com.',
      'Navigate to Billing and add prepaid API credits (Anthropic API access is generally paid and is NOT guaranteed free).',
      'Note: A consumer Claude Pro subscription does not include API credits.',
      'Go to API Keys → Create Key, name it ZYNOR-HUMANIZE, and copy the sk-ant-... secret.',
      'In ZYNOR HUMANIZE, enable "Allow Paid Model Fallback" (with explicit consent) before routing to Anthropic Claude models.',
    ],
  },
];

// Official documentation walkthrough resources (no unverified third-party YouTube IDs).
export const TUTORIAL_RESOURCES = [
  {
    title: 'OpenRouter Quickstart & API Key Guide',
    provider: 'OpenRouter',
    type: 'Official Documentation',
    description: 'Walkthrough of creating keys, selecting :free models, and understanding rate limits.',
    url: 'https://openrouter.ai/docs/quickstart',
  },
  {
    title: 'OpenRouter Free Models Collection',
    provider: 'OpenRouter',
    type: 'Live Model Directory',
    description: 'Browse all currently eligible $0 :free models directly on OpenRouter.',
    url: 'https://openrouter.ai/collections/free-models',
  },
  {
    title: 'Google AI Studio — Getting a Gemini API Key',
    provider: 'Google Gemini',
    type: 'Official Guide',
    description: 'Step-by-step official documentation for creating keys and understanding free-tier limits.',
    url: 'https://ai.google.dev/gemini-api/docs/api-key',
  },
  {
    title: 'Gemini API Pricing & Quota Explained',
    provider: 'Google Gemini',
    type: 'Pricing Reference',
    description: 'Exact RPM, RPD, and token pricing breakdown for Gemini models.',
    url: 'https://ai.google.dev/gemini-api/docs/pricing',
  },
  {
    title: 'Anthropic Claude API Quickstart',
    provider: 'Anthropic',
    type: 'Official Guide',
    description: 'Official developer console setup, prepaid billing, and API key management.',
    url: 'https://docs.anthropic.com/en/api/getting-started',
  },
];
