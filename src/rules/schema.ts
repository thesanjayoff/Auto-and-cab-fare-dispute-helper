import { z } from 'zod';

export const VehicleTypeSchema = z.enum([
  'auto',
  'metered_taxi',
  'radio_taxi',
  'app_cab',
  'airport_prepaid',
]);

export const ZoneSchema = z.enum([
  'chennai_metro',
  'tamil_nadu_districts',
  'ghat_road',
  'airport_maa',
  'railway_station',
  'demo_city',
]);

export const VerificationStatusSchema = z.enum([
  'verified_gazette',
  'secondary_verified',
  'needs_verification',
  'example_only',
]);

export const SourceConflictSchema = z.object({
  topic: z.string().min(1),
  secondaryClaim: z.string().min(1),
  officialText: z.string().min(1),
  resolution: z.string().min(1),
});

export const RuleSourceSchema = z.object({
  authority: z.string().min(1),
  notificationNumber: z.string().min(1),
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  effectiveTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  sourceUrl: z.string().url(),
  retrievalDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  lastVerifiedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  verificationStatus: VerificationStatusSchema,
  isExample: z.boolean(),
  supersedes: z.string().nullable(),
  notes: z.string(),
  ambiguities: z.array(z.string()),
  sourceConflicts: z.array(SourceConflictSchema),
});

export const DistanceSlabSchema = z.object({
  /** Inclusive lower bound in km. First slab must start at 0. */
  fromKm: z.number().min(0),
  /** Exclusive upper bound in km, or null for unbounded final slab. */
  toKm: z.number().positive().nullable(),
  /** Flat fare covering this entire slab (used for minimum fare slab). */
  flatFare: z.number().min(0).nullable(),
  /** Per-km rate applied to distance within this slab (when flatFare is null). */
  perKmRate: z.number().min(0).nullable(),
  labelKey: z.string().min(1),
});

export const WaitingRuleSchema = z.object({
  freeMinutes: z.number().min(0),
  blockMinutes: z.number().positive(),
  chargePerBlock: z.number().min(0),
  roundPartialBlock: z.enum(['exact', 'ceil', 'floor']),
  note: z.string(),
});

export const NightRuleSchema = z.object({
  enabled: z.boolean(),
  startHour: z.number().int().min(0).max(23),
  startMinute: z.number().int().min(0).max(59),
  endHour: z.number().int().min(0).max(23),
  endMinute: z.number().int().min(0).max(59),
  multiplier: z.number().min(1),
  flatSurcharge: z.number().min(0),
  appliesToWaiting: z.boolean(),
  note: z.string(),
});

export const LuggageRuleSchema = z.object({
  personalBaggageFree: z.boolean(),
  freeAllowanceDescription: z.string(),
  heavyExtraPerItem: z.number().min(0),
  note: z.string(),
});

export const ReturnChargeRuleSchema = z.object({
  applicable: z.boolean(),
  thresholdKm: z.number().min(0).nullable(),
  multiplierOnExcessKm: z.number().min(0).nullable(),
  note: z.string(),
});

export const RoundingRuleSchema = z.object({
  mode: z.enum(['none', 'nearest', 'ceil', 'floor']),
  increment: z.number().positive(),
  note: z.string(),
});

export const PrepaidZoneEntrySchema = z.object({
  zoneId: z.string().min(1),
  nameEn: z.string().min(1),
  nameTa: z.string().min(1),
  approxKm: z.number().positive(),
  lowFareInr: z.number().positive(),
  highFareInr: z.number().positive(),
  nightSurchargeLowInr: z.number().min(0),
  nightSurchargeHighInr: z.number().min(0),
});

export const WorkedExampleSchema = z.object({
  id: z.string().min(1),
  description: z.string().min(1),
  distanceKm: z.number().min(0),
  waitingMinutes: z.number().min(0),
  isNight: z.boolean(),
  expectedTotalInr: z.number().min(0),
  source: z.string().min(1),
});

export const FareRuleSchema = z.object({
  id: z.string().min(1),
  schemaVersion: z.literal('1.0'),
  ruleVersion: z.string().min(1),
  titleEn: z.string().min(1),
  titleTa: z.string().min(1),
  vehicleType: VehicleTypeSchema,
  zones: z.array(ZoneSchema).min(1),
  currency: z.literal('INR'),
  hasFixedTariff: z.boolean(),
  source: RuleSourceSchema,
  distanceSlabs: z.array(DistanceSlabSchema),
  waiting: WaitingRuleSchema,
  night: NightRuleSchema,
  luggage: LuggageRuleSchema,
  returnCharge: ReturnChargeRuleSchema,
  tollHandling: z.object({
    includedInBase: z.boolean(),
    note: z.string(),
  }),
  parkingHandling: z.object({
    includedInBase: z.boolean(),
    note: z.string(),
  }),
  rounding: RoundingRuleSchema,
  prepaidZones: z.array(PrepaidZoneEntrySchema).optional(),
  aggregatorGuidance: z
    .object({
      minDynamicFactor: z.number().positive(),
      maxDynamicFactor: z.number().positive(),
      driverPayoutOwnVehicleMinPct: z.number().min(0).max(100),
      driverPayoutFleetVehicleMinPct: z.number().min(0).max(100),
      cancellationFeeMaxPct: z.number().min(0).max(100),
      cancellationFeeCapInr: z.number().min(0),
      adoptedByState: z.boolean(),
    })
    .optional(),
  meterRecalibrationNote: z.string().optional(),
  workedExamples: z.array(WorkedExampleSchema).optional(),
});

export type VehicleType = z.infer<typeof VehicleTypeSchema>;
export type ZoneType = z.infer<typeof ZoneSchema>;
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;
export type FareRule = z.infer<typeof FareRuleSchema>;
export type DistanceSlab = z.infer<typeof DistanceSlabSchema>;
export type PrepaidZoneEntry = z.infer<typeof PrepaidZoneEntrySchema>;
