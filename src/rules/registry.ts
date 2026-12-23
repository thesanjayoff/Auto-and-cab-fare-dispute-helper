import type { FareRule } from './schema';
import { validateFareRule } from './validator';
import auto2026 from './data/tn-auto-2026-go366.json';
import auto2026Ghat from './data/tn-auto-2026-go366-ghat.json';
import auto2013 from './data/tn-auto-2013-go611.json';
import auto2014 from './data/tn-auto-2014-go772.json';
import taxiRef from './data/tn-taxi-reference-example.json';
import airportRef from './data/tn-airport-prepaid-reference.json';
import mvag2025 from './data/morth-mvag-2025.json';
import demoAuto from './data/example-auto-demo.json';

const rawRules: unknown[] = [
  auto2026,
  auto2026Ghat,
  auto2013,
  auto2014,
  taxiRef,
  airportRef,
  mvag2025,
  demoAuto,
];

export const ALL_RULES: FareRule[] = rawRules.map((raw) => {
  const result = validateFareRule(raw);
  if (!result.valid || !result.rule) {
    throw new Error(
      `Invalid built-in rule data: ${result.issues.map((i) => i.message).join('; ')}`
    );
  }
  return result.rule;
});

export function getRuleById(id: string): FareRule | undefined {
  return ALL_RULES.find((r) => r.id === id);
}

/**
 * Signed rule-bundle verification helper.
 * Rejects tampered updates before importing into local rule store.
 */
export interface SignedRuleBundle {
  bundleVersion: string;
  publishedAt: string;
  sha256Hex: string;
  rules: unknown[];
}

export async function computeSha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyRuleBundleIntegrity(
  bundle: SignedRuleBundle
): Promise<{ ok: boolean; reason?: string; validatedRules?: FareRule[] }> {
  if (!bundle || !Array.isArray(bundle.rules) || !bundle.sha256Hex) {
    return { ok: false, reason: 'Missing rules array or SHA-256 digest.' };
  }
  const canonical = JSON.stringify(bundle.rules);
  const computed = await computeSha256Hex(canonical);
  if (computed.toLowerCase() !== bundle.sha256Hex.toLowerCase()) {
    return { ok: false, reason: 'SHA-256 integrity check failed: bundle may be tampered.' };
  }
  const validatedRules: FareRule[] = [];
  for (const r of bundle.rules) {
    const res = validateFareRule(r);
    if (!res.valid || !res.rule) {
      return {
        ok: false,
        reason: `Schema check failed: ${res.issues.map((i) => i.message).join(', ')}`,
      };
    }
    validatedRules.push(res.rule);
  }
  return { ok: true, validatedRules };
}
