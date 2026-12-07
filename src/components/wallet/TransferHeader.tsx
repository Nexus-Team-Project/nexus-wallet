import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

/**
 * Header for the transfer flow steps — back on the leading side, close on
 * the trailing side, "Transfer" + what's chosen so far in the middle.
 */
export default function TransferHeader({ subtitle, onBack }: { subtitle?: string; onBack?: () => void }) {
  const { t, isRTL } = useLanguage();
  const { lang = 'he' } = useParams();
  const navigate = useNavigate();

  return (
    <header className="flex items-center justify-between px-4 py-3">
      <button
        onClick={onBack ?? (() => navigate(-1))}
        className="p-2 text-text-primary hover:bg-surface rounded-full"
        aria-label={isRTL ? 'חזרה' : 'Back'}
      >
        <ArrowRight size={24} className={isRTL ? '' : 'rotate-180'} />
      </button>
      <div className="text-center min-w-0">
        <h1 className="text-lg font-bold text-text-primary">{t.wallet.addMoneyTitle}</h1>
        {subtitle && <p className="text-sm font-medium text-text-secondary truncate">{subtitle}</p>}
      </div>
      <button
        onClick={() => navigate(`/${lang}/wallet`)}
        className="p-2 text-text-primary hover:bg-surface rounded-full"
        aria-label={isRTL ? 'סגירה' : 'Close'}
      >
        <X size={24} />
      </button>
    </header>
  );
}
