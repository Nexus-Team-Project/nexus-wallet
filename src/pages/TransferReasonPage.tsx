import { useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext';
import TransferHeader from '../components/wallet/TransferHeader';
import type { TransferFlowState } from '../types/transfer.types';

const MAX_REASON = 60;

/** Transfer — last step: why. Free text, optional. */
export default function TransferReasonPage() {
  const { isRTL } = useLanguage();
  const { lang = 'he' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const flow = (location.state as TransferFlowState | null) ?? {};

  const [reason, setReason] = useState('');

  const handleContinue = () => {
    const state: TransferFlowState = { ...flow, reason: reason.trim() || undefined };
    navigate(`/${lang}/wallet/add-money/loading`, { state });
  };

  const subtitle = [flow.recipient?.name, flow.amount ? `₪${flow.amount}` : null].filter(Boolean).join(' · ');

  return (
    <div className="min-h-dvh bg-white flex flex-col max-w-md mx-auto pt-16">
      <TransferHeader subtitle={subtitle} />

      <main className="flex-grow p-4 overflow-y-auto pb-28">
        <section className="rounded-3xl p-6 bg-white border border-border shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
          <h2 className="text-3xl font-bold text-text-primary mb-6">{isRTL ? 'סיבת העברה' : 'Reason'}</h2>
          <input
            autoFocus
            value={reason}
            onChange={(e) => setReason(e.target.value.slice(0, MAX_REASON))}
            placeholder={isRTL ? 'למשל: על הפיצה אתמול' : 'e.g. For the pizza last night'}
            className="w-full border-b-2 border-border focus:border-text-primary bg-transparent pb-2 text-xl text-text-primary outline-none placeholder:text-text-muted transition-colors"
          />
          <p className="mt-2 text-xs text-text-muted text-end tabular-nums" dir="ltr">
            {reason.length}/{MAX_REASON}
          </p>
        </section>
      </main>

      <div className="fixed bottom-0 left-0 right-0 p-4 pb-6 bg-white max-w-md mx-auto">
        <button
          onClick={handleContinue}
          className="w-full py-4 rounded-2xl text-lg font-bold transition-all bg-bg-dark text-white active:scale-[0.98]"
        >
          {isRTL ? 'להעברה' : 'Transfer'}
        </button>
      </div>
    </div>
  );
}
