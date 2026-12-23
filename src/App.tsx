import { useState, useEffect } from 'react';
import {
  Calculator,
  Receipt,
  Wrench,
  IdCard,
  Shield,
  ShieldAlert,
  Languages,
} from 'lucide-react';
import { APP_NAME, APP_NAME_TA } from './config/appConfig';
import { t, type Locale } from './i18n';
import {
  loadPrivacySettings,
  loadTripsFromVault,
  savePrivacySettings,
  saveTripsToVault,
  type PrivacySettings,
  type SavedTripRecord,
} from './security/vault';
import { EstimateView } from './components/EstimateView';
import { CabCheckerView } from './components/CabCheckerView';
import { ToolsView } from './components/ToolsView';
import { DriverView } from './components/DriverView';
import { SafetyView } from './components/SafetyView';
import { PrivacyView } from './components/PrivacyView';

type TabId = 'estimate' | 'cab' | 'tools' | 'driver' | 'safety' | 'privacy';

export default function App() {
  const [locale, setLocale] = useState<Locale>('en');
  const [tab, setTab] = useState<TabId>('estimate');
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings>(() =>
    loadPrivacySettings()
  );
  const [savedTrips, setSavedTrips] = useState<SavedTripRecord[]>([]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    if (privacySettings.historyEnabled) {
      loadTripsFromVault().then(setSavedTrips);
    }
  }, [privacySettings.historyEnabled]);

  const handleToggleHistory = (enabled: boolean) => {
    const next = { ...privacySettings, historyEnabled: enabled };
    setPrivacySettings(next);
    savePrivacySettings(next);
  };

  const handleSaveTrip = async (trip: SavedTripRecord) => {
    const next = [trip, ...savedTrips].slice(0, 50);
    setSavedTrips(next);
    await saveTripsToVault(next);
  };

  const handleWipe = () => {
    setSavedTrips([]);
    setPrivacySettings({ historyEnabled: false, appLockEnabled: false });
  };

  const navItems: Array<{ id: TabId; labelKey: string; icon: typeof Calculator }> = [
    { id: 'estimate', labelKey: 'nav.estimate', icon: Calculator },
    { id: 'cab', labelKey: 'nav.cabChecker', icon: Receipt },
    { id: 'tools', labelKey: 'nav.tools', icon: Wrench },
    { id: 'driver', labelKey: 'nav.driver', icon: IdCard },
    { id: 'privacy', labelKey: 'nav.privacy', icon: Shield },
  ];

  return (
    <div className="min-h-dvh bg-[var(--bg)] pb-24 text-[var(--ink)]">
      {/* Top sticky header */}
      <header className="no-print sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 py-2.5">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-extrabold leading-tight text-[var(--primary)]">
              {locale === 'ta' ? APP_NAME_TA : APP_NAME}
            </h1>
            <p className="truncate text-[11px] text-[var(--ink-muted)]">
              {locale === 'ta' ? APP_NAME : APP_NAME_TA} · {t(locale, 'app.tagline')}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('safety')}
              className={`flex min-h-[40px] items-center gap-1 rounded-xl px-2.5 text-xs font-extrabold ${
                tab === 'safety'
                  ? 'bg-[var(--danger)] text-white'
                  : 'border border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]'
              }`}
              aria-label={t(locale, 'nav.safety')}
            >
              <ShieldAlert size={15} />
              <span>112</span>
            </button>
            <button
              type="button"
              onClick={() => setLocale((l) => (l === 'en' ? 'ta' : 'en'))}
              className="flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs font-bold text-[var(--primary)]"
              aria-label="Toggle language"
            >
              <Languages size={15} />
              <span>{t(locale, 'lang.toggle')}</span>
            </button>
          </div>
        </div>
        <div className="border-t border-[var(--surface-muted)] bg-[var(--primary-soft)] px-4 py-1 text-center text-[10px] font-medium text-[var(--primary)]">
          {t(locale, 'banner.noAdsNoTracking')}
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-2xl px-4 py-4">
        {tab === 'estimate' && (
          <EstimateView
            locale={locale}
            historyEnabled={privacySettings.historyEnabled}
            onSaveTrip={handleSaveTrip}
            onOpenCabChecker={() => setTab('cab')}
          />
        )}
        {tab === 'cab' && <CabCheckerView locale={locale} />}
        {tab === 'tools' && <ToolsView locale={locale} />}
        {tab === 'driver' && <DriverView locale={locale} />}
        {tab === 'safety' && <SafetyView locale={locale} />}
        {tab === 'privacy' && (
          <PrivacyView
            locale={locale}
            settings={privacySettings}
            savedTrips={savedTrips}
            onToggleHistory={handleToggleHistory}
            onWipe={handleWipe}
          />
        )}
      </main>

      {/* Bottom mobile-first thumb navigation */}
      <nav
        aria-label="Primary navigation"
        className="no-print fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]"
      >
        <div className="mx-auto grid max-w-2xl grid-cols-5">
          {navItems.map(({ id, labelKey, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[58px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
                  active
                    ? 'border-t-2 border-[var(--primary)] text-[var(--primary)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon size={20} aria-hidden="true" />
                <span className="truncate px-0.5">{t(locale, labelKey)}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
