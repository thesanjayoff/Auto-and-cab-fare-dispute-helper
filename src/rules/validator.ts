import { FareRuleSchema, type FareRule } from './schema';

export interface RuleValidationIssue {
  ruleId: string;
  severity: 'error' | 'warning';
  code: string;
  message: string;
}

export function validateFareRule(raw: unknown): {
  valid: boolean;
  rule?: FareRule;
  issues: RuleValidationIssue[];
} {
  const issues: RuleValidationIssue[] = [];
  const parsed = FareRuleSchema.safeParse(raw);

  if (!parsed.success) {
    const id =
      typeof raw === 'object' && raw !== null && 'id' in raw && typeof raw.id === 'string'
        ? raw.id
        : 'unknown';
    for (const issue of parsed.error.issues) {
      issues.push({
        ruleId: id,
        severity: 'error',
        code: 'SCHEMA_INVALID',
        message: `${issue.path.join('.') || 'root'}: ${issue.message}`,
      });
    }
    return { valid: false, issues };
  }

  const rule = parsed.data;

  // Date sanity
  if (rule.source.effectiveTo && rule.source.effectiveTo < rule.source.effectiveFrom) {
    issues.push({
      ruleId: rule.id,
      severity: 'error',
      code: 'EFFECTIVE_RANGE_INVALID',
      message: `effectiveTo (${rule.source.effectiveTo}) precedes effectiveFrom (${rule.source.effectiveFrom}).`,
    });
  }

  // Distance slab contiguity and monotonicity checks
  const slabs = rule.distanceSlabs;
  if (rule.hasFixedTariff && slabs.length === 0) {
    issues.push({
      ruleId: rule.id,
      severity: 'error',
      code: 'MISSING_SLABS',
      message: 'Fixed-tariff rule must define at least one distance slab.',
    });
  }

  if (slabs.length > 0) {
    if (slabs[0].fromKm !== 0) {
      issues.push({
        ruleId: rule.id,
        severity: 'error',
        code: 'SLAB_START_NOT_ZERO',
        message: `First slab must start at 0 km, got ${slabs[0].fromKm} km.`,
      });
    }

    let previousPerKm: number | null = null;
    for (let i = 0; i < slabs.length; i++) {
      const slab = slabs[i];
      const hasFlat = slab.flatFare !== null;
      const hasRate = slab.perKmRate !== null;
      if (hasFlat === hasRate) {
        issues.push({
          ruleId: rule.id,
          severity: 'error',
          code: 'SLAB_PRICING_AMBIGUOUS',
          message: `Slab ${i} must specify exactly one of flatFare or perKmRate.`,
        });
      }

      if (slab.toKm !== null && slab.toKm <= slab.fromKm) {
        issues.push({
          ruleId: rule.id,
          severity: 'error',
          code: 'SLAB_BOUND_INVALID',
          message: `Slab ${i} has toKm (${slab.toKm}) <= fromKm (${slab.fromKm}).`,
        });
      }

      if (i > 0) {
        const prev = slabs[i - 1];
        if (prev.toKm === null) {
          issues.push({
            ruleId: rule.id,
            severity: 'error',
            code: 'SLAB_AFTER_UNBOUNDED',
            message: `Slab ${i} follows an unbounded slab (${prev.fromKm}..null).`,
          });
        } else if (Math.abs(slab.fromKm - prev.toKm) > 1e-9) {
          issues.push({
            ruleId: rule.id,
            severity: 'error',
            code: 'SLAB_DISCONTINUOUS',
            message: `Gap or overlap between slab ${i - 1} (toKm=${prev.toKm}) and slab ${i} (fromKm=${slab.fromKm}).`,
          });
        }
      }

      // Check monotonic non-decreasing per-km rates (warn if decreasing)
      if (slab.perKmRate !== null) {
        if (previousPerKm !== null && slab.perKmRate < previousPerKm) {
          issues.push({
            ruleId: rule.id,
            severity: 'warning',
            code: 'RATE_NON_MONOTONIC',
            message: `Slab ${i} perKmRate (${slab.perKmRate}) is lower than previous slab (${previousPerKm}). Confirm this is intentional.`,
          });
        }
        previousPerKm = slab.perKmRate;
      }
    }

    if (slabs[slabs.length - 1].toKm !== null) {
      issues.push({
        ruleId: rule.id,
        severity: 'warning',
        code: 'SLAB_FINAL_BOUNDED',
        message: 'Final slab has a finite upper bound; trips beyond it will use the last slab rate.',
      });
    }
  }

  // Provenance warnings
  if (rule.source.verificationStatus === 'needs_verification') {
    issues.push({
      ruleId: rule.id,
      severity: 'warning',
      code: 'NEEDS_VERIFICATION',
      message: 'Rule is marked needs_verification; display warning banner in UI.',
    });
  }

  if (rule.source.isExample) {
    issues.push({
      ruleId: rule.id,
      severity: 'warning',
      code: 'EXAMPLE_RULE',
      message: 'Rule is marked as an example/demo file and must not be presented as an official tariff.',
    });
  }

  const hasErrors = issues.some((it) => it.severity === 'error');
  return { valid: !hasErrors, rule, issues };
}

export function isRuleStale(rule: FareRule, staleAfterDays: number, nowDate = new Date()): boolean {
  const verifiedMs = Date.parse(`${rule.source.lastVerifiedDate}T00:00:00Z`);
  if (Number.isNaN(verifiedMs)) return true;
  const ageDays = (nowDate.getTime() - verifiedMs) / (1000 * 60 * 60 * 24);
  return ageDays > staleAfterDays;
}

export function getRuleAgeDays(rule: FareRule, nowDate = new Date()): number {
  const verifiedMs = Date.parse(`${rule.source.lastVerifiedDate}T00:00:00Z`);
  if (Number.isNaN(verifiedMs)) return Number.POSITIVE_INFINITY;
  return Math.max(0, Math.floor((nowDate.getTime() - verifiedMs) / (1000 * 60 * 60 * 24)));
}
