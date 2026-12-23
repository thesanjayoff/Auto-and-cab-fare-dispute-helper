import { useState } from 'react';
import { X, Copy, Share2, Printer, Check, Camera } from 'lucide-react';
import type { FareRule } from '../rules/schema';
import type { FareCalculationResult } from '../rules/engine';
import { POLITE_PHRASES } from '../data/guidance';
import { stripImageMetadata } from '../security/exifStripper';
import { t, type Locale } from '../i18n';
import { APP_NAME } from '../config/appConfig';

interface SummaryModalProps {
  locale: Locale;
  pickupName: string;
  dropoffName: string;
  distanceKm: number;
  uncertaintyPct: number;
  routeMethod: string;
  rule: FareRule;
  result: FareCalculationResult;
  quotedFare: number | null;
  onSaveRecord?: (record: {
    meterPhotoDataUrl?: string;
    platePhotoDataUrl?: string;
    agreedFareInr?: number;
    notes?: string;
  }) => void;
  onClose: () => void;
}

export function SummaryModal({
  locale,
  pickupName,
  dropoffName,
  distanceKm,
  uncertaintyPct,
  routeMethod,
  rule,
  result,
  quotedFare,
  onSaveRecord,
  onClose,
}: SummaryModalProps) {
  const [copied, setCopied] = useState(false);
  const [photoConsent, setPhotoConsent] = useState(false);
  const [meterPhoto, setMeterPhoto] = useState<string | undefined>();
  const [platePhoto, setPlatePhoto] = useState<string | undefined>();
  const [agreedFare, setAgreedFare] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const summaryText = [
    `${APP_NAME} — Neutral Trip Summary`,
    `Route: ${pickupName} → ${dropoffName}`,
    `Distance estimate: ${distanceKm.toFixed(1)} km (±${Math.round(uncertaintyPct * 100)}%, ${routeMethod})`,
    `Rule: ${rule.source.notificationNumber} (verified ${rule.source.lastVerifiedDate})`,
    `Estimated range: ₹${result.range.lowInr}–₹${result.range.highInr} (midpoint ₹${result.exactTotalInr})`,
    quotedFare !== null ? `Quoted fare compared: ₹${quotedFare}` : '',
    `Assumptions: ${result.range.assumptions.join('; ')}`,
    'Note: Estimate for calm discussion only — not the legal fare.',
  ]
    .filter(Boolean)
    .join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: `${APP_NAME} Summary`, text: summaryText });
      } catch {
        // cancelled
      }
    } else {
      handleCopy();
    }
  };

  const handlePhoto = async (file: File | undefined, target: 'meter' | 'plate') => {
    if (!file) return;
    setPhotoError('');
    try {
      const stripped = await stripImageMetadata(file);
      if (target === 'meter') setMeterPhoto(stripped.dataUrl);
      else setPlatePhoto(stripped.dataUrl);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Photo error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-2 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t(locale, 'summary.title')}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-[var(--surface)] p-5 shadow-xl">
        <div className="mb-3 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-[var(--primary)]">{t(locale, 'summary.title')}</h2>
            <p className="text-xs text-[var(--ink-muted)]">{t(locale, 'summary.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="no-print tap-target flex items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 text-sm">
          <div className="font-bold text-[var(--ink)]">
            {pickupName} → {dropoffName}
          </div>
          <div className="mt-1 text-xs text-[var(--ink-muted)]">
            {distanceKm.toFixed(1)} km (±{Math.round(uncertaintyPct * 100)}%) · {routeMethod}
          </div>
          <div className="mt-3 flex items-baseline justify-between border-y border-[var(--border)] py-3">
            <span className="text-xs font-semibold text-[var(--ink-muted)]">
              {t(locale, 'estimate.rangeTitle')}
            </span>
            <span className="tabular-nums text-2xl font-extrabold text-[var(--primary)]">
              ₹{result.range.lowInr}–₹{result.range.highInr}
            </span>
          </div>
          <div className="mt-2 space-y-1 text-xs text-[var(--ink)]">
            <div>
              <strong>{locale === 'ta' ? 'விதி:' : 'Rule:'}</strong> {rule.source.notificationNumber}{' '}
              ({t(locale, 'source.verifiedOn', { date: rule.source.lastVerifiedDate })})
            </div>
            <div>
              <strong>{t(locale, 'estimate.assumptions')}:</strong> {result.range.assumptions.join(' · ')}
            </div>
            {quotedFare !== null && (
              <div>
                <strong>{locale === 'ta' ? 'ஒப்பிடப்பட்ட கட்டணம்:' : 'Quoted fare:'}</strong> ₹
                {quotedFare}
              </div>
            )}
          </div>
          <p className="mt-3 rounded-lg bg-[var(--amber-soft)] p-2 text-[11px] font-medium text-[#734500]">
            {t(locale, 'banner.notLegalFare')}
          </p>
        </div>

        <div className="no-print mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center justify-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 text-xs font-semibold hover:bg-[var(--surface-muted)]"
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? t(locale, 'summary.copied') : t(locale, 'summary.copy')}
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center justify-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 text-xs font-semibold hover:bg-[var(--surface-muted)]"
          >
            <Share2 size={15} />
            {t(locale, 'summary.share')}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center justify-center gap-1 rounded-xl bg-[var(--primary)] px-2 text-xs font-semibold text-white hover:bg-[var(--primary-hover)]"
          >
            <Printer size={15} />
            {t(locale, 'summary.print')}
          </button>
        </div>

        <section className="mt-5">
          <h3 className="mb-2 text-sm font-bold text-[var(--ink)]">
            {t(locale, 'summary.phrasesTitle')}
          </h3>
          <div className="space-y-2">
            {POLITE_PHRASES.map((p, idx) => (
              <div key={idx} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs">
                <div className="font-semibold text-[var(--primary)]">
                  {locale === 'ta' ? p.situationTa : p.situationEn}
                </div>
                <p className="mt-1 text-[var(--ink)]">
                  {p.ta.replace('{{km}}', distanceKm.toFixed(1))}
                </p>
                <p className="mt-0.5 text-[var(--ink-muted)]">
                  {p.en.replace('{{km}}', distanceKm.toFixed(1))}
                </p>
              </div>
            ))}
          </div>
        </section>

        {onSaveRecord && (
          <section className="no-print mt-5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-xs">
            <h3 className="text-sm font-bold text-[var(--ink)]">
              {t(locale, 'summary.disputeTitle')}
            </h3>
            <p className="mt-1 text-[var(--ink-muted)]">{t(locale, 'summary.disputeNote')}</p>

            <label className="mt-3 flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
              <input
                type="checkbox"
                checked={photoConsent}
                onChange={(e) => setPhotoConsent(e.target.checked)}
                className="h-5 w-5 min-h-[20px] accent-[var(--primary)]"
              />
              {locale === 'ta'
                ? 'மீட்டர் மற்றும் எண் பலகை மட்டுமே (முகங்கள் அல்ல) என உறுதிப்படுத்துகிறேன்.'
                : 'I confirm any photo is only of the meter or number plate (no faces), taken with consent.'}
            </label>

            {photoConsent && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-2 font-semibold">
                  <Camera size={14} />
                  {meterPhoto ? 'Meter ✓' : locale === 'ta' ? 'மீட்டர் படம்' : 'Meter photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handlePhoto(e.target.files?.[0], 'meter')}
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-2 font-semibold">
                  <Camera size={14} />
                  {platePhoto ? 'Plate ✓' : locale === 'ta' ? 'எண் பலகை' : 'Plate photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handlePhoto(e.target.files?.[0], 'plate')}
                  />
                </label>
              </div>
            )}
            {photoError && <p className="mt-1 text-[var(--danger)]">{photoError}</p>}

            <input
              type="number"
              inputMode="numeric"
              value={agreedFare}
              onChange={(e) => setAgreedFare(e.target.value)}
              placeholder={locale === 'ta' ? 'ஒப்புக்கொண்ட கட்டணம் (₹, விருப்பம்)' : 'Agreed fare (₹, optional)'}
              className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
            />
            <button
              type="button"
              onClick={() => {
                onSaveRecord({
                  meterPhotoDataUrl: meterPhoto,
                  platePhotoDataUrl: platePhoto,
                  agreedFareInr: agreedFare ? Number(agreedFare) : undefined,
                });
                setSavedMsg(locale === 'ta' ? 'உள்ளூர் பெட்டகத்தில் சேமிக்கப்பட்டது.' : 'Saved to encrypted local vault.');
              }}
              className="mt-2 w-full rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white"
            >
              {t(locale, 'estimate.saveTrip')}
            </button>
            {savedMsg && <p className="mt-1 font-semibold text-[var(--success)]">{savedMsg}</p>}
          </section>
        )}
      </div>
    </div>
  );
}
