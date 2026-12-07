import { useState, type ReactNode } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { ChevronDown, Banknote, Gift, Undo2, type LucideIcon } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useWallet } from '../hooks/useWallet';
import { usePaymentMethods, type PaymentMethod } from '../hooks/usePaymentMethods';
import { formatCurrency } from '../utils/formatCurrency';
import PaymentBrandMark from '../components/wallet/PaymentBrandMark';
import { getNexusSources, type SectionId } from '../components/wallet/nexusPlan';
import MiniGiftCard from '../components/wallet/MiniGiftCard';
import { voucherForSubBalance } from '../mock/data/subBalances.mock';
import { mockTransactions } from '../mock/data/transactions.mock';
import TransferHeader from '../components/wallet/TransferHeader';
import type { TransferFlowState } from '../types/transfer.types';

/** Round logo chip for a source row — the brand mark sits inside a circle. */
function RoundBrandMark({ brand }: { brand: PaymentMethod['brand'] }) {
  return (
    <div className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden border border-border bg-white [&>div]:border-0 [&>div]:bg-transparent [&>div]:p-0">
      <PaymentBrandMark brand={brand} />
    </div>
  );
}

/** Round icon chip for a Nexus balance source (gifts / cashback / credits). */
function RoundIcon({ Icon, color }: { Icon: LucideIcon; color: string }) {
  return (
    <div className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 border border-border bg-white">
      <Icon size={24} strokeWidth={1.5} className={color} />
    </div>
  );
}

const NEXUS_SOURCES: { id: SectionId; he: string; en: string; Icon: LucideIcon; color: string }[] = [
  { id: 'gifts', he: 'מתנות', en: 'Gifts', Icon: Gift, color: 'text-primary' },
  { id: 'cashback', he: 'קאשבק', en: 'Cashback', Icon: Banknote, color: 'text-green-600' },
  { id: 'credits', he: 'זיכויים', en: 'Credits', Icon: Undo2, color: 'text-sky-500' },
];

/** One item inside gifts / credits — a single gift or a single credit. */
interface SubItem {
  id: string;
  label: string;
  amount: number;
  icon: ReactNode;
  /** Locked gift (e.g. the joining gift before it opens) — shown, not selectable. */
  locked?: boolean;
}

/**
 * One source only: 'card', 'cashback', or a single gift / credit
 * ('gifts:<id>' / 'credits:<id>'). Gifts and credits open into their items.
 */
type Source = string;

