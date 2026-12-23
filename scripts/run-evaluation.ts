import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getRuleById } from '../src/rules/registry';
import { calculateFare } from '../src/rules/engine';
import { postProcessMeterOcrText } from '../src/meter/meterCheck';
import { findAccusatoryTerms } from '../src/i18n';

interface FixtureRide {
  id: string;
  ruleId: string;
  label: string;
  distanceKm: number;
  waitingMinutes: number;
  hour: number;
  minute: number;
  expectedExact: number;
  observedMeter: number;
}

const fixtures = JSON.parse(
  readFileSync(join(process.cwd(), 'src', 'data', 'fixtures', 'rides-fixtures.json'), 'utf-8')
) as { rides: FixtureRide[] };

let exactMatches = 0;
let inRange = 0;
let maxAbsError = 0;
let sumAbsError = 0;

for (const ride of fixtures.rides) {
  const rule = getRuleById(ride.ruleId)!;
  const res = calculateFare(rule, {
    distanceKm: ride.distanceKm,
    waitingMinutes: ride.waitingMinutes,
    tripHour: ride.hour,
    tripMinute: ride.minute,
    distanceUncertaintyPct: 0.1,
    waitingUncertaintyMin: 5,
  });
  if (res.exactTotalInr === ride.expectedExact) exactMatches++;
  if (ride.observedMeter >= res.range.lowInr && ride.observedMeter <= res.range.highInr) {
    inRange++;
  }
  const err = Math.abs(ride.observedMeter - res.exactTotalInr);
  sumAbsError += err;
  if (err > maxAbsError) maxAbsError = err;
}

const ocrSamples: Array<[string, number | null]> = [
  ['₹50', 50],
  ['lO5.5O', 105.5],
  ['S2.B', 52.8],
  ['Z40', 240],
  ['13O.00', 130],
  ['no digits', null],
];
const ocrCorrect = ocrSamples.filter(([raw, exp]) => postProcessMeterOcrText(raw) === exp).length;

const enCopy = readFileSync(join(process.cwd(), 'src', 'i18n', 'en.json'), 'utf-8');
const taCopy = readFileSync(join(process.cwd(), 'src', 'i18n', 'ta.json'), 'utf-8');
const copyHits = [...findAccusatoryTerms(enCopy), ...findAccusatoryTerms(taCopy)];

console.log('=== Kattanam Thunai Automated Evaluation Report ===');
console.log(`Dataset type: SYNTHETIC / ANONYMIZED FIXTURES (${fixtures.rides.length} rides)`);
console.log('Note: Field evaluation on 100 real rides, 50 odometer routes, 200 meter photos,');
console.log('      and 10 riders + 5 drivers requires physical collection and is NOT fabricated.');
console.log('');
console.log(`Fare engine exact formula match : ${exactMatches}/${fixtures.rides.length} (${((exactMatches / fixtures.rides.length) * 100).toFixed(1)}%)`);
console.log(`Observed meter within range     : ${inRange}/${fixtures.rides.length} (${((inRange / fixtures.rides.length) * 100).toFixed(1)}%)`);
console.log(`Mean abs diff vs exact formula  : ₹${(sumAbsError / fixtures.rides.length).toFixed(2)} (max ₹${maxAbsError})`);
console.log(`OCR post-processor smoke checks : ${ocrCorrect}/${ocrSamples.length}`);
console.log(`Accusatory copy hits (EN + TA)  : ${copyHits.length}`);
if (copyHits.length > 0 || exactMatches < fixtures.rides.length || inRange < fixtures.rides.length) {
  process.exit(1);
}
