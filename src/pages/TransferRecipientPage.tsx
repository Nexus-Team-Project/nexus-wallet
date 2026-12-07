import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Search, UserPlus } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import TransferHeader from '../components/wallet/TransferHeader';
import { mockContacts } from '../mock/data/contacts.mock';
import type { TransferFlowState, TransferRecipient } from '../types/transfer.types';

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('');

/** A typed value that looks like an Israeli mobile number. */
const asPhone = (q: string) => {
  const digits = q.replace(/\D/g, '');
  return /^05\d{8}$/.test(digits) ? `${digits.slice(0, 3)}-${digits.slice(3)}` : null;
};

/**
 * Transfer — step 1: to whom. Search recent recipients by name or phone,
 * type a new mobile number, or pick from the device contacts.
 */
export default function TransferRecipientPage() {
  const { isRTL } = useLanguage();
  const { lang = 'he' } = useParams();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<TransferRecipient | null>(null);

  const q = query.trim();
  const digits = q.replace(/\D/g, '');
  const matches = mockContacts.filter(
    (c) => !q || c.name.includes(q) || (digits && c.phone.replace(/\D/g, '').includes(digits)),
  );
  const typedPhone = asPhone(q);
  const newNumber = typedPhone && !mockContacts.some((c) => c.phone === typedPhone) ? typedPhone : null;

  // Device contacts, where the Contact Picker API exists (Android Chrome).
  type ContactsManager = { select: (p: string[], o?: { multiple?: boolean }) => Promise<{ name?: string[]; tel?: string[] }[]> };
  const contactsApi = (navigator as Navigator & { contacts?: ContactsManager }).contacts;
  const pickContact = async () => {
    if (!contactsApi?.select) return;
    try {
      const [picked] = await contactsApi.select(['name', 'tel'], { multiple: false });
      if (!picked) return;
      const phone = picked.tel?.[0] ?? '';
      setSelected({ name: picked.name?.[0] || phone, phone });
    } catch {
      /* dismissed */
    }
  };

  const handleContinue = () => {
    if (!selected) return;
    const state: TransferFlowState = { recipient: selected };
    navigate(`/${lang}/wallet/add-money/source`, { state });
  };

  const rowClass = (isSelected: boolean) =>
    `w-full rounded-2xl px-3 py-3 flex items-center gap-3 transition-colors ${
      isSelected ? 'bg-surface ring-1 ring-border' : 'hover:bg-surface/60'
    }`;
  const textAlign = isRTL ? 'text-right' : 'text-left';

  return (
    <div className="min-h-dvh bg-white flex flex-col max-w-md mx-auto pt-16">
      <TransferHeader onBack={() => navigate(`/${lang}/wallet`)} />

      <main className="flex-grow p-4 overflow-y-auto pb-28">
        <section className="rounded-3xl p-4 pt-6 bg-white border border-border shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
          <h2 className="text-3xl font-bold text-text-primary px-2 mb-5">{isRTL ? 'למי?' : 'To whom?'}</h2>

          {/* Search — name or phone */}
          <label className="flex items-center gap-2 rounded-2xl bg-surface px-3 py-3 mb-3">
            <Search size={18} className="text-text-muted flex-shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              inputMode="search"
              placeholder={isRTL ? 'שם או מספר טלפון' : 'Name or phone number'}
              className="flex-1 min-w-0 bg-transparent outline-none text-base text-text-primary placeholder:text-text-muted"
            />
          </label>

          <div className="space-y-1">
            {/* A new number typed in the search */}
            {newNumber && (
              <button
                type="button"
                onClick={() => setSelected({ name: newNumber, phone: newNumber })}
                aria-pressed={selected?.phone === newNumber}
                className={rowClass(selected?.phone === newNumber)}
              >
                <div className="w-12 h-12 rounded-full bg-surface border border-border flex items-center justify-center flex-shrink-0">
                  <UserPlus size={22} className="text-text-primary" strokeWidth={1.8} />
                </div>
                <div className={`flex-1 min-w-0 ${textAlign}`}>
                  <div className="text-base font-bold text-text-primary" dir="ltr">{newNumber}</div>
                  <div className="text-sm text-text-secondary">{isRTL ? 'העברה למספר חדש' : 'Send to a new number'}</div>
                </div>
              </button>
            )}

            {!q && <p className="px-2 pt-1 pb-1 text-[13px] font-semibold text-text-muted">{isRTL ? 'אחרונים' : 'Recent'}</p>}

            {matches.map((c) => {
              const isSelected = selected?.phone === c.phone;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelected({ name: c.name, phone: c.phone })}
                  aria-pressed={isSelected}
                  className={rowClass(isSelected)}
                >
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 text-white font-bold"
                    style={{ backgroundColor: c.color }}
                  >
                    {initials(c.name)}
                  </div>
                  <div className={`flex-1 min-w-0 ${textAlign}`}>
                    <div className="text-base font-bold text-text-primary truncate">{c.name}</div>
                    <div className="text-sm text-text-secondary" dir="ltr" style={{ textAlign: isRTL ? 'right' : 'left' }}>
                      {c.phone}
                    </div>
                  </div>
                </button>
              );
            })}

            {q && matches.length === 0 && !newNumber && (
              <p className="px-2 py-4 text-sm text-text-muted text-center">
                {isRTL ? 'לא נמצאו אנשי קשר. אפשר להקליד מספר נייד.' : 'No contacts found. You can type a mobile number.'}
              </p>
            )}

            {/* Device contacts */}
            {contactsApi?.select && (
              <button type="button" onClick={pickContact} className={rowClass(false)}>
                <div className="w-12 h-12 rounded-full border-2 border-dashed border-border flex items-center justify-center flex-shrink-0">
                  <UserPlus size={20} className="text-text-primary" strokeWidth={1.8} />
                </div>
                <div className={`flex-1 min-w-0 ${textAlign}`}>
                  <div className="text-base font-bold text-text-primary">
                    {isRTL ? 'בחירה מאנשי הקשר' : 'Choose from contacts'}
                  </div>
                </div>
              </button>
            )}
          </div>
        </section>
      </main>

      <div className="fixed bottom-0 left-0 right-0 p-4 pb-6 bg-white max-w-md mx-auto">
        <button
          onClick={handleContinue}
          disabled={!selected}
          className={`w-full py-4 rounded-2xl text-lg font-bold transition-all ${
            selected ? 'bg-bg-dark text-white active:scale-[0.98]' : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
        >
          {isRTL ? 'המשך' : 'Continue'}
        </button>
      </div>
    </div>
  );
}
