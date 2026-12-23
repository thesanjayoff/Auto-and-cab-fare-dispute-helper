/**
 * Central application configuration.
 * Keep the app name in a single constant so the project can be renamed easily.
 */
export const APP_NAME = 'Kattanam Thunai' as const;
export const APP_NAME_TA = 'கட்டணம் துணை' as const;
export const APP_VERSION = '1.0.0' as const;

export const APP_CONFIG = {
  appName: APP_NAME,
  appNameTa: APP_NAME_TA,
  version: APP_VERSION,
  /** Warn when a rule record has not been verified within this many days. */
  ruleStaleAfterDays: Number(import.meta.env?.VITE_RULE_STALE_DAYS ?? 180),
  /** Default city center for Chennai offline estimation fallback. */
  defaultCenter: { lat: 13.0827, lng: 80.2707, name: 'Chennai' },
  /** Privacy defaults: zero tracking, zero ads, trip history off by default. */
  privacy: {
    adsEnabled: false,
    telemetryEnabled: false,
    paymentsEnabled: false,
    historyDefaultEnabled: false,
    gpsTraceRetainByDefault: false,
  },
  /** Configurable endpoints loaded only from env vars — never hardcoded keys. */
  routing: {
    provider: (import.meta.env?.VITE_ROUTING_PROVIDER ?? 'offline') as
      | 'offline'
      | 'osrm'
      | 'valhalla',
    baseUrl: import.meta.env?.VITE_ROUTING_BASE_URL ?? '',
    timeoutMs: 6000,
  },
  voice: {
    bhashiniPipelineUrl: import.meta.env?.VITE_BHASHINI_PIPELINE_URL ?? '',
    bhashiniUserId: import.meta.env?.VITE_BHASHINI_USER_ID ?? '',
    bhashiniApiKey: import.meta.env?.VITE_BHASHINI_API_KEY ?? '',
    sarvamSttUrl: import.meta.env?.VITE_SARVAM_STT_URL ?? 'https://api.sarvam.ai/speech-to-text',
    sarvamApiKey: import.meta.env?.VITE_SARVAM_API_KEY ?? '',
  },
  localAi: {
    defaultEnabled: false,
    endpointUrl: import.meta.env?.VITE_LOCAL_AI_URL ?? 'http://localhost:11434/api/generate',
    modelName: import.meta.env?.VITE_LOCAL_AI_MODEL ?? 'llama3.2:3b',
  },
} as const;
