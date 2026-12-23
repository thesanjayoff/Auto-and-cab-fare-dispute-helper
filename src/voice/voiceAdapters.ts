import { APP_CONFIG } from '../config/appConfig';
import { sanitizePlainText } from '../security/sanitize';

export type VoiceProviderId = 'offline' | 'bhashini' | 'sarvam';

export interface VoiceTranscriptResult {
  provider: VoiceProviderId;
  transcript: string;
  language: 'ta-IN' | 'en-IN';
  requiresConfirmation: true;
}

export interface VoiceAdapter {
  id: VoiceProviderId;
  labelKey: string;
  isConfigured: () => boolean;
  startListening: (language: 'ta-IN' | 'en-IN') => Promise<VoiceTranscriptResult>;
}

/**
 * Offline / Browser Web Speech API adapter (zero external keys needed).
 */
export const OfflineWebSpeechAdapter: VoiceAdapter = {
  id: 'offline',
  labelKey: 'voice.providerOffline',
  isConfigured: () =>
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window),
  startListening: (language) =>
    new Promise((resolve, reject) => {
      const ctor =
        (window as unknown as Record<string, new () => unknown>).SpeechRecognition ??
        (window as unknown as Record<string, new () => unknown>).webkitSpeechRecognition;
      if (!ctor) {
        reject(new Error('Browser speech recognition is unavailable. Please type the place name.'));
        return;
      }
      const recognition = new ctor() as {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((ev: { error: string }) => void) | null;
        start: () => void;
      };
      recognition.lang = language;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (ev) => {
        const text = ev.results?.[0]?.[0]?.transcript ?? '';
        resolve({
          provider: 'offline',
          transcript: sanitizePlainText(text, 120),
          language,
          requiresConfirmation: true,
        });
      };
      recognition.onerror = (ev) => reject(new Error(`Voice error: ${ev.error}`));
      recognition.start();
    }),
};

/**
 * Bhashini ASR adapter (stub wired to env-configured endpoint; never embeds keys).
 */
export const BhashiniAdapter: VoiceAdapter = {
  id: 'bhashini',
  labelKey: 'voice.providerBhashini',
  isConfigured: () =>
    Boolean(APP_CONFIG.voice.bhashiniPipelineUrl && APP_CONFIG.voice.bhashiniApiKey),
  startListening: async () => {
    if (!BhashiniAdapter.isConfigured()) {
      throw new Error(
        'Bhashini is not configured. Set VITE_BHASHINI_PIPELINE_URL and VITE_BHASHINI_API_KEY in .env, or use Offline voice.'
      );
    }
    throw new Error(
      'Bhashini audio capture requires user-recorded PCM upload consent. Configure your proxy endpoint or use Offline voice.'
    );
  },
};

/**
 * Sarvam AI ASR adapter (wired to env-configured key; never embeds keys).
 */
export const SarvamAIAdapter: VoiceAdapter = {
  id: 'sarvam',
  labelKey: 'voice.providerSarvam',
  isConfigured: () => Boolean(APP_CONFIG.voice.sarvamApiKey),
  startListening: async () => {
    if (!SarvamAIAdapter.isConfigured()) {
      throw new Error(
        'Sarvam AI is not configured. Set VITE_SARVAM_API_KEY in .env, or use Offline voice.'
      );
    }
    throw new Error(
      'Sarvam AI audio upload requires explicit mic consent via server proxy. Use Offline voice or type the place name.'
    );
  },
};

export const VOICE_ADAPTERS: VoiceAdapter[] = [
  OfflineWebSpeechAdapter,
  BhashiniAdapter,
  SarvamAIAdapter,
];
