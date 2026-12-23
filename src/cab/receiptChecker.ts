import { sanitizeNumber, sanitizePlainText } from '../security/sanitize';

export interface AppCabReceipt {
  operator: 'ola' | 'uber' | 'rapido' | 'other';
  baseFareInr: number;
  distanceKm: number;
  distanceChargeInr: number;
  durationMin: number;
  timeChargeInr: number;
  surgeMultiplier: number;
  surgeAmountInr: number;
  waitingChargeInr: number;
  tollsInr: number;
  taxesInr: number;
  cancellationOrFeeInr: number;
  discountInr: number;
  totalChargedInr: number;
}

export interface ReceiptCheckResult {
  itemizedSumInr: number;
  differenceInr: number;
  arithmeticOk: boolean;
  distanceGapPct: number | null;
  durationGapPct: number | null;
  observations: Array<{ severity: 'info' | 'note'; messageEn: string; messageTa: string }>;
}

/**
 * Parses pasted Ola / Uber / Rapido receipt text purely on-device.
 * Untrusted text is sanitized and ALWAYS shown on a confirm screen before checking.
 */
export function parseReceiptText(rawText: string): Partial<AppCabReceipt> {
  const text = sanitizePlainText(rawText, 4000);
  const lower = text.toLowerCase();

  let operator: AppCabReceipt['operator'] = 'other';
  if (lower.includes('uber')) operator = 'uber';
  else if (lower.includes('ola')) operator = 'ola';
  else if (lower.includes('rapido')) operator = 'rapido';

  const grabAmount = (patterns: RegExp[]): number | undefined => {
    for (const p of patterns) {
      const m = text.match(p);
      if (m && m[1]) {
        const v = Number(m[1].replace(/,/g, ''));
        if (Number.isFinite(v)) return sanitizeNumber(v, 0, 100000);
      }
    }
    return undefined;
  };

  const out: Partial<AppCabReceipt> = { operator };
  const base = grabAmount([/base\s*(?:fare|charge)[^\d]{0,12}(\d+(?:\.\d{1,2})?)/i]);
  if (base !== undefined) out.baseFareInr = base;

  const distKm = grabAmount([/(\d+(?:\.\d{1,2})?)\s*km/i, /distance[^\d]{0,12}(\d+(?:\.\d{1,2})?)\s*km/i]);
  if (distKm !== undefined) out.distanceKm = distKm;

  const distCharge = grabAmount([/distance\s*(?:fare|charge)[^\d₹]{0,12}(?:rs\.?|₹)?\s*(\d+(?:\.\d{1,2})?)/i]);
  if (distCharge !== undefined) out.distanceChargeInr = distCharge;

  const durMin = grabAmount([/(\d+(?:\.\d{1,2})?)\s*(?:min|mins|minutes)/i]);
  if (durMin !== undefined) out.durationMin = durMin;

  const timeCharge = grabAmount([/time\s*(?:fare|charge)[^\d₹]{0,12}(?:rs\.?|₹)?\s*(\d+(?:\.\d{1,2})?)/i]);
  if (timeCharge !== undefined) out.timeChargeInr = timeCharge;

  const surgeMult = grabAmount([/(\d+(?:\.\d{1,2})?)\s*x\s*(?:surge|peak|dynamic)/i, /surge[^\d]{0,12}(\d+(?:\.\d{1,2})?)\s*x/i]);
  if (surgeMult !== undefined) out.surgeMultiplier = Math.max(1, surgeMult);

  const surgeAmt = grabAmount([/(?:surge|peak|dynamic)\s*(?:charge|fare|fee)?[^\d₹]{0,12}(?:rs\.?|₹)?\s*(\d+(?:\.\d{1,2})?)/i]);
  if (surgeAmt !== undefined) out.surgeAmountInr = surgeAmt;

  const waiting = grabAmount([/wait(?:ing)?\s*(?:charge|fee|time)?[^\d₹]{0,12}(?:rs\.?|₹)?\s*(\d+(?:\.\d{1,2})?)/i]);
  if (waiting !== undefined) out.waitingChargeInr = waiting;

  const tolls = grabAmount([/toll(?:s)?[^\d₹]{0,12}(?:rs\.?|₹)?\s*(\d+(?:\.\d{1,2})?)/i]);
  if (tolls !== undefined) out.tollsInr = tolls;

  const taxes = grabAmount([/(?:gst|tax(?:es)?)[^\d₹]{0,12}(?:rs\.?|₹)?\s*(\d+(?:\.\d{1,2})?)/i]);
  if (taxes !== undefined) out.taxesInr = taxes;

  const cancel = grabAmount([/(?:cancel(?:lation)?|platform|booking)\s*(?:fee|charge)?[^\d₹]{0,12}(?:rs\.?|₹)?\s*(\d+(?:\.\d{1,2})?)/i]);
  if (cancel !== undefined) out.cancellationOrFeeInr = cancel;

  const discount = grabAmount([/(?:discount|promo|coupon)[^\d₹]{0,12}(?:rs\.?|₹)?\s*-?\s*(\d+(?:\.\d{1,2})?)/i]);
  if (discount !== undefined) out.discountInr = discount;

  const total = grabAmount([/(?:total|grand\s*total|amount\s*paid|bill\s*amount)[^\d₹]{0,12}(?:rs\.?|₹)?\s*(\d+(?:\.\d{1,2})?)/i]);
  if (total !== undefined) out.totalChargedInr = total;

  return out;
}

