import { useState, useEffect, useMemo } from 'react';
import { ArrowUpDown, Plus, Trash2, FileText, Users, Car, Bike } from 'lucide-react';
import { LOCAL_PLACES, type PlaceEntry } from '../routing/places';
import { estimateRoutes, type RouteOption } from '../routing/routeService';
import { ALL_RULES } from '../rules/registry';
import { calculateFare, selectActiveRule } from '../rules/engine';
import type { VehicleType, ZoneType } from '../rules/schema';
import { PlacePicker } from './PlacePicker';
import { RoutePreviewSvg } from './RoutePreviewSvg';
import { SourceBadge } from './SourceBadge';
import { SummaryModal } from './SummaryModal';
import type { SavedTripRecord } from '../security/vault';
import { t, type Locale } from '../i18n';

interface EstimateViewProps {
  locale: Locale;
  historyEnabled: boolean;
  onSaveTrip: (trip: SavedTripRecord) => void;
  onOpenCabChecker: () => void;
}

export function EstimateView({
  locale,
  historyEnabled,
  onSaveTrip,
  onOpenCabChecker,
}: EstimateViewProps) {
  const [pickup, setPickup] = useState<PlaceEntry>(LOCAL_PLACES[1]); // Chennai Central
  const [dropoff, setDropoff] = useState<PlaceEntry>(LOCAL_PLACES[6]); // T. Nagar
  const [stops, setStops] = useState<PlaceEntry[]>([]);
  const [vehicleType, setVehicleType] = useState<VehicleType>('auto');
  const [zone, setZone] = useState<ZoneType>('chennai_metro');
  const [tripDate, setTripDate] = useState('2026-12-23');
  const [tripTime, setTripTime] = useState('14:30');
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string>('');
  const [waitingMin, setWaitingMin] = useState(5);
  const [heavyLuggage, setHeavyLuggage] = useState(0);
  const [tolls, setTolls] = useState(0);
  const [parking, setParking] = useState(0);
  const [includeReturn, setIncludeReturn] = useState(false);
  const [quotedFareRaw, setQuotedFareRaw] = useState('');
  const [splitPeople, setSplitPeople] = useState(1);
  const [showSummary, setShowSummary] = useState(false);

  // Sync airport zone automatically if Airport Prepaid selected
  useEffect(() => {
    if (vehicleType === 'airport_prepaid') {
      setZone('airport_maa');
    } else if (zone === 'airport_maa') {
      setZone('chennai_metro');
    }
  }, [vehicleType, zone]);

  // Compute routes across pickup -> intermediate stops -> dropoff
  useEffect(() => {
    let active = true;
    const compute = async () => {
      const chain = [pickup, ...stops, dropoff];
      if (chain.length === 2) {
        const res = await estimateRoutes(chain[0], chain[1]);
        if (!active) return;
        setRoutes(res);
        setSelectedRouteId((prev) => (res.some((r) => r.id === prev) ? prev : res[0].id));
      } else {
        let totalFastKm = 0;
        let totalFastMin = 0;
        const coords = [];
        for (let i = 0; i < chain.length - 1; i++) {
          const seg = await estimateRoutes(chain[i], chain[i + 1]);
          totalFastKm += seg[0].distanceKm;
          totalFastMin += seg[0].durationMin;
          coords.push(...seg[0].coordinates);
        }
        const combined: RouteOption[] = [
          {
            id: 'multi-stop-fastest',
            labelKey: 'estimate.routeFastest',
            distanceKm: Number(totalFastKm.toFixed(2)),
            durationMin: totalFastMin,
            uncertaintyPct: 0.15,
            method: 'offline_corridor_estimate',
            coordinates: coords,
            attribution: 'Offline multi-stop estimate · © OpenStreetMap contributors (ODbL)',
          },
        ];
        if (!active) return;
        setRoutes(combined);
        setSelectedRouteId(combined[0].id);
      }
    };
    compute();
    return () => {
      active = false;
    };
  }, [pickup, dropoff, stops]);

  const selectedRoute = routes.find((r) => r.id === selectedRouteId) ?? routes[0];
  const distanceKm = selectedRoute?.distanceKm ?? 5.0;
  const uncertaintyPct = selectedRoute?.uncertaintyPct ?? 0.12;

  const activeRule = useMemo(
    () =>
      selectActiveRule(ALL_RULES, vehicleType, zone, tripDate) ??
      ALL_RULES.find((r) => r.vehicleType === vehicleType) ??
      ALL_RULES[0],
    [vehicleType, zone, tripDate]
  );

  const [tripHour, tripMinute] = tripTime.split(':').map((n) => Number(n) || 0);

  const fareResult = useMemo(
    () =>
      calculateFare(activeRule, {
        distanceKm,
        waitingMinutes: waitingMin,
        tripHour,
        tripMinute,
        heavyLuggageItems: heavyLuggage,
        tollsInr: tolls,
        parkingInr: parking,
        includeReturnCharge: includeReturn,
        distanceUncertaintyPct: uncertaintyPct,
        waitingUncertaintyMin: 5,
      }),
    [activeRule, distanceKm, waitingMin, tripHour, tripMinute, heavyLuggage, tolls, parking, includeReturn, uncertaintyPct]
  );

  const quotedFare = quotedFareRaw.trim() !== '' ? Number(quotedFareRaw) : null;

  const swapEndpoints = () => {
    setPickup(dropoff);
    setDropoff(pickup);
  };

  const vehicles: Array<{ id: VehicleType; icon: typeof Car }> = [
    { id: 'auto', icon: Bike },
    { id: 'metered_taxi', icon: Car },
    { id: 'app_cab', icon: Car },
    { id: 'airport_prepaid', icon: Car },
  ];

  const handleSave = (extra: {
    meterPhotoDataUrl?: string;
    platePhotoDataUrl?: string;
    agreedFareInr?: number;
  }) => {
    onSaveTrip({
      id: `trip-${Date.now()}`,
      createdAtIso: new Date().toISOString(),
      pickupName: locale === 'ta' ? pickup.nameTa : pickup.nameEn,
      dropoffName: locale === 'ta' ? dropoff.nameTa : dropoff.nameEn,
      vehicleType,
      distanceKm,
      lowInr: fareResult.range.lowInr,
      highInr: fareResult.range.highInr,
      agreedFareInr: extra.agreedFareInr,
      ruleId: activeRule.id,
      ruleVersion: activeRule.ruleVersion,
      meterPhotoDataUrl: extra.meterPhotoDataUrl,
      platePhotoDataUrl: extra.platePhotoDataUrl,
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[var(--ink)]">{t(locale, 'estimate.title')}</h2>
          <button
            type="button"
            onClick={swapEndpoints}
            className="flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--border)] px-3 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--primary-soft)]"
          >
            <ArrowUpDown size={14} />
            {t(locale, 'estimate.swap')}
          </button>
        </div>

        {/* Saved quick routes */}
        <div className="mb-3 flex flex-wrap gap-1.5">
          {[
            { label: locale === 'ta' ? 'சென்ட்ரல் → தி.நகர்' : 'Central → T. Nagar', from: 'mas', to: 'tnagar' },
            { label: locale === 'ta' ? 'எழும்பூர் → மெரினா' : 'Egmore → Marina', from: 'ms', to: 'marina' },
            { label: locale === 'ta' ? 'சென்ட்ரல் → விமான நிலையம்' : 'Central → Airport', from: 'mas', to: 'maa' },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setPickup(LOCAL_PLACES.find((p) => p.id === preset.from)!);
                setDropoff(LOCAL_PLACES.find((p) => p.id === preset.to)!);
                setStops([]);
              }}
              className="min-h-[36px] rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--ink)] hover:bg-[var(--primary-soft)]"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <PlacePicker
            locale={locale}
            label={t(locale, 'estimate.pickup')}
            places={LOCAL_PLACES}
            selected={pickup}
            onSelect={setPickup}
            voiceButtonLabel={t(locale, 'estimate.voicePickup')}
          />

          {stops.map((stop, idx) => (
            <div key={`${stop.id}-${idx}`} className="flex items-end gap-2">
              <div className="flex-1">
                <PlacePicker
                  locale={locale}
                  label={`${locale === 'ta' ? 'இடைநிறுத்தம்' : 'Stop'} ${idx + 1}`}
                  places={LOCAL_PLACES}
                  selected={stop}
                  onSelect={(p) =>
                    setStops((prev) => prev.map((it, i) => (i === idx ? p : it)))
                  }
                  voiceButtonLabel="Voice stop"
                />
              </div>
              <button
                type="button"
                onClick={() => setStops((prev) => prev.filter((_, i) => i !== idx))}
                className="tap-target flex items-center justify-center rounded-xl border border-[var(--border)] text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                aria-label="Remove stop"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}

          <PlacePicker
            locale={locale}
            label={t(locale, 'estimate.dropoff')}
            places={LOCAL_PLACES}
            selected={dropoff}
            onSelect={setDropoff}
            voiceButtonLabel={t(locale, 'estimate.voiceDropoff')}
          />

          {stops.length < 3 && (
            <button
              type="button"
              onClick={() => setStops((prev) => [...prev, LOCAL_PLACES[7]])}
              className="flex min-h-[40px] items-center gap-1 rounded-xl border border-dashed border-[var(--border)] px-3 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--primary-soft)]"
            >
              <Plus size={14} />
              {t(locale, 'estimate.addStop')}
            </button>
          )}
        </div>

        {/* Vehicle selector */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {vehicles.map(({ id, icon: Icon }) => {
            const active = vehicleType === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setVehicleType(id)}
                aria-pressed={active}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold transition ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                    : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--primary-soft)]'
                }`}
              >
                <Icon size={18} aria-hidden="true" />
                <span className="text-center leading-tight">{t(locale, `vehicle.${id}`)}</span>
              </button>
            );
          })}
        </div>

        {/* Zone, Date, Time */}
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
              {locale === 'ta' ? 'மண்டலம்' : 'Zone'}
            </label>
            <select
              value={zone}
              onChange={(e) => setZone(e.target.value as ZoneType)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
            >
              <option value="chennai_metro">{t(locale, 'zone.chennai_metro')}</option>
              <option value="tamil_nadu_districts">{t(locale, 'zone.tamil_nadu_districts')}</option>
              <option value="ghat_road">{t(locale, 'zone.ghat_road')}</option>
              <option value="airport_maa">{t(locale, 'zone.airport_maa')}</option>
              <option value="railway_station">{t(locale, 'zone.railway_station')}</option>
              <option value="demo_city">{t(locale, 'zone.demo_city')}</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
              {t(locale, 'estimate.dateLabel')}
            </label>
            <input
              type="date"
              value={tripDate}
              onChange={(e) => setTripDate(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
              {t(locale, 'estimate.timeLabel')}
            </label>
            <input
              type="time"
              value={tripTime}
              onChange={(e) => setTripTime(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Route options & SVG preview */}
      {routes.length > 0 && selectedRoute && (
        <div className="space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--ink)]">
              {t(locale, 'estimate.routeOptions')}
            </h3>
            <span className="text-xs text-[var(--ink-muted)]">
              {t(locale, 'estimate.margin')}: ±{Math.round(uncertaintyPct * 100)}%
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {routes.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRouteId(r.id)}
                className={`rounded-xl border px-2 py-2 text-left text-xs ${
                  r.id === selectedRouteId
                    ? 'border-[var(--primary)] bg-[var(--primary-soft)] font-bold text-[var(--primary)]'
                    : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink)]'
                }`}
              >
                <div>{t(locale, r.labelKey)}</div>
                <div className="tabular-nums mt-0.5 text-sm font-bold">{r.distanceKm} km</div>
                <div className="text-[11px] opacity-80">~{r.durationMin} min</div>
              </button>
            ))}
          </div>
          <RoutePreviewSvg
            routes={routes}
            selectedId={selectedRoute.id}
            pickupLabel={locale === 'ta' ? pickup.nameTa : pickup.areaEn}
            dropoffLabel={locale === 'ta' ? dropoff.nameTa : dropoff.areaEn}
          />
        </div>
      )}

      {/* Source Provenance Badge */}
      <SourceBadge rule={activeRule} locale={locale} />

      {/* App Cab Special Handling */}
      {vehicleType === 'app_cab' ? (
        <div className="rounded-2xl border border-[var(--amber)] bg-[var(--amber-soft)] p-4">
          <h3 className="text-base font-bold text-[#734500]">
            {t(locale, 'estimate.appCabNoticeTitle')}
          </h3>
          <p className="mt-1 text-sm text-[#734500]">
            {t(locale, 'estimate.appCabNoticeBody')}
          </p>
          <button
            type="button"
            onClick={onOpenCabChecker}
            className="mt-3 rounded-xl bg-[var(--primary)] px-4 py-3 text-sm font-semibold text-white hover:bg-[var(--primary-hover)]"
          >
            {t(locale, 'estimate.openCabChecker')}
          </button>
        </div>
      ) : (
        <>
          {/* Main Range Output Card */}
          <div className="rounded-2xl border-2 border-[var(--primary)] bg-[var(--surface)] p-5 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                  {t(locale, 'estimate.rangeTitle')}
                </div>
                <div className="tabular-nums mt-1 text-4xl font-extrabold text-[var(--primary)]">
                  ₹{fareResult.range.lowInr}–₹{fareResult.range.highInr}
                </div>
                <div className="mt-1 text-xs text-[var(--ink-muted)]">
                  {t(locale, 'estimate.exactMid')}: ₹{fareResult.exactTotalInr} ·{' '}
                  {fareResult.isNightApplied
                    ? locale === 'ta'
                      ? 'இரவு விகிதம் பொருந்தும்'
                      : 'Night rate applied'
                    : locale === 'ta'
                      ? 'பகல் விகிதம்'
                      : 'Day rate applied'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSummary(true)}
                className="flex items-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-3 text-sm font-semibold text-white hover:bg-[var(--primary-hover)]"
              >
                <FileText size={16} />
                {t(locale, 'estimate.openSummary')}
              </button>
            </div>

            <p className="mt-3 rounded-lg bg-[var(--amber-soft)] px-3 py-2 text-xs font-medium text-[#734500]">
              {t(locale, 'banner.notLegalFare')}
            </p>

            {/* Quoted Fare Comparison */}
            <div className="mt-4">
              <label className="mb-1 block text-xs font-semibold text-[var(--ink)]">
                {t(locale, 'estimate.quotedFare')}
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={quotedFareRaw}
                onChange={(e) => setQuotedFareRaw(e.target.value)}
                placeholder="e.g. 180"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums"
              />
              {quotedFare !== null && quotedFare >= 0 && (
                <div className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-xs font-medium text-[var(--ink)]">
                  {quotedFare > fareResult.range.highInr
                    ? t(locale, 'estimate.compareAbove', {
                        quoted: quotedFare,
                        low: fareResult.range.lowInr,
                        high: fareResult.range.highInr,
                      })
                    : quotedFare < fareResult.range.lowInr
                      ? t(locale, 'estimate.compareBelow', {
                          quoted: quotedFare,
                          low: fareResult.range.lowInr,
                          high: fareResult.range.highInr,
                        })
                      : t(locale, 'estimate.compareWithin', {
                          quoted: quotedFare,
                          low: fareResult.range.lowInr,
                          high: fareResult.range.highInr,
                        })}
                </div>
              )}
            </div>

            {/* Line-by-line Breakdown */}
            <div className="mt-4 border-t border-[var(--border)] pt-3">
              <h3 className="mb-2 text-sm font-bold text-[var(--ink)]">
                {t(locale, 'estimate.breakdown')}
              </h3>
              <ul className="divide-y divide-[var(--surface-muted)] text-sm">
                {fareResult.lineItems.map((item) => (
                  <li key={item.key} className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-medium text-[var(--ink)]">
                        {t(locale, item.labelKey)}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {item.detail} ·{' '}
                        <span className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                          {item.basis === 'rule_based'
                            ? t(locale, 'estimate.basisRule')
                            : item.basis === 'estimated'
                              ? t(locale, 'estimate.basisEst')
                              : t(locale, 'estimate.basisUser')}
                        </span>
                      </div>
                    </div>
                    <span className="tabular-nums font-bold text-[var(--ink)]">
                      ₹{item.amountInr.toFixed(0)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Airport Prepaid Zones */}
            {activeRule.prepaidZones && activeRule.prepaidZones.length > 0 && (
              <div className="mt-4 border-t border-[var(--border)] pt-3">
                <h4 className="mb-2 text-xs font-bold uppercase text-[var(--ink-muted)]">
                  Chennai Airport (MAA) Prepaid Zone Reference
                </h4>
                <div className="space-y-1.5 text-xs">
                  {activeRule.prepaidZones.map((z) => (
                    <div
                      key={z.zoneId}
                      className="flex items-center justify-between rounded-lg bg-[var(--bg)] px-3 py-2"
                    >
                      <span>{locale === 'ta' ? z.nameTa : z.nameEn}</span>
                      <span className="tabular-nums font-bold">
                        ₹{z.lowFareInr}–₹{z.highFareInr}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Shared Auto / Ride Split */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg)] px-3 py-2 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[var(--ink)]">
                <Users size={16} className="text-[var(--primary)]" />
                {t(locale, 'estimate.splitPeople')}
              </div>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSplitPeople(n)}
                    className={`min-h-[36px] min-w-[36px] rounded-lg border text-xs font-bold ${
                      splitPeople === n
                        ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                        : 'border-[var(--border)] bg-[var(--surface)]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <span className="tabular-nums ml-1 font-bold text-[var(--primary)]">
                  ₹{Math.ceil(fareResult.range.lowInr / splitPeople)}–₹
                  {Math.ceil(fareResult.range.highInr / splitPeople)} / {locale === 'ta' ? 'நபர்' : 'person'}
                </span>
              </div>
            </div>
          </div>

          {/* Driver-Perspective Editable Factors */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
            <h3 className="text-sm font-bold text-[var(--ink)]">
              {t(locale, 'estimate.driverFactors')}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              {t(locale, 'estimate.driverFactorsNote')}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                  {t(locale, 'estimate.waitingMin')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={180}
                  value={waitingMin}
                  onChange={(e) => setWaitingMin(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                  {t(locale, 'estimate.heavyLuggage')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={heavyLuggage}
                  onChange={(e) => setHeavyLuggage(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                  {t(locale, 'estimate.tolls')}
                </label>
                <input
                  type="number"
                  min={0}
                  value={tolls}
                  onChange={(e) => setTolls(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                  {t(locale, 'estimate.parking')}
                </label>
                <input
                  type="number"
                  min={0}
                  value={parking}
                  onChange={(e) => setParking(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums"
                />
              </div>
            </div>
            {activeRule.returnCharge.applicable && (
              <label className="mt-3 flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
                <input
                  type="checkbox"
                  checked={includeReturn}
                  onChange={(e) => setIncludeReturn(e.target.checked)}
                  className="h-5 w-5 min-h-[20px] accent-[var(--primary)]"
                />
                {t(locale, 'estimate.returnCharge')}
              </label>
            )}
          </div>
        </>
      )}

      {showSummary && (
        <SummaryModal
          locale={locale}
          pickupName={locale === 'ta' ? pickup.nameTa : pickup.nameEn}
          dropoffName={locale === 'ta' ? dropoff.nameTa : dropoff.nameEn}
          distanceKm={distanceKm}
          uncertaintyPct={uncertaintyPct}
          routeMethod={selectedRoute?.method ?? 'offline_corridor_estimate'}
          rule={activeRule}
          result={fareResult}
          quotedFare={quotedFare}
          onSaveRecord={historyEnabled ? handleSave : undefined}
          onClose={() => setShowSummary(false)}
        />
      )}
    </div>
  );
}
