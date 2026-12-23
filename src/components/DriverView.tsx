import { useState } from 'react';
import { Printer, Navigation } from 'lucide-react';
import { getRuleById } from '../rules/registry';
import { calculateFare } from '../rules/engine';
import { COMMUNITY_ROUTE_CARDS } from '../data/demoData';
import { SourceBadge } from './SourceBadge';
import { t, type Locale } from '../i18n';

interface DriverViewProps {
  locale: Locale;
}

export function DriverView({ locale }: DriverViewProps) {
  const rule = getRuleById('tn-auto-2026-go366')!;
  const [waitMin, setWaitMin] = useState(5);
  const [isNight, setIsNight] = useState(false);

  const standDistances = [1.8, 3, 5, 7, 10, 15];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <h2 className="text-lg font-bold text-[var(--ink)]">{t(locale, 'driver.title')}</h2>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">{t(locale, 'driver.subtitle')}</p>
      </div>

      <SourceBadge rule={rule} locale={locale} />

      {/* Printable Stand Fare Card */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[var(--primary)]">
            {t(locale, 'driver.standCardTitle')}
          </h3>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print flex items-center gap-1 rounded-xl bg-[var(--primary)] px-3 py-2 text-xs font-semibold text-white"
          >
            <Printer size={14} />
            {t(locale, 'summary.print')}
          </button>
        </div>

        <div className="no-print mb-3 flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2 font-medium">
            {locale === 'ta' ? 'காத்திருப்பு (நிமி):' : 'Waiting (min):'}
            <input
              type="number"
              min={0}
              max={60}
              value={waitMin}
              onChange={(e) => setWaitMin(Math.max(0, Number(e.target.value) || 0))}
              className="w-20 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 tabular-nums"
            />
          </label>
          <label className="flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={isNight}
              onChange={(e) => setIsNight(e.target.checked)}
              className="h-5 w-5 min-h-[20px] accent-[var(--primary)]"
            />
            {locale === 'ta' ? 'இரவு (10 PM–5 AM, 1.5×)' : 'Night (10 PM–5 AM, 1.5×)'}
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs text-[var(--ink-muted)]">
                <th className="py-2">{locale === 'ta' ? 'தூரம்' : 'Distance'}</th>
                <th className="py-2">{locale === 'ta' ? 'அடிப்படை (0 நிமி)' : 'Base (0 min wait)'}</th>
                <th className="py-2">{locale === 'ta' ? `+${waitMin} நிமி காத்திருப்பு` : `+${waitMin} min wait`}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--surface-muted)] tabular-nums">
              {standDistances.map((km) => {
                const base = calculateFare(rule, {
                  distanceKm: km,
                  waitingMinutes: 0,
                  tripHour: isNight ? 23 : 12,
                  tripMinute: 0,
                });
                const withWait = calculateFare(rule, {
                  distanceKm: km,
                  waitingMinutes: waitMin,
                  tripHour: isNight ? 23 : 12,
                  tripMinute: 0,
                });
                return (
                  <tr key={km}>
                    <td className="py-2 font-semibold">{km} km</td>
                    <td className="py-2">₹{base.exactTotalInr}</td>
                    <td className="py-2 font-bold text-[var(--primary)]">
                      ₹{withWait.exactTotalInr}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 rounded-lg bg-[var(--amber-soft)] p-2 text-xs text-[#734500]">
          {t(locale, 'driver.standNotice')} ({rule.source.notificationNumber}, verified{' '}
          {rule.source.lastVerifiedDate})
        </p>
      </div>

      {/* Community Route Cards */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <div className="mb-1 flex items-center gap-2">
          <Navigation size={16} className="text-[var(--primary)]" />
          <h3 className="text-sm font-bold text-[var(--ink)]">{t(locale, 'driver.communityTitle')}</h3>
        </div>
        <p className="mb-3 text-xs text-[var(--ink-muted)]">{t(locale, 'driver.noLeaderboard')}</p>
        <div className="space-y-2">
          {COMMUNITY_ROUTE_CARDS.map((card) => {
            const calc = calculateFare(rule, {
              distanceKm: card.approxKm,
              waitingMinutes: 5,
              tripHour: 14,
              tripMinute: 0,
              distanceUncertaintyPct: 0.12,
              waitingUncertaintyMin: 5,
            });
            return (
              <div
                key={card.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs"
              >
                <div>
                  <div className="font-bold text-[var(--ink)]">
                    {locale === 'ta' ? card.labelTa : card.labelEn}
                  </div>
                  <div className="text-[var(--ink-muted)]">
                    ~{card.approxKm} km · {card.method} · {card.generatedDate}
                  </div>
                </div>
                <span className="tabular-nums ml-2 shrink-0 text-sm font-extrabold text-[var(--primary)]">
                  ₹{calc.range.lowInr}–₹{calc.range.highInr}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
