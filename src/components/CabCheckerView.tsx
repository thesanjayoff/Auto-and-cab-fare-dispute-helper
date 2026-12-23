import { useState } from 'react';
import { Receipt, CheckCircle2, Info, ExternalLink } from 'lucide-react';
import {
  checkAppCabReceipt,
  parseReceiptText,
  type AppCabReceipt,
  type ReceiptCheckResult,
} from '../cab/receiptChecker';
import { DEMO_RECEIPT_TEXT } from '../data/demoData';
import { COMPLAINT_CHANNELS } from '../data/guidance';
import { sanitizeUrl } from '../security/sanitize';
import { t, type Locale } from '../i18n';

interface CabCheckerViewProps {
  locale: Locale;
}

const DEFAULT_RECEIPT: AppCabReceipt = {
  operator: 'uber',
  baseFareInr: 0,
  distanceKm: 0,
  distanceChargeInr: 0,
  durationMin: 0,
  timeChargeInr: 0,
  surgeMultiplier: 1.0,
  surgeAmountInr: 0,
  waitingChargeInr: 0,
  tollsInr: 0,
  taxesInr: 0,
  cancellationOrFeeInr: 0,
  discountInr: 0,
  totalChargedInr: 0,
};

export function CabCheckerView({ locale }: CabCheckerViewProps) {
  const [pasteText, setPasteText] = useState(DEMO_RECEIPT_TEXT);
  const [receipt, setReceipt] = useState<AppCabReceipt>(DEFAULT_RECEIPT);
  const [routeEstKm, setRouteEstKm] = useState('8.0');
  const [routeEstMin, setRouteEstMin] = useState('25');
  const [parsedFlag, setParsedFlag] = useState(false);
  const [result, setResult] = useState<ReceiptCheckResult | null>(null);

  const handleParse = () => {
    const parsed = parseReceiptText(pasteText);
    setReceipt((prev) => ({
      ...prev,
      ...parsed,
    }));
    setParsedFlag(true);
    setResult(null);
  };

  const handleCheck = () => {
    const res = checkAppCabReceipt(
      receipt,
      routeEstKm ? Number(routeEstKm) : undefined,
      routeEstMin ? Number(routeEstMin) : undefined
    );
    setResult(res);
  };

  const updateNum = (field: keyof AppCabReceipt, val: string) => {
    setReceipt((prev) => ({ ...prev, [field]: Math.max(0, Number(val) || 0) }));
  };

  const operatorChannels = COMPLAINT_CHANNELS.filter((c) =>
    ['ola-grievance', 'uber-grievance', 'rapido-grievance', 'nch-1915'].includes(c.id)
  );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <div className="mb-2 flex items-center gap-2">
          <Receipt className="text-[var(--primary)]" size={20} />
          <h2 className="text-lg font-bold text-[var(--ink)]">{t(locale, 'cab.title')}</h2>
        </div>
        <p className="text-xs text-[var(--ink-muted)]">{t(locale, 'cab.subtitle')}</p>

        <label className="mt-3 block text-xs font-semibold text-[var(--ink)]">
          {t(locale, 'cab.pasteLabel')}
        </label>
        <textarea
          rows={5}
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
          className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs font-mono"
        />
        <button
          type="button"
          onClick={handleParse}
          className="mt-2 w-full rounded-xl border border-[var(--primary)] bg-[var(--primary-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--primary)]"
        >
          {t(locale, 'cab.parseButton')}
        </button>

        {parsedFlag && (
          <p className="mt-2 rounded-lg bg-[var(--amber-soft)] px-3 py-2 text-xs font-semibold text-[#734500]">
            {t(locale, 'cab.confirmNote')}
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold">{t(locale, 'cab.operator')}</label>
            <select
              value={receipt.operator}
              onChange={(e) =>
                setReceipt((p) => ({ ...p, operator: e.target.value as AppCabReceipt['operator'] }))
              }
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
            >
              <option value="uber">Uber</option>
              <option value="ola">Ola</option>
              <option value="rapido">Rapido</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold">{t(locale, 'cab.baseFare')}</label>
            <input type="number" value={receipt.baseFareInr} onChange={(e) => updateNum('baseFareInr', e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
          </div>
          <div>
            <label className="mb-1 block font-semibold">{t(locale, 'cab.distanceKm')}</label>
            <input type="number" step="0.1" value={receipt.distanceKm} onChange={(e) => updateNum('distanceKm', e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
          </div>
          <div>
            <label className="mb-1 block font-semibold">{t(locale, 'cab.distanceCharge')}</label>
            <input type="number" value={receipt.distanceChargeInr} onChange={(e) => updateNum('distanceChargeInr', e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
          </div>
          <div>
            <label className="mb-1 block font-semibold">{t(locale, 'cab.timeMin')}</label>
            <input type="number" value={receipt.durationMin} onChange={(e) => updateNum('durationMin', e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
          </div>
          <div>
            <label className="mb-1 block font-semibold">{t(locale, 'cab.timeCharge')}</label>
            <input type="number" value={receipt.timeChargeInr} onChange={(e) => updateNum('timeChargeInr', e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
          </div>
          <div>
            <label className="mb-1 block font-semibold">{t(locale, 'cab.surgeMultiplier')}</label>
            <input type="number" step="0.1" min="1" value={receipt.surgeMultiplier} onChange={(e) => updateNum('surgeMultiplier', e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
          </div>
          <div>
            <label className="mb-1 block font-semibold">{t(locale, 'cab.surgeAmount')}</label>
            <input type="number" value={receipt.surgeAmountInr} onChange={(e) => updateNum('surgeAmountInr', e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
          </div>
          <div>
            <label className="mb-1 block font-semibold">{t(locale, 'cab.waitingCharge')}</label>
            <input type="number" value={receipt.waitingChargeInr} onChange={(e) => updateNum('waitingChargeInr', e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
          </div>
          <div>
            <label className="mb-1 block font-semibold">{t(locale, 'cab.tolls')}</label>
            <input type="number" value={receipt.tollsInr} onChange={(e) => updateNum('tollsInr', e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
          </div>
          <div>
            <label className="mb-1 block font-semibold">{t(locale, 'cab.taxes')}</label>
            <input type="number" value={receipt.taxesInr} onChange={(e) => updateNum('taxesInr', e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
          </div>
          <div>
            <label className="mb-1 block font-semibold">{t(locale, 'cab.cancellation')}</label>
            <input type="number" value={receipt.cancellationOrFeeInr} onChange={(e) => updateNum('cancellationOrFeeInr', e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
          </div>
          <div>
            <label className="mb-1 block font-semibold">{t(locale, 'cab.discount')}</label>
            <input type="number" value={receipt.discountInr} onChange={(e) => updateNum('discountInr', e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-[var(--primary)]">{t(locale, 'cab.totalCharged')}</label>
            <input type="number" value={receipt.totalChargedInr} onChange={(e) => updateNum('totalChargedInr', e.target.value)} className="w-full rounded-xl border-2 border-[var(--primary)] bg-[var(--surface)] px-3 text-sm font-bold tabular-nums" />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[var(--ink-muted)]">
              {locale === 'ta' ? 'ஒப்பீட்டு பாதை தூரம் (கி.மீ)' : 'Route estimate (km)'}
            </label>
            <input type="number" step="0.1" value={routeEstKm} onChange={(e) => setRouteEstKm(e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[var(--ink-muted)]">
              {locale === 'ta' ? 'ஒப்பீட்டு நேரம் (நிமி)' : 'Route estimate (min)'}
            </label>
            <input type="number" value={routeEstMin} onChange={(e) => setRouteEstMin(e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
          </div>
        </div>

        <button
          type="button"
          onClick={handleCheck}
          className="mt-4 w-full rounded-xl bg-[var(--primary)] px-4 py-3 text-sm font-semibold text-white hover:bg-[var(--primary-hover)]"
        >
          {t(locale, 'cab.checkButton')}
        </button>

        {result && (
          <div className="mt-4 space-y-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">
                {locale === 'ta' ? 'வரி கூட்டுத்தொகை' : 'Itemized sum'}
              </span>
              <span className="tabular-nums font-bold">₹{result.itemizedSumInr}</span>
            </div>
            <div className="space-y-2">
              {result.observations.map((obs, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-2 rounded-lg p-2.5 text-xs ${
                    obs.severity === 'info'
                      ? 'bg-[var(--success-soft)] text-[#124d31]'
                      : 'bg-[var(--amber-soft)] text-[#734500]'
                  }`}
                >
                  {obs.severity === 'info' ? (
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                  ) : (
                    <Info size={15} className="mt-0.5 shrink-0" />
                  )}
                  <span>{locale === 'ta' ? obs.messageTa : obs.messageEn}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Operator grievance links */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <h3 className="mb-2 text-sm font-bold text-[var(--ink)]">
          {locale === 'ta' ? 'நிறுவன ஆதரவு & நுகர்வோர் வழிகள்' : 'Operator Support & Consumer Channels'}
        </h3>
        <div className="space-y-2 text-xs">
          {operatorChannels.map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-xl bg-[var(--bg)] px-3 py-2">
              <div>
                <div className="font-semibold">{locale === 'ta' ? c.nameTa : c.nameEn}</div>
                <div className="text-[var(--ink-muted)]">{c.contact} · verified {c.verifiedDate}</div>
              </div>
              {c.url && (
                <a
                  href={sanitizeUrl(c.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[var(--primary-soft)] px-2.5 font-semibold text-[var(--primary)]"
                >
                  Open <ExternalLink size={12} />
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
