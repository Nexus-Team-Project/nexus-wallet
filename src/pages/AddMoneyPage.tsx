import { useState, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { X, Plus, Banknote, Gift, Undo2, type LucideIcon } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useWallet } from '../hooks/useWallet';
import { usePaymentMethods } from '../hooks/usePaymentMethods';
import PaymentBrandMark from '../components/wallet/PaymentBrandMark';
import { getNexusSources, type SectionId } from '../components/wallet/nexusPlan';
import TransferHeader from '../components/wallet/TransferHeader';
import TransferTermsBox from '../components/wallet/TransferTermsBox';
import type { TransferFlowState } from '../types/transfer.types';

const MAX_ADD = 19329;

const SOURCE_META: Record<SectionId, { he: string; en: string; Icon: LucideIcon; color: string }> = {
  gifts: { he: 'מתנות', en: 'Gifts', Icon: Gift, color: 'text-primary' },
  cashback: { he: 'קאשבק', en: 'Cashback', Icon: Banknote, color: 'text-green-600' },
  credits: { he: 'זיכויים', en: 'Credits', Icon: Undo2, color: 'text-sky-500' },
};

/**
 * Transfer — how much. The source was picked on the previous step;
 * a Nexus balance source caps the amount at its full balance. Typing more
 * offers a credit card to cover the difference.
 */
