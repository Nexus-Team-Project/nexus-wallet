import { Info } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { formatDate } from '../../utils/formatDate';
import { mockSubBalances } from '../../mock/data/subBalances.mock';
import { mockGiftConditions } from '../../mock/data/giftConditions.mock';
import { mockBusinesses } from '../../mock/data/businesses.mock';
import { mockTransactions } from '../../mock/data/transactions.mock';
import type { SectionId } from './nexusPlan';

/**
 * Transfer amount step — the terms of the balance being sent: the gift's
 * own conditions (stores, expiry, minimum…), a credit's origin, or that
 * cashback / card money has none beyond staying inside Nexus.
 *
 * Shows only conditions that were defined (same rule as the benefit screen).
 */
export default function TransferTermsBox({ nexusSource, subSourceId }: { nexusSource?: SectionId; subSourceId?: string }) {
  const { isRTL, language } = useLanguage();
  const locale = language === 'he' ? 'he-IL' : 'en-IL';
  const he = isRTL;
  const lines: string[] = [];
  let title = he ? 'תנאי היתרה' : 'Balance terms';

  const noCash = he ? 'אי אפשר למשוך את הסכום ככסף.' : 'The amount can’t be withdrawn as cash.';

  if (nexusSource === 'gifts' && subSourceId) {
    const sb = mockSubBalances.find((s) => s.id === subSourceId);
    const c = sb?.voucherId ? mockGiftConditions[sb.voucherId] : undefined;
    title = he ? 'תנאי המתנה' : 'Gift terms';
    if (c?.brands?.length) {
      const names = c.brands
        .map((b) => mockBusinesses.find((x) => x.id === b.businessId))
        .map((b) => (b ? (he ? b.nameHe || b.name : b.name) : null))
        .filter(Boolean)
        .join(', ');
      lines.push(he ? `עובדת רק ב: ${names}` : `Only at: ${names}`);
    }
    const expires = c?.validity?.expiresAt ?? sb?.validUntil;
    if (expires) lines.push(he ? `בתוקף עד ${formatDate(expires, locale)}` : `Valid until ${formatDate(expires, locale)}`);
    if (c?.environments?.length === 1 && c.environments[0] === 'in_store')
      lines.push(he ? 'רק בחנות הפיזית' : 'In store only');
    if (c?.minTransaction) lines.push(he ? `מינימום עסקה ₪${c.minTransaction}` : `₪${c.minTransaction} minimum purchase`);
    if (c?.maxSharePercent) lines.push(he ? `עד ${c.maxSharePercent}% מכל עסקה` : `Up to ${c.maxSharePercent}% of a purchase`);
    if (c?.singleUse) lines.push(he ? 'שימוש חד-פעמי' : 'Single use');
    if (c?.transfer === 'whole') lines.push(he ? 'אפשר להעביר רק את כל היתרה' : 'Can only be sent in full');
    if (c?.transfer === 'partial') lines.push(he ? 'אפשר להעביר גם חלק מהיתרה' : 'Part of the balance can be sent');
    if (lines.length === 0) lines.push(he ? 'אין תנאים מיוחדים: אפשר להשתמש בכל רכישה בנקסוס.' : 'No special terms: usable on any Nexus purchase.');
  } else if (nexusSource === 'credits') {
    const tx = mockTransactions.find((t) => t.id === subSourceId);
    title = he ? 'תנאי הזיכוי' : 'Credit terms';
    if (tx?.merchantName) lines.push(he ? `זיכוי מ${tx.merchantName}, מ-${formatDate(tx.createdAt, locale)}` : `Credit from ${tx.merchantName}, ${formatDate(tx.createdAt, locale)}`);
    lines.push(he ? 'אפשר להשתמש בו בכל רכישה בנקסוס.' : 'Usable on any Nexus purchase.');
    lines.push(noCash);
  } else if (nexusSource === 'cashback') {
    title = he ? 'תנאי הקאשבק' : 'Cashback terms';
    lines.push(he ? 'בלי תנאים מגבילים: אפשר להשתמש בכל רכישה בנקסוס.' : 'No restrictions: usable on any Nexus purchase.');
    lines.push(noCash);
  } else {
    title = he ? 'תשלום בכרטיס אשראי' : 'Paying by card';
    lines.push(he ? 'הסכום יחויב בכרטיס, והמקבל יקבל זיכוי בנקסוס.' : 'The card is charged and the recipient gets Nexus credit.');
    lines.push(noCash);
  }

  return (
    <section className="mt-5 rounded-3xl bg-white border border-border shadow-[0_8px_30px_rgb(0,0,0,0.06)] p-5">
      <div className="flex items-center gap-2 mb-2">
        <Info size={18} className="text-text-secondary flex-shrink-0" />
        <h3 className="text-base font-bold text-text-primary">{title}</h3>
      </div>
      <ul className="space-y-1.5 ps-1">
        {lines.map((l) => (
          <li key={l} className="flex items-start gap-2 text-sm text-text-secondary">
            <span className="mt-2 w-1 h-1 rounded-full bg-text-muted flex-shrink-0" />
            <span>{l}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
