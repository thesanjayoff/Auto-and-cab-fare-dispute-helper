import { useState, useRef, useEffect } from 'react';
import { Mic, MapPin, X, Check } from 'lucide-react';
import type { PlaceEntry } from '../routing/places';
import { searchPlaces } from '../routing/transliteration';
import { VOICE_ADAPTERS, type VoiceProviderId } from '../voice/voiceAdapters';
import { t, type Locale } from '../i18n';

interface PlacePickerProps {
  locale: Locale;
  label: string;
  places: PlaceEntry[];
  selected: PlaceEntry | null;
  onSelect: (place: PlaceEntry) => void;
  voiceButtonLabel: string;
}

export function PlacePicker({
  locale,
  label,
  places,
  selected,
  onSelect,
  voiceButtonLabel,
}: PlacePickerProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [voiceProvider, setVoiceProvider] = useState<VoiceProviderId>('offline');
  const [voiceStatus, setVoiceStatus] = useState<string>('');
  const [voiceCandidate, setVoiceCandidate] = useState<string>('');
  const containerRef = useRef<HTMLDivElement>(null);

  const matches = searchPlaces(places, query, 7);

  useEffect(() => {
    const handler = (ev: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleVoiceStart = async () => {
    const adapter = VOICE_ADAPTERS.find((a) => a.id === voiceProvider);
    if (!adapter) return;
    setVoiceStatus(locale === 'ta' ? 'கேட்கிறது… இடத்தின் பெயரைச் சொல்லுங்கள்.' : 'Listening… speak the place name.');
    setVoiceCandidate('');
    try {
      const result = await adapter.startListening(locale === 'ta' ? 'ta-IN' : 'en-IN');
      setVoiceCandidate(result.transcript);
      setVoiceStatus('');
    } catch (err) {
      setVoiceStatus(err instanceof Error ? err.message : 'Voice input failed.');
    }
  };

  const confirmVoice = () => {
    setQuery(voiceCandidate);
    const hits = searchPlaces(places, voiceCandidate, 1);
    if (hits[0]) {
      onSelect(hits[0]);
      setQuery('');
    } else {
      setOpen(true);
    }
    setVoiceOpen(false);
    setVoiceCandidate('');
  };

  return (
    <div ref={containerRef} className="relative">
      <label className="mb-1 block text-sm font-semibold text-[var(--ink)]">{label}</label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <MapPin
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--primary)]"
            size={18}
            aria-hidden="true"
          />
          <input
            type="text"
            value={open ? query : selected ? (locale === 'ta' ? selected.nameTa : selected.nameEn) : query}
            placeholder={t(locale, 'estimate.searchPlaceholder')}
            onFocus={() => {
              setOpen(true);
              setQuery('');
            }}
            onChange={(e) => {
              setOpen(true);
              setQuery(e.target.value);
            }}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-10 pr-9 text-sm text-[var(--ink)] shadow-xs"
            aria-label={label}
            aria-expanded={open}
            role="combobox"
          />
          {open && query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]"
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            setVoiceOpen(true);
            setVoiceStatus('');
            setVoiceCandidate('');
          }}
          className="tap-target flex shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--primary)] hover:bg-[var(--primary-soft)]"
          aria-label={voiceButtonLabel}
          title={voiceButtonLabel}
        >
          <Mic size={20} />
        </button>
      </div>

      {open && (
        <ul
          className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-lg"
          role="listbox"
        >
          {matches.length === 0 ? (
            <li className="px-4 py-3 text-sm text-[var(--ink-muted)]">
              {locale === 'ta' ? 'பொருந்தும் இடங்கள் இல்லை.' : 'No matching places found.'}
            </li>
          ) : (
            matches.map((place) => (
              <li key={place.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected?.id === place.id}
                  onClick={() => {
                    onSelect(place);
                    setOpen(false);
                    setQuery('');
                  }}
                  className="flex w-full items-center justify-between border-b border-[var(--surface-muted)] px-4 py-3 text-left last:border-b-0 hover:bg-[var(--primary-soft)]"
                >
                  <div>
                    <div className="text-sm font-semibold text-[var(--ink)]">
                      {locale === 'ta' ? place.nameTa : place.nameEn}
                    </div>
                    <div className="text-xs text-[var(--ink-muted)]">
                      {locale === 'ta' ? place.nameEn : place.nameTa} · {place.areaEn}
                    </div>
                  </div>
                  <span className="ml-2 rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-medium uppercase text-[var(--ink-muted)]">
                    {place.category}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}

      {voiceOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label={t(locale, 'voice.title')}
        >
          <div className="w-full max-w-md rounded-2xl bg-[var(--surface)] p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[var(--ink)]">{t(locale, 'voice.title')}</h3>
              <button
                type="button"
                onClick={() => setVoiceOpen(false)}
                className="tap-target flex items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
              {locale === 'ta' ? 'குரல் சேவை தேர்வு' : 'Voice provider adapter'}
            </label>
            <select
              value={voiceProvider}
              onChange={(e) => setVoiceProvider(e.target.value as VoiceProviderId)}
              className="mb-3 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
            >
              {VOICE_ADAPTERS.map((a) => (
                <option key={a.id} value={a.id}>
                  {t(locale, a.labelKey)} {a.isConfigured() ? '' : '(not configured)'}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleVoiceStart}
              className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-3 text-sm font-semibold text-white hover:bg-[var(--primary-hover)]"
            >
              <Mic size={18} />
              {locale === 'ta' ? 'பேசத் தொடங்குங்கள்' : 'Start listening'}
            </button>

            {voiceStatus && (
              <p className="mb-3 rounded-xl bg-[var(--surface-muted)] p-3 text-xs text-[var(--ink)]">
                {voiceStatus}
              </p>
            )}

            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <label className="mb-1 block text-xs font-semibold text-[var(--ink)]">
                {t(locale, 'voice.confirmTitle')}
              </label>
              <input
                type="text"
                value={voiceCandidate}
                onChange={(e) => setVoiceCandidate(e.target.value)}
                placeholder={locale === 'ta' ? 'உரை இங்கே தோன்றும் (திருத்தலாம்)' : 'Recognized place (editable)'}
                className="mb-2 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
              />
              <button
                type="button"
                disabled={!voiceCandidate.trim()}
                onClick={confirmVoice}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--success)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
              >
                <Check size={16} />
                {locale === 'ta' ? 'உறுதிப்படுத்தி தேடு' : 'Confirm & select'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
