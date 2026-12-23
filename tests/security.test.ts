import { describe, expect, it } from 'vitest';
import { decryptJson, encryptJson } from '../src/security/vault';
import { sanitizePlainText, sanitizeUrl } from '../src/security/sanitize';
import { findAccusatoryTerms } from '../src/i18n';

describe('Security & encryption vault', () => {
  it('encrypts and decrypts trip records with AES-GCM and rejects wrong passphrase', async () => {
    const sample = [{ id: 't1', pickupName: 'Central', dropoffName: 'Adyar', lowInr: 220, highInr: 290 }];
    const enc = await encryptJson(sample, '1234');
    expect(JSON.stringify(enc)).not.toContain('Adyar');

    const dec = await decryptJson<typeof sample>(enc, '1234');
    expect(dec[0].dropoffName).toBe('Adyar');

    await expect(decryptJson(enc, '9999')).rejects.toThrow();
  });

  it('sanitizes untrusted text and unsafe URL schemes', () => {
    expect(sanitizePlainText('<script>alert(1)</script>Hello\u0000')).toBe('alert(1)Hello');
    expect(sanitizeUrl('javascript:alert(1)')).toBe('#');
    expect(sanitizeUrl('https://tnsta.gov.in')).toBe('https://tnsta.gov.in/');
  });

  it('catches accusatory language in English and Tamil', () => {
    expect(findAccusatoryTerms('The driver overcharged me')).toContain('overcharged');
    expect(findAccusatoryTerms('இது மோசடி')).toContain('மோசடி');
    expect(findAccusatoryTerms('The quoted fare is above the estimated range.')).toEqual([]);
  });
});
