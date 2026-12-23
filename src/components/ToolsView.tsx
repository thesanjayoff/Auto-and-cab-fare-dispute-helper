import { useState, useRef } from 'react';
import { Radio, Camera, Sparkles, Trash2, Play, Square } from 'lucide-react';
import { buildDemoTrace, processGpsTrace, type GpsPoint } from '../trace/traceProcessor';
import { compareMeterWithEstimate, postProcessMeterOcrText } from '../meter/meterCheck';
import { stripImageMetadata } from '../security/exifStripper';
import { ALL_RULES, getRuleById } from '../rules/registry';
import { answerRuleQuestionLocally, redactPiiForPreview } from '../ai/localAiHelper';
import { t, type Locale } from '../i18n';

interface ToolsViewProps {
  locale: Locale;
}

export function ToolsView({ locale }: ToolsViewProps) {
  // Trace state
  const [tracePoints, setTracePoints] = useState<GpsPoint[]>([]);
  const [tracing, setTracing] = useState(false);
  const [traceError, setTraceError] = useState('');
  const watchIdRef = useRef<number | null>(null);

  // Meter check state
  const [meterPhotoUrl, setMeterPhotoUrl] = useState<string | null>(null);
  const [rawOcrText, setRawOcrText] = useState('');
  const [startKm, setStartKm] = useState('0');
  const [startFare, setStartFare] = useState('0');
  const [endKm, setEndKm] = useState('5.0');
  const [endFare, setEndFare] = useState('135');
  const [routeEstKm, setRouteEstKm] = useState('4.8');
  const [meterResult, setMeterResult] = useState<ReturnType<typeof compareMeterWithEstimate> | null>(null);

  // Optional local AI state (OFF by default)
  const [aiEnabled, setAiEnabled] = useState(false);
  const [aiQuestion, setAiQuestion] = useState('What is the night fare window for autos?');
  const [aiResponse, setAiResponse] = useState<ReturnType<typeof answerRuleQuestionLocally> | null>(null);

  const traceSummary = tracePoints.length > 0 ? processGpsTrace(tracePoints) : null;

  const startTrace = () => {
    if (!navigator.geolocation) {
      setTraceError('Geolocation unavailable on this device. Load demo trace instead.');
      return;
    }
    setTraceError('');
    setTracing(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setTracePoints((prev) => [
          ...prev,
          {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            timestampMs: pos.timestamp,
            accuracyM: pos.coords.accuracy,
          },
        ]);
      },
      (err) => {
        setTraceError(err.message);
        setTracing(false);
      },
      { enableHighAccuracy: false, maximumAge: 5000, timeout: 10000 }
    );
  };

  const stopTrace = () => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setTracing(false);
  };

  const handleMeterPhoto = async (file: File | undefined) => {
    if (!file) return;
    const stripped = await stripImageMetadata(file);
    setMeterPhotoUrl(stripped.dataUrl);
  };

  const runOcrCleanup = () => {
    const val = postProcessMeterOcrText(rawOcrText);
    if (val !== null) {
      setEndFare(String(val));
    }
  };

  const runMeterCompare = () => {
    const rule = getRuleById('tn-auto-2026-go366')!;
    const res = compareMeterWithEstimate(
      rule,
      { distanceKm: Number(startKm) || 0, fareInr: Number(startFare) || 0 },
      { distanceKm: Number(endKm) || 0, fareInr: Number(endFare) || 0 },
      routeEstKm ? Number(routeEstKm) : null,
      5,
      14,
      0
    );
    setMeterResult(res);
  };

  return (
    <div className="space-y-4">
      {/* Opt-in GPS Trace */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <div className="mb-1 flex items-center gap-2">
          <Radio size={18} className="text-[var(--primary)]" />
          <h2 className="text-base font-bold text-[var(--ink)]">{t(locale, 'trace.title')}</h2>
        </div>
        <p className="text-xs text-[var(--ink-muted)]">{t(locale, 'trace.privacy')}</p>

        <div className="mt-3 flex flex-wrap gap-2">
          {!tracing ? (
            <button
              type="button"
              onClick={startTrace}
              className="flex items-center gap-1 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white"
            >
              <Play size={14} />
              {t(locale, 'trace.start')}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopTrace}
              className="flex items-center gap-1 rounded-xl bg-[var(--danger)] px-4 py-2 text-xs font-semibold text-white"
            >
              <Square size={14} />
              {t(locale, 'trace.stop')}
            </button>
          )}
          <button
            type="button"
            onClick={() => setTracePoints(buildDemoTrace())}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold"
          >
            {t(locale, 'trace.loadDemo')}
          </button>
          {tracePoints.length > 0 && (
            <button
              type="button"
              onClick={() => {
                stopTrace();
                setTracePoints([]);
              }}
              className="flex items-center gap-1 rounded-xl border border-[var(--danger)] px-3 py-2 text-xs font-semibold text-[var(--danger)]"
            >
              <Trash2 size={14} />
              {t(locale, 'trace.discard')}
            </button>
          )}
        </div>
        {traceError && <p className="mt-2 text-xs text-[var(--danger)]">{traceError}</p>}

        {traceSummary && (
          <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[var(--bg)] p-3 text-xs sm:grid-cols-4">
            <div>
              <div className="text-[var(--ink-muted)]">{locale === 'ta' ? 'தூரம்' : 'Distance'}</div>
              <div className="tabular-nums text-base font-bold">{traceSummary.drivenDistanceKm} km</div>
            </div>
            <div>
              <div className="text-[var(--ink-muted)]">{locale === 'ta' ? 'நேரம்' : 'Duration'}</div>
              <div className="tabular-nums text-base font-bold">{traceSummary.durationMin} min</div>
            </div>
            <div>
              <div className="text-[var(--ink-muted)]">{locale === 'ta' ? 'காத்திருப்பு' : 'Wait est.'}</div>
              <div className="tabular-nums text-base font-bold">{traceSummary.waitingMinutes} min</div>
            </div>
            <div>
              <div className="text-[var(--ink-muted)]">{locale === 'ta' ? 'வடிகட்டப்பட்டது' : 'Drift filtered'}</div>
              <div className="tabular-nums text-base font-bold">{traceSummary.driftWarnings} pts</div>
            </div>
          </div>
        )}
      </section>

      {/* Meter Check */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <div className="mb-1 flex items-center gap-2">
          <Camera size={18} className="text-[var(--primary)]" />
          <h2 className="text-base font-bold text-[var(--ink)]">{t(locale, 'meter.title')}</h2>
        </div>
        <p className="text-xs text-[var(--ink-muted)]">{t(locale, 'meter.privacy')}</p>

        <div className="mt-3 flex flex-wrap gap-2">
          <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold">
            <Camera size={14} />
            {meterPhotoUrl ? 'Photo ready (EXIF stripped)' : t(locale, 'meter.endPhoto')}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleMeterPhoto(e.target.files?.[0])}
            />
          </label>
        </div>

        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={rawOcrText}
            onChange={(e) => setRawOcrText(e.target.value)}
            placeholder="OCR raw digits test (e.g., lO5.5O)"
            className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs"
          />
          <button
            type="button"
            onClick={runOcrCleanup}
            className="rounded-xl border border-[var(--primary)] px-3 text-xs font-semibold text-[var(--primary)]"
          >
            Clean digits
          </button>
        </div>

        <p className="mt-2 text-xs font-semibold text-[#734500]">{t(locale, 'meter.confirmNote')}</p>

        <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
          <div>
            <label className="block text-[var(--ink-muted)]">Start km</label>
            <input type="number" step="0.1" value={startKm} onChange={(e) => setStartKm(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 tabular-nums" />
          </div>
          <div>
            <label className="block text-[var(--ink-muted)]">Start ₹</label>
            <input type="number" value={startFare} onChange={(e) => setStartFare(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 tabular-nums" />
          </div>
          <div>
            <label className="block text-[var(--ink-muted)]">End km</label>
            <input type="number" step="0.1" value={endKm} onChange={(e) => setEndKm(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 tabular-nums" />
          </div>
          <div>
            <label className="block text-[var(--ink-muted)]">End ₹</label>
            <input type="number" value={endFare} onChange={(e) => setEndFare(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 tabular-nums" />
          </div>
          <div>
            <label className="block text-[var(--ink-muted)]">Route est. km</label>
            <input type="number" step="0.1" value={routeEstKm} onChange={(e) => setRouteEstKm(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 tabular-nums" />
          </div>
        </div>

        <button
          type="button"
          onClick={runMeterCompare}
          className="mt-3 w-full rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-white"
        >
          {t(locale, 'meter.compareButton')}
        </button>

        {meterResult && (
          <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs">
            <div className="font-bold">
              G.O. 366 rule range: ₹{meterResult.ruleExpectedRange.lowInr}–₹
              {meterResult.ruleExpectedRange.highInr} · Status:{' '}
              {meterResult.status === 'within_range'
                ? 'Within range'
                : meterResult.status === 'above_range'
                  ? `Above range (+₹${meterResult.meterFareDeltaInr})`
                  : `Below range (₹${meterResult.meterFareDeltaInr})`}
            </div>
            <ul className="ml-4 mt-1.5 list-disc space-y-0.5 text-[var(--ink-muted)]">
              {(locale === 'ta' ? meterResult.possibleReasonsTa : meterResult.possibleReasonsEn).map(
                (r, idx) => (
                  <li key={idx}>{r}</li>
                )
              )}
            </ul>
          </div>
        )}
      </section>

      {/* Optional Local AI Helper (OFF by default) */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-[var(--primary)]" />
            <h2 className="text-base font-bold text-[var(--ink)]">{t(locale, 'ai.title')}</h2>
          </div>
          <input
            type="checkbox"
            checked={aiEnabled}
            onChange={(e) => setAiEnabled(e.target.checked)}
            aria-label="Enable optional AI helper"
            className="h-5 w-5 min-h-[20px] accent-[var(--primary)]"
          />
        </div>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">{t(locale, 'ai.guardrail')}</p>

        {aiEnabled && (
          <div className="mt-3 space-y-2">
            <input
              type="text"
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
            />
            <div className="rounded-lg bg-[var(--surface-muted)] px-3 py-1.5 text-[11px] text-[var(--ink-muted)]">
              PII-redacted preview: <code>{redactPiiForPreview(aiQuestion)}</code>
            </div>
            <button
              type="button"
              onClick={() => setAiResponse(answerRuleQuestionLocally(aiQuestion, ALL_RULES))}
              className="rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white"
            >
              Ask stored rules
            </button>
            {aiResponse && (
              <div className="rounded-xl border border-[var(--primary)] bg-[var(--primary-soft)] p-3 text-xs">
                <p className="font-medium text-[var(--ink)]">{aiResponse.answer}</p>
                <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                  Citations: {aiResponse.citations.join('; ')}
                </p>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
