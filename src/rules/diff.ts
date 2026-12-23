import type { FareRule } from './schema';

export interface RuleFieldDiff {
  field: string;
  before: string;
  after: string;
}

export interface RuleDiffResult {
  oldRuleId: string;
  newRuleId: string;
  oldVersion: string;
  newVersion: string;
  changes: RuleFieldDiff[];
}

export function diffFareRules(oldRule: FareRule, newRule: FareRule): RuleDiffResult {
  const changes: RuleFieldDiff[] = [];

  const check = (field: string, before: unknown, after: unknown) => {
    const b = JSON.stringify(before);
    const a = JSON.stringify(after);
    if (b !== a) {
      changes.push({ field, before: b, after: a });
    }
  };

  check('notificationNumber', oldRule.source.notificationNumber, newRule.source.notificationNumber);
  check('effectiveFrom', oldRule.source.effectiveFrom, newRule.source.effectiveFrom);
  check('effectiveTo', oldRule.source.effectiveTo, newRule.source.effectiveTo);
  check('verificationStatus', oldRule.source.verificationStatus, newRule.source.verificationStatus);
  check('distanceSlabs', oldRule.distanceSlabs, newRule.distanceSlabs);
  check('waiting', {
    freeMinutes: oldRule.waiting.freeMinutes,
    blockMinutes: oldRule.waiting.blockMinutes,
    chargePerBlock: oldRule.waiting.chargePerBlock,
    roundPartialBlock: oldRule.waiting.roundPartialBlock,
  }, {
    freeMinutes: newRule.waiting.freeMinutes,
    blockMinutes: newRule.waiting.blockMinutes,
    chargePerBlock: newRule.waiting.chargePerBlock,
    roundPartialBlock: newRule.waiting.roundPartialBlock,
  });
  check('night', {
    enabled: oldRule.night.enabled,
    window: `${String(oldRule.night.startHour).padStart(2, '0')}:${String(oldRule.night.startMinute).padStart(2, '0')}–${String(oldRule.night.endHour).padStart(2, '0')}:${String(oldRule.night.endMinute).padStart(2, '0')}`,
    multiplier: oldRule.night.multiplier,
    flatSurcharge: oldRule.night.flatSurcharge,
    appliesToWaiting: oldRule.night.appliesToWaiting,
  }, {
    enabled: newRule.night.enabled,
    window: `${String(newRule.night.startHour).padStart(2, '0')}:${String(newRule.night.startMinute).padStart(2, '0')}–${String(newRule.night.endHour).padStart(2, '0')}:${String(newRule.night.endMinute).padStart(2, '0')}`,
    multiplier: newRule.night.multiplier,
    flatSurcharge: newRule.night.flatSurcharge,
    appliesToWaiting: newRule.night.appliesToWaiting,
  });
  check('luggage.heavyExtraPerItem', oldRule.luggage.heavyExtraPerItem, newRule.luggage.heavyExtraPerItem);
  check('returnCharge', oldRule.returnCharge, newRule.returnCharge);
  check('rounding', { mode: oldRule.rounding.mode, increment: oldRule.rounding.increment }, { mode: newRule.rounding.mode, increment: newRule.rounding.increment });

  return {
    oldRuleId: oldRule.id,
    newRuleId: newRule.id,
    oldVersion: oldRule.ruleVersion,
    newVersion: newRule.ruleVersion,
    changes,
  };
}
