import { describe, expect, it } from 'vitest';
import {
  ALL_RULES,
  computeSha256Hex,
  getRuleById,
  verifyRuleBundleIntegrity,
} from '../src/rules/registry';
import {
  calculateFare,
  isTimeInNightWindow,
  selectActiveRule,
} from '../src/rules/engine';
import { diffFareRules } from '../src/rules/diff';
import { isRuleStale, validateFareRule } from '../src/rules/validator';
import fixtures from '../src/data/fixtures/rides-fixtures.json';

describe('Rule files & schema validator', () => {
  it('validates every built-in rule file with zero schema errors', () => {
    for (const rule of ALL_RULES) {
      const res = validateFareRule(rule);
      const errors = res.issues.filter((i) => i.severity === 'error');
      expect(errors, `Rule ${rule.id} had errors`).toEqual([]);
      expect(res.valid).toBe(true);
    }
  });

  it('catches discontinuous slabs and non-zero start', () => {
    const base = structuredClone(getRuleById('tn-auto-2026-go366')!);
    base.distanceSlabs[0].fromKm = 0.5;
    base.distanceSlabs[1].fromKm = 2.2;
    const res = validateFareRule(base);
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.code === 'SLAB_START_NOT_ZERO')).toBe(true);
    expect(res.issues.some((i) => i.code === 'SLAB_DISCONTINUOUS')).toBe(true);
  });

  it('warns on non-monotonic per-km rates', () => {
    const base = structuredClone(getRuleById('example-auto-demo')!);
    base.distanceSlabs[2].perKmRate = 10;
    const res = validateFareRule(base);
    expect(res.valid).toBe(true);
    expect(res.issues.some((i) => i.code === 'RATE_NON_MONOTONIC')).toBe(true);
  });

  it('detects stale verification dates against configurable threshold', () => {
    const rule = getRuleById('tn-auto-2026-go366')!;
    expect(isRuleStale(rule, 180, new Date('2026-12-23T00:00:00Z'))).toBe(false);
    expect(isRuleStale(rule, 180, new Date('2027-08-01T00:00:00Z'))).toBe(true);
  });

  it('computes meaningful diff between G.O. 611 (2013) and G.O. 366 (2026)', () => {
    const oldRule = getRuleById('tn-auto-2013-go611')!;
    const newRule = getRuleById('tn-auto-2026-go366')!;
    const diff = diffFareRules(oldRule, newRule);
    const fields = diff.changes.map((c) => c.field);
    expect(fields).toContain('distanceSlabs');
    expect(fields).toContain('waiting');
    expect(fields).toContain('night');
  });

  it('rejects tampered signed rule bundles', async () => {
    const rule = getRuleById('tn-auto-2026-go366')!;
    const goodHash = await computeSha256Hex(JSON.stringify([rule]));
    const good = await verifyRuleBundleIntegrity({
      bundleVersion: '1',
      publishedAt: '2026-12-23',
      sha256Hex: goodHash,
      rules: [rule],
    });
    expect(good.ok).toBe(true);

    const tampered = structuredClone(rule);
    tampered.distanceSlabs[0].flatFare = 999;
    const bad = await verifyRuleBundleIntegrity({
      bundleVersion: '1',
      publishedAt: '2026-12-23',
      sha256Hex: goodHash,
      rules: [tampered],
    });
    expect(bad.ok).toBe(false);
  });
});

describe('Rule version selection across effective dates', () => {
  it('selects G.O. 611 before 2026-10-27 and G.O. 366 on/after 2026-10-27', () => {
    const before = selectActiveRule(ALL_RULES, 'auto', 'chennai_metro', '2026-10-26');
    const after = selectActiveRule(ALL_RULES, 'auto', 'chennai_metro', '2026-10-27');
    expect(before?.id).toBe('tn-auto-2013-go611');
    expect(after?.id).toBe('tn-auto-2026-go366');
  });

  it('selects G.O. 772 for other districts prior to 2026-10-27', () => {
    const before = selectActiveRule(ALL_RULES, 'auto', 'tamil_nadu_districts', '2026-05-10');
    const after = selectActiveRule(ALL_RULES, 'auto', 'tamil_nadu_districts', '2026-11-01');
    expect(before?.id).toBe('tn-auto-2014-go772');
    expect(after?.id).toBe('tn-auto-2026-go366');
  });
});

describe('Night window helper', () => {
  it('handles midnight-spanning windows accurately', () => {
    expect(isTimeInNightWindow(21, 59, 22, 0, 5, 0)).toBe(false);
    expect(isTimeInNightWindow(22, 0, 22, 0, 5, 0)).toBe(true);
    expect(isTimeInNightWindow(0, 30, 22, 0, 5, 0)).toBe(true);
    expect(isTimeInNightWindow(4, 59, 22, 0, 5, 0)).toBe(true);
    expect(isTimeInNightWindow(5, 0, 22, 0, 5, 0)).toBe(false);
  });
});

describe('Worked examples in rule notifications', () => {
  for (const rule of ALL_RULES) {
    for (const ex of rule.workedExamples ?? []) {
      it(`${rule.id} / ${ex.id}: ${ex.description}`, () => {
        const res = calculateFare(rule, {
          distanceKm: ex.distanceKm,
          waitingMinutes: ex.waitingMinutes,
          tripHour: ex.isNight ? 23 : 12,
          tripMinute: 0,
        });
        expect(res.exactTotalInr).toBe(ex.expectedTotalInr);
      });
    }
  }
});

describe('36 anonymized/synthetic fixture rides', () => {
  it('prices all 36 rides accurately and places every observed meter reading inside range', () => {
    expect(fixtures.rides.length).toBeGreaterThanOrEqual(30);
    for (const ride of fixtures.rides) {
      const rule = getRuleById(ride.ruleId);
      expect(rule, `Missing rule ${ride.ruleId}`).toBeDefined();
      const res = calculateFare(rule!, {
        distanceKm: ride.distanceKm,
        waitingMinutes: ride.waitingMinutes,
        tripHour: ride.hour,
        tripMinute: ride.minute,
        distanceUncertaintyPct: 0.1,
        waitingUncertaintyMin: 5,
      });
      expect(res.exactTotalInr, `${ride.id} ${ride.label}`).toBe(ride.expectedExact);
      expect(ride.observedMeter, `${ride.id} below low`).toBeGreaterThanOrEqual(res.range.lowInr);
      expect(ride.observedMeter, `${ride.id} above high`).toBeLessThanOrEqual(res.range.highInr);
    }
  });

  it('returns zero fixed slab for app_cab category (never fabricates official fare)', () => {
    const rule = getRuleById('morth-mvag-2025')!;
    const res = calculateFare(rule, {
      distanceKm: 10,
      waitingMinutes: 5,
      tripHour: 12,
      tripMinute: 0,
    });
    expect(res.hasFixedTariff).toBe(false);
    expect(res.lineItems).toEqual([]);
  });
});