export default function AddMoneySourcePage() {
  const { t, isRTL, language } = useLanguage();
  const { lang = 'he' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const flow = (location.state as TransferFlowState | null) ?? {};
  const locale = language === 'he' ? 'he-IL' : 'en-IL';
  const money = (n: number) => formatCurrency(n, 'ILS', locale);

  const { data: methods } = usePaymentMethods();
  const { data: wallet } = useWallet();
  const card = methods.find((m) => m.brand !== 'nexus' && m.brand !== 'googlepay');
  const nexusMethod = methods.find((m) => m.brand === 'nexus');

  // Available balance per Nexus source — shown as the row's subtitle.
  const sources = getNexusSources(wallet?.totalEarned ?? 0);
  const available: Record<SectionId, number> = {
    gifts: sources.gifts.reduce((sum, g) => sum + g.available, 0),
    cashback: sources.cashback,
    credits: sources.credits,
  };

  // The items inside the expandable sources.
  const subItems: Partial<Record<SectionId, SubItem[]>> = {
    gifts: sources.gifts.map(({ id, available: amount, sb }) => {
      const voucher = voucherForSubBalance(sb);
      const locked = !!sb.lock && sb.lock.progress < sb.lock.threshold;
      const label =
        sb.source === 'nexus_gift'
          ? isRTL ? 'מתנה מנקסוס' : 'Gift from Nexus'
          : voucher?.merchantName ?? (isRTL ? 'שובר' : 'Voucher');
      return { id, label, amount, locked, icon: <MiniGiftCard voucher={voucher} locked={locked} className="w-10" /> };
    }),
    credits: mockTransactions
      .filter((t) => t.type === 'refund' && t.status === 'completed')
      .map((t) => ({
        id: t.id,
        label: t.merchantName ?? (isRTL ? t.titleHe : t.title),
        amount: t.amount,
        icon: (
          <span className="w-10 h-10 rounded-full bg-surface flex items-center justify-center text-lg flex-shrink-0">
            {t.merchantLogo ?? '↩'}
          </span>
        ),
      })),
  };

  const [selected, setSelected] = useState<Source>('card');
  const [open, setOpen] = useState<SectionId | null>(null);

  // What the selection resolves to: section, and a single item when picked.
  const [selSection, selItemId] = selected.split(':') as [string, string | undefined];
  const selItem = selItemId ? subItems[selSection as SectionId]?.find((i) => i.id === selItemId) : undefined;

  const handleContinue = () => {
    const sourceId = selected === 'card' ? card?.id : nexusMethod?.id;
    if (!sourceId) return;
    // Amount comes next, capped by the chosen source (or item).
    const state: TransferFlowState = {
      ...flow,
      sourceId,
      nexusSource: selected === 'card' ? undefined : (selSection as SectionId),
      subSource: selItem ? { id: selItem.id, label: selItem.label, max: selItem.amount } : undefined,
    };
    navigate(`/${lang}/wallet/add-money/amount`, { state });
  };

  const rowClass = (isSelected: boolean) =>
    `w-full rounded-2xl px-3 py-3.5 flex items-center gap-3 transition-colors ${
      isSelected ? 'bg-surface ring-1 ring-border' : 'hover:bg-surface/60'
    }`;
  const textAlign = isRTL ? 'text-right' : 'text-left';

  return (
    <div className="min-h-dvh bg-white flex flex-col max-w-md mx-auto pt-16">
      <TransferHeader subtitle={flow.recipient?.name} />

      {/* Content — one white panel (same as the "how much" card on the
          add-money page) holding the title and the sources; pick one. */}
      <main className="flex-grow p-4 overflow-y-auto pb-28">
        <section className="rounded-3xl p-4 pt-6 bg-white border border-border shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
          <h2 className="text-3xl font-bold text-text-primary px-2 mb-5">{t.wallet.fromWhere}</h2>

          <div className="space-y-1">
            {card && (
              <button
                type="button"
                onClick={() => setSelected('card')}
                aria-pressed={selected === 'card'}
                className={rowClass(selected === 'card')}
              >
                <RoundBrandMark brand={card.brand} />
                <div className={`flex-1 min-w-0 ${textAlign}`}>
                  <div className="text-base font-bold text-text-primary truncate">
                    {isRTL ? card.labelHe : card.label}
                  </div>
                  <div className="text-sm text-text-secondary truncate">{isRTL ? 'כרטיס אשראי' : 'Credit card'}</div>
                </div>
              </button>
            )}

            {NEXUS_SOURCES.map(({ id, he, en, Icon, color }) => {
              const items = subItems[id];
              // Gifts / credits open into their items; cashback is picked as is.
              const expandable = !!items && items.length > 0;
              const isOpen = open === id;
              const holdsSelection = selSection === id;
              return (
                <div key={id}>
                  <button
                    type="button"
                    onClick={() => (expandable ? setOpen(isOpen ? null : id) : setSelected(id))}
                    aria-pressed={expandable ? undefined : selected === id}
                    aria-expanded={expandable ? isOpen : undefined}
                    className={rowClass(!expandable ? selected === id : holdsSelection && !isOpen)}
                  >
                    <RoundIcon Icon={Icon} color={color} />
                    <div className={`flex-1 min-w-0 ${textAlign}`}>
                      <div className="text-base font-bold text-text-primary truncate">{isRTL ? he : en}</div>
                      <div className="text-sm text-text-secondary truncate">
                        {holdsSelection && selItem && !isOpen ? (
                          <>
                            {selItem.label} · <span dir="ltr">{money(selItem.amount)}</span>
                          </>
                        ) : (
                          <>
                            {isRTL ? 'יתרה: ' : 'Balance: '}
                            <span dir="ltr">{money(available[id])}</span>
                          </>
                        )}
                      </div>
                    </div>
                    {expandable && (
                      <ChevronDown
                        size={20}
                        className={`text-text-muted flex-shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      />
                    )}
                  </button>

                  {/* The gifts / credits inside — pick one */}
                  {expandable && isOpen && (
                    <div className="ms-9 mt-1 mb-2 ps-3 border-s-2 border-border space-y-1">
                      {items!.map((item) => {
                        const key = `${id}:${item.id}`;
                        const isSel = selected === key;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={item.locked}
                            onClick={() => setSelected(key)}
                            aria-pressed={isSel}
                            className={`${rowClass(isSel)} !py-2.5 ${item.locked ? 'opacity-60 cursor-not-allowed hover:bg-transparent' : ''}`}
                          >
                            {item.icon}
                            <div className={`flex-1 min-w-0 ${textAlign}`}>
                              <div className="text-[15px] font-bold text-text-primary truncate">{item.label}</div>
                              <div className="text-sm text-text-secondary truncate">
                                {item.locked ? (isRTL ? 'נעולה עדיין' : 'Still locked') : <span dir="ltr">{money(item.amount)}</span>}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Fixed Continue button at bottom */}
      <div className="fixed bottom-0 left-0 right-0 p-4 pb-6 bg-white max-w-md mx-auto">
        <button
          onClick={handleContinue}
          className="w-full py-4 rounded-2xl text-lg font-bold transition-all bg-bg-dark text-white active:scale-[0.98]"
        >
          {t.wallet.continueBtn}
        </button>
      </div>
    </div>
  );
}
