import type { FareRule, RoundingRuleSchema, VehicleType, ZoneType } from './schema';
import type { z } from 'zod';

export type LineItemBasis = 'rule_based' | 'estimated' | 'user_input';

export interface FareLineItem {
  key: string;
  labelKey: string;
  detail: string;
  amountInr: number;
  basis: LineItemBasis;
}

export interface FareCalculationInput {
  distanceKm: number;
  waitingMinutes: number;
  /** Hour (0–23) and minute (0–59) of trip start/reference time. */
  tripHour: number;
  tripMinute: number;
  /** Force night mode explicitly (overrides clock check when defined). */
  forceNight?: boolean;
  heavyLuggageItems?: number;
  tollsInr?: number;
  parkingInr?: number;
  includeReturnCharge?: boolean;
  /** Distance uncertainty fraction (e.g., 0.12 for ±12% route variance). */
  distanceUncertaintyPct?: number;
  /** Waiting uncertainty minutes (e.g., 5 for +5 min traffic buffer). */
  waitingUncertaintyMin?: number;
}

export interface FareCalculationResult {
  ruleId: string;
  ruleVersion: string;
  notificationNumber: string;
  hasFixedTariff: boolean;
  isNightApplied: boolean;
  lineItems: FareLineItem[];
  subtotalBeforeNightInr: number;
  nightSurchargeInr: number;
  extrasInr: number;
  exactUnroundedInr: number;
  exactTotalInr: number;
  range: {
    lowInr: number;
    midInr: number;
    highInr: number;
    assumptions: string[];
  };
}

export function isTimeInNightWindow(
  hour: number,
  minute: number,
  startHour: number,
  startMinute: number,
  endHour: number,
  endMinute: number
): boolean {
  const current = hour * 60 + minute;
  const start = startHour * 60 + startMinute;
  const end = endHour * 60 + endMinute;

  if (start === end) return false;
  if (start < end) {
    return current >= start && current < end;
  }
  // Window crosses midnight (e.g., 22:00 -> 05:00)
  return current >= start || current < end;
}

export function applyRounding(
  amount: number,
  rounding: z.infer<typeof RoundingRuleSchema>
): number {
  const inc = rounding.increment || 1;
  if (rounding.mode === 'none') return Math.round(amount * 100) / 100;
  if (rounding.mode === 'ceil') return Math.ceil(amount / inc) * inc;
  if (rounding.mode === 'floor') return Math.floor(amount / inc) * inc;
  return Math.round(amount / inc) * inc;
}

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

function computeDistanceSubtotal(
  rule: FareRule,
  distanceKm: number
): { total: number; items: FareLineItem[] } {
  const d = Math.max(0, distanceKm);
  const items: FareLineItem[] = [];
  let total = 0;

  for (let i = 0; i < rule.distanceSlabs.length; i++) {
    const slab = rule.distanceSlabs[i];
    const upper = slab.toKm ?? Number.POSITIVE_INFINITY;

    if (slab.flatFare !== null) {
      // Minimum / flat slab applies whenever trip starts (even 0 km counts as minimum fare)
      if (i === 0 || d > slab.fromKm) {
        total += slab.flatFare;
        items.push({
          key: `slab-${i}`,
          labelKey: slab.labelKey,
          detail: `0–${slab.toKm ?? '∞'} km`,
          amountInr: roundMoney(slab.flatFare),
          basis: 'rule_based',
        });
      }
    } else if (slab.perKmRate !== null) {
      const effectiveUpper = i === rule.distanceSlabs.length - 1 ? Number.POSITIVE_INFINITY : upper;
      const kmInSlab = Math.max(0, Math.min(d, effectiveUpper) - slab.fromKm);
      if (kmInSlab > 0) {
        const amt = roundMoney(kmInSlab * slab.perKmRate);
        total += amt;
        items.push({
          key: `slab-${i}`,
          labelKey: slab.labelKey,
          detail: `${kmInSlab.toFixed(2)} km × ₹${slab.perKmRate}/km`,
          amountInr: amt,
          basis: 'rule_based',
        });
      }
    }
  }

  return { total: roundMoney(total), items };
}

function computeWaitingCharge(rule: FareRule, waitingMinutes: number): number {
  const chargeable = Math.max(0, waitingMinutes - rule.waiting.freeMinutes);
  if (chargeable <= 0 || rule.waiting.chargePerBlock <= 0) return 0;

  let blocks = chargeable / rule.waiting.blockMinutes;
  if (rule.waiting.roundPartialBlock === 'ceil') blocks = Math.ceil(blocks);
  else if (rule.waiting.roundPartialBlock === 'floor') blocks = Math.floor(blocks);

  return roundMoney(blocks * rule.waiting.chargePerBlock);
}

