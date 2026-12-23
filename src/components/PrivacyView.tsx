import { useState } from 'react';
import { Shield, Download, Trash2, GitCompare } from 'lucide-react';
import {
  exportEncryptedVaultRaw,
  wipeAllLocalData,
  type PrivacySettings,
  type SavedTripRecord,
} from '../security/vault';
import { getRuleById } from '../rules/registry';
import { diffFareRules } from '../rules/diff';
import { t, type Locale } from '../i18n';

interface PrivacyViewProps {
  locale: Locale;
  settings: PrivacySettings;
  savedTrips: SavedTripRecord[];
  onToggleHistory: (enabled: boolean) => void;
  onWipe: () => void;
}

export function PrivacyView({
  locale,
  settings,
  savedTrips,
  onToggleHistory,
  onWipe,
}: PrivacyViewProps) {
  const [statusMsg, setStatusMsg] = useState('');

  const oldRule = getRuleById('tn-auto-2013-go611')!;
  const newRule = getRuleById('tn-auto-2026-go366')!;
  const versionDiff = diffFareRules(oldRule, newRule);

  const handleExport = () => {
    const raw = exportEncryptedVaultRaw() ?? JSON.stringify({ note: 'Vault empty' });
    const blob = new Blob([raw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kattanam-encrypted-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(locale === 'ta' ? 'மறைகுறியாக்கப்பட்ட கோப்பு பதிவிறக்கப்பட்டது.' : 'Encrypted backup downloaded.');
  };

  const handleWipe = () => {
    wipeAllLocalData();
    onWipe();
    setStatusMsg(locale === 'ta' ? 'அனைத்து உள்ளூர் தரவும் நீக்கப்பட்டது.' : 'All local data deleted.');
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <div className="mb-2 flex items-center gap-2">
          <Shield size={20} className="text-[var(--primary)]" />
          <h2 className="text-lg font-bold text-[var(--ink)]">{t(locale, 'privacy.title')}</h2>
        </div>
        <h3 className="text-sm font-bold text-[var(--primary)]">{t(locale, 'privacy.noticeTitle')}</h3>
        <ul className="ml-4 mt-2 list-disc space-y-1 text-xs text-[var(--ink)]">
          <li>
            {locale === 'ta'
              ? 'இந்த செயலியில் விளம்பரங்கள், கண்காணிப்பு குக்கீகள் அல்லது மூன்றாம் தரப்பு பகுப்பாய்வு இல்லை.'
              : 'Zero ads, zero tracking SDKs, zero data sales, and zero payment handling.'}
          </li>
          <li>
            {locale === 'ta'
              ? 'பயண விவரங்கள் உங்கள் வீடு மற்றும் தினசரிப் பழக்கங்களைக் காட்டக்கூடும் என்பதால் பயண வரலாறு இயல்புநிலையில் அணைக்கப்பட்டுள்ளது.'
              : 'Because trip history reveals home, work, and routines, saving trip history is OFF by default.'}
          </li>
          <li>
            {locale === 'ta'
              ? 'நீங்கள் சேமிக்கும் பதிவுகள் உங்கள் சாதனத்திற்குள்ளேயே AES-GCM முறையில் மறைகுறியாக்கப்படும்.'
              : 'Records you choose to save stay strictly on your device in an AES-GCM encrypted vault.'}
          </li>
          <li>
            {locale === 'ta'
              ? 'எந்த நேரத்திலும் உங்கள் தரவை முழுமையாக ஏற்றுமதி செய்யலாம் அல்லது நிரந்தரமாக நீக்கலாம்.'
              : 'You can export or permanently delete all local data at any time.'}
          </li>
        </ul>
        <p className="mt-2 rounded-lg bg-[var(--amber-soft)] px-3 py-1.5 text-[11px] font-semibold text-[#734500]">
          {t(locale, 'privacy.notLegalAdvice')}
        </p>
      </div>

      {/* Controls */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <label className="flex items-center justify-between gap-3 text-sm font-semibold">
          <span>{t(locale, 'privacy.historyToggle')}</span>
          <input
            type="checkbox"
            checked={settings.historyEnabled}
            onChange={(e) => onToggleHistory(e.target.checked)}
            className="h-5 w-5 min-h-[20px] accent-[var(--primary)]"
          />
        </label>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-semibold"
          >
            <Download size={14} />
            {t(locale, 'privacy.exportBtn')}
          </button>
          <button
            type="button"
            onClick={handleWipe}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--danger)] px-4 py-2 text-xs font-semibold text-[var(--danger)]"
          >
            <Trash2 size={14} />
            {t(locale, 'privacy.wipeBtn')}
          </button>
        </div>
        {statusMsg && <p className="mt-2 text-xs font-semibold text-[var(--success)]">{statusMsg}</p>}

        {savedTrips.length > 0 && (
          <div className="mt-4 space-y-2 border-t border-[var(--border)] pt-3">
            <h4 className="text-xs font-bold uppercase text-[var(--ink-muted)]">
              Saved local trips ({savedTrips.length})
            </h4>
            {savedTrips.map((tr) => (
              <div key={tr.id} className="rounded-xl bg-[var(--bg)] p-3 text-xs">
                <div className="font-bold">
                  {tr.pickupName} → {tr.dropoffName}
                </div>
                <div className="text-[var(--ink-muted)]">
                  {tr.distanceKm} km · Est. ₹{tr.lowInr}–₹{tr.highInr} · {tr.ruleVersion}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Rule version diff inspector */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <div className="mb-2 flex items-center gap-2">
          <GitCompare size={18} className="text-[var(--primary)]" />
          <h3 className="text-sm font-bold text-[var(--ink)]">
            Rule Diff: G.O. 611 (2013) → G.O. 366 (2026)
          </h3>
        </div>
        <div className="space-y-2 text-xs">
          {versionDiff.changes.slice(0, 6).map((c) => (
            <div key={c.field} className="rounded-xl bg-[var(--bg)] p-2.5">
              <div className="font-bold text-[var(--primary)]">{c.field}</div>
              <div className="mt-0.5 break-all text-[var(--ink-muted)]">− {c.before}</div>
              <div className="mt-0.5 break-all font-medium text-[var(--ink)]">+ {c.after}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
