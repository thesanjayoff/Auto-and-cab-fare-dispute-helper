import { useState } from 'react';
import { ExternalLink, AlertTriangle, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';
import type { FareRule } from '../rules/schema';
import { getRuleAgeDays, isRuleStale } from '../rules/validator';
import { APP_CONFIG } from '../config/appConfig';
import { sanitizeUrl } from '../security/sanitize';
import { t, type Locale } from '../i18n';

interface SourceBadgeProps {
  rule: FareRule;
  locale: Locale;
}

export function SourceBadge({ rule, locale }: SourceBadgeProps) {
  const [expanded, setExpanded] = useState(false);
  const stale = isRuleStale(rule, APP_CONFIG.ruleStaleAfterDays);
  const ageDays = getRuleAgeDays(rule);

  const badgeTone = rule.source.isExample
    ? 'bg-[var(--amber-soft)] border-[var(--amber)] text-[#734500]'
    : rule.source.verificationStatus === 'needs_verification'
      ? 'bg-[var(--amber-soft)] border-[var(--amber)] text-[#734500]'
      : 'bg-[var(--primary-soft)] border-[#9cc4ce] text-[var(--primary)]';

  return (
    <div className={`rounded-xl border p-3 text-xs ${badgeTone}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          {rule.source.isExample || rule.source.verificationStatus === 'needs_verification' ? (
            <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <ShieldCheck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          )}
          <div>
            <div className="font-bold">
              {rule.source.notificationNumber} ·{' '}
              {t(locale, 'source.verifiedOn', { date: rule.source.lastVerifiedDate })}
            </div>
            <div className="mt-0.5 opacity-90">
              {rule.source.authority} · {locale === 'ta' ? 'நடைமுறை:' : 'Effective:'}{' '}
              {rule.source.effectiveFrom}
              {rule.source.effectiveTo ? ` → ${rule.source.effectiveTo}` : ''}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-black/5"
          aria-expanded={expanded}
          aria-label="Toggle source details"
        >
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {rule.source.isExample && (
        <p className="mt-2 font-semibold">{t(locale, 'banner.exampleRule')}</p>
      )}
      {!rule.source.isExample && rule.source.verificationStatus === 'needs_verification' && (
        <p className="mt-2 font-semibold">{t(locale, 'banner.needsVerification')}</p>
      )}
      {stale && (
        <p className="mt-2 font-semibold text-[var(--danger)]">
          {t(locale, 'banner.staleRule', { days: ageDays })}
        </p>
      )}

      {expanded && (
        <div className="mt-3 space-y-2 border-t border-current/15 pt-2">
          <p>{rule.source.notes}</p>
          {rule.meterRecalibrationNote && (
            <p>
              <strong>{t(locale, 'source.recalibration')}:</strong> {rule.meterRecalibrationNote}
            </p>
          )}
          {rule.source.ambiguities.length > 0 && (
            <div>
              <div className="font-semibold">{t(locale, 'source.ambiguities')}:</div>
              <ul className="ml-4 list-disc space-y-0.5">
                {rule.source.ambiguities.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
          )}
          {rule.source.sourceConflicts.length > 0 && (
            <div>
              <div className="font-semibold">{t(locale, 'source.conflicts')}:</div>
              <ul className="ml-4 list-disc space-y-1">
                {rule.source.sourceConflicts.map((c, i) => (
                  <li key={i}>
                    <strong>{c.topic}:</strong> {c.secondaryClaim} → {c.resolution}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <a
            href={sanitizeUrl(rule.source.sourceUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1 font-semibold underline"
          >
            {t(locale, 'source.viewOrder')}
            <ExternalLink size={13} />
          </a>
        </div>
      )}
    </div>
  );
}