function computeSingleFare(rule: FareRule, distanceKm: number, waitingMinutes: number, isNight: boolean, extras: {
  heavyLuggageItems: number;
  tollsInr: number;
  parkingInr: number;
  includeReturnCharge: boolean;
}) {
  const dist = computeDistanceSubtotal(rule, distanceKm);
  const waitAmt = computeWaitingCharge(rule, waitingMinutes);

  const lineItems: FareLineItem[] = [...dist.items];
  if (waitAmt > 0) {
    lineItems.push({
      key: 'waiting',
      labelKey: 'fare.line.waiting',
      detail: `${waitingMinutes.toFixed(0)} min`,
      amountInr: waitAmt,
      basis: waitingMinutes > 0 ? 'estimated' : 'rule_based',
    });
  }

  const nightBase = rule.night.appliesToWaiting ? dist.total + waitAmt : dist.total;
  let nightSurcharge = 0;
  if (isNight && rule.night.enabled) {
    const multSurcharge = nightBase * (rule.night.multiplier - 1);
    nightSurcharge = roundMoney(multSurcharge + rule.night.flatSurcharge);
    if (nightSurcharge > 0) {
      lineItems.push({
        key: 'night',
        labelKey: 'fare.line.nightSurcharge',
        detail:
          rule.night.multiplier > 1
            ? `${rule.night.multiplier}× (${String(rule.night.startHour).padStart(2, '0')}:00–${String(rule.night.endHour).padStart(2, '0')}:00)`
            : `+₹${rule.night.flatSurcharge}`,
        amountInr: nightSurcharge,
        basis: 'rule_based',
      });
    }
  }

  let extrasTotal = 0;
  if (extras.heavyLuggageItems > 0 && rule.luggage.heavyExtraPerItem > 0) {
    const lugAmt = roundMoney(extras.heavyLuggageItems * rule.luggage.heavyExtraPerItem);
    extrasTotal += lugAmt;
    lineItems.push({
      key: 'luggage',
      labelKey: 'fare.line.luggage',
      detail: `${extras.heavyLuggageItems} × ₹${rule.luggage.heavyExtraPerItem}`,
      amountInr: lugAmt,
      basis: 'user_input',
    });
  }

  if (
    extras.includeReturnCharge &&
    rule.returnCharge.applicable &&
    rule.returnCharge.thresholdKm !== null &&
    rule.returnCharge.multiplierOnExcessKm !== null &&
    distanceKm > rule.returnCharge.thresholdKm
  ) {
    const perKmRate =
      rule.distanceSlabs[rule.distanceSlabs.length - 1]?.perKmRate ?? 0;
    const excessKm = distanceKm - rule.returnCharge.thresholdKm;
    const returnAmt = roundMoney(excessKm * perKmRate * rule.returnCharge.multiplierOnExcessKm);
    if (returnAmt > 0) {
      extrasTotal += returnAmt;
      lineItems.push({
        key: 'return',
        labelKey: 'fare.line.returnCharge',
        detail: `${excessKm.toFixed(1)} km × ₹${perKmRate} × ${rule.returnCharge.multiplierOnExcessKm}`,
        amountInr: returnAmt,
        basis: 'estimated',
      });
    }
  }

  if (extras.tollsInr > 0) {
    extrasTotal += extras.tollsInr;
    lineItems.push({
      key: 'tolls',
      labelKey: 'fare.line.tolls',
      detail: 'Actual receipt',
      amountInr: roundMoney(extras.tollsInr),
      basis: 'user_input',
    });
  }

  if (extras.parkingInr > 0) {
    extrasTotal += extras.parkingInr;
    lineItems.push({
      key: 'parking',
      labelKey: 'fare.line.parking',
      detail: 'Actual receipt',
      amountInr: roundMoney(extras.parkingInr),
      basis: 'user_input',
    });
  }

  const unrounded = roundMoney(dist.total + waitAmt + nightSurcharge + extrasTotal);
  const total = applyRounding(unrounded, rule.rounding);

  return {
    lineItems,
    subtotalBeforeNightInr: roundMoney(dist.total + waitAmt),
    nightSurchargeInr: nightSurcharge,
    extrasInr: roundMoney(extrasTotal),
    exactUnroundedInr: unrounded,
    exactTotalInr: total,
  };
}