export default function AddMoneyPage() {
  const { t, isRTL } = useLanguage();
  const { lang = 'he' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const flow = (location.state as TransferFlowState | null) ?? {};
  const nexusSource = flow.nexusSource;

  const { data: methods } = usePaymentMethods();
  const { data: wallet } = useWallet();
  const card = methods.find((m) => m.brand !== 'nexus' && m.brand !== 'googlepay');

  // Most the chosen source can give: its full balance, or the add limit for a card.
  const sources = getNexusSources(wallet?.totalEarned ?? 0);
  const sourceMax = flow.subSource
    ? flow.subSource.max
    : nexusSource
    ? nexusSource === 'gifts'
      ? sources.gifts.reduce((sum, g) => sum + g.available, 0)
      : sources[nexusSource]
    : MAX_ADD;

  const [amount, setAmount] = useState('');
  const [withCard, setWithCard] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const numericAmount = parseFloat(amount) || 0;
  const overSource = !!nexusSource && numericAmount > sourceMax;
  const fromCard = overSource ? Math.round((numericAmount - sourceMax) * 100) / 100 : 0;
  const isValid =
    numericAmount > 0 && numericAmount <= MAX_ADD && (!overSource || (withCard && !!card));

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^0-9.]/g, '');
    // Only one decimal point
    const parts = val.split('.');
    if (parts.length > 2) return;
    // Max 2 decimal places
    if (parts[1] && parts[1].length > 2) return;
    // Max length
    if (val.length > 8) return;
    setAmount(val);
  };

  const handleContinue = () => {
    if (!isValid) return;
    // Reason is the last step.
    const next: TransferFlowState = {
      ...flow,
      amount: numericAmount,
      // The part above the source's balance, charged to the card.
      cardTopUp: overSource ? { cardId: card?.id, amount: fromCard } : undefined,
    };
    navigate(`/${lang}/wallet/add-money/reason`, { state: next });
  };

  const displayAmount = amount || '0';
  const meta = nexusSource ? SOURCE_META[nexusSource] : null;
  // A picked gift / credit names itself ("שופרסל"); otherwise the section or card.
  const sourceLabel =
    flow.subSource?.label ?? (meta ? (isRTL ? meta.he : meta.en) : card ? (isRTL ? card.labelHe : card.label) : '');

  return (
    <div className="min-h-dvh bg-white flex flex-col max-w-md mx-auto pt-16">
      <TransferHeader subtitle={[flow.recipient?.name, sourceLabel].filter(Boolean).join(' · ')} />

      {/* Content */}
      <main className={`flex-grow p-4 overflow-y-auto ${overSource && card ? 'pb-52' : 'pb-28'}`}>
        {/* Amount Card — white panel matching the Nexus balance card. */}
        <section
          className="rounded-3xl p-6 mb-6 cursor-text bg-white border border-border shadow-[0_8px_30px_rgb(0,0,0,0.06)]"
          onClick={() => inputRef.current?.focus()}
        >
          <div className="flex justify-start">
            <span className="text-3xl font-bold text-text-primary">{t.wallet.howMuch}</span>
          </div>
          <div className="mt-8 flex items-baseline justify-end border-b-2 border-border pb-2 relative" dir="ltr">
            <div className="text-2xl font-bold text-text-muted mr-2">₪</div>
            <div className="text-7xl font-medium text-text-primary">{displayAmount}</div>
            <div className="w-0.5 h-16 bg-text-primary animate-pulse ml-1 self-center" />
          </div>
          {/* Max from the chosen source — under the amount line */}
          <p className={`mt-3 text-sm font-medium ${overSource ? 'text-text-primary' : 'text-text-secondary'}`}>
            {meta
              ? isRTL
                ? `אפשר עד ₪${sourceMax.toLocaleString()} מ${sourceLabel}`
                : `Up to ₪${sourceMax.toLocaleString()} from ${sourceLabel}`
              : t.wallet.canAddMore.replace('{amount}', MAX_ADD.toLocaleString())}
          </p>
          {/* Hidden native input for device keyboard */}
          <input
            ref={inputRef}
            type="decimal"
            inputMode="decimal"
            value={amount}
            onChange={handleChange}
            autoFocus
            className="sr-only"
          />
        </section>

        {/* Terms of the balance being sent */}
        <TransferTermsBox nexusSource={nexusSource} subSourceId={flow.subSource?.id} />
      </main>

      {/* Fixed Continue button at bottom */}
      <div className="fixed bottom-0 left-0 right-0 p-4 pb-6 bg-white max-w-md mx-auto">
        {/* Over the source's balance — cover the rest with a credit card,
            right above Continue */}
        {overSource && card && (
          <div className="mb-3">
            {withCard ? (
              <div className="rounded-2xl px-3 py-3.5 flex items-center gap-3 bg-surface ring-1 ring-border">
                <PaymentBrandMark brand={card.brand} />
                <div className={`flex-1 min-w-0 ${isRTL ? 'text-right' : 'text-left'}`}>
                  <div className="text-base font-bold text-text-primary truncate">{isRTL ? card.labelHe : card.label}</div>
                  <div className="text-sm text-text-secondary">
                    {isRTL ? 'היתרה תחויב בכרטיס' : 'The rest is charged to the card'}
                  </div>
                </div>
                <span className="text-base font-bold text-text-primary tabular-nums" dir="ltr">₪{fromCard}</span>
                <button
                  type="button"
                  onClick={() => setWithCard(false)}
                  className="p-1 text-text-muted hover:text-text-primary"
                  aria-label={isRTL ? 'הסרה' : 'Remove'}
                >
                  <X size={18} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setWithCard(true)}
                className="w-full rounded-2xl px-3 py-3.5 flex items-center gap-3 border-2 border-dashed border-border hover:bg-surface/60 transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center flex-shrink-0">
                  <Plus size={20} className="text-text-primary" strokeWidth={2.4} />
                </div>
                <div className={`flex-1 min-w-0 ${isRTL ? 'text-right' : 'text-left'}`}>
                  <div className="text-base font-bold text-text-primary">
                    {isRTL ? 'הוספת כרטיס אשראי' : 'Add a credit card'}
                  </div>
                  <div className="text-sm text-text-secondary">
                    {isRTL ? `להשלמת ₪${fromCard} שחסרים` : `To cover the missing ₪${fromCard}`}
                  </div>
                </div>
              </button>
            )}
          </div>
        )}
        <button
          onClick={handleContinue}
          disabled={!isValid}
          className={`w-full py-4 rounded-2xl text-lg font-bold transition-all ${
            isValid
              ? 'bg-bg-dark text-white active:scale-[0.98]'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
        >
          {t.wallet.continueBtn}
        </button>
      </div>
    </div>
  );
}
