import type { FareRule } from '../rules/schema';
import { calculateFare } from '../rules/engine';

export interface MeterReading {
  distanceKm: number;
  fareInr: number;
}

export interface MeterComparisonResult {
  ruleExpectedRange: { lowInr: number; midInr: number; highInr: number };
  meterFareDeltaInr: number;
  distanceDeltaPct: number | null;
  status: 'within_range' | 'above_range' | 'below_range';
  possibleReasonsEn: string[];
  possibleReasonsTa: string[];
}

/**
 * Post-processes noisy on-device OCR meter text into a candidate numeric reading
 * (fixing common 7-segment confusions: O->0, I/l->1, S->5, B->8, Z->2).
 * Always require user confirmation after this step.
 */
export function postProcessMeterOcrText(raw: string): number | null {
  const trimmed = raw.trim();
  // Only map 7-segment lookalikes when the input is actually numeric-like OCR output
  if (!trimmed || !/^[\s₹Rs.,0-9OoIl|SsBbZz]+$/.test(trimmed)) {
    return null;
  }
  const cleaned = trimmed
    .replace(/Rs\.?/gi, '')
    .replace(/[Oo]/g, '0')
    .replace(/[Il|]/g, '1')
    .replace(/[Ss]/g, '5')
    .replace(/[Bb]/g, '8')
    .replace(/[Zz]/g, '2')
    .replace(/[^\d.]/g, '');

  if (!cleaned) return null;
  const match = cleaned.match(/\d+(?:\.\d{1,2})?/);
  if (!match) return null;
  const value = Number(match[0]);
  if (!Number.isFinite(value) || value < 0 || value > 50000) return null;
  return value;
}

export function compareMeterWithEstimate(
  rule: FareRule,
  startReading: MeterReading,
  endReading: MeterReading,
  routeEstimateKm: number | null,
  waitingMinutes: number,
  tripHour: number,
  tripMinute: number
): MeterComparisonResult {
  const meterDist = Math.max(0, Number((endReading.distanceKm - startReading.distanceKm).toFixed(2)));
  const meterFare = Math.max(0, Number((endReading.fareInr - startReading.fareInr).toFixed(2)));

  const effectiveDist = meterDist > 0 ? meterDist : routeEstimateKm ?? 0;
  const calc = calculateFare(rule, {
    distanceKm: effectiveDist,
    waitingMinutes,
    tripHour,
    tripMinute,
    distanceUncertaintyPct: 0.08,
    waitingUncertaintyMin: 5,
  });

  const distDeltaPct =
    routeEstimateKm && routeEstimateKm > 0 && meterDist > 0
      ? Number((((meterDist - routeEstimateKm) / routeEstimateKm) * 100).toFixed(1))
      : null;

  let status: MeterComparisonResult['status'] = 'within_range';
  let fareDelta = 0;
  if (meterFare > calc.range.highInr) {
    status = 'above_range';
    fareDelta = Number((meterFare - calc.range.highInr).toFixed(2));
  } else if (meterFare < calc.range.lowInr) {
    status = 'below_range';
    fareDelta = Number((meterFare - calc.range.lowInr).toFixed(2));
  }

  const reasonsEn: string[] = [];
  const reasonsTa: string[] = [];

  if (status === 'above_range') {
    reasonsEn.push('Longer actual route taken (e.g., one-way, diversion, or flyover detour)');
    reasonsEn.push('Waiting / slow-traffic detention time higher than assumed');
    reasonsEn.push('Night window or interim meter conversion chart differences');
    reasonsEn.push('Rounding increment or different slab/zone applied');
    reasonsTa.push('மாற்றுப் பாதை அல்லது போக்குவரத்து திருப்பத்தால் அதிக தூரம்');
    reasonsTa.push('நினைத்ததை விட அதிக காத்திருப்பு / நெரிசல் நேரம்');
    reasonsTa.push('இரவு நேர விகிதம் அல்லது இடைக்கால மாற்ற அட்டவணை வேறுபாடு');
    reasonsTa.push('முழுமையாக்கல் அல்லது வேறு அடுக்கு/மண்டல விதி');
  } else if (distDeltaPct !== null && Math.abs(distDeltaPct) > 15) {
    reasonsEn.push('Meter distance differs notably from route estimate; verify start/end readings.');
    reasonsTa.push('மீட்டர் தூரமும் பாதை மதிப்பீடும் வேறுபடுகின்றன; தொடக்க/முடிவு அளவுகளைச் சரிபார்க்கவும்.');
  } else {
    reasonsEn.push('Meter reading aligns with the rule-based range for these inputs.');
    reasonsTa.push('மீட்டர் அளவு இந்த உள்ளீடுகளுக்கான விதி அடிப்படையிலான வரம்புடன் பொருந்துகிறது.');
  }

  return {
    ruleExpectedRange: {
      lowInr: calc.range.lowInr,
      midInr: calc.range.midInr,
      highInr: calc.range.highInr,
    },
    meterFareDeltaInr: fareDelta,
    distanceDeltaPct: distDeltaPct,
    status,
    possibleReasonsEn: reasonsEn,
    possibleReasonsTa: reasonsTa,
  };
}