export function calculateFare(rule: FareRule, input: FareCalculationInput): FareCalculationResult {
  const isNight =
    input.forceNight !== undefined
      ? input.forceNight
      : rule.night.enabled &&
        isTimeInNightWindow(
          input.tripHour,
          input.tripMinute,
          rule.night.startHour,
          rule.night.startMinute,
          rule.night.endHour,
          rule.night.endMinute
        );

  const extras = {
    heavyLuggageItems: Math.max(0, input.heavyLuggageItems ?? 0),
    tollsInr: Math.max(0, input.tollsInr ?? 0),
    parkingInr: Math.max(0, input.parkingInr ?? 0),
    includeReturnCharge: Boolean(input.includeReturnCharge),
  };

  if (rule.distanceSlabs.length === 0) {
    return {
      ruleId: rule.id,
      ruleVersion: rule.ruleVersion,
      notificationNumber: rule.source.notificationNumber,
      hasFixedTariff: rule.hasFixedTariff,
      isNightApplied: false,
      lineItems: [],
      subtotalBeforeNightInr: 0,
      nightSurchargeInr: 0,
      extrasInr: 0,
      exactUnroundedInr: 0,
      exactTotalInr: 0,
      range: {
        lowInr: 0,
        midInr: 0,
        highInr: 0,
        assumptions: ['No fixed government slab applies to this category.'],
      },
    };
  }

  const mid = computeSingleFare(rule, input.distanceKm, input.waitingMinutes, isNight, extras);

  const distUncPct = Math.max(0, input.distanceUncertaintyPct ?? 0.1);
  const waitUncMin = Math.max(0, input.waitingUncertaintyMin ?? 5);

  const lowDist = Math.max(0, input.distanceKm * (1 - distUncPct));
  const highDist = input.distanceKm * (1 + distUncPct);
  const lowWait = Math.max(0, input.waitingMinutes - Math.min(waitUncMin, input.waitingMinutes));
  const highWait = input.waitingMinutes + waitUncMin;

  const low = computeSingleFare(rule, lowDist, lowWait, isNight, extras);
  const high = computeSingleFare(rule, highDist, highWait, isNight, extras);

  // Add rounding margin awareness
  const roundingBuffer = rule.rounding.mode === 'none' ? 0 : rule.rounding.increment;

  return {
    ruleId: rule.id,
    ruleVersion: rule.ruleVersion,
    notificationNumber: rule.source.notificationNumber,
    hasFixedTariff: rule.hasFixedTariff,
    isNightApplied: isNight,
    lineItems: mid.lineItems,
    subtotalBeforeNightInr: mid.subtotalBeforeNightInr,
    nightSurchargeInr: mid.nightSurchargeInr,
    extrasInr: mid.extrasInr,
    exactUnroundedInr: mid.exactUnroundedInr,
    exactTotalInr: mid.exactTotalInr,
    range: {
      lowInr: Math.max(0, Math.floor(Math.min(low.exactTotalInr, mid.exactTotalInr))),
      midInr: mid.exactTotalInr,
      highInr: Math.ceil(Math.max(high.exactTotalInr, mid.exactTotalInr) + (roundingBuffer > 1 ? roundingBuffer : 0)),
      assumptions: [
        `Distance variance: ±${Math.round(distUncPct * 100)}% (${lowDist.toFixed(1)}–${highDist.toFixed(1)} km)`,
        `Waiting variance: ${lowWait.toFixed(0)}–${highWait.toFixed(0)} min`,
        `Rounding: ${rule.rounding.mode} ₹${rule.rounding.increment}`,
        isNight ? `Night rate (${rule.night.multiplier}×) applied` : 'Daytime rate applied',
      ],
    },
  };
}

/**
 * Select the rule version effective on a specific YYYY-MM-DD date.
 */
export function selectActiveRule(
  rules: FareRule[],
  vehicleType: VehicleType,
  zone: ZoneType,
  tripDateIso: string
): FareRule | null {
  const candidates = rules.filter((r) => {
    if (r.vehicleType !== vehicleType) return false;
    if (!r.zones.includes(zone)) return false;
    if (tripDateIso < r.source.effectiveFrom) return false;
    if (r.source.effectiveTo && tripDateIso > r.source.effectiveTo) return false;
    return true;
  });

  if (candidates.length === 0) return null;

  // Prefer non-example verified rules with the most recent effectiveFrom date
  candidates.sort((a, b) => {
    if (a.source.isExample !== b.source.isExample) return a.source.isExample ? 1 : -1;
    return b.source.effectiveFrom.localeCompare(a.source.effectiveFrom);
  });

  return candidates[0];
}
