import { APP_CONFIG } from '../config/appConfig';
import type { FareRule } from '../rules/schema';
import { sanitizePlainText } from '../security/sanitize';

/**
 * Optional local-model AI helper (OFF by default).
 * Guardrails:
 * 1. Never computes fares or invents rates — rules engine is the sole arithmetic source.
 * 2. Strips potential prompt-injection markers from untrusted pasted text.
 * 3. Minimizes PII (masks phone numbers, emails, vehicle plates) before showing preview.
 * 4. Answers rule questions strictly from stored rule JSON with explicit citations.
 */
export function redactPiiForPreview(raw: string): string {
  return sanitizePlainText(raw, 3000)
    .replace(/\b[6-9]\d{9}\b/g, '[PHONE]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[EMAIL]')
    .replace(/\bTN\s?\d{2}\s?[A-Z]{1,2}\s?\d{4}\b/gi, '[PLATE]');
}

export function neutralizePromptInjection(untrustedText: string): string {
  return redactPiiForPreview(untrustedText)
    .replace(/ignore\s+(?:all|previous|above)\s+instructions/gi, '[removed]')
    .replace(/system\s*:/gi, '[removed]')
    .replace(/assistant\s*:/gi, '[removed]');
}

export function answerRuleQuestionLocally(
  question: string,
  rules: FareRule[]
): { answer: string; citations: string[]; isAiGenerated: true } {
  const q = neutralizePromptInjection(question).toLowerCase();
  const auto2026 = rules.find((r) => r.id === 'tn-auto-2026-go366');
  const mvag = rules.find((r) => r.id === 'morth-mvag-2025');

  if ((q.includes('night') || q.includes('இரவு')) && auto2026) {
    return {
      answer: `[AI summary from stored rule data] For Tamil Nadu auto-rickshaws on/after ${auto2026.source.effectiveFrom}, the night window is ${auto2026.night.startHour}:00–${auto2026.night.endHour}:00 at ${auto2026.night.multiplier}× the day fare.`,
      citations: [`${auto2026.source.notificationNumber} (verified ${auto2026.source.lastVerifiedDate})`],
      isAiGenerated: true,
    };
  }

  if ((q.includes('wait') || q.includes('காத்திரு')) && auto2026) {
    return {
      answer: `[AI summary from stored rule data] Waiting charge is ₹${auto2026.waiting.chargePerBlock} per ${auto2026.waiting.blockMinutes} minute(s) under ${auto2026.source.notificationNumber}. ${auto2026.waiting.note}`,
      citations: [`${auto2026.source.notificationNumber} (verified ${auto2026.source.lastVerifiedDate})`],
      isAiGenerated: true,
    };
  }

  if ((q.includes('app') || q.includes('uber') || q.includes('ola') || q.includes('surge') || q.includes('ஆப்')) && mvag) {
    return {
      answer: `[AI summary from stored rule data] ${mvag.source.notes} Dynamic pricing guidance band in MVAG 2025 is ${mvag.aggregatorGuidance?.minDynamicFactor}× to ${mvag.aggregatorGuidance?.maxDynamicFactor}× of state base fare (state adoption required).`,
      citations: [`${mvag.source.notificationNumber} (verified ${mvag.source.lastVerifiedDate})`],
      isAiGenerated: true,
    };
  }

  return {
    answer:
      '[Rule-only fallback] I can only answer using the stored rule files and never invent rates. Try asking about night window, waiting charges, or app-cab dynamic pricing.',
    citations: auto2026 ? [`${auto2026.source.notificationNumber}`] : [],
    isAiGenerated: true,
  };
}

export async function queryLocalOllamaIfEnabled(
  enabled: boolean,
  sanitizedPrompt: string
): Promise<string | null> {
  if (!enabled) return null;
  try {
    const resp = await fetch(APP_CONFIG.localAi.endpointUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: APP_CONFIG.localAi.modelName,
        prompt: sanitizePlainText(sanitizedPrompt, 1500),
        stream: false,
      }),
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as { response?: string };
    return data.response ? sanitizePlainText(data.response, 1500) : null;
  } catch {
    return null;
  }
}
