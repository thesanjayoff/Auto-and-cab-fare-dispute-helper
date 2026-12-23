import { Phone, ShieldAlert, ExternalLink, BookOpen } from 'lucide-react';
import {
  COMPLAINT_CHANNELS,
  EMERGENCY_NUMBERS,
  OFFICIAL_RIGHTS_NOTES,
} from '../data/guidance';
import { sanitizeUrl } from '../security/sanitize';
import { t, type Locale } from '../i18n';

interface SafetyViewProps {
  locale: Locale;
}

export function SafetyView({ locale }: SafetyViewProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border-2 border-[var(--danger)] bg-[var(--danger-soft)] p-5">
        <div className="flex items-start gap-3">
          <ShieldAlert size={28} className="shrink-0 text-[var(--danger)]" />
          <div>
            <h2 className="text-xl font-extrabold text-[var(--danger)]">
              {t(locale, 'safety.title')}
            </h2>
            <p className="mt-1 text-sm font-medium text-[#5c1617]">
              {t(locale, 'safety.urgent')}
            </p>
          </div>
        </div>
        <a
          href="tel:112"
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--danger)] px-4 py-3.5 text-base font-extrabold text-white shadow-sm hover:opacity-95"
        >
          <Phone size={20} />
          {t(locale, 'safety.call112')}
        </a>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {EMERGENCY_NUMBERS.map((item) => (
            <a
              key={item.id}
              href={`tel:${item.contact}`}
              className="flex items-center justify-between rounded-xl border border-[#e3b0b1] bg-white px-3 py-2.5 text-xs"
            >
              <div>
                <div className="font-bold text-[var(--ink)]">
                  {locale === 'ta' ? item.nameTa : item.nameEn}
                </div>
                <div className="text-[var(--ink-muted)]">
                  {locale === 'ta' ? item.purposeTa : item.purposeEn}
                </div>
              </div>
              <span className="tabular-nums ml-2 text-base font-extrabold text-[var(--danger)]">
                {item.contact}
              </span>
            </a>
          ))}
        </div>
      </div>

      {/* Escalation Channels */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <h3 className="text-base font-bold text-[var(--ink)]">
          {t(locale, 'safety.escalationTitle')}
        </h3>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">{t(locale, 'safety.escalationNote')}</p>
        <div className="mt-3 space-y-2">
          {COMPLAINT_CHANNELS.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-[var(--ink)]">
                  {locale === 'ta' ? c.nameTa : c.nameEn}
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                    c.status === 'verified'
                      ? 'bg-[var(--success-soft)] text-[var(--success)]'
                      : 'bg-[var(--amber-soft)] text-[#734500]'
                  }`}
                >
                  {c.status === 'verified' ? `verified ${c.verifiedDate}` : 'verify before use'}
                </span>
              </div>
              <div className="mt-1 font-semibold text-[var(--primary)]">{c.contact}</div>
              <p className="mt-0.5 text-[var(--ink-muted)]">
                {locale === 'ta' ? c.purposeTa : c.purposeEn}
              </p>
              {c.url && (
                <a
                  href={sanitizeUrl(c.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex min-h-[32px] items-center gap-1 font-semibold text-[var(--primary)] underline"
                >
                  {c.sourceUrl} <ExternalLink size={12} />
                </a>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Official Rights Notes */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <div className="mb-2 flex items-center gap-2">
          <BookOpen size={18} className="text-[var(--primary)]" />
          <h3 className="text-base font-bold text-[var(--ink)]">
            {t(locale, 'safety.rightsTitle')}
          </h3>
        </div>
        <ul className="space-y-2 text-xs">
          {OFFICIAL_RIGHTS_NOTES.map((n, i) => (
            <li key={i} className="rounded-xl bg-[var(--bg)] p-3">
              <p className="text-[var(--ink)]">{locale === 'ta' ? n.ta : n.en}</p>
              <a
                href={sanitizeUrl(n.source)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex min-h-[28px] items-center gap-1 font-semibold text-[var(--primary)] underline"
              >
                Source <ExternalLink size={11} />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