export function checkAppCabReceipt(
  receipt: AppCabReceipt,
  estimatedDistanceKm?: number,
  estimatedDurationMin?: number
): ReceiptCheckResult {
  const sum =
    receipt.baseFareInr +
    receipt.distanceChargeInr +
    receipt.timeChargeInr +
    receipt.surgeAmountInr +
    receipt.waitingChargeInr +
    receipt.tollsInr +
    receipt.taxesInr +
    receipt.cancellationOrFeeInr -
    receipt.discountInr;

  const roundedSum = Math.round(sum * 100) / 100;
  const diff = Math.round((receipt.totalChargedInr - roundedSum) * 100) / 100;
  const arithmeticOk = Math.abs(diff) <= 1;

  const observations: ReceiptCheckResult['observations'] = [];

  if (arithmeticOk) {
    observations.push({
      severity: 'info',
      messageEn: 'Itemized lines match the charged total (within ₹1 rounding).',
      messageTa: 'வரி வாரியான தொகைகள் மொத்தக் கட்டணத்துடன் பொருந்துகின்றன (₹1 முழுமையாக்கலுக்குள்).',
    });
  } else {
    observations.push({
      severity: 'note',
      messageEn: `Itemized lines sum to ₹${roundedSum}, which differs from ₹${receipt.totalChargedInr} by ₹${Math.abs(diff)}. Ask operator support to explain any unlisted fee or rounding.`,
      messageTa: `வரி வாரியான கூட்டுத்தொகை ₹${roundedSum}; மொத்தம் ₹${receipt.totalChargedInr} உடன் ₹${Math.abs(diff)} வேறுபாடு உள்ளது. பட்டியலிடப்படாத கட்டணம் உள்ளதா என்று நிறுவன ஆதரவில் கேட்கலாம்.`,
    });
  }

  if (receipt.surgeMultiplier > 2.0) {
    observations.push({
      severity: 'note',
      messageEn: `Entered dynamic multiplier (${receipt.surgeMultiplier}×) is above the 2× ceiling suggested in MoRTH MVAG 2025. Note that state adoption in Tamil Nadu varies — check the operator's terms.`,
      messageTa: `உள்ளிட்ட மாறும் பெருக்கி (${receipt.surgeMultiplier}×) மத்திய MVAG 2025 வழிகாட்டுதலின் 2× வரம்பை விட அதிகமாக உள்ளது. தமிழ்நாட்டில் மாநில அமலாக்கம் மாறுபடலாம்.`,
    });
  } else if (receipt.surgeMultiplier > 1.0) {
    observations.push({
      severity: 'info',
      messageEn: `Dynamic pricing (${receipt.surgeMultiplier}×) was applied. Dynamic pricing is set by the operator based on demand and availability; a higher fare alone does not mean a billing error.`,
      messageTa: `மாறும் கட்டணம் (${receipt.surgeMultiplier}×) பயன்படுத்தப்பட்டுள்ளது. தேவைக்கு ஏற்ப நிறுவனம் இதனை நிர்ணயிக்கிறது; அதிக தொகை என்பதால் மட்டுமே பிழை என்று அர்த்தமல்ல.`,
    });
  }

  if (receipt.cancellationOrFeeInr > 100) {
    observations.push({
      severity: 'note',
      messageEn: `Cancellation/platform fee (₹${receipt.cancellationOrFeeInr}) is above the ₹100 cancellation cap suggested in MoRTH MVAG 2025 (subject to state rules and fee type).`,
      messageTa: `ரத்து/தளக் கட்டணம் (₹${receipt.cancellationOrFeeInr}) MVAG 2025 வழிகாட்டுதலின் ₹100 வரம்பை விட அதிகமாக உள்ளது (மாநில விதிகள் மற்றும் கட்டண வகையைப் பொறுத்தது).`,
    });
  }

  let distanceGapPct: number | null = null;
  if (estimatedDistanceKm && estimatedDistanceKm > 0 && receipt.distanceKm > 0) {
    distanceGapPct = Number(
      (((receipt.distanceKm - estimatedDistanceKm) / estimatedDistanceKm) * 100).toFixed(1)
    );
    if (Math.abs(distanceGapPct) > 20) {
      observations.push({
        severity: 'note',
        messageEn: `App distance (${receipt.distanceKm} km) differs from the route estimate (${estimatedDistanceKm} km) by ${distanceGapPct > 0 ? '+' : ''}${distanceGapPct}%. Possible reasons: alternate route, diversion, U-turns, or GPS drift.`,
        messageTa: `ஆப் தூரம் (${receipt.distanceKm} கி.மீ) பாதை மதிப்பீட்டுடன் (${estimatedDistanceKm} கி.மீ) ${distanceGapPct}% வேறுபடுகிறது. மாற்றுப் பாதை, திருப்பம் அல்லது GPS மாறுபாடு காரணமாக இருக்கலாம்.`,
      });
    }
  }

  let durationGapPct: number | null = null;
  if (estimatedDurationMin && estimatedDurationMin > 0 && receipt.durationMin > 0) {
    durationGapPct = Number(
      (((receipt.durationMin - estimatedDurationMin) / estimatedDurationMin) * 100).toFixed(1)
    );
    if (durationGapPct > 40) {
      observations.push({
        severity: 'info',
        messageEn: `App duration (${receipt.durationMin} min) is longer than typical estimate (${estimatedDurationMin} min). Heavy Chennai traffic, rain, or stops often cause this.`,
        messageTa: `ஆப் நேரம் (${receipt.durationMin} நிமி) மதிப்பீட்டை (${estimatedDurationMin} நிமி) விட அதிகமாக உள்ளது. நெரிசல், மழை அல்லது நிறுத்தங்கள் காரணமாக இருக்கலாம்.`,
      });
    }
  }

  return {
    itemizedSumInr: roundedSum,
    differenceInr: diff,
    arithmeticOk,
    distanceGapPct,
    durationGapPct,
    observations,
  };
}
